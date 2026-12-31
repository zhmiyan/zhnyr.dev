import * as T from '../vendor/three.module.js';
import { traveler } from './traveler.js';
// Render only on a wardrobe edit. Copy a portrait from the existing buffer immediately
// before the world clears it. A second WebGL canvas would double the context cost.
export function fittingMirror(book, renderer) {
  const stage = new T.Scene(),
    camera = new T.OrthographicCamera(-0.9, 0.9, 1.2, -1.2, 0.1, 12);
  stage.background = new T.Color('#b2d5bd');
  const key = new T.DirectionalLight(0xffeed5, 2.04);
  key.position.set(-3, 5, -4);
  const rim = new T.DirectionalLight(0xfff3c9, 1.8);
  rim.position.set(2, 2, 3);
  stage.add(key, rim, new T.HemisphereLight(0xfff6ed, 0xdde9e4, 1.86));
  camera.position.set(0, 1.64, -5);
  camera.lookAt(0, 1, 0);
  let request;
  function preview(canvas, look, angle, earned) {
    request = { canvas, look: { ...look }, angle, earned };
  }
  function paint() {
    if (!request) return;
    const { canvas, look, angle, earned } = request;
    request = null;
    if (!canvas.isConnected || !canvas.offsetWidth) return;
    const avatar = traveler(book, look);
    avatar.portrait(angle, earned);
    // Fit the actual rotated geometry, including the tips of wide back pieces.
    // This runs on a fitting edit, never during an ordinary world frame.
    const extent = new T.Box3().setFromObject(avatar.model, true);
    const halfWidth = Math.max(Math.abs(extent.min.x), Math.abs(extent.max.x));
    camera.zoom = Math.min(1, 0.83 / Math.max(0.01, halfWidth));
    camera.updateProjectionMatrix();
    stage.add(avatar.model);
    const source = renderer.domElement,
      prev = renderer.getViewport(new T.Vector4());
    const height = Math.min(560, Math.floor((source.width * 4) / 3), source.height),
      width = Math.floor(height * 0.75),
      dpr = renderer.getPixelRatio();
    try {
      renderer.setViewport(0, 0, width / dpr, height / dpr);
      renderer.render(stage, camera);
      canvas
        .getContext('2d')
        .drawImage(
          source,
          0,
          source.height - height,
          width,
          height,
          0,
          0,
          canvas.width,
          canvas.height,
        );
      canvas.dataset.painted = JSON.stringify(look);
    } finally {
      renderer.setViewport(prev);
      avatar.dispose();
    }
  }
  return { preview, paint };
}
