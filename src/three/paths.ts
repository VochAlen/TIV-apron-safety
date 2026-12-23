import { NORTH_FROM_ROW_DEG } from '../data/apronChart';
import type { ParkingMode } from '../utils/progressStore';

/**
 * Kinematic taxi paths. Yaw convention: forward = (sin(yaw), cos(yaw)), so
 * 0 = nose south (runway), +90° = east (TWY B), -90° = west (TWY A).
 * An aircraft always moves in the direction of its nose.
 */
export interface Pose {
  x: number;
  z: number;
  yaw: number;
}

type Segment = { len: number } | { to: number; r: number };

export const TAXILANE_Z = 12.5;
export const STAND_Z = -4.5;
export const PARK_YAW = Math.PI / 4;
/** True north in the scene: 40.3° from the stand row (1 → 7) towards the terminal, i.e. towards the fuel tanks. */
export const NORTH_YAW = ((270 - NORTH_FROM_ROW_DEG) * Math.PI) / 180;

/** Heading of parked aircraft for each parking layout. */
export function parkingYaw(mode: ParkingMode): number {
  return mode === 'north' ? NORTH_YAW : mode === 'standard' ? Math.PI : PARK_YAW;
}

function segLength(from: number, s: Segment): number {
  return 'len' in s ? s.len : Math.abs(s.to - from) * s.r;
}

function advance(p: Pose, s: Segment, d: number): Pose {
  if ('len' in s) {
    return { x: p.x + Math.sin(p.yaw) * d, z: p.z + Math.cos(p.yaw) * d, yaw: p.yaw };
  }
  const dir = Math.sign(s.to - p.yaw) || 1;
  const yaw = p.yaw + (dir * d) / s.r;
  return {
    x: p.x + dir * s.r * (Math.cos(p.yaw) - Math.cos(yaw)),
    z: p.z + dir * s.r * (Math.sin(yaw) - Math.sin(p.yaw)),
    yaw,
  };
}

function walk(start: Pose, segs: Segment[], dist: number): Pose {
  let p = start;
  let left = Math.max(0, dist);
  for (let i = 0; i < segs.length; i++) {
    const L = segLength(p.yaw, segs[i]);
    if (left <= L) return advance(p, segs[i], left);
    p = advance(p, segs[i], L);
    left -= L;
  }
  return p;
}

const DEPART_B: Segment[] = [
  { to: 0, r: 6 },
  { len: 4.76 },
  { to: Math.PI / 2, r: 8 },
  { len: 120 },
];
const DEPART_A: Segment[] = [{ to: -Math.PI / 2, r: 9.96 }, { len: 120 }];

/** Self-powered departure: always starts with a RIGHT turn away from the neighbouring aircraft. */
export function departurePose(standX: number, twy: 'A' | 'B', dist: number): Pose {
  return walk({ x: standX, z: STAND_Z, yaw: PARK_YAW }, twy === 'B' ? DEPART_B : DEPART_A, dist);
}

/** What happens when the crew does NOT turn right: straight ahead along the parking heading. */
export function straightOutPose(standX: number, dist: number): Pose {
  return walk({ x: standX, z: STAND_Z, yaw: PARK_YAW }, [{ len: 40 }], dist);
}

const ARRIVE: Segment[] = [
  { len: 22 },
  { to: -Math.PI, r: 4 },
  { len: 12.3 },
  { to: -1.5 * Math.PI, r: 4 },
  { to: -1.75 * Math.PI, r: 4 },
  { len: 3.06 },
];
const ARRIVE_START: Pose = { x: 0, z: TAXILANE_Z, yaw: -Math.PI / 2 };
export const ARRIVAL_LENGTH = (() => {
  let yaw = ARRIVE_START.yaw;
  let sum = 0;
  ARRIVE.forEach((s) => {
    sum += segLength(yaw, s);
    if ('to' in s) yaw = s.to;
  });
  return sum;
})();
const ARRIVE_END = walk(ARRIVE_START, ARRIVE, ARRIVAL_LENGTH);

/** Self-powered arrival from TWY B: turn onto the stand and swing round, nose toward the taxilane. */
export function arrivalPose(standX: number, progress: number): Pose {
  const p = walk(ARRIVE_START, ARRIVE, Math.min(1, Math.max(0, progress)) * ARRIVAL_LENGTH);
  return { x: p.x - ARRIVE_END.x + standX, z: p.z - ARRIVE_END.z + STAND_Z, yaw: p.yaw };
}

/** Half wingspan of a Code C aircraft in scene units, and metres → scene units. */
export const M = 0.36;
export const HALF_WING = 6.2;
/** z of the vehicle centre so that `gapM` metres remain between wingtip path and vehicle. */
export function obstacleZ(gapM: number, halfWidth = 1.28): number {
  return TAXILANE_Z - HALF_WING - gapM * M - halfWidth;
}
