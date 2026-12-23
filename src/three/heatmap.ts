import * as THREE from 'three';
import { DEFLECTOR_STANDS, MAIN_STANDS } from '../data/procedureData';
import { parkingYaw } from './paths';
import type { AppLang, ParkingMode } from '../utils/progressStore';

export type HeatmapMode = 'off' | 'blast' | 'fod' | 'combined';
export type PaxTerminalId = 'T1' | 'T2';

export interface WaypointXZ {
  x: number;
  z: number;
}

export const TERMINAL_DOORS: Record<PaxTerminalId, { x: number; z: number; labelCg: string; labelEn: string }> = {
  T1: { x: -8, z: -26.8, labelCg: 'Terminal 1', labelEn: 'Terminal 1' },
  T2: { x: -42, z: -26.8, labelCg: 'Terminal 2', labelEn: 'Terminal 2' },
};

export const SERVICE_ROAD_Z = -19.5;
export const STAND_BOARDING_Z = -11.8;

/** World footprint covered by the apron heatmap overlay plane */
const HM_MIN_X = -115;
const HM_MAX_X = 125;
const HM_MIN_Z = -31;
const HM_MAX_Z = 57;
const HM_WORLD_W = HM_MAX_X - HM_MIN_X; // 240
const HM_WORLD_D = HM_MAX_Z - HM_MIN_Z; // 88
const HM_CENTER_X = (HM_MIN_X + HM_MAX_X) * 0.5; // 5
const HM_CENTER_Z = (HM_MIN_Z + HM_MAX_Z) * 0.5; // 13

const GRID_W = 240;
const GRID_H = 88;
const TEX_W = 1024;
const TEX_H = 376;

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Adds a smooth directional elliptical plume into the normalized scalar field */
function addPlume(
  field: Float32Array,
  originX: number,
  originZ: number,
  dirX: number,
  dirZ: number,
  length: number,
  nearHalfWidth: number,
  farHalfWidth: number,
  peakIntensity: number
) {
  const len = Math.max(1, length);
  const maxReach = Math.max(len, Math.max(nearHalfWidth, farHalfWidth) * 1.5);
  const x0 = Math.max(0, Math.floor(((originX - maxReach - HM_MIN_X) / HM_WORLD_W) * GRID_W));
  const x1 = Math.min(GRID_W - 1, Math.ceil(((originX + maxReach - HM_MIN_X) / HM_WORLD_W) * GRID_W));
  const z0 = Math.max(0, Math.floor(((originZ - maxReach - HM_MIN_Z) / HM_WORLD_D) * GRID_H));
  const z1 = Math.min(GRID_H - 1, Math.ceil(((originZ + maxReach - HM_MIN_Z) / HM_WORLD_D) * GRID_H));

  // Perpendicular axis
  const perpX = -dirZ;
  const perpZ = dirX;

  for (let gz = z0; gz <= z1; gz++) {
    const wz = HM_MIN_Z + ((gz + 0.5) / GRID_H) * HM_WORLD_D;
    const dz = wz - originZ;
    for (let gx = x0; gx <= x1; gx++) {
      const wx = HM_MIN_X + ((gx + 0.5) / GRID_W) * HM_WORLD_W;
      const dx = wx - originX;
      const along = dx * dirX + dz * dirZ;
      if (along < -2.5 || along > len) continue;

      const t = clamp01(along / len);
      const halfW = nearHalfWidth + (farHalfWidth - nearHalfWidth) * t;
      const lateral = Math.abs(dx * perpX + dz * perpZ);
      if (lateral > halfW) continue;

      const latFalloff = 1 - lateral / halfW;
      const smoothLat = latFalloff * latFalloff * (3 - 2 * latFalloff);
      const longFalloff = along < 0 ? clamp01((along + 2.5) / 2.5) : Math.pow(1 - t, 0.85);
      const val = peakIntensity * smoothLat * longFalloff;
      const idx = gz * GRID_W + gx;
      if (val > field[idx]) {
        // Max blend with subtle additive spillover for overlapping zones
        field[idx] = Math.min(1, field[idx] * 0.25 + val);
      } else {
        field[idx] = Math.min(1, field[idx] + val * 0.22);
      }
    }
  }
}

