import React from 'react';
import { CloudFog, CloudLightning, CloudRain, Compass, EyeOff, Footprints, Layers, Plane, Sun, Moon, Sunset, Volume2, VolumeX, X } from 'lucide-react';
import type { HeatmapMode, PaxTerminalId } from '../../three/heatmap';
import { apronAudio } from '../../utils/audio';
import { UI_TEXT } from '../../utils/i18n';
import { PARKING_MODES } from '../../utils/progressStore';
import type { AppLang, LightingMode, ParkingMode, WeatherMode } from '../../utils/progressStore';
import type { CameraPreset } from '../TivatAirport3D';

export interface DisplaySettingsProps {
  language: AppLang;
  missionId: string;
  onClose: () => void;
  camera: CameraPreset;
  onCamera: (c: CameraPreset) => void;
  weather: WeatherMode;
  onWeather: (w: WeatherMode) => void;
  parking: ParkingMode;
  onParking: (p: ParkingMode) => void;
  heatmap: HeatmapMode;
  onHeatmap: (h: HeatmapMode) => void;
  paxRoute: boolean;
  onPaxRoute: (v: boolean) => void;
  paxTerminal: PaxTerminalId;
  onPaxTerminal: (t: PaxTerminalId) => void;
  paxStand: string;
  onPaxStand: (s: string) => void;
  blast: boolean;
  onBlast: (v: boolean) => void;
  lighting: LightingMode;
  onLighting: () => void;
  sound: boolean;
  onSound: () => void;
}

const WEATHER: { id: WeatherMode; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'clear', icon: Sun },
  { id: 'rain', icon: CloudRain },
  { id: 'fog', icon: CloudFog },
  { id: 'low_vis', icon: EyeOff },
  { id: 'storm', icon: CloudLightning },
];

