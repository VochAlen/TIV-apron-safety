import * as THREE from 'three';

/** Swept wing/stabiliser half (+X side). z values are measured along the fuselage, nose = +Z. */
function sweptHalf(half: number, rootLE: number, rootTE: number, tipLE: number, tipTE: number, thick: number) {
  const shape = new THREE.Shape();
  shape.moveTo(0, rootLE);
  shape.lineTo(half, tipLE);
  shape.lineTo(half, tipTE);
  shape.lineTo(0, rootTE);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2 });
  geo.rotateX(Math.PI / 2); // shape Y -> +Z (forward), thickness -> -Y
  return geo;
}

function addSweptPair(
  group: THREE.Group,
  mat: THREE.Material,
  y: number,
  rootX: number,
  dims: [number, number, number, number, number, number]
) {
  const geo = sweptHalf(...dims);
  const right = new THREE.Mesh(geo, mat);
  right.position.set(rootX, y, 0);
  right.castShadow = true;
  group.add(right);
  const left = right.clone();
  left.scale.x = -1;
  left.position.x = -rootX;
  group.add(left);
}

/** Swept vertical fin: the top edge sits further AFT (-Z) than the base. */
function sweptFin(height: number, baseLE: number, baseTE: number, topLE: number, topTE: number, thick: number) {
  const shape = new THREE.Shape();
  shape.moveTo(baseLE, 0);
  shape.lineTo(topLE, height);
  shape.lineTo(topTE, height);
  shape.lineTo(baseTE, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06 });
  geo.rotateY(-Math.PI / 2); // shape X -> +Z (forward)
  geo.translate(thick / 2, 0, 0);
  return geo;
}

export interface AirlinerHandle {
  group: THREE.Group;
  beacon: THREE.Mesh;
  fans: THREE.Mesh[];
}

/**
 * Composite multi-part narrowbody airliner (A320 / B738 / A321 class, 33–36m wingspan).
 * Scaled at ~0.35 for clean readability on the Tivat apron stands.
 * Forward nose points along +Z by default (toward the taxilane when parked).
 */
export function createAirliner(liveryHex = 0x0b3b60, accentHex = 0x2aa9e0, scale = 0.36): AirlinerHandle {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.32, metalness: 0.15 });
  const accentMat = new THREE.MeshStandardMaterial({ color: liveryHex, roughness: 0.36, metalness: 0.25 });
  const tailMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.38, metalness: 0.18 });
  const wingMat = new THREE.MeshStandardMaterial({ color: 0xd9e1e8, roughness: 0.42, metalness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f2940, roughness: 0.08, metalness: 0.85 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.9, metalness: 0.05 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x9aa4b2, roughness: 0.28, metalness: 0.85 });

  // Fuselage main cylinder (oriented along Z)
  const fuseGeo = new THREE.CylinderGeometry(1.9, 1.9, 25, 20);
  fuseGeo.rotateX(Math.PI / 2);
  const fuse = new THREE.Mesh(fuseGeo, bodyMat);
  fuse.position.set(0, 4.1, 0);
  fuse.castShadow = true;
  fuse.receiveShadow = true;
  group.add(fuse);

  // Belly livery stripe
  const bellyGeo = new THREE.BoxGeometry(3.5, 0.7, 22);
  const belly = new THREE.Mesh(bellyGeo, accentMat);
  belly.position.set(0, 2.85, 0);
  group.add(belly);

  // Nose cone (front = +Z)
  const noseGeo = new THREE.ConeGeometry(1.9, 5.2, 20);
  noseGeo.rotateX(Math.PI / 2);
  const nose = new THREE.Mesh(noseGeo, bodyMat);
  nose.position.set(0, 4.1, 15.1);
  nose.castShadow = true;
  group.add(nose);

  // Tail cone (back = -Z)
  const tailConeGeo = new THREE.ConeGeometry(1.9, 7.2, 20);
  tailConeGeo.rotateX(-Math.PI / 2);
  const tailCone = new THREE.Mesh(tailConeGeo, bodyMat);
  tailCone.position.set(0, 4.35, -16.1);
  tailCone.castShadow = true;
  group.add(tailCone);

  // Cockpit windshield band
  const cockpitGeo = new THREE.CylinderGeometry(1.65, 1.88, 1.6, 16, 1, false, Math.PI * 0.58, Math.PI * 0.84);
  cockpitGeo.rotateX(Math.PI / 2);
  const cockpit = new THREE.Mesh(cockpitGeo, glassMat);
  cockpit.position.set(0, 4.45, 12.9);
  group.add(cockpit);

  // Main wings, swept back toward the tail
  addSweptPair(group, wingMat, 3.6, 0.8, [17.0, 5.6, -1.2, -2.2, -4.2, 0.42]);

  // Winglets
  [-17.8, 17.8].forEach((wx) => {
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.2, 1.5), accentMat);
    wl.position.set(wx, 4.4, -3.2);
    wl.rotation.z = wx > 0 ? -0.18 : 0.18;
    group.add(wl);
  });

  // Wingtip navigation lights (red port/-X, green starboard/+X)
  const portLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  portLight.position.set(17.8, 3.6, -2.6);
  group.add(portLight);

  const stbdLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  stbdLight.position.set(-17.8, 3.6, -2.6);
  group.add(stbdLight);

  // Horizontal stabilizer, swept back
  addSweptPair(group, wingMat, 4.9, 0.3, [6.0, -14.6, -18.0, -17.4, -19.2, 0.28]);

  // Vertical tail fin, swept back
  const fin = new THREE.Mesh(sweptFin(6.8, -12.4, -18.4, -17.2, -19.8, 0.45), tailMat);
  fin.position.set(0, 4.9, 0);
  fin.castShadow = true;
  group.add(fin);

  // Two underwing turbofan engines
  const fans: THREE.Mesh[] = [];
  [-5.8, 5.8].forEach((ex) => {
    const eng = new THREE.Group();
    const nacelleGeo = new THREE.CylinderGeometry(1.18, 1.05, 4.2, 16);
    nacelleGeo.rotateX(Math.PI / 2);
    const nacelle = new THREE.Mesh(nacelleGeo, accentMat);
    nacelle.castShadow = true;
    eng.add(nacelle);

    const inlet = new THREE.Mesh(
      new THREE.TorusGeometry(1.08, 0.14, 10, 18),
      metalMat
    );
    inlet.position.z = 2.08;
    eng.add(inlet);

    const fan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4, metalness: 0.8 })
    );
    fan.rotation.x = Math.PI / 2;
    fan.position.z = 1.85;
    eng.add(fan);
    fans.push(fan);

    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.2, 2.2), wingMat);
    pylon.position.set(0, 1.2, 0.1);
    eng.add(pylon);

    eng.position.set(ex, 2.0, 2.2);
    group.add(eng);
  });

  // Landing gear (grounded flush at y = 0)
  const gearCoords: [number, number][] = [
    [0, 11.4],
    [-3.8, -0.5],
    [3.8, -0.5],
  ];
  gearCoords.forEach(([gx, gz]) => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.5, 8), metalMat);
    strut.position.set(gx, 1.35, gz);
    group.add(strut);
    [-0.36, 0.36].forEach((tx) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.35, 14), rubberMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(gx + tx, 0.58, gz);
      group.add(wheel);
    });
  });

  // Anti-collision top beacon (red pulsing via emissiveIntensity)
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff2222,
    emissive: 0xff2222,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), beaconMat);
  beacon.position.set(0, 6.2, 2.5);
  group.add(beacon);

  group.scale.setScalar(scale);
  return { group, beacon, fans };
}

/**
 * General Aviation aircraft (<20m light jet/turboprop or >20m heavy bizjet).
 */
