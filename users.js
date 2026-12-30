// User accounts, shared by login.html, forgot-password.html and users.html.
//
// Demo only: accounts are stored in this browser (localStorage), so they exist on
// this device only and anyone using it can edit them. Real use needs a backend.
const Users = (() => {
  const KEY = 'apt-users-v1';
  const MAX_BATCH = 200;
  const ADMIN = { username: 'Rajesh', name: 'Rajesh', flat: '', role: 'admin' };
  const ADMIN_DEFAULT_PASSWORD = 'Rajesh123'; // works until the admin resets it

  function load() {
    let list;
    try { list = JSON.parse(localStorage.getItem(KEY)) ?? []; } catch { list = []; }
    if (!list.some((u) => u.role === 'admin')) list.unshift({ ...ADMIN });
    return list;
  }
  const store = (list) => localStorage.setItem(KEY, JSON.stringify(list));

  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  const find = (list, username) => list.find((u) => same(u.username, username.trim()));

  // ---- Passwords and codes: only salted hashes are saved ----
  const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

  async function hash(text, salt) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(text), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100000 }, key, 256);
    return toHex(new Uint8Array(bits));
  }
  async function secret(text) {
    const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
    return { salt, hash: await hash(text, salt) };
  }
  const matches = async (text, saved) => !!saved && (await hash(text, saved.salt)) === saved.hash;

  // 32 characters, without the easily confused I, O, 0 and 1
  const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const randomText = (n) =>
    Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => ALPHABET[b & 31]).join('');
  const newCode = () => `${randomText(5)}-${randomText(5)}`;
  const cleanCode = (code) => code.trim().toUpperCase();

  // ---- Sign in and password reset ----
  async function signIn(username, password) {
    const u = find(load(), username);
    if (!u) return null;
    const ok = u.password
      ? await matches(password, u.password)
      : u.role === 'admin' && password === ADMIN_DEFAULT_PASSWORD;
    return ok ? { username: u.username, role: u.role } : null;
  }

  // Creates a new recovery code. The previous one stops working.
  async function issueCode(username) {
    const code = newCode();
    const recovery = await secret(code);
    const list = load();
    const u = find(list, username);
    if (!u) return null;
    u.recovery = recovery;
    store(list);
    return code;
  }

  // Returns the next recovery code, or null if the username or code is wrong.
  async function resetPassword(username, code, password) {
    const u = find(load(), username);
    if (!u || !(await matches(cleanCode(code), u.recovery))) return null;
    const saved = await secret(password);
    const list = load();
    find(list, username).password = saved;
    store(list);
    return issueCode(username);
  }

  // ---- Creating many users ----
  // One user per line: username, full name, flat, password (flat and password optional).
  // Tabs work too, so rows can be pasted straight from Excel.
  function parse(text, flatNumbers) {
    const existing = load();
    const seen = new Set();
    const rows = [], errors = [];
    let first = true;
    text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((line, i) => {
      if (!line.replace(/[,\t\s]/g, '')) return;
      const cols = line.split(line.includes('\t') ? '\t' : ',')
        .map((c) => c.trim().replace(/^"(.*)"$/, '$1').trim());
      const isHeader = first && same(cols[0], 'username');
      first = false;
      if (isHeader) return;

      const [username, name = '', flat = '', password = ''] = cols;
      const bad = (msg) => errors.push(`Line ${i + 1}: ${msg}`);
      if (cols.length > 4) bad('too many columns (names and passwords cannot contain a comma)');
      if (!/^[a-z0-9._-]{3,30}$/i.test(username))
        bad(`"${username}" is not a valid username (3-30 letters, numbers, dot, dash or underscore)`);
      else if (seen.has(username.toLowerCase())) bad(`"${username}" is in the list twice`);
      else if (find(existing, username)) bad(`"${username}" already exists`);
      if (!name || name.length > 60) bad('full name is required (60 characters at most)');
      if (flat && !flatNumbers.includes(flat)) bad(`flat "${flat}" does not exist`);
      if (password && password.length < 8) bad('password must be at least 8 characters');
      seen.add(username.toLowerCase());
      rows.push({ username, name, flat, password });
    });
    if (rows.length > MAX_BATCH) errors.unshift(`At most ${MAX_BATCH} users can be created at a time.`);
    return { rows, errors };
  }

  // Returns the sign-in details. This is the only time they can be read.
  async function createMany(rows) {
    const made = await Promise.all(rows.map(async (r) => {
      const password = r.password || randomText(10);
      const code = newCode();
      return {
        details: { ...r, password, code },
        record: {
          username: r.username, name: r.name, flat: r.flat, role: 'member',
          password: await secret(password), recovery: await secret(code),
        },
      };
    }));
    const list = load(); // read again: another tab may have added users meanwhile
    if (rows.some((r) => find(list, r.username))) throw new Error('Some of these users already exist.');
    store([...list, ...made.map((m) => m.record)]);
    return made.map((m) => m.details);
  }

  const remove = (username) =>
    store(load().filter((u) => u.role === 'admin' || !same(u.username, username)));

  // The main admin (Rajesh) always stays an admin, so the app can't be left without one.
  const isMainAdmin = (username) => same(username, ADMIN.username);

  function setRole(username, role) {
    if (isMainAdmin(username)) return;
    const list = load();
    const u = find(list, username);
    if (!u) return;
    u.role = role;
    store(list);
  }

  return { load, signIn, issueCode, resetPassword, parse, createMany, remove, isMainAdmin, setRole };
})();
