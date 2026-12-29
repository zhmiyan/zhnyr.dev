import { level } from './mastery.js';
import { ledgerOf } from './market.js';
export const blank = () => ({ rev: 0, name: '', open: false, tiles: [] });
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const reject = (error) => ({ error });
function connected(tiles) {
  const seen = new Set([4]);
  for (const i of seen) {
    for (const j of [i - 3, i + 3, i - 1, i + 1]) {
      if (tiles[j] && Math.abs((i % 3) - (j % 3)) <= 1) seen.add(j);
    }
  }
  return tiles.every((t, i) => !t || seen.has(i));
}
// Pure preview and pricing. Authority (owner/helper/visitor) stays in the room.
export function plan(book, p, previous, command) {
  const { op, cell, part, turn, dye } = command;
  const { parts, paints, fee } = book.workshop,
    balance = ledgerOf(p);
  const plot = { ...previous, rev: previous.rev + 1, tiles: previous.tiles.slice() };
  const tiles = plot.tiles,
    kit = { ...p.kit };
  let cost = 0,
    xp = 0,
    receipt;
  if (op === 'claim') {
    if (plot.name) return reject('Already claimed.');
    cost = fee;
    plot.name = p.name;
    tiles.push(...Array(9).fill(null));
    tiles[4] = { base: 'pine' };
    receipt = 'Deed signed · center floor included';
  } else {
    if (!plot.name) return reject('Claim this plot first.');
    const pack = (k) => {
      kit[k] = (kit[k] ?? 0) + 1;
    };
    if (op === 'raise') {
      if (plot.cottage || !has(paints, dye)) return reject('Choose an available roof finish.');
      if (tiles[0]?.piece) return reject('Pack the piece on square 1 to make room for the bed.');
      if (kit.cottage) {
        if (!--kit.cottage) delete kit.cottage;
      } else {
        cost = book.workshop.cottageCost;
        xp = cost * 5;
      }
      plot.cottage = { roof: dye, front: true, bedroom: false };
      receipt = 'Cottage raised · bedroom locked';
    } else if (op === 'spare' && plot.cottage) {
      receipt = command.guest === 0 ? 'Spare key recalled' : 'Spare key given';
    } else if (op === 'roof' && plot.cottage) {
      if (!has(paints, dye)) return reject('Choose a roof finish.');
      plot.cottage = { ...plot.cottage, roof: dye };
      receipt = 'Roof repainted';
    } else if (op === 'door' && plot.cottage) {
      const k = command.room;
      if (!['front', 'bedroom'].includes(k)) return reject('Unknown room.');
      const house = { ...plot.cottage, [k]: !plot.cottage[k] };
      if (k === 'front' && !house.front) house.bedroom = false;
      if (!house.front && house.bedroom) return reject('Open the front door first.');
      plot.cottage = house;
      receipt = `${k === 'front' ? 'Front room' : 'Bedroom'} · ${house[k] ? 'open' : 'key only'}`;
    } else if (op === 'lower' && plot.cottage) {
      pack('cottage');
      delete plot.cottage;
      delete plot.spare;
      receipt = 'Cottage packed · spare key returned';
    } else if (op === 'release') {
      if (plot.cottage) pack('cottage');
      delete plot.cottage;
      delete plot.spare;
      tiles.forEach((t, i) => {
        if (!t) return;
        if (i !== 4) pack('floor');
        if (t.piece) pack(t.piece.part);
      });
      plot.tiles = [];
      plot.name = '';
      plot.open = false;
      receipt = 'Workshop packed · plot released';
    } else if (op === 'access') {
      plot.open = !plot.open;
      receipt = plot.open ? 'Guests can use the facilities' : 'Facilities reserved for owner';
    } else {
      if (!Number.isInteger(cell) || cell < 0 || cell >= 9) return reject('Choose a square.');
      if (cell === 0 && plot.cottage) return reject('The fitted bed occupies square 1.');
      const tile = tiles[cell];
      if (op === 'place' || op === 'style') {
        if (
          !has(parts, part) ||
          !has(paints, dye) ||
          !Number.isInteger(turn) ||
          turn < 0 ||
          turn > 3
        )
          return reject('Choose a valid style.');
        const spec = parts[part];
        if (op === 'style' && (!tile || (tile.piece?.part ?? 'floor') !== part))
          return reject('Select the existing piece.');
        if (part === 'floor') {
          if (tile && op === 'place') return reject('Choose a bare square.');
          tiles[cell] = { base: dye };
        } else {
          if (!tile) return reject('Lay a connected floor first.');
          if (tile.piece && op === 'place') return reject('Pack the piece here first.');
          if (spec.edge && !edges(cell).includes(turn))
            return reject('Face an outside edge. Leave the entrance clear.');
          if (spec.w && !spec.edge && cell % 3 === 1)
            return reject('Keep the center aisle clear. Try a side tile.');
          tiles[cell] = { ...tile, piece: { part, turn, dye } };
        }
        receipt = `${op === 'style' ? 'Styled' : 'Placed'} ${spec.label}`;
        if (op === 'place') {
          if (kit[part]) {
            if (!--kit[part]) delete kit[part];
            receipt += ' · from crate';
          } else {
            cost = spec.cost;
            xp = 5 * cost;
          }
        }
      } else if (op === 'remove') {
        if (!tile) return reject('Nothing here to pack.');
        if (tile.piece) {
          pack(tile.piece.part);
          tiles[cell] = { base: tile.base };
        } else {
          if (cell === 4) return reject('The center supports your deck.');
          tiles[cell] = null;
          pack('floor');
        }
        receipt = 'Packed · reuse this piece for free';
      } else return reject('Unknown action.');
      if (!connected(tiles)) return reject('Connect each floor by an edge to the center.');
    }
  }
  if (balance.copper < cost) return reject(`Need ${cost} copper. Deliver an order to Nell.`);
  if (cost) receipt += ` · −${cost} copper`;
  if (xp) receipt += ` · +${xp} Construction XP`;
  const gate = book.threads.fields.cut.options.wright,
    skill = book.skills.construction;
  const total = p.xp.construction ?? 0;
  if (
    xp &&
    level(skill, total).level < gate.requires.level &&
    level(skill, total + xp).level >= gate.requires.level
  )
    receipt += ` · ${gate.label} unlocked`;
  const ledger = {
    ...balance,
    copper: balance.copper - cost,
    revision: balance.revision + 1,
    receipt,
  };
  const player = { ...p, kit, ledger };
  if (xp) player.xp = { ...p.xp, construction: (p.xp.construction ?? 0) + xp };
  return { plot, player, cost, xp, receipt };
}
export function edges(i) {
  return [0, 1, 2, 3].filter((t) => [i < 3, i % 3 === 2, i > 5 && i !== 7, i % 3 === 0][t]);
}
