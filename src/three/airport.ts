import * as THREE from 'three';

/**
 * Tivat Airport surroundings. Building positions and widths follow the parking chart AD 2 LYTV 02.1-1
 * (scene x = 52 + 0.286 * metres from Stand 1); shapes and colours follow photographs of the airport.
 */
export const BUILDINGS = {
  t2: { x: -40.5, z: -35, w: 17.6, d: 14, h: 5 },
  t1: { x: -7.7, z: -36, w: 33.4, d: 18, h: 6 },
  twr: { x: 13.4, z: -33.5 },
  office: { x: 20, z: -36, w: 8.6, d: 15, h: 5.2 },
  fire: { x: 36.6, z: -34, w: 12, d: 13, h: 5.4 },
  hangar: { x: 50.2, z: -35, w: 8.4, d: 14, h: 6 },
};

const std = (color: number, roughness = 0.85, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

/** Matt outdoor surfaces: without this the studio reflections wash the greenery out to pale mint. */
const natural = (color: number) => {
  const m = std(color, 1);
  m.envMapIntensity = 0.18;
  return m;
};

/** Repeatable pseudo-random numbers, so the landscape is the same on every visit. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a * 1664525 + 1013904223) % 4294967296;
    return a / 4294967296;
  };
}

/* Terrain ------------------------------------------------------------- */

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const wave = (v: number) => Math.sin(v * 0.021) * 0.5 + Math.sin(v * 0.047 + 1.7) * 0.28 + Math.sin(v * 0.113 + 4.1) * 0.14 + Math.sin(v * 0.27) * 0.08;
const bump = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));

/** Long green ridge behind the airport, a steeper hill to the west and the bare rock of Lovćen to the east. */
export function northHeight(x: number, z: number): number {
  const d = -z;
  if (d < 78) return -1;
  const foot = smooth(78, 150, d) * (9 + wave(x * 1.7) * 3);
  const ridge = smooth(140, 285, d) * (34 + wave(x) * 10);
  const west = smooth(100, 215, d) * bump(x, -205, 85) * 34;
  const rock = smooth(285, 370, d) * bump(x, 95, 78) * (36 + wave(x * 4 + z) * 9);
  return foot + ridge + west + rock + wave(x * 3 + z * 2.3) * smooth(90, 200, d) * 3 - 0.5;
}
/** Mountains across the bay: grey limestone peaks above a dark green slope. */
function westHeight(x: number, z: number): number {
  const d = -x;
  return smooth(395, 520, d) * (62 + wave(z * 1.3) * 26 + wave(z * 5 + x) * 7) - 2;
}
/** Low green hills on the far side of the runway. */
function southHeight(x: number, z: number): number {
  return smooth(105, 215, z) * (24 + wave(x * 1.2 + 90) * 10) - 1;
}

function terrain(x0: number, x1: number, z0: number, z1: number, nx: number, nz: number, height: (x: number, z: number) => number, rockFrom: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz);
  geo.rotateX(-Math.PI / 2);
  geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = geo.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const forest = new THREE.Color(0x3f5f33);
  const scrub = new THREE.Color(0x67804a);
  const rock = new THREE.Color(0xa6a59d);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const h = height(x, z);
    p.setY(i, h);
    const n = wave(x * 6 + z * 4.3);
    c.copy(forest).lerp(scrub, smooth(8, 42, h + n * 14));
    c.lerp(rock, smooth(rockFrom, rockFrom + 16, h + n * 9));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.18, side: THREE.DoubleSide }));
  return mesh;
}

/* Small helpers ------------------------------------------------------- */

type Place = { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry?: number; color?: THREE.Color };

function scatter(geo: THREE.BufferGeometry, mat: THREE.Material, places: Place[]): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geo, mat, places.length);
  const o = new THREE.Object3D();
  places.forEach((p, i) => {
    o.position.set(p.x, p.y, p.z);
    o.rotation.set(0, p.ry ?? 0, 0);
    o.scale.set(p.sx, p.sy, p.sz);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    if (p.color) mesh.setColorAt(i, p.color);
  });
  mesh.computeBoundingSphere();
  return mesh;
}

function box(parent: THREE.Object3D, mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, shadow = false): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = shadow;
  parent.add(m);
  return m;
}