export function createBizJet(heavy = false, colorHex = 0x1e3a5f): THREE.Group {
  const group = new THREE.Group();
  const scale = heavy ? 0.34 : 0.24;
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.2 });
  const accentMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.8 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.9 });

  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.85, 11.5, 14), bodyMat);
  fuse.rotation.x = Math.PI / 2;
  fuse.position.y = 2.0;
  fuse.castShadow = true;
  group.add(fuse);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.8, 14), bodyMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 2.0, 7.15);
  group.add(nose);

  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.55, 1.4), glassMat);
  cockpit.position.set(0, 2.45, 5.4);
  group.add(cockpit);

  const wingSpan = heavy ? 17.5 : 13.5;
  addSweptPair(group, accentMat, 1.75, 0.4, [wingSpan / 2 - 0.4, 1.9, -1.1, -1.0, -2.1, 0.2]);

  // T-tail: swept fin with the stabilizer on top
  const fin = new THREE.Mesh(sweptFin(2.9, -3.4, -6.0, -5.2, -6.7, 0.24), accentMat);
  fin.position.set(0, 2.5, 0);
  fin.castShadow = true;
  group.add(fin);
  addSweptPair(group, bodyMat, 5.45, 0, [2.7, -5.0, -6.6, -6.1, -7.0, 0.16]);

  // Rear-mounted twin engines
  [-1.35, 1.35].forEach((ex) => {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.4, 2.3, 12), bodyMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(ex, 2.4, -3.5);
    group.add(pod);
  });

  // Landing gear grounded at y = 0
  [
    [0, 4.6],
    [-2.0, -0.4],
    [2.0, -0.4],
  ].forEach(([gx, gz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.4, 6), wheelMat);
    leg.position.set(gx, 0.7, gz);
    group.add(leg);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 10), wheelMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(gx, 0.36, gz);
    group.add(tire);
  });

  group.scale.setScalar(scale);
  return group;
}

export interface FollowMeHandle {
  group: THREE.Group;
  lightbar: THREE.Mesh;
}

/**
 * Yellow/black checkered FOLLOW ME airport vehicle with roof amber lightbar.
 */
export function createFollowMeCar(checkeredTex: THREE.CanvasTexture): FollowMeHandle {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ map: checkeredTex, roughness: 0.42, metalness: 0.25 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf5c400, roughness: 0.4, metalness: 0.2 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0e2439, roughness: 0.12, metalness: 0.85 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });

  // Lower chassis
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 4.6), bodyMat);
  base.position.set(0, 0.9, 0);
  base.castShadow = true;
  group.add(base);

  // Cabin upper
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.9, 2.7), yellowMat);
  cab.position.set(0, 1.75, -0.2);
  cab.castShadow = true;
  group.add(cab);

  // Windshield & rear glass
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.56, 2.3), glassMat);
  win.position.set(0, 1.78, -0.2);
  group.add(win);

  // Roof sign bar ("FOLLOW ME" glowing board)
  const barMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });
  const lightbar = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.28, 0.45), barMat);
  lightbar.position.set(0, 2.35, -0.15);
  group.add(lightbar);

  // Headlights
  [-0.72, 0.72].forEach((hx) => {
    const hl = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.22, 0.1),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    hl.position.set(hx, 0.95, 2.32);
    group.add(hl);
  });

  // Wheels flush at y = 0
  [
    [-1.1, 1.45],
    [1.1, 1.45],
    [-1.1, -1.45],
    [1.1, -1.45],
  ].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.34, 14), wheelMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.45, wz);
    group.add(tire);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, 0.45, wz);
    group.add(rim);
  });

  return { group, lightbar };
}

/**
 * Jugopetrol Fuel Tanker Truck (for Mission 2 & 4).
 */
export function createFuelTanker(): THREE.Group {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.15 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.38, metalness: 0.2 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.92 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f2940, roughness: 0.1, metalness: 0.85 });

  // Chassis
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.55, 7.8), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 }));
  frame.position.set(0, 0.78, 0);
  frame.castShadow = true;
  group.add(frame);

  // Cab front (+Z)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.95, 2.1), whiteMat);
  cab.position.set(0, 1.85, 2.75);
  cab.castShadow = true;
  group.add(cab);

  const wind = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.72, 1.6), glassMat);
  wind.position.set(0, 2.18, 2.95);
  group.add(wind);

  // Cylindrical fuel tank
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 5.2, 18), whiteMat);
  tank.rotation.x = Math.PI / 2;
  tank.scale.set(1.05, 1, 0.88);
  tank.position.set(0, 2.05, -1.1);
  tank.castShadow = true;
  group.add(tank);

  // Jugopetrol blue & red bands
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.21, 1.21, 1.8, 18), blueMat);
  band.rotation.x = Math.PI / 2;
  band.scale.set(1.05, 1, 0.88);
  band.position.set(0, 2.05, -1.1);
  group.add(band);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.25, 4.8), redMat);
  stripe.position.set(0, 1.2, -1.1);
  group.add(stripe);

  // Amber beacon
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.2, 0.28, 10),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  beacon.position.set(0, 2.96, 2.75);
  group.add(beacon);

  // Wheels
  [-2.6, -1.1, 2.6].forEach((wz) => {
    [-1.25, 1.25].forEach((wx) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.4, 12), wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.52, wz);
      group.add(wheel);
    });
  });

  return group;
}

/**
 * Catering Hi-Lift Truck (for Mission 2 major blockage & Mission 4).
 */
export function createCateringTruck(): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.1 });
  const cabMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.4, metalness: 0.2 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0e2439, roughness: 0.1, metalness: 0.8 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.9 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.55, 7.6), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 }));
  chassis.position.set(0, 0.78, 0);
  group.add(chassis);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.85, 2.0), cabMat);
  cab.position.set(0, 1.75, 2.7);
  cab.castShadow = true;
  group.add(cab);

  const wind = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.65, 1.5), glassMat);
  wind.position.set(0, 2.1, 2.9);
  group.add(wind);

  const box = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.45, 5.4), bodyMat);
  box.position.set(0, 2.45, -1.05);
  box.castShadow = true;
  group.add(box);

  // Orange hazard stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.26, 5.42), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 }));
  stripe.position.set(0, 1.45, -1.05);
  group.add(stripe);

  [-2.4, 2.4].forEach((wz) => {
    [-1.25, 1.25].forEach((wx) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.38, 12), wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.5, wz);
      group.add(wheel);
    });
  });

  return group;
}

/**
 * Compact yellow airport baggage/tow tractor.
 */
export function createBaggageTug(): THREE.Group {
  const group = new THREE.Group();
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45, metalness: 0.2 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.9, 3.3), yellowMat);
  body.position.set(0, 0.72, 0);
  body.castShadow = true;
  group.add(body);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 1.8), darkMat);
  roof.position.set(0, 2.1, -0.3);
  group.add(roof);

  [-0.75, 0.75].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 6), darkMat);
    post.position.set(px, 1.6, 0.45);
    group.add(post);
    const post2 = post.clone();
    post2.position.z = -1.05;
    group.add(post2);
  });

  [
    [-0.95, 1.05],
    [0.95, 1.05],
    [-0.95, -1.05],
    [0.95, -1.05],
  ].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 10), darkMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.38, wz);
    group.add(wheel);
  });

  return group;
}

export type MarshallerPose = 'idle' | 'right_turn' | 'left_turn' | 'all_clear' | 'stop' | 'back';

export interface MarshallerHandle {
  group: THREE.Group;
  /** Arm on the -X side: the marshaller's own RIGHT arm (he faces +Z). */
  leftShoulder: THREE.Group;
  /** Arm on the +X side: the marshaller's own LEFT arm. */
  rightShoulder: THREE.Group;
}

