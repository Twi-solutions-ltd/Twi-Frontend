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

// Top search opens the Search page
$('#globalSearch').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = $('#globalInput').value.trim();
  if (q) location.href = '../search/index.html?q=' + encodeURIComponent(q);
});

// View All / Show Less
document.querySelectorAll('[data-toggle]').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.' + button.dataset.toggle).forEach((el) => el.classList.toggle('hidden'));
    button.textContent = button.textContent === 'View All' ? 'Show Less' : 'View All';
  });
});

document.querySelectorAll('.view-class').forEach((button) => {
  button.addEventListener('click', () =>
    openModal('Introduction to Product Design', ['Monday, 2 November', button.dataset.time, 'Live Class'])
  );
});

// Track filter (sample numbers: replace with data from your backend)
const stats = {
  'Overview All tracks': [1248, 1, 64, 18],
  'Product Design': [320, 1, 21, 4],
  'Data Analysis': [210, 1, 12, 3],
  'Copywriting': [145, 1, 8, 2]
};
$('#overview').addEventListener('change', (e) => {
  ['total', 'cohorts', 'pending', 'classes'].forEach((id, i) => {
    $('#' + id).textContent = stats[e.target.value][i];
  });
});