/* Buildings ----------------------------------------------------------- */

function buildings(env: THREE.Group) {
  const white = std(0xf1f0ea, 0.8);
  const cream = std(0xd9cba9, 0.92);
  const paleRoof = std(0xb9bec2, 0.7, 0.1);
  const metalRoof = std(0x8b939b, 0.55, 0.3);
  const blue = std(0x1f5fae, 0.55, 0.1);
  const glass = std(0x1b3648, 0.15, 0.75);
  const dark = std(0x2b3138, 0.8);
  const red = std(0xb91c1c, 0.6);

  // Terminal 2: low and white, glazed towards the apron, thin flat roof with a wide overhang
  {
    const b = BUILDINGS.t2;
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    box(g, white, b.w, b.h, b.d, 0, b.h / 2, 0, true);
    box(g, glass, b.w * 0.68, b.h - 1.5, 0.3, b.w * 0.14, (b.h - 1.5) / 2 + 0.3, b.d / 2 + 0.05);
    for (let i = 0; i <= 8; i++) box(g, white, 0.16, b.h - 1.2, 0.2, b.w * (-0.2 + i * 0.085), b.h / 2 - 0.1, b.d / 2 + 0.25);
    box(g, paleRoof, b.w + 2.4, 0.55, b.d + 3.4, 0, b.h + 0.3, 0.7, true);
    env.add(g);
  }

  // Terminal 1: three roof sections, blue fascia, rows of white air-conditioning units on the middle roof
  {
    const b = BUILDINGS.t1;
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    box(g, white, b.w, b.h, b.d, 0, b.h / 2, 0, true);
    const third = b.w / 3;
    box(g, cream, third - 0.2, 0.5, b.d - 0.6, -third, b.h + 0.25, 0, true);
    box(g, metalRoof, third, 1.1, b.d, 0, b.h + 0.55, 0, true);
    box(g, cream, third - 0.2, 0.5, b.d - 0.6, third, b.h + 0.25, 0, true);
    for (const x of [-third - third / 2, -third, third, third + third / 2]) box(g, white, 0.35, 0.95, b.d, x, b.h + 0.45, 0);
    // Glazing with columns, the blue band above it
    box(g, glass, b.w * 0.72, 2.9, 0.3, b.w * 0.12, 1.9, b.d / 2 + 0.05);
    for (let i = 0; i <= 14; i++) box(g, white, 0.2, 3.1, 0.25, b.w * (-0.24 + i * 0.0514), 1.9, b.d / 2 + 0.25);
    box(g, blue, b.w * 0.76, 1.1, 1.5, b.w * 0.12, 4.1, b.d / 2 + 0.6, true);
    box(g, blue, 0.3, b.h, b.d + 0.2, b.w / 2, b.h / 2, 0);
    box(g, white, b.w * 0.76, 0.9, 0.5, b.w * 0.12, 5.2, b.d / 2 + 0.1);
    const units: Place[] = [];
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 6; i++) units.push({ x: -4.4 + i * 1.75, y: b.h + 1.6, z: -5.6 + row * 4.6, sx: 1.15, sy: 1, sz: 2.3 });
    const ac = scatter(new THREE.BoxGeometry(1, 1, 1), std(0xf4f5f5, 0.6, 0.1), units);
    ac.castShadow = true;
    g.add(ac);
    env.add(g);
  }

  // Control tower: square white shaft at the end of Terminal 1, glazed cab leaning outwards, aerials on the roof
  {
    const b = BUILDINGS.twr;
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    box(g, white, 4.4, 13, 4.4, 0, 6.5, 0, true);
    for (const y of [4.4, 7.4, 10.4]) box(g, glass, 1.5, 1.1, 0.12, 0.9, y, 2.22);
    box(g, white, 6, 1.1, 6, 0, 13.4, 0, true);
    box(g, dark, 6.3, 0.18, 6.3, 0, 14.05, 0);
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.2, 2.7, 8), glass);
    cab.position.y = 15.5;
    cab.rotation.y = Math.PI / 8;
    cab.castShadow = true;
    g.add(cab);
    const mullions: Place[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      mullions.push({ x: Math.sin(a) * 3.62, y: 15.5, z: Math.cos(a) * 3.62, sx: 0.16, sy: 2.7, sz: 0.16, ry: a });
    }
    g.add(scatter(new THREE.BoxGeometry(1, 1, 1), white, mullions));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.6, 8), white);
    cap.position.y = 17.1;
    cap.rotation.y = Math.PI / 8;
    cap.castShadow = true;
    g.add(cap);
    for (const [x, z, h] of [[-1.6, 0.6, 3.4], [0, -0.8, 5], [1.5, 0.7, 2.8], [2.1, -1.3, 3.8]] as const) box(g, dark, 0.1, h, 0.1, x, 17.4 + h / 2, z);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    lamp.position.set(0, 22.6, -0.8);
    g.add(lamp);
    env.add(g);

    const o = BUILDINGS.office;
    const og = new THREE.Group();
    og.position.set(o.x, 0, o.z);
    box(og, white, o.w, o.h, o.d, 0, o.h / 2, 0, true);
    for (const y of [1.7, 3.9]) box(og, glass, o.w - 1, 0.95, 0.15, 0, y, o.d / 2 + 0.05);
    box(og, cream, o.w - 0.5, 0.2, o.d - 0.5, 0, o.h + 0.1, 0);
    for (const s of [-1, 1]) box(og, white, 0.25, 0.7, o.d, (s * o.w) / 2, o.h + 0.3, 0);
    env.add(og);
  }

  // Fire station
  {
    const b = BUILDINGS.fire;
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    box(g, white, b.w, b.h, b.d, 0, b.h / 2, 0, true);
    box(g, red, b.w + 0.4, 0.7, b.d + 0.4, 0, b.h + 0.3, 0, true);
    for (const x of [-3.8, 0, 3.8]) box(g, red, 3.1, 3.6, 0.25, x, 1.8, b.d / 2 + 0.05);
    env.add(g);
  }

  // Hangar with a low arched roof
  {
    const b = BUILDINGS.hangar;
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    box(g, paleRoof, b.w, b.h, b.d, 0, b.h / 2, 0, true);
    box(g, metalRoof, b.w - 1.4, b.h - 1, 0.25, 0, (b.h - 1) / 2, b.d / 2 + 0.05);
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(b.w / 2, b.w / 2, b.d, 18, 1, false, -Math.PI / 2, Math.PI), metalRoof);
    arch.rotation.x = -Math.PI / 2;
    arch.scale.set(1, 1, 0.42);
    arch.position.y = b.h;
    arch.castShadow = true;
    g.add(arch);
    env.add(g);
  }

  // Blue-roofed hall behind the car park
  box(env, white, 19, 4.6, 13, -46, 2.3, -70);
  box(env, std(0x2f86cf, 0.6, 0.1), 20, 0.6, 14, -46, 4.9, -70);
}

