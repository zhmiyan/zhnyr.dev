import { paths } from '../content/haven.js';
import { channels, flow, hint, turn, startTiles } from '../core/dew.js';
import { el, line, note, detail, button, icon, link } from './ui.js';
const directions = ['north', 'east', 'south', 'west'];
function square(i, ports, source, wet, tip, tap) {
  const spring = i === source,
    flower = !spring && !(ports & (ports - 1));
  const tile = button('', tap, 'water-tile');
  tile.dataset.square = i;
  tile.dataset.ports = ports;
  tile.dataset.tip = tip ? 'yes' : 'no';
  tile.classList.toggle('flowing', wet);
  tile.disabled = spring || ports === 15;
  const exits = [];
  directions.forEach((side, k) => {
    if (ports & (1 << k)) {
      exits.push(side);
      tile.append(el('i', side));
    }
  });
  const center = el(
    'span',
    spring ? 'spring' : flower ? 'bud' : 'joint',
    spring ? icon('tea') : flower ? icon('meadow') : null,
  );
  tile.append(center);
  tile.setAttribute(
    'aria-label',
    `${spring ? 'Spring' : flower ? 'Flower' : 'Channel'} ${i + 1}: ${exits.join(', ')}. ${wet ? 'Wet' : 'Dry'}.${tip ? ' Turn this tile.' : ''}`,
  );
  return tile;
}
export function dew({ h, draft, refresh, act }) {
  const id = draft.plot || h.place,
    board = channels(id),
    name = paths[id].name;
  const back = link('Snailhaven', 'haven', 'home');
  if (h.haven[id]?.wet && !draft.replayDew)
    return [
      el(
        'div',
        'dew-done',
        icon('meadow'),
        detail(`${name} is watered!`, 'This plot stays in bloom. Your pearl is in the bag.'),
      ),
      note(
        h.haven[id].roof
          ? 'Grant all three wishes to light the cottage.'
          : 'Rescue the family in Roam, then give them a cottage here.',
      ),
      back,
      button('Replay · no reward', () => {
        draft.replayDew = id;
        delete draft.tiles?.[id];
        refresh();
      }),
    ].map((n, i) => {
      if (!i) n.dataset.watered = 'yes';
      return n;
    });
  const saved = !!h.haven[id]?.wet;
  const stash = (draft.tiles ??= {});
  const tiles = (stash[id] ??= startTiles(id)),
    wet = flow(board, tiles),
    done = wet.size === tiles.length;
  const grid = el('div', 'dew-board');
  grid.id = 'dew-board';
  grid.style.setProperty('--n', board.size);
  tiles.forEach((m, i) =>
    grid.append(
      square(i, m, board.source, wet.has(i), draft.hint === i, () => {
        tiles[i] = turn(m);
        draft.hint = -1;
        refresh();
      }),
    ),
  );
  const reset = button(
    'Reset',
    () => {
      delete stash[id];
      draft.hint = -1;
      refresh();
    },
    '',
    'undo',
  );
  reset.id = 'dew-reset';
  const help = button(
    'Hint',
    () => {
      draft.hint = hint(board, tiles);
      refresh();
    },
    '',
    'Spark',
  );
  help.id = 'dew-hint';
  help.disabled = done;
  const finish = saved
    ? back
    : act(
        done ? 'Let it flow · +1 pearl' : `Connect ${tiles.length - wet.size} more · +1 pearl`,
        'irrigate',
        { place: id, tiles },
        done,
        'gold',
      );
  return [
    line(
      icon('tea'),
      detail(name, `${wet.size}/${tiles.length} channels flowing${saved ? ' · practice' : ''}`),
      saved ? reset : back,
    ),
    note(
      done
        ? 'Every channel is flowing!'
        : draft.hint >= 0
          ? 'Turn the golden square once, then follow the water.'
          : 'Tap a tile to turn it clockwise. Connect every square to the blue spring. The flowers open when water reaches them.',
    ),
    grid,
    saved ? line(help, finish) : line(reset, help),
    saved ? null : finish,
  ].filter(Boolean);
}