/**
 * Articulated Parker-signalista (Marshaller) holding illuminated orange/red wands.
 * Grounded at y = 0, scaled slightly larger (1.65×) so signals read cleanly on mobile.
 */
export function createMarshaller(): MarshallerHandle {
  const group = new THREE.Group();
  const vestMat = new THREE.MeshStandardMaterial({ color: 0xc2ef00, emissive: 0x3b4d00, emissiveIntensity: 0.2, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.7 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const wandMat = new THREE.MeshStandardMaterial({
    color: 0xff5a1f,
    emissive: 0xff4500,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  // Legs
  [-0.22, 0.22].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.0, 0.28), pantsMat);
    leg.position.set(lx, 0.5, 0);
    leg.castShadow = true;
    group.add(leg);
  });

  // Torso (high-vis vest)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, 0.44), vestMat);
  torso.position.set(0, 1.48, 0);
  torso.castShadow = true;
  group.add(torso);

  // Reflective chest strips
  const stripMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.25 });
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.46), stripMat);
  s1.position.set(0, 1.35, 0);
  group.add(s1);
  const s2 = s1.clone();
  s2.position.y = 1.65;
  group.add(s2);

  // Head & hearing protection headset
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), skinMat);
  head.position.set(0, 2.26, 0);
  group.add(head);

  // Face, glasses and front zip so it is obvious which way he is looking (+Z)
  const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.11, 0.08), darkMat);
  glasses.position.set(0, 2.3, 0.25);
  group.add(glasses);
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
  noseTip.position.set(0, 2.2, 0.3);
  group.add(noseTip);
  const peak = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.24), darkMat);
  peak.position.set(0, 2.42, 0.36);
  group.add(peak);
  const zip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.94, 0.02), darkMat);
  zip.position.set(0, 1.48, 0.235);
  group.add(zip);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.31, 0.16, 12), darkMat);
  cap.position.set(0, 2.48, 0);
  group.add(cap);

  [-0.31, 0.31].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 }));
    ear.rotation.z = Math.PI / 2;
    ear.position.set(ex, 2.26, 0);
    group.add(ear);
  });

  // Pivoted arms with orange marshalling wands
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.5, 1.88, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.85, 0.2), darkMat);
    arm.position.set(0, -0.35, 0);
    shoulder.add(arm);

    const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.72, 10), wandMat);
    wand.position.set(0, -1.02, 0.05);
    shoulder.add(wand);
    group.add(shoulder);
    return shoulder;
  };

  const leftShoulder = makeArm(-1);
  const rightShoulder = makeArm(1);

  group.scale.setScalar(1.9);
  return { group, leftShoulder, rightShoulder };
}

/**
 * Smoothly animates marshaller arm poses matching Page 11 diagrams:
 * - right_turn: his LEFT arm (+X) straight out, his RIGHT arm (-X) beckoning — pilot turns right
 * - left_turn: mirror image, used as a wrong answer
 * - all_clear: right arm raised salute/clear (forbidden before right turn!)
 * - stop: both arms crossed overhead in an X (HITNO ZAUSTAVLJANJE)
 */
export function updateMarshallerPose(m: MarshallerHandle, pose: MarshallerPose, t: number) {
  let lTargetZ = 0.2;
  let rTargetZ = -0.2;
  let lTargetX = 0;
  let rTargetX = 0;

  const wave = Math.PI * 0.86 + Math.sin(t * 7.5) * 0.24;
  if (pose === 'right_turn') {
    lTargetZ = -wave;
    rTargetZ = 1.55;
  } else if (pose === 'left_turn') {
    lTargetZ = -1.55;
    rTargetZ = wave;
  } else if (pose === 'stop') {
    // Crossed overhead wands (emergency stop)
    lTargetZ = -Math.PI * 1.14;
    rTargetZ = Math.PI * 1.14;
    lTargetX = 0.25 + Math.sin(t * 11) * 0.08;
    rTargetX = 0.25 - Math.sin(t * 11) * 0.08;
  } else if (pose === 'back') {
    // Both wands beckon: keep coming
    const w = Math.PI * 0.72 + Math.sin(t * 5) * 0.32;
    lTargetZ = -w;
    rTargetZ = w;
  } else if (pose === 'all_clear') {
    lTargetZ = -Math.PI * 0.78;
    lTargetX = 0.35;
    rTargetZ = 0.1;
  } else {
    lTargetZ = 0.2 + Math.sin(t * 2) * 0.04;
    rTargetZ = -0.2 - Math.sin(t * 2) * 0.04;
  }

  m.leftShoulder.rotation.z += (lTargetZ - m.leftShoulder.rotation.z) * 0.16;
  m.rightShoulder.rotation.z += (rTargetZ - m.rightShoulder.rotation.z) * 0.16;
  m.leftShoulder.rotation.x += (lTargetX - m.leftShoulder.rotation.x) * 0.16;
  m.rightShoulder.rotation.x += (rTargetX - m.rightShoulder.rotation.x) * 0.16;
}

/**
 * Tivat Airport landmark buildings matching Page 12 ICAO chart:
 * Terminal 2, Terminal 1, TWR/AIS MET, Fire Station, Hangar + Mediterranean pines & Boka mountains.
 */
