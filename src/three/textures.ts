import * as THREE from 'three';

function applyAnisotropy(tex: THREE.CanvasTexture, maxAniso: number) {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAniso));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a high-resolution procedural asphalt ground map mirroring
 * the Tivat Airport ICAO Parking/Docking Chart (Page 12) and GA Apron (Page 14).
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

  // Main paved airport apron (APN + GA APN)
  ctx.fillStyle = '#4B525A';
  ctx.fillRect(wx(-95), wz(-26), sx(212), sz(48));

  // Asphalt micro-noise
  for (let i = 0; i < 6000; i++) {
    const rx = wx(-95) + Math.random() * sx(212);
    const ry = wz(-26) + Math.random() * sz(48);
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(rx, ry, 2.5, 2.5);
  }

  // Service Road strip (north edge of stands)
  ctx.fillStyle = '#3C434B';
  ctx.fillRect(wx(-92), wz(-24), sx(206), sz(8.5));

  // Runway 14/32 (south side)
  ctx.fillStyle = '#383E46';
  ctx.fillRect(wx(-130), wz(34), sx(260), sz(26));

  // Taxiway A (west curved/straight connector)
  ctx.fillStyle = '#434A52';
  ctx.beginPath();
  ctx.moveTo(wx(-84), wz(18));
  ctx.lineTo(wx(-64), wz(18));
  ctx.lineTo(wx(-70), wz(36));
  ctx.lineTo(wx(-92), wz(36));
  ctx.closePath();
  ctx.fill();

  // Taxiway B (east connector matching Page 12 chart)
  ctx.beginPath();
  ctx.moveTo(wx(44), wz(18));
  ctx.lineTo(wx(64), wz(18));
  ctx.lineTo(wx(58), wz(36));
  ctx.lineTo(wx(38), wz(36));
  ctx.closePath();
  ctx.fill();

  // Service road white edge lines & dashed center
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(wx(-90), wz(-23.2));
  ctx.lineTo(wx(112), wz(-23.2));
  ctx.moveTo(wx(-90), wz(-15.8));
  ctx.lineTo(wx(112), wz(-15.8));
  ctx.stroke();

  ctx.setLineDash([14, 14]);
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(wx(-90), wz(-19.5));
  ctx.lineTo(wx(112), wz(-19.5));
  ctx.stroke();
  ctx.setLineDash([]);

  // Restricted Service Road hatched zone in front of Stands 1, 2, 3 (Page 12 rule!)
  ctx.save();
  ctx.strokeStyle = 'rgba(230, 57, 70, 0.65)';
  ctx.lineWidth = 3;
  ctx.strokeRect(wx(8), wz(-23), sx(53), sz(7));
  ctx.beginPath();
  for (let x = 8; x < 61; x += 2.6) {
    ctx.moveTo(wx(x), wz(-16));
    ctx.lineTo(wx(x + 2.5), wz(-23));
  }
  ctx.stroke();
  ctx.restore();

  // Apron boundary yellow line
  ctx.strokeStyle = '#F5B400';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(wx(-92), wz(17));
  ctx.lineTo(wx(114), wz(17));
  ctx.stroke();

  // Stand taxilane centerline (yellow)
  ctx.strokeStyle = '#F5C400';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(wx(-74), wz(13));
  ctx.lineTo(wx(54), wz(13));
  ctx.stroke();

  // Connectors A & B yellow centerlines
  ctx.beginPath();
  ctx.moveTo(wx(-74), wz(13));
  ctx.lineTo(wx(-78), wz(36));
  ctx.moveTo(wx(54), wz(13));
  ctx.lineTo(wx(48), wz(36));
  ctx.stroke();

  // Runway centerline dashes & threshold stripes
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 6;
  ctx.setLineDash([34, 28]);
  ctx.beginPath();
  ctx.moveTo(wx(-122), wz(47));
  ctx.lineTo(wx(122), wz(47));
  ctx.stroke();
  ctx.setLineDash([]);

  // Runway edge lines
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(wx(-128), wz(35.2));
  ctx.lineTo(wx(128), wz(35.2));
  ctx.moveTo(wx(-128), wz(58.8));
  ctx.lineTo(wx(128), wz(58.8));
  ctx.stroke();

  // Runway aiming bars & piano keys
  ctx.fillStyle = '#F8FAFC';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(wx(-124), wz(37 + i * 3.6), sx(12), sz(1.6));
    ctx.fillRect(wx(112), wz(37 + i * 3.6), sx(12), sz(1.6));
  }

  // Stand holding/stop markings and labels for Main Apron (7..1)
  const stands = [
    { id: '7', x: -72, r: 9.5 },
    { id: '6', x: -53, r: 8 },
    { id: '5A', x: -35, r: 7.5 },
    { id: '5', x: -20, r: 7.5 },
    { id: '4', x: -2, r: 8 },
    { id: '3', x: 16, r: 7.6 },
    { id: '2', x: 34, r: 7.6 },
    { id: '1', x: 52, r: 7.6 },
  ];

  stands.forEach((s) => {
    // Safety envelope dashed white/red circle
    ctx.save();
    ctx.strokeStyle = s.id === '1' || s.id === '2' || s.id === '3' ? 'rgba(239, 68, 68, 0.7)' : 'rgba(241, 245, 249, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 8]);
    ctx.strokeRect(wx(s.x - s.r), wz(-13.5), sx(s.r * 2), sz(21));
    ctx.restore();

    // Yellow lead-in line
    ctx.strokeStyle = '#F5C400';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(wx(s.x), wz(13));
    ctx.lineTo(wx(s.x), wz(-10));
    ctx.stroke();

    // Stop bar
    ctx.beginPath();
    ctx.moveTo(wx(s.x - 2.6), wz(-9.5));
    ctx.lineTo(wx(s.x + 2.6), wz(-9.5));
    ctx.stroke();

    // Stand number circle
    ctx.fillStyle = '#F5C400';
    ctx.beginPath();
    ctx.arc(wx(s.x), wz(9), 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0E2439';
    ctx.font = 'bold 18px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.id, wx(s.x), wz(9) + 1);
  });

  // GA Apron (East side, matching Page 14 diagram)
  const gaX0 = 67;
  ctx.fillStyle = '#535A63';
  ctx.fillRect(wx(gaX0), wz(-15), sx(48), sz(31));

  // GA yellow frame markings for G2/G4/G6 (top row) and G1/G3/G5 (bottom row)
  const gTop = [
    { id: 'G2', x: 75 },
    { id: 'G4', x: 91 },
    { id: 'G6', x: 107 },
  ];
  const gBot = [
    { id: 'G1', x: 75 },
    { id: 'G3', x: 91 },
    { id: 'G5', x: 107 },
  ];

  // GA dashed blue GA1..GA6 (top) and GA12..GA7 (bottom)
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

  // G1-G6 stand circles
  [...gTop.map((g) => ({ ...g, z: -6.5 })), ...gBot.map((g) => ({ ...g, z: 3.5 }))].forEach((g) => {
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

  // Painted TWY A & TWY B labels
  ctx.fillStyle = '#F5C400';
  ctx.font = 'bold 28px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('A', wx(-75), wz(26));
  ctx.fillText('B', wx(52), wz(26));

  // Painted HS1 marking
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(wx(46), wz(32), sx(12), sz(2.2));
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('HS1', wx(52), wz(33.2));

  // Painted RWY 14 / 32 markings
  ctx.fillStyle = 'rgba(248,250,252,0.88)';
  ctx.font = 'bold 34px "Barlow Condensed", sans-serif';
  ctx.fillText('14', wx(-102), wz(47));
  ctx.fillText('32', wx(102), wz(47));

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
