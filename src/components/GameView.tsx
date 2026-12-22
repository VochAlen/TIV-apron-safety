import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudFog,
  CloudRain,
  Compass,
  EyeOff,
  Plane,
  Radio,
  RotateCcw,
  Sun,
  Sunset,
  Truck,
  Volume2,
  VolumeX,
  AlertTriangle,
  Flame,
  Footprints,
  Gauge,
  Layers,
  ShieldAlert,
  Wind,
} from 'lucide-react';
import type { HeatmapMode, PaxTerminalId } from '../three/heatmap';
import {
  DEFLECTOR_STANDS,
  HS1_SCENARIOS,
  MISSIONS,
  PASSENGER_BLAST_SCENARIOS,
  TOGA_AIRCRAFT_SPECS,
  TogaAircraftId,
  TogaZoneClass,
  ZoneAuthority,
} from '../data/procedureData';
import {
  getDepartureCases,
  getEngineTestSteps,
  getGaConflictRules,
  getRadioScenario2,
  getRadioScenario3,
  getSpeakerLabel,
  getTogaHazardSubjects,
  getTogaZoneLabels,
  getZones,
} from '../data/procedureDataEn';
import { MarshallerPose } from '../three/models';
import { apronAudio } from '../utils/audio';
import { getMissionCopy, UI_TEXT } from '../utils/i18n';
import { AppLang, ParkingMode, WeatherMode } from '../utils/progressStore';
import { stopSpeech } from '../utils/tts';
import { SpeakButton } from './SpeakButton';
import { CameraPreset, DriveInput, SceneMode, TivatAirport3D } from './TivatAirport3D';

interface GameViewProps {
  initialMissionId?: string;
  completedMissions: Record<string, { score: number; completedAt: string }>;
  soundEnabled: boolean;
  lightingMode: 'day' | 'golden';
  weatherMode: WeatherMode;
  parkingMode: ParkingMode;
  language: AppLang;
  onToggleSound: () => void;
  onToggleLighting: () => void;
  onChangeWeather: (mode: WeatherMode) => void;
  onChangeParkingMode: (mode: ParkingMode) => void;
  onCompleteMission: (missionId: string, score: number) => void;
}

const ARRIVAL_VEHICLES = [
  { id: 'arr_fuel', label: 'Cistijerna (Jugopetrol)', labelEn: 'Fuel Tanker (Jugopetrol)', onRoad: true },
  { id: 'arr_catering', label: 'Ketering vozilo', labelEn: 'Catering Truck', onRoad: true },
  { id: 'arr_tug', label: 'Avio-traktor / tegljač', labelEn: 'Tow Tractor / Tug', onRoad: true },
];

const ALL_GA_BAYS = ['GA1', 'GA2', 'GA3', 'GA4', 'GA5', 'GA6', 'GA7', 'GA8', 'GA9', 'GA10', 'GA11', 'GA12'];