export function createTivatEnvironment(): THREE.Group {
  const env = new THREE.Group();

  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xe2e6ea, roughness: 0.72, metalness: 0.08 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1d4e73, roughness: 0.12, metalness: 0.85 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5, metalness: 0.15 });
  const accentBlue = new THREE.MeshStandardMaterial({ color: 0x0b3b60, roughness: 0.45, metalness: 0.2 });

  // Terminal 2 (West)
  const t2 = new THREE.Group();
  const t2Body = new THREE.Mesh(new THREE.BoxGeometry(20, 7.5, 16), concreteMat);
  t2Body.position.y = 3.75;
  t2Body.castShadow = true;
  t2Body.receiveShadow = true;
  t2.add(t2Body);
  const t2Glass = new THREE.Mesh(new THREE.BoxGeometry(18, 4.2, 0.6), glassMat);
  t2Glass.position.set(0, 3.6, 8.0);
  t2.add(t2Glass);
  const t2Roof = new THREE.Mesh(new THREE.BoxGeometry(22, 1.1, 19), roofMat);
  t2Roof.position.y = 8.0;
  t2Roof.castShadow = true;
  t2.add(t2Roof);
  t2.position.set(-42, 0, -35);
  env.add(t2);

  // Terminal 1 (Center)
  const t1 = new THREE.Group();
  const t1Body = new THREE.Mesh(new THREE.BoxGeometry(40, 8.5, 18), concreteMat);
  t1Body.position.y = 4.25;
  t1Body.castShadow = true;
  t1Body.receiveShadow = true;
  t1.add(t1Body);
  const t1Facade = new THREE.Mesh(new THREE.BoxGeometry(37, 5.2, 0.6), glassMat);
  t1Facade.position.set(0, 3.9, 9.0);
  t1.add(t1Facade);
  const t1Fascia = new THREE.Mesh(new THREE.BoxGeometry(42, 1.4, 20), accentBlue);
  t1Fascia.position.y = 9.0;
  t1Fascia.castShadow = true;
  t1.add(t1Fascia);
  t1.position.set(-8, 0, -36);
  env.add(t1);

  // TWR / AIS MET Control Tower (iconic white shaft + flared glass cab)
  const twr = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.6, 17, 10), concreteMat);
  shaft.position.y = 8.5;
  shaft.castShadow = true;
  twr.add(shaft);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 3.4, 1.6, 10), accentBlue);
  deck.position.y = 17.5;
  twr.add(deck);
  const cabGlass = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 4.4, 3.8, 10), glassMat);
  cabGlass.position.y = 20.1;
  twr.add(cabGlass);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.4, 1.0, 10), roofMat);
  cap.position.y = 22.3;
  twr.add(cap);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 6.2, 8), roofMat);
  mast.position.y = 25.8;
  twr.add(mast);
  const radarBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  radarBeacon.position.y = 29.0;
  twr.add(radarBeacon);
  twr.position.set(22, 0, -36);
  env.add(twr);

  // Fire Station (red bay doors)
  const fire = new THREE.Group();
  const fireBody = new THREE.Mesh(new THREE.BoxGeometry(20, 6.2, 13), concreteMat);
  fireBody.position.y = 3.1;
  fireBody.castShadow = true;
  fire.add(fireBody);
  const fireRoof = new THREE.Mesh(new THREE.BoxGeometry(21, 0.9, 14), redMat);
  fireRoof.position.y = 6.6;
  fire.add(fireRoof);
  for (let i = -1; i <= 1; i++) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(4.6, 4.2, 0.4), redMat);
    door.position.set(i * 6, 2.1, 6.55);
    fire.add(door);
  }
  fire.position.set(46, 0, -34);
  env.add(fire);

  // Hangar (east near GA Apron)
  const hangar = new THREE.Group();
  const hBase = new THREE.Mesh(new THREE.BoxGeometry(22, 6.5, 16), concreteMat);
  hBase.position.y = 3.25;
  hBase.castShadow = true;
  hangar.add(hBase);
  const hArch = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, 22, 16, 1, false, 0, Math.PI), roofMat);
  hArch.rotation.z = Math.PI / 2;
  hArch.rotation.y = Math.PI / 2;
  hArch.scale.set(1, 1, 0.45);
  hArch.position.set(0, 6.5, 0);
  hangar.add(hArch);
  hangar.position.set(78, 0, -34);
  env.add(hangar);

  // Adriatic Bay water surface on west horizon (outdoor natural perimeter)
  const seaMat = new THREE.MeshStandardMaterial({
    color: 0x0e6b9c,
    roughness: 0.22,
    metalness: 0.35,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(420, 900), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(-340, -0.35, 0);
  env.add(sea);

  // Distant Bay of Kotor mountains (Vrmac / Lovćen silhouettes)
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x5c7564, roughness: 0.96, metalness: 0.0 });
  const hillSpecs = [
    { x: -120, z: -150, r: 95, h: 48 },
    { x: 10, z: -165, r: 120, h: 66 },
    { x: 145, z: -150, r: 105, h: 58 },
    { x: 230, z: -40, r: 95, h: 44 },
    { x: -40, z: 195, r: 140, h: 36 },
    { x: 120, z: 205, r: 130, h: 42 },
  ];
  hillSpecs.forEach((h) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(h.r, h.h, 9), hillMat);
    m.position.set(h.x, h.h / 2 - 2, h.z);
    m.rotation.y = h.x * 0.1;
    env.add(m);
  });

  // Instanced Mediterranean pine/cypress trees along airport road perimeter
  const treeCount = 48;
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.36, 2.2, 6);
  const crownGeo = new THREE.ConeGeometry(1.65, 5.4, 7);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.95 }), treeCount);
  const crowns = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: 0x3b633c, roughness: 0.88 }), treeCount);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < treeCount; i++) {
    const spreadX = -118 + (i / treeCount) * 238;
    const z = i % 2 === 0 ? -52 - (i % 5) * 3 : -60 - (i % 4) * 3;
    const s = 0.82 + ((i * 37) % 100) / 280;
    dummy.position.set(spreadX, 1.1 * s, z);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(spreadX, 4.3 * s, z);
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);

    color.setHSL(0.32 + ((i % 7) - 3) * 0.012, 0.28, 0.28 + (i % 4) * 0.03);
    crowns.setColorAt(i, color);
  }
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  env.add(trunks);
  env.add(crowns);

  // PAPI 3°: a bar of four units on each side of the runway, abeam Stand 4 as drawn on
  // AD 2 LYTV 02.1-1. Bars are PERPENDICULAR (90°) to RWY 14/32; lenses face the RWY 14 approach (west).
  // On slope: the two units nearest the runway show red, the two outer ones white.
  const papiHousingMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 });
  const papiRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide });
  const papiWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  [
    { x: -5, zEdge: 32.4, out: -1, face: -1 },
    { x: -1.5, zEdge: 61.4, out: 1, face: -1 },
  ].forEach((bar) => {
    for (let i = 0; i < 4; i++) {
      const z = bar.zEdge + bar.out * i * 2.3;
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 1.3), papiHousingMat);
      box.position.set(bar.x, 0.5, z);
      env.add(box);
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5), i < 2 ? papiRedMat : papiWhiteMat);
      lens.position.set(bar.x + bar.face * 0.57, 0.55, z);
      lens.rotation.y = (bar.face * Math.PI) / 2;
      env.add(lens);
    }
  });

  // Elevated perimeter fence line behind Terminals / Fire Station / Hangar
  const fencePostGeo = new THREE.BoxGeometry(0.18, 2.3, 0.18);
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6, metalness: 0.5 });
  const fenceCount = 34;
  const posts = new THREE.InstancedMesh(fencePostGeo, fenceMat, fenceCount);
  for (let i = 0; i < fenceCount; i++) {
    const fx = -96 + (i / (fenceCount - 1)) * 198;
    const fz = -25.8;
    dummy.position.set(fx, 1.15, fz);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    posts.setMatrixAt(i, dummy.matrix);
  }
  posts.computeBoundingSphere();
  env.add(posts);

  return env;
}

/**
 * Jet Blast Deflector wall (installed on Stands 4, 5 and 6 per PRO.03.07 p.8).
 * Curved angled galvanized steel panels supported by concrete buttresses.
 */
export function createJetBlastDeflector(): THREE.Group {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42, metalness: 0.7 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.1 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.2 });

  // Angled deflector plate facing south (+Z) toward the parked jet tail
  const panel = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.2, 0.35), steelMat);
  panel.position.set(0, 1.55, 0);
  panel.rotation.x = -0.34;
  panel.castShadow = true;
  panel.receiveShadow = true;
  group.add(panel);

  // Top yellow/black safety lip
  const topLip = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.35, 0.42), stripeMat);
  topLip.position.set(0, 3.05, -0.52);
  topLip.rotation.x = -0.34;
  group.add(topLip);

  // Rear concrete/steel support ribs
  [-4.2, -1.4, 1.4, 4.2].forEach((bx) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.5, 1.8), darkMat);
    strut.position.set(bx, 1.25, -0.95);
    strut.castShadow = true;
    group.add(strut);
  });

  // Base footing flush at y = 0
  const base = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.35, 2.2), darkMat);
  base.position.set(0, 0.175, -0.65);
  group.add(base);

  return group;
}

export interface JetBlastHazardHandle {
  group: THREE.Group;
  plumes: THREE.Mesh[];
}

/**
 * 3D Code C Jet Blast Hazard Zone overlay matching Page 8 of PRO.03.07:
 * Local space assumes aircraft nose faces +Z (tail/exhaust goes toward -Z).
 */
