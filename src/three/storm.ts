import * as THREE from 'three';

const CLOUDS = 30;
const MAX_QUADS = 60;
const DARK = new THREE.Color(0x3a4656);
const LIT = new THREE.Color(0xdbe7ff);
const FLASH_SKY = new THREE.Color(0xa9b8d6);

function puffTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const x = 128 + Math.cos(a) * (28 + (i % 5) * 11);
    const y = 66 + Math.sin(a) * (10 + (i % 4) * 6);
    const r = 30 + (i % 6) * 4;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.42)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return new THREE.CanvasTexture(c);
}

/**
 * Thunderstorm in the distance: drifting dark clouds over the mountains and branching lightning.
 * A strike is at most two pulses followed by several seconds of calm, well under the limit of three
 * flashes a second for photosensitive viewers. With reduced motion the scene itself does not flash.
 */
export function createStormSky(scene: THREE.Scene, reducedMotion: boolean) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const tex = puffTexture();
  const clouds = Array.from({ length: CLOUDS }, (_, i) => {
    const mat = new THREE.SpriteMaterial({ map: tex, color: DARK, transparent: true, opacity: 0.9, depthWrite: false, fog: false });
    const s = new THREE.Sprite(mat);
    const row = i % 3;
    s.position.set(-270 + (i / (CLOUDS - 1)) * 540, 74 + row * 13 + ((i * 7) % 5) * 2, -135 - row * 22);
    const w = 95 + ((i * 13) % 7) * 9;
    s.scale.set(w, w * 0.42, 1);
    group.add(s);
    return s;
  });

  const ribbon = (color: number, additive: boolean) => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(MAX_QUADS * 18);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.MeshBasicMaterial({
      color,
      fog: false,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = additive ? 5 : 6;
    return { geo, pos, mat, mesh };
  };
  const glow = ribbon(0x7c9cff, true);
  const core = ribbon(0xffffff, false);
  const bolt = new THREE.Group();
  bolt.add(glow.mesh, core.mesh);
  group.add(bolt);

  function strike(camera: THREE.Camera) {
    // Near the middle of the picture, so it is seen on a narrow phone screen too
    const x = camera.position.x * -0.6 + (Math.random() - 0.5) * 120;
    const z = -92 - Math.random() * 22;
    bolt.position.set(x, 0, z);
    bolt.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z);

    const quads: [number, number, number, number, number, number][] = [];
    const path = (px: number, py: number, endY: number, step: number, w0: number, drift: number, branches: boolean) => {
      const top = py;
      let w = w0;
      while (py > endY && quads.length < MAX_QUADS) {
        const nx = px + (Math.random() - 0.5) * step * 1.5 + drift;
        const ny = py - step * (0.6 + Math.random() * 0.6);
        const nw = w0 * (0.35 + 0.65 * Math.max(0, (ny - endY) / (top - endY)));
        quads.push([px, py, w, nx, ny, nw]);
        if (branches && Math.random() < 0.34) path(nx, ny, ny - 12 - Math.random() * 16, 4, w0 * 0.5, Math.random() < 0.5 ? -2.4 : 2.4, false);
        px = nx;
        py = ny;
        w = nw;
      }
    };
    path(0, 88, 8, 6, 0.62, 0, true);

    for (const [r, k] of [[core, 1], [glow, 5]] as const) {
      quads.forEach(([x0, y0, w0, x1, y1, w1], i) => {
        const a = w0 * k * 0.5;
        const b = w1 * k * 0.5;
        r.pos.set([x0 - a, y0, 0, x0 + a, y0, 0, x1 - b, y1, 0, x0 + a, y0, 0, x1 + b, y1, 0, x1 - b, y1, 0], i * 18);
      });
      r.geo.setDrawRange(0, quads.length * 6);
      r.geo.attributes.position.needsUpdate = true;
    }
  }

  let nextAt = 0;
  let struckAt = -10;
  let wasActive = false;

  return {
    /** Returns the flash strength 0..1 for the scene lights. */
    update(active: boolean, elapsed: number, dt: number, camera: THREE.Camera): number {
      group.visible = active;
      if (!active) {
        wasActive = false;
        return 0;
      }
      if (!wasActive) {
        wasActive = true;
        nextAt = elapsed + 0.6;
        struckAt = -10;
      }
      if (elapsed >= nextAt) {
        strike(camera);
        struckAt = elapsed;
        nextAt = elapsed + 3.5 + Math.random() * 3;
      }
      const age = elapsed - struckAt;
      let f = 0;
      if (age < 1.1) f = reducedMotion ? 1 - age / 1.1 : age < 0.09 ? 1 : age < 0.17 ? 0.25 : Math.exp(-(age - 0.17) * 4.2);
      bolt.visible = f > 0.03;
      core.mat.opacity = Math.min(1, f * 1.3);
      glow.mat.opacity = f * 0.45;

      for (const c of clouds) {
        if (!reducedMotion) {
          c.position.x += dt * 2.2;
          if (c.position.x > 280) c.position.x -= 560;
        }
        const near = Math.max(0, 1 - Math.abs(c.position.x - bolt.position.x) / 110);
        c.material.color.lerpColors(DARK, LIT, reducedMotion ? 0 : f * near * 0.75);
      }
      if (reducedMotion) return 0;
      if (scene.background instanceof THREE.Color) scene.background.lerp(FLASH_SKY, f * 0.45);
      return f;
    },
    dispose() {
      scene.remove(group);
      tex.dispose();
      clouds.forEach((c) => c.material.dispose());
      for (const r of [core, glow]) {
        r.geo.dispose();
        r.mat.dispose();
      }
    },
  };
}
