// Approximate dimensions in metres. X runs along the desks, Y points up.
type Point = [number, number, number];
export type Seat = { id: number; x: number; y: number; z: number };
export function buildRoom(kind: string, capacity: number, guests: number) {
  const hall = kind === "hall" && capacity > 1,
    conference = kind === "conference",
    office = kind === "office";
  const w = hall ? 18.8 : conference ? 13 : office ? 6.6 : 7.6,
    d = hall ? 10.4 : conference ? 11 : 5.2;
  const left = -w / 2,
    back = -d / 2;
  const seats: Seat[] = [],
    vertices: number[] = [];
  // 0 = permanent. 1–3 are the cut-away sides, hidden when nearest to the camera.
  let wall = 0;
  function face(
    a: Point,
    b: Point,
    c: Point,
    e: Point,
    color: number,
    light = 1,
  ) {
    const r = ((color >> 16) * light) / 255,
      g = (((color >> 8) & 255) * light) / 255,
      blue = ((color & 255) * light) / 255;
    for (const p of [a, b, c, a, c, e]) vertices.push(...p, r, g, blue, wall);
  }
  function box(
    x: number,
    y: number,
    z: number,
    width: number,
    h: number,
    depth: number,
    color: number,
  ) {
    const l = x - width / 2,
      r = x + width / 2,
      t = y + h,
      f = z + depth / 2,
      b = z - depth / 2;
    const A: Point = [l, t, b],
      B: Point = [r, t, b],
      C: Point = [r, t, f],
      D: Point = [l, t, f];
    const a: Point = [l, y, b],
      bb: Point = [r, y, b],
      c: Point = [r, y, f],
      dd: Point = [l, y, f];
    face(A, B, C, D, color, 1.05);
    face(D, C, c, dd, color, 0.88);
    face(A, D, dd, a, color, 0.8);
    face(B, C, c, bb, color, 0.73);
    face(A, B, bb, a, color, 0.9);
    face(a, bb, c, dd, color, 0.52);
  }
  function oval(
    x: number,
    y: number,
    z: number,
    rx: number,
    rz: number,
    color: number,
  ) {
    const p = (a: number): Point => [
      x + Math.cos(a) * rx,
      y,
      z + Math.sin(a) * rz,
    ];
    for (let i = 0; i < 16; i += 2)
      face(
        [x, y, z],
        p((i * Math.PI) / 8),
        p(((i + 1) * Math.PI) / 8),
        p(((i + 2) * Math.PI) / 8),
        color,
      );
  }
  const black = 0x293139,
    iron = 0x42484c,
    white = 0xf9f4e9,
    blue = 0x668ac5,
    yellow = 0xffce22,
    wood = 0xb87850;
  function plant(x: number, z: number) {
    oval(x, 0.018, z, 0.51, 0.38, 0xb3b4aa);
    box(x, 0, z, 0.54, 0.58, 0.54, white);
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4,
        r = 0.24 + (i % 4) * 0.08,
        h = 1.35 + (i % 5) * 0.16;
      const X = x + Math.sin(a) * r,
        Z = z + Math.cos(a) * r;
      face(
        [x, 0.46, z],
        [X - 0.095, h - 0.38, Z + 0.09],
        [X, h, Z],
        [X + 0.095, h - 0.38, Z - 0.09],
        [0x226044, 0x538856, 0x77a858][i % 3],
      );
    }
  }
  let count = 0;
  function chair(x: number, z: number, dir: number, id?: number) {
    const n = ++count;
    const color = guests >= n ? 0x9aca63 : conference ? 0x545059 : black;
    if (id) seats.push({ x, y: 1.04, z, id });
    oval(x, 0.012, z, 0.445, 0.383, 0xbab9b1);
    oval(x, 0.014, z, 0.31, 0.26, 0xa6a7a1);
    if (conference) {
      for (const sign of [-1, 1]) {
        box(x + sign * 0.325, 0.018, z, 0.065, 0.625, 0.43, iron);
        box(x + sign * 0.325, 0.64, z, 0.095, 0.075, 0.53, black);
        box(x + sign * 0.325, 0.03, z, 0.11, 0.056, 0.61, black);
      }
      box(x, 0.405, z, 0.62, 0.145, 0.54, color);
      box(x, 0.46, z + 0.28, 0.62, 0.64, 0.14, color);
      box(x, 0.91, z + 0.28, 0.54, 0.24, 0.17, color);
      return;
    }
    box(x, 0.09, z, 0.09, 0.39, 0.09, iron);
    for (const sign of [-1, 1]) {
      box(
        x,
        0.07,
        z,
        sign === 1 ? 0.65 : 0.06,
        0.05,
        sign === 1 ? 0.06 : 0.63,
        0xa6aeb2,
      );
      box(x + sign * 0.29, 0, z, 0.075, 0.09, 0.08, black);
      box(x, 0, z + sign * 0.28, 0.08, 0.09, 0.075, black);
      box(x + sign * 0.273, 0.47, z, 0.037, 0.19, 0.04, black);
      box(x + sign * 0.273, 0.64, z, 0.06, 0.05, 0.33, iron);
    }
    box(x, 0.42, z, 0.52, 0.11, 0.48, color);
    box(x, 0.485, z + dir * 0.238, 0.51, 0.58, 0.07, color);
    box(
      x,
      0.585,
      z + dir * 0.238,
      0.43,
      0.42,
      0.078,
      guests >= n ? 0xbfe984 : 0x424850,
    );
    box(x, 0.505, z + dir * 0.284, 0.07, 0.29, 0.035, color);
  }
  function desk(x: number, z: number, length: number, depth: number) {
    box(x, 0.72, z, length, 0.07, depth, white);
    for (const side of [-1, 1]) {
      box(
        x,
        0.648,
        z + side * (depth / 2 - 0.09),
        length - 0.1,
        0.073,
        0.06,
        iron,
      );
      for (const sign of [-1, 1])
        box(
          x + sign * (length / 2 - 0.11),
          0.01,
          z + side * (depth / 2 - 0.09),
          0.064,
          0.71,
          0.065,
          black,
        );
    }
    box(x, 0.008, z, length - 0.1, 0.002, depth - 0.08, 0xbdbeb6);
  }
  box(0, -0.34, 0, w + 0.14, 0.3, d + 0.14, 0x8caaa2);
  box(0, -0.11, 0, w + 0.18, 0.11, d + 0.18, 0xf3efe4);
  for (let i = 0; i < Math.ceil(w); i++)
    for (let j = 0; j < Math.ceil(d); j++) {
      const a = w / Math.ceil(w),
        b = d / Math.ceil(d);
      box(
        left + (i + 0.5) * a,
        -0.012,
        back + (j + 0.5) * b,
        a - 0.014,
        0.019,
        b - 0.014,
        (i + j) % 3 ? 0xd9d7d0 : 0xd5d3ce,
      );
    }
  wall = 1;
  box(
    0,
    0,
    back,
    w,
    0.01 + 2.94,
    0.13,
    conference ? iron : office ? wood : 0xfaf9f4,
  );
  if (hall) {
    box(left + 1.55, 0, back + 0.08, 3, 2.95, 0.05, yellow);
    box(left + 5, 0, back + 0.09, 3.8, 2.95, 0.1, 0x394861);
    for (let i = 0; i < 2; i++) {
      box(left + 4.05 + 1.9 * i, 0.6, back + 0.17, 1.7, 2.2, 0.09, wood);
      box(left + 4.05 + 1.9 * i, 0.68, back + 0.45, 1.77, 0.09, 0.7, white);
      box(left + 4.05 + 1.9 * i, 2.25, back + 0.32, 1.77, 0.045, 0.45, white);
    }
    box(2.2, 0, back + 0.19, 8.52, 2.83, 0.4, iron);
    for (let i = 0; i < 17; i++)
      for (let j = 0; j < 6; j++) {
        const x = -1.8 + i * 0.5,
          y = 0.09 + j * 0.45;
        box(
          x,
          y,
          back + 0.41,
          0.484,
          0.43,
          0.05,
          i + j < 5 ? iron : i + j === 5 ? yellow : white,
        );
        box(x + 0.14, y + 0.18, back + 0.445, 0.033, 0.065, 0.028, black);
      }
  } else if (conference) {
    for (let i = 0; i < 72; i++)
      box(left + i * 0.18, 0.01, back + 0.09, 0.08, 2.92, 0.1, 0x5d5a5d);
    box(0, 0.52, back + 0.18, 5, 2.29, 0.055, white);
    box(0, 2.8, back + 0.2, 5.25, 0.1, 0.13, black);
  } else if (office) {
    for (let i = 0; i < 14; i++)
      box(
        left + 0.24 + i * 0.47,
        0.02,
        back + 0.08,
        0.46,
        2.92,
        0.04,
        i % 2 ? 0xa66946 : 0xb17250,
      );
    box(2.42, 0, back + 0.46, 1.22, 2.14, 0.73, iron);
    for (const x of [2.12, 2.72]) {
      box(x, 0.07, back + 0.84, 0.58, 2.04, 0.04, 0x535350);
      box(
        x + (x < 2.42 ? 0.21 : -0.21),
        1,
        back + 0.89,
        0.025,
        0.25,
        0.04,
        black,
      );
    }
    for (let i = 1; i < 5; i++)
      box(0, i * 0.59, back + 0.11, w, 0.018, 0.02, 0x875332);
  } else {
    for (let i = 0; i < 6; i++)
      box(left + 0.4 + i * 0.75, 0, back + 0.25, 0.73, 2.83, 0.52, white);
    box(2.25, 0.96, back + 0.11, 2.25, 1.27, 0.1, black);
    box(2.25, 1, back + 0.18, 2.15, 1.18, 0.05, 0x364b59);
  }
  wall = 2;
  if (office) {
    for (let i = 0; i < 5; i++)
      box(left, 0, back + (i * d) / 4, 0.065, 2.95, 0.065, black);
    for (const y of [0.04, 2.87]) box(left, y, 0, 0.065, 0.08, d, black);
    box(left, 1, 0, 0.02, 0.22, d, 0xc0dfd8);
    box(left + 0.08, 0.9, -1.23, 0.045, 0.36, 0.04, black);
  } else box(left, 0, 0, 0.13, 2.95, d, hall ? 0x283e61 : 0xf9f8f2);
  if (hall)
    for (let i = 0; i < 4; i++) {
      const z = back + i * 2.65;
      face(
        [left + 0.075, 0, z],
        [left + 0.075, 0, z + 1.24],
        [left + 0.075, 2.95, z + 1.7],
        [left + 0.075, 2.95, z + 0.46],
        blue,
      );
    }
  wall = 3;
  if (hall || office || kind === "meeting") {
    for (let i = 0; i <= 6; i++)
      box(left + (i * w) / 6, 0, -back, 0.07, 2.95, 0.07, black);
    for (const h of [0.02, 2.9]) box(0, h, -back, w, 0.06, 0.08, black);
    for (let i = 0; i < 6; i++)
      box(
        left + ((i + 0.5) * w) / 6,
        0.93,
        -back,
        w / 6 - 0.08,
        0.21,
        0.014,
        0xb9d3d0,
      );
  }
  wall = 0;
  if (hall) {
    for (let side = 0; side < 2; side++) {
      const z = side ? 2.16 : -2.16;
      for (let section = 0; section < 3; section++) {
        const x = (1 - section) * 5.35;
        desk(x, z, 5.34, 1.46);
        for (let i = 0; i < 5; i++) {
          const X = x + (2 - i) * 1.07;
          box(X, 0.8, z, 0.98, 0.46, 0.035, 0xc0dfd8);
          for (const sign of [-1, 1]) {
            const id = (section * 2 + side) * 10 + i + 1 + (sign > 0 ? 5 : 0);
            if (id <= capacity) chair(X, z + sign * 1.065, sign, id);
            box(X, 0.792, z + sign * 0.19, 0.28, 0.009, 0.057, 0x767a77);
            box(X + sign * 0.36, 0.79, z, 0.04, 0.09, 0.06, iron);
          }
        }
      }
      box(8.35, 0, z, 0.59, 0.92, 1.46, white);
      box(8.35, 0.93, z, 0.49, 0.01, 1.36, 0x4b5541);
    }
    plant(8.38, 4.2);
    plant(-8.55, -4.18);
    plant(-8.55, 4.15);
  } else if (conference) {
    box(0, 0, back + 1.1, 12.7, 0.34, 2.19, 0xa08c78);
    box(-4, 0.34, back + 1.42, 0.84, 0.99, 0.59, white);
    box(-4, 1.32, back + 1.42, 1, 0.08, 0.67, white);
    box(4, 0.34, back + 1.42, 1.62, 0.84, 0.73, 0x97918a);
    box(4, 0.86, back + 0.9, 0.69, 0.78, 0.13, 0x7d94b2);
    box(-3.55, 1.08, back + 0.4, 1.38, 0.94, 0.06, 0xaaaaaa);
    box(-3.55, 1.12, back + 0.44, 1.3, 0.86, 0.025, white);
    for (const x of [-4.08, -3.02])
      box(x, 0.34, back + 0.4, 0.04, 0.74, 0.04, iron);
    for (let i = 0; i < capacity; i++)
      chair(
        -5.12 + (i % 10) * 1.01 + (i % 10 >= 5 ? 1.12 : 0),
        -2.57 + Math.floor(i / 10) * 1.19,
        1,
      );
  } else if (office) {
    desk(0, 1.59, 5.25, 0.81);
    for (const x of [-1.23, 1.23]) box(x, 0.795, 1.72, 0.38, 0.01, 0.055, iron);
    for (let i = 0; i < capacity; i++)
      chair((i - (capacity - 1) / 2) * 1.23, 0.84, -1);
    plant(-2.87, -1.92);
  } else {
    const total = Math.ceil(capacity / 2);
    desk(0, 0, capacity === 1 ? 2 : 5.25, 1.36);
    for (let i = 0; i < capacity; i++)
      chair(
        (((i % total) - (total - 1) / 2) * 4.76) / total,
        i < total ? 1.06 : -1.06,
        i < total ? 1 : -1,
      );
    for (const x of capacity === 1 ? [0] : [-1.28, 1.28])
      box(x, 0.8, 0, 0.3, 0.012, 0.09, iron);
    plant(3.12, 1.78);
  }
  return { data: new Float32Array(vertices), seats, w, d };
}