export function createJetBlastHazardZones(): JetBlastHazardHandle {
  const group = new THREE.Group();

  const makeZone = (w: number, d: number, x: number, z: number, color: number, opacity: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.16, z);
    return m;
  };

  // High Risk (0–60 m scaled cleanly to fit apron geometry: 14 m visual band behind tail)
  group.add(makeZone(11.5, 12.5, 0, -14.2, 0xef4444, 0.56));
  // Caution (60–100 m band behind High Risk)
  group.add(makeZone(15.5, 10.5, 0, -25.8, 0xf59e0b, 0.42));

  // Side turbulence strips (7.5 m)
  group.add(makeZone(3.8, 10.5, -7.8, -1.5, 0xfacc15, 0.45));
  group.add(makeZone(3.8, 10.5, 7.8, -1.5, 0xfacc15, 0.45));

  // Intake hazard triangle ahead of nose (7.5–15 m)
  const intakeShape = new THREE.Shape();
  intakeShape.moveTo(0, 6.2);
  intakeShape.lineTo(-4.8, 0);
  intakeShape.lineTo(4.8, 0);
  intakeShape.closePath();
  const intakeGeo = new THREE.ShapeGeometry(intakeShape);
  intakeGeo.rotateX(-Math.PI / 2);
  const intakeMesh = new THREE.Mesh(
    intakeGeo,
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  intakeMesh.position.set(0, 0.16, 4.2);
  group.add(intakeMesh);

  // Animated translucent jet blast airflow plumes behind engines
  const plumes: THREE.Mesh[] = [];
  const plumeMat = new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  [-2.2, 2.2].forEach((ex) => {
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1 + i * 0.65, 4.2, 12, 1, true), plumeMat);
      cone.rotation.x = Math.PI / 2;
      cone.position.set(ex, 1.4, -7.5 - i * 4.5);
      cone.userData = { baseZ: -7.5, offset: i * 0.33 };
      group.add(cone);
      plumes.push(cone);
    }
  });

  return { group, plumes };
}

/**
 * Red octagonal STOP barricade placed on the service road behind Stand 7 during engine tests.
 */
export function createStopBarrier(): THREE.Group {
  const group = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

  // Horizontal barricade plank
  const plank = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.65, 0.25), redMat);
  plank.position.set(0, 1.15, 0);
  plank.castShadow = true;
  group.add(plank);

  [-1.6, 0, 1.6].forEach((sx) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.67, 0.28), whiteMat);
    stripe.position.set(sx, 1.15, 0);
    group.add(stripe);
  });

  // Legs
  [-2.2, 2.2].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.4, 0.24), darkMat);
    leg.position.set(lx, 0.7, 0);
    group.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 1.2), darkMat);
    foot.position.set(lx, 0.07, 0);
    group.add(foot);
  });

  // STOP octagonal sign on canvas sprite plate
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const x = 64 + Math.cos(a) * 56;
    const y = 64 + Math.sin(a) * 56;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('STOP', 64, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 2.1),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
  );
  sign.position.set(0, 2.6, 0.05);
  group.add(sign);

  return group;
}

/**
 * Security booth near Passage "E" (evacuated during Stand 7 engine run-up).
 */
export function createSecurityBooth(): THREE.Group {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0b3b60, roughness: 0.5 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.15, metalness: 0.7 });

  const box = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 3.8), wallMat);
  box.position.y = 1.6;
  box.castShadow = true;
  group.add(box);
  const win = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.3, 0.2), glassMat);
  win.position.set(0, 1.9, 1.92);
  group.add(win);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.4, 4.4), roofMat);
  roof.position.y = 3.35;
  group.add(roof);
  return group;
}

/**
 * Jugopetrol fuel base tanks near the west apron perimeter.
 */
export function createFuelBase(): THREE.Group {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42, metalness: 0.2 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.4, metalness: 0.2 });
  [-4.2, 4.2].forEach((tx) => {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 5.2, 18), whiteMat);
    tank.position.set(tx, 2.6, 0);
    tank.castShadow = true;
    group.add(tank);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(3.46, 3.46, 1.1, 18), blueMat);
    band.position.set(tx, 3.1, 0);
    group.add(band);
  });
  return group;
}

export const TOGA_SCALE = 0.72; // 1 real-world meter = 0.72 scene units (180 m = 129.6 units)

export interface TogaCorridorHandle {
  group: THREE.Group;
  togaBand: THREE.Mesh;
  reachBar: THREE.Mesh;
  plumes: THREE.Mesh[];
  shockRings: THREE.Mesh[];
}

function makeDistanceLabelPlane(text: string, bg: string, fg = '#FFFFFF'): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(6, 6, 244, 52, 12);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, 2.6),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide })
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}

/**
 * Calibrated 3D Code C (A320 / B737) TO/GA Takeoff-Power Jet Blast corridor.
 * Local space: aircraft nose faces +X, exhaust extends straight along -X (up to -180 m scaled).
 */
export function createTogaBlastCorridor(): TogaCorridorHandle {
  const group = new THREE.Group();

  const makeBand = (lenM: number, widthU: number, centerM: number, color: number, opacity: number) => {
    const geo = new THREE.PlaneGeometry(lenM * TOGA_SCALE, widthU);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(-centerM * TOGA_SCALE, 0.16, 0);
    return m;
  };

  // Exhaust hazard bands along -X (measured behind engine exhaust line x = 0)
  group.add(makeBand(60, 15.5, 30, 0xef4444, 0.44)); // High Risk: 0–60 m
  group.add(makeBand(40, 18.5, 80, 0xf59e0b, 0.36)); // Caution: 60–100 m
  const togaBand = makeBand(80, 21.5, 140, 0xc2410c, 0.24); // TO/GA Takeoff Power: 100–180 m
  group.add(togaBand);
  group.add(makeBand(30, 21.5, 195, 0x16a34a, 0.3)); // Safe Zone: > 180 m

  // Side turbulence strips (7.5 m each side around engines)
  [-7.5 * TOGA_SCALE - 2.2, 7.5 * TOGA_SCALE + 2.2].forEach((sz) => {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 3.6),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(1.5, 0.17, sz);
    group.add(strip);
  });

  // Intake hazard triangle ahead of nose (7.5–15 m along +X)
  const intakeShape = new THREE.Shape();
  intakeShape.moveTo(15.5 * TOGA_SCALE, 0);
  intakeShape.lineTo(3.5 * TOGA_SCALE, -5.6);
  intakeShape.lineTo(3.5 * TOGA_SCALE, 5.6);
  intakeShape.closePath();
  const intakeGeo = new THREE.ShapeGeometry(intakeShape);
  intakeGeo.rotateX(-Math.PI / 2);
  const intakeMesh = new THREE.Mesh(
    intakeGeo,
    new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  intakeMesh.position.set(0, 0.17, 0);
  group.add(intakeMesh);

  // Distance tick lines + crisp ground markers
  const ticks: { m: number; label: string; bg: string; width: number }[] = [
    { m: 0, label: '0 m', bg: '#0E2439', width: 16 },
    { m: 35, label: '35 m IDLE', bg: '#D97706', width: 16 },
    { m: 60, label: '60 m RISK', bg: '#DC2626', width: 17 },
    { m: 100, label: '100 m', bg: '#EA580C', width: 19.5 },
    { m: 150, label: '150 m', bg: '#9A3412', width: 22 },
    { m: 180, label: '180 m TO/GA', bg: '#7C2D12', width: 22 },
  ];
  const tickMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, depthWrite: false });
  ticks.forEach((tk) => {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.42, tk.width), tickMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(-tk.m * TOGA_SCALE, 0.21, 0);
    group.add(line);

    const lbl = makeDistanceLabelPlane(tk.label, tk.bg);
    lbl.position.set(-tk.m * TOGA_SCALE, 0.23, tk.width / 2 + 2.2);
    group.add(lbl);
  });

  // Live sliding blast reach indicator bar
  const reachBar = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 23),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.92, depthWrite: false })
  );
  reachBar.rotation.x = -Math.PI / 2;
  reachBar.position.set(-38 * TOGA_SCALE, 0.26, 0);
  group.add(reachBar);

  // Dual-engine animated exhaust airflow cones
  const plumes: THREE.Mesh[] = [];
  const plumeMat = new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  [-2.6, 2.6].forEach((ez) => {
    for (let i = 0; i < 4; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.15 + i * 0.55, 6.2, 12, 1, true), plumeMat);
      cone.rotation.z = -Math.PI / 2; // Point tip toward +X, flared mouth trailing toward -X
      cone.position.set(-5 - i * 8, 1.8, ez);
      cone.userData = { baseZ: ez, offset: i * 0.25 };
      group.add(cone);
      plumes.push(cone);
    }
  });

  // Expanding horizontal blast shock rings sweeping down the corridor
  const shockRings: THREE.Mesh[] = [];
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.0, 20), ringMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(-6 - i * 16, 2.0, 0);
    ring.userData = { offset: i * 0.25 };
    group.add(ring);
    shockRings.push(ring);
  }

  return { group, togaBand, reachBar, plumes, shockRings };
}