const WEATHER_ITEMS: { id: WeatherMode; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'clear', icon: Sun },
  { id: 'rain', icon: CloudRain },
  { id: 'fog', icon: CloudFog },
  { id: 'low_vis', icon: EyeOff },
];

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
}) => {
  const isEn = language === 'en';
  const t = UI_TEXT[language];
  const zones = getZones(language);
  const departureCases = getDepartureCases(language);
  const gaConflictRules = getGaConflictRules(language);
  const engineTestSteps = getEngineTestSteps(language);
  const togaHazardSubjects = getTogaHazardSubjects(language);
  const togaZoneLabels = getTogaZoneLabels(language);
  const radioScenario2 = getRadioScenario2(language);
  const radioScenario3 = getRadioScenario3(language);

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

  // Mission 6: Jet Blast Protection (PRO.03.07)
  const [jbStep, setJbStep] = useState<'deflectors' | 'refuel_ban' | 'mtow_stand1' | 'done'>('deflectors');
  const [jbFocusStand, setJbFocusStand] = useState<string>('2');
  const [jbSelectedDeflectors, setJbSelectedDeflectors] = useState<string[]>([]);
  const [jbScore, setJbScore] = useState(100);

  // Mission 7: Engine Test on Stand 7 (PRO.03.07)
  const [etSelectedStand, setEtSelectedStand] = useState<string | null>(null);
  const [etStepsDone, setEtStepsDone] = useState<string[]>([]);
  const [etActive, setEtActive] = useState(false);
  const [etFinished, setEtFinished] = useState(false);
  const [etScore, setEtScore] = useState(100);

  // Mission 8: Code C TO/GA Blast Zone Simulation (PRO.03.07)
  const [togaAircraft, setTogaAircraft] = useState<TogaAircraftId>('a320');
  const [togaThrottle, setTogaThrottle] = useState<'idle' | 'half' | 'toga'>('idle');
  const [togaSelectedId, setTogaSelectedId] = useState<string | null>('tug_25m');
  const [togaClearedIds, setTogaClearedIds] = useState<string[]>([]);
  const [togaClassifiedIds, setTogaClassifiedIds] = useState<string[]>([]);
  const [togaBlastTestActive, setTogaBlastTestActive] = useState(false);
  const [togaCompleted, setTogaCompleted] = useState(false);
  const [togaScore, setTogaScore] = useState(100);

  // Mission 9: Hot Spot HS1 (AD 2 LYTV 02.1-1)
  const [hs1Idx, setHs1Idx] = useState(0);
  const [hs1Selected, setHs1Selected] = useState<string | null>(null);
  const [hs1Cleared, setHs1Cleared] = useState(false);
  const [hs1Score, setHs1Score] = useState(100);
  const [hs1Done, setHs1Done] = useState(false);

  // Mission 10: Passenger Column Protection (PRO.03.07 §5.3)
  const [paxIdx, setPaxIdx] = useState(0);
  const [paxSelected, setPaxSelected] = useState<string | null>(null);
  const [paxHalted, setPaxHalted] = useState(false);
  const [paxClear, setPaxClear] = useState(false);
  const [paxScore, setPaxScore] = useState(100);
  const [paxDone, setPaxDone] = useState(false);
  const [paxTerminal, setPaxTerminal] = useState<PaxTerminalId>('T1');
  const [paxTargetStand, setPaxTargetStand] = useState<string>('2');

  // Interactive 3D Heatmap Overlay (Jet Blast & FOD)
  const [heatmapMode, setHeatmapMode] = useState<HeatmapMode>('off');
  const [showPaxRoute, setShowPaxRoute] = useState(false);

  // Mission 11: Free drive
  const driveInputRef = useRef<DriveInput>({ forward: 0, turn: 0 });
  const [showJetBlastOverlay, setShowJetBlastOverlay] = useState(false);
  const [liveZone, setLiveZone] = useState<{ name: string; authority: ZoneAuthority }>({
    name: isEn ? 'Service Road' : 'Servisna saobraćajnica',
    authority: 'free',
  });

  useEffect(() => {
    setMissionId(initialMissionId);
  }, [initialMissionId]);

  useEffect(() => {
    return () => stopSpeech();
  }, []);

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
        text: isEn
          ? `A320 safely parked on Stand ${arrivalStand}! Service road remained clear.`
          : `A320 sigurno parkiran na poziciji ${arrivalStand}! Servisna saobraćajnica bila je slobodna.`,
      });
      onCompleteMission('arrival_road', 100);
    }
  }, [missionId, arrivalProgress, arrivalDone, arrivalStand, isEn, onCompleteMission]);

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
    } else if (targetId === 'jet_blast') {
      setJbStep('deflectors');
      setJbFocusStand('2');
      setJbSelectedDeflectors([]);
      setJbScore(100);
    } else if (targetId === 'engine_test') {
      setEtSelectedStand(null);
      setEtStepsDone([]);
      setEtActive(false);
      setEtFinished(false);
      setEtScore(100);
    } else if (targetId === 'toga_blast') {
      setTogaAircraft('a320');
      setTogaThrottle('idle');
      setTogaSelectedId('tug_25m');
      setTogaClearedIds([]);
      setTogaClassifiedIds([]);
      setTogaBlastTestActive(false);
      setTogaCompleted(false);
      setTogaScore(100);
    } else if (targetId === 'hs1_hotspot') {
      setHs1Idx(0);
      setHs1Selected(null);
      setHs1Cleared(false);
      setHs1Score(100);
      setHs1Done(false);
    } else if (targetId === 'passenger_blast') {
      setPaxIdx(0);
      setPaxSelected(null);
      setPaxHalted(false);
      setPaxClear(false);
      setPaxScore(100);
      setPaxDone(false);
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
  const activeZone = zones[zoneIdx] ?? null;
  const answerZone = (choice: ZoneAuthority) => {
    if (!activeZone) return;
    if (choice === activeZone.authority) {
      apronAudio.playSuccess();
      const nextRev = { ...revealedZones, [activeZone.id]: activeZone.authority };
      setRevealedZones(nextRev);
      const nextScore = zoneScore + 20;
      setZoneScore(nextScore);
      setFeedback({
        type: 'ok',
        text: isEn
          ? `Correct: ${activeZone.name} — ${activeZone.authorityLabel}.`
          : `Tačno: ${activeZone.name} — ${activeZone.authorityLabel}.`,
      });
      if (zoneIdx + 1 >= zones.length) {
        onCompleteMission('zones', nextScore);
      } else {
        setZoneIdx(zoneIdx + 1);
      }
    } else {
      apronAudio.playWarning();
      setZoneScore((s) => Math.max(0, s - 5));
      setFeedback({
        type: 'err',
        text: isEn
          ? `Incorrect. ${activeZone.name} is managed by ${activeZone.owner} (${activeZone.authorityLabel}).`
          : `Nije tačno. ${activeZone.name} je u nadležnosti ${activeZone.owner} (${activeZone.authorityLabel}).`,
      });
    }
  };

  // Mission 2 Handler
  const handleObstacleChoice = (action: string) => {
    apronAudio.playRadioChirp();
    if (obsStep === 'fuel_assess') {
      if (action === 'marshal_pass') {
        setObsStep('fuel_marshal');
        setFeedback({
          type: 'ok',
          text: isEn
            ? 'Correct! Passing with ≥ 4.5 m clearance is permitted with a wing-walker beside the fuel tanker.'
            : 'Ispravno! Prolaz ≥ 4,5 m je moguć uz parkera-signalistu pored cistijerne.',
        });
      } else if (action === 'free_go') {
        apronAudio.playWarning();
        setObsScore((s) => Math.max(40, s - 15));
        setFeedback({
          type: 'err',
          text: isEn
            ? 'Prohibited without a wing-walker beside the vehicle! Marshalling from inside the FOLLOW ME car is forbidden.'
            : 'Zabranjeno bez parkera-signaliste pored vozila! Ne smije se navoditi iz vozila FOLLOW ME.',
        });
      } else {
        apronAudio.playWarning();
        setObsScore((s) => Math.max(40, s - 10));
        setFeedback({
          type: 'err',
          text: isEn
            ? 'The tanker occupies only a minor section (≥ 4.5 m clearance). Taxi is allowed with a wing-walker.'
            : 'Cistijerna zauzima samo manji dio (≥ 4,5 m razdvajanje). Vožnja je moguća uz signalistu.',
        });
      }
    } else if (obsStep === 'fuel_marshal') {
      if (action === 'confirm_arrived') {
        apronAudio.playSuccess();
        setObsStep('fuel_go');
        setFeedback({
          type: 'ok',
          text: isEn
            ? 'Wing-walker positioned and notified ATC. A320 passes safely toward Taxiway “B”.'
            : 'Parker-signalista stigao i javio KL. A320 sigurno prolazi prema rulnoj stazi „B“.',
        });
      } else {
        apronAudio.playWarning();
        setFeedback({
          type: 'err',
          text: isEn
            ? 'The wing-walker must physically exit the FOLLOW ME car and stand beside the tanker!'
            : 'Parker-signalista mora fizički izaći iz vozila FOLLOW ME i stati pored cistijerne!',
        });
      }
    } else if (obsStep === 'fuel_go') {
      setObsStep('catering_assess');
      setFeedback({
        type: 'info',
        text: isEn
          ? 'Next scenario: A catering truck significantly blocks the stand taxilane.'
          : 'Novi scenario: Vozilo keteringa značajno je zauzelo rulnu stazu.',
      });
    } else if (obsStep === 'catering_assess') {
      if (action === 'block_eta') {
        setObsStep('catering_wait');
        setFeedback({
          type: 'ok',
          text: isEn
            ? 'Correct! You informed ATC that taxi is not possible and requested ETA (5–7 min).'
            : 'Ispravno! Javili ste KL da vožnja nije moguća i tražite procjenu (5–7 min).',
        });
      } else {
        apronAudio.playWarning();
        setObsScore((s) => Math.max(40, s - 15));
        setFeedback({
          type: 'err',
          text: isEn
            ? 'Unsafe! The catering truck blocks too much of the taxilane (< 4.5 m). Taxi is not permitted.'
            : 'Opasno! Vozilo keteringa značajno blokira rulnu stazu (< 4,5 m). Vožnja nije moguća.',
        });
      }
    } else if (obsStep === 'catering_wait') {
      if (action === 'wait_clear') {
        apronAudio.playSuccess();
        setObsStep('catering_go');
        onCompleteMission('departure_obstacle', obsScore);
        setFeedback({
          type: 'ok',
          text: isEn
            ? 'Well done! Catering clears the taxilane, ATC is notified, and A320 continues to “B”.'
            : 'Odlično! Ketering napušta stazu, KL obaviješten i A320 nastavlja prema „B“.',
        });
      }
    }
  };

  // Mission 3 Handler
  const currentDepCase = departureCases[depCaseIdx] ?? departureCases[0];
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
        text: isEn
          ? `Correct! Stand ${standId} protects the adjacent parked aircraft. Now select the right hand signal.`
          : `Tačno! Pozicija ${standId} štiti susjedni parkirani vazduhoplov. Sada izaberi ispravan ručni signal.`,
      });
    } else {
      apronAudio.playWarning();
      setFeedback({
        type: 'err',
        text: isEn
          ? `Wrong stand (${standId}). Departing Stand ${currentDepCase.departingStand} toward “${currentDepCase.targetTwy}” — pick the adjacent stand along the turn direction!`
          : `Pogrešna pozicija (${standId}). Za polazak s pozicije ${currentDepCase.departingStand} prema „${currentDepCase.targetTwy}“, izaberi susjednu poziciju ka smjeru zaokreta!`,
      });
    }
  };

  const pickMarshalSignal = (sig: 'right_turn' | 'all_clear' | 'stop') => {
    setMarshalPose(sig);
    if (sig === 'all_clear') {
      apronAudio.playWarning();
      setFeedback({
        type: 'err',
        text: isEn
          ? 'PROHIBITED! Never show ALL CLEAR before the aircraft initiates its right turn!'
          : 'ZABRANJENO! Ne pokazuj ALL CLEAR prije nego što vazduhoplov započne desni zaokret!',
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
        setFeedback({
          type: 'ok',
          text: isEn
            ? 'Great! EMERGENCY STOP prevented contact with the adjacent aircraft!'
            : 'Bravo! HITNO ZAUSTAVLJANJE spriječilo je kontakt sa susjednim vazduhoplovom!',
        });
        if (depCaseIdx + 1 >= departureCases.length) {
          onCompleteMission('marshalling', marshalScore + 25);
        }
      } else {
        apronAudio.playWarning();
        setFeedback({
          type: 'err',
          text: isEn
            ? 'Contact risk exists in this scenario — signal EMERGENCY STOP!'
            : 'U ovom scenariju postoji opasnost od kontakta — signaliziraj HITNO ZAUSTAVLJANJE!',
        });
      }
    } else {
      if (sig === 'right_turn') {
        apronAudio.playSuccess();
        setAircraftRolling(true);
        setAircraftEmergencyStop(false);
        setMarshalPhase('done');
        setMarshalScore((s) => s + 25);
        setFeedback({
          type: 'ok',
          text: isEn
            ? 'Excellent! RIGHT TURN signaled immediately prior to taxiing.'
            : 'Odlično! Signal DESNI ZAOKRET dat je odmah prije kretanja.',
        });
        if (depCaseIdx + 1 >= departureCases.length) {
          onCompleteMission('marshalling', marshalScore + 25);
        }
      } else {
        apronAudio.playWarning();
        setFeedback({
          type: 'err',
          text: isEn
            ? 'No contact risk here — signal RIGHT TURN!'
            : 'Nema opasnosti od kontakta — signaliziraj DESNI ZAOKRET!',
        });
      }
    }
  };

  const nextMarshalCase = () => {
    apronAudio.playClick();
    if (depCaseIdx + 1 < departureCases.length) {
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
    setFeedback({
      type: 'info',
      text: isEn
        ? 'Vehicle clears the service road in front of the parking stand.'
        : 'Vozilo napušta servisnu saobraćajnicu ispred parking pozicije.',
    });
  };

  // Mission 5 Handler (GA Combined)
  const currentGaRule = gaConflictRules[gaIdx] ?? gaConflictRules[0];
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
      setFeedback({
        type: 'ok',
        text: isEn
          ? `Correct for ${currentGaRule.stand}! ${currentGaRule.description}`
          : `Tačno za ${currentGaRule.stand}! ${currentGaRule.description}`,
      });
      if (gaIdx + 1 >= gaConflictRules.length) {
        onCompleteMission('ga_combined', nextS);
      }
    } else {
      apronAudio.playWarning();
      setFeedback({
        type: 'err',
        text: isEn
          ? `Missing: ${missing.length ? missing.join(', ') : '—'} · Extra: ${wrong.length ? wrong.join(', ') : '—'}`
          : `Nedostaje: ${missing.length ? missing.join(', ') : '—'} · Višak: ${wrong.length ? wrong.join(', ') : '—'}`,
      });
    }
  };

  // Mission 6 Handlers: Jet Blast (PRO.03.07)
  const toggleDeflectorStand = (sid: string) => {
    apronAudio.playClick();
    setJbFocusStand(sid);
    if (jbStep !== 'deflectors') return;
    setJbSelectedDeflectors((prev) =>
      prev.includes(sid) ? prev.filter((s) => s !== sid) : [...prev, sid]
    );
  };

  const checkDeflectors = () => {
    const expected = [...DEFLECTOR_STANDS].sort().join(',');
    const chosen = [...jbSelectedDeflectors].sort().join(',');
    if (chosen === expected) {
      apronAudio.playSuccess();
      setJbStep('refuel_ban');
      setJbFocusStand('2');
      setFeedback({
        type: 'ok',
        text: isEn
          ? 'Correct! Deflectors exist only on stands 4, 5, and 6. Stands 1, 2, 3, and 7 have none.'
          : 'Tačno! Deflektori postoje samo na pozicijama 4, 5 i 6. Pozicije 1, 2, 3 i 7 nemaju deflektore.',
      });
    } else {
      apronAudio.playWarning();
      setJbScore((s) => Math.max(40, s - 15));
      setFeedback({
        type: 'err',
        text: isEn
          ? 'Incorrect. Inspect the steel deflector walls in 3D (stands 1–3 cannot fit them due to 33–36 m wingspans).'
          : 'Nije tačno. Provjeri na 3D modelu zidove iza pozicija (deflektori na 1–3 smetali bi krilima 33–36 m).',
      });
    }
  };

  const answerJbRefuel = (choice: string) => {
    if (choice === 'ban_refuel_boarding') {
      apronAudio.playSuccess();
      setJbStep('mtow_stand1');
      setJbFocusStand('1');
      setFeedback({
        type: 'ok',
        text: isEn
          ? 'Correct! The handling supervisor halts both refueling and forward-stairs boarding.'
          : 'Ispravno! Kontrolor opsluživanja prekida točenje goriva i ukrcaj putnika na prednje stepenice.',
      });
    } else {
      apronAudio.playWarning();
      setJbScore((s) => Math.max(40, s - 15));
      setFeedback({
        type: 'err',
        text: isEn
          ? 'Unsafe! Taxiing into Stand 2 blasts Stand 3 — both refueling and forward-stairs boarding are prohibited.'
          : 'Opasno! Ulazak na poziciju 2 udara izduvnim mlazom na poziciju 3 — zabranjeno je točenje goriva i ukrcaj na prednje stepenice.',
      });
    }
  };

  const answerJbMtow = (choice: string) => {
    if (choice === 'twy_b_blast') {
      apronAudio.playSuccess();
      setJbStep('done');
      onCompleteMission('jet_blast', jbScore);
      setFeedback({
        type: 'ok',
        text: isEn
          ? `Excellent! Stand 1 suffers blast from departures via TWY B. Mission complete (${jbScore} pts)!`
          : `Odlično! Pozicija 1 trpi mlaz aviona koji preko „B“ izlaze na PSS. Misija završena (${jbScore} bod.)!`,
      });
    } else {
      apronAudio.playWarning();
      setJbScore((s) => Math.max(40, s - 15));
      setFeedback({
        type: 'err',
        text: isEn
          ? 'Incorrect. Per PRO.03.07 §5.1.2, Stand 1 is exposed to jet blast from departures entering RWY via TWY B.'
          : 'Nije tačno. Prema PRO.03.07 (tačka 5.1.2), pozicija 1 trpi izduvni mlaz aviona koji preko „B“ izlaze na PSS.',
      });
    }
  };

  // Mission 7 Handlers: Engine Test (PRO.03.07)
  const pickEngineTestStand = (sid: string) => {
    if (sid === '7') {
      apronAudio.playSuccess();
      setEtSelectedStand('7');
      setFeedback({
        type: 'ok',
        text: isEn
          ? 'Correct! Engine run-ups are permitted ONLY on Stand 7. Complete all 4 mandatory dispatcher steps.'
          : 'Tačno! Testiranje motora dozvoljeno je SAMO na parking poziciji 7. Sada izvrši 4 obavezne mjere dispečera.',
      });
    } else {
      apronAudio.playWarning();
      setEtScore((s) => Math.max(40, s - 15));
      setFeedback({
        type: 'err',
        text: isEn
          ? `Prohibited on Stand ${sid}! Due to apron geometry and infrastructure, run-ups are only allowed on Stand 7.`
          : `Zabranjeno na poziciji ${sid}! Zbog orijentacije i infrastrukture, testiranje je moguće samo na poziciji 7.`,
      });
    }
  };

  const toggleEngineTestStep = (stepId: string) => {
    if (etActive || etFinished) return;
    apronAudio.playRadioChirp();
    setEtStepsDone((prev) =>
      prev.includes(stepId) ? prev.filter((id) => id !== stepId) : [...prev, stepId]
    );
  };

  const startEngineTest = () => {
    if (etStepsDone.length < engineTestSteps.length) {
      apronAudio.playWarning();
      setFeedback({
        type: 'err',
        text: isEn
          ? 'Check all 4 mandatory dispatcher steps first (STOP barrier, CH 2, fuel depot, Gate E).'
          : 'Prvo označi sve 4 obavezne mjere dispečera (STOP znak, kanal 2, baza goriva, prolaz E).',
      });
      return;
    }
    apronAudio.playRadioChirp();
    setEtActive(true);
    setFeedback({
      type: 'info',
      text: isEn
        ? 'Engine run-up in progress on Stand 7! When done, broadcast on Channel 2 and remove the “STOP” barrier.'
        : 'Testiranje motora u toku na poziciji 7! Po završetku objavi na kanalu 2 i ukloni znak „STOP“.',
    });
  };

  const finishEngineTest = () => {
    apronAudio.playSuccess();
    setEtActive(false);
    setEtFinished(true);
    setEtStepsDone((prev) => prev.filter((id) => id !== 'stop_sign'));
    onCompleteMission('engine_test', etScore);
    setFeedback({
      type: 'ok',
      text: isEn
        ? `Announced on Channel 2, “STOP” barrier removed. Mission complete (${etScore} pts)!`
        : `Objavljeno na kanalu 2, znak „STOP“ uklonjen. Misija završena (${etScore} bod.)!`,
    });
  };

  // Mission 8 Handlers: Code C TO/GA Takeoff-Power Jet Blast (PRO.03.07)
  const activeTogaSubject = togaHazardSubjects.find((item) => item.id === togaSelectedId) ?? null;
  const togaSpec = TOGA_AIRCRAFT_SPECS[togaAircraft];

  const selectTogaSubject = (sid: string) => {
    apronAudio.playClick();
    setTogaSelectedId(sid);
    setTogaBlastTestActive(false);
  };

  const classifyTogaZone = (choice: TogaZoneClass) => {
    if (!activeTogaSubject || togaCompleted) return;
    if (choice === activeTogaSubject.correctZone) {
      apronAudio.playSuccess();
      const nextClassified = togaClassifiedIds.includes(activeTogaSubject.id)
        ? togaClassifiedIds
        : [...togaClassifiedIds, activeTogaSubject.id];
      setTogaClassifiedIds(nextClassified);

      if (activeTogaSubject.mustClearForToga && !togaClearedIds.includes(activeTogaSubject.id)) {
        setTogaClearedIds((prev) => [...prev, activeTogaSubject.id]);
      }

      setFeedback({
        type: 'ok',
        text: activeTogaSubject.mustClearForToga
          ? isEn
            ? `Correct (${togaZoneLabels[choice].label})! ${activeTogaSubject.label} cleared outside the hazard corridor.`
            : `Tačno (${togaZoneLabels[choice].label})! ${activeTogaSubject.label} je uklonjen van zone opasnosti.`
          : isEn
          ? `Correct! ${activeTogaSubject.explanation}`
          : `Tačno! ${activeTogaSubject.explanation}`,
      });

      const nextItem = togaHazardSubjects.find((it) => !nextClassified.includes(it.id));
      if (nextItem) {
        setTogaSelectedId(nextItem.id);
      }
    } else {
      apronAudio.playWarning();
      setTogaScore((s) => Math.max(40, s - 10));
      setFeedback({
        type: 'err',
        text: isEn
          ? `Incorrect for “${activeTogaSubject.label}” (${activeTogaSubject.distanceLabel}). ${activeTogaSubject.explanation}`
          : `Nije tačno za „${activeTogaSubject.label}“ (${activeTogaSubject.distanceLabel}). ${activeTogaSubject.explanation}`,
      });
    }
  };

  const runTogaBlastTest = () => {
    apronAudio.playRadioChirp();
    setTogaThrottle('toga');
    setTogaBlastTestActive(true);

    const remainingHazards = togaHazardSubjects.filter(
      (s) => s.mustClearForToga && !togaClearedIds.includes(s.id)
    );

    if (remainingHazards.length > 0) {
      apronAudio.playWarning();
      setTogaScore((s) => Math.max(40, s - 10));
      const names = remainingHazards.map((r) => `${r.label} (${r.distanceLabel})`).join(', ');
      setFeedback({
        type: 'err',
        text: isEn
          ? `TO/GA WARNING (150–180 m)! Exposed: ${names}. Classify and clear them, then re-test.`
          : `TO/GA TEST UPOZORENJE (150–180 m)! Ugroženo: ${names}. Klasifikuj i ukloni ih pa ponovi test.`,
      });
    } else {
      apronAudio.playSuccess();
      setTogaCompleted(true);
      onCompleteMission('toga_blast', togaScore);
      setFeedback({
        type: 'ok',
        text: isEn
          ? `Safe TO/GA test for ${togaSpec.name} (${togaSpec.togaRangeM})! Only FOLLOW ME remained safe at 195 m. (${togaScore} pts)`
          : `Siguran TO/GA test za ${togaSpec.name} (${togaSpec.togaRangeM})! Samo je FOLLOW ME ostao na 195 m van zone. (${togaScore} bod.)`,
      });
    }
  };

  // Mission 9 Handlers: Hot Spot HS1 (AD 2 LYTV 02.1-1)
  const currentHs1 = HS1_SCENARIOS[hs1Idx] ?? HS1_SCENARIOS[0];
  const answerHs1 = (optId: string) => {
    if (hs1Done || hs1Selected === currentHs1.correctId) return;
    setHs1Selected(optId);
    if (optId === currentHs1.correctId) {
      apronAudio.playSuccess();
      setHs1Cleared(true);
      setFeedback({
        type: 'ok',
        text: isEn ? currentHs1.explanationEn : currentHs1.explanation,
      });
      if (hs1Idx + 1 >= HS1_SCENARIOS.length) {
        setHs1Done(true);
        onCompleteMission('hs1_hotspot', hs1Score);
      }
    } else {
      apronAudio.playWarning();
      setHs1Cleared(false);
      setHs1Score((s) => Math.max(40, s - 15));
      setFeedback({
        type: 'err',
        text: isEn ? currentHs1.explanationEn : currentHs1.explanation,
      });
    }
  };

  const nextHs1 = () => {
    apronAudio.playClick();
    setHs1Idx((i) => i + 1);
    setHs1Selected(null);
    setHs1Cleared(false);
    setFeedback(null);
  };

  // Mission 10 Handlers: Passenger Column Protection (PRO.03.07 §5.3)
  const currentPax = PASSENGER_BLAST_SCENARIOS[paxIdx] ?? PASSENGER_BLAST_SCENARIOS[0];
  const answerPax = (optId: string) => {
    if (paxDone || paxSelected === currentPax.correctId) return;
    setPaxSelected(optId);
    if (optId === currentPax.correctId) {
      apronAudio.playSuccess();
      setPaxHalted(true);
      setPaxClear(false);
      setFeedback({
        type: 'ok',
        text: isEn ? currentPax.explanationEn : currentPax.explanation,
      });
      if (paxIdx + 1 >= PASSENGER_BLAST_SCENARIOS.length) {
        setPaxDone(true);
        setPaxClear(true);
        setPaxHalted(false);
        onCompleteMission('passenger_blast', paxScore);
      }
    } else {
      apronAudio.playWarning();
      setPaxHalted(false);
      setPaxScore((s) => Math.max(40, s - 15));
      setFeedback({
        type: 'err',
        text: isEn ? currentPax.explanationEn : currentPax.explanation,
      });
    }
  };

  const nextPax = () => {
    apronAudio.playClick();
    setPaxIdx((i) => i + 1);
    setPaxSelected(null);
    setPaxHalted(false);
    setPaxClear(false);
    setFeedback(null);
  };

  const handle3DClick = useCallback(
    (tag: string) => {
      if (missionId === 'marshalling' && tag.startsWith('stand:')) {
        pickMarshalStand(tag.replace('stand:', ''));
      } else if (missionId === 'arrival_road' && tag.startsWith('veh:')) {
        clearVehicle(tag.replace('veh:', ''));
      } else if (missionId === 'ga_combined' && tag.startsWith('ga:')) {
        toggleGaBay(tag.replace('ga:', ''));
      } else if (missionId === 'jet_blast' && tag.startsWith('stand:')) {
        const sid = tag.replace('stand:', '');
        if (['1', '2', '3', '4', '5', '6', '7'].includes(sid)) {
          toggleDeflectorStand(sid);
        }
      } else if (missionId === 'engine_test' && tag.startsWith('stand:') && !etSelectedStand) {
        pickEngineTestStand(tag.replace('stand:', ''));
      } else if (missionId === 'toga_blast' && tag.startsWith('toga:')) {
        selectTogaSubject(tag.replace('toga:', ''));
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [missionId, marshalPhase, currentDepCase, clearedVehs, gaSelected, jbStep, etSelectedStand, togaClearedIds, togaClassifiedIds, togaCompleted, language]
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
      ? t.game.authFree
      : liveZone.authority === 'oc'
      ? t.game.authOc
      : t.game.authKl;

  return (
    <div className="relative flex h-[calc(100dvh-118px)] min-h-[480px] w-full flex-col overflow-hidden bg-[#CDE4F7]">
      {/* Horizontal Mission Selector Strip */}
      <div className="no-scrollbar z-20 flex shrink-0 items-center gap-2 overflow-x-auto border-b border-[#0B3B60]/10 bg-white px-3 py-2">
        {MISSIONS.map((m) => {
          const active = m.id === missionId;
          const done = Boolean(completedMissions[m.id]);
          const copy = getMissionCopy(m, language);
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
              <span className="whitespace-nowrap">{copy.title}</span>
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
          weatherMode={weatherMode}
          parkingMode={parkingMode}
          language={language}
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
          jetBlastShowOverlay={showJetBlastOverlay}
          jetBlastFocusStand={jbFocusStand}
          engineTestStepsDone={etStepsDone}
          engineTestActive={etActive}
          togaThrottle={togaThrottle}
          togaClearedIds={togaClearedIds}
          togaSelectedId={togaSelectedId}
          togaBlastTestActive={togaBlastTestActive}
          hs1ScenarioId={currentHs1.id}
          hs1Cleared={hs1Cleared}
          paxScenarioId={currentPax.id}
          paxHalted={paxHalted}
          paxClear={paxClear}
          paxTerminal={paxTerminal}
          paxTargetStand={paxTargetStand}
          heatmapMode={heatmapMode}
          showPaxRoute={showPaxRoute}
          driveInputRef={driveInputRef}
          onZoneChanged={(name, authority) => setLiveZone({ name, authority })}
          onObjectClicked={handle3DClick}
        />

        {/* Compact Top-Right Utility Controls (NO backdrop-blur over WebGL) */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleLighting}
            aria-label={t.game.lightAria}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white/95 text-[#0E2439] shadow active:scale-[0.98]"
          >
            {lightingMode === 'day' ? <Sunset className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={t.game.soundAria}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white/95 text-[#0E2439] shadow active:scale-[0.98]"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-[#64748B]" />}
          </button>
          <button
            type="button"
            onClick={() => resetCurrentMission(missionId)}
            aria-label={t.game.resetAria}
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
            {weatherMode !== 'clear' && (
              <div className="mt-0.5 text-[10px] font-semibold opacity-95">{t.weather.badge[weatherMode]}</div>
            )}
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
              <span>{dockExpanded ? t.game.hidePanel : t.game.showTask}</span>
            </button>
          </div>

          {dockExpanded && (
            <div className="max-h-[44dvh] overflow-y-auto rounded-2xl bg-white p-3.5 text-[#0E2439] shadow-2xl border border-[#CBD5E1]">
              {/* Camera preset row */}
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#475569]">
                  <Compass className="h-3.5 w-3.5" />
                  <span>{t.game.camera}</span>
                </div>
                <div className="flex items-center gap-1">
                  {(
                    [
                      { id: 'default', label: t.game.camDefault },
                      { id: 'tower', label: t.game.camTower },
                      { id: 'top', label: t.game.camTop },
                      ...(missionId === 'free_drive' ? [{ id: 'chase', label: t.game.camChase }] : []),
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

              {/* Weather & 45° Parking Control Rows */}
              <div className="mb-2.5 space-y-1.5 border-b border-[#E2E8F0] pb-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="shrink-0 text-[11px] font-semibold text-[#475569]">
                    {t.weather.label}
                  </span>
                  <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
                    {WEATHER_ITEMS.map((w) => {
                      const Icon = w.icon;
                      const active = weatherMode === w.id;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => onChangeWeather(w.id)}
                          aria-pressed={active}
                          className={`inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold whitespace-nowrap transition active:scale-[0.97] ${
                            active ? 'bg-[#0B3B60] text-white' : 'bg-[#F1F5F9] text-[#334155]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{t.weather.options[w.id]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#475569]">
                    <Plane className="h-3.5 w-3.5 shrink-0" />
                    <span>{t.parking.label}</span>
                  </span>
                  <div className="flex items-center gap-1">
                    {(['angled_45', 'standard'] as ParkingMode[]).map((pm) => {
                      const active = parkingMode === pm;
                      return (
                        <button
                          key={pm}
                          type="button"
                          onClick={() => onChangeParkingMode(pm)}
                          aria-pressed={active}
                          className={`min-h-[36px] shrink-0 rounded-lg px-2.5 text-[11px] font-semibold whitespace-nowrap transition active:scale-[0.97] ${
                            active ? 'bg-[#0B3B60] text-white' : 'bg-[#F1F5F9] text-[#334155]'
                          }`}
                        >
                          {t.parking.options[pm]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3D Heatmap Overlay (Jet Blast / FOD) */}
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#475569]">
                    <Layers className="h-3.5 w-3.5 shrink-0" />
                    <span>{isEn ? 'Heatmap' : 'Mapa rizika'}</span>
                  </span>
                  <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
                    {(
                      [
                        { id: 'off', labelCg: 'Isklj.', labelEn: 'Off' },
                        { id: 'blast', labelCg: 'Jet Blast', labelEn: 'Jet Blast' },
                        { id: 'fod', labelCg: 'FOD', labelEn: 'FOD' },
                        { id: 'combined', labelCg: 'Sve', labelEn: 'All' },
                      ] as { id: HeatmapMode; labelCg: string; labelEn: string }[]
                    ).map((hm) => {
                      const active = heatmapMode === hm.id;
                      const activeCls =
                        hm.id === 'blast'
                          ? 'bg-[#DC2626] text-white'
                          : hm.id === 'fod'
                          ? 'bg-[#9333EA] text-white'
                          : hm.id === 'combined'
                          ? 'bg-[#C2410C] text-white'
                          : 'bg-[#0B3B60] text-white';
                      return (
                        <button
                          key={hm.id}
                          type="button"
                          onClick={() => {
                            apronAudio.playClick();
                            setHeatmapMode(hm.id);
                            if (hm.id === 'fod' || hm.id === 'combined') {
                              setShowPaxRoute(true);
                            }
                          }}
                          aria-pressed={active}
                          className={`min-h-[36px] shrink-0 rounded-lg px-2.5 text-[11px] font-semibold whitespace-nowrap transition active:scale-[0.97] ${
                            active ? activeCls : 'bg-[#F1F5F9] text-[#334155]'
                          }`}
                        >
                          {isEn ? hm.labelEn : hm.labelCg}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quick Terminal 1/2 -> Stand route preview toggle when heatmap is active or in free drive */}
                {(heatmapMode !== 'off' || missionId === 'free_drive') && missionId !== 'passenger_blast' && (
                  <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        apronAudio.playClick();
                        setShowPaxRoute((v) => !v);
                      }}
                      aria-pressed={showPaxRoute}
                      className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2 text-[11px] font-semibold transition active:scale-[0.97] ${
                        showPaxRoute
                          ? 'bg-[#15803D] text-white'
                          : 'bg-[#F1F5F9] text-[#334155]'
                      }`}
                    >
                      <Footprints className="h-3.5 w-3.5 shrink-0" />
                      <span>{isEn ? 'Pax path' : 'Put putnika'}</span>
                    </button>
                    <div className="flex items-center gap-1">
                      {(['T1', 'T2'] as PaxTerminalId[]).map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => {
                            apronAudio.playClick();
                            setPaxTerminal(term);
                            setShowPaxRoute(true);
                          }}
                          className={`min-h-[34px] rounded-lg px-2 text-[11px] font-bold transition active:scale-[0.97] ${
                            paxTerminal === term ? 'bg-[#0B3B60] text-white' : 'bg-[#F1F5F9] text-[#334155]'
                          }`}
                        >
                          {term}
                        </button>
                      ))}
                      <select
                        aria-label={isEn ? 'Passenger target stand' : 'Ciljna parking pozicija putnika'}
                        value={paxTargetStand}
                        onChange={(e) => {
                          setPaxTargetStand(e.target.value);
                          setShowPaxRoute(true);
                        }}
                        className="min-h-[34px] rounded-lg border border-[#CBD5E1] bg-white px-2 text-[11px] font-semibold text-[#0E2439]"
                      >
                        {['1', '2', '3', '4', '5', '5A', '6', '7'].map((st) => (
                          <option key={st} value={st}>
                            {isEn ? `Stand ${st}` : `Poz. ${st}`}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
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
                  <span className="flex-1">{feedback.text}</span>
                  <SpeakButton id="game_feedback" text={feedback.text} compact label={t.game.readMsg} lang={language} />
                </div>
              )}

              {/* MISSION 1: ZONES */}
              {missionId === 'zones' && activeZone && (
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-bold text-[#0E2439]">
                      {isEn ? 'Surface' : 'Površina'} {zoneIdx + 1}/{zones.length}: {activeZone.name}
                    </p>
                    <span className="font-mono-num text-xs font-semibold text-[#0B3B60]">
                      {zoneScore} {t.home.pointsSuffix}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569]">
                    {isEn
                      ? 'Which clearance is required for vehicles or personnel?'
                      : 'Koje odobrenje je potrebno za izlazak vozila ili lica?'}
                  </p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <button
                      type="button"
                      onClick={() => answerZone('free')}
                      className="flex min-h-[44px] items-center justify-center rounded-xl bg-[#15803D] px-3 text-xs font-semibold text-white active:scale-[0.98]"
                    >
                      {isEn ? 'Not required' : 'Nije potrebno'}
                    </button>
                    <button
                      type="button"
                      onClick={() => answerZone('oc')}
                      className="flex min-h-[44px] items-center justify-center rounded-xl bg-[#CA8A04] px-3 text-xs font-semibold text-white active:scale-[0.98]"
                    >
                      {isEn ? 'OC Clearance' : 'Odobrenje OC'}
                    </button>
                    <button
                      type="button"
                      onClick={() => answerZone('kl')}
                      className="flex min-h-[44px] items-center justify-center rounded-xl bg-[#C2410C] px-3 text-xs font-semibold text-white active:scale-[0.98]"
                    >
                      {isEn ? 'ATC Clearance' : 'Odobrenje KL'}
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
                        ? isEn
                          ? 'Scenario A: Fuel tanker at Stand 3 (≥ 4.5 m)'
                          : 'Scenario A: Cistijerna kod poz. 3 (razmak ≥ 4,5 m)'
                        : isEn
                        ? 'Scenario B: Catering truck blocks taxilane'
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
                        {isEn
                          ? 'ATC requests a route check from Stand 6 to “B”. Fuel tanker occupies a minor section (A320 clears with 4.5 m).'
                          : 'KL traži provjeru puta od pozicije 6 do „B“. Cistijerna zauzima manji dio staze (A320 može proći sa 4,5 m).'}
                      </p>
                      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <button type="button" onClick={() => handleObstacleChoice('free_go')} className="min-h-[44px] rounded-xl bg-[#F1F5F9] px-3 text-xs font-semibold text-[#0E2439] active:scale-[0.98]">
                          {isEn ? 'Clear without wing-walker' : 'Slobodno bez signaliste'}
                        </button>
                        <button type="button" onClick={() => handleObstacleChoice('marshal_pass')} className="min-h-[44px] rounded-xl bg-[#0B3B60] px-3 text-xs font-semibold text-white active:scale-[0.98]">
                          {isEn ? 'Call wing-walker' : 'Pozovi parkera-signalistu'}
                        </button>
                        <button type="button" onClick={() => handleObstacleChoice('hold_block')} className="min-h-[44px] rounded-xl bg-[#F1F5F9] px-3 text-xs font-semibold text-[#0E2439] active:scale-[0.98]">
                          {isEn ? 'Taxi not possible' : 'Vožnja nije moguća'}
                        </button>
                      </div>
                    </>
                  )}

                  {obsStep === 'fuel_marshal' && (
                    <>
                      <p className="mt-1 text-xs text-[#475569]">
                        {isEn
                          ? 'How may the wing-walker guide the aircraft past the fuel tanker?'
                          : 'Kako parker-signalista smije da obezbjeđuje siguran prolaz pored cistijerne?'}
                      </p>
                      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <button type="button" onClick={() => handleObstacleChoice('from_car')} className="min-h-[44px] rounded-xl bg-[#F1F5F9] px-3 text-xs font-semibold text-[#0E2439] active:scale-[0.98]">
                          {isEn ? 'Guide from inside FOLLOW ME' : 'Navodi iz vozila FOLLOW ME'}
                        </button>
                        <button type="button" onClick={() => handleObstacleChoice('confirm_arrived')} className="min-h-[44px] rounded-xl bg-[#15803D] px-3 text-xs font-semibold text-white active:scale-[0.98]">
                          {isEn ? 'Exit car, stand by tanker & inform ATC' : 'Izađi, stani pored cistijerne i javi KL'}
                        </button>
                      </div>
                    </>
                  )}

                  {obsStep === 'fuel_go' && (
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <p className="text-xs text-[#475569]">
                        {isEn ? 'A320 clears safely toward “B”.' : 'A320 sigurno prolazi prema „B“.'}
                      </p>
                      <button type="button" onClick={() => handleObstacleChoice('next')} className="min-h-[44px] rounded-xl bg-[#0B3B60] px-4 text-xs font-semibold text-white active:scale-[0.98]">
                        {isEn ? 'Next scenario' : 'Sljedeći scenario'}
                      </button>
                    </div>
                  )}

                  {obsStep === 'catering_assess' && (
                    <>
                      <p className="mt-1 text-xs text-[#475569]">
                        {isEn
                          ? 'The catering truck blocks too much of the taxilane (< 4.5 m). What do you report to ATC?'
                          : 'Vozilo keteringa značajno zauzima rulnu stazu (< 4,5 m). Šta javljaš KL?'}
                      </p>
                      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <button type="button" onClick={() => handleObstacleChoice('pass_anyway')} className="min-h-[44px] rounded-xl bg-[#F1F5F9] px-3 text-xs font-semibold text-[#0E2439] active:scale-[0.98]">
                          {isEn ? 'Pass with wing-walker' : 'Prođi uz parkera-signalistu'}
                        </button>
                        <button type="button" onClick={() => handleObstacleChoice('block_eta')} className="min-h-[44px] rounded-xl bg-[#C2410C] px-3 text-xs font-semibold text-white active:scale-[0.98]">
                          {isEn ? 'Taxi blocked, check ETA' : 'Vožnja nije moguća, provjeri ETA'}
                        </button>
                      </div>
                    </>
                  )}

                  {obsStep === 'catering_wait' && (
                    <>
                      <p className="mt-1 text-xs text-[#475569]">
                        {isEn
                          ? 'Catering driver reports: “Finished in 5–7 min.” ATC awaits confirmation that the taxilane is clear.'
                          : 'Vozač keteringa javlja: „Za 5–7 min završavamo.“ KL čeka potvrdu oslobađanja.'}
                      </p>
                      <button type="button" onClick={() => handleObstacleChoice('wait_clear')} className="mt-2.5 min-h-[44px] w-full rounded-xl bg-[#15803D] px-4 text-xs font-semibold text-white active:scale-[0.98]">
                        {isEn ? 'Catering cleared — report “Clear to B”' : 'Ketering napustio stazu — javi KL „Slobodno do B“'}
                      </button>
                    </>
                  )}

                  {obsStep === 'catering_go' && (
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#15803D]">
                        {isEn ? `Mission complete (${obsScore} pts)!` : `Misija završena (${obsScore} bod.)!`}
                      </p>
                      <button type="button" onClick={() => switchMission('marshalling')} className="min-h-[44px] rounded-xl bg-[#0B3B60] px-4 text-xs font-semibold text-white active:scale-[0.98]">
                        {isEn ? 'Mission 03' : 'Misija 03'}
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
                      {isEn ? 'Scenario' : 'Scenario'} {depCaseIdx + 1}/{departureCases.length}: {isEn ? 'Stand' : 'Poz.'} {currentDepCase.departingStand} → „{currentDepCase.targetTwy}“
                    </p>
                    <span className="font-mono-num text-xs text-[#475569]">{currentDepCase.aircraftType} ({currentDepCase.wingspanM} m)</span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569]">{currentDepCase.brief}</p>

                  {marshalPhase === 'pick_stand' && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#334155]">
                        {isEn ? 'Tap the stand on the 3D map or here:' : 'Dodirni poziciju na 3D mapi ili ovdje:'}
                      </span>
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
                        {isEn ? 'Right turn' : 'Desni zaokret'}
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
                        {isEn ? 'Emergency stop' : 'Hitno stani'}
                      </button>
                    </div>
                  )}

                  {marshalPhase === 'done' && (
                    <button
                      type="button"
                      onClick={nextMarshalCase}
                      className="mt-2.5 min-h-[44px] w-full rounded-xl bg-[#0B3B60] text-xs font-semibold text-white active:scale-[0.98]"
                    >
                      {depCaseIdx + 1 < departureCases.length
                        ? isEn
                          ? 'Next scenario'
                          : 'Sljedeći scenario'
                        : isEn
                        ? 'Restart mission'
                        : 'Ponovi misiju'}
                    </button>
                  )}
                </div>
              )}

              {/* MISSION 4: ARRIVAL SERVICE ROAD */}
              {missionId === 'arrival_road' && (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#0E2439]">
                      {isEn
                        ? `A320 Arrival (34.1 m) to Stand ${arrivalStand}`
                        : `Dolazak A320 (34,1 m) na poziciju ${arrivalStand}`}
                    </p>
                    <span className="font-mono-num text-xs font-semibold text-[#0B3B60]">
                      {clearedVehs.length}/{ARRIVAL_VEHICLES.length}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569]">
                    {isEn
                      ? 'Clear all vehicles from the service road in front of Stands 1, 2, and 3 before the aircraft stops.'
                      : 'Ukloni sva vozila sa crveno šrafirane servisne saobraćajnice ispred pozicija 1, 2 i 3 prije zaustavljanja aviona.'}
                  </p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {ARRIVAL_VEHICLES.map((v) => {
                      const done = clearedVehs.includes(v.id);
                      const vLabel = isEn ? v.labelEn : v.label;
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
                          <span className="truncate">
                            {done ? `${vLabel} ✓` : `${isEn ? 'Clear' : 'Ukloni'}: ${vLabel.split(' ')[0]}`}
                          </span>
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
                      {isEn ? `GA combined mode: stand ${currentGaRule.stand}` : `GA kombinovani režim: pozicija ${currentGaRule.stand}`}
                    </p>
                    <span className="font-mono-num text-xs text-[#475569]">
                      {gaIdx + 1}/{gaConflictRules.length}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569]">
                    {isEn
                      ? `Select ALL GA bays that must remain vacant for an aircraft (< 20 m) to enter ${currentGaRule.stand}:`
                      : `Označi SVE GA pozicije koje moraju biti slobodne da bi avion (< 20 m) ušao na ${currentGaRule.stand} (dodirni na 3D mapi ili dugmad):`}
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
                      {isEn ? 'Check answer' : 'Provjeri odgovor'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGaSelected([]);
                        setGaCorrect([]);
                        setGaWrong([]);
                        setGaIdx((i) => (i + 1) % gaConflictRules.length);
                        setFeedback(null);
                      }}
                      className="min-h-[44px] rounded-xl bg-[#F1F5F9] px-4 text-xs font-semibold text-[#0E2439] active:scale-[0.98]"
                    >
                      {isEn ? 'Next' : 'Sljedeća'}
                    </button>
                  </div>
                </div>
              )}

              {/* MISSION 6: JET BLAST PROTECTION (PRO.03.07) */}
              {missionId === 'jet_blast' && (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Wind className="h-4 w-4 text-[#C2410C]" />
                      <p className="text-sm font-bold text-[#0E2439]">
                        {jbStep === 'deflectors'
                          ? isEn
                            ? 'Step 1/3: Jet blast deflectors'
                            : 'Korak 1/3: Deflektori izduvnog mlaza'
                          : jbStep === 'refuel_ban'
                          ? isEn
                            ? 'Step 2/3: Adjacent parking stand'
                            : 'Korak 2/3: Susjedna parking pozicija'
                          : jbStep === 'mtow_stand1'
                          ? isEn
                            ? 'Step 3/3: Stand 1 & MTOW < 2 t'
                            : 'Korak 3/3: Pozicija 1 i MTOW < 2 t'
                          : isEn
                          ? 'PRO.03.07 — Jet Blast Protection'
                          : 'PRO.03.07 — Zaštita od jet blast-a'}
                      </p>
                    </div>
                    <span className="font-mono-num text-xs font-semibold text-[#0B3B60]">
                      {jbScore} {t.home.pointsSuffix}
                    </span>
                  </div>

                  {jbStep === 'deflectors' && (
                    <>
                      <p className="mt-1 text-xs text-[#475569]">
                        {isEn ? (
                          <>
                            Select ALL parking stands that <strong>HAVE jet blast deflectors</strong>:
                          </>
                        ) : (
                          <>
                            Označi SVE parking pozicije koje <strong>IMAJU deflektore</strong> izduvnog mlaza (dodirni na 3D mapi ili dugmad ispod):
                          </>
                        )}
                      </p>
                      <div className="mt-2 grid grid-cols-7 gap-1.5">
                        {['1', '2', '3', '4', '5', '6', '7'].map((sid) => {
                          const sel = jbSelectedDeflectors.includes(sid);
                          return (
                            <button
                              key={sid}
                              type="button"
                              onClick={() => toggleDeflectorStand(sid)}
                              className={`min-h-[44px] rounded-lg font-mono-num text-sm font-bold transition active:scale-[0.96] ${
                                sel ? 'bg-[#0B3B60] text-white' : 'bg-[#F1F5F9] text-[#0E2439]'
                              }`}
                            >
                              {sid}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={checkDeflectors}
                        className="mt-2.5 min-h-[44px] w-full rounded-xl bg-[#C2410C] text-xs font-semibold text-white active:scale-[0.98]"
                      >
                        {isEn ? 'Verify deflectors' : 'Provjeri deflektore'}
                      </button>
                    </>
                  )}

                  {jbStep === 'refuel_ban' && (
                    <>
                      <p className="mt-1 text-xs text-[#475569]">
                        {isEn ? (
                          <>
                            An aircraft taxies into <strong>Stand 2</strong> (nose toward taxilane), blasting <strong>Stand 3</strong>. What is prohibited on Stand 3?
                          </>
                        ) : (
                          <>
                            Avion ulazi na <strong>poziciju 2</strong> (nosem ka rulnoj stazi), pa izduvni mlaz pogađa <strong>poziciju 3</strong>. Šta je zabranjeno na poziciji 3?
                          </>
                        )}
                      </p>
                      <div className="mt-2.5 grid grid-cols-1 gap-2">
                        <button
                          type="button"
                          onClick={() => answerJbRefuel('ban_refuel_boarding')}
                          className="min-h-[44px] rounded-xl bg-[#0B3B60] px-3 text-left text-xs font-semibold text-white active:scale-[0.98]"
                        >
                          {isEn
                            ? 'Refueling and forward-stairs passenger boarding'
                            : 'Točenje goriva i ukrcaj putnika na prednje stepenice'}
                        </button>
                        <button
                          type="button"
                          onClick={() => answerJbRefuel('only_chocks')}
                          className="min-h-[44px] rounded-xl bg-[#F1F5F9] px-3 text-left text-xs font-semibold text-[#0E2439] active:scale-[0.98]"
                        >
                          {isEn ? 'Placing wheel chocks only' : 'Samo postavljanje podmetača pod točkove'}
                        </button>
                        <button
                          type="button"
                          onClick={() => answerJbRefuel('nothing')}
                          className="min-h-[44px] rounded-xl bg-[#F1F5F9] px-3 text-left text-xs font-semibold text-[#0E2439] active:scale-[0.98]"
                        >
                          {isEn
                            ? 'Nothing is banned if the anti-collision beacon is ON'
                            : 'Ništa nije zabranjeno ako radi anti-collision svjetlo'}
                        </button>
                      </div>
                    </>
                  )}

                  {jbStep === 'mtow_stand1' && (
                    <>
                      <p className="mt-1 text-xs text-[#475569]">
                        {isEn ? (
                          <>
                            Why does the dispatcher avoid parking aircraft lighter than <strong>MTOW &lt; 2 t</strong> on Stand 1?
                          </>
                        ) : (
                          <>
                            Zašto dispečer saobraćaja NE parkira vazduhoplove lakše od <strong>MTOW &lt; 2 t</strong> na parking poziciju 1?
                          </>
                        )}
                      </p>
                      <div className="mt-2.5 grid grid-cols-1 gap-2">
                        <button
                          type="button"
                          onClick={() => answerJbMtow('no_lights')}
                          className="min-h-[44px] rounded-xl bg-[#F1F5F9] px-3 text-left text-xs font-semibold text-[#0E2439] active:scale-[0.98]"
                        >
                          {isEn
                            ? 'Stand 1 lacks service road access'
                            : 'Pozicija 1 nema prilaz za servisnu saobraćajnicu'}
                        </button>
                        <button
                          type="button"
                          onClick={() => answerJbMtow('twy_b_blast')}
                          className="min-h-[44px] rounded-xl bg-[#0B3B60] px-3 text-left text-xs font-semibold text-white active:scale-[0.98]"
                        >
                          {isEn
                            ? 'Exposed to jet blast from departures via TWY “B”'
                            : 'Trpi izduvni mlaz aviona koji preko „B“ izlaze na PSS'}
                        </button>
                      </div>
                    </>
                  )}

                  {jbStep === 'done' && (
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#15803D]">
                        {isEn ? `Mission complete (${jbScore} pts)!` : `Misija završena (${jbScore} bod.)!`}
                      </p>
                      <button
                        type="button"
                        onClick={() => switchMission('engine_test')}
                        className="min-h-[44px] rounded-xl bg-[#0B3B60] px-4 text-xs font-semibold text-white active:scale-[0.98]"
                      >
                        {isEn ? 'Mission 07: Engine Run-Up' : 'Misija 07: Test motora'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* MISSION 7: ENGINE TEST ON STAND 7 (PRO.03.07) */}
              {missionId === 'engine_test' && (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Flame className="h-4 w-4 text-[#DC2626]" />
                      <p className="text-sm font-bold text-[#0E2439]">
                        {isEn ? 'Engine Run-Up (PRO.03.07)' : 'Testiranje motora (PRO.03.07)'}
                      </p>
                    </div>
                    <span className="font-mono-num text-xs font-semibold text-[#0B3B60]">
                      {etSelectedStand ? `${etStepsDone.length}/4 ${isEn ? 'steps' : 'mjere'}` : isEn ? 'Step 1' : 'Korak 1'}
                    </span>
                  </div>

                  {!etSelectedStand ? (
                    <>
                      <p className="mt-1 text-xs text-[#475569]">
                        {isEn ? (
                          <>
                            Which parking stand is the <strong>ONLY</strong> one approved for engine run-ups?
                          </>
                        ) : (
                          <>
                            Na kojoj parking poziciji je <strong>JEDINO</strong> dozvoljeno testiranje motora?
                          </>
                        )}
                      </p>
                      <div className="mt-2.5 grid grid-cols-4 gap-2">
                        {['1', '4', '6', '7'].map((sid) => (
                          <button
                            key={sid}
                            type="button"
                            onClick={() => pickEngineTestStand(sid)}
                            className="min-h-[44px] rounded-xl bg-[#F1F5F9] font-mono-num text-sm font-bold text-[#0B3B60] active:scale-[0.98]"
                          >
                            {isEn ? `Stand ${sid}` : `Poz. ${sid}`}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : !etFinished ? (
                    <>
                      <p className="mt-1 text-xs text-[#475569]">
                        {isEn
                          ? 'Complete all 4 mandatory dispatcher actions (each activates a 3D marker):'
                          : 'Izvrši sve 4 obavezne mjere dispečera (svaka aktivira oznaku u 3D sceni):'}
                      </p>
                      <div className="mt-2 space-y-1.5">
                        {engineTestSteps.map((st) => {
                          const done = etStepsDone.includes(st.id);
                          return (
                            <button
                              key={st.id}
                              type="button"
                              disabled={etActive}
                              onClick={() => toggleEngineTestStep(st.id)}
                              className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition active:scale-[0.98] ${
                                done
                                  ? 'bg-[#DCFCE7] text-[#14532D]'
                                  : 'bg-[#F1F5F9] text-[#0E2439]'
                              }`}
                            >
                              <span>{st.title}</span>
                              {done ? (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                              ) : (
                                <ShieldAlert className="h-4 w-4 shrink-0 text-[#64748B]" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                      {!etActive ? (
                        <button
                          type="button"
                          onClick={startEngineTest}
                          className="mt-2.5 min-h-[44px] w-full rounded-xl bg-[#C2410C] text-xs font-semibold text-white active:scale-[0.98]"
                        >
                          {isEn ? 'Start engine run-up' : 'Pokreni testiranje motora'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={finishEngineTest}
                          className="mt-2.5 min-h-[44px] w-full rounded-xl bg-[#15803D] text-xs font-semibold text-white active:scale-[0.98]"
                        >
                          {isEn ? 'Finish test (CH 2 + remove STOP)' : 'Završi test (kanal 2 + ukloni STOP)'}
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#15803D]">
                        {isEn
                          ? `Test complete, STOP removed (${etScore} pts)!`
                          : `Test završen, STOP uklonjen (${etScore} bod.)!`}
                      </p>
                      <button
                        type="button"
                        onClick={() => switchMission('toga_blast')}
                        className="min-h-[44px] rounded-xl bg-[#0B3B60] px-4 text-xs font-semibold text-white active:scale-[0.98]"
                      >
                        {isEn ? 'Mission 08: TO/GA test' : 'Misija 08: TO/GA test'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* MISSION 8: CODE C TO/GA JET BLAST HAZARD ZONES (PRO.03.07) */}
              {missionId === 'toga_blast' && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Gauge className="h-4 w-4 text-[#C2410C]" />
                      <p className="text-sm font-bold text-[#0E2439]">
                        {togaSpec.name} — TO/GA Jet Blast
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {(['a320', 'b737'] as TogaAircraftId[]).map((aid) => (
                        <button
                          key={aid}
                          type="button"
                          onClick={() => {
                            apronAudio.playClick();
                            setTogaAircraft(aid);
                          }}
                          className={`min-h-[34px] rounded-lg px-2.5 text-[11px] font-bold transition active:scale-[0.96] ${
                            togaAircraft === aid
                              ? 'bg-[#0B3B60] text-white'
                              : 'bg-[#F1F5F9] text-[#334155]'
                          }`}
                        >
                          {TOGA_AIRCRAFT_SPECS[aid].shortName}
                        </button>
                      ))}
                    </div>
                  </div>

                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    {isEn ? 'Engine' : 'Motor'}: {togaSpec.engine} · IDLE <span className="font-mono-num font-semibold text-[#C2410C]">{togaSpec.idleRangeM}</span> · TO/GA <span className="font-mono-num font-semibold text-[#B91C1C]">{togaSpec.togaRangeM}</span>
                  </p>

                  {/* Interactive Throttle Level Switcher */}
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'idle', label: 'IDLE · 38 m', bg: 'bg-[#D97706]' },
                        { id: 'half', label: '50% · 95 m', bg: 'bg-[#EA580C]' },
                        { id: 'toga', label: 'TO/GA · 180 m', bg: 'bg-[#B91C1C]' },
                      ] as { id: 'idle' | 'half' | 'toga'; label: string; bg: string }[]
                    ).map((lvl) => (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => {
                          apronAudio.playRadioChirp();
                          setTogaThrottle(lvl.id);
                          setTogaBlastTestActive(lvl.id === 'toga');
                        }}
                        className={`min-h-[40px] rounded-lg font-mono-num text-[11px] font-bold transition active:scale-[0.96] ${
                          togaThrottle === lvl.id
                            ? `${lvl.bg} text-white`
                            : 'bg-[#F1F5F9] text-[#334155]'
                        }`}
                      >
                        {lvl.label}
                      </button>
                    ))}
                  </div>

                  {/* Interactive 6-Object Strip (mirrors 3D raycast selection) */}
                  <div className="no-scrollbar mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {togaHazardSubjects.map((sub) => {
                      const sel = togaSelectedId === sub.id;
                      const done = togaClassifiedIds.includes(sub.id);
                      const cleared = togaClearedIds.includes(sub.id);
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => selectTogaSubject(sub.id)}
                          className={`flex min-h-[44px] shrink-0 flex-col items-start justify-center rounded-xl px-2.5 text-left transition active:scale-[0.96] ${
                            sel
                              ? 'bg-[#0B3B60] text-white'
                              : done
                              ? 'bg-[#DCFCE7] text-[#14532D]'
                              : 'bg-[#F1F5F9] text-[#0E2439]'
                          }`}
                        >
                          <span className="text-[11px] font-bold leading-tight whitespace-nowrap">
                            {sub.label} {cleared ? '✓' : done && !sub.mustClearForToga ? '✓' : ''}
                          </span>
                          <span className={`font-mono-num text-[10px] leading-tight ${sel ? 'text-[#BAE6FD]' : 'text-[#64748B]'}`}>
                            {sub.distanceLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Classification buttons for selected object */}
                  {!togaCompleted && activeTogaSubject && (
                    <div className="mt-2">
                      <p className="text-xs text-[#475569]">
                        {isEn ? (
                          <>
                            Classify zone for <strong>{activeTogaSubject.label}</strong> ({activeTogaSubject.distanceLabel}):
                          </>
                        ) : (
                          <>
                            Odredi zonu za <strong>{activeTogaSubject.label}</strong> ({activeTogaSubject.distanceLabel}):
                          </>
                        )}
                      </p>
                      <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                        {(['intake', 'side', 'high_risk', 'caution', 'toga_zone', 'safe'] as TogaZoneClass[]).map((zk) => (
                          <button
                            key={zk}
                            type="button"
                            onClick={() => classifyTogaZone(zk)}
                            className="min-h-[44px] rounded-xl px-2 text-[11px] font-bold text-white transition active:scale-[0.96]"
                            style={{ backgroundColor: togaZoneLabels[zk].colorHex }}
                          >
                            {togaZoneLabels[zk].short}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Run TO/GA Blast Verification Test */}
                  {!togaCompleted ? (
                    <button
                      type="button"
                      onClick={runTogaBlastTest}
                      className="mt-2.5 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#B91C1C] px-4 text-xs font-bold text-white active:scale-[0.98]"
                    >
                      <Flame className="h-4 w-4 shrink-0" />
                      <span>
                        {isEn
                          ? `Run TO/GA test (${togaClearedIds.length}/5 cleared)`
                          : `Pokreni TO/GA test (${togaClearedIds.length}/5 uklonjeno)`}
                      </span>
                    </button>
                  ) : (
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#15803D]">
                        {isEn ? `TO/GA corridor clear! (${togaScore} pts)` : `TO/GA zona čista! (${togaScore} bod.)`}
                      </p>
                      <button
                        type="button"
                        onClick={() => switchMission('hs1_hotspot')}
                        className="min-h-[44px] rounded-xl bg-[#0B3B60] px-4 text-xs font-semibold text-white active:scale-[0.98]"
                      >
                        {isEn ? 'Mission 09: HS1' : 'Misija 09: HS1'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* MISSION 9: HOT SPOT HS1 (AD 2 LYTV 02.1-1) */}
              {missionId === 'hs1_hotspot' && (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <AlertTriangle className="h-4 w-4 text-[#DC2626]" />
                      <p className="text-sm font-bold text-[#0E2439]">
                        {hs1Idx + 1}/{HS1_SCENARIOS.length}: {isEn ? currentHs1.titleEn : currentHs1.title}
                      </p>
                    </div>
                    <span className="font-mono-num text-xs font-semibold text-[#0B3B60]">
                      {hs1Score} {t.home.pointsSuffix}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                    {isEn ? currentHs1.promptEn : currentHs1.prompt}
                  </p>
                  <div className="mt-2.5 space-y-1.5">
                    {currentHs1.options.map((opt) => {
                      const chosen = hs1Selected === opt.id;
                      const isCorrect = opt.id === currentHs1.correctId;
                      let cls = 'bg-[#F1F5F9] text-[#0E2439]';
                      if (hs1Selected === currentHs1.correctId && isCorrect) {
                        cls = 'bg-[#DCFCE7] text-[#14532D] border border-[#15803D]';
                      } else if (chosen && !isCorrect) {
                        cls = 'bg-[#FEE2E2] text-[#7F1D1D] border border-[#DC2626]';
                      }
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => answerHs1(opt.id)}
                          className={`flex min-h-[44px] w-full items-center rounded-xl px-3 py-2 text-left text-xs font-semibold transition active:scale-[0.98] ${cls}`}
                        >
                          {isEn ? opt.labelEn : opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {hs1Selected === currentHs1.correctId && !hs1Done && (
                    <button
                      type="button"
                      onClick={nextHs1}
                      className="mt-2.5 min-h-[44px] w-full rounded-xl bg-[#0B3B60] text-xs font-semibold text-white active:scale-[0.98]"
                    >
                      {isEn ? 'Next HS1 scenario' : 'Sljedeći HS1 scenario'}
                    </button>
                  )}
                  {hs1Done && (
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#15803D]">
                        {isEn ? `HS1 complete (${hs1Score} pts)!` : `HS1 završeno (${hs1Score} bod.)!`}
                      </p>
                      <button
                        type="button"
                        onClick={() => switchMission('passenger_blast')}
                        className="min-h-[44px] rounded-xl bg-[#0B3B60] px-4 text-xs font-semibold text-white active:scale-[0.98]"
                      >
                        {isEn ? 'Mission 10: Passengers' : 'Misija 10: Putnici'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* MISSION 10: PASSENGER COLUMN PROTECTION (PRO.03.07 §5.3) */}
              {missionId === 'passenger_blast' && (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <ShieldAlert className="h-4 w-4 text-[#15803D]" />
                      <p className="text-sm font-bold text-[#0E2439]">
                        {paxIdx + 1}/{PASSENGER_BLAST_SCENARIOS.length}: {isEn ? currentPax.titleEn : currentPax.title}
                      </p>
                    </div>
                    <span className="font-mono-num text-xs font-semibold text-[#0B3B60]">
                      {paxScore} {t.home.pointsSuffix}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                    {isEn ? currentPax.promptEn : currentPax.prompt}
                  </p>
                  {/* Realistic Tivat Airport Terminal 1/2 -> Service Road -> Stand route selector */}
                  <div className="mt-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0E2439]">
                        <Footprints className="h-3.5 w-3.5 text-[#15803D]" />
                        <span>
                          {isEn ? 'Service road passenger route (99%)' : 'Ruta putnika saobraćajnicom (99%)'}
                        </span>
                      </span>
                      <div className="flex items-center gap-1">
                        {(['T1', 'T2'] as PaxTerminalId[]).map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => {
                              apronAudio.playClick();
                              setPaxTerminal(term);
                            }}
                            aria-pressed={paxTerminal === term}
                            className={`min-h-[34px] rounded-lg px-2.5 text-[11px] font-bold transition active:scale-[0.97] ${
                              paxTerminal === term ? 'bg-[#15803D] text-white' : 'bg-white text-[#334155] border border-[#CBD5E1]'
                            }`}
                          >
                            {term === 'T1' ? 'Terminal 1' : 'Terminal 2'}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="mt-2 flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
                      {['1', '2', '3', '4', '5', '5A', '6', '7'].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => {
                            apronAudio.playClick();
                            setPaxTargetStand(st);
                          }}
                          className={`min-h-[34px] min-w-[38px] shrink-0 rounded-lg px-2 text-[11px] font-bold transition active:scale-[0.97] ${
                            paxTargetStand === st
                              ? 'bg-[#0B3B60] text-white'
                              : 'bg-white text-[#334155] border border-[#CBD5E1]'
                          }`}
                        >
                          {isEn ? `S${st}` : `P${st}`}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-2.5 space-y-1.5">
                    {currentPax.options.map((opt) => {
                      const chosen = paxSelected === opt.id;
                      const isCorrect = opt.id === currentPax.correctId;
                      let cls = 'bg-[#F1F5F9] text-[#0E2439]';
                      if (paxSelected === currentPax.correctId && isCorrect) {
                        cls = 'bg-[#DCFCE7] text-[#14532D] border border-[#15803D]';
                      } else if (chosen && !isCorrect) {
                        cls = 'bg-[#FEE2E2] text-[#7F1D1D] border border-[#DC2626]';
                      }
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => answerPax(opt.id)}
                          className={`flex min-h-[44px] w-full items-center rounded-xl px-3 py-2 text-left text-xs font-semibold transition active:scale-[0.98] ${cls}`}
                        >
                          {isEn ? opt.labelEn : opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {paxSelected === currentPax.correctId && !paxDone && (
                    <button
                      type="button"
                      onClick={nextPax}
                      className="mt-2.5 min-h-[44px] w-full rounded-xl bg-[#0B3B60] text-xs font-semibold text-white active:scale-[0.98]"
                    >
                      {isEn ? 'Next passenger scenario' : 'Sljedeći scenario'}
                    </button>
                  )}
                  {paxDone && (
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#15803D]">
                        {isEn ? `Mission complete (${paxScore} pts)!` : `Misija završena (${paxScore} bod.)!`}
                      </p>
                      <button
                        type="button"
                        onClick={() => switchMission('free_drive')}
                        className="min-h-[44px] rounded-xl bg-[#0B3B60] px-4 text-xs font-semibold text-white active:scale-[0.98]"
                      >
                        {isEn ? 'Free Drive' : 'Slobodna vožnja'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* MISSION 9: FREE DRIVE CONTROLS */}
              {missionId === 'free_drive' && (
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-[#475569]">{t.game.freeDriveHint}</p>
                    <button
                      type="button"
                      onClick={() => {
                        apronAudio.playClick();
                        setShowJetBlastOverlay((v) => !v);
                      }}
                      className={`flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition active:scale-[0.98] ${
                        showJetBlastOverlay
                          ? 'bg-[#C2410C] text-white'
                          : 'bg-[#F1F5F9] text-[#0E2439]'
                      }`}
                    >
                      <Wind className="h-3.5 w-3.5" />
                      <span>{showJetBlastOverlay ? t.game.hideBlast : t.game.showBlast}</span>
                    </button>
                  </div>
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      aria-label={t.game.steerLeft}
                      onPointerDown={() => setDrive(0.8, 1)}
                      onPointerUp={() => setDrive(0, 0)}
                      onPointerLeave={() => setDrive(0, 0)}
                      className="flex min-h-[48px] min-w-[54px] items-center justify-center rounded-xl bg-[#F1F5F9] text-[#0B3B60] active:bg-[#0B3B60] active:text-white"
                    >
                      <ArrowLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      aria-label={t.game.driveFwd}
                      onPointerDown={() => setDrive(1, 0)}
                      onPointerUp={() => setDrive(0, 0)}
                      onPointerLeave={() => setDrive(0, 0)}
                      className="flex min-h-[48px] min-w-[60px] items-center justify-center rounded-xl bg-[#0B3B60] text-white active:scale-[0.96]"
                    >
                      <ArrowUp className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      aria-label={t.game.driveBack}
                      onPointerDown={() => setDrive(-0.8, 0)}
                      onPointerUp={() => setDrive(0, 0)}
                      onPointerLeave={() => setDrive(0, 0)}
                      className="flex min-h-[48px] min-w-[54px] items-center justify-center rounded-xl bg-[#F1F5F9] text-[#0B3B60] active:bg-[#0B3B60] active:text-white"
                    >
                      <ArrowDown className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      aria-label={t.game.steerRight}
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
              <h3 className="font-display text-2xl font-bold text-[#0E2439]">{t.game.radioTitle}</h3>
              <button
                type="button"
                onClick={() => setShowRadioSheet(false)}
                className="min-h-[44px] rounded-xl bg-[#F1F5F9] px-4 text-xs font-semibold text-[#0E2439] active:scale-[0.98]"
              >
                {t.game.close}
              </button>
            </div>
            <div className="mt-2">
              <SpeakButton
                id="game_radio_sheet"
                text={(obsStep.startsWith('fuel') ? radioScenario2 : radioScenario3)
                  .map((l) => `${getSpeakerLabel(l.speaker, language)}: ${l.text}`)
                  .join(' ')}
                label={t.game.readVhf}
                lang={language}
              />
            </div>
            <div className="mt-3 space-y-2.5">
              {(obsStep.startsWith('fuel') ? radioScenario2 : radioScenario3).map((line, i) => (
                <div key={i} className="rounded-xl bg-[#F4F7FA] p-3 text-xs leading-relaxed text-[#1E293B]">
                  <div className="font-mono-num text-[11px] font-bold text-[#0B3B60]">
                    {getSpeakerLabel(line.speaker, language)}
                  </div>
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
