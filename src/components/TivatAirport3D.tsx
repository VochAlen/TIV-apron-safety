import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  DEFLECTOR_STANDS,
  MAIN_STANDS,
  TOGA_HAZARD_SUBJECTS,
  ZoneAuthority,
  ZONES,
} from '../data/procedureData';
import {
  createAirliner,
  createBaggageTug,
  createBizJet,
  createCateringTruck,
  createFollowMeCar,
  createFuelBase,
  createFuelTanker,
  createHotSpotOverlay,
  createJetBlastDeflector,
  createJetBlastHazardZones,
  createMarshaller,
  createPassengerColumn,
  createSecurityBooth,
  createStopBarrier,
  createTivatEnvironment,
  createTogaBlastCorridor,
  MarshallerPose,
  TOGA_SCALE,
  updateMarshallerPose,
  updatePassengerColumn,
} from '../three/models';
import {
  createApronTexture,
  createCheckeredTexture,
  createHazardHatchTexture,
  createLabelSprite,
} from '../three/textures';
import {
  buildPassengerWalkway,
  createApronHeatmapHandle,
  createPassengerWalkwayHandle,
  HeatmapMode,
  PaxTerminalId,
  sampleWalkwayPath,
} from '../three/heatmap';

import { AppLang, ParkingMode, WeatherMode } from '../utils/progressStore';
import { UI_TEXT } from '../utils/i18n';

export type SceneMode =
  | 'hero'
  | 'zones'
  | 'departure_obstacle'
  | 'marshalling'
  | 'arrival_road'
  | 'ga_combined'
  | 'jet_blast'
  | 'engine_test'
  | 'toga_blast'
  | 'hs1_hotspot'
  | 'passenger_blast'
  | 'free_drive';

export type CameraPreset = 'default' | 'tower' | 'top' | 'chase';

export interface DriveInput {
  forward: number; // -1..1
  turn: number; // -1..1
}

export interface SceneStateProps {
  mode: SceneMode;
  lightingMode: 'day' | 'golden';
  weatherMode?: WeatherMode;
  parkingMode?: ParkingMode;
  language?: AppLang;
  cameraPreset: CameraPreset;
  // Zones mission
  activeZoneId?: string | null;
  revealedZones?: Record<string, ZoneAuthority>;
  // Departure obstacle mission
  obstacleStep?: 'fuel_assess' | 'fuel_marshal' | 'fuel_go' | 'catering_assess' | 'catering_wait' | 'catering_go';
  // Marshalling mission
  departingStand?: string;
  targetTwy?: 'A' | 'B';
  marshallerStand?: string | null;
  marshallerPose?: MarshallerPose;
  aircraftRolling?: boolean;
  aircraftEmergencyStop?: boolean;
  // Arrival mission
  arrivalStand?: string;
  clearedVehicleIds?: string[];
  arrivalProgress?: number; // 0..1
  // GA mission
  gaTargetStand?: 'G1' | 'G2' | 'G3' | 'G4';
  gaSelectedBays?: string[];
  gaCorrectBays?: string[];
  gaWrongBays?: string[];
  // Jet Blast & Engine Test (PRO.03.07)
  jetBlastShowOverlay?: boolean;
  jetBlastFocusStand?: string;
  engineTestStepsDone?: string[];
  engineTestActive?: boolean;
  // Code C TO/GA Blast Mission
  togaThrottle?: 'idle' | 'half' | 'toga';
  togaClearedIds?: string[];
  togaSelectedId?: string | null;
  togaBlastTestActive?: boolean;
  // Hot Spot HS1 Mission (09)
  hs1ScenarioId?: string;
  hs1Cleared?: boolean;
  // Passenger Column Protection Mission (10)
  paxScenarioId?: string;
  paxHalted?: boolean;
  paxClear?: boolean;
  paxTerminal?: PaxTerminalId;
  paxTargetStand?: string;
  // Interactive 3D Heatmap Overlay (Jet Blast & FOD)
  heatmapMode?: HeatmapMode;
  showPaxRoute?: boolean;
  // Free drive
  driveInputRef?: React.MutableRefObject<DriveInput>;
  onZoneChanged?: (zoneName: string, authority: ZoneAuthority) => void;
  onObjectClicked?: (tag: string) => void;
}

const _vec3 = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _camGoal = new THREE.Vector3();

const GA_BAY_COORDS: Record<string, { x: number; z: number; rotY: number }> = {
  GA1: { x: 71.6, z: -9.0, rotY: 0 },
  GA2: { x: 79.4, z: -9.0, rotY: 0 },
  GA3: { x: 87.2, z: -9.0, rotY: 0 },
  GA4: { x: 95.0, z: -9.0, rotY: 0 },
  GA5: { x: 102.8, z: -9.0, rotY: 0 },
  GA6: { x: 110.6, z: -9.0, rotY: 0 },
  GA12: { x: 71.6, z: 9.0, rotY: Math.PI },
  GA11: { x: 79.4, z: 9.0, rotY: Math.PI },
  GA10: { x: 87.2, z: 9.0, rotY: Math.PI },
  GA9: { x: 95.0, z: 9.0, rotY: Math.PI },
  GA8: { x: 102.8, z: 9.0, rotY: Math.PI },
  GA7: { x: 110.6, z: 9.0, rotY: Math.PI },
};

const G_STAND_COORDS: Record<string, { x: number; z: number }> = {
  G1: { x: 75, z: 3.5 },
  G2: { x: 75, z: -6.5 },
  G3: { x: 91, z: 3.5 },
  G4: { x: 91, z: -6.5 },
  G5: { x: 107, z: 3.5 },
  G6: { x: 107, z: -6.5 },
};

function detectZoneAt(x: number, z: number, lang: AppLang): { name: string; authority: ZoneAuthority } {
  const isEn = lang === 'en';
  if (z >= 33) return { name: isEn ? 'Runway (RWY 14/32)' : 'Poletno-sletna staza (PSS)', authority: 'kl' };
  if (z >= 17 && z < 33) {
    if (x < -58 || x > 32) return { name: isEn ? 'Taxiway A / B' : 'Rulna staza A / B', authority: 'kl' };
    return { name: isEn ? 'Taxiway A / B (boundary)' : 'Rulna staza A / B (granica)', authority: 'kl' };
  }
  if (z >= 8 && z < 17) return { name: isEn ? 'Aircraft Stand Taxilane' : 'Rulna staza do parkirnog mjesta', authority: 'oc' };
  if (z >= -24 && z < -15) return { name: isEn ? 'Service Road' : 'Servisna saobraćajnica', authority: 'free' };
  return { name: isEn ? 'Parking Stands' : 'Parking pozicije', authority: 'free' };
}