export interface HotSpotOverlayHandle {
  group: THREE.Group;
  ring: THREE.Mesh;
  disc: THREE.Mesh;
  atcBar: THREE.Mesh;
}

function makeFlatPlate(text: string, bg: string, fg = '#FFFFFF', w = 12, h = 3.2): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 84;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(6, 6, 308, 72, 16);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 160, 44);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide })
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}

/**
 * 3D Hot Spot HS1 junction overlay matching AD 2 LYTV 02.1-1 (30 OCT 25):
 * High-volume intersection connecting RWY 14/32, GA apron, and main apron at TWY B.
 */
export function createHotSpotOverlay(): HotSpotOverlayHandle {
  const group = new THREE.Group();

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(15.5, 48),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.14;
  group.add(disc);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(14.3, 15.8, 48),
    new THREE.MeshBasicMaterial({
      color: 0xdc2626,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.16;
  group.add(ring);

  // Orange dashed ATC / AD Operator boundary bar north of TWY B holding position
  const atcBar = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 1.0),
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  atcBar.rotation.x = -Math.PI / 2;
  atcBar.position.set(0, 0.19, -10.5);
  group.add(atcBar);

  // HS1 badge plate inside ring
  const hsPlate = makeFlatPlate('HS1 · ATC 118.0', '#B91C1C', '#FFFFFF', 15, 3.8);
  hsPlate.position.set(10.5, 0.24, 9.5);
  group.add(hsPlate);

  // Wingspan limit plate near TWY B entry
  const spanPlate = makeFlatPlate('MAX 36 M', '#0B3B60', '#FDE047', 11.5, 3.0);
  spanPlate.position.set(-14, 0.24, -13.5);
  group.add(spanPlate);

  // Holding bar dashed chevrons
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9, depthWrite: false });
  for (let i = -3; i <= 3; i++) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.55), dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(i * 4.5, 0.21, -8.8);
    group.add(dash);
  }

  return { group, ring, disc, atcBar };
}

export interface PassengerFigure {
  root: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  phase: number;
}

export interface PassengerColumnHandle {
  group: THREE.Group;
  figures: PassengerFigure[];
  stewardess: MarshallerHandle;
  pathBand: THREE.Mesh;
}

/**
 * Animated walking column of passengers led by a ground stewardess (PRO.03.07 §5.3).
 */
export function createPassengerColumn(): PassengerColumnHandle {
  const group = new THREE.Group();
  const palette = [0x2563eb, 0x0f766e, 0xd97706, 0x7c3aed, 0xe11d48, 0x334155, 0x0284c7];
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.72 });

  const pathBand = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 18),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  pathBand.rotation.x = -Math.PI / 2;
  pathBand.position.set(0, 0.13, -1.5);
  group.add(pathBand);

  const figures: PassengerFigure[] = [];
  palette.forEach((coatHex, i) => {
    const root = new THREE.Group();
    const row = Math.floor(i / 2);
    const col = i % 2 === 0 ? -0.68 : 0.68;
    root.position.set(i === palette.length - 1 ? 0 : col, 0, -2.0 - row * 1.9);

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.88, 0.24), pantsMat);
    leftLeg.position.set(-0.16, 0.44, 0);
    leftLeg.castShadow = true;
    root.add(leftLeg);

    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.88, 0.24), pantsMat);
    rightLeg.position.set(0.16, 0.44, 0);
    rightLeg.castShadow = true;
    root.add(rightLeg);

    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.86, 0.36),
      new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.62 })
    );
    torso.position.set(0, 1.32, 0);
    torso.castShadow = true;
    root.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), skinMat);
    head.position.set(0, 2.02, 0);
    root.add(head);

    root.scale.setScalar(1.25);
    group.add(root);
    figures.push({ root, leftLeg, rightLeg, phase: i * 0.9 });
  });

  // Ground stewardess leading at front of column
  const stewardess = createMarshaller();
  stewardess.group.scale.setScalar(1.42);
  stewardess.group.position.set(0, 0, 1.4);
  group.add(stewardess.group);

  return { group, figures, stewardess, pathBand };
}

export function updatePassengerColumn(
  col: PassengerColumnHandle,
  walking: boolean,
  halted: boolean,
  t: number
) {
  col.figures.forEach((f) => {
    const swing = walking && !halted ? Math.sin(t * 7.5 + f.phase) * 0.42 : 0;
    f.leftLeg.rotation.x = swing;
    f.rightLeg.rotation.x = -swing;
  });
  updateMarshallerPose(col.stewardess, halted ? 'stop' : walking ? 'idle' : 'right_turn', t);
  const bandMat = col.pathBand.material as THREE.MeshBasicMaterial;
  bandMat.color.set(halted ? 0xef4444 : 0x22c55e);
  bandMat.opacity = halted ? 0.34 : 0.24;
}


export interface FloodlightHandle {
  group: THREE.Group;
  /** 0 = off, 1 = full. `night` also switches on real light on the aircraft and apron. */
  setLevel: (level: number, night: boolean) => void;
}

const MAST_Z = -25.2;

