// The fitting mirror and the meadow use this same low-poly pattern. Front = local -Z.
const ink = '#291e30',
  milk = '#fff0ce',
  gold = '#ffc255',
  leather = '#864630';
const sides = [-1, 1];
export function fabric(book, look) {
  const colors = {};
  for (const [key, id] of Object.entries(look)) {
    const option = book.threads.fields[key].options[id];
    if (option.color) colors[key] = option.color;
  }
  return colors;
}
function head(s, { face, hair }, { skin, shade, trim }) {
  s.add('oval', shade, 0, 1.31, 0.02, 0.335, 0.345, 0.301)
    .add('oval', skin, 0, 1.294, -0.112, 0.296, 0.3, 0.254)
    .add('oval', shade, -0.105, 1.526, -0.199, 0.197, 0.093, 0.127, 0, -0.2, -0.38)
    .add('oval', shade, 0.123, 1.522, -0.199, 0.18, 0.086, 0.128, 0, 0.2, 0.31)
    .add('oval', ink, 0, 1.203, -0.354, 0.031, 0.011, 0.009);
  for (const k of sides) {
    s.add('oval', skin, k * 0.282, 1.274, -0.055, 0.068, 0.085, 0.071)
      .add('oval', ink, k * 0.105, 1.29, -0.346, 0.029, 0.047, 0.021)
      .add('bud', '#fffcf8', k * 0.104 - 0.007, 1.308, -0.367, 0.009)
      .add('oval', shade, k * 0.115, 1.384, -0.324, 0.048, 0.013, 0.016, 0, 0, -k * 0.06);
    if (face === 'glasses') {
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        s.add(
          'box',
          ink,
          k * 0.112 + 0.092 * Math.cos(a),
          1.294 + 0.079 * Math.sin(a),
          -0.379,
          0.018,
          0.057,
          0.019,
          0,
          0,
          a,
        );
      }
      s.add('box', gold, 0, 1.307, -0.38, 0.05, 0.014, 0.013);
    }
    if (face === 'blush')
      s.add('oval', '#ee866e', k * 0.17, 1.236, -0.312, 0.052, 0.023, 0.019, 0, -k * 0.5);
    if (face === 'freckles')
      for (let i = 0; i < 3; i++)
        s.add(
          'bud',
          '#ae6044',
          k * (0.132 + i * 0.028),
          1.221 + (i % 2) * 0.018,
          -0.338 + i * 0.016,
          0.012,
        );
    if (hair !== 'crop') s.add('stone', shade, k * 0.285, 1.27, 0.017, 0.086, 0.194, 0.175);
    if (hair === 'bun')
      s.add('oval', shade, k * 0.32, 1.406, 0.143, 0.167, 0.166, 0.158).add(
        'bud',
        trim,
        k * 0.376,
        1.36,
        0.261,
        0.061,
      );
    if (hair === 'braids') {
      for (let i = 0; i < 5; i++)
        s.add(
          'stone',
          shade,
          k * (0.29 + (i % 2) * 0.033),
          1.243 - i * 0.1,
          -0.084 - i * 0.042,
          0.102 - i * 0.006,
          0.112,
          0.099 - i * 0.006,
        );
      s.add('box', trim, k * 0.294, 0.86, -0.322, 0.139, 0.044, 0.066).add(
        'bud',
        shade,
        k * 0.287,
        0.785,
        -0.266,
        0.071,
      );
    }
  }
  if (hair === 'curl')
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.47;
      s.add(
        'oval',
        shade,
        0.301 * Math.sin(a),
        1.291 + 0.067 * (i % 2),
        0.252 * Math.cos(a),
        0.136,
        0.164,
        0.15,
      );
    }
  if (hair === 'tail')
    s.add('oval', shade, 0, 1.32, 0.394, 0.144, 0.247, 0.147, 0.42).add(
      'disc',
      trim,
      0,
      1.465,
      0.339,
      0.124,
      0.068,
      0.119,
    );
}
function headwear(s, { hat }, { shade, coat, trim }) {
  if (hat === 'headlamp') {
    s.add('oval', '#e9782c', 0, 1.618, 0, 0.371, 0.246, 0.354)
      .add('disc', '#ffbf4c', 0, 1.58, -0.043, 0.419, 0.076, 0.434)
      .add('pole', '#483347', 0, 1.643, 0, 0.379, 0.075, 0.363);
    for (const k of sides) s.add('box', gold, k * 0.133, 1.797, 0, 0.042, 0.052, 0.317);
    s.add('pole', leather, 0, 1.671, -0.37, 0.129, 0.106, 0.129, Math.PI / 2)
      .add('pole', gold, 0, 1.671, -0.438, 0.111, 0.036, 0.111, Math.PI / 2)
      .add('oval', '#ffffcf', 0, 1.671, -0.457, 0.088, 0.089, 0.049);
  }
  if (hat === 'halo') {
    s.add('pole', gold, 0, 1.602, 0, 0.361, 0.038, 0.35);
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.47,
        x = 0.358 * Math.sin(a),
        z = -0.35 * Math.cos(a),
        h = i === 0 ? 0.221 : 0.118;
      s.add('cone', gold, x, 1.625 + 0.25 * h, z, 0.076, h, 0.075, 0, 0, -a * 0.4).add(
        'bud',
        i % 2 ? milk : '#67dbff',
        x,
        1.613,
        z * 1.06,
        0.048,
        0.075,
        0.046,
      );
    }
    s.add('bud', '#ff8c2e', 0, 1.669, -0.405, 0.074, 0.109, 0.057).add(
      'bud',
      milk,
      -0.018,
      1.696,
      -0.454,
      0.017,
    );
  }
  if (hat === 'bloom') {
    s.add('disc', '#fdc674', 0, 1.567, 0, 0.51, 0.055, 0.47)
      .add('oval', '#e69d48', 0, 1.61, 0, 0.361, 0.204, 0.346)
      .add('pole', '#357865', 0, 1.651, 0, 0.361, 0.068, 0.337);
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.49,
        x = 0.35 * Math.sin(a),
        z = -0.35 * Math.cos(a);
      for (let j = 0; j < 5; j++) {
        const b = j * Math.PI * 0.4;
        s.add(
          'bud',
          i % 2 ? milk : '#ff8772',
          x + 0.056 * Math.cos(b),
          1.673 + 0.057 * Math.sin(b),
          z,
          0.043,
        );
      }
      s.add('bud', gold, x, 1.679, z - 0.035, 0.041);
    }
  }
  if (hat === 'angler') {
    s.add('disc', '#295657', 0, 1.565, 0, 0.481, 0.066, 0.431)
      .add('skirt', '#427a68', 0, 1.697, 0, 0.352, 0.23, 0.32)
      .add('pole', trim, 0, 1.653, 0, 0.338, 0.069, 0.313)
      .add('bud', gold, 0.271, 1.657, -0.178, 0.059)
      .add('oval', '#e95131', 0.287, 1.751, -0.164, 0.052, 0.129, 0.05, 0, 0, -0.39)
      .add('pole', milk, 0.304, 1.785, -0.164, 0.052, 0.056, 0.059, 0, 0, -0.39);
    for (const k of sides)
      s.add('box', '#ffe4a4', k * 0.142, 1.579, -0.388, 0.13, 0.038, 0.044, 0, k * 0.35);
  }
  if (hat === 'plume') {
    s.add('disc', leather, 0, 1.572, 0, 0.418, 0.056, 0.385)
      .add('oval', coat, 0.028, 1.68, 0.01, 0.376, 0.155, 0.342, 0, 0, 0.09)
      .add('pole', trim, 0, 1.628, 0, 0.359, 0.065, 0.342)
      .add('bud', gold, -0.266, 1.652, -0.237, 0.066);
    for (let i = 0; i < 4; i++)
      s.add(
        'oval',
        i === 3 ? gold : milk,
        -0.3 - 0.054 * i,
        1.71 + 0.068 * i,
        -0.184 + 0.039 * i,
        0.057,
        0.108,
        0.037,
        0.23,
        0,
        0.75,
      );
  }
  if (hat === 'coronet') {
    s.add('pole', '#b45b38', 0, 1.58, 0, 0.367, 0.106, 0.351).add(
      'pole',
      gold,
      0,
      1.539,
      0,
      0.375,
      0.035,
      0.358,
    );
    for (let i = 0; i < 9; i++) {
      const a = (i * 2 * Math.PI) / 9,
        x = Math.sin(a),
        z = -Math.cos(a);
      s.add('cone', '#fa9951', x * 0.324, 1.69, z * 0.31, 0.106, 0.195, 0.103)
        .add('bud', gold, x * 0.324, 1.79, z * 0.31, 0.032)
        .add('stone', '#3cbcc7', x * 0.364, 1.624, z * 0.353, 0.052, 0.072, 0.051);
    }
  }
  if (hat === 'straw')
    s.add('disc', '#ad5e31', 0, 1.54, 0, 0.524, 0.044, 0.471)
      .add('disc', '#edb352', 0, 1.569, 0, 0.528, 0.035, 0.475)
      .add('skirt', '#f8bd60', 0, 1.68, 0, 0.357, 0.246, 0.339)
      .add('pole', trim, 0, 1.616, 0, 0.35, 0.091, 0.338)
      .add('oval', milk, -0.319, 1.794, 0.061, 0.051, 0.211, 0.043, 0.26, 0, 0.42);
  if (hat === 'ears')
    for (const k of sides) {
      s.add('cone', shade, k * 0.25, 1.653, 0, 0.151, 0.356, 0.113, 0, 0, -k * 0.32)
        .add('cone', '#ffaeaa', k * 0.25, 1.655, -0.06, 0.093, 0.232, 0.064, 0, 0, -k * 0.32)
        .add('bud', milk, k * 0.227, 1.569, -0.11, 0.066);
    }
  if (hat === 'bow') bow(s, 0, 1.663, -0.12, trim, 0.75);
  if (hat === 'beret')
    s.add('disc', trim, 0, 1.573, 0, 0.328, 0.081, 0.331)
      .add('oval', coat, 0.053, 1.661, 0, 0.433, 0.15, 0.401, 0, 0, 0.16)
      .add('bud', trim, 0.079, 1.81, 0, 0.046);
  if (hat === 'wizard')
    s.add('disc', coat, 0, 1.553, 0, 0.545, 0.06, 0.488)
      .add('cone', coat, 0.039, 1.795, 0.035, 0.362, 0.553, 0.338, 0.14, 0, -0.195)
      .add('skirt', trim, 0.014, 1.625, 0, 0.344, 0.109, 0.322)
      .add('bud', gold, 0.104, 2.067, 0.067, 0.059);
  if (hat === 'chef') {
    s.add('pole', milk, 0, 1.669, 0, 0.297, 0.228, 0.282).add(
      'disc',
      trim,
      0,
      1.59,
      0,
      0.311,
      0.05,
      0.296,
    );
    for (let i = 0; i < 7; i++)
      s.add(
        'oval',
        '#fff8eb',
        0.209 * Math.sin(i * 0.9),
        1.817,
        0.197 * Math.cos(i * 0.9),
        0.178,
        0.183,
        0.179,
      );
    s.add('oval', milk, 0, 1.862, 0, 0.228, 0.174, 0.214);
  }
}
function bow(s, x, y, z, c, r) {
  for (const k of sides)
    s.add(
      'oval',
      c,
      x + k * 0.193 * r,
      y + 0.031 * r,
      z,
      0.202 * r,
      0.124 * r,
      0.069 * r,
      0,
      0,
      k * 0.27,
    ).add(
      'box',
      c,
      x + k * 0.101 * r,
      y - 0.102 * r,
      z,
      0.107 * r,
      0.258 * r,
      0.049 * r,
      0,
      0,
      k * 0.44,
    );
  s.add('bud', gold, x, y, z, 0.095 * r);
}
function clothes(s, { cut }, { coat, trim, boots }) {
  const flared = ['star', 'festival'].includes(cut);
  const width = flared ? 0.43 : 0.344,
    hem = flared ? 0.372 : 0.495;
  s.add('skirt', coat, 0, 0.797, 0, 0.324, 0.535, 0.26)
    .add('skirt', coat, 0, (0.808 + hem) / 2, 0, width, 0.808 - hem, 0.291)
    .add('skirt', trim, 0, hem, 0, width + 0.007, 0.08, 0.302)
    .add('stone', trim, 0, 1.039, 0, 0.331, 0.095, 0.302);
  for (const k of sides)
    s.add('box', boots, k * 0.154, 0.737, 0.016, 0.034, 0.159, 0.486, 0, 0, k * 0.06);
  if (cut === 'trail')
    s.add('box', trim, 0.18, 0.907, 0.241, 0.108, 0.373, 0.063, 0, 0, 0.31).add(
      'box',
      boots,
      0,
      0.71,
      0,
      0.59,
      0.087,
      0.483,
    );
  if (cut === 'wright') {
    s.add('box', leather, 0, 0.743, -0.248, 0.406, 0.506, 0.078)
      .add('box', '#c2874a', 0, 0.668, -0.282, 0.427, 0.363, 0.073)
      .add('box', boots, 0, 0.713, 0, 0.612, 0.089, 0.513)
      .add('box', gold, 0, 0.681, -0.327, 0.077, 0.081, 0.024);
    for (const k of sides)
      s.add('box', leather, k * 0.14, 0.633, -0.333, 0.145, 0.171, 0.055).add(
        'bud',
        gold,
        k * 0.135,
        0.923,
        -0.294,
        0.031,
      );
    s.add('box', gold, -0.155, 0.797, -0.34, 0.036, 0.197, 0.028, 0, 0, 0.14)
      .add('box', boots, 0.141, 0.769, -0.336, 0.033, 0.131, 0.028, 0, 0, -0.14)
      .add('box', '#99aab8', 0.152, 0.851, -0.336, 0.124, 0.067, 0.05, 0, 0, -0.14);
  }
  if (cut === 'apron')
    s.add('box', milk, 0, 0.739, -0.25, 0.376, 0.503, 0.081)
      .add('box', trim, 0, 0.642, -0.304, 0.238, 0.136, 0.032)
      .add('box', milk, 0, 0.76, 0, 0.613, 0.097, 0.483);
  if (cut === 'festival') {
    s.add('disc', trim, 0, 0.794, 0, 0.317, 0.124, 0.259);
    for (let i = 0; i < 12; i++)
      s.add('bud', milk, 0.391 * Math.sin(i * 0.524), 0.473, 0.289 * Math.cos(i * 0.524), 0.036);
    bow(s, 0, 0.905, -0.288, trim, 0.48);
  }
  if (cut === 'sailor') {
    for (let i = 0; i < 3; i++)
      s.add('disc', milk, 0, 0.58 + 0.088 * i, 0, 0.333 - i * 0.014, 0.041, 0.274 - i * 0.014);
    for (const k of sides)
      s.add('box', milk, k * 0.111, 0.931, -0.25, 0.285, 0.079, 0.044, 0, 0, k * 0.68);
    s.add('bud', trim, 0, 0.826, -0.286, 0.079);
  }
  if (cut === 'star') {
    s.add('box', trim, 0, 0.708, -0.248, 0.107, 0.601, 0.075);
    for (const k of sides)
      for (let i = 0; i < 4; i++)
        s.add(
          'bud',
          i % 2 ? milk : gold,
          k * (0.135 + (i % 2) * 0.069),
          0.863 - i * 0.119,
          -0.239,
          0.041,
        );
  }
  if (cut === 'ranger')
    for (const k of sides)
      s.add('skirt', boots, k * 0.294, 0.966, 0, 0.155, 0.154, 0.179).add(
        'box',
        trim,
        0,
        0.768,
        -0.242,
        0.073,
        0.687,
        0.05,
        0,
        0,
        k * 0.78,
      );
  if (!['festival', 'apron', 'sailor'].includes(cut))
    s.add('bud', gold, 0, 0.974, -0.3, 0.063).add(
      'box',
      gold,
      0,
      0.71,
      -0.286,
      0.091,
      0.094,
      0.039,
    );
}
function pack(s, { back }, { trim, coat, boots }) {
  if (back === 'starwings') {
    for (const k of sides) {
      s.add('box', leather, k * 0.165, 0.882, 0.292, 0.075, 0.55, 0.074, 0, 0, k * 0.46);
      for (let i = 0; i < 5; i++) {
        const a = 0.57 + i * 0.54,
          len = [0.82, 0.88, 0.76, 0.63, 0.45][i],
          col = ['#ffbf49', '#70deff', '#aa80ff', '#6b8df9', '#efe1ff'][i];
        const x = 0.15 + Math.sin(a) * len * 0.42,
          y = 0.929 + Math.cos(a) * len * 0.42,
          z = 0.395 + i * 0.027;
        s.add('cone', gold, x * k, y, z, 0.131, len + 0.07, 0.077, 0, 0, -k * a).add(
          'cone',
          col,
          x * k,
          y,
          z + 0.048,
          0.109,
          len,
          0.09,
          0,
          0,
          -k * a,
        );
        s.add(
          'bud',
          milk,
          k * (0.15 + 0.87 * len * Math.sin(a)),
          0.929 + 0.87 * len * Math.cos(a),
          z + 0.066,
          0.034,
          0.055,
          0.032,
        );
      }
    }
    s.add('bud', gold, 0, 0.939, 0.481, 0.227, 0.214, 0.094)
      .add('bud', '#48daff', 0, 0.94, 0.541, 0.132, 0.17, 0.065)
      .add('bud', milk, 0, 0.975, 0.61, 0.036);
  }
  if (back === 'bushel') {
    s.add('box', '#b76930', 0, 0.77, 0.383, 0.61, 0.45, 0.32);
    for (let i = 0; i < 5; i++)
      s.add('box', i % 2 ? '#cd7d39' : '#edaf5d', 0, 0.579 + i * 0.095, 0.636, 0.063, 0.355);
    for (const k of sides) {
      s.add('box', leather, k * 0.207, 0.769, 0.562, 0.055, 0.493, 0.039).add(
        'bud',
        gold,
        k * 0.207,
        0.862,
        0.591,
        0.035,
      );
      s.add('oval', '#5c9d59', k * 0.226, 1.129, 0.435, 0.052, 0.17, 0.062, 0, 0, -k * 0.52);
    }
    s.add('oval', '#d83941', -0.133, 1.034, 0.419, 0.109, 0.11, 0.119).add(
      'cone',
      '#f59728',
      0.109,
      1.066,
      0.417,
      0.087,
      0.34,
      0.092,
      0,
      0,
      2.73,
    );
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3;
      s.add('bud', milk, 0.081 * Math.sin(a), 0.791 + 0.081 * Math.cos(a), 0.592, 0.055);
    }
    s.add('bud', gold, 0, 0.791, 0.624, 0.055);
  }
  if (back === 'fin') {
    s.add('skirt', '#31567c', 0, 0.723, 0.318, 0.35, 0.71, 0.132, -0.18).add(
      'skirt',
      '#4cbab8',
      0,
      0.567,
      0.371,
      0.324,
      0.257,
      0.137,
      -0.2,
    );
    for (const k of sides) {
      s.add('oval', '#7a75c3', k * 0.212, 0.442, 0.413, 0.144, 0.361, 0.064, 0.09, 0, k * 0.71)
        .add('oval', '#6ddfd8', k * 0.244, 0.446, 0.466, 0.077, 0.3, 0.031, 0.09, 0, k * 0.71)
        .add('bud', milk, k * 0.168, 0.933, 0.438, 0.045);
    }
    s.add('disc', gold, 0, 0.837, 0.46, 0.086, 0.044, 0.086, 1.57);
  }
  if (back === 'parcel') {
    for (const [y, w, c] of [
      [0.649, 0.562, '#ce783f'],
      [0.915, 0.453, '#f7be6d'],
    ]) {
      s.add('box', c, 0, y, 0.341, w, 0.257, 0.302)
        .add('box', trim, 0, y, 0.341, w + 0.008, 0.038, 0.318)
        .add('box', trim, -0.084, y, 0.341, 0.045, 0.26, 0.321);
    }
    s.add('box', milk, 0.094, 0.833, 0.519, 0.268, 0.168, 0.026, 0, 0, -0.19).add(
      'bud',
      '#ad2924',
      0.1,
      0.84,
      0.544,
      0.042,
      0.042,
      0.016,
    );
    bow(s, -0.084, 1.056, 0.359, trim, 0.51);
  }
  if (back === 'pack') {
    s.add('box', leather, 0, 0.778, 0.296, 0.465, 0.465, 0.227)
      .add('box', '#cf7339', 0, 0.8, 0.319, 0.42, 0.39, 0.226)
      .add('box', '#f3a746', 0, 0.852, 0.439, 0.44, 0.133, 0.048)
      .add('box', leather, 0, 0.765, 0.467, 0.084, 0.174, 0.024)
      .add('box', gold, 0, 0.756, 0.487, 0.082, 0.069, 0.014)
      .add('pole', trim, 0, 1.044, 0.355, 0.092, 0.57, 0.092, 0, 0, Math.PI / 2);
    for (const k of sides)
      s.add('pole', boots, k * 0.157, 1.044, 0.355, 0.098, 0.052, 0.098, 0, 0, Math.PI / 2);
  }
  if (back === 'cape')
    s.add('skirt', trim, 0, 0.703, 0.311, 0.405, 0.68, 0.112, -0.21)
      .add('skirt', coat, 0, 0.411, 0.38, 0.413, 0.078, 0.122, -0.21)
      .add('bud', gold, 0, 0.806, 0.421, 0.073);
  if (back === 'ribbon') {
    for (const k of sides)
      s.add('box', trim, k * 0.132, 0.611, 0.338, 0.106, 0.611, 0.056, -0.19, 0, k * 0.26);
    bow(s, 0, 0.919, 0.38, trim, 1.08);
  }
  if (back === 'wings')
    for (const k of sides) {
      s.add('oval', milk, k * 0.423, 1.128, 0.316, 0.19, 0.453, 0.071, 0, 0, -k * 0.785)
        .add('oval', trim, k * 0.428, 1.121, 0.361, 0.14, 0.349, 0.054, 0, 0, -k * 0.785)
        .add('oval', trim, k * 0.36, 0.752, 0.283, 0.291, 0.152, 0.077, 0, 0, -k * 0.52)
        .add('bud', gold, k * 0.164, 0.928, 0.376, 0.084);
    }
}
export function tailor(parts, look, colors) {
  clothes(parts, look, colors);
  pack(parts, look, colors);
  head(parts, look, colors);
  headwear(parts, look, colors);
}
