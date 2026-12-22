import * as THREE from 'three';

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
  ctx.fillRect(wx(-62), wz(-54), sx(28), sz(12));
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
  ctx.fillStyle = '#4B525A';
  ctx.beginPath();
  ctx.moveTo(wx(-96), wz(-22));
  ctx.lineTo(wx(64), wz(-22));
  ctx.lineTo(wx(64), wz(17));
  ctx.lineTo(wx(-86), wz(17));
  ctx.quadraticCurveTo(wx(-98), wz(15), wx(-96), wz(-22));
  ctx.closePath();
  ctx.fill();

  // GA Apron (ELEV 15, PCN 69 — slightly brighter concrete asphalt)
  ctx.fillStyle = '#565F68';
  ctx.beginPath();
  ctx.moveTo(wx(66), wz(-20));
  ctx.lineTo(wx(117), wz(-20));
  ctx.lineTo(wx(117), wz(17));
  ctx.lineTo(wx(66), wz(17));
  ctx.closePath();
  ctx.fill();

  // Asphalt micro-noise across apron
  for (let i = 0; i < 6500; i++) {
    const rx = wx(-96) + Math.random() * sx(213);
    const ry = wz(-22) + Math.random() * sz(39);
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(rx, ry, 2.5, 2.5);
  }

  // Service Road strip (immediately north of all stands & terminals gap)
  ctx.fillStyle = '#3C434B';
  ctx.fillRect(wx(-96), wz(-24.5), sx(213), sz(8.8));

  // Runway 14/32 (south side)
  ctx.fillStyle = '#383E46';
  ctx.fillRect(wx(-130), wz(34), sx(260), sz(26));

  // West Stand 7 / TWY A curved loop connector (matches AD 2 LYTV 02.1-1)
  ctx.fillStyle = '#434A52';
  ctx.beginPath();
  ctx.moveTo(wx(-94), wz(14));
  ctx.quadraticCurveTo(wx(-102), wz(26), wx(-94), wz(35));
  ctx.lineTo(wx(-68), wz(35));
  ctx.quadraticCurveTo(wx(-68), wz(23), wx(-74), wz(14));
  ctx.closePath();
  ctx.fill();

  // Iconic curved Taxiway B flare junction connecting Main Apron, GA Apron & RWY 14/32
  ctx.fillStyle = '#454C55';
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
  ctx.moveTo(wx(-90), wz(17));
  ctx.lineTo(wx(116), wz(17));
  ctx.stroke();

  ctx.strokeStyle = '#F5C400';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(wx(-86), wz(13));
  ctx.lineTo(wx(53), wz(13));
  ctx.stroke();

  // Curved TWY A & West Stand 7 loop yellow centerline
  ctx.beginPath();
  ctx.moveTo(wx(-86), wz(13));
  ctx.quadraticCurveTo(wx(-96), wz(12), wx(-96), wz(2));
  ctx.moveTo(wx(-74), wz(13));
  ctx.quadraticCurveTo(wx(-78), wz(26), wx(-80), wz(35));
  ctx.stroke();

  // Curved TWY B centerlines branching symmetrically into Stand 1 & GA Apron (AD 2 LYTV 02.1-1)
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(wx(53), wz(13));
  ctx.quadraticCurveTo(wx(53), wz(25), wx(53), wz(34.5));
  // West branch curving smoothly toward main apron stand taxilane
  ctx.moveTo(wx(53), wz(32));
  ctx.quadraticCurveTo(wx(52), wz(15), wx(38), wz(13));
  // East branch curving smoothly into GA apron spine
  ctx.moveTo(wx(53), wz(32));
  ctx.quadraticCurveTo(wx(54), wz(15), wx(68), wz(13));
  ctx.lineTo(wx(110), wz(13));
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

  // Stand markings matching AD 2 LYTV 02.1-1:
  // Curved lead-in arcs, square stand number badges (7..1), INS diamonds
  const stands = [
    { id: '7', x: -72, r: 9.8, maxW: '52 M' },
    { id: '6', x: -53, r: 8.1, maxW: '36 M' },
    { id: '5A', x: -35, r: 7.5, maxW: '36 M' },
    { id: '5', x: -20, r: 7.5, maxW: '36 M' },
    { id: '4', x: -2, r: 7.8, maxW: '33 M' },
    { id: '3', x: 16, r: 7.6, maxW: '33 M' },
    { id: '2', x: 34, r: 7.6, maxW: '33 M' },
    { id: '1', x: 52, r: 7.6, maxW: '33 M' },
  ];

  stands.forEach((s) => {
    // Curved nose-in/nose-out parking bay outline
    ctx.save();
    ctx.strokeStyle =
      s.id === '1' || s.id === '2' || s.id === '3'
        ? 'rgba(239, 68, 68, 0.72)'
        : s.id === '5A'
        ? 'rgba(248, 250, 252, 0.5)'
        : 'rgba(241, 245, 249, 0.45)';
    ctx.lineWidth = 2.4;
    if (s.id === '5A') ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(wx(s.x - s.r * 0.85), wz(7.5));
    ctx.lineTo(wx(s.x - s.r * 0.85), wz(-7.5));
    ctx.quadraticCurveTo(wx(s.x), wz(-14.5), wx(s.x + s.r * 0.85), wz(-7.5));
    ctx.lineTo(wx(s.x + s.r * 0.85), wz(7.5));
    ctx.stroke();
    ctx.restore();

    // Yellow lead-in curve + straight bar
    ctx.strokeStyle = '#F5C400';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(wx(s.x - 5), wz(13));
    ctx.quadraticCurveTo(wx(s.x), wz(11.5), wx(s.x), wz(6));
    ctx.lineTo(wx(s.x), wz(-10));
    ctx.stroke();

    // Stop bar
    ctx.beginPath();
    ctx.moveTo(wx(s.x - 2.6), wz(-9.5));
    ctx.lineTo(wx(s.x + 2.6), wz(-9.5));
    ctx.stroke();

    // Authentic INS checkpoint diamond (center of stand)
    ctx.save();
    ctx.translate(wx(s.x), wz(-1.2));
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = '#FFFFFF';
    ctx.fillStyle = '#0B3B60';
    ctx.lineWidth = 2.2;
    ctx.fillRect(-7, -7, 14, 14);
    ctx.strokeRect(-7, -7, 14, 14);
    ctx.restore();

    // Authentic square stand badge (matches chart bottom squares 7..1)
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#0E2439';
    ctx.lineWidth = 2;
    ctx.fillRect(wx(s.x) - 13, wz(9) - 12, 26, 24);
    ctx.strokeRect(wx(s.x) - 13, wz(9) - 12, 26, 24);
    ctx.fillStyle = '#0E2439';
    ctx.font = 'bold 16px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.id, wx(s.x), wz(9) + 1);
  });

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

  // G1-G6 stand circles + INS diamonds + subtle GA APN label
  [
    { id: 'G2', x: 75, z: -6.5 },
    { id: 'G4', x: 91, z: -6.5 },
    { id: 'G6', x: 107, z: -6.5 },
    { id: 'G1', x: 75, z: 3.5 },
    { id: 'G3', x: 91, z: 3.5 },
    { id: 'G5', x: 107, z: 3.5 },
  ].forEach((g) => {
    ctx.strokeStyle = '#F5C400';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(wx(g.x), wz(g.z), 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.font = 'bold 14px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(g.id, wx(g.x), wz(g.z));
  });

  // Chart painted markings: APN, GA APN ELEV 15, TWY B black circle, and RED Hot Spot HS1 circle!
  ctx.fillStyle = 'rgba(248,250,252,0.72)';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('APN · ELEV 11 FT', wx(-93), wz(-13));
  ctx.fillText('GA APN · ELEV 15 FT', wx(78), wz(15.5));

  // Painted black/white TWY B circle + TWY A label
  ctx.fillStyle = '#F5C400';
  ctx.font = 'bold 26px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('A', wx(-78), wz(26));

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
  ctx.fillText('PAPI 3° · MEHT 61', wx(-14), wz(32.5));
  ctx.fillText('PAPI 3°', wx(-14), wz(61.5));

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