/** Apron floodlight masts along the service road, at the positions drawn on AD 2 LYTV 02.1-1. */
export function createFloodlights(xs: number[]): FloodlightHandle {
  const group = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5, metalness: 0.6 });
  const housing = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.6, metalness: 0.4 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const poleGeo = new THREE.CylinderGeometry(0.16, 0.32, 14, 8);
  const armGeo = new THREE.BoxGeometry(3.8, 0.22, 0.22);
  const headGeo = new THREE.BoxGeometry(0.95, 0.7, 0.4);
  const lampGeo = new THREE.PlaneGeometry(0.8, 0.55);

  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const glowTex = new THREE.CanvasTexture(c);
  const poolMat = new THREE.MeshBasicMaterial({
    map: glowTex, color: 0xfff3d1, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const haloMat = new THREE.SpriteMaterial({
    map: glowTex, color: 0xfff3d1, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const poolGeo = new THREE.PlaneGeometry(30, 38);

  xs.forEach((x) => {
    const mast = new THREE.Group();
    mast.position.set(x, 0, MAST_Z);
    const pole = new THREE.Mesh(poleGeo, steel);
    pole.position.y = 7;
    pole.castShadow = true;
    const arm = new THREE.Mesh(armGeo, steel);
    arm.position.y = 13.8;
    mast.add(pole, arm);
    [-1.4, 0, 1.4].forEach((dx) => {
      const head = new THREE.Group();
      head.position.set(dx, 14.2, 0.25);
      head.rotation.x = 0.62;
      const lamp = new THREE.Mesh(lampGeo, lampMat);
      lamp.position.z = 0.21;
      head.add(new THREE.Mesh(headGeo, housing), lamp);
      mast.add(head);
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 14.1, 0.7);
    halo.scale.setScalar(7);
    mast.add(halo);
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.16, 21);
    mast.add(pool);
    group.add(mast);
  });

  // Four shared spots light the aircraft; one real light per mast would be too heavy for phones
  const spots = [-52, -8, 36, 92].map((x) => {
    const spot = new THREE.SpotLight(0xfff3d1, 0, 0, 1.05, 0.9, 0);
    spot.position.set(x, 30, -30);
    spot.target.position.set(x, 0, 0);
    spot.visible = false;
    group.add(spot, spot.target);
    return spot;
  });

  const off = new THREE.Color(0xcbd5e1);
  const on = new THREE.Color(0xfffbeb);
  return {
    group,
    setLevel: (level, night) => {
      lampMat.color.copy(off).lerp(on, level);
      poolMat.opacity = level * (night ? 0.2 : 0.14);
      haloMat.opacity = level * 0.85;
      spots.forEach((s) => {
        s.visible = night;
        s.intensity = night ? 1.5 : 0;
      });
    },
  };
}

/** Objects of the FOD walk. Drawn larger than life so they can be seen and tapped on a phone. */
export function createFodObject(type: string): THREE.Group {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, metal = 0.1) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: metal > 0.5 ? 0.35 : 0.8, metalness: metal }));
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    g.add(m);
  };
  const H = Math.PI / 2;
  switch (type) {
    case 'bolt':
      add(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 8), 0xcbd5e1, 0, 0.12, 0, 0, 0, H, 0.8);
      add(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 6), 0xe2e8f0, 0.42, 0.2, 0, 0, 0, H, 0.8);
      break;
    case 'metal':
      add(new THREE.BoxGeometry(0.8, 0.06, 0.4), 0xb6c2cf, 0, 0.12, 0, 0.15, 0, 0.1, 0.8);
      break;
    case 'wire':
      add(new THREE.TorusGeometry(0.36, 0.045, 6, 18, 5), 0xd97706, 0, 0.1, 0, H, 0, 0, 0.6);
      break;
    case 'cap':
      add(new THREE.CylinderGeometry(0.26, 0.26, 0.18, 14), 0x2563eb, 0, 0.12, 0);
      break;
    case 'bottle':
      add(new THREE.CylinderGeometry(0.2, 0.2, 0.75, 12), 0xbfe3f5, 0, 0.22, 0, 0, 0, H);
      add(new THREE.CylinderGeometry(0.08, 0.16, 0.25, 10), 0x16a34a, 0.48, 0.22, 0, 0, 0, -H);
      break;
    case 'bag':
      add(new THREE.IcosahedronGeometry(0.42, 0), 0xf1f5f9, 0, 0.24, 0, 0.4, 0.3, 0);
      break;
    case 'strap':
      add(new THREE.TorusGeometry(0.42, 0.07, 5, 18, 4.4), 0xdc2626, 0, 0.1, 0, H, 0, 0);
      break;
    case 'tag':
      add(new THREE.BoxGeometry(0.95, 0.04, 0.26), 0xffffff, 0, 0.1, 0, 0, 0, 0.06);
      add(new THREE.BoxGeometry(0.2, 0.05, 0.27), 0x111827, 0.2, 0.12, 0, 0, 0, 0.06);
      break;
    case 'glove':
      add(new THREE.BoxGeometry(0.5, 0.16, 0.4), 0xf97316, 0, 0.12, 0);
      [-0.14, 0, 0.14].forEach((z) => add(new THREE.BoxGeometry(0.34, 0.12, 0.1), 0xf97316, 0.4, 0.12, z));
      break;
    case 'stones':
      [[0, 0], [0.35, 0.2], [-0.3, 0.25], [0.1, -0.35], [-0.35, -0.2], [0.45, -0.2]].forEach(([x, z], i) =>
        add(new THREE.DodecahedronGeometry(0.11 + (i % 3) * 0.03, 0), 0xb8ab97, x, 0.12, z)
      );
      break;
    case 'cone':
      add(new THREE.BoxGeometry(0.8, 0.08, 0.8), 0xea580c, 0, 0.06, 0);
      add(new THREE.ConeGeometry(0.32, 1.2, 14), 0xf97316, 0, 0.7, 0);
      add(new THREE.CylinderGeometry(0.17, 0.22, 0.22, 14), 0xffffff, 0, 0.72, 0);
      break;
    case 'chock':
      add(new THREE.CylinderGeometry(0.28, 0.28, 1.1, 3), 0xfacc15, 0, 0.2, -0.3, 0, 0, H);
      add(new THREE.CylinderGeometry(0.28, 0.28, 1.1, 3), 0xfacc15, 0, 0.2, 0.4, 0, 0, H);
      break;
  }
  // Generous invisible tap target
  const hit = new THREE.Mesh(new THREE.SphereGeometry(1.15, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  hit.position.y = 0.4;
  g.add(hit);
  return g;
}

/** Covered bin with FOD lettering. */
export function createFodBin(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.65, 1.7, 16), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 }));
  body.position.y = 0.85;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.18, 16), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
  lid.position.y = 1.8;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FOD', 64, 35);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.65), new THREE.MeshBasicMaterial({ map: tex }));
  plate.position.set(0, 1, 0.78);
  g.add(body, lid, plate);
  return g;
}

/** Friction sweeping mat towed behind a vehicle (nose = +Z). */
export function createFodMat(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 2.6), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.95 }));
  mat.position.y = 0.12;
  const net = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.4, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15, wireframe: true }));
  net.rotation.x = -Math.PI / 2;
  net.position.y = 0.21;
  g.add(mat, net);
  [-1, 1].forEach((s) => {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 5), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
    rope.position.set(s * 0.8, 0.3, 2.3);
    rope.rotation.set(Math.PI / 2, 0, s * 0.75);
    g.add(rope);
  });
  return g;
}

/** Self-propelled passenger stairs in metres; the bumper is at z = 0 and the vehicle drives towards +Z. */
export function createPassengerStairs(): THREE.Group {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const blue = new THREE.MeshStandardMaterial({ color: 0x0b5fa5, roughness: 0.45 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.85 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0f2940, roughness: 0.1, metalness: 0.8 });
  const step = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6, metalness: 0.3 });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.rotation.x = rx;
    mesh.castShadow = true;
    g.add(mesh);
    return mesh;
  };
  add(new THREE.BoxGeometry(2.2, 0.5, 7.4), blue, 0, 0.75, -4.3);
  add(new THREE.BoxGeometry(1.9, 1.3, 1.5), white, 0, 1.65, -1.6);
  add(new THREE.BoxGeometry(1.94, 0.6, 1.1), glass, 0, 1.9, -1.35);
  add(new THREE.BoxGeometry(2.3, 0.14, 2), white, 0, 3.2, -1.05);
  add(new THREE.BoxGeometry(2.3, 0.26, 0.14), dark, 0, 3.2, -0.07);
  const run = 5.6;
  const rise = 2.6;
  const slope = Math.atan2(rise, run);
  [-1.05, 1.05].forEach((x) => {
    add(new THREE.BoxGeometry(0.12, 0.35, Math.hypot(run, rise)), white, x, 1.9, -2.05 - run / 2, slope * -1);
    add(new THREE.BoxGeometry(0.07, 0.07, Math.hypot(run, rise)), blue, x, 2.95, -2.05 - run / 2, slope * -1);
    add(new THREE.BoxGeometry(0.07, 1.05, 2), blue, x, 3.75, -1.05);
  });
  for (let i = 0; i < 12; i++) add(new THREE.BoxGeometry(2, 0.07, 0.4), step, 0, 3.1 - (i + 0.5) * (rise / 12), -2.05 - (i + 0.5) * (run / 12));
  [-1.7, -6.6].forEach((z) =>
    [-1, 1].forEach((x) => {
      const w = add(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 14), dark, x, 0.42, z);
      w.rotation.set(0, 0, Math.PI / 2);
    })
  );
  return g;
}

