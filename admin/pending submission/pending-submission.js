// ===== Shared UI =====
const $ = (s) => document.querySelector(s);

function toast(message) {
  const t = $('.toast');
  t.textContent = message;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 2200);
}

function openModal(title, lines) {
  $('#infoTitle').textContent = title;
  $('#infoBody').replaceChildren(...lines.map((line) => {
    const p = document.createElement('p');
    p.textContent = line;
    return p;
  }));
  $('#info').showModal();
}

$('.menu').addEventListener('click', () => $('.sidebar').classList.toggle('open'));
$('.bell').addEventListener('click', () => toast('You have 4 new notifications'));
$('.logout').addEventListener('click', () => {
  if (confirm('Log out of the admin panel?')) toast('Logged out (demo)');
});
document.querySelectorAll('[data-soon]').forEach((a) =>
  a.addEventListener('click', (e) => { e.preventDefault(); toast(a.textContent + ' page is not built yet'); })
);

// ===== Data (replace with your API) =====
const data = [
  {
    "name": "Anoochie Jenifer",
    "id": "TWI2026/0009",
    "assignment": "Mobile Navigation",
    "cohort": 1,
    "submitted": "Sunday, 9:30 PM",
    "track": "Product Design",
    "status": "Awaiting Review"
  },
  {
    "name": "Chisom Okeke",
    "id": "TWI2026/0493",
    "assignment": "Mobile Navigation",
    "cohort": 1,
    "submitted": "Sunday, 9:30 PM",
    "track": "Product Design",
    "status": "Awaiting Review"
  },
  {
    "name": "Adesewa Ogunleye",
    "id": "TWI2026/0689",
    "assignment": "Mobile Navigation",
    "cohort": 1,
    "submitted": "Sunday, 9:30 PM",
    "track": "Product Design",
    "status": "Awaiting Review"
  }
];
const columns = ["name", "assignment", "cohort", "submitted", "track", "status"];
const PER_PAGE = 10;
let current = 1;

function cell(text, className) {
  const td = document.createElement('td');
  td.textContent = text;
  if (className) td.className = className;
  return td;
}

function pageButton(label, target, disabled, active) {
  const b = document.createElement('button');
  b.className = 'page' + (active ? ' active' : '');
  b.textContent = label;
  b.disabled = disabled;
  b.addEventListener('click', () => { current = target; render(); });
  return b;
}

function filtered() {
  const q = $('#q').value.trim().toLowerCase();
  return data.filter((row) =>
    (!q || [row.name, row.id, row.track].join(' ').toLowerCase().includes(q)) &&
    (!$('#track').value || row.track === $('#track').value) &&
    (!$('#cohort').value || String(row.cohort) === $('#cohort').value) &&
    (!$('#status').value || row.status === $('#status').value)
  );
}

function render() {
  const list = filtered();
  const total = Math.max(1, Math.ceil(list.length / PER_PAGE));
  current = Math.min(current, total);
  const visible = list.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  $('#rows').replaceChildren(...visible.map((row) => {
    const tr = document.createElement('tr');
    columns.forEach((key) => {
      const style = key === 'status' ? 'status ' + row.status.split(' ')[0].toLowerCase() : '';
      tr.append(cell(row[key], style));
    });
    const td = document.createElement('td');
    const view = document.createElement('button');
    view.className = 'view';
    view.textContent = 'View';
    view.addEventListener('click', () => viewRow(row));
    td.append(view);
    tr.append(td);
    return tr;
  }));

  if (!list.length) {
    const tr = document.createElement('tr');
    const td = cell('No results found', 'empty');
    td.colSpan = columns.length + 1;
    tr.append(td);
    $('#rows').append(tr);
  }

  $('#count').textContent = `Showing ${visible.length} of ${list.length}`;
  $('#pages').replaceChildren(
    pageButton('Previous', current - 1, current === 1),
    ...Array.from({ length: total }, (_, i) => pageButton(i + 1, i + 1, false, current === i + 1)),
    pageButton('Next', current + 1, current === total)
  );
  if (typeof afterRender === 'function') afterRender(list);
}

['q', 'track', 'cohort', 'status'].forEach((id) =>
  $('#' + id).addEventListener('input', () => { current = 1; render(); })
);

// Top search filters this table
$('#globalSearch').addEventListener('submit', (e) => e.preventDefault());
$('#globalInput').addEventListener('input', (e) => {
  $('#q').value = e.target.value;
  current = 1;
  render();
});

let awaiting = 64;
let selected = null;

function viewRow(row) {
  selected = row;
  $('#gradeTitle').textContent = row.name;
  $('#gradeInfo').textContent = `${row.assignment} · ${row.track} · ${row.submitted}`;
  $('#gradeForm').elements.score.value = row.score ?? '';
  $('#gradeDialog').showModal();
}

$('#cancel').addEventListener('click', () => $('#gradeDialog').close());
$('#gradeForm').addEventListener('submit', (e) => {
  e.preventDefault();
  if (selected.status === 'Awaiting Review') awaiting--;
  selected.score = e.target.elements.score.value;
  selected.status = 'Reviewed';
  $('#awaiting').textContent = `${awaiting} submissions awaiting review`;
  $('#gradeDialog').close();
  render();
  toast('Grade saved');
});

render();
