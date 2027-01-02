const filter = document.querySelector('.reward-filter');
const rows = [...document.querySelectorAll('[data-type]')];
const buttons = [...filter.querySelectorAll('[data-kind]')];
function show(kind) {
  for (const row of rows) row.hidden = kind !== 'All' && row.dataset.type !== kind;
  for (const button of buttons) button.setAttribute('aria-pressed', String(kind === button.dataset.kind));
  const count = rows.filter(row => !row.hidden).length;
  filter.querySelector('[data-count]').textContent = count + ' of ' + rows.length + ' codes';
}
for (const button of buttons) button.addEventListener('click', () => show(button.dataset.kind));
show('All');
filter.hidden = false;

const plan = document.querySelector('.reward-plan');
if (plan) {
  const checks = [...document.querySelectorAll('.plan-check input')];
  function update() {
    const minutes = checks.reduce((sum, check) => sum + (check.checked ? Number(check.value) : 0), 0);
    const hours = Math.floor(minutes / 60);
    plan.querySelector('output').textContent = (hours ? hours + ' h ' : '') + minutes % 60 + ' min';
  }
  for (const check of checks) {
    check.parentElement.hidden = false;
    check.addEventListener('change', update);
  }
  plan.querySelector('[data-clear-plan]').addEventListener('click', () => {
    for (const check of checks) check.checked = false;
    update();
  });
  plan.hidden = false;
  update();
  window.addEventListener('pageshow', update);
}
