import type { SceneStateProps } from '../components/TivatAirport3D';
import type { AppLang } from '../utils/progressStore';

export interface Txt {
  cg: string;
  en: string;
}
export const tx = (cg: string, en: string): Txt => ({ cg, en });
export const same = (v: string): Txt => ({ cg: v, en: v });
export const pick = (t: Txt, lang: AppLang): string => (lang === 'en' ? t.en : t.cg);

export type RoleId = 'vozac' | 'parker' | 'followme' | 'dispecer' | 'kontrolor' | 'stjuardesa';

export const ROLES: { id: RoleId; label: Txt; missions: string[] }[] = [
  {
    id: 'vozac',
    label: tx('Vozač vozila', 'Vehicle driver'),
    missions: ['fod', 'storm', 'refuel', 'stairs', 'zones', 'arrival_road', 'jet_blast', 'hs1_hotspot', 'free_drive', 'shift'],
  },
  {
    id: 'parker',
    label: tx('Parker-signalista', 'Marshaller'),
    missions: ['fod', 'storm', 'stairs', 'marshalling', 'priorities', 'departure_obstacle', 'passenger_blast', 'toga_blast', 'shift'],
  },
  {
    id: 'followme',
    label: tx('FOLLOW ME', 'FOLLOW ME'),
    missions: ['fod', 'storm', 'zones', 'departure_obstacle', 'priorities', 'hs1_hotspot', 'passenger_blast', 'free_drive', 'shift'],
  },
  {
    id: 'dispecer',
    label: tx('Dispečer saobraćaja', 'Traffic dispatcher'),
    missions: ['fod', 'storm', 'refuel', 'ga_combined', 'ga_dispatch', 'engine_test', 'jet_blast', 'shift'],
  },
  {
    id: 'kontrolor',
    label: tx('Kontrolor opsluživanja', 'Turnaround coordinator'),
    missions: ['fod', 'storm', 'refuel', 'stairs', 'arrival_road', 'jet_blast', 'passenger_blast', 'ga_dispatch', 'shift'],
  },
  {
    id: 'stjuardesa',
    label: tx('Zemaljska stjuardesa', 'Ground stewardess'),
    missions: ['fod', 'storm', 'stairs', 'passenger_blast', 'jet_blast', 'shift'],
  },
];

export interface BankQuestion {
  id: string;
  /** Questions of one group test the same rule; a quiz takes at most two per group. */
  group: string;
  mission: string;
  roles: RoleId[];
  ref: string;
  q: Txt;
  /** The correct answer is always first here; options are shuffled when shown. */
  options: Txt[];
  why: Txt;
}

export type ScenePatch = Partial<SceneStateProps>;

export interface RoundOption {
  id: string;
  label: Txt;
  ok: boolean;
}

export interface Round {
  id: string;
  title: Txt;
  prompt: Txt;
  ref: string;
  options: RoundOption[];
  multi?: boolean;
  /** Keep options in the given order (stand numbers, zones). */
  ordered?: boolean;
  why: Txt;
  scene?: ScenePatch;
  after?: (ok: boolean) => ScenePatch;
  seconds?: number;
  /** 3D click tag prefix that maps to option ids, e.g. "ga:" */
  clickPrefix?: string;
}

export function shuffle<T>(list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const oneOf = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

export const PASS_PERCENT = 80;