/** Adds a smooth radial Gaussian-like hotspot into the scalar field */
function addRadial(
  field: Float32Array,
  cx: number,
  cz: number,
  rx: number,
  rz: number,
  intensity: number
) {
  const x0 = Math.max(0, Math.floor(((cx - rx - HM_MIN_X) / HM_WORLD_W) * GRID_W));
  const x1 = Math.min(GRID_W - 1, Math.ceil(((cx + rx - HM_MIN_X) / HM_WORLD_W) * GRID_W));
  const z0 = Math.max(0, Math.floor(((cz - rz - HM_MIN_Z) / HM_WORLD_D) * GRID_H));
  const z1 = Math.min(GRID_H - 1, Math.ceil(((cz + rz - HM_MIN_Z) / HM_WORLD_D) * GRID_H));

  for (let gz = z0; gz <= z1; gz++) {
    const wz = HM_MIN_Z + ((gz + 0.5) / GRID_H) * HM_WORLD_D;
    const nz = (wz - cz) / rz;
    for (let gx = x0; gx <= x1; gx++) {
      const wx = HM_MIN_X + ((gx + 0.5) / GRID_W) * HM_WORLD_W;
      const nx = (wx - cx) / rx;
      const d2 = nx * nx + nz * nz;
      if (d2 >= 1) continue;
      const falloff = Math.pow(1 - d2, 1.45);
      const idx = gz * GRID_W + gx;
      field[idx] = Math.min(1, Math.max(field[idx], field[idx] * 0.2 + intensity * falloff));
    }
  }
}

/** Scientific thermal color ramp for Jet Blast (blue-cyan -> yellow -> orange -> crimson) */
function sampleBlastColor(v: number): [number, number, number, number] {
  if (v < 0.06) return [0, 0, 0, 0];
  if (v < 0.28) {
    const t = (v - 0.06) / 0.22;
    return [
      Math.round(14 + t * 24),
      Math.round(165 + t * 65),
      Math.round(233 - t * 90),
      Math.round(40 + t * 88),
    ];
  }
  if (v < 0.55) {
    const t = (v - 0.28) / 0.27;
    return [
      Math.round(38 + t * 212),
      Math.round(230 - t * 26),
      Math.round(143 - t * 122),
      Math.round(128 + t * 48),
    ];
  }
  if (v < 0.8) {
    const t = (v - 0.55) / 0.25;
    return [
      Math.round(250 - t * 6),
      Math.round(204 - t * 102),
      Math.round(21 - t * 5),
      Math.round(176 + t * 32),
    ];
  }
  const t = clamp01((v - 0.8) / 0.2);
  return [
    Math.round(244 - t * 24),
    Math.round(102 - t * 64),
    Math.round(16 + t * 22),
    Math.round(208 + t * 24),
  ];
}

/** Distinct FOD hazard color ramp (teal -> lime-amber -> magenta -> deep violet-red) */
function sampleFodColor(v: number): [number, number, number, number] {
  if (v < 0.07) return [0, 0, 0, 0];
  if (v < 0.34) {
    const t = (v - 0.07) / 0.27;
    return [
      Math.round(20 + t * 180),
      Math.round(184 + t * 30),
      Math.round(166 - t * 140),
      Math.round(48 + t * 82),
    ];
  }
  if (v < 0.65) {
    const t = (v - 0.34) / 0.31;
    return [
      Math.round(200 + t * 36),
      Math.round(214 - t * 142),
      Math.round(26 + t * 127),
      Math.round(130 + t * 54),
    ];
  }
  const t = clamp01((v - 0.65) / 0.35);
  return [
    Math.round(236 - t * 44),
    Math.round(72 - t * 46),
    Math.round(153 + t * 52),
    Math.round(184 + t * 44),
  ];
}