/* Landscape ----------------------------------------------------------- */

function landscape(env: THREE.Group) {
  const rnd = seeded(7);

  env.add(terrain(-430, 430, -400, -78, 130, 42, northHeight, 62));
  env.add(terrain(-620, -395, -420, 420, 24, 84, westHeight, 58));
  env.add(terrain(-300, 430, 105, 330, 60, 18, southHeight, 200));

  // Bay of Tivat
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(420, 900), new THREE.MeshStandardMaterial({ color: 0x1d6f9e, roughness: 0.24, metalness: 0.3 }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(-345, -0.1, 0);
  env.add(sea);

  // Main road Tivat – Budva
  const road = new THREE.Mesh(new THREE.PlaneGeometry(300, 4.2), std(0x7c8086, 0.95));
  road.rotation.x = -Math.PI / 2;
  road.position.set(20, 0.06, -60.5);
  env.add(road);

  // Cars in the two car parks and on the road
  const paint = [0xf3f4f6, 0xf3f4f6, 0xd1d5db, 0x9ca3af, 0x374151, 0x111827, 0xb91c1c, 0x1d4ed8].map((c) => new THREE.Color(c));
  const cars: Place[] = [];
  const car = (x: number, z: number, ry: number) => cars.push({ x, y: 0.42, z, sx: 0.85, sy: 0.72, sz: 1.8, ry, color: paint[Math.floor(rnd() * paint.length)] });
  for (const [from, to] of [[-59, -33], [-27, 9]]) {
    for (let x = from; x <= to; x += 1.35) for (const z of [-53, -50.4, -46.9]) if (rnd() < 0.78) car(x, z, 0);
  }
  for (let i = 0; i < 16; i++) car(-110 + rnd() * 230, i % 2 ? -61.4 : -59.6, Math.PI / 2);
  env.add(scatter(new THREE.BoxGeometry(1, 1, 1), std(0xffffff, 0.4, 0.2), cars));

  // Mediterranean forest: rounded crowns, thick behind the road, thinner on the slope
  const crown = new THREE.IcosahedronGeometry(1, 1);
  const trees: Place[] = [];
  const tree = (x: number, z: number, s: number, light = 0) => {
    const y = z < -78 ? Math.max(0, northHeight(x, z)) : 0;
    trees.push({ x, y: y + s * 0.8, z, sx: s, sy: s * (0.85 + rnd() * 0.35), sz: s, ry: rnd() * 6, color: new THREE.Color().setHSL(0.27 + rnd() * 0.05, 0.3 + rnd() * 0.12, 0.21 + rnd() * 0.1 + light, THREE.SRGBColorSpace) });
  };
  for (let i = 0; i < 760; i++) {
    const x = -150 + rnd() * 330;
    const z = -66 - rnd() ** 1.4 * 80;
    if (x > -60 && x < -32 && z > -80) continue;
    tree(x, z, 1.4 + rnd() * 1.4);
  }
  for (let i = 0; i < 46; i++) tree(-150 + rnd() * 90 - (i % 2 ? 0 : 20), 62 + rnd() * 40, 1.6 + rnd() * 1.4);
  for (let i = 0; i < 26; i++) tree(-128 + rnd() * 18, -48 + rnd() * 44, 1.4 + rnd() * 1.2);
  // The round trees that stand in front of and behind Terminal 1
  for (const [x, s] of [[-19.4, 1.1], [-17.2, 1.25], [-13.6, 1.5]] as const) tree(x, -26.2, s, -0.04);
  for (let i = 0; i < 9; i++) tree(-24 + i * 4.6, -57.4, 1.6 + rnd() * 0.8);
  const forest = scatter(crown, natural(0xffffff), trees);
  env.add(forest);

  // Cypresses along the fence and the road
  const cypress: Place[] = [];
  for (let i = 0; i < 34; i++) {
    const x = -122 + i * 7.2 + rnd() * 3;
    if (x > -62 && x < 12) continue;
    const s = 0.8 + rnd() * 0.5;
    cypress.push({ x, y: 3.4 * s, z: -48 - rnd() * 8, sx: s, sy: s, sz: s, color: new THREE.Color().setHSL(0.31, 0.3, 0.2 + rnd() * 0.06, THREE.SRGBColorSpace) });
  }
  env.add(scatter(new THREE.ConeGeometry(1.1, 6.8, 7), natural(0xffffff), cypress));

  // Houses with terracotta roofs on the slope, closest together on the west side towards Tivat
  const walls: Place[] = [];
  const roofs: Place[] = [];
  for (let i = 0; i < 95; i++) {
    const west = i < 48;
    const x = west ? -190 + rnd() * 135 : -50 + rnd() * 230;
    const z = west ? -100 - rnd() * 62 : -122 - rnd() * 42;
    const y = northHeight(x, z);
    const w = 2 + rnd() * 1.5;
    const h = 1.4 + rnd() * 1.3;
    const ry = rnd() * 0.8 - 0.4;
    walls.push({ x, y: y + h / 2 + 0.6, z, sx: w, sy: h + 1.4, sz: w * 0.8, ry, color: new THREE.Color(rnd() < 0.7 ? 0xf3eee2 : 0xe6d3b1) });
    roofs.push({ x, y: y + h + 1.9, z, sx: w * 0.86, sy: 1.3, sz: w * 0.68, ry: ry + Math.PI / 4, color: new THREE.Color().setHSL(0.035 + rnd() * 0.02, 0.55, 0.42 + rnd() * 0.1, THREE.SRGBColorSpace) });
  }
  env.add(scatter(new THREE.BoxGeometry(1, 1, 1), natural(0xffffff), walls));
  env.add(scatter(new THREE.ConeGeometry(1, 1, 4), natural(0xffffff), roofs));

  // Boats in the marina and out in the bay
  const hulls: Place[] = [];
  const masts: Place[] = [];
  for (let i = 0; i < 34; i++) {
    const marina = i < 24;
    const x = marina ? -146 - (i % 6) * 5 : -170 - rnd() * 170;
    const z = marina ? -78 + Math.floor(i / 6) * 7 : -120 + rnd() * 220;
    const s = 0.8 + rnd() * 0.7;
    hulls.push({ x, y: 0.35, z, sx: 4 * s, sy: 0.9, sz: 1.3 * s, ry: marina ? 0 : rnd() * 3 });
    if (i % 3) masts.push({ x, y: 3.6 * s, z, sx: 0.12, sy: 6.4 * s, sz: 0.12 });
  }
  env.add(scatter(new THREE.BoxGeometry(1, 1, 1), std(0xffffff, 0.5), hulls));
  env.add(scatter(new THREE.BoxGeometry(1, 1, 1), std(0xe5e7eb, 0.5), masts));
}

/* Airside equipment --------------------------------------------------- */

function airside(env: THREE.Group) {
  // PAPI 3°: a bar of four units on each side of the runway, abeam Stand 4 as drawn on
  // AD 2 LYTV 02.1-1. Bars are PERPENDICULAR (90°) to RWY 14/32; lenses face the RWY 14 approach (west).
  // On slope: the two units nearest the runway show red, the two outer ones white.
  const housing = std(0xf59e0b, 0.6);
  const redLens = new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide });
  const whiteLens = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  [
    { x: -5, zEdge: 32.4, out: -1, face: -1 },
    { x: -1.5, zEdge: 61.4, out: 1, face: -1 },
  ].forEach((bar) => {
    for (let i = 0; i < 4; i++) {
      const z = bar.zEdge + bar.out * i * 2.3;
      box(env, housing, 1.1, 0.8, 1.3, bar.x, 0.5, z);
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5), i < 2 ? redLens : whiteLens);
      lens.position.set(bar.x + bar.face * 0.57, 0.55, z);
      lens.rotation.y = (bar.face * Math.PI) / 2;
      env.add(lens);
    }
  });

  // Perimeter fence; the terminals themselves close the line where they stand
  const posts: Place[] = [];
  for (let x = -96; x <= 118; x += 3) if (x < -50 || (x > -31 && x < -25) || x > 25) posts.push({ x, y: 1.15, z: -25.8, sx: 0.16, sy: 2.3, sz: 0.16 });
  env.add(scatter(new THREE.BoxGeometry(1, 1, 1), std(0x64748b, 0.6, 0.5), posts));
}

