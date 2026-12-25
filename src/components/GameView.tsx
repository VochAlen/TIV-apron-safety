import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Radio, RotateCcw, Settings2 } from 'lucide-react';
import { MISSIONS, ZoneAuthority } from '../data/procedureData';
import { agreementLines } from '../data/smatsaAgreement';
import type { RoleId, ScenePatch } from '../game/types';
import type { HeatmapMode, PaxTerminalId } from '../three/heatmap';
import { apronAudio } from '../utils/audio';
import { getMissionCopy, UI_TEXT } from '../utils/i18n';
import type { AppLang, LightingMode, ParkingMode, WeatherMode } from '../utils/progressStore';
import { stopSpeech } from '../utils/tts';
import { DisplaySettings } from './game/DisplaySettings';
import { FodMission } from './game/FodMission';
import { TeamworkMission } from './game/TeamworkMission';
import { HandoverMission } from './game/HandoverMission';
import { RefuelMission } from './game/RefuelMission';
import { StairsMission } from './game/StairsMission';
import { FreeDrivePanel } from './game/FreeDrivePanel';
import { MarshallingMission } from './game/MarshallingMission';
import { RoundMission } from './game/RoundMission';
import { SpeakButton } from './SpeakButton';
import { CameraPreset, DriveEventKind, DriveInput, SceneMode, TivatAirport3D } from './TivatAirport3D';

interface GameViewProps {
  initialMissionId?: string;
  completedMissions: Record<string, { score: number; completedAt: string }>;
  soundEnabled: boolean;
  lightingMode: LightingMode;
  weatherMode: WeatherMode;
  parkingMode: ParkingMode;
  language: AppLang;
  onToggleSound: () => void;
  onToggleLighting: () => void;
  onChangeWeather: (mode: WeatherMode) => void;
  onChangeParkingMode: (mode: ParkingMode) => void;
  onCompleteMission: (missionId: string, score: number) => void;
  onFodWalk: () => void;
  role: RoleId | null;
}