/** Everything around an aircraft being refuelled. Local axes follow the aircraft; units are scene units. */
export interface RefuelHandle {
  group: THREE.Group;
  update: (bad: string[], found: string[], reveal: boolean, t: number) => void;
}

export function createRefuelScene(): RefuelHandle {
  const u = 0.35; // aircraft scale: metres → scene units
  const group = new THREE.Group();
  const spots: Record<string, { good: THREE.Object3D; bad: THREE.Object3D; x: number; z: number }> = {};
  const mat = (color: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
  const at = (o: THREE.Object3D, x: number, z: number, y = 0) => {
    o.position.set(x * u, y, z * u);
    return o;
  };
  const register = (id: string, good: THREE.Object3D, bad: THREE.Object3D, gx: number, gz: number, bx = gx, bz = gz, r = 1.15) => {
    [[good, gx, gz], [bad, bx, bz]].forEach(([o, x, z]) => {
      const hit = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      hit.position.set((x as number) * u, 0.6, (z as number) * u);
      const holder = new THREE.Group();
      holder.userData = { clickTag: `refuel:${id}` };
      holder.add(o as THREE.Object3D, hit);
      group.add(holder);
      if (o === good) good = holder;
      else bad = holder;
    });
    spots[id] = { good, bad, x: bx * u, z: bz * u };
  };

  const tanker = createFuelTanker();
  tanker.scale.setScalar(0.5);
  at(tanker, -12, 1);
  group.add(tanker);
  // Hose from the tanker to the wing
  const curve = (pts: [number, number, number][]) => new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x * u, y, z * u)));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curve([[-10.3, 0.4, 1], [-9.4, 0.08, 1.6], [-8.4, 0.2, 0.9], [-7.8, 1.25, 0]]), 20, 0.07, 6), mat(0x111827)));

  const person = () => {
    const m = createMarshaller().group;
    m.scale.setScalar(0.42);
    return m;
  };
  // Sparks
  const watch = person();
  at(watch, -17.5, -2.5);
  const grinder = person();
  at(grinder, -16.5, -4.5);
  grinder.rotation.y = 1.2;
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 40), 3));
  const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0xffb020, size: 0.22, transparent: true, depthWrite: false }));
  sparks.frustumCulled = false;
  const welding = new THREE.Group();
  welding.add(grinder, sparks);
  register('sparks', watch, welding, -17.5, -2.5, -16, -4.3);

  // GPU
  const gpu = (running: boolean) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.8, 0.9), mat(0xfacc15));
    body.position.y = 0.6;
    const label = createGpuPlate(running);
    label.position.set(0, 1.55, 0);
    g.add(body, label);
    [-0.45, 0.45].forEach((x) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.95, 10), mat(0x111827));
      w.rotation.x = Math.PI / 2;
      w.position.set(x, 0.2, 0);
      g.add(w);
    });
    return at(g, -4.5, 14.5);
  };
  register('gpu', gpu(false), gpu(true), -4.5, 14.5);

  // Escape path of the tanker
  const tug = () => {
    const t = createBaggageTug();
    t.scale.setScalar(0.55);
    return t;
  };
  register('path', at(tug(), -21, 5), at(Object.assign(tug(), {}), -12, 11), -21, 5, -12, 11);
  spots.path.bad.children[0].rotation.y = Math.PI / 2;

  // Bonding cable
  const cableMat = mat(0x22c55e, { emissive: 0x14532d });
  const bonded = new THREE.Mesh(new THREE.TubeGeometry(curve([[-10.4, 0.5, -1.4], [-8, 0.08, -2.2], [-5, 0.08, -1.9], [-2.9, 0.7, -1.4]]), 24, 0.055, 6), cableMat);
  const loose = new THREE.Mesh(new THREE.TubeGeometry(curve([[-10.4, 0.5, -1.4], [-9.2, 0.08, -2.4], [-7.8, 0.08, -1.7], [-7, 0.08, -2.9], [-6.6, 0.08, -2.3]]), 24, 0.055, 6), cableMat);
  register('bond', bonded, loose, -5.4, -1.9, -7.6, -2.3, 0.85);

  // Spill
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1.15, 28), new THREE.MeshStandardMaterial({ color: 0x4c3d8f, roughness: 0.08, metalness: 0.55, transparent: true, opacity: 0.78, depthWrite: false }));
  puddle.rotation.x = -Math.PI / 2;
  puddle.scale.set(1.25, 0.8, 1);
  at(puddle, -8.5, 5.4, 0.06);
  register('spill', new THREE.Group(), puddle, -60, -60, -8.5, 5.4, 1);

  // Equipment below the rear right exit
  const cart = () => {
    const g = new THREE.Group();
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 1), mat(0x64748b));
    bed.position.y = 0.35;
    g.add(bed);
    [[-0.5, 0x7c3aed], [0.1, 0x0f766e], [0.6, 0xb45309]].forEach(([x, c]) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.7), mat(c));
      b.position.set(x, 0.72, 0);
      g.add(b);
    });
    return g;
  };
  register('exit', at(cart(), -13, -13.5), at(cart(), -4.6, -10.4), -13, -13.5, -4.6, -10.4);
  // The exit itself
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.68, 0.36), mat(0x15803d));
  at(door, -1.92, -10.4, 1.5);
  group.add(door);

  // Extinguisher
  const ext = () => {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.8, 12), mat(0xdc2626, { roughness: 0.35 }));
    b.position.y = 0.45;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.2, 8), mat(0x111827));
    top.position.y = 0.95;
    g.add(b, top);
    return at(g, -15.6, 2.4);
  };
  register('extinguisher', ext(), new THREE.Group(), -15.6, 2.4, -15.6, 2.4, 0.8);

  const ringMat = new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false });
  const rings: Record<string, THREE.Mesh> = {};
  Object.entries(spots).forEach(([id, s]) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.45, 32), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(s.x, 0.2, s.z);
    ring.renderOrder = 5;
    group.add(ring);
    rings[id] = ring;
  });

  return {
    group,
    update: (bad, found, reveal, t) => {
      Object.entries(spots).forEach(([id, s]) => {
        const wrong = bad.includes(id) && !found.includes(id);
        s.bad.visible = wrong;
        s.good.visible = !wrong;
        rings[id].visible = wrong && reveal;
      });
      ringMat.opacity = 0.65 + Math.sin(t * 5) * 0.3;
      if (spots.sparks.bad.visible) {
        const p = sparkGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < 40; i++) {
          const k = (t * 2.2 + i * 0.137) % 1;
          const a = i * 2.4;
          p.setXYZ(i, -15.4 * u + Math.cos(a) * k * 0.9, 0.7 + k * 0.7 - k * k * 1.4, -4.2 * u + Math.sin(a) * k * 0.9);
        }
        p.needsUpdate = true;
      }
    },
  };
}

function createGpuPlate(running: boolean): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 80;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = running ? '#15803D' : '#334155';
  ctx.fillRect(0, 0, 256, 80);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(running ? 'GPU START' : 'GPU OFF', 128, 42);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex }));
  s.scale.set(2.2, 0.69, 1);
  return s;
}
