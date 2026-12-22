import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Radio,
  RotateCcw,
  Sun,
  Sunset,
  Truck,
  Volume2,
  VolumeX,
  AlertTriangle,
} from 'lucide-react';
import {
  DEPARTURE_CASES,
  GA_CONFLICT_RULES,
  MISSIONS,
  RADIO_SCENARIO_2,
  RADIO_SCENARIO_3,
  ZoneAuthority,
  ZONES,
} from '../data/procedureData';
import { MarshallerPose } from '../three/models';
import { apronAudio } from '../utils/audio';
import { CameraPreset, DriveInput, SceneMode, TivatAirport3D } from './TivatAirport3D';

interface GameViewProps {
  initialMissionId?: string;
  completedMissions: Record<string, { score: number; completedAt: string }>;
  soundEnabled: boolean;
  lightingMode: 'day' | 'golden';
  onToggleSound: () => void;
  onToggleLighting: () => void;
  onCompleteMission: (missionId: string, score: number) => void;
}

const ARRIVAL_VEHICLES = [
  { id: 'arr_fuel', label: 'Cistijerna (Jugopetrol)', onRoad: true },
  { id: 'arr_catering', label: 'Ketering vozilo', onRoad: true },
  { id: 'arr_tug', label: 'Avio-traktor / tegljač', onRoad: true },
];

const ALL_GA_BAYS = ['GA1', 'GA2', 'GA3', 'GA4', 'GA5', 'GA6', 'GA7', 'GA8', 'GA9', 'GA10', 'GA11', 'GA12'];

