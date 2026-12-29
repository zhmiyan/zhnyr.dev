import { plan } from '../core/workshop.js';
import { ledgerOf } from '../core/market.js';
const $ = (id) => document.getElementById(id);
function el(tag, text) {
  const e = document.createElement(tag);
  e.textContent = text;
  return e;
}
function button(id, text, action) {
  const b = el('button', text);
  b.id = id;
  b.onclick = action;
  return b;
}
export function doorLabel(r) {
  if (!r.cottage) return r.open ? 'Guest tools open' : 'Owner tools';
  if (r.key) return 'Spare key · both rooms';
  return r.cottage.bedroom
    ? 'Both rooms open'
    : r.cottage.front
      ? 'Front open · private bedroom'
      : 'Key only';
}
// Roof selection and looking inside are private previews until a confirmed action.
export function homeDesk(book, submit, refresh) {
  const { paints, cottageCost } = book.workshop,
    area = $('house-info');
  let color,
    cut,
    confirming = false;
  function reset(row) {
    color = row.cottage?.roof ?? 'clay';
    cut = false;
    confirming = false;
  }
  for (const [k, v] of Object.entries(paints)) {
    const swatch = button('roof-' + k, '', () => {
      color = k;
      confirming = false;
      refresh();
    });
    swatch.dataset.roof = k;
    swatch.setAttribute('aria-label', `Roof: ${k}`);
    swatch.title = k;
    swatch.style.setProperty('--roof-color', v);
    $('roof-colors').append(swatch);
  }
  $('cutaway').onclick = () => {
    cut = !cut;
    refresh();
  };
  function draw(r, p, guests, pending) {
    const built = !!r.cottage,
      preview = { ...r, cottage: { front: true, bedroom: false, ...r.cottage, roof: color } };
    $('house-title').textContent = built ? 'Cottage keys' : 'Two-room cottage';
    $('cutaway').textContent = cut ? 'See roof' : 'Look inside';
    $('cutaway').setAttribute('aria-pressed', String(cut));
    $('roof-label').hidden = $('roof-colors').hidden = built && !r.mine;
    for (const swatch of $('roof-colors').children)
      swatch.setAttribute('aria-pressed', String(color === swatch.dataset.roof));
    const badge = el(
      'p',
      built
        ? doorLabel(r)
        : 'A timber frame, two rooms and a fitted quilt bed on square 1. Your existing workshop stays in place.',
    );
    area.replaceChildren(badge);
    if (!r.mine) {
      area.append(
        el(
          'p',
          !built
            ? 'Preview only. Claim a vacant plot before building.'
            : r.key
              ? 'Your key opens both rooms and the tools. You cannot edit the deed.'
              : 'Walk through open doors. The owner can give one visitor a spare key.',
        ),
      );
      return {
        preview,
        cut,
        message: built
          ? 'Visiting · view only'
          : `Deed ${book.workshop.fee} · Cottage ${cottageCost} copper`,
        commit: false,
      };
    }
    if (!built) {
      area.append(
        el(
          'p',
          'The front opens to visitors. The bedroom starts locked. Pick a finish above, then walk in from the road.',
        ),
      );
      const price = p.kit?.cottage ? 0 : cottageCost;
      const result = plan(book, p, r, { op: 'raise', dye: color });
      return {
        preview,
        cut,
        message:
          result.error ??
          (price
            ? `${ledgerOf(p).copper - price} copper left · +${price * 5} Construction XP`
            : 'Use your packed frame for free.'),
        label: price ? `Raise · ${price} copper` : 'Use packed kit',
        blocked: !!result.error,
        commit: true,
        apply: () => submit('raise', { dye: color }),
      };
    }
    if (confirming) {
      area.replaceChildren(
        el('strong', 'Pack just the cottage?'),
        el(
          'p',
          'The walls, roof and bed go in your crate. Your spare key expires. Your deed and workshop pieces stay put.',
        ),
        button('keep-house', 'Keep cottage', () => {
          confirming = false;
          refresh();
        }),
        button('confirm-lower', 'Pack frame & bed', () => {
          confirming = false;
          submit('lower');
        }),
      );
    } else {
      const doors = el('div', '');
      doors.className = 'door-pair';
      for (const [id, label] of [
        ['front', 'Front'],
        ['bedroom', 'Bedroom'],
      ]) {
        const open = r.cottage[id];
        const btn = button('door-' + id, `${open ? 'Lock' : 'Open'} ${label.toLowerCase()}`, () =>
          submit('door', { room: id }),
        );
        btn.disabled = id === 'bedroom' && !r.cottage.front;
        btn.title = open ? 'Only you and your keyholder can enter.' : 'Anyone can enter.';
        doors.append(btn);
      }
      const title = el('strong', r.holder ? `Key held by ${r.holder}` : 'One spare key');
      title.id = 'key-heading';
      area.append(doors, title);
      if (r.holder)
        area.append(button('recall-key', 'Recall key', () => submit('spare', { guest: 0 })));
      else if (!guests.length)
        area.append(el('small', 'Bring a friend to the plot to give them a key.'));
      else
        for (const guest of guests)
          area.append(
            button('give-' + guest.number, `Give key to ${guest.name} · #${guest.number}`, () =>
              submit('spare', { guest: guest.number }),
            ),
          );
      area.append(
        el(
          'small',
          'The key opens both rooms and tools across visits. It never grants building rights.',
        ),
        button('lower-house', 'Pack cottage…', () => {
          confirming = true;
          refresh();
          $('instructions').scrollTop = 0;
        }),
      );
    }
    if (pending) for (const b of area.querySelectorAll('button')) b.disabled = true;
    const changed = color !== r.cottage.roof;
    return {
      preview,
      cut,
      commit: !confirming && changed,
      label: 'Paint roof',
      message: changed ? 'Free repaint · preview only' : 'Guest tools are separate from entry.',
      apply: () => submit('roof', { dye: color }),
    };
  }
  return { reset, draw };
}
// Copy the last settled, in-game miniature. Never put a profile, guest list,
// key, balance or UI overlay in the download.
export function postcard(lot, canvas) {
  if (!canvas.dataset.painted || canvas.dataset.requested !== canvas.dataset.painted) return false;
  const photo = document.createElement('canvas');
  photo.width = 1160;
  photo.height = 1080;
  const c = photo.getContext('2d');
  c.fillStyle = '#fff2d6';
  c.fillRect(0, 0, 1160, 1080);
  c.drawImage(canvas, 0, 0, 580, 450, 40, 40, 1080, 838);
  c.lineWidth = 2;
  c.strokeStyle = '#977447';
  c.strokeRect(26, 26, 1108, 1028);
  c.fillStyle = '#1d4a40';
  c.font = '610 77px Field,serif';
  c.fillText(`${lot.name} Cottage`, 59, 983, 740);
  c.fillStyle = '#86472a';
  c.font = '860 28px Trail,sans-serif';
  c.textAlign = 'right';
  c.fillText('F A R L A N D S', 1095, 954);
  c.font = '720 27px Trail,sans-serif';
  c.fillText('Windmill Vale', 1095, 995);
  const link = document.createElement('a');
  link.download = `Farlands-${lot.id}.png`;
  link.href = photo.toDataURL('image/png');
  link.click();
  return true;
}
