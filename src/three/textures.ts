import * as THREE from 'three';
import { FLOODLIGHT_X, GA_INS, GA_LINES, NORTH_FROM_ROW_DEG, STAND_ARROWS, STAND_CHART, STAND_LIMIT_LINES } from '../data/apronChart';
import { STAND_Z, TAXILANE_Z } from './paths';

/**
 * Chart metres → scene. Along the stand row the scale is true (18 units = 63 m between stands).
 * Across it the scene is stretched so the enlarged aircraft fit between the taxilane and the road.
 */
const CHART_X = 18 / 63;
const chartX = (m: number) => 52 + m * CHART_X;
const gaX = (m: number) => 75 + ((m - GA_INS.G1[0]) * 16) / (GA_INS.G3[0] - GA_INS.G1[0]);
const gaZ = (m: number) =>
  m <= GA_INS.G1[1]
    ? 3.5 + ((m - GA_INS.G1[1]) * 10) / (GA_INS.G1[1] - GA_INS.G2[1])
    : 3.5 + ((m - GA_INS.G1[1]) * (TAXILANE_Z - 3.5)) / (29 - GA_INS.G1[1]);
/** Mast x positions; the GA part of the scene has its own scale. */
export const FLOODLIGHT_SCENE_X = FLOODLIGHT_X.map((m) => (m > 40 ? Math.min(118, gaX(m)) : chartX(m)));

function applyAnisotropy(tex: THREE.CanvasTexture, maxAniso: number) {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAniso));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a high-resolution procedural ground map faithfully mirroring the official
 * AIP Serbia/Montenegro AD 2 LYTV 02.1-1 (30 OCT 25) Aircraft Parking/Docking Chart — ICAO
 * for Tivat Airport, plus GA Apron combined markings from PRO. p.14.
 * World footprint: width 260m (X: -130..+130), depth 140m (Z: -70..+70).
 */
