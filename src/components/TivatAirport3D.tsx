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
import type { FodItem } from '../data/fod';
import type { StairsSim } from '../data/turnaround';
import {
  createAirliner,
  createBaggageTug,
  createBizJet,
  createCateringTruck,
  createFloodlights,
  createFodBin,
  createFodMat,
  createFodObject,
  createFollowMeCar,
  createFuelBase,
  createFuelTanker,
  createHotSpotOverlay,
  createJetBlastHazardZones,
  createMarshaller,
  createPassengerColumn,
  createPassengerStairs,
  createRefuelScene,
  createSecurityBooth,
  createStopBarrier,
  createTogaBlastCorridor,
  MarshallerPose,
  TOGA_SCALE,
  updateMarshallerPose,
  updatePassengerColumn,
} from '../three/models';
import { BUILDINGS, createJetBlastDeflector, createTivatEnvironment } from '../three/airport';
import { createStormSky } from '../three/storm';
import {
  createApronTexture,
  createCheckeredTexture,
  createHazardHatchTexture,
  createLabelSprite,
  FLOODLIGHT_SCENE_X,
} from '../three/textures';
import {
  buildPassengerWalkway,
  createApronHeatmapHandle,
  createPassengerWalkwayHandle,
  HeatmapMode,
  PaxTerminalId,
  sampleWalkwayPath,
} from '../three/heatmap';

import {
  arrivalPose,
  departurePose,
  HALF_WING,
  M,
  obstacleZ,
  PARK_YAW,
  parkingYaw,
  STAND_Z,
  straightOutPose,
  TAXILANE_Z,
} from '../three/paths';
import { apronAudio } from '../utils/audio';
import { AppLang, LightingMode, ParkingMode, WeatherMode } from '../utils/progressStore';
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
  | 'priorities'
  | 'ga_dispatch'
  | 'storm'
  | 'fod'
  | 'refuel'
  | 'stairs'
  | 'driver'
  | 'vehicles'
  | 'handover'
  | 'teamwork'
  | 'report'
  | 'shift'
  | 'free_drive';

export type CameraPreset = 'default' | 'tower' | 'top' | 'chase';

export interface DriveInput {
  forward: number; // -1..1
  turn: number; // -1..1
}

export type VehicleKind = 'fuel' | 'catering' | 'tug';

export interface SceneObstacle {
  id: string;
  kind: VehicleKind;
  stand: string;
  /** Metres left between the wingtip path and the vehicle (can be negative). */
  gapM: number;
  guarded?: boolean;
}

export interface SceneRoadVehicle {
  id: string;
  kind: VehicleKind;
  stand: string;
}

export type DepartAction = 'parked' | 'go' | 'go_stop' | 'straight' | 'straight_stop';

/** Consequence of a wrong answer. A new `run` restarts the animation. */
export interface SceneCrash {
  kind: 'obstacle' | 'neighbour' | 'road' | 'blast';
  /** Stand where the vehicle is (obstacle, road). */
  stand?: string;
  run: number;
}

export type DriveEventKind = 'no_oc' | 'no_kl' | 'too_close' | 'blast_road';