export const TivatAirport3D: React.FC<SceneStateProps> = (props) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<SceneStateProps>(props);
  stateRef.current = props;

  const [webglError, setWebglError] = useState<string | null>(null);
  const [sceneReady, setSceneReady] = useState(false);

  const lastCameraModeRef = useRef<string>('');
  const cameraLerpingRef = useRef<boolean>(false);

  // Trigger smooth camera move when mode, preset, or mission focus changes
  useEffect(() => {
    const key = `${props.mode}|${props.cameraPreset}|${props.departingStand ?? ''}|${props.arrivalStand ?? ''}|${props.gaTargetStand ?? ''}|${props.hs1ScenarioId ?? ''}|${props.paxScenarioId ?? ''}`;
    if (key !== lastCameraModeRef.current) {
      lastCameraModeRef.current = key;
      cameraLerpingRef.current = true;
    }
  }, [
    props.mode,
    props.cameraPreset,
    props.departingStand,
    props.arrivalStand,
    props.gaTargetStand,
    props.hs1ScenarioId,
    props.paxScenarioId,
  ]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('3D prikaz nije dostupan na ovom uređaju. Koristite Priručnik i Kviz.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 390, container.clientHeight || 500);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('WebGL kontekst je prekinut. Osvježite ekran.');
    };
    const onContextRestored = () => {
      setWebglError(null);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xcde4f7);
    scene.fog = new THREE.Fog(0xcde4f7, 155, 420);

    // Studio environment map for crisp metal & glass reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || 390) / (container.clientHeight || 500),
      0.5,
      800
    );
    camera.position.set(16, 42, 72);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.minPolarAngle = 0.14;
    controls.minDistance = 14;
    controls.maxDistance = 175;
    controls.target.set(0, 0, 2);
    controls.addEventListener('start', () => {
      cameraLerpingRef.current = false;
    });

    // Warm/Cool 3-point outdoor lighting rig
    const hemi = new THREE.HemisphereLight(0xcbe8ff, 0x6b7c5e, 0.95);
    scene.add(hemi);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.0);
    sunLight.position.set(-70, 95, 55);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.left = -125;
    sunLight.shadow.camera.right = 125;
    sunLight.shadow.camera.top = 75;
    sunLight.shadow.camera.bottom = -75;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 260;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x8ec5fc, 0.55);
    rimLight.position.set(80, 40, -90);
    scene.add(rimLight);

    // Ground apron mesh with procedural Tivat ICAO layout
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const apronTex = createApronTexture(maxAniso);
    const groundMat = new THREE.MeshStandardMaterial({ map: apronTex, roughness: 0.92, metalness: 0.02 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 140), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Extended surrounding coastal plain so no edge ever drops into void
    const farGround = new THREE.Mesh(
      new THREE.PlaneGeometry(1400, 1400),
      new THREE.MeshStandardMaterial({ color: 0x5c774d, roughness: 0.98 })
    );
    farGround.rotation.x = -Math.PI / 2;
    farGround.position.y = -0.18;
    scene.add(farGround);

    // Airport buildings, mountains, Adriatic sea, instanced cypress trees
    const envGroup = createTivatEnvironment();
    scene.add(envGroup);

    // Crisp landmark floating labels
    const labelT2 = createLabelSprite('TERMINAL 2', '#0B3B60', '#FFFFFF', 1.1);
    labelT2.position.set(-54, 13.5, -35);
    scene.add(labelT2);

    const labelT1 = createLabelSprite('TERMINAL 1', '#0B3B60', '#FFFFFF', 1.1);
    labelT1.position.set(-8, 14.5, -36);
    scene.add(labelT1);

    const labelTwr = createLabelSprite('TWR / AKL', '#B91C1C', '#FFFFFF', 1.05);
    labelTwr.position.set(22, 32, -36);
    scene.add(labelTwr);

    const labelFireCg = createLabelSprite('VATROGASCI', '#991B1B', '#FFFFFF', 0.95);
    labelFireCg.position.set(46, 11.5, -34);
    scene.add(labelFireCg);

    const labelFireEn = createLabelSprite('FIRE STATION', '#991B1B', '#FFFFFF', 0.95);
    labelFireEn.position.set(46, 11.5, -34);
    labelFireEn.visible = false;
    scene.add(labelFireEn);

    const labelHangar = createLabelSprite('HANGAR', '#1E3A5F', '#FFFFFF', 0.95);
    labelHangar.position.set(78, 14.5, -34);
    scene.add(labelHangar);

    // Zone authority overlays (Page 7)
    const hatchTex = createHazardHatchTexture(maxAniso);
    const zoneOverlays: Record<string, THREE.Mesh> = {};
    const makeZonePlane = (
      id: string,
      w: number,
      d: number,
      x: number,
      z: number,
      color: number,
      useHatch = false
    ) => {
      const mat = new THREE.MeshBasicMaterial({
        color,
        map: useHatch ? hatchTex : undefined,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.08, z);
      m.userData = { clickTag: `zone:${id}` };
      scene.add(m);
      zoneOverlays[id] = m;
    };
    makeZonePlane('service_road', 206, 8.6, 11, -19.5, 0x22c55e);
    makeZonePlane('stands', 150, 22, -10, -2, 0x22c55e);
    makeZonePlane('stand_taxilane', 148, 10, -10, 12.5, 0xfacc15);
    makeZonePlane('twy_ab', 180, 15.5, -10, 26, 0xf97316, true);
    makeZonePlane('runway', 256, 25, 0, 47, 0xea580c, true);

    // Interactive stand markers (used in Marshalling mission)
    const clickables: THREE.Object3D[] = Object.values(zoneOverlays);
    const standPads: Record<string, THREE.Mesh> = {};
    MAIN_STANDS.forEach((s) => {
      const pad = new THREE.Mesh(
        new THREE.RingGeometry(4.2, 5.8, 28),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(s.x, 0.14, s.z + 1.5);
      pad.userData = { clickTag: `stand:${s.id}` };
      scene.add(pad);
      standPads[s.id] = pad;
      clickables.push(pad);
    });

    // Parked airliners for Main Apron
    const parkedAirliners: Record<string, ReturnType<typeof createAirliner>> = {};
    const liveryPalette: Record<string, [number, number]> = {
      '1': [0x0b3b60, 0x2aa9e0],
      '2': [0x1e40af, 0xf59e0b],
      '3': [0x0f766e, 0x14b8a6],
      '4': [0x991b1b, 0xf8fafc],
      '5': [0x0b3b60, 0xe11d48],
      '6': [0x0b3b60, 0x2aa9e0],
    };

    // 45° angled lead-out guidelines on stands 1–6 (nose pointing SE toward TWY B / RWY 14/32)
    const parking45Guides = new THREE.Group();
    const guideLineMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const guideBarGeo = new THREE.PlaneGeometry(0.32, 3.2);
    const guideTickGeo = new THREE.PlaneGeometry(2.8, 0.36);

    ['1', '2', '3', '4', '5', '6'].forEach((sid) => {
      const spec = MAIN_STANDS.find((s) => s.id === sid)!;
      const [liv, acc] = liveryPalette[sid];
      const ac = createAirliner(liv, acc, 0.35);
      ac.group.position.set(spec.x, 0, spec.z - 2.5);
      const initialRotY = (stateRef.current.parkingMode ?? 'angled_45') === 'angled_45' ? Math.PI / 4 : Math.PI;
      ac.group.rotation.y = initialRotY;
      scene.add(ac.group);
      parkedAirliners[sid] = ac;

      const g = new THREE.Group();
      g.position.set(spec.x, 0.11, spec.z - 2.5);
      g.rotation.y = Math.PI / 4;
      for (let k = 0; k < 4; k++) {
        const dash = new THREE.Mesh(guideBarGeo, guideLineMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(0, 0, 4.2 + k * 4.4);
        g.add(dash);
      }
      const stopTick = new THREE.Mesh(guideTickGeo, guideLineMat);
      stopTick.rotation.x = -Math.PI / 2;
      stopTick.position.set(0, 0, 1.8);
      g.add(stopTick);
      parking45Guides.add(g);
    });
    parking45Guides.visible = (stateRef.current.parkingMode ?? 'angled_45') === 'angled_45';
    scene.add(parking45Guides);

    // Lightweight animated 3D Rain / Drizzle streaks (zero per-frame allocations)
    const RAIN_COUNT = 460;
    const rainPositions = new Float32Array(RAIN_COUNT * 6);
    const rainSpeeds = new Float32Array(RAIN_COUNT);
    for (let i = 0; i < RAIN_COUNT; i++) {
      const rx = (Math.random() - 0.5) * 260;
      const ry = Math.random() * 58;
      const rz = (Math.random() - 0.5) * 145 + 6;
      const len = 1.9 + Math.random() * 1.4;
      const slant = 0.55;
      const base = i * 6;
      rainPositions[base] = rx;
      rainPositions[base + 1] = ry;
      rainPositions[base + 2] = rz;
      rainPositions[base + 3] = rx + slant;
      rainPositions[base + 4] = ry - len;
      rainPositions[base + 5] = rz + 0.18;
      rainSpeeds[i] = 36 + Math.random() * 20;
    }
    const rainGeo = new THREE.BufferGeometry();
    const rainAttr = new THREE.BufferAttribute(rainPositions, 3);
    rainGeo.setAttribute('position', rainAttr);
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    rainLines.visible = false;
    rainLines.frustumCulled = false;
    scene.add(rainLines);

    // Active Taxi / Arrival hero airliner
    const heroJet = createAirliner(0x0b3b60, 0x2aa9e0, 0.36);
    heroJet.group.position.set(-40, 0, 12.5);
    heroJet.group.rotation.y = Math.PI / 2;
    scene.add(heroJet.group);

    // FOLLOW ME vehicle
    const checkeredTex = createCheckeredTexture(maxAniso);
    const followMe = createFollowMeCar(checkeredTex);
    followMe.group.position.set(16, 0, 14);
    followMe.group.rotation.y = Math.PI / 2;
    scene.add(followMe.group);

    // Obstacle vehicles (Mission 2)
    const fuelTanker = createFuelTanker();
    fuelTanker.position.set(14, 0, 8.2);
    fuelTanker.rotation.y = Math.PI * 0.48;
    scene.add(fuelTanker);

    const cateringTruck = createCateringTruck();
    cateringTruck.position.set(18, 0, 12.2);
    cateringTruck.rotation.y = Math.PI * 0.5;
    scene.add(cateringTruck);

    // 4.5m clearance safety ring around obstacle
    const safetyRing = new THREE.Mesh(
      new THREE.RingGeometry(4.4, 5.1, 32),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide, transparent: true, opacity: 0.72, depthWrite: false })
    );
    safetyRing.rotation.x = -Math.PI / 2;
    safetyRing.position.set(14, 0.16, 8.2);
    safetyRing.visible = false;
    scene.add(safetyRing);

    // Arrival service-road blocking vehicles (Mission 4)
    const arrivalVehicles: Record<string, { obj: THREE.Object3D; baseX: number; baseZ: number; clearX: number; clearZ: number }> = {};
    const mkArrVeh = (id: string, obj: THREE.Object3D, x: number, z: number, rotY: number, cx: number, cz: number) => {
      obj.position.set(x, 0, z);
      obj.rotation.y = rotY;
      obj.traverse((child) => {
        child.userData = { clickTag: `veh:${id}` };
      });
      scene.add(obj);
      clickables.push(obj);
      arrivalVehicles[id] = { obj, baseX: x, baseZ: z, clearX: cx, clearZ: cz };
    };
    mkArrVeh('arr_fuel', createFuelTanker(), 34, -18.5, Math.PI / 2, 6, -18.5);
    mkArrVeh('arr_catering', createCateringTruck(), 27, -20.5, Math.PI / 2, -2, -20.5);
    mkArrVeh('arr_tug', createBaggageTug(), 40, -17.8, -Math.PI / 2, 64, -18.5);

    // Articulated Parker-signalista (Marshaller)
    const marshaller = createMarshaller();
    marshaller.group.position.set(52, 0, 5);
    scene.add(marshaller.group);

    // General Aviation aircraft & clickable bay pads (Mission 5)
    const gaPadMeshes: Record<string, THREE.Mesh> = {};
    const gaJets: Record<string, THREE.Group> = {};
    Object.entries(GA_BAY_COORDS).forEach(([bayId, c]) => {
      const pad = new THREE.Mesh(
        new THREE.PlaneGeometry(6.8, 8.6),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.25,
          side: THREE.DoubleSide,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(c.x, 0.14, c.z);
      pad.userData = { clickTag: `ga:${bayId}` };
      scene.add(pad);
      gaPadMeshes[bayId] = pad;
      clickables.push(pad);

      // Put decorative GA jets on some outer bays so the GA apron looks alive
      const heavy = bayId === 'GA1' || bayId === 'GA3' || bayId === 'GA11';
      const jet = createBizJet(heavy, heavy ? 0x0b3b60 : 0x0f766e);
      jet.position.set(c.x, 0, c.z);
      jet.rotation.y = c.rotY;
      jet.visible = false;
      scene.add(jet);
      gaJets[bayId] = jet;
    });

    // Target G stand ring for GA mission
    const gaTargetRing = new THREE.Mesh(
      new THREE.RingGeometry(4.0, 5.2, 28),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false })
    );
    gaTargetRing.rotation.x = -Math.PI / 2;
    gaTargetRing.position.set(75, 0.18, 3.5);
    gaTargetRing.visible = false;
    scene.add(gaTargetRing);

    // Permanent 3D Jet Blast Deflectors on Stands 4, 5 & 6 (PRO.03.07 p.8)
    DEFLECTOR_STANDS.forEach((sid) => {
      const spec = MAIN_STANDS.find((s) => s.id === sid);
      if (!spec) return;
      const def = createJetBlastDeflector();
      def.position.set(spec.x, 0, -14.2);
      scene.add(def);
    });

    // Fuel Base (west perimeter) & Security Booth near Passage "E" (PRO.03.07 p.12)
    const fuelBase = createFuelBase();
    fuelBase.position.set(-100, 0, -32);
    scene.add(fuelBase);
    const labelFuelBase = createLabelSprite('BAZA GORIVA', '#0369A1', '#FFFFFF', 0.9);
    labelFuelBase.position.set(-100, 9.5, -32);
    scene.add(labelFuelBase);

    const securityBooth = createSecurityBooth();
    securityBooth.position.set(-86, 0, -29);
    scene.add(securityBooth);
    const labelSec = createLabelSprite('PROLAZ E', '#334155', '#FFFFFF', 0.85);
    labelSec.position.set(-86, 7.2, -29);
    scene.add(labelSec);

    // Animated evacuation highlight ring around Security Booth & Fuel Base
    const fuelBaseRing = new THREE.Mesh(
      new THREE.RingGeometry(7.2, 8.6, 28),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide, transparent: true, opacity: 0.78, depthWrite: false })
    );
    fuelBaseRing.rotation.x = -Math.PI / 2;
    fuelBaseRing.position.set(-100, 0.2, -32);
    fuelBaseRing.visible = false;
    scene.add(fuelBaseRing);

    const securityRing = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 5.4, 28),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide, transparent: true, opacity: 0.78, depthWrite: false })
    );
    securityRing.rotation.x = -Math.PI / 2;
    securityRing.position.set(-86, 0.2, -29);
    securityRing.visible = false;
    scene.add(securityRing);

    // Red octagonal STOP barrier behind Stand 7 (Engine Test mission)
    const stopBarrier = createStopBarrier();
    stopBarrier.position.set(-72, 0, -19.5);
    stopBarrier.visible = false;
    scene.add(stopBarrier);

    // 3D Code C Jet Blast Hazard Zone overlay + animated exhaust plumes
    const jetBlastHandle = createJetBlastHazardZones();
    jetBlastHandle.group.visible = false;
    scene.add(jetBlastHandle.group);

    // Dedicated Code C (A320/B737) TO/GA Takeoff-Power Corridor on Runway (z = 42)
    const TOGA_ORIGIN_X = 74;
    const TOGA_ORIGIN_Z = 42;
    const togaCorridor = createTogaBlastCorridor();
    togaCorridor.group.position.set(TOGA_ORIGIN_X, 0, TOGA_ORIGIN_Z);
    togaCorridor.group.visible = false;
    scene.add(togaCorridor.group);

    // Clickable TO/GA hazard subjects positioned at exact PRO.03.07 scaled distances
    const togaSelectionRing = new THREE.Mesh(
      new THREE.RingGeometry(3.2, 4.2, 24),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthWrite: false })
    );
    togaSelectionRing.rotation.x = -Math.PI / 2;
    togaSelectionRing.position.set(0, 0.25, 0);
    togaSelectionRing.visible = false;
    scene.add(togaSelectionRing);

    const togaObjects: Record<string, { obj: THREE.Object3D; baseX: number; baseZ: number; clearZ: number; rotY: number }> = {};
    const makeTogaObj = (id: string, obj: THREE.Object3D, x: number, z: number, clearZ: number, rotY: number) => {
      obj.position.set(x, 0, z);
      obj.rotation.y = rotY;
      obj.visible = false;
      obj.traverse((child) => {
        child.userData = { clickTag: `toga:${id}` };
      });
      scene.add(obj);
      clickables.push(obj);
      togaObjects[id] = { obj, baseX: x, baseZ: z, clearZ, rotY };
    };

    const togaMarsh = createMarshaller();
    makeTogaObj('marsh_intake', togaMarsh.group, TOGA_ORIGIN_X + 11 * TOGA_SCALE, TOGA_ORIGIN_Z, TOGA_ORIGIN_Z + 17, -Math.PI / 2);
    makeTogaObj('tug_side', createBaggageTug(), TOGA_ORIGIN_X + 2 * TOGA_SCALE, TOGA_ORIGIN_Z - 7.5 * TOGA_SCALE - 2.1, TOGA_ORIGIN_Z - 17, Math.PI / 2);
    makeTogaObj('tug_25m', createBaggageTug(), TOGA_ORIGIN_X - 25 * TOGA_SCALE, TOGA_ORIGIN_Z, TOGA_ORIGIN_Z + 17, Math.PI / 2);
    makeTogaObj('catering_80m', createCateringTruck(), TOGA_ORIGIN_X - 80 * TOGA_SCALE, TOGA_ORIGIN_Z, TOGA_ORIGIN_Z - 17, Math.PI / 2);
    makeTogaObj('container_135m', createFuelTanker(), TOGA_ORIGIN_X - 135 * TOGA_SCALE, TOGA_ORIGIN_Z, TOGA_ORIGIN_Z + 17, Math.PI / 2);
    makeTogaObj('followme_195m', createFollowMeCar(checkeredTex).group, TOGA_ORIGIN_X - 195 * TOGA_SCALE, TOGA_ORIGIN_Z, TOGA_ORIGIN_Z, Math.PI / 2);

    // Hot Spot HS1 Junction Overlay & GA conflicting business jet (Mission 09)
    const hs1Overlay = createHotSpotOverlay();
    hs1Overlay.group.position.set(62, 0, 27);
    hs1Overlay.group.visible = false;
    scene.add(hs1Overlay.group);

    const bizJetHs1 = createBizJet(false, 0x0b3b60);
    bizJetHs1.position.set(77, 0, 12);
    bizJetHs1.rotation.y = -Math.PI * 0.72;
    bizJetHs1.visible = false;
    scene.add(bizJetHs1);

    // Animated Passenger Column + Stewardess (Mission 10: PRO.03.07 §5.3)
    const paxColumn = createPassengerColumn();
    paxColumn.group.position.set(-8, 0, -19.5);
    paxColumn.group.visible = false;
    scene.add(paxColumn.group);

    // Interactive 3D Apron Heatmap Overlay (Jet Blast & FOD hazard zones)
    const heatmapHandle = createApronHeatmapHandle(maxAniso);
    scene.add(heatmapHandle.mesh);

    // Animated Terminal 1 / Terminal 2 -> Service Road -> Aircraft Stand walkway ribbon
    const paxWalkway = createPassengerWalkwayHandle(maxAniso);
    scene.add(paxWalkway.group);
    let paxRouteProgress = 0.35;

    // Pre-compile shaders on GPU for instant first frame
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting pointer handler (supports tap + mouse click, ignores orbit drag)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 10) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickables, true);
      for (const hit of hits) {
        let obj: THREE.Object3D | null = hit.object;
        while (obj) {
          if (obj.userData && typeof obj.userData.clickTag === 'string') {
            if (obj.visible) {
              stateRef.current.onObjectClicked?.(obj.userData.clickTag);
              return;
            }
          }
          obj = obj.parent;
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Keyboard controls for Free Drive
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // ResizeObserver for crisp mobile/desktop responsiveness
    const ro = new ResizeObserver(() => {
      const w = container.clientWidth || 390;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // Animation loop state
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastZoneText = '';
    const driveState = { x: 0, z: -19, yaw: Math.PI / 2, speed: 0 };
    const rollingOffset = { value: 0 };

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const _bgColor = new THREE.Color(0xcde4f7);
    const _fogColor = new THREE.Color(0xcde4f7);
    const _sunColor = new THREE.Color(0xfff1d6);
    const _hemiSky = new THREE.Color(0xcbe8ff);
    const _hemiGround = new THREE.Color(0x6b7c5e);

    function applyAtmosphere(mode: 'day' | 'golden', weather: WeatherMode): number {
      const fog = scene.fog as THREE.Fog;
      let beaconMult = 1.0;

      if (weather === 'rain') {
        _bgColor.set(mode === 'golden' ? 0x6b7888 : 0x7d92a6);
        _fogColor.set(mode === 'golden' ? 0x6b7888 : 0x7d92a6);
        fog.near = 85;
        fog.far = 225;
        _sunColor.set(mode === 'golden' ? 0xcbd5e1 : 0xe2e8f0);
        sunLight.intensity = 1.05;
        sunLight.position.set(-55, 80, 45);
        _hemiSky.set(0x94a3b8);
        _hemiGround.set(0x334155);
        hemi.intensity = 0.95;
        groundMat.roughness = 0.34;
        groundMat.metalness = 0.22;
        renderer.toneMappingExposure = 1.02;
        rainLines.visible = true;
        rainMat.opacity = 0.52;
        beaconMult = 1.45;
      } else if (weather === 'fog') {
        _bgColor.set(mode === 'golden' ? 0xe5dcd0 : 0xdbe4ec);
        _fogColor.set(mode === 'golden' ? 0xe5dcd0 : 0xdbe4ec);
        fog.near = 28;
        fog.far = 122;
        _sunColor.set(mode === 'golden' ? 0xfde6c4 : 0xf1f5f9);
        sunLight.intensity = 0.85;
        sunLight.position.set(-60, 75, 50);
        _hemiSky.set(0xe2e8f0);
        _hemiGround.set(0x64748b);
        hemi.intensity = 1.18;
        groundMat.roughness = 0.78;
        groundMat.metalness = 0.05;
        renderer.toneMappingExposure = 1.04;
        rainLines.visible = false;
        beaconMult = 1.55;
      } else if (weather === 'low_vis') {
        _bgColor.set(mode === 'golden' ? 0x7e8a98 : 0x8ea0b2);
        _fogColor.set(mode === 'golden' ? 0x7e8a98 : 0x8ea0b2);
        fog.near = 18;
        fog.far = 82;
        _sunColor.set(0xcbd5e1);
        sunLight.intensity = 0.65;
        sunLight.position.set(-50, 60, 40);
        _hemiSky.set(0x94a3b8);
        _hemiGround.set(0x334155);
        hemi.intensity = 0.88;
        groundMat.roughness = 0.56;
        groundMat.metalness = 0.12;
        renderer.toneMappingExposure = 0.96;
        rainLines.visible = true;
        rainMat.opacity = 0.24;
        beaconMult = 2.05;
      } else if (mode === 'golden') {
        _bgColor.set(0xf2c69c);
        _fogColor.set(0xf2c69c);
        fog.near = 145;
        fog.far = 390;
        _sunColor.set(0xffbe7b);
        sunLight.intensity = 1.9;
        sunLight.position.set(-115, 38, 45);
        _hemiSky.set(0xffd7b0);
        _hemiGround.set(0x475569);
        hemi.intensity = 0.72;
        groundMat.roughness = 0.9;
        groundMat.metalness = 0.03;
        renderer.toneMappingExposure = 1.08;
        rainLines.visible = false;
      } else {
        _bgColor.set(0xcde4f7);
        _fogColor.set(0xcde4f7);
        fog.near = 155;
        fog.far = 420;
        _sunColor.set(0xfff1d6);
        sunLight.intensity = 2.05;
        sunLight.position.set(-70, 95, 55);
        _hemiSky.set(0xcbe8ff);
        _hemiGround.set(0x6b7c5e);
        hemi.intensity = 0.95;
        groundMat.roughness = 0.92;
        groundMat.metalness = 0.02;
        renderer.toneMappingExposure = 1.08;
        rainLines.visible = false;
      }

      if (scene.background instanceof THREE.Color) {
        scene.background.copy(_bgColor);
      } else {
        scene.background = _bgColor.clone();
      }
      fog.color.copy(_fogColor);
      sunLight.color.copy(_sunColor);
      hemi.color.copy(_hemiSky);
      hemi.groundColor.copy(_hemiGround);
      return beaconMult;
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const s = stateRef.current;
      const weather: WeatherMode = s.weatherMode ?? 'clear';
      const parkingMode: ParkingMode = s.parkingMode ?? 'angled_45';
      const beaconMult = applyAtmosphere(s.lightingMode, weather);

      // Animate falling rain / drizzle streaks when active
      if (rainLines.visible) {
        const arr = rainAttr.array as Float32Array;
        const speedFactor = weather === 'rain' ? 1.0 : 0.42;
        for (let i = 0; i < RAIN_COUNT; i++) {
          const base = i * 6;
          const dy = rainSpeeds[i] * speedFactor * dt;
          const dx = 7.5 * speedFactor * dt;
          arr[base] += dx;
          arr[base + 1] -= dy;
          arr[base + 3] += dx;
          arr[base + 4] -= dy;
          if (arr[base + 1] < 0) {
            const len = 1.9 + (i % 5) * 0.28;
            const nx = ((i * 37.3 + elapsed * 13) % 260) - 130;
            arr[base] = nx;
            arr[base + 1] = 56;
            arr[base + 3] = nx + 0.55;
            arr[base + 4] = 56 - len;
          }
        }
        rainAttr.needsUpdate = true;
      }

      // Smoothly orient parked aircraft between 45° (nose toward RWY/TWY) and standard (facing terminal)
      const targetParkYaw = parkingMode === 'angled_45' ? Math.PI / 4 : Math.PI;
      parking45Guides.visible = parkingMode === 'angled_45';
      Object.values(parkedAirliners).forEach((ac, idx) => {
        ac.group.rotation.y = THREE.MathUtils.damp(ac.group.rotation.y, targetParkYaw, 5.0, dt);
        const b = (0.3 + Math.pow(Math.sin(elapsed * 5 + idx), 4) * 1.6) * beaconMult;
        (ac.beacon.material as THREE.MeshStandardMaterial).emissiveIntensity = b;
      });

      // Beacon pulses
      const beaconGlow = (0.4 + Math.pow(Math.sin(elapsed * 7), 4) * 2.2) * beaconMult;
      (followMe.lightbar.material as THREE.MeshStandardMaterial).emissiveIntensity = (0.5 + beaconGlow * 0.55);
      (heroJet.beacon.material as THREE.MeshStandardMaterial).emissiveIntensity = beaconGlow;

      // Reset mode-specific visibility before applying active mode rules
      Object.values(zoneOverlays).forEach((m) => {
        m.visible = s.mode === 'zones';
      });
      Object.values(standPads).forEach((m) => {
        (m.material as THREE.MeshBasicMaterial).opacity = 0;
        m.visible = s.mode === 'marshalling' || s.mode === 'jet_blast';
      });
      Object.values(gaPadMeshes).forEach((m) => {
        m.visible = s.mode === 'ga_combined';
      });
      Object.values(gaJets).forEach((g) => {
        g.visible = s.mode === 'ga_combined';
      });
      gaTargetRing.visible = s.mode === 'ga_combined';
      fuelTanker.visible = s.mode === 'departure_obstacle' || s.mode === 'hero' || s.mode === 'free_drive' || s.mode === 'jet_blast';
      cateringTruck.visible = s.mode === 'departure_obstacle' || s.mode === 'free_drive';
      safetyRing.visible = false;
      jetBlastHandle.group.visible = false;
      togaCorridor.group.visible = s.mode === 'toga_blast';
      togaSelectionRing.visible = false;
      Object.values(togaObjects).forEach((t) => {
        t.obj.visible = s.mode === 'toga_blast';
      });
      // Sync localized Fire Station floating label
      const isEnLang = s.language === 'en';
      labelFireCg.visible = !isEnLang;
      labelFireEn.visible = isEnLang;

      stopBarrier.visible = false;
      fuelBaseRing.visible = false;
      securityRing.visible = false;
      hs1Overlay.group.visible = s.mode === 'hs1_hotspot';
      bizJetHs1.visible = s.mode === 'hs1_hotspot';
      paxColumn.group.visible = s.mode === 'passenger_blast';

      // Update interactive 3D Jet Blast / FOD heatmap overlay
      const activeHeatmap: HeatmapMode = s.heatmapMode ?? 'off';
      heatmapHandle.update(activeHeatmap, parkingMode, s.language ?? 'cg');

      // Update realistic Terminal 1 / Terminal 2 -> Service Road -> Stand passenger walkway
      const activePaxTerminal: PaxTerminalId = s.paxTerminal ?? 'T1';
      const activePaxStand: string = s.paxTargetStand ?? '2';
      const isArrivalPax = s.mode === 'passenger_blast' && (s.paxScenarioId ?? 'pax_arrival') === 'pax_arrival';
      const paxWaypoints = buildPassengerWalkway(activePaxTerminal, activePaxStand, isArrivalPax);
      const showWalkway = s.mode === 'passenger_blast' || Boolean(s.showPaxRoute);
      paxWalkway.updateRoute(paxWaypoints, showWalkway);
      paxWalkway.tick(elapsed, s.mode === 'passenger_blast' && Boolean(s.paxHalted));

      Object.values(arrivalVehicles).forEach((v) => {
        v.obj.visible = s.mode === 'arrival_road';
      });
      marshaller.group.visible =
        s.mode === 'marshalling' || s.mode === 'departure_obstacle' || s.mode === 'hero' || s.mode === 'passenger_blast';
      heroJet.group.visible = s.mode !== 'zones';

      // Default parked airliner visibility
      Object.entries(parkedAirliners).forEach(([id, ac]) => {
        ac.group.visible = true;
        if (s.mode === 'arrival_road' && id === s.arrivalStand) {
          ac.group.visible = false;
        }
        if (s.mode === 'departure_obstacle' && id === '6') {
          ac.group.visible = false;
        }
        if (s.mode === 'marshalling' && id === s.departingStand) {
          ac.group.visible = false;
        }
        if (s.mode === 'jet_blast' && id === (s.jetBlastFocusStand ?? '2')) {
          ac.group.visible = false;
        }
      });

      // Mode behaviors
      if (s.mode === 'hero') {
        // Gentle scenic taxiing along Stand Taxilane
        const tx = -65 + ((elapsed * 5.2) % 120);
        heroJet.group.position.set(tx, 0, 12.5);
        heroJet.group.rotation.y = Math.PI / 2;

        followMe.group.position.set(tx + 14, 0, 12.5);
        followMe.group.rotation.y = Math.PI / 2;

        fuelTanker.position.set(14, 0, -18.5);
        fuelTanker.rotation.y = Math.PI / 2;

        marshaller.group.position.set(52, 0, 5.5);
        marshaller.group.rotation.y = 0;
        updateMarshallerPose(marshaller, 'right_turn', elapsed);

        // Slow cinematic orbit
        const angle = Math.sin(elapsed * 0.14) * 0.42;
        _camGoal.set(Math.sin(angle) * 86 + 6, 38, Math.cos(angle) * 78);
        _targetPos.set(4, 2, -2);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 1.8, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 1.8, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 1.8, dt);
        controls.target.lerp(_targetPos, 1 - Math.exp(-2 * dt));
      } else if (s.mode === 'zones') {
        Object.entries(zoneOverlays).forEach(([zid, mesh]) => {
          const mat = mesh.material as THREE.MeshBasicMaterial;
          const isActive = s.activeZoneId === zid;
          const isRev = Boolean(s.revealedZones?.[zid]);
          if (isActive) {
            mat.opacity = 0.56 + Math.sin(elapsed * 5) * 0.16;
          } else if (isRev) {
            mat.opacity = 0.48;
          } else {
            mat.opacity = 0.24;
          }
        });
        followMe.group.position.set(-20, 0, -19.5);
        followMe.group.rotation.y = Math.PI / 2;
      } else if (s.mode === 'departure_obstacle') {
        const step = s.obstacleStep ?? 'fuel_assess';
        const isFuelPhase = step.startsWith('fuel_');
        fuelTanker.visible = isFuelPhase;
        cateringTruck.visible = !isFuelPhase;
        fuelTanker.position.set(14, 0, 8.2);
        fuelTanker.rotation.y = Math.PI * 0.48;

        if (step === 'catering_go') {
          cateringTruck.position.x = THREE.MathUtils.damp(cateringTruck.position.x, 18, 2.2, dt);
          cateringTruck.position.z = THREE.MathUtils.damp(cateringTruck.position.z, -18.5, 2.2, dt);
        } else {
          cateringTruck.position.set(18, 0, 12.2);
        }

        // Safety 4.5m ring around fuel tanker
        if (isFuelPhase) {
          safetyRing.visible = true;
          safetyRing.position.set(14, 0.18, 8.2);
          (safetyRing.material as THREE.MeshBasicMaterial).color.set(
            step === 'fuel_marshal' || step === 'fuel_go' ? 0x22c55e : 0xfacc15
          );
        }

        // Marshaller position for fuel phase
        marshaller.group.visible = step === 'fuel_marshal' || step === 'fuel_go';
        marshaller.group.position.set(14, 0, 11.4);
        marshaller.group.rotation.y = -Math.PI * 0.15;
        updateMarshallerPose(marshaller, step === 'fuel_go' ? 'right_turn' : 'idle', elapsed);

        // Departing A320 from Stand 6 towards TWY B
        const targetX = step === 'fuel_go' || step === 'catering_go' ? 38 : -53;
        const targetZ = step === 'fuel_go' || step === 'catering_go' ? 12.5 : -2;
        heroJet.group.position.x = THREE.MathUtils.damp(heroJet.group.position.x, targetX, 0.9, dt);
        heroJet.group.position.z = THREE.MathUtils.damp(heroJet.group.position.z, targetZ, 1.3, dt);
        heroJet.group.rotation.y = Math.PI / 2;

        followMe.group.position.set(4, 0, 14.5);
        followMe.group.rotation.y = Math.PI / 2;
      } else if (s.mode === 'marshalling') {
        const depStandSpec = MAIN_STANDS.find((st) => st.id === (s.departingStand ?? '2'))!;
        const isGoingB = (s.targetTwy ?? 'B') === 'B';

        if (!s.aircraftRolling) {
          rollingOffset.value = 0;
        } else if (!s.aircraftEmergencyStop) {
          rollingOffset.value = Math.min(1, rollingOffset.value + dt * 0.25);
        }

        // Curve slightly out from stand into right turn toward TWY A or B
        const p = rollingOffset.value;
        const dir = isGoingB ? 1 : -1;
        heroJet.group.position.set(
          depStandSpec.x + dir * p * p * 16,
          0,
          depStandSpec.z - 2.5 + p * 14
        );
        heroJet.group.rotation.y = Math.PI - dir * p * 1.1;

        // Highlight clickable adjacent stands
        MAIN_STANDS.forEach((st) => {
          const pad = standPads[st.id];
          if (!pad) return;
          const mat = pad.material as THREE.MeshBasicMaterial;
          if (st.id === s.marshallerStand) {
            mat.color.set(0x22c55e);
            mat.opacity = 0.8;
          } else if (st.id === s.departingStand) {
            mat.color.set(0xfacc15);
            mat.opacity = 0.55;
          } else {
            mat.color.set(0x38bdf8);
            mat.opacity = 0.28 + Math.sin(elapsed * 4) * 0.08;
          }
        });

        // Show marshaller on chosen stand
        if (s.marshallerStand) {
          const mSpec = MAIN_STANDS.find((st) => st.id === s.marshallerStand);
          if (mSpec) {
            marshaller.group.visible = true;
            marshaller.group.position.set(mSpec.x, 0, mSpec.z + 4.8);
            marshaller.group.rotation.y = 0; // Facing camera/pilot clearly
            updateMarshallerPose(marshaller, s.marshallerPose ?? 'idle', elapsed);
          }
        } else {
          marshaller.group.visible = false;
        }

        followMe.group.position.set(depStandSpec.x + dir * 24, 0, 15);
        followMe.group.rotation.y = Math.PI / 2;
      } else if (s.mode === 'arrival_road') {
        const arrSpec = MAIN_STANDS.find((st) => st.id === (s.arrivalStand ?? '2'))!;
        const cleared = s.clearedVehicleIds ?? [];
        const p = s.arrivalProgress ?? 0;

        // Animate arriving A320 from Stand Taxilane into Stand 1/2/3
        const zGoal = THREE.MathUtils.lerp(13, arrSpec.z - 2.5, p);
        heroJet.group.position.set(arrSpec.x, 0, zGoal);
        heroJet.group.rotation.y = Math.PI;

        // Smoothly drive cleared vehicles off the red-hatched Service Road
        Object.entries(arrivalVehicles).forEach(([vid, v]) => {
          const isCleared = cleared.includes(vid);
          const gx = isCleared ? v.clearX : v.baseX;
          const gz = isCleared ? v.clearZ : v.baseZ;
          v.obj.position.x = THREE.MathUtils.damp(v.obj.position.x, gx, 2.4, dt);
          v.obj.position.z = THREE.MathUtils.damp(v.obj.position.z, gz, 2.4, dt);
        });

        followMe.group.position.set(arrSpec.x - 10, 0, 9.5);
        followMe.group.rotation.y = -Math.PI / 2;
      } else if (s.mode === 'ga_combined') {
        const tgt = G_STAND_COORDS[s.gaTargetStand ?? 'G1'];
        gaTargetRing.position.set(tgt.x, 0.2, tgt.z);

        Object.entries(gaPadMeshes).forEach(([bayId, mesh]) => {
          const mat = mesh.material as THREE.MeshBasicMaterial;
          if (s.gaWrongBays?.includes(bayId)) {
            mat.color.set(0xef4444);
            mat.opacity = 0.72;
          } else if (s.gaCorrectBays?.includes(bayId)) {
            mat.color.set(0x22c55e);
            mat.opacity = 0.68;
          } else if (s.gaSelectedBays?.includes(bayId)) {
            mat.color.set(0x2563eb);
            mat.opacity = 0.62;
          } else {
            mat.color.set(0x38bdf8);
            mat.opacity = 0.22;
          }
        });

        // Show target small jet approaching G stand
        heroJet.group.visible = false;
        followMe.group.position.set(62, 0, 14);
        followMe.group.rotation.y = Math.PI / 2;
      } else if (s.mode === 'free_drive') {
        // Combine keyboard + mobile touch joystick/buttons
        let fwd = s.driveInputRef?.current.forward ?? 0;
        let turn = s.driveInputRef?.current.turn ?? 0;
        if (keys['KeyW'] || keys['ArrowUp']) fwd += 1;
        if (keys['KeyS'] || keys['ArrowDown']) fwd -= 1;
        if (keys['KeyA'] || keys['ArrowLeft']) turn += 1;
        if (keys['KeyD'] || keys['ArrowRight']) turn -= 1;
        fwd = THREE.MathUtils.clamp(fwd, -1, 1);
        turn = THREE.MathUtils.clamp(turn, -1, 1);

        const targetSpeed = fwd * 18;
        driveState.speed = THREE.MathUtils.damp(driveState.speed, targetSpeed, 5, dt);
        if (Math.abs(driveState.speed) > 0.3 || Math.abs(turn) > 0.1) {
          driveState.yaw += turn * 1.9 * dt * (driveState.speed >= -0.2 ? 1 : -1);
        }
        driveState.x = THREE.MathUtils.clamp(driveState.x + Math.sin(driveState.yaw) * driveState.speed * dt, -110, 114);
        driveState.z = THREE.MathUtils.clamp(driveState.z + Math.cos(driveState.yaw) * driveState.speed * dt, -23.5, 56);

        followMe.group.position.set(driveState.x, 0, driveState.z);
        followMe.group.rotation.y = driveState.yaw;

        // Smooth chase camera when in chase preset
        if (s.cameraPreset === 'chase') {
          _camGoal.set(
            driveState.x - Math.sin(driveState.yaw) * 18,
            11.5,
            driveState.z - Math.cos(driveState.yaw) * 18
          );
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 4, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 4, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 4, dt);
          _vec3.set(driveState.x, 1.5, driveState.z);
          controls.target.lerp(_vec3, 1 - Math.exp(-6 * dt));
        }

        const zInfo = detectZoneAt(driveState.x, driveState.z, s.language ?? 'cg');
        const zoneKey = `${s.language ?? 'cg'}:${zInfo.name}`;
        if (zoneKey !== lastZoneText) {
          lastZoneText = zoneKey;
          s.onZoneChanged?.(zInfo.name, zInfo.authority);
        }

        // Ambient taxiing jet
        heroJet.group.position.set(-55 + ((elapsed * 4.5) % 105), 0, 12.5);
        heroJet.group.rotation.y = Math.PI / 2;

        if (s.jetBlastShowOverlay) {
          jetBlastHandle.group.visible = true;
          jetBlastHandle.group.position.set(heroJet.group.position.x, 0, heroJet.group.position.z);
          jetBlastHandle.group.rotation.y = Math.PI / 2;
          jetBlastHandle.plumes.forEach((p) => {
            const cycle = (elapsed * 1.4 + (p.userData.offset as number)) % 1;
            p.position.z = (p.userData.baseZ as number) - cycle * 15;
            p.scale.setScalar(0.8 + cycle * 0.9);
          });
        }
      } else if (s.mode === 'jet_blast') {
        const focusId = s.jetBlastFocusStand ?? '2';
        const st = MAIN_STANDS.find((item) => item.id === focusId) ?? MAIN_STANDS[6];
        const jbYaw = parkingMode === 'angled_45' ? Math.PI / 4 : 0;
        heroJet.group.position.set(st.x, 0, st.z - 2.5);
        heroJet.group.rotation.y = jbYaw;

        // Show deflector vs no-deflector rings across Stands 1..7
        MAIN_STANDS.forEach((item) => {
          const pad = standPads[item.id];
          if (!pad) return;
          const mat = pad.material as THREE.MeshBasicMaterial;
          if (DEFLECTOR_STANDS.includes(item.id)) {
            mat.color.set(0x22c55e);
            mat.opacity = 0.65;
          } else {
            mat.color.set(0xef4444);
            mat.opacity = 0.55 + Math.sin(elapsed * 4) * 0.14;
          }
        });

        // Show Code C Jet Blast Hazard Zone behind focus aircraft
        jetBlastHandle.group.visible = true;
        jetBlastHandle.group.position.set(st.x, 0, st.z - 2.5);
        jetBlastHandle.group.rotation.y = jbYaw;
        jetBlastHandle.plumes.forEach((p) => {
          const cycle = (elapsed * 1.7 + (p.userData.offset as number)) % 1;
          p.position.z = (p.userData.baseZ as number) - cycle * 15;
          p.scale.setScalar(0.85 + cycle * 1.0);
        });

        // Fuel tanker parked near adjacent stand to illustrate refueling ban warning
        fuelTanker.position.set(Math.min(52, st.x + 15), 0, -10.5);
        fuelTanker.rotation.y = Math.PI / 2;

        followMe.group.position.set(st.x - 14, 0, 14);
        followMe.group.rotation.y = Math.PI / 2;
      } else if (s.mode === 'engine_test') {
        const done = s.engineTestStepsDone ?? [];
        const testActive = Boolean(s.engineTestActive);
        // Position test aircraft on Stand 7 ONLY (per PRO.03.07 section 5.6)
        heroJet.group.position.set(-72, 0, -3.5);
        heroJet.group.rotation.y = 0; // Nose facing south (+Z), high-power blast north (-Z) across Service Road!

        stopBarrier.visible = done.includes('stop_sign');
        fuelBaseRing.visible = done.includes('fuel_base');
        securityRing.visible = done.includes('security_evac');

        jetBlastHandle.group.visible = true;
        jetBlastHandle.group.position.set(-72, 0, -3.5);
        jetBlastHandle.group.rotation.y = 0;
        const speedMult = testActive ? 3.2 : 1.0;
        jetBlastHandle.plumes.forEach((p) => {
          const cycle = (elapsed * speedMult + (p.userData.offset as number)) % 1;
          p.position.z = (p.userData.baseZ as number) - cycle * (testActive ? 22 : 12);
          p.scale.setScalar(0.9 + cycle * (testActive ? 1.5 : 0.7));
        });

        followMe.group.position.set(-58, 0, 13.5);
        followMe.group.rotation.y = -Math.PI / 2;
      } else if (s.mode === 'toga_blast') {
        const throttle = s.togaThrottle ?? 'idle';
        const reachM = throttle === 'toga' ? 180 : throttle === 'half' ? 95 : 38;
        const speedMult = throttle === 'toga' ? 3.8 : throttle === 'half' ? 2.1 : 1.0;
        const blastTest = Boolean(s.togaBlastTestActive);
        const cleared = s.togaClearedIds ?? [];

        // Code C aircraft positioned on runway heading EAST (+X), exhaust sweeping WEST (-X)
        heroJet.group.position.set(TOGA_ORIGIN_X, 0, TOGA_ORIGIN_Z);
        heroJet.group.rotation.y = Math.PI / 2;
        if (blastTest && throttle === 'toga') {
          heroJet.group.position.y = Math.sin(elapsed * 40) * 0.08;
        }
        followMe.group.visible = false;

        // Emphasize TO/GA band strongly as throttle rises
        const togaMat = togaCorridor.togaBand.material as THREE.MeshBasicMaterial;
        togaMat.opacity = throttle === 'toga' ? 0.56 + Math.sin(elapsed * 8) * 0.08 : throttle === 'half' ? 0.34 : 0.16;

        // Slide live blast reach bar smoothly
        const goalReachX = -reachM * TOGA_SCALE;
        togaCorridor.reachBar.position.x = THREE.MathUtils.damp(togaCorridor.reachBar.position.x, goalReachX, 3.6, dt);

        // Animate dual-engine exhaust cones along -X scaled to active throttle reach
        const maxPlumeU = reachM * TOGA_SCALE * 0.92;
        togaCorridor.plumes.forEach((p) => {
          const cycle = (elapsed * speedMult + (p.userData.offset as number)) % 1;
          p.position.x = -3 - cycle * maxPlumeU;
          p.scale.setScalar(0.8 + cycle * (throttle === 'toga' ? 2.4 : throttle === 'half' ? 1.5 : 0.85));
        });
        togaCorridor.shockRings.forEach((r) => {
          const cycle = (elapsed * (speedMult * 0.82) + (r.userData.offset as number)) % 1;
          r.position.x = -3 - cycle * maxPlumeU;
          r.scale.setScalar(0.75 + cycle * (throttle === 'toga' ? 3.1 : 1.7));
          r.visible = throttle !== 'idle' || cycle < 0.7;
        });

        // Position & animate interactive hazard objects
        updateMarshallerPose(togaMarsh, cleared.includes('marsh_intake') ? 'idle' : 'stop', elapsed);
        TOGA_HAZARD_SUBJECTS.forEach((sub) => {
          const item = togaObjects[sub.id];
          if (!item) return;
          const isCleared = cleared.includes(sub.id);
          const inActiveBlast =
            !isCleared &&
            sub.mustClearForToga &&
            ((sub.distanceM >= 0 && sub.distanceM <= reachM) || sub.distanceM < 0);

          let targetX = item.baseX;
          let targetZ = isCleared ? item.clearZ : item.baseZ;
          if (blastTest && inActiveBlast && throttle === 'toga') {
            // Physically rattle & push unsecured hazard items backward along -X
            targetX = item.baseX + (sub.distanceM >= 0 ? -4.5 : 1.8) + Math.sin(elapsed * 42 + sub.distanceM) * 0.7;
            targetZ = item.baseZ + Math.cos(elapsed * 34 + sub.distanceM) * 0.55;
          }
          item.obj.position.x = THREE.MathUtils.damp(item.obj.position.x, targetX, isCleared ? 2.6 : 5.5, dt);
          item.obj.position.z = THREE.MathUtils.damp(item.obj.position.z, targetZ, 2.8, dt);

          if (s.togaSelectedId === sub.id) {
            togaSelectionRing.visible = true;
            togaSelectionRing.position.set(item.obj.position.x, 0.25, item.obj.position.z);
            togaSelectionRing.scale.setScalar(1 + Math.sin(elapsed * 6) * 0.08);
          }
        });
      } else if (s.mode === 'hs1_hotspot') {
        const scenario = s.hs1ScenarioId ?? 'hs1_clearance';
        const cleared = Boolean(s.hs1Cleared);
        const ringMat = hs1Overlay.ring.material as THREE.MeshBasicMaterial;
        ringMat.opacity = 0.72 + Math.sin(elapsed * 4.5) * 0.18;
        const barMat = hs1Overlay.atcBar.material as THREE.MeshBasicMaterial;
        barMat.color.set(cleared ? 0x22c55e : 0xf97316);

        // Main jet approaching HS1 from Stand 1 / TWY B
        if (scenario === 'hs1_wingspan') {
          heroJet.group.scale.setScalar(0.41); // Visually larger >36m aircraft (B757)
        } else {
          heroJet.group.scale.setScalar(0.36);
        }
        const jetTargetX = cleared && scenario !== 'hs1_wingspan' ? 62 : 48;
        const jetTargetZ = cleared && scenario !== 'hs1_wingspan' ? 28 : 13.5;
        const jetTargetYaw = cleared && scenario !== 'hs1_wingspan' ? Math.PI * 0.15 : Math.PI * 0.48;
        heroJet.group.position.x = THREE.MathUtils.damp(heroJet.group.position.x, jetTargetX, 1.8, dt);
        heroJet.group.position.z = THREE.MathUtils.damp(heroJet.group.position.z, jetTargetZ, 1.8, dt);
        heroJet.group.rotation.y = THREE.MathUtils.damp(heroJet.group.rotation.y, jetTargetYaw, 2.5, dt);

        // Conflicting GA business jet exiting GA apron toward HS1
        const bizActive = scenario === 'hs1_conflict';
        bizJetHs1.visible = bizActive;
        const bizX = cleared ? 65.5 : 75;
        const bizZ = cleared ? 20 : 12;
        bizJetHs1.position.x = THREE.MathUtils.damp(bizJetHs1.position.x, bizX, 1.6, dt);
        bizJetHs1.position.z = THREE.MathUtils.damp(bizJetHs1.position.z, bizZ, 1.6, dt);
        bizJetHs1.rotation.y = -Math.PI * 0.65;

        followMe.group.position.set(52, 0, 17);
        followMe.group.rotation.y = Math.PI * 0.45;
      } else if (s.mode === 'passenger_blast') {
        heroJet.group.scale.setScalar(0.36);
        const scenario = s.paxScenarioId ?? 'pax_arrival';
        const halted = Boolean(s.paxHalted);
        const clear = Boolean(s.paxClear);

        // Fuel tanker shown during forward-stairs + refueling halt scenario
        fuelTanker.visible = scenario === 'pax_beacon';
        fuelTanker.position.set(22, 0, -9);
        fuelTanker.rotation.y = Math.PI * 0.5;

        // Position hero aircraft with glowing anti-collision beacon & jet blast zone
        let jetX = 16;
        let jetZ = -2.5;
        let jetYaw = parkingMode === 'angled_45' ? Math.PI / 4 : Math.PI;
        if (scenario === 'pax_arrival') {
          jetX = 16;
          jetZ = clear ? -2.5 : halted ? 9.5 : 6.5;
          jetYaw = Math.PI;
        } else if (scenario === 'pax_departure') {
          jetX = 34;
          jetZ = -2.5;
          jetYaw = parkingMode === 'angled_45' ? Math.PI / 4 : Math.PI;
        } else {
          jetX = 16;
          jetZ = clear ? 11.5 : 4.5;
          jetYaw = Math.PI;
        }
        heroJet.group.position.x = THREE.MathUtils.damp(heroJet.group.position.x, jetX, 1.9, dt);
        heroJet.group.position.z = THREE.MathUtils.damp(heroJet.group.position.z, jetZ, 1.9, dt);
        heroJet.group.rotation.y = THREE.MathUtils.damp(heroJet.group.rotation.y, jetYaw, 2.4, dt);

        // Strong anti-collision beacon & active jet blast overlay
        (heroJet.beacon.material as THREE.MeshStandardMaterial).emissiveIntensity =
          (0.8 + Math.pow(Math.sin(elapsed * 9), 4) * 3.0) * beaconMult;
        jetBlastHandle.group.visible = true;
        jetBlastHandle.group.position.set(heroJet.group.position.x, 0, heroJet.group.position.z);
        jetBlastHandle.group.rotation.y = heroJet.group.rotation.y;
        const plumeSpeed = scenario === 'pax_departure' && !halted ? 1.8 : 1.1;
        jetBlastHandle.plumes.forEach((p) => {
          const cycle = (elapsed * plumeSpeed + (p.userData.offset as number)) % 1;
          p.position.z = (p.userData.baseZ as number) - cycle * 12;
          p.scale.setScalar(0.8 + cycle * 0.9);
        });

        // Animate passenger column walking along the realistic Terminal 1/2 -> Service Road -> Stand route
        if (!halted) {
          paxRouteProgress = clear
            ? Math.min(1, paxRouteProgress + dt * 0.24)
            : (paxRouteProgress + dt * 0.11) % 1;
        }
        const sample = sampleWalkwayPath(paxWaypoints, paxRouteProgress);
        paxColumn.group.position.x = THREE.MathUtils.damp(paxColumn.group.position.x, sample.x, 5.5, dt);
        paxColumn.group.position.z = THREE.MathUtils.damp(paxColumn.group.position.z, sample.z, 5.5, dt);
        // Smooth shortest-angle heading alignment along service road & stand turns
        let deltaYaw = sample.yaw - paxColumn.group.rotation.y;
        while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
        while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
        paxColumn.group.rotation.y += deltaYaw * (1 - Math.exp(-7 * dt));
        updatePassengerColumn(paxColumn, !halted, halted, elapsed);

        // Wing-walker / FOLLOW ME marshaller halting aircraft if passengers are in front/adjacent
        const targetSpec = MAIN_STANDS.find((st) => st.id === activePaxStand);
        const mX = targetSpec ? targetSpec.x : 16;
        marshaller.group.position.set(mX, 0, 12.5);
        marshaller.group.rotation.y = 0;
        updateMarshallerPose(marshaller, halted || scenario === 'pax_beacon' ? 'stop' : 'idle', elapsed);
        followMe.group.position.set(mX - 10, 0, 14);
        followMe.group.rotation.y = Math.PI / 2;
      }

      // Restore heroJet scale outside HS1 wingspan scenario
      if (s.mode !== 'hs1_hotspot') {
        heroJet.group.scale.setScalar(0.36);
      }

      // Smooth scripted camera preset transitions (canceled on user orbit drag)
      if (s.mode !== 'hero' && cameraLerpingRef.current) {
        if (s.cameraPreset === 'top') {
          _camGoal.set(s.mode === 'ga_combined' ? 91 : 0, 108, 6);
          _targetPos.set(s.mode === 'ga_combined' ? 91 : 0, 0, 0);
        } else if (s.cameraPreset === 'tower') {
          _camGoal.set(22, 26, -30);
          _targetPos.set(s.mode === 'ga_combined' ? 91 : 12, 0, 6);
        } else if (s.mode === 'ga_combined') {
          _camGoal.set(91, 44, 42);
          _targetPos.set(91, 0, 0);
        } else if (s.mode === 'marshalling') {
          const st = MAIN_STANDS.find((item) => item.id === (s.departingStand ?? '2'))!;
          _camGoal.set(st.x + 8, 22, 34);
          _targetPos.set(st.x + 2, 2, 2);
        } else if (s.mode === 'arrival_road') {
          const st = MAIN_STANDS.find((item) => item.id === (s.arrivalStand ?? '2'))!;
          _camGoal.set(st.x + 12, 28, 30);
          _targetPos.set(st.x, 0, -8);
        } else if (s.mode === 'departure_obstacle') {
          _camGoal.set(8, 29, 44);
          _targetPos.set(4, 0, 9);
        } else if (s.mode === 'jet_blast') {
          _camGoal.set(20, 44, 48);
          _targetPos.set(16, 0, -10);
        } else if (s.mode === 'engine_test') {
          _camGoal.set(-80, 38, 42);
          _targetPos.set(-82, 0, -18);
        } else if (s.mode === 'toga_blast') {
          _camGoal.set(20, 56, 128);
          _targetPos.set(10, 0, 42);
        } else if (s.mode === 'hs1_hotspot') {
          _camGoal.set(62, 46, 56);
          _targetPos.set(62, 0, 22);
        } else if (s.mode === 'passenger_blast') {
          _camGoal.set((s.paxTerminal ?? 'T1') === 'T2' ? -24 : 10, 40, 44);
          _targetPos.set((s.paxTerminal ?? 'T1') === 'T2' ? -22 : 12, 0, -14);
        } else if (s.mode === 'zones') {
          _camGoal.set(0, 68, 72);
          _targetPos.set(0, 0, 8);
        } else {
          _camGoal.set(driveState.x, 38, driveState.z + 44);
          _targetPos.set(driveState.x, 0, driveState.z);
        }

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 4.0, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 4.0, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 4.0, dt);
        controls.target.lerp(_targetPos, 1 - Math.exp(-5 * dt));

        if (camera.position.distanceTo(_camGoal) < 0.8) {
          cameraLerpingRef.current = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    setSceneReady(true);
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      controls.dispose();
      apronTex.dispose();
      checkeredTex.dispose();
      hatchTex.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      guideBarGeo.dispose();
      guideTickGeo.dispose();
      guideLineMat.dispose();
      heatmapHandle.dispose();
      paxWalkway.dispose();
      renderer.dispose();
    };
  }, []);

  const lang: AppLang = props.language ?? 'cg';
  const t = UI_TEXT[lang];
  const weather: WeatherMode = props.weatherMode ?? 'clear';

  if (webglError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#DCE8F2] p-6 text-center text-[#0E2439]">
        <p className="font-display text-2xl font-bold">{t.game.webglUnavailable}</p>
        <p className="mt-2 max-w-sm text-sm text-[#38516A]">{webglError}</p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#CDE4F7]">
      {!sceneReady && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#CDE4F7]">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#0B3B60]/20 border-t-[#0B3B60]" />
          <p className="text-sm font-medium text-[#0B3B60]">{t.game.loading3d}</p>
        </div>
      )}
      <div ref={mountRef} className="h-full w-full touch-none" aria-label="3D prikaz platforme Aerodroma Tivat" />
      {/* Top-left overlay stack (never overlaps) */}
      {(() => {
        const hm: HeatmapMode = props.heatmapMode ?? 'off';
        const showWeatherBadge = weather !== 'clear' && props.mode !== 'hero' && props.mode !== 'free_drive';
        const showHeatmapLegend = hm !== 'off' && props.mode !== 'hero';
        const showLegend =
          showHeatmapLegend ||
          props.mode === 'zones' ||
          props.mode === 'jet_blast' ||
          props.mode === 'toga_blast' ||
          props.mode === 'hs1_hotspot' ||
          props.mode === 'passenger_blast';
        if (!showWeatherBadge && !showLegend) return null;
        return (
        <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-col items-start gap-1.5">
          {showWeatherBadge && (
            <div className="rounded-lg bg-[#0E2439]/90 px-2.5 py-1 text-[11px] font-semibold text-white shadow">
              {t.weather.badge[weather]}
            </div>
          )}
          {showHeatmapLegend && (
            <div className="flex flex-col gap-1.5 rounded-xl bg-[#0E2439]/92 px-3 py-2 text-[11px] font-medium text-white shadow">
              <div className="font-bold tracking-wide text-[#FACC15]">
                {hm === 'blast'
                  ? lang === 'en'
                    ? 'Jet Blast Heatmap'
                    : 'Toplotna mapa: Jet Blast'
                  : hm === 'fod'
                  ? lang === 'en'
                    ? 'FOD Hazard Heatmap'
                    : 'Toplotna mapa: FOD zone'
                  : lang === 'en'
                  ? 'Jet Blast + FOD Heatmap'
                  : 'Jet Blast + FOD mapa'}
              </div>
              <div
                className="h-2 w-40 rounded-full"
                style={{
                  background:
                    hm === 'fod'
                      ? 'linear-gradient(90deg, #14B8A6 0%, #EAB308 45%, #EC4899 78%, #A21CAF 100%)'
                      : 'linear-gradient(90deg, #0EA5E9 0%, #22C55E 25%, #FACC15 55%, #F97316 78%, #DC2626 100%)',
                }}
              />
              <div className="flex justify-between text-[9px] font-semibold opacity-90">
                <span>{lang === 'en' ? 'Low' : 'Nizak'}</span>
                <span>{lang === 'en' ? 'Caution' : 'Oprez'}</span>
                <span>{lang === 'en' ? 'Critical' : 'Kritično'}</span>
              </div>
              {Boolean(props.showPaxRoute) && props.mode !== 'passenger_blast' && (
                <div className="flex items-center gap-1.5 border-t border-white/15 pt-1 text-[10px]">
                  <span className="h-2 w-2 rounded-sm bg-[#22C55E]" />
                  <span>
                    {lang === 'en'
                      ? `Pax road: ${props.paxTerminal ?? 'T1'} → Stand ${props.paxTargetStand ?? '2'}`
                      : `Putnici: ${props.paxTerminal ?? 'T1'} → Poz. ${props.paxTargetStand ?? '2'}`}
                  </span>
                </div>
              )}
            </div>
          )}
          {props.mode === 'zones' && (
            <div className="flex flex-col gap-1 rounded-xl bg-[#0E2439]/85 px-3 py-2 text-[11px] font-medium text-white shadow">
              {(['free', 'oc', 'kl'] as ZoneAuthority[]).map((a) => {
                const z = ZONES.find((item) => item.authority === a)!;
                const authText =
                  a === 'free'
                    ? t.game.authFree
                    : a === 'oc'
                    ? t.game.authOc
                    : t.game.authKl;
                return (
                  <div key={a} className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: z.colorHex }} />
                    <span>{lang === 'en' ? authText : z.authorityLabel}</span>
                  </div>
                );
              })}
            </div>
          )}
          {props.mode === 'jet_blast' && (
            <div className="flex flex-col gap-1 rounded-xl bg-[#0E2439]/85 px-3 py-2 text-[11px] font-medium text-white shadow">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#22C55E]" />
                <span>{lang === 'en' ? 'Deflector: stands 4, 5, 6' : 'Deflektor: poz. 4, 5, 6'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#EF4444]" />
                <span>{lang === 'en' ? 'No deflector: 1, 2, 3, 7' : 'Bez deflektora: 1, 2, 3, 7'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#F59E0B]" />
                <span>Caution (60–100 m)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#38BDF8]" />
                <span>Intake (7.5–15 m)</span>
              </div>
            </div>
          )}
          {props.mode === 'toga_blast' && (
            <div className="flex flex-col gap-1 rounded-xl bg-[#0E2439]/90 px-3 py-2 text-[11px] font-medium text-white shadow">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#0EA5E9]" />
                <span>{lang === 'en' ? 'Intake: 7.5–15 m ahead' : 'Intake: 7,5–15 m ispred'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#FACC15]" />
                <span>{lang === 'en' ? 'Side: 7.5 m lateral' : 'Bočna: 7,5 m sa strane'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#EF4444]" />
                <span>High Risk: 0–60 m</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#F59E0B]" />
                <span>Caution: 60–100 m</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#C2410C]" />
                <span>TO/GA: 100–180 m</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#16A34A]" />
                <span>{lang === 'en' ? 'Safe: > 180 m' : 'Sigurno: > 180 m'}</span>
              </div>
            </div>
          )}
          {props.mode === 'hs1_hotspot' && (
            <div className="flex flex-col gap-1 rounded-xl bg-[#0E2439]/90 px-3 py-2 text-[11px] font-medium text-white shadow">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#DC2626]" />
                <span>{lang === 'en' ? 'Hot Spot HS1: high traffic' : 'Hot Spot HS1: gust saobraćaj'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#F97316]" />
                <span>{lang === 'en' ? 'ATC boundary · 118.000 MHz' : 'Granica AKL · 118.000 MHz'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#FDE047]" />
                <span>{lang === 'en' ? 'TWY B & 1–4: MAX 36 M' : 'TWY B i poz. 1–4: MAX 36 M'}</span>
              </div>
            </div>
          )}
          {props.mode === 'passenger_blast' && (
            <div className="flex flex-col gap-1 rounded-xl bg-[#0E2439]/90 px-3 py-2 text-[11px] font-medium text-white shadow">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#22C55E]" />
                <span>
                  {lang === 'en'
                    ? `${props.paxTerminal ?? 'T1'} → Service Road → Stand ${props.paxTargetStand ?? '2'}`
                    : `${props.paxTerminal ?? 'T1'} → Saobraćajnica → Poz. ${props.paxTargetStand ?? '2'}`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#EF4444]" />
                <span>{lang === 'en' ? 'Anti-collision beacon ON' : 'Anti-collision svjetlo ON'}</span>
              </div>
            </div>
          )}
        </div>
        );
      })()}
    </div>
  );
};
