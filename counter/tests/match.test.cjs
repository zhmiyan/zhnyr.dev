const test = require('node:test');
const assert = require('node:assert/strict');
const { pair, units } = require('../match.js');

test('save the flexible rogue for the mage regardless of team order', () => {
  const outcome = pair(['cavalry', 'archer', 'mage'], ['guard', 'rogue', 'pike']);
  assert.equal(outcome.won, true);
  assert.deepEqual(outcome.defenders, ['pike', 'guard', 'rogue']);
});

test('one missed unit means defeat, even when two have counters', () => {
  const outcome = pair(['cavalry', 'archer', 'mage'], ['pike', 'guard', 'guard']);
  assert.equal(outcome.won, false);
  assert.deepEqual(outcome.defenders, ['pike', 'guard', null]);
});

test('two identical attackers cannot share one defender', () => {
  const enemies = ['cavalry', 'cavalry', 'archer'];
  assert.equal(pair(enemies, ['pike', 'guard', '']).won, false);
  assert.equal(pair(enemies, ['pike', 'guard', 'pike']).won, true);
  assert.deepEqual(pair(enemies, ['', '', '']).defenders, [null, null, null]);
});

test('every unit has two different counters and no mirror wins', () => {
  for (const [id, unit] of Object.entries(units)) {
    assert.equal(Object.keys(unit.stops).length, 2);
    assert.equal(Object.values(units).filter(u => u.stops[id]).length, 2);
    assert.equal(unit.stops[id], undefined);
  }
});

test('all ordered lineups match an independent exhaustive comparison', () => {
  const triples = ids => ids.flatMap(a => ids.flatMap(b => ids.map(c => [a,b,c])));
  const ids = Object.keys(units);
  const teams = triples([...ids, '']);
  const orders = ['012', '021', '102', '120', '201', '210'];
  for (const enemies of triples(ids)) {
    for (const team of teams) {
      const best = Math.max(...orders.map(order => enemies.reduce((score, id, i) =>
        score + Number(Boolean(units[team[order[i]]]?.stops[id])), 0)));
      const { won, defenders } = pair(enemies, team);
      assert.equal(defenders.filter(Boolean).length, best);
      assert.equal(won, best === enemies.length);
      const available = team.slice();
      defenders.forEach((id, i) => {
        if (id === null) return;
        assert.ok(units[id].stops[enemies[i]]);
        const slot = available.indexOf(id);
        assert.notEqual(slot, -1);
        available.splice(slot, 1);
      });
    }
  }
});
