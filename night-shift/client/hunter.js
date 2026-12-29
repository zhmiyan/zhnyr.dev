// Miso, night clerk. Metres, feet at the origin, looking down local -Z.
export function hunterRig(T) {
  const ink = 0x201b30,
    navy = 0x16334c,
    teal = 0x09606a,
    mint = 0x45d5bd;
  const fur = 0xff9032,
    toast = 0xb84923,
    milk = 0xffefcd,
    pink = 0xff847c,
    gold = 0xffc343;
  const ball = new T.SphereGeometry(0.5, 16, 10),
    box = new T.BoxGeometry();
  const can = new T.CylinderGeometry(0.5, 0.5, 1, 16),
    point = new T.ConeGeometry(0.5, 1, 8);
  const smile = new T.TorusGeometry(0.5, 0.128, 6, 10, Math.PI);
  const paint = new T.MeshLambertMaterial(),
    stamp = new T.Object3D();
  const batches = new Map();

  function joint(name, parent, x = 0, y = 0, z = 0) {
    const node = new T.Group();
    node.name = name;
    node.position.set(x, y, z);
    parent?.add(node);
    return node;
  }

  // Batch by rigid part and shape, so e.g. both eyes and all their highlights
  // blink in one draw. Only the joints have to move after construction.
  function put(
    part,
    shape,
    color,
    x,
    y,
    z,
    w,
    h,
    d,
    roll = 0,
    tilt = 0,
    yaw = 0,
  ) {
    const key = `${part.id}:${shape.id}`;
    if (!batches.has(key)) batches.set(key, { part, shape, items: [] });
    stamp.position.set(x, y, z);
    stamp.scale.set(w, h, d);
    stamp.rotation.set(tilt, yaw, roll, "YXZ");
    stamp.updateMatrix();
    batches.get(key).items.push([stamp.matrix.clone(), new T.Color(color)]);
  }

  const root = joint("Miso"),
    coat = joint("smock", root);
  const head = joint("head", coat, 0, 1.57, -0.02);
  const eyes = joint("eyes", head, 0, 0.034, -0.27);
  put(head, ball, fur, 0, 0, 0, 0.76, 0.57, 0.6);
  put(head, ball, toast, 0, 0.072, 0.281, 0.063, 0.217, 0.044, 0, -0.27);
  for (const s of [-1, 1]) {
    put(head, point, fur, s * 0.276, 0.238, 0, 0.26, 0.28, 0.21, -s * 0.24);
    put(
      head,
      point,
      pink,
      s * 0.278,
      0.238,
      -0.06,
      0.16,
      0.193,
      0.13,
      -s * 0.24,
    );
    put(
      head,
      ball,
      toast,
      s * 0.352,
      0.035,
      0.038,
      0.053,
      0.054,
      0.22,
      0,
      0.23,
      s * 0.16,
    );
    put(
      head,
      ball,
      toast,
      s * 0.35,
      -0.035,
      0.04,
      0.054,
      0.044,
      0.16,
      0,
      0.23,
      s * 0.16,
    );
    put(
      head,
      ball,
      toast,
      s * 0.088,
      0.091,
      0.261,
      0.052,
      0.174,
      0.042,
      -s * 0.225,
      -0.39,
      s * 0.16,
    );
    put(eyes, ball, milk, s * 0.145, 0, 0, 0.157, 0.17, 0.083, 0, 0, -s * 0.26);
    put(eyes, ball, ink, s * 0.136, 0, -0.024, 0.115, 0.142, 0.08);
    put(
      eyes,
      ball,
      0xffffff,
      s * 0.136 + 0.016,
      0.029,
      -0.062,
      0.038,
      0.038,
      0.02,
    );
    put(head, ball, ink, s * 0.144, 0.115, -0.25, 0.127, 0.032, 0.04, s * 0.29);
    put(head, ball, milk, s * 0.069, -0.085, -0.27, 0.185, 0.144, 0.124);
    put(
      head,
      smile,
      ink,
      s * 0.041,
      -0.091,
      -0.332,
      0.083,
      0.049,
      0.075,
      0,
      Math.PI,
    );
    for (const i of [-1, 1]) {
      put(
        head,
        ball,
        ink,
        s * 0.348,
        -0.081 + i * 0.033,
        -0.184,
        0.317,
        0.016,
        0.018,
        s * i * 0.17,
        0,
        -s * 0.25,
      );
    }
  }
  put(head, point, ink, 0, -0.061, -0.333, 0.088, 0.064, 0.056, Math.PI);
  put(head, ball, pink, 0, -0.043, -0.345, 0.062, 0.027, 0.036);

  // The same gold fish is stitched into the cap and the back of the smock.
  function fish(part, y, z, size, side) {
    put(part, ball, gold, -0.08 * size, y, z, size * 0.73, size * 0.43, 0.031);
    put(
      part,
      point,
      gold,
      0.34 * size,
      y,
      z,
      size * 0.44,
      size * 0.33,
      0.03,
      Math.PI / 2,
    );
    put(
      part,
      ball,
      ink,
      -0.25 * size,
      y + 0.035 * size,
      z + side * 0.015,
      size * 0.09,
      size * 0.09,
      0.014,
    );
  }
  put(head, ball, navy, 0, 0.228, -0.035, 0.524, 0.255, 0.49);
  put(head, ball, gold, 0, 0.354, -0.035, 0.064, 0.035, 0.064);
  put(head, ball, mint, 0, 0.217, 0.202, 0.216, 0.043, 0.038);
  put(head, ball, gold, 0.052, 0.217, 0.215, 0.028, 0.028, 0.02);
  put(head, ball, mint, 0, 0.175, -0.217, 0.552, 0.044, 0.363);
  put(head, ball, teal, 0, 0.186, -0.219, 0.557, 0.043, 0.365);
  fish(head, 0.252, -0.278, 0.162, -1);

  put(coat, ball, navy, 0, 0.672, 0, 0.55, 0.47, 0.423);
  put(coat, can, teal, 0, 0.937, 0, 0.582, 0.548, 0.435);
  put(coat, can, mint, 0, 0.698, 0, 0.59, 0.038, 0.443);
  put(coat, ball, teal, 0, 1.15, 0, 0.602, 0.297, 0.444);
  put(coat, can, gold, 0, 1.28, 0, 0.392, 0.103, 0.342);
  put(coat, box, navy, 0, 0.926, -0.204, 0.38, 0.508, 0.05);
  put(coat, box, teal, 0, 0.836, -0.233, 0.287, 0.144, 0.018);
  put(coat, box, mint, 0, 0.907, -0.236, 0.289, 0.021, 0.019);
  put(coat, box, milk, -0.087, 1.103, -0.236, 0.159, 0.081, 0.016, 0.07);
  put(coat, box, navy, -0.087, 1.103, -0.246, 0.095, 0.019, 0.009, 0.07);
  fish(coat, 1.033, 0.224, 0.319, 1);

  function leg(side) {
    const hip = joint("hip", root, side * 0.127, 0.59);
    const foot = joint(side < 0 ? "left shoe" : "right shoe", hip, 0, -0.43);
    put(hip, can, navy, 0, -0.183, 0, 0.203, 0.41, 0.215);
    put(hip, can, milk, 0, -0.37, 0, 0.188, 0.135, 0.195);
    put(foot, can, ink, 0, -0.132, -0.044, 0.228, 0.056, 0.367);
    put(foot, ball, teal, 0, -0.038, -0.044, 0.235, 0.209, 0.369);
    put(foot, ball, milk, 0, -0.057, -0.14, 0.224, 0.14, 0.202);
    return { hip, foot };
  }
  const left = leg(-1),
    right = leg(1);

  const tail = joint("tail", coat, 0, 0.626, 0.152);
  const curl = new T.CatmullRomCurve3([
    new T.Vector3(0, 0, 0),
    new T.Vector3(-0.084, -0.066, 0.267),
    new T.Vector3(-0.363, -0.016, 0.397),
    new T.Vector3(-0.491, 0.303, 0.328),
    new T.Vector3(-0.431, 0.52, 0.27),
    new T.Vector3(-0.288, 0.506, 0.286),
  ]);
  const tuft = new T.SphereGeometry(0.5, 10, 6);
  curl.getSpacedPoints(28).forEach(({ x, y, z }, i) => {
    const color = i >= 25 ? milk : i % 7 < 2 ? toast : fur;
    put(tail, tuft, color, x, y, z, 0.144, 0.144, 0.144);
  });

  const free = joint("free arm", coat, -0.318, 1.132, 0);
  free.rotation.z = -0.145;
  put(free, ball, teal, 0, -0.058, 0, 0.218, 0.275, 0.242);
  put(free, can, mint, 0, -0.145, 0, 0.197, 0.047, 0.214);
  put(free, ball, fur, 0, -0.253, -0.014, 0.168, 0.31, 0.178);
  put(free, can, toast, 0, -0.28, -0.014, 0.171, 0.039, 0.179);
  put(free, ball, milk, 0, -0.407, -0.053, 0.19, 0.218, 0.207);
  put(free, ball, milk, 0.06, -0.369, -0.13, 0.095, 0.115, 0.095);

  // Split pitch between shoulder and wrist so the foam dart tracks the view
  // without swinging the entire arm through the brim of the cap.
  const arm = joint("aim", coat, 0.329, 1.143, -0.027);
  const wrist = joint("wrist", arm, 0, 0.102, -0.327);
  const tagger = joint("tagger", wrist),
    muzzle = joint("muzzle", tagger, 0, 0, -0.415);
  const quarter = Math.PI / 2,
    coral = 0xff543b,
    blue = 0x379df7;
  put(arm, ball, teal, 0, -0.026, -0.034, 0.226, 0.24, 0.302);
  put(arm, can, mint, 0, -0.035, -0.137, 0.204, 0.048, 0.2, 0, quarter);
  put(arm, ball, fur, 0, -0.049, -0.242, 0.177, 0.179, 0.31);
  put(tagger, box, navy, 0, -0.134, -0.062, 0.091, 0.205, 0.095, 0, 0.23);
  put(tagger, ball, milk, 0, -0.154, -0.06, 0.186, 0.16, 0.179);
  put(tagger, ball, milk, -0.071, -0.11, -0.092, 0.082, 0.077, 0.117);
  put(tagger, box, blue, 0, 0, -0.128, 0.146, 0.155, 0.332);
  put(tagger, box, gold, 0, 0.021, -0.111, 0.159, 0.039, 0.249);
  put(tagger, can, coral, 0, 0.007, 0.036, 0.166, 0.056, 0.164, 0, quarter);
  put(tagger, box, coral, 0, 0.092, -0.228, 0.039, 0.042, 0.054);
  put(tagger, can, navy, 0, 0, -0.314, 0.151, 0.087, 0.151, 0, quarter);
  put(muzzle, can, coral, 0, 0, 0.026, 0.205, 0.092, 0.205, 0, quarter);
  put(muzzle, can, ink, 0, 0, -0.023, 0.141, 0.012, 0.141, 0, quarter);
  put(muzzle, ball, mint, 0, 0, -0.026, 0.093, 0.093, 0.092);

  for (const { part, shape, items } of batches.values()) {
    const mesh = new T.InstancedMesh(shape, paint, items.length);
    items.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    part.add(mesh);
  }
  batches.clear();

  // Counter-rotate the shoes and compensate for the shortening of a swinging
  // leg, so the supporting sole stays on the tiles throughout the stride.
  function step(leg, angle, lift) {
    leg.hip.rotation.x = angle;
    leg.foot.rotation.x = -angle;
    leg.hip.position.y =
      0.16 + 0.43 * Math.cos(angle) + 0.125 * Math.max(0, lift);
  }

  function update(pose, pitch, stride, timeMs, firing) {
    root.position.set(pose.x, 0, pose.z);
    root.rotation.y = pose.yaw;
    const t = timeMs * 0.001,
      swing = stride * Math.sin(t * 15),
      lift = stride * Math.cos(t * 15);
    step(left, 0.65 * swing, lift);
    step(right, -0.65 * swing, -lift);
    free.rotation.x = 0.19 - 0.78 * swing + 0.047 * Math.sin(t * 3);
    coat.position.set(
      0.025 * lift,
      0.006 * Math.sin(t * 3) - 0.038 * swing * swing,
      -0.034 * stride,
    );
    tail.rotation.y = 0.32 * Math.sin(t * 2.6) - 0.16 * swing;
    tail.rotation.z = 0.12 * Math.sin(t * 3.3) + 0.19 * firing;
    head.rotation.x = 0.21 * pitch + 0.05 * firing;
    head.rotation.z = 0.019 * Math.sin(t * 1.7) + 0.024 * swing;
    head.position.y = 1.57 - 0.28 * Math.abs(head.rotation.x);
    head.position.z = -0.02 + 0.046 * firing;
    const blink = Math.max(0, 1 - Math.abs((timeMs % 3970) - 2500) / 86);
    eyes.scale.y = (1 - 0.93 * blink) * (1 - 0.34 * firing);
    arm.rotation.x = pitch * 0.48;
    wrist.rotation.x = pitch - arm.rotation.x;
    tagger.position.z = 0.084 * firing;
  }
  return { root, update };
}
