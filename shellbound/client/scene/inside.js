import {
  Color,
  Group,
  Scene,
  HemisphereLight,
  DirectionalLight,
  PointLight,
  OrthographicCamera,
} from 'three';
import { themes } from '../../content/nook.js';
import { stations, roomWidth, aim, pitch, yaw } from '../roomframe.js';
import { frameAt } from './clearing.js';
import { discard } from './shapes.js';
import { furnishing } from './furnishings.js';
import { glowMoth } from './glow.js';
import { parlor } from './parlor.js';
import { sleepover } from './sleepover.js';

export function interiorScene(part) {
  const scene = new Scene(),
    camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 70);
  const sky = new HemisphereLight(0xfff6ef, 0xffbdb5),
    sun = new DirectionalLight(0xfff1d5),
    fire = new PointLight(0xff802c, 5, 6),
    lamp = new PointLight(0xffc852, 8.2, 5);
  sun.position.set(5, 7, 6);
  fire.position.set(-2.672, 1.15, 0.17);
  scene.add(sky, sun, fire, lamp);
  camera.position.set(
    21 * Math.sin(yaw) * Math.cos(pitch),
    aim + 21 * Math.sin(pitch),
    21 * Math.cos(yaw) * Math.cos(pitch),
  );
  camera.lookAt(0, aim, 0);
  let shell, company, plan, guests, tick, visitor;
  return {
    scene,
    camera,
    sync(model) {
      const { layout, theme, night, gifts, place, poses, pet, dragon, rank } = model;
      const next = JSON.stringify([layout, theme, night, gifts, place, model.swimmer]),
        party = JSON.stringify([poses, pet, dragon, rank, model.glow?.moth, model.glow?.spotted]);
      if (next !== plan) {
        plan = next;
        if (shell) discard(shell);
        shell = new Group();
        scene.add(shell);
        const t = themes[theme];
        scene.background = new Color(night ? 0x192939 : 0xb8dcd2);
        sky.intensity = night ? 1.528 : 2.021;
        sun.intensity = night ? 1.172 : 1.499;
        sun.color.set(night ? 0xffdad4 : 0xfff1d5);
        const at = stations[layout.indexOf('lamp')];
        lamp.visible = !!at && night;
        if (at) lamp.position.set(at[0], 1.462, at[1]);
        parlor(shell, part, model, t);
        layout.forEach((id, i) => {
          if (id) furnishing(shell, part, id, ...stations[i], t, night, model.swimmer);
        });
      }
      if (party !== guests) {
        guests = party;
        if (company) discard(company);
        company = new Group();
        scene.add(company);
        tick = sleepover(company, part, model);
        visitor = model.glow && glowMoth(company, part, model.glow);
        if (visitor) visitor.node.scale.setScalar(0.796);
      }
    },
    frame(w, h, box, time) {
      frameAt(camera, w, h, box, roomWidth);
      tick(time);
      if (visitor) {
        visitor.flap(time);
        visitor.node.position.set(-1.62, 2.43 + 0.21 * Math.cos(time * 1.894), 0.46);
        visitor.node.rotation.set(-0.491, 0.23, 0.125 * Math.sin(time * 1.73));
      }
      fire.intensity = 3.1 + 0.531 * Math.sin(time * 7.4) + 0.537 * Math.cos(time * 4.12);
    },
    dispose() {
      discard(scene);
    },
  };
}