export const GameView: React.FC<GameViewProps> = ({
  initialMissionId = 'zones',
  completedMissions,
  soundEnabled,
  lightingMode,
  weatherMode,
  parkingMode,
  language,
  onToggleSound,
  onToggleLighting,
  onChangeWeather,
  onChangeParkingMode,
  onCompleteMission,
  onFodWalk,
  role,
}) => {
  const isEn = language === 'en';
  const t = UI_TEXT[language];
  const [missionId, setMissionId] = useState(initialMissionId);
  /** Changing the key restarts the mission with a fresh set of questions. */
  const [runKey, setRunKey] = useState(0);
  const [scene, setSceneState] = useState<ScenePatch>({});
  const [dockOpen, setDockOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [radioOpen, setRadioOpen] = useState(false);

  // Display settings
  const [camera, setCamera] = useState<CameraPreset>(initialMissionId === 'free_drive' ? 'chase' : 'default');
  const [heatmap, setHeatmap] = useState<HeatmapMode>('off');
  const [paxRoute, setPaxRoute] = useState(false);
  const [paxTerminal, setPaxTerminal] = useState<PaxTerminalId>('T1');
  const [paxStand, setPaxStand] = useState('2');
  const [showBlast, setShowBlast] = useState(false);

  // Free drive
  const driveInputRef = useRef<DriveInput>({ forward: 0, turn: 0 });
  const clearanceRef = useRef({ oc: false, kl: false });
  const lastAuthority = useRef<ZoneAuthority>('free');
  const [clearance, setClearance] = useState({ oc: false, kl: false });
  const [violations, setViolations] = useState(0);
  const [driveMsg, setDriveMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [liveZone, setLiveZone] = useState<{ name: string; authority: ZoneAuthority } | null>(null);

  const clickRef = useRef<((tag: string) => void) | null>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const setScene = useCallback((patch: ScenePatch) => setSceneState((prev) => ({ ...prev, ...patch })), []);
  const registerClick = useCallback((fn: ((tag: string) => void) | null) => {
    clickRef.current = fn;
  }, []);
  const scrollDock = useCallback(() => dockRef.current?.scrollTo({ top: 0 }), []);

  useEffect(() => () => stopSpeech(), []);

  // Keep the active mission visible in the selector, also when launched from another tab
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(`[data-mission="${missionId}"]`);
    const bar = el?.parentElement;
    if (el && bar) bar.scrollTo({ left: el.offsetLeft - (bar.clientWidth - el.clientWidth) / 2 });
  }, [missionId]);

  const updateClearance = (next: { oc: boolean; kl: boolean }) => {
    clearanceRef.current = next;
    setClearance(next);
  };

  const start = useCallback((id: string) => {
    apronAudio.playClick();
    stopSpeech();
    setSceneState({});
    setMissionId(id);
    setRunKey((k) => k + 1);
    setDockOpen(true);
    setRadioOpen(false);
    setViolations(0);
    setDriveMsg(null);
    clearanceRef.current = { oc: false, kl: false };
    setClearance({ oc: false, kl: false });
    setCamera(id === 'free_drive' ? 'chase' : 'default');
  }, []);

  useEffect(() => {
    if (initialMissionId !== missionId) start(initialMissionId);
    // Only react to a mission launched from another tab
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMissionId]);

  const missionIdx = MISSIONS.findIndex((m) => m.id === missionId);
  const nextMission = MISSIONS[missionIdx + 1];

  const onZoneChanged = (name: string, authority: ZoneAuthority) => {
    setLiveZone({ name, authority });
    // A clearance ends once the vehicle is back on a surface that needs none
    if (authority === 'free' && lastAuthority.current !== 'free') updateClearance({ oc: false, kl: false });
    lastAuthority.current = authority;
  };

  const onDriveEvent = (kind: DriveEventKind, stand?: string) => {
    if (missionId !== 'free_drive') return;
    apronAudio.playWarning();
    setViolations((v) => v + 1);
    const text: Record<DriveEventKind, string> = {
      no_oc: isEn ? 'You entered the stand taxilane without OC clearance (PRO. 5.1).' : 'Ušao si na rulnu stazu do parkirnog mjesta bez odobrenja OC (PRO. 5.1).',
      no_kl: isEn ? 'You entered an ATC area without ATC clearance (PRO. 5.1).' : 'Ušao si u prostor AKL bez odobrenja KL (PRO. 5.1).',
      too_close: isEn ? 'Too close to a taxiing aircraft. The taxilane must be clear for safe taxi (PRO. 3).' : 'Preblizu si avionu koji se kreće. Za sigurno voženje rulna staza mora biti slobodna (PRO. 3).',
      blast_road: isEn
        ? `Stand ${stand} is starting engines and has no deflectors. Vehicles may not pass there (PRO.03.07, 5.4).`
        : `Avion na poziciji ${stand} startuje motore, a pozicija nema deflektore. Vozilima je tu prolaz zabranjen (PRO.03.07, 5.4).`,
    };
    setDriveMsg({ ok: false, text: text[kind] });
  };

  const requestClearance = (who: 'oc' | 'kl') => {
    apronAudio.playRadioChirp();
    updateClearance({ ...clearanceRef.current, [who]: true });
    setDriveMsg({
      ok: true,
      text: who === 'oc'
        ? isEn ? 'OC: approved to enter the stand taxilane. The clearance ends when you leave it.' : 'OC: odobren izlazak na rulnu stazu do parkirnog mjesta. Odobrenje prestaje kada je napustiš.'
        : isEn ? 'ATC: approved. Read back the clearance and report when you vacate.' : 'KL: odobreno. Ponovi odobrenje (readback) i javi napuštanje.',
    });
  };

  const zoneBg = liveZone?.authority === 'kl' ? 'bg-[#C2410C]' : liveZone?.authority === 'oc' ? 'bg-[#A16207]' : 'bg-[#15803D]';
  const radio = [
    { title: isEn ? 'Vehicle partly on the taxilane' : 'Vozilo manjim dijelom na stazi', section: '10.2.1 · Opcija 2', lines: agreementLines('p_10_2_1_op2') },
    { title: isEn ? 'Taxilane blocked' : 'Staza značajno zauzeta', section: '10.2.1 · Opcija 3', lines: agreementLines('p_10_2_1_op3') },
  ];
  const missionProps = {
    missionId,
    language,
    setScene,
    registerClick,
    onPassed: onCompleteMission,
    onNext: nextMission ? () => start(nextMission.id) : undefined,
    onScroll: scrollDock,
  };

  return (
    <div className="relative flex h-[calc(100dvh-154px)] min-h-[480px] w-full flex-col overflow-hidden bg-[#CDE4F7]">
      {/* Mission selector */}
      <div className="no-scrollbar z-20 flex shrink-0 items-center gap-2 overflow-x-auto border-b border-[#0B3B60]/10 bg-white px-3 py-2">
        {MISSIONS.map((m) => {
          const active = m.id === missionId;
          const done = Boolean(completedMissions[m.id]);
          return (
            <button
              key={m.id}
              type="button"
              data-mission={m.id}
              onClick={() => start(m.id)}
              className={`flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-3 text-left text-xs font-semibold transition active:scale-[0.98] ${
                active ? 'bg-[#0B3B60] text-white' : 'bg-[#F1F5F9] text-[#0E2439] hover:bg-[#E2E8F0]'
              }`}
            >
              <span className="font-mono-num opacity-75">{m.number}</span>
              <span className="whitespace-nowrap">{getMissionCopy(m, language).title}</span>
              {done && <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#4ADE80]' : 'text-[#15803D]'}`} />}
            </button>
          );
        })}
      </div>

      <div className="relative flex-1 overflow-hidden">
        <TivatAirport3D
          {...scene}
          mode={scene.sceneAs ?? (missionId as SceneMode)}
          lightingMode={lightingMode}
          weatherMode={scene.weatherMode ?? weatherMode}
          parkingMode={parkingMode}
          language={language}
          cameraPreset={camera}
          heatmapMode={heatmap}
          showPaxRoute={paxRoute}
          paxTerminal={paxTerminal}
          paxTargetStand={scene.paxTargetStand ?? (missionId === 'passenger_blast' ? '4' : paxStand)}
          jetBlastShowOverlay={showBlast}
          driveInputRef={driveInputRef}
          driveClearanceRef={clearanceRef}
          onDriveEvent={onDriveEvent}
          onZoneChanged={onZoneChanged}
          onObjectClicked={(tag) => clickRef.current?.(tag)}
        />

        {/* View controls */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
          <button
            type="button"
            data-settings
            onClick={() => {
              apronAudio.playClick();
              setSettingsOpen((v) => !v);
            }}
            aria-expanded={settingsOpen}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white px-3 text-xs font-semibold text-[#0E2439] shadow active:scale-[0.98]"
          >
            <Settings2 className="h-4 w-4" />
            {isEn ? 'Display' : 'Prikaz'}
          </button>
          <button
            type="button"
            onClick={() => start(missionId)}
            aria-label={t.game.resetAria}
            title={t.game.resetAria}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white text-[#0E2439] shadow active:scale-[0.98]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        {missionId === 'free_drive' && liveZone && (
          <div className={`pointer-events-none absolute top-14 left-3 z-10 rounded-xl px-3 py-2 text-xs font-semibold text-white shadow ${zoneBg}`}>
            <div>{liveZone.name}</div>
            <div className="text-[11px] font-normal">
              {liveZone.authority === 'free' ? t.game.authFree : liveZone.authority === 'oc' ? t.game.authOc : t.game.authKl}
            </div>
          </div>
        )}

        {/* Task dock: questions, answers and text-to-speech only */}
        <div className="absolute right-0 bottom-0 left-0 z-20 mx-auto max-w-2xl px-2 pb-2 sm:px-4">
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setDockOpen((v) => !v)}
              className="flex min-h-[36px] items-center gap-1.5 rounded-t-xl bg-[#0E2439] px-4 text-xs font-semibold text-white shadow"
            >
              {dockOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
              <span>{dockOpen ? t.game.hidePanel : t.game.showTask}</span>
            </button>
          </div>
          {/* Hidden, not unmounted, so answers and timers survive collapsing the panel */}
          <div
            ref={dockRef}
            data-dock
            className={`max-h-[46dvh] overflow-y-auto rounded-2xl border border-[#CBD5E1] bg-white p-3.5 text-[#0E2439] shadow-2xl ${dockOpen ? '' : 'hidden'}`}
          >
            {missionId === 'free_drive' ? (
              <FreeDrivePanel
                language={language}
                clearance={clearance}
                violations={violations}
                message={driveMsg}
                onRequest={requestClearance}
                setDrive={(forward, turn) => {
                  driveInputRef.current.forward = forward;
                  driveInputRef.current.turn = turn;
                }}
              />
            ) : missionId === 'fod' ? (
              <FodMission key={runKey} {...missionProps} onWalkDone={onFodWalk} />
            ) : missionId === 'refuel' ? (
              <RefuelMission key={runKey} {...missionProps} />
            ) : missionId === 'stairs' ? (
              <StairsMission key={runKey} {...missionProps} />
            ) : missionId === 'handover' ? (
              <HandoverMission key={runKey} {...missionProps} />
            ) : missionId === 'teamwork' ? (
              <TeamworkMission key={runKey} {...missionProps} role={role} />
            ) : missionId === 'marshalling' ? (
              <MarshallingMission key={runKey} {...missionProps} />
            ) : (
              <RoundMission key={`${missionId}_${runKey}`} {...missionProps} />
            )}
            {missionId === 'departure_obstacle' && (
              <button
                type="button"
                onClick={() => setRadioOpen(true)}
                className="mt-2 inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#0B3B60] underline underline-offset-4"
              >
                <Radio className="h-3.5 w-3.5" />
                {t.game.radioTitle}
              </button>
            )}
          </div>
        </div>

        {settingsOpen && (
          <DisplaySettings
            language={language}
            missionId={missionId}
            onClose={() => setSettingsOpen(false)}
            camera={camera}
            onCamera={setCamera}
            weather={weatherMode}
            onWeather={onChangeWeather}
            parking={parkingMode}
            onParking={onChangeParkingMode}
            heatmap={heatmap}
            onHeatmap={setHeatmap}
            paxRoute={paxRoute}
            onPaxRoute={setPaxRoute}
            paxTerminal={paxTerminal}
            onPaxTerminal={(v) => {
              setPaxTerminal(v);
              setPaxRoute(true);
            }}
            paxStand={paxStand}
            onPaxStand={(v) => {
              setPaxStand(v);
              setPaxRoute(true);
            }}
            blast={showBlast}
            onBlast={setShowBlast}
            lighting={lightingMode}
            onLighting={onToggleLighting}
            sound={soundEnabled}
            onSound={onToggleSound}
          />
        )}
      </div>

      {radioOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0E2439]/60 sm:items-center sm:p-4">
          <div className="animate-sheet-up pb-safe max-h-[82dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-2xl font-bold text-[#0E2439]">{t.game.radioTitle}</h3>
              <button type="button" onClick={() => setRadioOpen(false)} className="min-h-[44px] rounded-xl bg-[#F1F5F9] px-4 text-xs font-semibold text-[#0E2439] active:scale-[0.98]">
                {t.game.close}
              </button>
            </div>
            {radio.map((r) => (
              <div key={r.title} className="mt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[#0E2439]">{r.title}<span className="block text-[11px] font-medium text-[#475569]">{isEn ? 'Agreement' : 'Sporazum'} {r.section}</span></p>
                  <SpeakButton id={`radio_${r.title}`} text={r.lines.map((l) => `${l.speaker}: ${l.text}`).join(' ')} compact label={t.game.readVhf} lang="cg" />
                </div>
                <div className="mt-2 space-y-2">
                  {r.lines.map((line, i) => (
                    <div key={i} className="rounded-xl bg-[#F4F7FA] p-3 text-xs leading-relaxed text-[#1E293B]">
                      <div className="font-mono-num text-[11px] font-bold text-[#0B3B60]">{line.speaker}</div>
                      <div className="mt-0.5">{line.text}</div>
                      {isEn && <div className="mt-1 text-[#475569]">{line.textEn}</div>}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