function buildBlastField(field: Float32Array, parkingMode: ParkingMode) {
  field.fill(0);
  const yaw = parkingYaw(parkingMode);
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);
  const backX = -fwdX;
  const backZ = -fwdZ;
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  // Main stands 1–6 (mirroring parkedAirliners positions at spec.z - 2.5)
  MAIN_STANDS.forEach((s) => {
    if (s.id === '5A' || s.id === '7') return;
    const acX = s.x;
    const acZ = s.z - 2.5;
    // Deflectors stand on the building side: they only help when the exhaust goes that way
    const hasDeflector = parkingMode === 'angled_45' && DEFLECTOR_STANDS.includes(s.id);
    const plumeLen = hasDeflector ? 14.5 : 30.5;
    const peak = hasDeflector ? 0.68 : 0.98;
    const farW = hasDeflector ? 8.2 : 13.5;

    // Twin turbofan exhaust plumes behind wings
    [-2.0, 2.0].forEach((lat) => {
      const exX = acX + rightX * lat + backX * 2.2;
      const exZ = acZ + rightZ * lat + backZ * 2.2;
      addPlume(field, exX, exZ, backX, backZ, plumeLen, 2.7, farW, peak);
    });

    // Deflector deflection heat halo at Stands 4, 5, 6
    if (hasDeflector) {
      addRadial(field, acX, acZ - 11.2, 6.2, 3.8, 0.5);
    }

    // Engine intake suction pocket ahead of aircraft
    const inX = acX + fwdX * 5.2;
    const inZ = acZ + fwdZ * 5.2;
    addRadial(field, inX, inZ, 5.2, 5.2, 0.24);
  });

  // Stand 7 (West wide-body / run-up stand — strongest blast sweep)
  const st7 = MAIN_STANDS.find((s) => s.id === '7');
  if (st7) {
    const yaw7 = parkingYaw(parkingMode);
    const bX7 = -Math.sin(yaw7);
    const bZ7 = -Math.cos(yaw7);
    addPlume(field, st7.x + bX7 * 2, st7.z - 2.5 + bZ7 * 2, bX7, bZ7, 36, 4.5, 16, 1.0);
    // Run-up wash across west service road & Passage E
    if (parkingMode === 'angled_45') addRadial(field, -69.5, -16, 14, 9, 0.62);
  }

  // TWY B → Stand 1 high-power turn-in wash
  addPlume(field, 54, 24, -0.25, -0.96, 22, 4.2, 11.5, 0.72);
  // Stand 1–3 service road spill warning zone
  if (parkingMode === 'angled_45') addRadial(field, 34, -18.5, 22, 5.2, 0.54);

  // GA Apron self-power wash (GA1–GA6 close to north service road)
  addPlume(field, 91, -11.5, 0, -1, 12.5, 18, 22, 0.48);
}

function buildFodField(field: Float32Array, parkingMode: ParkingMode) {
  field.fill(0);
  const yaw = parkingYaw(parkingMode);
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);

  // 1. Critical service road crossings ahead of Stands 1–3 (PRO. p.12 restriction)
  addPlume(field, 10, -19.5, 1, 0, 50, 4.8, 5.4, 0.94);

  // 2. Service road passenger flow corridor from Terminal 2 & Terminal 1
  addPlume(field, -60, -19.5, 1, 0, 72, 4.0, 4.4, 0.66);
  // Terminal 1 & Terminal 2 exit aprons (dropped tags, caps, litter, hardware)
  addRadial(field, TERMINAL_DOORS.T1.x, -23.5, 13, 6.2, 0.72);
  addRadial(field, TERMINAL_DOORS.T2.x, -23.5, 12, 6.0, 0.68);

  // 3. Hot Spot HS1 / TWY B & RWY 14/32 junction (blown gravel & debris convergence)
  addRadial(field, 53, 26.5, 18, 12.5, 0.96);
  addRadial(field, 53, 14, 14, 7.5, 0.64);

  // 4. Stand 7 run-up corridor & Passage E grass edge suction
  addRadial(field, -63, -10, 17, 13, 0.85);
  addRadial(field, -88, 20, 13, 11, 0.58);

  // 5. Individual aircraft stand intake/chock/GSE pockets
  MAIN_STANDS.forEach((s) => {
    if (s.id === '5A') return;
    const acZ = s.z - 2.5;
    addRadial(field, s.x + fwdX * 3.8, acZ + fwdZ * 3.8, 6.2, 6.0, 0.56);
    // GSE parking shoulder beside nose
    addRadial(field, s.x + 5.6, -12.5, 4.2, 4.0, 0.48);
  });

  // 6. GA Apron perimeter / tow corridor
  addRadial(field, 90, -15, 22, 6.2, 0.55);
  addRadial(field, 90, 12, 20, 5.2, 0.42);
}

