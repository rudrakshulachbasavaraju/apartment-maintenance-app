// Shared code for home.html (summary), flats.html and expenses.html.
// Each page loads this file first, then runs its own small script.

// ---- Auth guard ----
const user = sessionStorage.getItem('user');
if (!user) location.replace('login.html');

// ---- Helpers ----
const $ = (id) => document.getElementById(id);
const rupee = (n) => '₹' + n.toLocaleString('en-IN');
const pad = (n) => String(n).padStart(2, '0');
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const todayMonth = () => todayStr().slice(0, 7);
const cell = (tag, text, cls) => {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
};

// ---- State (localStorage) ----
const KEY = 'apt-maintenance-v1';
const FLOORS = 5, PER_FLOOR = 8;           // 5 x 8 = 40 flats

function defaults() {
  const flats = [];
  for (let f = 1; f <= FLOORS; f++)
    for (let u = 1; u <= PER_FLOOR; u++) flats.push({ no: String(f * 100 + u), owner: '', phone: '' });
  return { fee: 1000, flats, payments: {}, expenses: [] };
}
let state;
try { state = JSON.parse(localStorage.getItem(KEY)) ?? defaults(); } catch { state = defaults(); }
const save = () => localStorage.setItem(KEY, JSON.stringify(state));

// Migrate older saved data: add phone, and convert "paid amount" numbers
// to { due, items: [{ amt, date }] } payment records.
for (const f of state.flats) f.phone ??= '';
for (const month of Object.values(state.payments))
  for (const [no, v] of Object.entries(month))
    if (typeof v === 'number') month[no] = { due: v, items: [{ amt: v, date: '' }] };

// Money position of one flat for a month. rec = payment record or undefined.
const flatMoney = (rec) => {
  const due = rec ? rec.due : state.fee;
  const paid = rec ? rec.items.reduce((s, i) => s + i.amt, 0) : 0;
  return { due, paid, remaining: Math.max(0, due - paid) };
};

// ---- Selected month: shared by all pages for this browser tab ----
const MONTH_KEY = 'apt-month';
const getMonth = () => sessionStorage.getItem(MONTH_KEY) || todayMonth();

// Connects the page's <input type="month" id="month"> and calls onChange when it changes.
function setupMonth(onChange) {
  const monthEl = $('month');
  monthEl.value = getMonth();
  monthEl.addEventListener('change', () => {
    if (!monthEl.value) { monthEl.value = getMonth(); return; }
    sessionStorage.setItem(MONTH_KEY, monthEl.value);
    onChange();
  });
  return monthEl;
}

// ---- Header, menu and showing the page ----
// render: the page's own function that draws its content.
function startPage(render) {
  if (!user) return;
  $('name').textContent = user;
  $('logout').addEventListener('click', () => {
    sessionStorage.removeItem('user');
    location.href = 'login.html';
  });
  $('app-header').hidden = false;
  $('tabs').hidden = false;
  $('app').hidden = false;
  render();
}
