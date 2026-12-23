const $ = (id) => document.getElementById(id);
const fields = ['description', 'amount', 'type', 'category', 'date'];
const money = (n) => n.toLocaleString('en-IN', { style: 'currency', currency: 'INR' });

const load = () => {
  try {
    return JSON.parse(localStorage.getItem('transactions')) || [];
  } catch {
    return [];
  }
};

let transactions = load();
let editingId = null;

const total = (type) =>
  transactions.filter((t) => t.type === type).reduce((sum, { amount }) => sum + amount, 0);

const makeButton = (text, label, onClick) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = text;
  button.setAttribute('aria-label', label);
  button.addEventListener('click', onClick);
  return button;
};

const render = () => {
  const income = total('income');
  const expense = total('expense');
  $('income').textContent = money(income);
  $('expense').textContent = money(expense);
  $('balance').textContent = money(income - expense);

  const filter = $('filter').value;
  const shown = transactions.filter((t) => filter === 'all' || t.type === filter);

  $('list').replaceChildren(...shown.map((t) => {
    const { id, description, amount, type, category, date } = t;
    const item = document.createElement('li');
    const info = document.createElement('span');
    const value = document.createElement('strong');
    info.textContent = `${description} (${category}, ${date})`;
    value.textContent = `${type === 'income' ? '+' : '−'}${money(amount)}`;
    value.className = type;
    item.append(
      info,
      value,
      makeButton('Edit', `Edit ${description}`, () => startEdit(t)),
      makeButton('Delete', `Delete ${description}`, () => remove(id)),
    );
    return item;
  }));

  $('empty').textContent = shown.length ? '' : 'Nothing here yet. Add a transaction to see it listed.';
};

const save = () => {
  localStorage.setItem('transactions', JSON.stringify(transactions));
  render();
};

const resetForm = () => {
  editingId = null;
  $('form').reset();
  $('error').textContent = '';
  $('form-title').textContent = 'Add a transaction';
  $('save').textContent = 'Add transaction';
  $('cancel').hidden = true;
};

const startEdit = (t) => {
  editingId = t.id;
  fields.forEach((f) => { $(f).value = t[f]; });
  $('form-title').textContent = 'Edit transaction';
  $('save').textContent = 'Save changes';
  $('cancel').hidden = false;
  $('description').focus();
};

const remove = (id) => {
  transactions = transactions.filter((t) => t.id !== id);
  if (id === editingId) resetForm();
  save();
};

const validate = ({ description, amount, type, category, date }) => {
  if (!description) return 'Enter a description.';
  if (!(amount > 0)) return 'Enter an amount greater than 0.';
  if (!type) return 'Choose a type.';
  if (!category) return 'Choose a category.';
  if (!date) return 'Choose a date.';
  return '';
};

$('form').addEventListener('submit', (event) => {
  event.preventDefault();
  const entry = Object.fromEntries(fields.map((f) => [f, $(f).value.trim()]));
  entry.amount = Number(entry.amount);

  const error = validate(entry);
  $('error').textContent = error;
  if (error) return;

  if (editingId) {
    transactions = transactions.map((t) => (t.id === editingId ? { ...entry, id: t.id } : t));
  } else {
    transactions.push({ ...entry, id: Date.now() });
  }
  resetForm();
  save();
});

$('export').addEventListener('click', () => {
  const quote = (v) => `"${String(v).replaceAll('"', '""')}"`;
  const rows = [fields, ...transactions.map((t) => fields.map((f) => t[f]))];
  const csv = rows.map((row) => row.map(quote).join(',')).join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  link.download = 'transactions.csv';
  link.click();
  URL.revokeObjectURL(link.href);
});

const setTheme = (theme) => {
  document.documentElement.dataset.theme = theme;
  $('theme').textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
  localStorage.setItem('theme', theme);
};

$('theme').addEventListener('click', () =>
  setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
$('cancel').addEventListener('click', resetForm);
$('filter').addEventListener('change', render);

setTheme(localStorage.getItem('theme') || 'light');
render();