export interface ApronHeatmapHandle {
  mesh: THREE.Mesh;
  update: (mode: HeatmapMode, parkingMode: ParkingMode, lang: AppLang) => void;
  dispose: () => void;
}

export function createApronHeatmapHandle(maxAniso: number): ApronHeatmapHandle {
  const displayCanvas = document.createElement('canvas');
  displayCanvas.width = TEX_W;
  displayCanvas.height = TEX_H;
  const displayCtx = displayCanvas.getContext('2d')!;

  const gridCanvas = document.createElement('canvas');
  gridCanvas.width = GRID_W;
  gridCanvas.height = GRID_H;
  const gridCtx = gridCanvas.getContext('2d')!;
  const imgData = gridCtx.createImageData(GRID_W, GRID_H);

  const blastField = new Float32Array(GRID_W * GRID_H);
  const fodField = new Float32Array(GRID_W * GRID_H);

  const texture = new THREE.CanvasTexture(displayCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, Math.max(1, maxAniso));
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;

  const geometry = new THREE.PlaneGeometry(HM_WORLD_W, HM_WORLD_D);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(HM_CENTER_X, 0.17, HM_CENTER_Z);
  mesh.renderOrder = 3;
  mesh.visible = false;

  const wx = (x: number) => ((x - HM_MIN_X) / HM_WORLD_W) * TEX_W;
  const wz = (z: number) => ((z - HM_MIN_Z) / HM_WORLD_D) * TEX_H;

  let lastKey = '';

  const update = (mode: HeatmapMode, parkingMode: ParkingMode, lang: AppLang) => {
    mesh.visible = mode !== 'off';
    if (mode === 'off') return;

    const key = `${mode}|${parkingMode}|${lang}`;
    if (key === lastKey) return;
    lastKey = key;

    const isEn = lang === 'en';
    const data = imgData.data;

    if (mode === 'blast' || mode === 'combined') {
      buildBlastField(blastField, parkingMode);
    }
    if (mode === 'fod' || mode === 'combined') {
      buildFodField(fodField, parkingMode);
    }

    for (let i = 0; i < GRID_W * GRID_H; i++) {
      const p = i * 4;
      if (mode === 'blast') {
        const [r, g, b, a] = sampleBlastColor(blastField[i]);
        data[p] = r;
        data[p + 1] = g;
        data[p + 2] = b;
        data[p + 3] = a;
      } else if (mode === 'fod') {
        const [r, g, b, a] = sampleFodColor(fodField[i]);
        data[p] = r;
        data[p + 1] = g;
        data[p + 2] = b;
        data[p + 3] = a;
      } else {
        // Combined: warm jet blast thermal field + purple/magenta FOD blend
        const bv = blastField[i];
        const fv = fodField[i];
        const [br, bg, bb, ba] = sampleBlastColor(bv);
        const [fr, fg, fb, fa] = sampleFodColor(fv);
        if (ba === 0 && fa === 0) {
          data[p] = 0;
          data[p + 1] = 0;
          data[p + 2] = 0;
          data[p + 3] = 0;
        } else {
          const wB = ba * 0.65;
          const wF = fa * 0.55;
          const sum = wB + wF;
          data[p] = Math.round((br * wB + fr * wF) / sum);
          data[p + 1] = Math.round((bg * wB + fg * wF) / sum);
          data[p + 2] = Math.round((bb * wB + fb * wF) / sum);
          data[p + 3] = Math.min(220, Math.round(Math.max(ba * 0.85, fa * 0.8) + Math.min(ba, fa) * 0.2));
        }
      }
    }

    gridCtx.putImageData(imgData, 0, 0);
    displayCtx.clearRect(0, 0, TEX_W, TEX_H);
    displayCtx.imageSmoothingEnabled = true;
    displayCtx.imageSmoothingQuality = 'high';
    displayCtx.drawImage(gridCanvas, 0, 0, TEX_W, TEX_H);

    // Crisp vector iso-rings & tactical callouts on top of smooth heatmap
    displayCtx.save();
    displayCtx.textAlign = 'center';
    displayCtx.textBaseline = 'middle';

    const drawBadge = (x: number, z: number, text: string, bg: string, fg = '#FFFFFF') => {
      const px = wx(x);
      const pz = wz(z);
      displayCtx.font = 'bold 13px "Barlow Condensed", sans-serif';
      const w = Math.max(48, displayCtx.measureText(text).width + 14);
      displayCtx.fillStyle = bg;
      displayCtx.beginPath();
      displayCtx.roundRect(px - w / 2, pz - 11, w, 22, 6);
      displayCtx.fill();
      displayCtx.strokeStyle = 'rgba(255,255,255,0.65)';
      displayCtx.lineWidth = 1.2;
      displayCtx.stroke();
      displayCtx.fillStyle = fg;
      displayCtx.fillText(text, px, pz + 0.5);
    };

    if (mode === 'blast' || mode === 'combined') {
      // Deflector stand green outlines (4, 5, 6)
      displayCtx.strokeStyle = 'rgba(34, 197, 94, 0.9)';
      displayCtx.lineWidth = 2.4;
      displayCtx.setLineDash([6, 4]);
      DEFLECTOR_STANDS.forEach((sid) => {
        const st = MAIN_STANDS.find((item) => item.id === sid);
        if (!st) return;
        displayCtx.beginPath();
        displayCtx.moveTo(wx(st.x - 6), wz(st.z - 12.2));
        displayCtx.lineTo(wx(st.x + 6), wz(st.z - 12.2));
        displayCtx.stroke();
      });
      displayCtx.setLineDash([]);

      // Subtle directional exhaust arrows for Stands 1–3 & 7
      const yaw = parkingYaw(parkingMode);
      const bx = -Math.sin(yaw);
      const bz = -Math.cos(yaw);
      displayCtx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      displayCtx.lineWidth = 2;
      ['1', '2', '3', '7'].forEach((sid) => {
        const st = MAIN_STANDS.find((item) => item.id === sid);
        if (!st) return;
        const sx = wx(st.x + bx * 5);
        const sz = wz(st.z - 2.5 + bz * 5);
        const ex = wx(st.x + bx * 19);
        const ez = wz(st.z - 2.5 + bz * 19);
        displayCtx.beginPath();
        displayCtx.moveTo(sx, sz);
        displayCtx.lineTo(ex, ez);
        displayCtx.stroke();
        const ang = Math.atan2(ez - sz, ex - sx);
        displayCtx.beginPath();
        displayCtx.moveTo(ex, ez);
        displayCtx.lineTo(ex - Math.cos(ang - 0.5) * 9, ez - Math.sin(ang - 0.5) * 9);
        displayCtx.moveTo(ex, ez);
        displayCtx.lineTo(ex - Math.cos(ang + 0.5) * 9, ez - Math.sin(ang + 0.5) * 9);
        displayCtx.stroke();
      });

      drawBadge(-20, -14.5, isEn ? 'DEFLECTORS 4–6' : 'DEFLEKTORI 4–6', 'rgba(21,128,61,0.92)');
      drawBadge(34, -22.5, isEn ? 'NO DEFLECTOR · 1–3' : 'BEZ DEFLEKTORA · 1–3', 'rgba(185,28,28,0.92)');
      drawBadge(-59.5, -23.5, isEn ? 'STAND 7 RUN-UP' : 'POZ. 7 RUN-UP', 'rgba(153,27,27,0.92)');
    }

    if (mode === 'fod' || mode === 'combined') {
      // Dashed FOD focus perimeters
      displayCtx.strokeStyle = 'rgba(250, 204, 21, 0.92)';
      displayCtx.lineWidth = 2.4;
      displayCtx.setLineDash([8, 6]);
      // Service road Stand 1–3 FOD strip
      displayCtx.strokeRect(wx(8), wz(-23.2), wx(60) - wx(8), wz(-16) - wz(-23.2));
      // HS1 circle
      displayCtx.beginPath();
      displayCtx.ellipse(wx(53), wz(26.5), (17 / HM_WORLD_W) * TEX_W, (12 / HM_WORLD_D) * TEX_H, 0, 0, Math.PI * 2);
      displayCtx.stroke();
      displayCtx.setLineDash([]);

      drawBadge(53, 31, isEn ? 'HS1 · HIGH FOD' : 'HS1 · VISOK FOD', 'rgba(162,28,175,0.92)');
      drawBadge(-31, -24.5, isEn ? 'PAX ROAD T1/T2 · FOD' : 'PUTNICI T1/T2 · FOD', 'rgba(126,34,206,0.92)');
      drawBadge(92, -16, isEn ? 'GA FOD EDGE' : 'GA RUB · FOD', 'rgba(162,28,175,0.92)');
    }

    displayCtx.restore();
    texture.needsUpdate = true;
  };

  const dispose = () => {
    geometry.dispose();
    material.dispose();
    texture.dispose();
  };

  return { mesh, update, dispose };
}