export function createApronTexture(maxAniso: number): THREE.CanvasTexture {
  const W = 2048;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const wx = (x: number) => ((x + 130) / 260) * W;
  const wz = (z: number) => ((z + 70) / 140) * H;
  const sx = (m: number) => (m / 260) * W;
  const sz = (m: number) => (m / 140) * H;

  // Base coastal grass outside paved area
  ctx.fillStyle = '#5E7C4E';
  ctx.fillRect(0, 0, W, H);

  // Subtle mowed grass stripes
  ctx.fillStyle = 'rgba(72, 98, 58, 0.25)';
  for (let i = 0; i < 40; i++) {
    ctx.fillRect(0, i * 26, W, 13);
  }

  // Gradišnica stream/river along northwest corner (AD 2 LYTV 02.1-1)
  ctx.save();
  ctx.fillStyle = '#3891B8';
  ctx.beginPath();
  ctx.moveTo(wx(-130), wz(-46));
  ctx.quadraticCurveTo(wx(-116), wz(-52), wx(-105), wz(-70));
  ctx.lineTo(wx(-92), wz(-70));
  ctx.quadraticCurveTo(wx(-107), wz(-46), wx(-130), wz(-34));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(224,242,254,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(wx(-128), wz(-40));
  ctx.quadraticCurveTo(wx(-112), wz(-49), wx(-98), wz(-70));
  ctx.stroke();
  ctx.fillStyle = 'rgba(224,242,254,0.88)';
  ctx.font = 'italic bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Gradišnica', wx(-112), wz(-58));
  ctx.restore();

  // Tivat – Budva main road (angled across north perimeter)
  ctx.save();
  ctx.strokeStyle = '#3B424A';
  ctx.lineWidth = sz(5.6);
  ctx.beginPath();
  ctx.moveTo(wx(-52), wz(-69));
  ctx.lineTo(wx(125), wz(-31));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(248,250,252,0.68)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.moveTo(wx(-52), wz(-69));
  ctx.lineTo(wx(125), wz(-31));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.save();
  ctx.translate(wx(8), wz(-56));
  ctx.rotate(0.21);
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Tivat — Budva', 0, -10);
  ctx.restore();
  ctx.restore();

  // Public Car Parks north of Terminal 1 & 2
  ctx.fillStyle = '#474F58';
  ctx.fillRect(wx(-60), wz(-54), sx(28), sz(12));
  ctx.fillRect(wx(-28), wz(-53), sx(38), sz(11));
  ctx.strokeStyle = 'rgba(241,245,249,0.38)';
  ctx.lineWidth = 1.5;
  for (let px = -58; px <= -36; px += 4) {
    ctx.beginPath();
    ctx.moveTo(wx(px), wz(-53));
    ctx.lineTo(wx(px), wz(-48));
    ctx.stroke();
  }
  for (let px = -24; px <= 6; px += 4) {
    ctx.beginPath();
    ctx.moveTo(wx(px), wz(-52));
    ctx.lineTo(wx(px), wz(-47));
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(241,245,249,0.75)';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAR PARK', wx(-48), wz(-44.5));
  ctx.fillText('CAR PARK', wx(-9), wz(-44.5));

  // Main paved airport apron (APN, PCN 64) + curved west shoulder around Stand 7
  ctx.fillStyle = '#56575B';
  ctx.beginPath();
  ctx.moveTo(wx(-77), wz(-22));
  ctx.lineTo(wx(66), wz(-22));
  ctx.lineTo(wx(66), wz(17));
  ctx.lineTo(wx(-90), wz(17));
  ctx.quadraticCurveTo(wx(-77), wz(8), wx(-77), wz(-6));
  ctx.closePath();
  ctx.fill();

  // GA Apron (ELEV 15, PCN 69 — slightly brighter concrete asphalt)
  ctx.fillStyle = '#5E5F62';
  ctx.beginPath();
  ctx.moveTo(wx(66), wz(-20));
  ctx.lineTo(wx(120), wz(-20));
  ctx.lineTo(wx(120), wz(17));
  ctx.lineTo(wx(66), wz(17));
  ctx.closePath();
  ctx.fill();

  // Asphalt micro-noise across apron
  for (let i = 0; i < 6500; i++) {
    const rx = wx(-77) + Math.random() * sx(197);
    const ry = wz(-22) + Math.random() * sz(39);
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(rx, ry, 2.5, 2.5);
  }

  // Resurfaced patches and rubber left by turning aircraft
  ctx.fillStyle = 'rgba(38,38,40,0.2)';
  for (const [x, z, w, d] of [[-27, -11, 9, 5], [-46, -4, 7, 3], [6, -12, 6, 3.4], [23, -5, 8, 3], [41, -11, 7, 4]]) ctx.fillRect(wx(x), wz(z), sx(w), sz(d));
  for (let i = 0; i < 46; i++) {
    const w = 10 + Math.random() * 46;
    ctx.fillStyle = `rgba(24,24,26,${0.05 + Math.random() * 0.08})`;
    ctx.fillRect(wx(-70 + Math.random() * 125), wz(9.5 + Math.random() * 5.6), sx(w), 2 + Math.random() * 5);
  }

  // Service Road strip (immediately north of all stands & terminals gap)
  ctx.fillStyle = '#4A4C50';
  ctx.fillRect(wx(-96), wz(-24.5), sx(213), sz(8.8));

  // Runway 14/32 (south side)
  ctx.fillStyle = '#383E46';
  ctx.fillRect(wx(-130), wz(34), sx(260), sz(26));

  // West Stand 7 / TWY A curved loop connector (matches AD 2 LYTV 02.1-1)
  ctx.fillStyle = '#56575B';
  ctx.beginPath();
  ctx.moveTo(wx(-77), wz(-6));
  ctx.quadraticCurveTo(wx(-78), wz(6), wx(-91), wz(11));
  ctx.quadraticCurveTo(wx(-102), wz(17), wx(-106), wz(35));
  ctx.lineTo(wx(-78), wz(35));
  ctx.quadraticCurveTo(wx(-84), wz(18), wx(-72), wz(16.5));
  ctx.closePath();
  ctx.fill();

  // Iconic curved Taxiway B flare junction connecting Main Apron, GA Apron & RWY 14/32
  ctx.fillStyle = '#525357';
  ctx.beginPath();
  ctx.moveTo(wx(30), wz(16.5));
  ctx.quadraticCurveTo(wx(47), wz(18), wx(44), wz(34.5));
  ctx.lineTo(wx(62), wz(34.5));
  ctx.quadraticCurveTo(wx(59), wz(18), wx(78), wz(16.5));
  ctx.closePath();
  ctx.fill();

  // Service road white edge lines & dashed center
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(wx(-94), wz(-23.8));
  ctx.lineTo(wx(115), wz(-23.8));
  ctx.moveTo(wx(-94), wz(-16.1));
  ctx.lineTo(wx(115), wz(-16.1));
  ctx.stroke();

  ctx.setLineDash([14, 14]);
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(wx(-94), wz(-19.95));
  ctx.lineTo(wx(115), wz(-19.95));
  ctx.stroke();
  ctx.setLineDash([]);

  // Restricted Service Road hatched zone in front of Stands 1, 2, 3 (PRO. p.12 rule)
  ctx.save();
  ctx.strokeStyle = 'rgba(230, 57, 70, 0.72)';
  ctx.lineWidth = 3;
  ctx.strokeRect(wx(8), wz(-23.5), sx(53), sz(7.2));
  ctx.beginPath();
  for (let x = 8; x < 61; x += 2.6) {
    ctx.moveTo(wx(x), wz(-16.3));
    ctx.lineTo(wx(x + 2.5), wz(-23.5));
  }
  ctx.stroke();
  ctx.restore();

  // Area of responsibility boundary line (AD Operator vs ATC) across TWY B neck
  ctx.save();
  ctx.strokeStyle = '#EF4444';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(wx(-105), wz(21.5));
  ctx.lineTo(wx(122), wz(21.5));
  ctx.stroke();
  ctx.strokeStyle = '#22C55E';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(wx(-105), wz(20.8));
  ctx.lineTo(wx(122), wz(20.8));
  ctx.stroke();
  ctx.restore();

  // Yellow Apron boundary & ACFT Stand Taxilane centerline
  ctx.strokeStyle = '#F5B400';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(wx(-74), wz(17));
  ctx.lineTo(wx(31), wz(17));
  ctx.moveTo(wx(76), wz(17));
  ctx.lineTo(wx(119), wz(17));
  ctx.stroke();

  ctx.strokeStyle = '#F5C400';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(wx(-76), wz(TAXILANE_Z));
  ctx.lineTo(wx(44), wz(TAXILANE_Z));
  ctx.stroke();

  // TWY A centreline curving off the taxilane west of Stand 7
  ctx.beginPath();
  ctx.moveTo(wx(-76), wz(TAXILANE_Z));
  ctx.quadraticCurveTo(wx(-91), wz(TAXILANE_Z), wx(-92), wz(35));
  ctx.stroke();

  // Curved TWY B centerlines branching symmetrically into Stand 1 & GA Apron (AD 2 LYTV 02.1-1)
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(wx(53), wz(24));
  ctx.lineTo(wx(53), wz(34.5));
  // West branch curving smoothly toward main apron stand taxilane
  ctx.moveTo(wx(53), wz(32));
  ctx.quadraticCurveTo(wx(53), wz(13.5), wx(43), wz(TAXILANE_Z));
  // East branch curving smoothly into GA apron spine
  ctx.moveTo(wx(53), wz(32));
  ctx.quadraticCurveTo(wx(54), wz(15), wx(68), wz(TAXILANE_Z));
  ctx.lineTo(wx(110), wz(TAXILANE_Z));
  ctx.stroke();

  // Runway 14/32 centerline dashes & edge lines
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 6;
  ctx.setLineDash([34, 28]);
  ctx.beginPath();
  ctx.moveTo(wx(-122), wz(47));
  ctx.lineTo(wx(122), wz(47));
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(wx(-128), wz(35.2));
  ctx.lineTo(wx(128), wz(35.2));
  ctx.moveTo(wx(-128), wz(58.8));
  ctx.lineTo(wx(128), wz(58.8));
  ctx.stroke();

  // Runway threshold piano keys & aiming point bars
  ctx.fillStyle = '#F8FAFC';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(wx(-124), wz(37 + i * 3.6), sx(12), sz(1.6));
    ctx.fillRect(wx(112), wz(37 + i * 3.6), sx(12), sz(1.6));
  }
  ctx.fillRect(wx(-82), wz(38.2), sx(16), sz(2.4));
  ctx.fillRect(wx(-82), wz(53.4), sx(16), sz(2.4));
  ctx.fillRect(wx(66), wz(38.2), sx(16), sz(2.4));
  ctx.fillRect(wx(66), wz(53.4), sx(16), sz(2.4));

  // Stand markings traced from the AD 2 LYTV 02.1-1 vector chart
  const polyline = (pts: [number, number][]) => {
    ctx.beginPath();
    pts.forEach(([x, z], i) => (i ? ctx.lineTo(wx(x), wz(z)) : ctx.moveTo(wx(x), wz(z))));
    ctx.stroke();
  };
  // INS checkpoint: circle with four ticks and a dot
  const checkpoint = (x: number, z: number, r: number) => {
    ctx.save();
    ctx.translate(wx(x), wz(z));
    ctx.strokeStyle = '#F8FAFC';
    ctx.fillStyle = '#F8FAFC';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz]) => {
      ctx.moveTo(dx * r, dz * r);
      ctx.lineTo(dx * r * 1.6, dz * r * 1.6);
    });
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(248,250,252,0.7)';
  ctx.lineWidth = 2.4;
  STAND_LIMIT_LINES.forEach((l) => polyline(l.map(([x]) => [chartX(x), -1.6])));

  Object.entries(STAND_CHART).forEach(([id, st]) => {
    const [insX, insZ] = st.ins;
    const laneZ = Math.max(...st.solid.flat().map((p) => p[1]));
    const down = (TAXILANE_Z - STAND_Z) / (laneZ - insZ);
    const map = ([x, z]: [number, number]): [number, number] => [
      chartX(x),
      STAND_Z + (z - insZ) * (z > insZ ? down : 0.25),
    ];
    ctx.strokeStyle = '#F5C400';
    ctx.lineWidth = 4;
    st.solid.forEach((l) => polyline(l.map(map)));
    ctx.setLineDash([9, 7]);
    st.dashed.forEach((l) => polyline(l.map(map)));
    ctx.setLineDash([]);

    checkpoint(chartX(insX), STAND_Z, 8);
    if (id === '5') checkpoint(-22.4, STAND_Z, 8);

    // Painted number inside the lead-in fork
    const forkX = chartX(st.solid.flat().reduce((best, p) => (p[1] < insZ && p[0] < best ? p[0] : best), insX));
    ctx.fillStyle = '#111827';
    ctx.strokeStyle = '#F5C400';
    ctx.lineWidth = 2;
    ctx.fillRect(wx(forkX) - 10, wz(8) - 14, 20, 28);
    ctx.strokeRect(wx(forkX) - 10, wz(8) - 14, 20, 28);
    ctx.fillStyle = '#F5C400';
    ctx.font = 'bold 22px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(id, wx(forkX), wz(8) + 1);

    // Chart-style label beside the checkpoint
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 24px "Barlow Condensed", sans-serif';
    ctx.fillText(id, wx(chartX(insX) + 5.4), wz(3.2));
    if (id === '5') ctx.fillText('5A', wx(-25.4), wz(3.2));
  });

  // Direction arrows between the stands
  ctx.strokeStyle = '#F5C400';
  ctx.lineWidth = 3;
  STAND_ARROWS.forEach(([x]) => {
    const ax = wx(chartX(x));
    const az = wz(-8);
    ctx.beginPath();
    ctx.moveTo(ax - 12, az);
    ctx.lineTo(ax + 12, az);
    ctx.moveTo(ax + 5, az - 5);
    ctx.lineTo(ax + 12, az);
    ctx.lineTo(ax + 5, az + 5);
    ctx.stroke();
  });

  // GA guide lines
  ctx.strokeStyle = '#F5C400';
  ctx.lineWidth = 3;
  GA_LINES.forEach((l) => polyline(l.map(([x, z]) => [gaX(x), gaZ(z)])));

  // GA dashed blue GA1..GA6 (top) and GA12..GA7 (bottom) per PRO. p.14
  ctx.save();
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 6]);
  for (let i = 0; i < 6; i++) {
    const bx = 68 + i * 7.8;
    ctx.strokeRect(wx(bx), wz(-14), sx(7.2), sz(10));
    ctx.fillStyle = '#E0F2FE';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`GA${i + 1}`, wx(bx + 3.6), wz(-12));

    ctx.strokeRect(wx(bx), wz(4), sx(7.2), sz(10));
    ctx.fillText(`GA${12 - i}`, wx(bx + 3.6), wz(12.2));
  }
  ctx.restore();

  // G1–G6: 20 m boxes, checkpoints and numbers
  Object.entries(GA_INS).forEach(([id, [mx, mz]]) => {
    const x = gaX(mx);
    const z = gaZ(mz);
    ctx.strokeStyle = 'rgba(248,250,252,0.75)';
    ctx.lineWidth = 2;
    ctx.strokeRect(wx(x - 0.9), wz(z - 4.4), sx(7), sz(8.8));
    checkpoint(x, z, 7);
    ctx.fillStyle = '#FDE047';
    ctx.font = 'bold 16px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(id, wx(x - 2.7), wz(z - 1.8));
  });

  // Chart painted markings: APN, GA APN ELEV 15, TWY B black circle, and RED Hot Spot HS1 circle!
  ctx.fillStyle = 'rgba(248,250,252,0.72)';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('APN · ELEV 11 FT', wx(-75), wz(-13.5));
  ctx.fillText('GA APN · ELEV 15 FT', wx(78), wz(15.5));

  // Painted black/white TWY B circle + TWY A label
  ctx.fillStyle = '#F5C400';
  ctx.font = 'bold 26px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('A', wx(-87), wz(27));

  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(wx(53), wz(26.5), 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F5C400';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('B', wx(53), wz(27.2));

  // Iconic RED Hot Spot HS1 circle around TWY B / RWY 14/32 intersection (AD 2 LYTV 02.1-1)
  ctx.save();
  ctx.strokeStyle = 'rgba(220, 38, 38, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(wx(53), wz(26.5), sx(17.5), 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(wx(61), wz(25.2), sx(10.5), sz(3.4));
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('HS1', wx(66.2), wz(27.1));
  ctx.restore();

  // Painted RWY 14 / 32 markings
  ctx.fillStyle = 'rgba(248,250,252,0.88)';
  ctx.font = 'bold 34px "Barlow Condensed", sans-serif';
  ctx.fillText('14', wx(-102), wz(47));
  ctx.fillText('32', wx(102), wz(47));

  // PAPI 3° MEHT 61 painted marker labels on north & south of RWY 14/32
  ctx.fillStyle = 'rgba(254,240,138,0.88)';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('PAPI 3° · MEHT 61', wx(-17), wz(28.5));
  ctx.fillText('PAPI 3°', wx(-9), wz(65));

  // True north arrow, as on the chart
  ctx.save();
  ctx.translate(wx(-46), wz(26.5));
  const north = (NORTH_FROM_ROW_DEG * Math.PI) / 180;
  const tip: [number, number] = [-Math.cos(north) * sx(7), -Math.sin(north) * sz(7)];
  ctx.strokeStyle = '#F8FAFC';
  ctx.fillStyle = '#F8FAFC';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-tip[0], -tip[1]);
  ctx.lineTo(tip[0], tip[1]);
  const a = Math.atan2(tip[1], tip[0]);
  [2.6, -2.6].forEach((d) => {
    ctx.moveTo(tip[0], tip[1]);
    ctx.lineTo(tip[0] + Math.cos(a + d) * 20, tip[1] + Math.sin(a + d) * 20);
  });
  ctx.stroke();
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', tip[0] - 20, tip[1] - 6);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  return applyAnisotropy(tex, maxAniso);
}

/**
 * Checkered yellow/black livery texture for the FOLLOW ME vehicle.
 */
export function createCheckeredTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cells = 8;
  const cell = size / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#F5C400' : '#18181B';
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return applyAnisotropy(tex, maxAniso);
}

/**
 * Hatched orange zone overlay texture matching Page 7 AKL Tivat legend.
 */
export function createHazardHatchTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(234, 88, 12, 0.85)';
  ctx.lineWidth = 14;
  for (let i = -size; i < size * 2; i += 36) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  return applyAnisotropy(tex, maxAniso);
}

/**
 * Generates a crisp floating canvas sprite label for stands/buildings.
 */
export function createLabelSprite(text: string, bg = '#0B3B60', fg = '#FFFFFF', scale = 1): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 80;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.beginPath();
  const r = 18;
  ctx.roundRect(12, 10, 232, 60, r);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.font = 'bold 34px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 41);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(6.2 * scale, 1.95 * scale, 1);
  sprite.renderOrder = 20;
  return sprite;
}
