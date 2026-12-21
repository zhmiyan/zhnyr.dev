const $ = selector => document.querySelector(selector);
const steps = [...document.querySelectorAll('[data-step]')];
const key = 'counter:walkthrough:v1';
const art = new Map([...$('#art').content.children].map(el => [el.dataset.id, el]));
const picture = id => art.get(id || '').cloneNode(true);
const nameOf = id => units[id]?.name || 'No counter';
const example = win => ({
  enemies: ['cavalry', 'archer', 'mage'],
  team: ['pike', 'guard', win ? 'rogue' : 'guard'],
  slide: 0
});

function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    const valid = (value, empty) => Array.isArray(value) && value.length === 3 &&
      value.every(id => (empty && id === '') || Object.hasOwn(units, id) && typeof id === 'string');
    if (saved && valid(saved.enemies, false) && valid(saved.team, true) &&
        [0, 1, 2, 3].includes(saved.slide)) return saved;
  } catch { /* file:// or storage blocked */ }
  return example(true);
}
let current = restore();

function missingReason(enemy) {
  const choices = Object.keys(units).filter(id => units[id].stops[enemy]);
  const present = current.team.some(id => choices.includes(id));
  const need = choices.map(nameOf).join(' or ');
  return present ? `No free counter. You need another unit: ${need}.`
    : `Your lineup has no answer. Add a counter: ${need}.`;
}

function showPair(index, defenders) {
  const enemy = current.enemies[index], defender = defenders[index];
  $('#enemy-name').textContent = nameOf(enemy);
  $('#reply-name').textContent = nameOf(defender);
  $('#enemy-art').replaceChildren(picture(enemy));
  $('#reply-art').replaceChildren(picture(defender));
  $('#duel').classList.toggle('miss', !defender);
  $('#status').textContent = defender ? 'Countered' : 'Breakthrough';
  $('#reason').textContent = defender ? units[defender].stops[enemy] : missingReason(enemy);
  return `${nameOf(enemy)}. ${nameOf(defender)}. ${$('#reason').textContent}`;
}

function span(text) {
  const el = document.createElement('span');
  el.textContent = text;
  return el;
}

function showSummary({ defenders, won }) {
  const stopped = defenders.filter(Boolean).length;
  $('#summary').classList.toggle('miss', !won);
  $('#score').textContent = `${stopped} of 3 countered`;
  $('#verdict').textContent = won ? 'You win' : 'You lose';
  $('#why').textContent = won ? 'Every attack has its own counter. Your line holds.'
    : stopped === 2 ? 'One unit got through. That’s enough to break your line.'
    : `${3 - stopped} units got through. A single gap is enough to lose.`;
  $('#example').textContent = won ? 'Show a losing example' : 'Show a winning example';
  $('#example').onclick = () => { current = example(!won); go(3); };
  const rows = current.enemies.map((enemy, i) => {
    const defender = defenders[i];
    const row = document.createElement('button');
    row.className = 'pair' + (defender ? '' : ' gap');
    row.title = `Review matchup ${i + 1}`;
    row.setAttribute('aria-label', `${row.title}: ${nameOf(enemy)}, ${nameOf(defender)}`);
    const marker = span(defender ? '✓' : '×');
    marker.className = 'mark';
    row.append(picture(enemy), span(nameOf(enemy)), marker, span(nameOf(defender)), picture(defender));
    row.onclick = () => go(i);
    return row;
  });
  $('#pairs').replaceChildren(...rows);
  return `${$('#verdict').textContent}. ${$('#score').textContent}. ${$('#why').textContent}`;
}

function go(index) {
  if (!steps[index]) return;
  current.slide = index;
  const end = index === 3;
  const outcome = pair(current.enemies, current.team);
  $('#duel').hidden = end;
  $('#summary').hidden = !end;
  const message = end ? showSummary(outcome) : showPair(index, outcome.defenders);
  steps.forEach((button, i) => {
    const title = i === 3 ? 'Result' : nameOf(current.enemies[i]);
    button.querySelector('b').textContent = title;
    button.setAttribute('aria-label', `${i + 1}. ${title}`);
    if (i === index) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  $('#count').textContent = `${index + 1} / 4`;
  $('#prev').disabled = !index;
  $('#next span').textContent = end ? 'Replay' : index === 2 ? 'Show result' : 'Next unit';
  $('#announcement').textContent = `Slide ${index + 1} of 4. ${message}`;
  try { localStorage.setItem(key, JSON.stringify(current)); } catch { /* optional */ }
}

const fields = [...document.querySelectorAll('fieldset')];
function edit(state) {
  [state.enemies, state.team].forEach((ids, side) => {
    const box = fields[side];
    box.replaceChildren(box.querySelector('legend'));
    ids.forEach((id, i) => {
      const label = document.createElement('label');
      const select = document.createElement('select');
      select.setAttribute('aria-label', `${side ? 'Your unit' : 'Opponent unit'} ${i + 1}`);
      for (const [value, unit] of Object.entries(units)) select.add(new Option(unit.name, value));
      if (side) select.add(new Option('Empty', ''));
      select.value = id;
      select.onchange = () => label.firstElementChild.replaceWith(picture(select.value));
      label.append(picture(id), select);
      box.append(label);
    });
  });
}

for (const [id, unit] of Object.entries(units)) {
  const entry = document.createElement('li');
  const name = document.createElement('b');
  name.textContent = unit.name;
  entry.append(picture(id), name, span('stops ' + Object.keys(unit.stops).map(nameOf).join(' or ')));
  $('#reference ol').append(entry);
}
$('#edit').onclick = () => { edit(current); $('#setup').showModal(); };
$('#win').onclick = () => edit(example(true));
$('#loss').onclick = () => edit(example(false));
$('#setup form').onsubmit = event => {
  event.preventDefault();
  const [enemies, team] = fields.map(field => [...field.querySelectorAll('select')].map(el => el.value));
  current = { enemies, team, slide: 0 };
  $('#setup').close();
  go(0);
};
$('#guide').onclick = () => $('#reference').showModal();
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) dialog.close();
  });
}
steps.forEach((button, i) => { button.onclick = () => go(i); });
$('#prev').onclick = () => go(current.slide - 1);
$('#next').onclick = () => go((current.slide + 1) % steps.length);
document.addEventListener('keydown', e => {
  if ($('dialog[open]') || e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
  const destination = { ArrowLeft: current.slide - 1, ArrowRight: current.slide + 1, Home: 0, End: 3 }[e.key];
  if (destination !== undefined) { e.preventDefault(); go(destination); }
});
go(current.slide);