export interface SceneStateProps {
  mode: SceneMode;
  /** Shows the scene of another mission; used by the teamwork events. */
  sceneAs?: SceneMode;
  lightingMode: LightingMode;
  weatherMode?: WeatherMode;
  parkingMode?: ParkingMode;
  language?: AppLang;
  cameraPreset: CameraPreset;
  // Zones mission
  activeZoneId?: string | null;
  revealedZones?: Record<string, ZoneAuthority>;
  // Departures (missions 02, 03 and Priorities)
  obstacles?: SceneObstacle[];
  departingStand?: string;
  targetTwy?: 'A' | 'B';
  departAction?: DepartAction;
  /** Fires once when a rolling aircraft either touches the neighbour or has safely turned away. */
  onDepartEnd?: () => void;
  marshallerStand?: string | null;
  marshallerPose?: MarshallerPose;
  // Arrival mission
  arrivalStand?: string;
  roadVehicles?: SceneRoadVehicle[];
  clearedVehicleIds?: string[];
  arrivalGo?: boolean;
  /** Correct answer may be shown in the scene (colours, legends, deflector rings). */
  reveal?: boolean;
  /** Items the trainee has currently ticked, highlighted in 3D. */
  selectedIds?: string[];
  crash?: SceneCrash;
  // GA mission
  gaTargetStand?: string;
  /** Occupied GA bays. Undefined = all twelve. */
  gaOccupied?: string[];
  gaSelectedBays?: string[];
  gaCorrectBays?: string[];
  gaWrongBays?: string[];
  // Jet Blast & Engine Test (PRO.03.07)
  jetBlastShowOverlay?: boolean;
  jetBlastFocusStand?: string;
  /** Who is on the service road next to the focus stand. */
  roadActor?: 'vehicle' | 'person' | null;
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
  // Refuelling check and stairs drill
  refuelBad?: string[];
  refuelFound?: string[];
  stairsSim?: StairsSim;
  // FOD walk
  fodStand?: string;
  fodItems?: FodItem[];
  fodFound?: string[];
  fodReveal?: boolean;
  // Free drive
  driveInputRef?: React.MutableRefObject<DriveInput>;
  driveClearanceRef?: React.MutableRefObject<{ oc: boolean; kl: boolean }>;
  onDriveEvent?: (kind: DriveEventKind, stand?: string) => void;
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
    const key = `${props.fodStand ?? ''}|${props.mode}|${props.cameraPreset}|${props.departingStand ?? ''}|${props.arrivalStand ?? ''}|${props.gaTargetStand ?? ''}|${props.hs1ScenarioId ?? ''}|${props.paxScenarioId ?? ''}|${props.crash?.run ?? ''}|${props.obstacles?.map((o) => o.stand).join() ?? ''}`;
    if (key !== lastCameraModeRef.current) {
      lastCameraModeRef.current = key;
      cameraLerpingRef.current = true;
    }
  }, [
    props.mode,
    props.crash?.run,
    props.cameraPreset,
    props.departingStand,
    props.arrivalStand,
    props.gaTargetStand,
    props.hs1ScenarioId,
    props.paxScenarioId,
    props.obstacles,
    props.fodStand,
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
      new THREE.MeshStandardMaterial({ color: 0x5c774d, roughness: 0.98, envMapIntensity: 0.3 })
    );
    farGround.rotation.x = -Math.PI / 2;
    farGround.position.y = -0.18;
    scene.add(farGround);

    // Airport buildings, mountains, Adriatic sea, instanced cypress trees
    const envGroup = createTivatEnvironment();
    scene.add(envGroup);

    // Crisp landmark floating labels
    const labelT2 = createLabelSprite('TERMINAL 2', '#0B3B60', '#FFFFFF', 1.1);
    labelT2.position.set(BUILDINGS.t2.x, 9, BUILDINGS.t2.z);
    scene.add(labelT2);

    const labelT1 = createLabelSprite('TERMINAL 1', '#0B3B60', '#FFFFFF', 1.1);
    labelT1.position.set(BUILDINGS.t1.x, 11, BUILDINGS.t1.z);
    scene.add(labelT1);

    const labelTwr = createLabelSprite('TWR / AKL', '#B91C1C', '#FFFFFF', 1.05);
    labelTwr.position.set(BUILDINGS.twr.x, 25, BUILDINGS.twr.z);
    scene.add(labelTwr);

    const labelFireCg = createLabelSprite('VATROGASCI', '#991B1B', '#FFFFFF', 0.95);
    labelFireCg.position.set(BUILDINGS.fire.x, 9, BUILDINGS.fire.z);
    scene.add(labelFireCg);

    const labelFireEn = createLabelSprite('FIRE STATION', '#991B1B', '#FFFFFF', 0.95);
    labelFireEn.position.set(BUILDINGS.fire.x, 9, BUILDINGS.fire.z);
    labelFireEn.visible = false;
    scene.add(labelFireEn);

    const labelHangar = createLabelSprite('HANGAR', '#1E3A5F', '#FFFFFF', 0.95);
    labelHangar.position.set(BUILDINGS.hangar.x, 11.5, BUILDINGS.hangar.z);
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
      if (s.id !== '5A') clickables.push(pad);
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
      '7': [0x1e3a5f, 0xf5b400],
    };

    ['1', '2', '3', '4', '5', '6', '7'].forEach((sid) => {
      const spec = MAIN_STANDS.find((s) => s.id === sid)!;
      const [liv, acc] = liveryPalette[sid];
      const ac = createAirliner(liv, acc, sid === '7' ? 0.46 : 0.35);
      ac.group.position.set(spec.x, 0, spec.z - 2.5);
      ac.group.rotation.y = parkingYaw(stateRef.current.parkingMode ?? 'angled_45');
      scene.add(ac.group);
      parkedAirliners[sid] = ac;
    });

    const floodlights = createFloodlights(FLOODLIGHT_SCENE_X);
    scene.add(floodlights.group);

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
    // Clouds and lightning over the mountains
    const stormSky = createStormSky(scene, window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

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

    // Ambient vehicles
    const fuelTanker = createFuelTanker();
    fuelTanker.position.set(14, 0, 8.2);
    fuelTanker.rotation.y = Math.PI * 0.48;
    scene.add(fuelTanker);

    const cateringTruck = createCateringTruck();
    cateringTruck.position.set(18, 0, 12.2);
    cateringTruck.rotation.y = Math.PI * 0.5;
    scene.add(cateringTruck);

    // Pools of vehicles used by the arrival, obstacle and priority missions
    const makeVehicle: Record<VehicleKind, () => THREE.Object3D> = {
      fuel: createFuelTanker,
      catering: createCateringTruck,
      tug: createBaggageTug,
    };
    const makePool = (prefix: string) => {
      const pool: Record<VehicleKind, THREE.Object3D> = {} as Record<VehicleKind, THREE.Object3D>;
      (Object.keys(makeVehicle) as VehicleKind[]).forEach((k) => {
        const obj = makeVehicle[k]();
        obj.rotation.y = Math.PI / 2;
        obj.visible = false;
        obj.userData = { clickTag: `${prefix}:${k}` };
        scene.add(obj);
        clickables.push(obj);
        pool[k] = obj;
      });
      return pool;
    };
    const roadPool = makePool('road');
    const obsPool = makePool('obs');
    const makeRing = (color: number) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(4.6, 5.4, 32),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.visible = false;
      scene.add(ring);
      return ring;
    };
    const vehicleRings: Record<VehicleKind, THREE.Mesh> = {
      fuel: makeRing(0xfacc15),
      catering: makeRing(0xfacc15),
      tug: makeRing(0xfacc15),
    };

    // Strip swept by the wings of a Code C aircraft on the stand taxilane
    const sweepStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(150, HALF_WING * 2),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.17, depthWrite: false })
    );
    sweepStrip.rotation.x = -Math.PI / 2;
    sweepStrip.position.set(-10, 0.13, TAXILANE_Z);
    sweepStrip.visible = false;
    scene.add(sweepStrip);

    // Red flash shown when wings touch / when a rule is broken with consequences
    const impact = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.6, depthWrite: false })
    );
    impact.visible = false;
    scene.add(impact);

    // Light equipment that jet blast knocks over: +z of the group points away from the engines
    const blastProps = new THREE.Group();
    const blastStairs = new THREE.Group();
    {
      const st = createPassengerStairs();
      st.rotation.y = Math.PI / 2;
      st.position.x = 4;
      blastStairs.add(st);
      blastStairs.scale.setScalar(0.85);
    }
    const blastCones = [-5.5, -3.2, 3.4, 5.6].map((x, i) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.2, 12), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 }));
      cone.userData = { x, spin: 5 + i * 1.7, far: 8 + i * 2.2 };
      blastProps.add(cone);
      return cone;
    });
    blastProps.add(blastStairs);
    blastProps.visible = false;
    scene.add(blastProps);
    const placeBlast = (x: number, z: number, yaw: number, distance: number, t: number) => {
      const ease = 1 - Math.exp(-Math.max(0, t - 0.9) * 3);
      blastProps.visible = true;
      blastProps.position.set(x - Math.sin(yaw) * distance, 0, z - Math.cos(yaw) * distance);
      blastProps.rotation.y = yaw + Math.PI;
      const shake = t < 0.9 ? Math.sin(t * 46) * 0.035 * Math.min(1, t * 2) : 0;
      blastStairs.rotation.x = shake + ease * (Math.PI / 2 - 0.06);
      blastStairs.position.set(0, ease * 1.1, ease * 2.4);
      blastCones.forEach((c) => {
        const u = Math.max(0, t - 0.35);
        const e = 1 - Math.exp(-u * 1.5);
        c.position.set(c.userData.x as number, 0.6 + Math.abs(Math.sin(u * 5)) * 1.6 * Math.exp(-u * 1.3), -1.5 + e * (c.userData.far as number));
        c.rotation.set(e * (c.userData.spin as number) * 1.57, 0, e * 1.5);
      });
    };

    const roadPerson = createMarshaller();
    roadPerson.group.visible = false;
    scene.add(roadPerson.group);
    const marshaller2 = createMarshaller();
    marshaller2.group.visible = false;
    scene.add(marshaller2.group);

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
    const deflectors: THREE.Group[] = [];
    DEFLECTOR_STANDS.forEach((sid) => {
      const spec = MAIN_STANDS.find((s) => s.id === sid);
      if (!spec) return;
      const def = createJetBlastDeflector();
      deflectors.push(def);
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
    stopBarrier.position.set(-59.5, 0, -19.5);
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

    // Refuelling check and stairs drill, both at Stand 2. Local axes follow the parked aircraft.
    const SERVICE_STAND = MAIN_STANDS.find((st) => st.id === '2')!;
    const refuel = createRefuelScene();
    refuel.group.position.set(SERVICE_STAND.x, 0, STAND_Z);
    refuel.group.rotation.y = PARK_YAW;
    refuel.group.visible = false;
    scene.add(refuel.group);
    clickables.push(refuel.group);

    const MSCALE = 0.35;
    const DOOR = { x: 1.9, z: 10.4 };
    const stairsGroup = new THREE.Group();
    stairsGroup.position.set(SERVICE_STAND.x, 0, STAND_Z);
    stairsGroup.rotation.y = PARK_YAW;
    stairsGroup.scale.setScalar(MSCALE);
    stairsGroup.visible = false;
    scene.add(stairsGroup);
    const stairs = createPassengerStairs();
    stairs.rotation.y = -Math.PI / 2;
    const cabinDoor = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.9, 1.05), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 }));
    cabinDoor.position.set(DOOR.x - 0.02, 4.25, DOOR.z);
    const wingman = createMarshaller();
    wingman.group.scale.setScalar(1.15);
    const crossingTug = createBaggageTug();
    crossingTug.scale.setScalar(1.5);
    let crossT = 0;
    stairsGroup.add(stairs, cabinDoor, wingman.group, crossingTug);

    // FOD walk: objects, bin and the sweeping mat behind the vehicle
    const fodGroup = new THREE.Group();
    scene.add(fodGroup);
    const fodBin = createFodBin();
    const fodMat = createFodMat();
    fodBin.visible = false;
    fodMat.visible = false;
    scene.add(fodBin, fodMat);
    let fodShown: FodItem[] | undefined;
    const fodRings = new Map<string, THREE.Mesh>();
    const fodRingGeo = new THREE.RingGeometry(0.95, 1.25, 28);
    const fodRingMat = new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, depthWrite: false });
    const buildFod = (items: FodItem[] | undefined) => {
      fodGroup.traverse((o) => {
        if (o instanceof THREE.Mesh && o.geometry !== fodRingGeo) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
      fodGroup.clear();
      fodRings.clear();
      items?.forEach((it) => {
        const obj = createFodObject(it.type);
        obj.position.set(it.x, 0.02, it.z);
        obj.rotation.y = it.rot;
        obj.userData = { clickTag: `fod:${it.id}`, id: it.id };
        fodGroup.add(obj);
        if (it.fod) {
          const ring = new THREE.Mesh(fodRingGeo, fodRingMat);
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.15;
          ring.visible = false;
          obj.add(ring);
          fodRings.set(it.id, ring);
        }
      });
      fodShown = items;
    };
    clickables.push(fodGroup);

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
    let departDist = 0;
    let departKey = '';
    let departReported = false;
    let arriveP = 0;
    let arriveKey = '';
    let crashRun = 0;
    /** Seconds since the contact (or since the blast began); negative while nothing has happened yet. */
    let crashT = -1;
    let crashStart = 0;
    const lastDriveEvent: Partial<Record<DriveEventKind, number>> = {};
    const STARTING_CYCLE = ['2', '5', '3', '6', '1', '4'];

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

    function applyAtmosphere(mode: LightingMode, weather: WeatherMode): number {
      const fog = scene.fog as THREE.Fog;
      let beaconMult = 1.0;

      if (weather === 'rain' || weather === 'storm') {
        const sky = weather === 'storm' ? 0x4a5768 : mode === 'golden' ? 0x6b7888 : 0x7d92a6;
        _bgColor.set(sky);
        _fogColor.set(sky);
        fog.near = 85;
        fog.far = 225;
        _sunColor.set(mode === 'golden' ? 0xcbd5e1 : 0xe2e8f0);
        sunLight.intensity = weather === 'storm' ? 0.6 : 1.05;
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
        fog.near = 170;
        fog.far = 760;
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

      const night = mode === 'night';
      if (night) {
        _bgColor.set(weather === 'clear' ? 0x0b1526 : 0x18222f);
        _fogColor.copy(_bgColor);
        _sunColor.set(0x9db8e0);
        sunLight.intensity = 0.22;
        _hemiSky.set(0x3b5378);
        _hemiGround.set(0x1b2430);
        hemi.intensity = 0.55;
        beaconMult = Math.max(beaconMult, 1.6);
      }
      rimLight.intensity = night ? 0.12 : 0.55;
      scene.environmentIntensity = night ? 0.18 : 1;
      floodlights.setLevel(night ? 1 : weather === 'low_vis' ? 0.8 : weather === 'clear' ? (mode === 'golden' ? 0.7 : 0) : 0.5, night);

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
      // The parking preference applies to free viewing only: procedure missions always use the
      // procedure's own layout ("nosem ka rulnoj stazi").
      const freeView = s.mode === 'hero' || s.mode === 'zones' || s.mode === 'shift' || s.mode === 'free_drive';
      const parkingMode: ParkingMode = freeView ? s.parkingMode ?? 'angled_45' : 'angled_45';
      const beaconMult = applyAtmosphere(s.lightingMode, weather);

      hemi.intensity += stormSky.update(weather === 'storm', elapsed, dt, camera) * 0.9;

      // Animate falling rain / drizzle streaks when active
      if (rainLines.visible) {
        const arr = rainAttr.array as Float32Array;
        const speedFactor = weather === 'low_vis' ? 0.42 : 1.0;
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

      // Turn parked aircraft smoothly when the parking layout changes
      const targetParkYaw = parkingYaw(parkingMode);
      Object.values(parkedAirliners).forEach((ac, idx) => {
        ac.group.rotation.y = THREE.MathUtils.damp(ac.group.rotation.y, targetParkYaw, 5.0, dt);
        const b = (0.3 + Math.pow(Math.sin(elapsed * 5 + idx), 4) * 1.6) * beaconMult;
        (ac.beacon.material as THREE.MeshStandardMaterial).emissiveIntensity = b;
      });

      // Beacon pulses
      const beaconGlow = (0.4 + Math.pow(Math.sin(elapsed * 7), 4) * 2.2) * beaconMult;
      (followMe.lightbar.material as THREE.MeshStandardMaterial).emissiveIntensity = (0.5 + beaconGlow * 0.55);
      (heroJet.beacon.material as THREE.MeshStandardMaterial).emissiveIntensity = beaconGlow;

      // Hidden while the trainee is asked where the deflectors stand; shown with the answer
      deflectors.forEach((d) => {
        d.visible = s.mode !== 'jet_blast' || Boolean(s.reveal);
      });

      // Reset mode-specific visibility before applying active mode rules
      Object.entries(zoneOverlays).forEach(([zid, m]) => {
        // The driver missions show only the surface in question
        m.visible = s.mode === 'zones' || ((s.mode === 'driver' || s.mode === 'vehicles') && s.activeZoneId === zid);
        if (s.mode === 'driver' || s.mode === 'vehicles') {
          const mat = m.material as THREE.MeshBasicMaterial;
          mat.color.set(0x38bdf8);
          mat.opacity = 0.5 + Math.sin(elapsed * 4) * 0.14;
        }
      });
      Object.entries(standPads).forEach(([id, m]) => {
        (m.material as THREE.MeshBasicMaterial).opacity = 0;
        // 5A overlaps Stand 5 and is not used in the missions
        m.visible = id !== '5A' && (s.mode === 'marshalling' || s.mode === 'jet_blast' || s.mode === 'priorities' || s.mode === 'engine_test');
      });
      const isGa = s.mode === 'ga_combined' || s.mode === 'ga_dispatch';
      Object.values(gaPadMeshes).forEach((m) => {
        m.visible = isGa;
      });
      Object.entries(gaJets).forEach(([id, g]) => {
        g.visible = isGa && (!s.gaOccupied || s.gaOccupied.includes(id));
      });
      gaTargetRing.visible = isGa;
      fuelTanker.visible = s.mode === 'hero' || s.mode === 'shift' || s.mode === 'free_drive' || s.mode === 'jet_blast' || (s.mode === 'storm' && !s.reveal);
      cateringTruck.visible = s.mode === 'free_drive';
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

      (Object.keys(roadPool) as VehicleKind[]).forEach((k) => {
        roadPool[k].visible = false;
        obsPool[k].visible = false;
        vehicleRings[k].visible = false;
      });
      sweepStrip.visible = s.mode === 'departure_obstacle' || s.mode === 'priorities';
      impact.visible = false;
      blastProps.visible = false;
      const crash = s.crash;
      const newCrash = Boolean(crash) && crash!.run !== crashRun;
      crashRun = crash?.run ?? 0;
      if (newCrash) {
        crashT = -1;
        crashStart = elapsed;
      }
      if (!crash) crashT = -1;
      else if (crashT >= 0) crashT += dt;
      (Object.keys(obsPool) as VehicleKind[]).forEach((k) => {
        obsPool[k].rotation.z = 0;
        roadPool[k].rotation.z = 0;
      });
      roadPerson.group.visible = false;
      marshaller2.group.visible = false;
      marshaller.group.visible =
        s.mode === 'hero' || s.mode === 'passenger_blast';
      heroJet.group.visible = s.mode !== 'zones' && s.mode !== 'storm' && s.mode !== 'fod' && s.mode !== 'refuel' && s.mode !== 'stairs';

      const isDeparture = s.mode === 'departure_obstacle' || s.mode === 'marshalling' || s.mode === 'priorities';

      // Default parked airliner visibility
      Object.entries(parkedAirliners).forEach(([id, ac]) => {
        // Stand 7 stays free in the procedure missions: it is used for engine tests
        ac.group.visible = (id !== '7' || freeView || s.mode === 'storm') && !(s.mode === 'fod' && id === (s.fodStand ?? '2')) && !(s.mode === 'stairs' && id === '1');
        // The next higher stand is kept free so the arriving aircraft has room to swing round
        if (
          (s.mode === 'arrival_road' || s.mode === 'passenger_blast') &&
          (id === (s.arrivalStand ?? '3') || id === String(Number(s.arrivalStand ?? '3') + 1))
        ) {
          ac.group.visible = false;
        }
        if (isDeparture && id === s.departingStand) {
          ac.group.visible = false;
        }
        if (s.mode === 'jet_blast' && id === (s.jetBlastFocusStand ?? '2')) {
          ac.group.visible = false;
        }
      });

      const isRefuel = s.mode === 'refuel';
      const isStairs = s.mode === 'stairs' && Boolean(s.stairsSim);
      refuel.group.visible = isRefuel;
      if (isRefuel) refuel.update(s.refuelBad ?? [], s.refuelFound ?? [], Boolean(s.reveal), elapsed);
      stairsGroup.visible = isStairs;
      if (isStairs) {
        const sim = s.stairsSim!;
        stairs.position.set(DOOR.x + sim.gap, 0, DOOR.z);
        (cabinDoor.material as THREE.MeshStandardMaterial).color.set(sim.doorOpen ? 0x0f172a : 0xdbe3ea);
        // The wingman walks beside the stairs, never behind them
        wingman.group.visible = sim.wingman === 'come' || sim.wingman === 'stop';
        wingman.group.position.set(DOOR.x + sim.gap + 9.5, 0, DOOR.z + 5);
        wingman.group.rotation.y = -Math.PI * 0.3;
        updateMarshallerPose(wingman, sim.wingman === 'stop' ? 'stop' : 'back', elapsed);
        crossT = sim.crossing ? crossT + dt : 0;
        crossingTug.visible = sim.crossing;
        crossingTug.position.set(DOOR.x + sim.gap + 13.5, 0, DOOR.z - 14 + crossT * 8);
        crossingTug.rotation.y = 0;
        const plane = parkedAirliners['2'];
        (plane.beacon.material as THREE.MeshStandardMaterial).emissiveIntensity = sim.beacon ? 1 + beaconGlow * 2 : 0;
        plane.beacon.scale.setScalar(sim.beacon ? 3.2 : 1);
      }
      const isFod = s.mode === 'fod';
      if (isFod && fodShown !== s.fodItems) buildFod(s.fodItems);
      fodGroup.visible = isFod;
      fodBin.visible = isFod;
      fodMat.visible = isFod;
      if (isFod) {
        fodGroup.children.forEach((o) => {
          const id = o.userData.id as string;
          // Tapped objects are switched off, so the raycaster skips them as well
          o.visible = !s.fodFound?.includes(id);
          const ring = fodRings.get(id);
          if (ring) ring.visible = Boolean(s.fodReveal);
        });
        fodRingMat.opacity = 0.65 + Math.sin(elapsed * 5) * 0.3;
      }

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
        // In a thunderstorm the camera looks up a little, so the sky and the lightning are in the picture
        const lookUp = weather === 'storm';
        _camGoal.set(Math.sin(angle) * 86 + 6, lookUp ? 31 : 33, Math.cos(angle) * 78);
        _targetPos.set(4, lookUp ? 13 : 12, -2);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 1.8, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 1.8, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 1.8, dt);
        controls.target.lerp(_targetPos, 1 - Math.exp(-2 * dt));
      } else if (s.mode === 'zones') {
        Object.entries(zoneOverlays).forEach(([zid, mesh]) => {
          const mat = mesh.material as THREE.MeshBasicMaterial;
          const isActive = s.activeZoneId === zid;
          const isRev = Boolean(s.revealedZones?.[zid]);
          // Neutral colour until answered, so the scene does not give the answer away
          const auth = s.revealedZones?.[zid];
          mat.color.set(auth === 'free' ? 0x22c55e : auth === 'oc' ? 0xfacc15 : auth === 'kl' ? 0xf97316 : isActive ? 0x38bdf8 : 0x94a3b8);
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
      } else if (isDeparture) {
        const depStand = s.departingStand ?? '6';
        const dep = MAIN_STANDS.find((st) => st.id === depStand)!;
        const twy = s.targetTwy ?? 'B';
        const action: DepartAction = s.departAction ?? 'parked';
        const key = `${s.mode}|${depStand}|${twy}|${action === 'parked' ? 'p' : action.startsWith('straight') ? 's' : 'g'}|${(s.obstacles ?? []).map((o) => o.stand + o.gapM).join()}|${crash?.run ?? ''}`;
        const hitObs = crash?.kind === 'obstacle' ? s.obstacles?.find((o) => o.stand === crash.stand) : undefined;
        const hitSpec = hitObs && MAIN_STANDS.find((st) => st.id === hitObs.stand);
        const dir = twy === 'B' ? 1 : -1;
        if (key !== departKey) {
          departKey = key;
          departDist = 0;
          departReported = false;
          // Skip the uneventful part of the taxi
          if (hitSpec) while (dir * (hitSpec.x - departurePose(dep.x, twy, departDist + 1).x) > 27 && departDist < 90) departDist += 1;
        }
        const straight = action.startsWith('straight');
        const maxDist = action === 'parked' || action.endsWith('_stop') ? departDist : straight ? 12 : 95;
        const speed = s.mode === 'marshalling' ? 2.6 : 9;
        if (!hitSpec || crashT < 0) departDist = Math.min(maxDist, departDist + dt * speed);
        if (!departReported && !action.endsWith('_stop') && departDist >= (straight ? 11.8 : 16)) {
          departReported = true;
          s.onDepartEnd?.();
        }
        const pose = straight ? straightOutPose(dep.x, departDist) : departurePose(dep.x, twy, departDist);
        if (hitObs && hitSpec) {
          // The aircraft drifts slightly off the centre line and nobody beside the vehicle stops it
          const left = dir * (hitSpec.x - pose.x);
          const k = THREE.MathUtils.smoothstep(20 - left, 0, 18.5);
          pose.z -= k * (hitObs.gapM * M + 0.75);
          pose.yaw += dir * 4 * k * (1 - k) * 0.09;
          if (crashT < 0 && left <= 0.6) {
            crashT = 0;
            apronAudio.playWarning();
          }
        }
        heroJet.group.position.set(pose.x, 0, pose.z);
        heroJet.group.rotation.y = pose.yaw;

        // Consequence: no right turn -> wing contact with the parked neighbour (stand towards B)
        if (straight && departDist >= 11.8) {
          impact.visible = true;
          impact.position.set(pose.x + 5.2, 1.8, pose.z - 4.2);
          impact.scale.setScalar(0.8 + Math.abs(Math.sin(elapsed * 6)) * 0.6);
        }

        (s.obstacles ?? []).forEach((o) => {
          const spec = MAIN_STANDS.find((st) => st.id === o.stand)!;
          const obj = obsPool[o.kind];
          const z = obstacleZ(o.gapM, o.kind === 'tug' ? 0.95 : 1.28);
          obj.visible = true;
          obj.position.set(spec.x, 0, z);
          if (hitObs === o && crashT >= 0) {
            const e = 1 - Math.exp(-crashT * 5);
            obj.position.z -= e * 0.9;
            obj.position.x += dir * e * 0.5;
            obj.rotation.z = -dir * e * 0.05;
            impact.visible = true;
            impact.position.set(spec.x - dir * 0.8, 1.9, heroJet.group.position.z - HALF_WING + 0.2);
            impact.scale.setScalar(0.55 + Math.abs(Math.sin(elapsed * 5)) * 0.35);
          }
          const ring = vehicleRings[o.kind];
          const picked = s.selectedIds?.includes(o.id);
          if (o.guarded || picked) {
            ring.visible = true;
            ring.position.set(spec.x, 0.17, z);
            (ring.material as THREE.MeshBasicMaterial).color.set(o.guarded ? 0x22c55e : 0xfacc15);
          }
          if (o.guarded) {
            marshaller2.group.visible = true;
            marshaller2.group.position.set(spec.x + 5.6, 0, z);
            marshaller2.group.rotation.y = -Math.PI / 2;
            updateMarshallerPose(marshaller2, 'idle', elapsed);
          }
        });

        if (s.mode !== 'departure_obstacle') {
          MAIN_STANDS.forEach((st) => {
            const pad = standPads[st.id];
            if (!pad) return;
            const mat = pad.material as THREE.MeshBasicMaterial;
            if (st.id === s.marshallerStand) {
              mat.color.set(0x22c55e);
              mat.opacity = 0.8;
            } else if (st.id === depStand) {
              mat.color.set(0xfacc15);
              mat.opacity = 0.55;
            } else if (s.selectedIds?.includes(`stand:${st.id}`)) {
              mat.color.set(0xfacc15);
              mat.opacity = 0.8;
            } else {
              mat.color.set(0x38bdf8);
              mat.opacity = 0.28 + Math.sin(elapsed * 4) * 0.08;
            }
          });
        }

        if (s.marshallerStand) {
          const mSpec = MAIN_STANDS.find((st) => st.id === s.marshallerStand);
          if (mSpec) {
            marshaller.group.visible = true;
            marshaller.group.position.set(mSpec.x, 0, mSpec.z + 8);
            marshaller.group.rotation.y = 0; // Facing the viewer so the signal reads clearly
            updateMarshallerPose(marshaller, s.marshallerPose ?? 'idle', elapsed);
          }
        }

        followMe.group.position.set(twy === 'B' ? 58 : -84, 0, 14.5);
        followMe.group.rotation.y = Math.PI / 2;
      } else if (s.mode === 'arrival_road') {
        const arrId = s.arrivalStand ?? '2';
        const arrSpec = MAIN_STANDS.find((st) => st.id === arrId)!;
        const cleared = s.clearedVehicleIds ?? [];
        const key = `${arrId}|${(s.roadVehicles ?? []).map((v) => v.id + v.stand).join()}|${crash?.run ?? ''}`;
        const roadHit = crash?.kind === 'road';
        if (key !== arriveKey) {
          arriveKey = key;
          arriveP = roadHit ? 0.42 : 0;
        }
        // Holds short on the taxilane until the stand is released
        if (!roadHit || crashT < 0) arriveP = Math.min(s.arrivalGo ? 1 : 0.2, arriveP + dt * (s.arrivalGo ? 0.15 : 0.05));
        const pose = arrivalPose(arrSpec.x, arriveP);
        if (roadHit) {
          pose.z -= THREE.MathUtils.smoothstep(arriveP, 0.6, 0.9) * 4.4;
          if (crashT < 0 && arriveP >= 0.9) {
            crashT = 0;
            apronAudio.playWarning();
          }
        }
        heroJet.group.position.set(pose.x, 0, pose.z);
        heroJet.group.rotation.y = pose.yaw;

        (s.roadVehicles ?? []).forEach((v) => {
          const spec = MAIN_STANDS.find((st) => st.id === v.stand)!;
          const obj = roadPool[v.kind];
          obj.visible = true;
          const gone = cleared.includes(v.id);
          const gx = gone ? -58 : spec.x;
          if (Math.abs(obj.position.x - gx) > 40 && !gone) obj.position.x = gx;
          obj.position.x = THREE.MathUtils.damp(obj.position.x, gx, gone ? 0.9 : 6, dt);
          obj.position.z = -19.8;
          obj.rotation.y = -Math.PI / 2;
          if (roadHit && crashT >= 0 && v.stand === arrId) {
            const e = 1 - Math.exp(-crashT * 5);
            obj.position.z -= e * 0.8;
            obj.rotation.z = e * 0.05;
            impact.visible = true;
            impact.position.set(spec.x - 2.6, 1.9, -18.3);
            impact.scale.setScalar(0.55 + Math.abs(Math.sin(elapsed * 5)) * 0.35);
          }
          if (s.selectedIds?.includes(v.id) && !gone) {
            const ring = vehicleRings[v.kind];
            ring.visible = true;
            ring.position.set(obj.position.x, 0.17, -19.8);
            (ring.material as THREE.MeshBasicMaterial).color.set(0xfacc15);
          }
        });

        followMe.group.position.set(arrSpec.x - 24, 0, 15);
        followMe.group.rotation.y = -Math.PI / 2;
      } else if (isGa) {
        const tgt = G_STAND_COORDS[s.gaTargetStand ?? 'G1'] ?? GA_BAY_COORDS[s.gaTargetStand ?? 'GA1'];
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

        // Serviced vehicles stay between the stands, clear of the taxilane
        fuelTanker.position.set(-11, 0, -1);
        fuelTanker.rotation.y = 0;
        cateringTruck.position.set(25, 0, -2);
        cateringTruck.rotation.y = 0;
        // Traffic: an aircraft taxiing to B and one parked aircraft starting its engines
        heroJet.group.position.set(-70 + ((elapsed * 4.5) % 125), 0, 12.5);
        heroJet.group.rotation.y = Math.PI / 2;
        const startId = STARTING_CYCLE[Math.floor(elapsed / 16) % STARTING_CYCLE.length];
        const startSpec = MAIN_STANDS.find((st) => st.id === startId)!;
        Object.entries(parkedAirliners).forEach(([id, ac]) => {
          (ac.beacon.material as THREE.MeshStandardMaterial).emissiveIntensity = id === startId ? beaconGlow * 2 : 0;
          ac.beacon.scale.setScalar(id === startId ? 2.6 : 1);
        });
        impact.visible = true;
        impact.position.set(startSpec.x, 7.5, STAND_Z);
        impact.scale.setScalar(0.35 + Math.abs(Math.sin(elapsed * 5)) * 0.35);

        const fire = (kind: DriveEventKind, stand?: string) => {
          if (elapsed - (lastDriveEvent[kind] ?? -99) < 6) return;
          lastDriveEvent[kind] = elapsed;
          s.onDriveEvent?.(kind, stand);
        };
        const clr = s.driveClearanceRef?.current;
        if (zInfo.authority === 'oc' && clr && !clr.oc) fire('no_oc');
        if (zInfo.authority === 'kl' && clr && !clr.kl) fire('no_kl');
        if (Math.hypot(driveState.x - heroJet.group.position.x, driveState.z - 12.5) < 10) fire('too_close');
        if (
          parkingMode === 'angled_45' &&
          driveState.z < -15 &&
          Math.abs(driveState.x - startSpec.x) < 7 &&
          Math.abs(driveState.speed) > 1 &&
          !DEFLECTOR_STANDS.includes(startId)
        ) {
          fire('blast_road', startId);
        }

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
        const jbYaw = PARK_YAW;
        heroJet.group.position.set(st.x, 0, st.z - 2.5);
        heroJet.group.rotation.y = jbYaw;

        // Show deflector vs no-deflector rings across Stands 1..7
        MAIN_STANDS.forEach((item) => {
          const pad = standPads[item.id];
          if (!pad) return;
          const mat = pad.material as THREE.MeshBasicMaterial;
          if (!s.reveal) {
            const sel = s.selectedIds?.includes(item.id);
            mat.color.set(sel ? 0xfacc15 : 0x38bdf8);
            mat.opacity = sel ? 0.8 : 0.3;
          } else if (DEFLECTOR_STANDS.includes(item.id)) {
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

        if (crash?.kind === 'blast') {
          placeBlast(st.x, st.z - 2.5, jbYaw, 11.5, elapsed - crashStart);
          jetBlastHandle.plumes.forEach((pl) => {
            const cycle = (elapsed * 3.2 + (pl.userData.offset as number)) % 1;
            pl.position.z = (pl.userData.baseZ as number) - cycle * 24;
            pl.scale.setScalar(0.9 + cycle * 1.6);
          });
        }

        // Fuel tanker parked near adjacent stand to illustrate refueling ban warning
        fuelTanker.visible = s.roadActor === 'vehicle' && !crash;
        fuelTanker.position.set(st.x - 9 + ((elapsed * 1.2) % 3), 0, -19.8);
        fuelTanker.rotation.y = Math.PI / 2;
        roadPerson.group.visible = s.roadActor === 'person' && !crash;
        roadPerson.group.position.set(st.x - 8, 0, -19.8);
        roadPerson.group.rotation.y = Math.PI / 2;
        updateMarshallerPose(roadPerson, 'idle', elapsed);

        followMe.group.position.set(st.x - 14, 0, 14);
        followMe.group.rotation.y = Math.PI / 2;
      } else if (s.mode === 'engine_test') {
        const done = s.engineTestStepsDone ?? [];
        const testActive = Boolean(s.engineTestActive);
        MAIN_STANDS.forEach((item) => {
          const mat = standPads[item.id].material as THREE.MeshBasicMaterial;
          mat.color.set(0x38bdf8);
          mat.opacity = s.reveal ? 0 : 0.35;
        });
        // The aircraft appears on Stand 7 only after the stand question has been answered
        heroJet.group.visible = Boolean(s.reveal);
        heroJet.group.position.set(-59.5, 0, -3.5);
        heroJet.group.rotation.y = 0; // Nose facing south (+Z), high-power blast north (-Z) across Service Road!

        stopBarrier.visible = done.includes('stop_sign');
        fuelBaseRing.visible = done.includes('fuel_base');
        securityRing.visible = done.includes('security_evac');

        jetBlastHandle.group.visible = Boolean(s.reveal);
        jetBlastHandle.group.position.set(-59.5, 0, -3.5);
        jetBlastHandle.group.rotation.y = 0;
        const speedMult = testActive ? 3.2 : 1.0;
        jetBlastHandle.plumes.forEach((p) => {
          const cycle = (elapsed * speedMult + (p.userData.offset as number)) % 1;
          p.position.z = (p.userData.baseZ as number) - cycle * (testActive ? 22 : 12);
          p.scale.setScalar(0.9 + cycle * (testActive ? 1.5 : 0.7));
        });

        followMe.group.position.set(-45.5, 0, 13.5);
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

        // Aircraft swings onto stand 3 (nose toward the taxilane) or is parked and starting on stand 2
        if (scenario === 'pax_departure') {
          heroJet.group.position.set(34, 0, STAND_Z);
          heroJet.group.rotation.y = Math.PI / 4;
          parkedAirliners['2'].group.visible = false;
          parkedAirliners['3'].group.visible = true;
          parkedAirliners['4'].group.visible = true;
        } else {
          if (arriveKey !== scenario) {
            arriveKey = scenario;
            arriveP = 0;
          }
          const goal = clear ? 1 : halted ? arriveP : 0.62;
          arriveP = THREE.MathUtils.damp(arriveP, goal, 0.8, dt);
          const pose = arrivalPose(16, arriveP);
          heroJet.group.position.set(pose.x, 0, pose.z);
          heroJet.group.rotation.y = pose.yaw;
        }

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

        // The column itself is never shown being hit: equipment stands where the passengers would be
        paxColumn.group.visible = crash?.kind !== 'blast';
        if (crash?.kind === 'blast') placeBlast(heroJet.group.position.x, heroJet.group.position.z, heroJet.group.rotation.y, 14, elapsed - crashStart);

        // Marshaller halting aircraft if passengers are in front/adjacent
        const targetSpec = MAIN_STANDS.find((st) => st.id === activePaxStand);
        const mX = targetSpec ? targetSpec.x : 16;
        marshaller.group.position.set(mX, 0, 12.5);
        marshaller.group.rotation.y = 0;
        updateMarshallerPose(marshaller, halted || scenario === 'pax_beacon' ? 'stop' : 'idle', elapsed);
        followMe.group.position.set(mX - 10, 0, 14);
        followMe.group.rotation.y = Math.PI / 2;
      } else if (s.mode === 'refuel' || s.mode === 'stairs') {
        followMe.group.position.set(-28, 0, -19.5);
        followMe.group.rotation.y = Math.PI / 2;
      } else if (s.mode === 'fod') {
        const st = MAIN_STANDS.find((item) => item.id === (s.fodStand ?? '2'))!;
        fodBin.position.set(st.x + 10.5, 0, -13.2);
        // Service vehicle tows the FOD BOSS mat along the service road
        const vx = -60 + ((elapsed * 5 + st.x + 55) % 170);
        followMe.group.position.set(vx, 0, -19.5);
        followMe.group.rotation.y = Math.PI / 2;
        fodMat.position.set(vx - 7.4, 0, -19.5);
        fodMat.rotation.y = Math.PI / 2;
      } else if (s.mode === 'storm') {
        // Refuelling at Stand 2 until the trainee stops it
        fuelTanker.position.set(43, 0, -3);
        fuelTanker.rotation.y = 0;
        followMe.group.position.set(-28, 0, -19.5);
        followMe.group.rotation.y = Math.PI / 2;
      } else {
        // shift: busy apron in the background
        heroJet.group.position.set(-70 + ((elapsed * 4) % 125), 0, 12.5);
        heroJet.group.rotation.y = Math.PI / 2;
        followMe.group.position.set(-50 + ((elapsed * 4) % 125), 0, 12.5);
        followMe.group.rotation.y = Math.PI / 2;
        fuelTanker.position.set(-60 + ((elapsed * 3) % 100), 0, -19.8);
        fuelTanker.rotation.y = Math.PI / 2;
      }
      if (s.mode !== 'free_drive' && s.mode !== 'stairs') Object.values(parkedAirliners).forEach((ac) => ac.beacon.scale.setScalar(1));

      // Restore heroJet scale outside HS1 wingspan scenario
      if (s.mode !== 'hs1_hotspot') {
        heroJet.group.scale.setScalar(0.36);
      }

      // Smooth scripted camera preset transitions (canceled on user orbit drag)
      if (s.mode !== 'hero' && cameraLerpingRef.current) {
        if (s.cameraPreset === 'top') {
          _camGoal.set(isGa ? 91 : 0, 108, 6);
          _targetPos.set(isGa ? 91 : 0, 0, 0);
        } else if (s.cameraPreset === 'tower') {
          _camGoal.set(22, 26, -30);
          _targetPos.set(isGa ? 91 : 12, 0, 6);
        } else if (crash) {
          // Close to the point of contact, which stays above the task panel
          const tall = camera.aspect < 1;
          const hit = MAIN_STANDS.find((item) => item.id === (crash.stand ?? s.departingStand ?? s.jetBlastFocusStand ?? s.arrivalStand));
          let hx = hit?.x ?? heroJet.group.position.x;
          let hz = 6;
          if (crash.kind === 'neighbour') {
            hx += 5;
            hz = 2;
          } else if (crash.kind === 'road') {
            hx -= 2;
            hz = -16;
          } else if (crash.kind === 'blast') {
            hx = blastProps.position.x;
            hz = blastProps.position.z;
          }
          _camGoal.set(hx + 6, tall ? 34 : 27, hz + (tall ? 38 : 33));
          _targetPos.set(hx, 0, hz + (tall ? 13 : 10.5));
        } else if (isGa) {
          _camGoal.set(91, 44, 42);
          _targetPos.set(91, 0, 0);
        } else if (s.mode === 'marshalling') {
          const st = MAIN_STANDS.find((item) => item.id === (s.departingStand ?? '2'))!;
          _camGoal.set(st.x + 5, 27, 42);
          _targetPos.set(st.x + 2, 0, 9);
        } else if (s.mode === 'arrival_road') {
          const st = MAIN_STANDS.find((item) => item.id === (s.arrivalStand ?? '2'))!;
          _camGoal.set(st.x + 4, 54, 52);
          _targetPos.set(st.x - 4, 0, 10);
        } else if (s.mode === 'departure_obstacle') {
          const ob = MAIN_STANDS.find((item) => item.id === s.obstacles?.[0]?.stand);
          const fx = ob ? ob.x : -20;
          _camGoal.set(fx + 4, ob ? 26 : 50, ob ? 44 : 66);
          _targetPos.set(fx, 0, 10);
        } else if (s.mode === 'priorities') {
          _camGoal.set(-6, 56, 62);
          _targetPos.set(-6, 0, 12);
        } else if (s.mode === 'refuel') {
          const tall = camera.aspect < 1;
          _camGoal.set(SERVICE_STAND.x - 5, tall ? 27 : 15, tall ? 19 : 15);
          _targetPos.set(SERVICE_STAND.x - 2.6, 0, tall ? 1.5 : 1);
        } else if (s.mode === 'stairs') {
          const tall = camera.aspect < 1;
          _camGoal.set(SERVICE_STAND.x + 13, tall ? 14 : 8.5, tall ? 11 : 6.5);
          _targetPos.set(SERVICE_STAND.x + 7, 0, tall ? -2.2 : -2.4);
        } else if (s.mode === 'fod') {
          const st = MAIN_STANDS.find((item) => item.id === (s.fodStand ?? '2'))!;
          const tall = camera.aspect < 1;
          _camGoal.set(st.x, tall ? 34 : 25, tall ? 23 : 20);
          _targetPos.set(st.x, 0, tall ? 3 : 2.5);
        } else if (s.mode === 'storm') {
          _camGoal.set(18, 46, 66);
          _targetPos.set(18, 0, -2);
        } else if (s.mode === 'shift' || s.mode === 'handover') {
          _camGoal.set(0, 60, 70);
          _targetPos.set(0, 0, 14);
        } else if (s.mode === 'jet_blast') {
          _camGoal.set(20, 44, 48);
          _targetPos.set(16, 0, -10);
        } else if (s.mode === 'engine_test') {
          _camGoal.set(-74, 50, 50);
          _targetPos.set(-75, 0, 0);
        } else if (s.mode === 'toga_blast') {
          _camGoal.set(20, 56, 128);
          _targetPos.set(10, 0, 42);
        } else if (s.mode === 'hs1_hotspot') {
          _camGoal.set(62, 46, 56);
          _targetPos.set(62, 0, 22);
        } else if (s.mode === 'passenger_blast') {
          _camGoal.set((s.paxTerminal ?? 'T1') === 'T2' ? -24 : 10, 40, 44);
          _targetPos.set((s.paxTerminal ?? 'T1') === 'T2' ? -22 : 12, 0, -14);
        } else if (s.mode === 'zones' || s.mode === 'driver' || s.mode === 'vehicles') {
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
      stormSky.dispose();
      rainGeo.dispose();
      rainMat.dispose();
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
        const showWeatherBadge = weather !== 'clear' && props.mode !== 'hero';
        const showHeatmapLegend = hm !== 'off' && props.mode !== 'hero';
        const showLegend =
          showHeatmapLegend ||
          props.mode === 'zones' ||
          (props.reveal && (props.mode === 'jet_blast' || props.mode === 'toga_blast' || props.mode === 'hs1_hotspot')) ||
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
          {props.reveal && props.mode === 'jet_blast' && (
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
          {props.reveal && props.mode === 'toga_blast' && (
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
          {props.reveal && props.mode === 'hs1_hotspot' && (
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