export function createTivatEnvironment(): THREE.Group {
  const env = new THREE.Group();
  buildings(env);
  landscape(env);
  airside(env);
  return env;
}

/**
 * Jet blast deflector: a leaning panel with wide red and white stripes on steel supports,
 * as they stand between the apron and the service road. Installed on Stands 4, 5 and 6 (PRO.03.07 p.8).
 */
export function createJetBlastDeflector(): THREE.Group {
  const group = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 12; i++) {
    g.fillStyle = i % 2 ? '#F5F3EF' : '#C8372D';
    g.fillRect((i * 512) / 12, 0, 512 / 12 + 1, 128);
  }
  g.fillStyle = 'rgba(40,40,40,0.35)';
  for (const y of [40, 84]) g.fillRect(0, y, 512, 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.2, 0.25), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 }));
  panel.position.set(0, 1.55, 0);
  panel.rotation.x = -0.34;
  panel.castShadow = true;
  panel.receiveShadow = true;
  group.add(panel);
  const steel = std(0x6b7280, 0.6, 0.4);
  for (const x of [-4.6, -2.3, 0, 2.3, 4.6]) {
    const strut = box(group, steel, 0.18, 3.1, 0.18, x, 1.4, -1.05, true);
    strut.rotation.x = 0.42;
  }
  box(group, steel, 10.7, 0.22, 2, 0, 0.11, -0.7);
  return group;
}
