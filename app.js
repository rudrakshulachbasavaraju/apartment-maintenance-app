// Shared code for home.html (summary), flats.html and expenses.html.
// Each page loads this file first, then runs its own small script.

// ---- Auth guard ----
const user = sessionStorage.getItem('user');
if (!user) location.replace('login.html');
// Only admins can change data. Members can view and print.
const isAdmin = sessionStorage.getItem('role') === 'admin';

// ---- Helpers ----
const $ = (id) => document.getElementById(id);
const rupee = (n) => (n < 0 ? '−₹' : '₹') + Math.abs(n).toLocaleString('en-IN');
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
const save = () => { if (isAdmin) localStorage.setItem(KEY, JSON.stringify(state)); };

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

// 'paid' | 'partial' | 'unpaid'. New payments are always in full; 'partial' is only for older records.
const flatStatus = ({ paid, remaining }) => remaining === 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid';
const STATUS_LABEL = { paid: 'Paid', partial: 'Partial', unpaid: 'Unpaid' };

// '2026-12-05' → '05 Dec 2026'. Old payments saved without a date show 'earlier'.
function fmtDate(iso) {
  if (!iso) return 'earlier';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

const expensesFor = (month) =>
  state.expenses.filter((e) => e.date.startsWith(month)).sort((a, b) => a.date.localeCompare(b.date));

// Money left over from every month before this one: plus or minus.
function previousBalance(month) {
  let total = 0;
  for (const [m, flats] of Object.entries(state.payments))
    if (m < month) for (const rec of Object.values(flats)) total += flatMoney(rec).paid;
  for (const e of state.expenses)
    if (e.date.slice(0, 7) < month) total -= e.amount;
  return total;
}

// Totals for one month, used by the summary page and the print report.
function monthSummary(month) {
  const paidMap = state.payments[month] ?? {};
  let collected = 0, expected = 0, withDues = 0;
  for (const f of state.flats) {
    const { due, paid, remaining } = flatMoney(paidMap[f.no]);
    collected += paid; expected += due;
    if (remaining > 0) withDues++;
  }
  const spent = expensesFor(month).reduce((s, e) => s + e.amount, 0);
  const previous = previousBalance(month);
  return { expected, collected, pending: expected - collected, withDues, spent, previous, balance: previous + collected - spent };
}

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
    sessionStorage.removeItem('role');
    location.href = 'login.html';
  });
  if (isAdmin) {
    const link = cell('a', '👥 Users', 'button');
    link.href = 'users.html';
    $('logout').before(link);
  } else {
    $('logout').before(cell('span', 'View only', 'badge partial'));
  }
  $('app-header').hidden = false;
  $('tabs').hidden = false;
  $('app').hidden = false;
  render();
}
