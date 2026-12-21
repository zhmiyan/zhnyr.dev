// Each key in `stops` names an opposing unit. The value explains that pairing.
const units = {
  cavalry: { name: 'Cavalry', stops: {
    archer: 'The rider closes the distance before the archer can draw again.',
    guard: 'The horse circles behind the guard’s heavy shield.'
  } },
  archer: { name: 'Archer', stops: {
    pike: 'An arrow can reach the pikeman from well beyond the spear tip.',
    mage: 'An arrow interrupts the spell before the mage can finish casting.'
  } },
  pike: { name: 'Pikeman', stops: {
    cavalry: 'A braced pike stops the charge before the rider can strike.',
    rogue: 'The pike keeps the rogue’s short blades out of reach.'
  } },
  guard: { name: 'Guard', stops: {
    archer: 'The guard advances behind a shield wide enough to catch the arrows.',
    rogue: 'The rogue’s knives can’t pierce the guard’s plate armor.'
  } },
  mage: { name: 'Mage', stops: {
    guard: 'Fire sweeps around the shield and forces the guard back.',
    pike: 'A burst of flame burns through the wooden pike shaft.'
  } },
  rogue: { name: 'Rogue', stops: {
    cavalry: 'The rogue scatters caltrops in the path of the charge.',
    mage: 'The rogue slips past the spell and catches the mage off guard.'
  } }
};

function pair(enemies, team) {
  // Assign slots, not names. Two pikemen can each stop a rider; one cannot
  // stop both. Reassign earlier matches if a later one needs that slot.
  const assigned = team.map(() => -1);
  function cover(enemyIndex, tried) {
    for (const [slot, id] of team.entries()) {
      if (tried.has(slot) || !units[id]?.stops[enemies[enemyIndex]]) continue;
      tried.add(slot);
      if (assigned[slot] === -1 || cover(assigned[slot], tried)) {
        assigned[slot] = enemyIndex;
        return true;
      }
    }
    return false;
  }
  enemies.forEach((_, i) => cover(i, new Set()));
  const defenders = enemies.map(() => null);
  assigned.forEach((target, slot) => {
    if (target !== -1) defenders[target] = team[slot];
  });
  return { defenders, won: defenders.every(Boolean) };
}

if (typeof module !== 'undefined') module.exports = { pair, units };