/**
 * Computes the real Tivat Airport 3-segment passenger walkway along the service road:
 * Terminal 1 (-8, -26.8) or Terminal 2 (-42, -26.8) -> Service Road (z = -19.5) -> Stand X -> Aircraft Stairs (-11.8).
 */
export function buildPassengerWalkway(
  terminal: PaxTerminalId,
  standId: string,
  reverseArrival = false
): WaypointXZ[] {
  const door = TERMINAL_DOORS[terminal];
  const stand = MAIN_STANDS.find((s) => s.id === standId) ?? MAIN_STANDS.find((s) => s.id === '2')!;
  const departurePath: WaypointXZ[] = [
    { x: door.x, z: door.z },
    { x: door.x, z: SERVICE_ROAD_Z },
    { x: stand.x, z: SERVICE_ROAD_Z },
    { x: stand.x, z: STAND_BOARDING_Z },
  ];
  return reverseArrival ? [...departurePath].reverse() : departurePath;
}

/** Sample smooth XZ position and heading yaw along a polyline for u in [0, 1] */
export function sampleWalkwayPath(
  waypoints: WaypointXZ[],
  u: number
): { x: number; z: number; yaw: number } {
  if (waypoints.length < 2) {
    return { x: waypoints[0]?.x ?? 0, z: waypoints[0]?.z ?? 0, yaw: 0 };
  }
  let total = 0;
  const segLens: number[] = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const dx = waypoints[i + 1].x - waypoints[i].x;
    const dz = waypoints[i + 1].z - waypoints[i].z;
    const l = Math.hypot(dx, dz);
    segLens.push(l);
    total += l;
  }
  if (total < 0.001) {
    return { x: waypoints[0].x, z: waypoints[0].z, yaw: 0 };
  }
  let target = clamp01(u) * total;
  for (let i = 0; i < segLens.length; i++) {
    const l = segLens[i];
    if (l < 0.001) continue;
    if (target <= l || i === segLens.length - 1) {
      const f = clamp01(target / l);
      const a = waypoints[i];
      const b = waypoints[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      return {
        x: a.x + dx * f,
        z: a.z + dz * f,
        yaw: Math.atan2(dx, dz),
      };
    }
    target -= l;
  }
  const last = waypoints[waypoints.length - 1];
  return { x: last.x, z: last.z, yaw: 0 };
}

