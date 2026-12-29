import { el, button } from './ui.js';
export function photoButton({ photograph, notify }, name) {
  const error = () => notify('No photo this time. Try again in 3D mode.');
  return button(
    'Photo',
    () => {
      try {
        const photo = photograph();
        if (!photo) return error();
        photo.toBlob((blob) => {
          if (!blob) return error();
          const a = el('a');
          a.download = `shellbound-${name}.png`;
          a.href = URL.createObjectURL(blob);
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        }, 'image/png');
      } catch {
        error();
      }
    },
    'gold',
    'photo',
  );
}