const Chip: React.FC<{ active: boolean; onClick: () => void; disabled?: boolean; children: React.ReactNode }> = ({ active, onClick, disabled, children }) => (
  <button
    type="button"
    aria-pressed={active}
    disabled={disabled}
    onClick={() => {
      apronAudio.playClick();
      onClick();
    }}
    className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition active:scale-[0.97] disabled:opacity-45 ${
      active ? 'bg-[#0B3B60] text-white' : 'bg-[#F1F5F9] text-[#334155]'
    }`}
  >
    {children}
  </button>
);

const Group: React.FC<{ icon: React.ComponentType<{ className?: string }>; label: string; children: React.ReactNode; note?: string }> = ({ icon: Icon, label, children, note }) => (
  <div>
    <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
      <Icon className="h-3.5 w-3.5" />
      {label}
    </p>
    <div className="grid grid-cols-2 gap-1.5">{children}</div>
    {note && <p className="mt-1 text-[11px] leading-snug text-[#64748B]">{note}</p>}
  </div>
);

/** All view settings in one side panel, separate from questions and answers. */
export const DisplaySettings: React.FC<DisplaySettingsProps> = (p) => {
  const isEn = p.language === 'en';
  const t = UI_TEXT[p.language];
  const freeView = p.missionId === 'zones' || p.missionId === 'shift' || p.missionId === 'free_drive';
  const cams: { id: CameraPreset; label: string }[] = [
    { id: 'default', label: t.game.camDefault },
    { id: 'tower', label: t.game.camTower },
    { id: 'top', label: t.game.camTop },
    ...(p.missionId === 'free_drive' ? [{ id: 'chase' as CameraPreset, label: t.game.camChase }] : []),
  ];
  const heat: { id: HeatmapMode; label: string }[] = [
    { id: 'off', label: isEn ? 'Off' : 'Isključeno' },
    { id: 'blast', label: 'Jet Blast' },
    { id: 'fod', label: 'FOD' },
    { id: 'combined', label: isEn ? 'All' : 'Sve' },
  ];
  return (
    <aside
      aria-label={isEn ? 'Display settings' : 'Podešavanja prikaza'}
      className="absolute top-0 right-0 bottom-0 z-30 flex w-[270px] max-w-[86%] flex-col border-l border-[#CBD5E1] bg-white shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-[#E2E8F0] py-1.5 pr-1.5 pl-4">
        <h2 className="text-sm font-bold text-[#0E2439]">{isEn ? 'Display settings' : 'Podešavanja prikaza'}</h2>
        <button type="button" onClick={p.onClose} aria-label={t.game.close} className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#334155] active:bg-[#F1F5F9]">
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <Group icon={Compass} label={t.game.camera}>
          {cams.map((c) => (
            <Chip key={c.id} active={p.camera === c.id} onClick={() => p.onCamera(c.id)}>{c.label}</Chip>
          ))}
        </Group>
        <Group icon={Sun} label={t.weather.label}>
          {WEATHER.map(({ id, icon: Icon }) => (
            <Chip key={id} active={p.weather === id} onClick={() => p.onWeather(id)}>
              <Icon className="h-3.5 w-3.5" />
              {t.weather.options[id]}
            </Chip>
          ))}
        </Group>
        <Group
          icon={Plane}
          label={t.parking.label}
          note={freeView ? t.parking.shortHint[p.parking] : isEn ? 'This mission uses the layout from the procedure. You can change it in Zones, Shift and Free Drive.' : 'Ova misija koristi raspored iz procedure. Mijenja se u misijama Zone, Smjena i Slobodna vožnja.'}
        >
          {PARKING_MODES.map((m) => (
            <Chip key={m} active={freeView ? p.parking === m : m === 'angled_45'} disabled={!freeView} onClick={() => p.onParking(m)}>{t.parking.options[m]}</Chip>
          ))}
        </Group>
        <Group icon={Layers} label={isEn ? 'Risk map' : 'Mapa rizika'}>
          {heat.map((h) => (
            <Chip key={h.id} active={p.heatmap === h.id} onClick={() => p.onHeatmap(h.id)}>{h.label}</Chip>
          ))}
        </Group>
        {p.missionId !== 'passenger_blast' && (
          <Group icon={Footprints} label={isEn ? 'Passenger route' : 'Put putnika'}>
            <Chip active={p.paxRoute} onClick={() => p.onPaxRoute(!p.paxRoute)}>{p.paxRoute ? (isEn ? 'Shown' : 'Prikazan') : isEn ? 'Hidden' : 'Sakriven'}</Chip>
            <select
              aria-label={isEn ? 'Passenger target stand' : 'Ciljna parking pozicija putnika'}
              value={p.paxStand}
              onChange={(e) => p.onPaxStand(e.target.value)}
              className="min-h-[40px] rounded-lg border border-[#CBD5E1] bg-white px-2 text-xs font-semibold text-[#0E2439]"
            >
              {['1', '2', '3', '4', '5', '5A', '6', '7'].map((s) => (
                <option key={s} value={s}>{isEn ? `Stand ${s}` : `Pozicija ${s}`}</option>
              ))}
            </select>
            {(['T1', 'T2'] as PaxTerminalId[]).map((x) => (
              <Chip key={x} active={p.paxTerminal === x} onClick={() => p.onPaxTerminal(x)}>{isEn ? `Terminal ${x[1]}` : `Terminal ${x[1]}`}</Chip>
            ))}
          </Group>
        )}
        <Group icon={Volume2} label={isEn ? 'Light and sound' : 'Svjetlo i zvuk'}>
          <Chip active={p.lighting !== 'day'} onClick={p.onLighting}>
            {p.lighting === 'day' ? <Sun className="h-3.5 w-3.5" /> : p.lighting === 'golden' ? <Sunset className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            {p.lighting === 'day' ? (isEn ? 'Day' : 'Dan') : p.lighting === 'golden' ? (isEn ? 'Sunset' : 'Zalazak') : isEn ? 'Night, floodlights' : 'Noć, reflektori'}
          </Chip>
          <Chip active={p.sound} onClick={p.onSound}>
            {p.sound ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            {p.sound ? (isEn ? 'Sound on' : 'Zvuk uklj.') : isEn ? 'Sound off' : 'Zvuk isklj.'}
          </Chip>
          {p.missionId === 'free_drive' && (
            <Chip active={p.blast} onClick={() => p.onBlast(!p.blast)}>{p.blast ? t.game.hideBlast : t.game.showBlast}</Chip>
          )}
        </Group>
      </div>
    </aside>
  );
};
