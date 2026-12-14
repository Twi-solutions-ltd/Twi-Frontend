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
    "cohort": 1,
    "rank": 2,
    "track": "Product Design",
    "status": "Active",
    "last": "Today"
  },
  {
    "name": "Adebayo Oladipo",
    "id": "TWI2026/0489",
    "cohort": 1,
    "rank": 30,
    "track": "Data Analysis",
    "status": "Active",
    "last": "Today"
  },
  {
    "name": "Adesewa Ogunleye",
    "id": "TWI2026/0689",
    "cohort": 1,
    "rank": 12,
    "track": "Content Creation",
    "status": "Active",
    "last": "Today"
  },
  {
    "name": "Abel Lawrence",
    "id": "TWI2026/0420",
    "cohort": 1,
    "rank": 12,
    "track": "Product Design",
    "status": "Active",
    "last": "Today"
  },
  {
    "name": "Adam Adaeye",
    "id": "TWI2026/0189",
    "cohort": 1,
    "rank": 14,
    "track": "Product Design",
    "status": "Active",
    "last": "Today"
  },
  {
    "name": "Alison Dan",
    "id": "TWI2026/0491",
    "cohort": 1,
    "rank": 6,
    "track": "Front End",
    "status": "Active",
    "last": "Yesterday"
  },
  {
    "name": "Blessing Shaman",
    "id": "TWI2026/0492",
    "cohort": 1,
    "rank": 9,
    "track": "AI Automation",
    "status": "Active",
    "last": "Today"
  },
  {
    "name": "Chiamaka Eze",
    "id": "TWI2026/0289",
    "cohort": 1,
    "rank": 12,
    "track": "Copywriting",
    "status": "Active",
    "last": "Today"
  },
  {
    "name": "Chidera Nnamani",
    "id": "TWI2026/0089",
    "cohort": 1,
    "rank": 12,
    "track": "Ghostwriting",
    "status": "Active",
    "last": "Today"
  },
  {
    "name": "Chisom Okeke",
    "id": "TWI2026/0493",
    "cohort": 1,
    "rank": 12,
    "track": "Virtual Assistance",
    "status": "Active",
    "last": "Today"
  },
  {
    "name": "Sandra Ekanem",
    "id": "TWI2026/0010",
    "cohort": 1,
    "rank": 2,
    "track": "Product Design",
    "status": "Active",
    "last": "Today"
  },
  {
    "name": "Sandra Nwafor",
    "id": "TWI2026/0494",
    "cohort": 1,
    "rank": 30,
    "track": "Data Analysis",
    "status": "Active",
    "last": "Today"
  },
  {
    "name": "Sandra Chigozie",
    "id": "TWI2026/0421",
    "cohort": 1,
    "rank": 12,
    "track": "Product Design",
    "status": "Active",
    "last": "Today"
  },
  {
    "name": "Sandra Oladipo",
    "id": "TWI2026/0190",
    "cohort": 1,
    "rank": 14,
    "track": "Copywriting",
    "status": "Active",
    "last": "Today"
  }
];
const columns = ["name", "id", "cohort", "rank", "track", "status", "last"];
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

function viewRow(s) {
  openModal(s.name, [`Student ID: ${s.id}`, `Track: ${s.track}`, `Cohort: ${s.cohort}`,
    `Leadership position: ${s.rank}`, `Status: ${s.status}`]);
}

let totalStudents = 1248;
$('#add').addEventListener('click', () => $('#addDialog').showModal());
$('#cancel').addEventListener('click', () => $('#addDialog').close());
$('#addForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const form = new FormData(e.target);
  const id = form.get('id').trim();
  if (data.some((s) => s.id.toLowerCase() === id.toLowerCase())) return toast('That student ID already exists');
  data.unshift({ name: form.get('name').trim(), id, cohort: 1, rank: '-', track: form.get('track'), status: 'Active', last: 'Today' });
  $('#total').textContent = (++totalStudents).toLocaleString();
  e.target.reset();
  $('#addDialog').close();
  current = 1;
  render();
  toast('Student added');
});

render();