export interface PassengerWalkwayHandle {
  group: THREE.Group;
  updateRoute: (waypoints: WaypointXZ[], active: boolean) => void;
  tick: (elapsed: number, halted: boolean) => void;
  dispose: () => void;
}

/** Creates an animated chevron-marked painted walkway ribbon lying flush on the apron/service road */
export function createPassengerWalkwayHandle(maxAniso: number): PassengerWalkwayHandle {
  const group = new THREE.Group();
  group.visible = false;

  const texW = 256;
  const texH = 64;
  const canvas = document.createElement('canvas');
  canvas.width = texW;
  canvas.height = texH;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(21, 128, 61, 0.72)';
  ctx.fillRect(0, 0, texW, texH);
  // Crisp white edge stripes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fillRect(0, 0, texW, 5);
  ctx.fillRect(0, texH - 5, texW, 5);
  // Repeating forward chevrons (pointing +X)
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let cx = 24; cx < texW; cx += 64) {
    ctx.beginPath();
    ctx.moveTo(cx - 12, 16);
    ctx.lineTo(cx + 12, texH / 2);
    ctx.lineTo(cx - 12, texH - 16);
    ctx.stroke();
  }

  const arrowTex = new THREE.CanvasTexture(canvas);
  arrowTex.colorSpace = THREE.SRGBColorSpace;
  arrowTex.anisotropy = Math.min(8, Math.max(1, maxAniso));
  arrowTex.wrapS = THREE.RepeatWrapping;
  arrowTex.wrapT = THREE.ClampToEdgeWrapping;

  const stripMat = new THREE.MeshBasicMaterial({
    map: arrowTex,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });

  const nodeGeo = new THREE.CircleGeometry(1.55, 20);
  const startMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const endMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });

  const segGeo = new THREE.PlaneGeometry(1, 2.35);
  const segMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(segGeo, stripMat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.21;
    m.renderOrder = 4;
    m.visible = false;
    group.add(m);
    segMeshes.push(m);
  }

  const startDot = new THREE.Mesh(nodeGeo, startMat);
  startDot.rotation.x = -Math.PI / 2;
  startDot.position.y = 0.22;
  startDot.renderOrder = 5;
  group.add(startDot);

  const endDot = new THREE.Mesh(nodeGeo, endMat);
  endDot.rotation.x = -Math.PI / 2;
  endDot.position.y = 0.22;
  endDot.renderOrder = 5;
  group.add(endDot);

  const segTextures: THREE.CanvasTexture[] = [arrowTex];
  const segMats: THREE.MeshBasicMaterial[] = [stripMat];
  for (let i = 1; i < 3; i++) {
    const clonedTex = arrowTex.clone();
    clonedTex.needsUpdate = true;
    clonedTex.wrapS = THREE.RepeatWrapping;
    clonedTex.wrapT = THREE.ClampToEdgeWrapping;
    const mat = stripMat.clone();
    mat.map = clonedTex;
    segMeshes[i].material = mat;
    segTextures.push(clonedTex);
    segMats.push(mat);
  }

  let routeKey = '';

  const updateRoute = (waypoints: WaypointXZ[], active: boolean) => {
    group.visible = active && waypoints.length >= 2;
    if (!group.visible) return;

    const key = waypoints.map((w) => `${w.x.toFixed(1)},${w.z.toFixed(1)}`).join('|');
    if (key === routeKey) return;
    routeKey = key;

    for (let i = 0; i < 3; i++) {
      const m = segMeshes[i];
      if (i < waypoints.length - 1) {
        const a = waypoints[i];
        const b = waypoints[i + 1];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const len = Math.hypot(dx, dz);
        if (len < 0.5) {
          m.visible = false;
          continue;
        }
        m.visible = true;
        m.scale.set(len, 1, 1);
        m.position.set((a.x + b.x) * 0.5, 0.21, (a.z + b.z) * 0.5);
        // Plane rotated -PI/2 around X: local +X maps to world +X, local +Y maps to world -Z
        m.rotation.set(-Math.PI / 2, 0, -Math.atan2(dz, dx));
        segTextures[i].repeat.set(Math.max(1, len / 6.5), 1);
      } else {
        m.visible = false;
      }
    }

    const first = waypoints[0];
    const last = waypoints[waypoints.length - 1];
    startDot.position.set(first.x, 0.22, first.z);
    endDot.position.set(last.x, 0.22, last.z);
  };

  const tick = (elapsed: number, halted: boolean) => {
    if (!group.visible) return;
    const speed = halted ? 0 : 0.9;
    segTextures.forEach((tex) => {
      tex.offset.x = -(elapsed * speed) % 1;
    });
    startMat.color.setHex(halted ? 0xef4444 : 0x22c55e);
  };

  const dispose = () => {
    segGeo.dispose();
    nodeGeo.dispose();
    startMat.dispose();
    endMat.dispose();
    segTextures.forEach((t) => t.dispose());
    segMats.forEach((m) => m.dispose());
  };

  return { group, updateRoute, tick, dispose };
}