export const GameView: React.FC<GameViewProps> = ({
  initialMissionId = 'zones',
  completedMissions,
  soundEnabled,
  lightingMode,
  onToggleSound,
  onToggleLighting,
  onCompleteMission,
}) => {
  const [missionId, setMissionId] = useState<string>(initialMissionId);
  const [dockExpanded, setDockExpanded] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('default');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [showRadioSheet, setShowRadioSheet] = useState(false);

  // Mission 1: Zones
  const [zoneIdx, setZoneIdx] = useState(0);
  const [revealedZones, setRevealedZones] = useState<Record<string, ZoneAuthority>>({});
  const [zoneScore, setZoneScore] = useState(0);

  // Mission 2: Departure Obstacle
  const [obsStep, setObsStep] = useState<'fuel_assess' | 'fuel_marshal' | 'fuel_go' | 'catering_assess' | 'catering_wait' | 'catering_go'>('fuel_assess');
  const [obsScore, setObsScore] = useState(100);

  // Mission 3: Marshalling 33-36m
  const [depCaseIdx, setDepCaseIdx] = useState(0);
  const [selectedMarshalStand, setSelectedMarshalStand] = useState<string | null>(null);
  const [marshalPhase, setMarshalPhase] = useState<'pick_stand' | 'signal' | 'done'>('pick_stand');
  const [marshalPose, setMarshalPose] = useState<MarshallerPose>('idle');
  const [aircraftRolling, setAircraftRolling] = useState(false);
  const [aircraftEmergencyStop, setAircraftEmergencyStop] = useState(false);
  const [marshalScore, setMarshalScore] = useState(0);

  // Mission 4: Arrival Service Road
  const [arrivalStand, setArrivalStand] = useState<'1' | '2' | '3'>('2');
  const [clearedVehs, setClearedVehs] = useState<string[]>([]);
  const [arrivalProgress, setArrivalProgress] = useState(0);
  const [arrivalDone, setArrivalDone] = useState(false);

  // Mission 5: GA Combined
  const [gaIdx, setGaIdx] = useState(0);
  const [gaSelected, setGaSelected] = useState<string[]>([]);
  const [gaCorrect, setGaCorrect] = useState<string[]>([]);
  const [gaWrong, setGaWrong] = useState<string[]>([]);
  const [gaScore, setGaScore] = useState(0);

  // Mission 6: Free drive
  const driveInputRef = useRef<DriveInput>({ forward: 0, turn: 0 });
  const [liveZone, setLiveZone] = useState<{ name: string; authority: ZoneAuthority }>({
    name: 'Servisna saobraćajnica',
    authority: 'free',
  });

  useEffect(() => {
    setMissionId(initialMissionId);
  }, [initialMissionId]);

  // Smooth arrival animation when all service-road vehicles are cleared
  useEffect(() => {
    if (missionId !== 'arrival_road') return;
    if (clearedVehs.length < ARRIVAL_VEHICLES.length) return;
    const timer = window.setInterval(() => {
      setArrivalProgress((p) => {
        if (p >= 1) {
          window.clearInterval(timer);
          return 1;
        }
        return Math.min(1, p + 0.045);
      });
    }, 60);
    return () => window.clearInterval(timer);
  }, [missionId, clearedVehs.length]);

  useEffect(() => {
    if (missionId === 'arrival_road' && arrivalProgress >= 1 && !arrivalDone) {
      setArrivalDone(true);
      apronAudio.playSuccess();
      setFeedback({
        type: 'ok',
        text: `A320 sigurno parkiran na poziciji ${arrivalStand}! Servisna saobraćajnica bila je slobodna.`,
      });
      onCompleteMission('arrival_road', 100);
    }
  }, [missionId, arrivalProgress, arrivalDone, arrivalStand, onCompleteMission]);

  const resetCurrentMission = useCallback((targetId: string) => {
    setFeedback(null);
    setCameraPreset('default');
    if (targetId === 'zones') {
      setZoneIdx(0);
      setRevealedZones({});
      setZoneScore(0);
    } else if (targetId === 'departure_obstacle') {
      setObsStep('fuel_assess');
      setObsScore(100);
    } else if (targetId === 'marshalling') {
      setDepCaseIdx(0);
      setSelectedMarshalStand(null);
      setMarshalPhase('pick_stand');
      setMarshalPose('idle');
      setAircraftRolling(false);
      setAircraftEmergencyStop(false);
      setMarshalScore(0);
    } else if (targetId === 'arrival_road') {
      setClearedVehs([]);
      setArrivalProgress(0);
      setArrivalDone(false);
      setArrivalStand((prev) => (prev === '2' ? '3' : prev === '3' ? '1' : '2'));
    } else if (targetId === 'ga_combined') {
      setGaIdx(0);
      setGaSelected([]);
      setGaCorrect([]);
      setGaWrong([]);
      setGaScore(0);
    }
  }, []);

  const switchMission = (id: string) => {
    apronAudio.playClick();
    setMissionId(id);
    setDockExpanded(true);
    setShowRadioSheet(false);
    resetCurrentMission(id);
    if (id === 'free_drive') setCameraPreset('chase');
  };

  // Mission 1 Handler
  const activeZone = ZONES[zoneIdx] ?? null;
  const answerZone = (choice: ZoneAuthority) => {
    if (!activeZone) return;
    if (choice === activeZone.authority) {
      apronAudio.playSuccess();
      const nextRev = { ...revealedZones, [activeZone.id]: activeZone.authority };
      setRevealedZones(nextRev);
      const nextScore = zoneScore + 20;
      setZoneScore(nextScore);
      setFeedback({ type: 'ok', text: `Tačno: ${activeZone.name} — ${activeZone.authorityLabel}.` });
      if (zoneIdx + 1 >= ZONES.length) {
        onCompleteMission('zones', nextScore);
      } else {
        setZoneIdx(zoneIdx + 1);
      }
    } else {
      apronAudio.playWarning();
      setZoneScore((s) => Math.max(0, s - 5));
      setFeedback({
        type: 'err',
        text: `Nije tačno. ${activeZone.name} je u nadležnosti ${activeZone.owner} (${activeZone.authorityLabel}).`,
      });
    }
  };

  // Mission 2 Handler
  const handleObstacleChoice = (action: string) => {
    apronAudio.playRadioChirp();
    if (obsStep === 'fuel_assess') {
      if (action === 'marshal_pass') {
        setObsStep('fuel_marshal');
        setFeedback({ type: 'ok', text: 'Ispravno! Prolaz ≥ 4,5 m je moguć uz parkera-signalistu pored cistijerne.' });
      } else if (action === 'free_go') {
        apronAudio.playWarning();
        setObsScore((s) => Math.max(40, s - 15));
        setFeedback({ type: 'err', text: 'Zabranjeno bez parkera-signaliste pored vozila! Ne smije se navoditi iz vozila FOLLOW ME.' });
      } else {
        apronAudio.playWarning();
        setObsScore((s) => Math.max(40, s - 10));
        setFeedback({ type: 'err', text: 'Cistijerna zauzima samo manji dio (≥ 4,5 m razdvajanje). Vožnja je moguća uz signalistu.' });
      }
    } else if (obsStep === 'fuel_marshal') {
      if (action === 'confirm_arrived') {
        apronAudio.playSuccess();
        setObsStep('fuel_go');
        setFeedback({ type: 'ok', text: 'Parker-signalista stigao i javio KL. A320 sigurno prolazi prema rulnoj stazi „B“.' });
      } else {
        apronAudio.playWarning();
        setFeedback({ type: 'err', text: 'Parker-signalista mora fizički izaći iz vozila FOLLOW ME i stati pored cistijerne!' });
      }
    } else if (obsStep === 'fuel_go') {
      setObsStep('catering_assess');
      setFeedback({ type: 'info', text: 'Novi scenario: Vozilo keteringa značajno je zauzelo rulnu stazu.' });
    } else if (obsStep === 'catering_assess') {
      if (action === 'block_eta') {
        setObsStep('catering_wait');
        setFeedback({ type: 'ok', text: 'Ispravno! Javili ste KL da vožnja nije moguća i tražite procjenu (5–7 min).' });
      } else {
        apronAudio.playWarning();
        setObsScore((s) => Math.max(40, s - 15));
        setFeedback({ type: 'err', text: 'Opasno! Vozilo keteringa značajno blokira rulnu stazu (< 4,5 m). Vožnja nije moguća.' });
      }
    } else if (obsStep === 'catering_wait') {
      if (action === 'wait_clear') {
        apronAudio.playSuccess();
        setObsStep('catering_go');
        onCompleteMission('departure_obstacle', obsScore);
        setFeedback({ type: 'ok', text: 'Odlično! Ketering napušta stazu, KL obaviješten i A320 nastavlja prema „B“.' });
      }
    }
  };

  // Mission 3 Handler
  const currentDepCase = DEPARTURE_CASES[depCaseIdx] ?? DEPARTURE_CASES[0];
  const pickMarshalStand = (standId: string) => {
    if (marshalPhase !== 'pick_stand') return;
    if (standId === currentDepCase.requiredMarshallerStand) {
      apronAudio.playSuccess();
      setSelectedMarshalStand(standId);
      setMarshalPhase('signal');
      setAircraftRolling(false);
      setAircraftEmergencyStop(false);
      setMarshalPose('idle');
      setFeedback({
        type: 'ok',
        text: `Tačno! Pozicija ${standId} štiti susjedni parkirani vazduhoplov. Sada izaberi ispravan ručni signal.`,
      });
    } else {
      apronAudio.playWarning();
      setFeedback({
        type: 'err',
        text: `Pogrešna pozicija (${standId}). Za polazak s pozicije ${currentDepCase.departingStand} prema „${currentDepCase.targetTwy}“, izaberi susjednu poziciju ka smjeru zaokreta!`,
      });
    }
  };

  const pickMarshalSignal = (sig: 'right_turn' | 'all_clear' | 'stop') => {
    setMarshalPose(sig);
    if (sig === 'all_clear') {
      apronAudio.playWarning();
      setFeedback({
        type: 'err',
        text: 'ZABRANJENO! Ne pokazuj ALL CLEAR prije nego što vazduhoplov započne desni zaokret!',
      });
      return;
    }

    if (currentDepCase.hazardScenario === 'conflict_stop') {
      if (sig === 'stop') {
        apronAudio.playSuccess();
        setAircraftRolling(true);
        setAircraftEmergencyStop(true);
        setMarshalPhase('done');
        setMarshalScore((s) => s + 25);
        setFeedback({ type: 'ok', text: 'Bravo! HITNO ZAUSTAVLJANJE spriječilo je kontakt sa susjednim vazduhoplovom!' });
        if (depCaseIdx + 1 >= DEPARTURE_CASES.length) {
          onCompleteMission('marshalling', marshalScore + 25);
        }
      } else {
        apronAudio.playWarning();
        setFeedback({ type: 'err', text: 'U ovom scenariju postoji opasnost od kontakta — signaliziraj HITNO ZAUSTAVLJANJE!' });
      }
    } else {
      if (sig === 'right_turn') {
        apronAudio.playSuccess();
        setAircraftRolling(true);
        setAircraftEmergencyStop(false);
        setMarshalPhase('done');
        setMarshalScore((s) => s + 25);
        setFeedback({ type: 'ok', text: 'Odlično! Signal DESNI ZAOKRET dat je odmah prije kretanja.' });
        if (depCaseIdx + 1 >= DEPARTURE_CASES.length) {
          onCompleteMission('marshalling', marshalScore + 25);
        }
      } else {
        apronAudio.playWarning();
        setFeedback({ type: 'err', text: 'Nema opasnosti od kontakta — signaliziraj DESNI ZAOKRET!' });
      }
    }
  };

  const nextMarshalCase = () => {
    apronAudio.playClick();
    if (depCaseIdx + 1 < DEPARTURE_CASES.length) {
      setDepCaseIdx(depCaseIdx + 1);
      setSelectedMarshalStand(null);
      setMarshalPhase('pick_stand');
      setMarshalPose('idle');
      setAircraftRolling(false);
      setAircraftEmergencyStop(false);
      setFeedback(null);
    } else {
      resetCurrentMission('marshalling');
    }
  };

  // Mission 4 Handler
  const clearVehicle = (vid: string) => {
    if (clearedVehs.includes(vid)) return;
    apronAudio.playRadioChirp();
    setClearedVehs((prev) => [...prev, vid]);
    setFeedback({ type: 'info', text: 'Vozilo napušta servisnu saobraćajnicu ispred parking pozicije.' });
  };

  // Mission 5 Handler (GA Combined)
  const currentGaRule = GA_CONFLICT_RULES[gaIdx] ?? GA_CONFLICT_RULES[0];
  const toggleGaBay = (bay: string) => {
    apronAudio.playClick();
    setGaWrong([]);
    setGaCorrect([]);
    setGaSelected((prev) => (prev.includes(bay) ? prev.filter((b) => b !== bay) : [...prev, bay]));
  };

  const checkGaRule = () => {
    const expected = [...currentGaRule.blockedBy].sort();
    const chosen = [...gaSelected].sort();
    const wrong = chosen.filter((b) => !expected.includes(b));
    const missing = expected.filter((b) => !chosen.includes(b));
    const right = chosen.filter((b) => expected.includes(b));

    setGaCorrect(right);
    setGaWrong([...wrong, ...missing]);

    if (wrong.length === 0 && missing.length === 0) {
      apronAudio.playSuccess();
      const nextS = gaScore + 25;
      setGaScore(nextS);
      setFeedback({ type: 'ok', text: `Tačno za ${currentGaRule.stand}! ${currentGaRule.description}` });
      if (gaIdx + 1 >= GA_CONFLICT_RULES.length) {
        onCompleteMission('ga_combined', nextS);
      }
    } else {
      apronAudio.playWarning();
      setFeedback({
        type: 'err',
        text: `Nedostaje: ${missing.length ? missing.join(', ') : '—'} · Višak: ${wrong.length ? wrong.join(', ') : '—'}`,
      });
    }
  };

  const handle3DClick = useCallback(
    (tag: string) => {
      if (missionId === 'marshalling' && tag.startsWith('stand:')) {
        pickMarshalStand(tag.replace('stand:', ''));
      } else if (missionId === 'arrival_road' && tag.startsWith('veh:')) {
        clearVehicle(tag.replace('veh:', ''));
      } else if (missionId === 'ga_combined' && tag.startsWith('ga:')) {
        toggleGaBay(tag.replace('ga:', ''));
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [missionId, marshalPhase, currentDepCase, clearedVehs, gaSelected]
  );

  // Mobile touch D-Pad helpers for Free Drive
  const setDrive = (forward: number, turn: number) => {
    driveInputRef.current.forward = forward;
    driveInputRef.current.turn = turn;
  };

  const zoneBadgeBg =
    liveZone.authority === 'free'
      ? 'bg-[#15803D]'
      : liveZone.authority === 'oc'
      ? 'bg-[#CA8A04]'
      : 'bg-[#C2410C]';

  const zoneBadgeLabel =
    liveZone.authority === 'free'
      ? 'AD Tivat — bez odobrenja'
      : liveZone.authority === 'oc'
      ? 'AD Tivat — potrebno OC'
      : 'AKL Tivat — potrebno KL';

  return (
    <div className="relative flex h-[calc(100dvh-118px)] min-h-[480px] w-full flex-col overflow-hidden bg-[#CDE4F7]">
      {/* Horizontal Mission Selector Strip */}
      <div className="no-scrollbar z-20 flex shrink-0 items-center gap-2 overflow-x-auto border-b border-[#0B3B60]/10 bg-white px-3 py-2">
        {MISSIONS.map((m) => {
          const active = m.id === missionId;
          const done = Boolean(completedMissions[m.id]);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => switchMission(m.id)}
              className={`flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-3 text-left text-xs font-semibold transition active:scale-[0.98] ${
                active
                  ? 'bg-[#0B3B60] text-white'
                  : 'bg-[#F1F5F9] text-[#0E2439] hover:bg-[#E2E8F0]'
              }`}
            >
              <span className="font-mono-num opacity-75">{m.number}</span>
              <span className="whitespace-nowrap">{m.title}</span>
              {done && <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#4ADE80]' : 'text-[#15803D]'}`} />}
            </button>
          );
        })}
      </div>

      {/* Main 3D Viewport */}
      <div className="relative flex-1 overflow-hidden">
        <TivatAirport3D
          mode={missionId as SceneMode}
          lightingMode={lightingMode}
          cameraPreset={cameraPreset}
          activeZoneId={missionId === 'zones' ? activeZone?.id : null}
          revealedZones={revealedZones}
          obstacleStep={obsStep}
          departingStand={currentDepCase.departingStand}
          targetTwy={currentDepCase.targetTwy}
          marshallerStand={selectedMarshalStand}
          marshallerPose={marshalPose}
          aircraftRolling={aircraftRolling}
          aircraftEmergencyStop={aircraftEmergencyStop}
          arrivalStand={arrivalStand}
          clearedVehicleIds={clearedVehs}
          arrivalProgress={arrivalProgress}
          gaTargetStand={currentGaRule.stand}
          gaSelectedBays={gaSelected}
          gaCorrectBays={gaCorrect}
          gaWrongBays={gaWrong}
          driveInputRef={driveInputRef}
          onZoneChanged={(name, authority) => setLiveZone({ name, authority })}
          onObjectClicked={handle3DClick}
        />

        {/* Compact Top-Right Utility Controls (NO backdrop-blur over WebGL) */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleLighting}
            aria-label="Promijeni osvjetljenje"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white/95 text-[#0E2439] shadow active:scale-[0.98]"
          >
            {lightingMode === 'day' ? <Sunset className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            aria-label="Zvuk"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white/95 text-[#0E2439] shadow active:scale-[0.98]"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-[#64748B]" />}
          </button>
          <button
            type="button"
            onClick={() => resetCurrentMission(missionId)}
            aria-label="Resetuj misiju"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white/95 text-[#0E2439] shadow active:scale-[0.98]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        {/* Live zone indicator during Free Drive */}
        {missionId === 'free_drive' && (
          <div className={`pointer-events-none absolute top-3 left-3 z-20 rounded-xl px-3 py-2 text-xs font-semibold text-white shadow ${zoneBadgeBg}`}>
            <div>{liveZone.name}</div>
            <div className="text-[11px] font-normal opacity-95">{zoneBadgeLabel}</div>
          </div>
        )}

        {/* Collapsible Bottom Interactive Control Dock */}
        <div className="absolute right-0 bottom-0 left-0 z-20 mx-auto max-w-2xl px-2 pb-2 sm:px-4">
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setDockExpanded((v) => !v)}
              className="flex min-h-[36px] items-center gap-1.5 rounded-t-xl bg-[#0E2439] px-4 text-xs font-semibold text-white shadow"
            >
              {dockExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
              <span>{dockExpanded ? 'Sakrij panel' : 'Prikaži zadatak'}</span>
            </button>
          </div>

          {dockExpanded && (
            <div className="max-h-[42dvh] overflow-y-auto rounded-2xl bg-white p-3.5 text-[#0E2439] shadow-2xl border border-[#CBD5E1]">
              {/* Camera preset row */}
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#475569]">
                  <Compass className="h-3.5 w-3.5" />
                  <span>Kamera</span>
                </div>
                <div className="flex items-center gap-1">
                  {(
                    [
                      { id: 'default', label: 'Fokus' },
                      { id: 'tower', label: 'TWR' },
                      { id: 'top', label: 'Mapa' },
                      ...(missionId === 'free_drive' ? [{ id: 'chase', label: 'Auto' }] : []),
                    ] as { id: CameraPreset; label: string }[]
                  ).map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => {
                        apronAudio.playClick();
                        setCameraPreset(cam.id);
                      }}
                      className={`min-h-[36px] rounded-lg px-2.5 text-xs font-semibold transition active:scale-[0.98] ${
                        cameraPreset === cam.id ? 'bg-[#0B3B60] text-white' : 'bg-[#F1F5F9] text-[#334155]'
                      }`}
                    >
                      {cam.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Inline feedback bar */}
              {feedback && (
                <div
                  className={`mb-2.5 flex items-start gap-2 rounded-xl px-3 py-2 text-xs font-medium leading-snug ${
                    feedback.type === 'ok'
                      ? 'bg-[#DCFCE7] text-[#14532D]'
                      : feedback.type === 'err'
                      ? 'bg-[#FEE2E2] text-[#7F1D1D]'
                      : 'bg-[#E0F2FE] text-[#0C4A6E]'
                  }`}
                >
                  {feedback.type === 'err' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              {/* MISSION 1: ZONES */}
              {missionId === 'zones' && activeZone && (
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-bold text-[#0E2439]">
                      Površina {zoneIdx + 1}/{ZONES.length}: {activeZone.name}
                    </p>
                    <span className="font-mono-num text-xs font-semibold text-[#0B3B60]">{zoneScore} bod.</span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569]">Koje odobrenje je potrebno za izlazak vozila ili lica?</p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <button
                      type="button"
                      onClick={() => answerZone('free')}
                      className="flex min-h-[44px] items-center justify-center rounded-xl bg-[#15803D] px-3 text-xs font-semibold text-white active:scale-[0.98]"
                    >
                      Nije potrebno
                    </button>
                    <button
                      type="button"
                      onClick={() => answerZone('oc')}
                      className="flex min-h-[44px] items-center justify-center rounded-xl bg-[#CA8A04] px-3 text-xs font-semibold text-white active:scale-[0.98]"
                    >
                      Odobrenje OC
                    </button>
                    <button
                      type="button"
                      onClick={() => answerZone('kl')}
                      className="flex min-h-[44px] items-center justify-center rounded-xl bg-[#C2410C] px-3 text-xs font-semibold text-white active:scale-[0.98]"
                    >
                      Odobrenje KL
                    </button>
                  </div>
                </div>
              )}

              {/* MISSION 2: DEPARTURE OBSTACLE */}
              {missionId === 'departure_obstacle' && (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#0E2439]">
                      {obsStep.startsWith('fuel')
                        ? 'Scenario A: Cistijerna kod poz. 3 (razmak ≥ 4,5 m)'
                        : 'Scenario B: Ketering blokira rulnu stazu'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowRadioSheet(true)}
                      className="flex min-h-[38px] items-center gap-1 rounded-lg bg-[#F1F5F9] px-2.5 text-xs font-semibold text-[#0B3B60] active:scale-[0.98]"
                    >
                      <Radio className="h-3.5 w-3.5" />
                      <span>VHF</span>
                    </button>
                  </div>

                  {obsStep === 'fuel_assess' && (
                    <>
                      <p className="mt-1 text-xs text-[#475569]">
                        KL traži provjeru puta od pozicije 6 do „B“. Cistijerna zauzima manji dio staze (A320 može proći sa 4,5 m).
                      </p>
                      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <button type="button" onClick={() => handleObstacleChoice('free_go')} className="min-h-[44px] rounded-xl bg-[#F1F5F9] px-3 text-xs font-semibold text-[#0E2439] active:scale-[0.98]">
                          Slobodno bez signaliste
                        </button>
                        <button type="button" onClick={() => handleObstacleChoice('marshal_pass')} className="min-h-[44px] rounded-xl bg-[#0B3B60] px-3 text-xs font-semibold text-white active:scale-[0.98]">
                          Pozovi parkera-signalistu
                        </button>
                        <button type="button" onClick={() => handleObstacleChoice('hold_block')} className="min-h-[44px] rounded-xl bg-[#F1F5F9] px-3 text-xs font-semibold text-[#0E2439] active:scale-[0.98]">
                          Vožnja nije moguća
                        </button>
                      </div>
                    </>
                  )}

                  {obsStep === 'fuel_marshal' && (
                    <>
                      <p className="mt-1 text-xs text-[#475569]">
                        Kako parker-signalista smije da obezbjeđuje siguran prolaz pored cistijerne?
                      </p>
                      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <button type="button" onClick={() => handleObstacleChoice('from_car')} className="min-h-[44px] rounded-xl bg-[#F1F5F9] px-3 text-xs font-semibold text-[#0E2439] active:scale-[0.98]">
                          Navodi iz vozila FOLLOW ME
                        </button>
                        <button type="button" onClick={() => handleObstacleChoice('confirm_arrived')} className="min-h-[44px] rounded-xl bg-[#15803D] px-3 text-xs font-semibold text-white active:scale-[0.98]">
                          Izađi, stani pored cistijerne i javi KL
                        </button>
                      </div>
                    </>
                  )}

                  {obsStep === 'fuel_go' && (
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <p className="text-xs text-[#475569]">A320 sigurno prolazi prema „B“.</p>
                      <button type="button" onClick={() => handleObstacleChoice('next')} className="min-h-[44px] rounded-xl bg-[#0B3B60] px-4 text-xs font-semibold text-white active:scale-[0.98]">
                        Sljedeći scenario
                      </button>
                    </div>
                  )}

                  {obsStep === 'catering_assess' && (
                    <>
                      <p className="mt-1 text-xs text-[#475569]">
                        Vozilo keteringa značajno zauzima rulnu stazu (&lt; 4,5 m). Šta javljaš KL?
                      </p>
                      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <button type="button" onClick={() => handleObstacleChoice('pass_anyway')} className="min-h-[44px] rounded-xl bg-[#F1F5F9] px-3 text-xs font-semibold text-[#0E2439] active:scale-[0.98]">
                          Prođi uz parkera-signalistu
                        </button>
                        <button type="button" onClick={() => handleObstacleChoice('block_eta')} className="min-h-[44px] rounded-xl bg-[#C2410C] px-3 text-xs font-semibold text-white active:scale-[0.98]">
                          Vožnja nije moguća, provjeri ETA
                        </button>
                      </div>
                    </>
                  )}

                  {obsStep === 'catering_wait' && (
                    <>
                      <p className="mt-1 text-xs text-[#475569]">
                        Vozač keteringa javlja: „Za 5–7 min završavamo.“ KL čeka potvrdu oslobađanja.
                      </p>
                      <button type="button" onClick={() => handleObstacleChoice('wait_clear')} className="mt-2.5 min-h-[44px] w-full rounded-xl bg-[#15803D] px-4 text-xs font-semibold text-white active:scale-[0.98]">
                        Ketering napustio stazu — javi KL „Slobodno do B“
                      </button>
                    </>
                  )}

                  {obsStep === 'catering_go' && (
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#15803D]">Misija završena ({obsScore} bod.)!</p>
                      <button type="button" onClick={() => switchMission('marshalling')} className="min-h-[44px] rounded-xl bg-[#0B3B60] px-4 text-xs font-semibold text-white active:scale-[0.98]">
                        Misija 03
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* MISSION 3: MARSHALLING 33-36m */}
              {missionId === 'marshalling' && (
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-bold text-[#0E2439]">
                      Scenario {depCaseIdx + 1}/{DEPARTURE_CASES.length}: Poz. {currentDepCase.departingStand} → „{currentDepCase.targetTwy}“
                    </p>
                    <span className="font-mono-num text-xs text-[#475569]">{currentDepCase.aircraftType} ({currentDepCase.wingspanM} m)</span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569]">{currentDepCase.brief}</p>

                  {marshalPhase === 'pick_stand' && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#334155]">Dodirni poziciju na 3D mapi ili ovdje:</span>
                      {['1', '2', '3', '4', '5'].map((sid) => (
                        <button
                          key={sid}
                          type="button"
                          onClick={() => pickMarshalStand(sid)}
                          className="min-h-[44px] min-w-[44px] rounded-xl bg-[#F1F5F9] px-3 font-mono-num text-sm font-bold text-[#0B3B60] active:scale-[0.98]"
                        >
                          {sid}
                        </button>
                      ))}
                    </div>
                  )}

                  {marshalPhase === 'signal' && (
                    <div className="mt-2.5 grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => pickMarshalSignal('right_turn')}
                        className="flex min-h-[48px] flex-col items-center justify-center rounded-xl bg-[#15803D] px-2 py-1.5 text-[11px] font-semibold text-white active:scale-[0.98]"
                      >
                        Desni zaokret
                      </button>
                      <button
                        type="button"
                        onClick={() => pickMarshalSignal('all_clear')}
                        className="flex min-h-[48px] flex-col items-center justify-center rounded-xl bg-[#F1F5F9] px-2 py-1.5 text-[11px] font-semibold text-[#0E2439] active:scale-[0.98]"
                      >
                        All clear
                      </button>
                      <button
                        type="button"
                        onClick={() => pickMarshalSignal('stop')}
                        className="flex min-h-[48px] flex-col items-center justify-center rounded-xl bg-[#B91C1C] px-2 py-1.5 text-[11px] font-semibold text-white active:scale-[0.98]"
                      >
                        Hitno stani
                      </button>
                    </div>
                  )}

                  {marshalPhase === 'done' && (
                    <button
                      type="button"
                      onClick={nextMarshalCase}
                      className="mt-2.5 min-h-[44px] w-full rounded-xl bg-[#0B3B60] text-xs font-semibold text-white active:scale-[0.98]"
                    >
                      {depCaseIdx + 1 < DEPARTURE_CASES.length ? 'Sljedeći scenario' : 'Ponovi misiju'}
                    </button>
                  )}
                </div>
              )}

              {/* MISSION 4: ARRIVAL SERVICE ROAD */}
              {missionId === 'arrival_road' && (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#0E2439]">
                      Dolazak A320 (34,1 m) na poziciju {arrivalStand}
                    </p>
                    <span className="font-mono-num text-xs font-semibold text-[#0B3B60]">
                      {clearedVehs.length}/{ARRIVAL_VEHICLES.length}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569]">
                    Ukloni sva vozila sa crveno šrafirane servisne saobraćajnice ispred pozicija 1, 2 i 3 prije zaustavljanja aviona.
                  </p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {ARRIVAL_VEHICLES.map((v) => {
                      const done = clearedVehs.includes(v.id);
                      return (
                        <button
                          key={v.id}
                          type="button"
                          disabled={done}
                          onClick={() => clearVehicle(v.id)}
                          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition active:scale-[0.98] ${
                            done
                              ? 'bg-[#DCFCE7] text-[#14532D]'
                              : 'bg-[#C2410C] text-white'
                          }`}
                        >
                          <Truck className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{done ? `${v.label} ✓` : `Ukloni: ${v.label.split(' ')[0]}`}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* MISSION 5: GA COMBINED MODE */}
              {missionId === 'ga_combined' && (
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-bold text-[#0E2439]">
                      GA kombinovani režim: pozicija {currentGaRule.stand}
                    </p>
                    <span className="font-mono-num text-xs text-[#475569]">
                      {gaIdx + 1}/{GA_CONFLICT_RULES.length}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569]">
                    Označi SVE GA pozicije koje moraju biti slobodne da bi avion (&lt; 20 m) ušao na {currentGaRule.stand} (dodirni na 3D mapi ili dugmad):
                  </p>
                  <div className="mt-2 grid grid-cols-6 gap-1.5">
                    {ALL_GA_BAYS.map((bay) => {
                      const sel = gaSelected.includes(bay);
                      const isBad = gaWrong.includes(bay);
                      const isOk = gaCorrect.includes(bay);
                      return (
                        <button
                          key={bay}
                          type="button"
                          onClick={() => toggleGaBay(bay)}
                          className={`min-h-[40px] rounded-lg font-mono-num text-[11px] font-bold transition active:scale-[0.96] ${
                            isBad
                              ? 'bg-[#DC2626] text-white'
                              : isOk
                              ? 'bg-[#15803D] text-white'
                              : sel
                              ? 'bg-[#0B3B60] text-white'
                              : 'bg-[#F1F5F9] text-[#334155]'
                          }`}
                        >
                          {bay}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      onClick={checkGaRule}
                      className="min-h-[44px] flex-1 rounded-xl bg-[#0B3B60] text-xs font-semibold text-white active:scale-[0.98]"
                    >
                      Provjeri odgovor
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGaSelected([]);
                        setGaCorrect([]);
                        setGaWrong([]);
                        setGaIdx((i) => (i + 1) % GA_CONFLICT_RULES.length);
                        setFeedback(null);
                      }}
                      className="min-h-[44px] rounded-xl bg-[#F1F5F9] px-4 text-xs font-semibold text-[#0E2439] active:scale-[0.98]"
                    >
                      Sljedeća
                    </button>
                  </div>
                </div>
              )}

              {/* MISSION 6: FREE DRIVE CONTROLS */}
              {missionId === 'free_drive' && (
                <div>
                  <p className="mb-2 text-xs text-[#475569]">
                    Vozi vozilo <strong>FOLLOW ME</strong> po platformi Tivat (strelice / WASD ili kontrole ispod) i prati promjene nadležnosti na vrhu ekrana.
                  </p>
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      aria-label="Skreni lijevo"
                      onPointerDown={() => setDrive(0.8, 1)}
                      onPointerUp={() => setDrive(0, 0)}
                      onPointerLeave={() => setDrive(0, 0)}
                      className="flex min-h-[48px] min-w-[54px] items-center justify-center rounded-xl bg-[#F1F5F9] text-[#0B3B60] active:bg-[#0B3B60] active:text-white"
                    >
                      <ArrowLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Naprijed"
                      onPointerDown={() => setDrive(1, 0)}
                      onPointerUp={() => setDrive(0, 0)}
                      onPointerLeave={() => setDrive(0, 0)}
                      className="flex min-h-[48px] min-w-[60px] items-center justify-center rounded-xl bg-[#0B3B60] text-white active:scale-[0.96]"
                    >
                      <ArrowUp className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Nazad"
                      onPointerDown={() => setDrive(-0.8, 0)}
                      onPointerUp={() => setDrive(0, 0)}
                      onPointerLeave={() => setDrive(0, 0)}
                      className="flex min-h-[48px] min-w-[54px] items-center justify-center rounded-xl bg-[#F1F5F9] text-[#0B3B60] active:bg-[#0B3B60] active:text-white"
                    >
                      <ArrowDown className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Skreni desno"
                      onPointerDown={() => setDrive(0.8, -1)}
                      onPointerUp={() => setDrive(0, 0)}
                      onPointerLeave={() => setDrive(0, 0)}
                      className="flex min-h-[48px] min-w-[54px] items-center justify-center rounded-xl bg-[#F1F5F9] text-[#0B3B60] active:bg-[#0B3B60] active:text-white"
                    >
                      <ArrowRight className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sheet: VHF Radio Transcript (Mission 2) */}
      {showRadioSheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0E2439]/60 sm:items-center sm:p-4">
          <div className="animate-sheet-up max-h-[82dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 shadow-2xl sm:rounded-2xl pb-safe">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#CBD5E1] sm:hidden" />
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-2xl font-bold text-[#0E2439]">Primjer VHF korespondencije</h3>
              <button
                type="button"
                onClick={() => setShowRadioSheet(false)}
                className="min-h-[44px] rounded-xl bg-[#F1F5F9] px-4 text-xs font-semibold text-[#0E2439] active:scale-[0.98]"
              >
                Zatvori
              </button>
            </div>
            <div className="mt-3 space-y-2.5">
              {(obsStep.startsWith('fuel') ? RADIO_SCENARIO_2 : RADIO_SCENARIO_3).map((line, i) => (
                <div key={i} className="rounded-xl bg-[#F4F7FA] p-3 text-xs leading-relaxed text-[#1E293B]">
                  <div className="font-mono-num text-[11px] font-bold text-[#0B3B60]">{line.speaker}</div>
                  <div className="mt-0.5">{line.text}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
