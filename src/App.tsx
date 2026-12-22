import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Gamepad2,
  Home,
  Play,
  ArrowRight,
} from 'lucide-react';
import { GameView } from './components/GameView';
import { GuideView } from './components/GuideView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QuizView } from './components/QuizView';
import { TivatAirport3D } from './components/TivatAirport3D';
import { JET_BLAST_META, MISSIONS, PROCEDURE_META } from './data/procedureData';
import { apronAudio } from './utils/audio';
import { clearProgress, loadProgress, saveProgress, StoredProgress } from './utils/progressStore';
import { stopSpeech } from './utils/tts';

type TabId = 'home' | 'game' | 'guide' | 'quiz';

const TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Početna', icon: Home },
  { id: 'game', label: '3D Igra', icon: Gamepad2 },
  { id: 'guide', label: 'Priručnik', icon: BookOpen },
  { id: 'quiz', label: 'Kviz', icon: Award },
];

export default function App() {
  const [tab, setTab] = useState<TabId>('home');
  const [selectedMissionId, setSelectedMissionId] = useState<string>('zones');
  const [progress, setProgress] = useState<StoredProgress>(() => loadProgress());

  useEffect(() => {
    apronAudio.setEnabled(progress.soundEnabled);
    saveProgress(progress);
  }, [progress]);

  const handleLaunchMission = useCallback((missionId: string) => {
    apronAudio.playClick();
    setSelectedMissionId(missionId);
    setTab('game');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleCompleteMission = useCallback((missionId: string, score: number) => {
    setProgress((prev) => {
      const existing = prev.completedMissions[missionId];
      const best = existing ? Math.max(existing.score, score) : score;
      return {
        ...prev,
        completedMissions: {
          ...prev.completedMissions,
          [missionId]: { score: best, completedAt: new Date().toISOString() },
        },
      };
    });
  }, []);

  const handleSaveQuizScore = useCallback((score: number) => {
    setProgress((prev) => ({
      ...prev,
      bestQuizScore: prev.bestQuizScore === null ? score : Math.max(prev.bestQuizScore, score),
      totalQuizAttempts: prev.totalQuizAttempts + 1,
    }));
  }, []);

  const handleResetAll = useCallback(() => {
    const fresh = clearProgress();
    setProgress(fresh);
  }, []);

  const toggleSound = useCallback(() => {
    setProgress((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const toggleLighting = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      lightingMode: prev.lightingMode === 'day' ? 'golden' : 'day',
    }));
  }, []);

  const completedCount = Object.keys(progress.completedMissions).length;

  return (
    <div className="flex min-h-dvh flex-col bg-[#F4F7FA] text-[#0E2439]">
      {/* Compact Sticky Top Header (safe-area aware) */}
      <header className="pt-safe sticky top-0 z-40 border-b border-[#0B3B60]/10 bg-white">
        <div className="mx-auto flex h-13 max-w-7xl items-center justify-between gap-4 px-4">
          <button
            type="button"
            onClick={() => setTab('home')}
            className="font-display shrink-0 whitespace-nowrap text-xl font-bold tracking-tight text-[#0B3B60] active:scale-[0.98]"
          >
            Tivat Apron
          </button>

          {/* Desktop concise single-line nav links */}
          <nav className="hidden items-center gap-6 md:flex">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  apronAudio.playClick();
                  stopSpeech();
                  setTab(t.id);
                }}
                className={`whitespace-nowrap shrink-0 text-sm font-semibold transition-colors ${
                  tab === t.id
                    ? 'text-[#0B3B60] underline decoration-2 underline-offset-8'
                    : 'text-[#475569] hover:text-[#0E2439]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => handleLaunchMission(selectedMissionId)}
              className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-[#0B3B60] px-3.5 text-xs font-semibold text-white whitespace-nowrap transition active:scale-[0.98]"
            >
              <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
              <span>Start</span>
            </button>
          </div>
        </div>
      </header>

      <OfflineIndicator />

      {/* Main Content */}
      <main className="flex-1">
        {tab === 'home' && (
          <div className="pb-24">
            {/* Full-Bleed Live 3D Hero Section */}
            <section className="relative h-[58dvh] min-h-[410px] max-h-[580px] w-full overflow-hidden bg-[#CDE4F7]">
              <div className="absolute inset-0">
                <TivatAirport3D
                  mode="hero"
                  lightingMode={progress.lightingMode}
                  cameraPreset="default"
                />
              </div>
              {/* Measured gradient scrim for WCAG AA contrast on crisp white text */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B2338]/90 via-[#0B2338]/40 to-transparent" />

              <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-6 sm:px-6 sm:pb-10">
                <p className="text-xs font-medium text-[#E0F2FE]">
                  {PROCEDURE_META.operator} · {PROCEDURE_META.code} {PROCEDURE_META.edition} · {JET_BLAST_META.code}
                </p>
                <h1 className="font-display mt-1.5 max-w-2xl text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.04] font-bold tracking-tight text-white [text-wrap:balance]">
                  Sigurno voženje vazduhoplova i zaštita od izduvnog mlaza
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#E2E8F0]">
                  Interaktivna 3D simulacija za pravila kretanja vozila, signalizaciju, GA režime, zaštitu od jet blast-a i testiranje motora na Aerodromu Tivat.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleLaunchMission('zones')}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#F5B400] px-6 text-sm font-bold text-[#0E2439] shadow-lg transition active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4 shrink-0 fill-current" />
                    <span className="whitespace-nowrap">Započni 3D igru</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      apronAudio.playClick();
                      setTab('guide');
                    }}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-white/95 px-5 text-sm font-semibold text-[#0B3B60] transition active:scale-[0.98]"
                  >
                    <span>Priručnik</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>
                </div>
              </div>
            </section>

            {/* Full-Width Quantitative Key Rules Strip */}
            <section className="border-b border-[#E2E8F0] bg-white">
              <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-[#F1F5F9] sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
                <div className="p-4 sm:p-5">
                  <div className="font-mono-num text-2xl font-bold text-[#0B3B60]">4,5 m</div>
                  <div className="mt-0.5 text-xs text-[#475569]">Sigurnosno razdvajanje (Cat C)</div>
                </div>
                <div className="p-4 sm:p-5">
                  <div className="font-mono-num text-2xl font-bold text-[#0B3B60]">33–36 m</div>
                  <div className="mt-0.5 text-xs text-[#475569]">Obavezan parker-signalista</div>
                </div>
                <div className="p-4 sm:p-5">
                  <div className="font-mono-num text-2xl font-bold text-[#0B3B60]">Poz. 1–3</div>
                  <div className="mt-0.5 text-xs text-[#475569]">Slobodna cesta u dolasku</div>
                </div>
                <div className="p-4 sm:p-5">
                  <div className="font-mono-num text-2xl font-bold text-[#0B3B60]">&lt; 20 m</div>
                  <div className="mt-0.5 text-xs text-[#475569]">GA sopstveni pogon (G1–G6)</div>
                </div>
                <div className="p-4 sm:p-5">
                  <div className="font-mono-num text-2xl font-bold text-[#C2410C]">0–60 m</div>
                  <div className="mt-0.5 text-xs text-[#475569]">Jet Blast High Risk (Cat C)</div>
                </div>
                <div className="p-4 sm:p-5">
                  <div className="font-mono-num text-2xl font-bold text-[#B91C1C]">Poz. 7</div>
                  <div className="mt-0.5 text-xs text-[#475569]">Jedino mjesto za test motora</div>
                </div>
              </div>
            </section>

            {/* Mission Selector Grid */}
            <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-2xl font-bold text-[#0E2439] sm:text-3xl">
                  Izaberi misiju
                </h2>
                <span className="font-mono-num text-xs font-semibold text-[#475569]">
                  Završeno {completedCount}/{MISSIONS.length - 1}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {MISSIONS.map((m) => {
                  const done = progress.completedMissions[m.id];
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleLaunchMission(m.id)}
                      className="flex min-h-[112px] flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 text-left transition active:scale-[0.98]"
                    >
                      <div className="flex w-full items-start justify-between gap-3">
                        <div>
                          <div className="font-mono-num text-xs font-semibold text-[#64748B]">
                            {m.number} · {m.badgeText}
                          </div>
                          <h3 className="mt-1 text-base font-bold text-[#0E2439]">{m.title}</h3>
                        </div>
                        {done && <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15803D]" />}
                      </div>
                      <div className="mt-3 flex w-full items-center justify-between gap-2 text-xs text-[#475569]">
                        <span className="truncate">{m.subtitle}</span>
                        <span className="shrink-0 font-semibold text-[#0B3B60]">
                          {done ? `${done.score} bod.` : 'Pokreni →'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Purpose Summary */}
            <section className="mx-auto mt-8 max-w-7xl px-4 sm:px-6">
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                <h2 className="font-display text-2xl font-bold text-[#0E2439]">
                  Namjena i učesnici procedure
                </h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#334155]">
                  Platforma Aerodroma Tivat svojim dimenzijama i orijentacijom parkiranja („nosem ka rulnoj stazi“) stvara izazove u pogledu sigurnosti kretanja i izduvnog mlaza motora (jet blast). Aplikacija objedinjuje procedure <strong>PRO.</strong> i <strong>PRO.03.07</strong> za osoblje Aerodroma Crne Gore (Operativni centar, Prihvat i otprema, Vatrogasno-spasilačka služba, Bezbjednost, Tehnička služba) kao i za Jugopetrol, ketering, Tehničku službu Air Montenegro, JAT Tehniku i ostale organizacije zemaljskog opsluživanja, u koordinaciji sa AKL Tivat.
                </p>
              </div>
            </section>
          </div>
        )}

        {tab === 'game' && (
          <GameView
            initialMissionId={selectedMissionId}
            completedMissions={progress.completedMissions}
            soundEnabled={progress.soundEnabled}
            lightingMode={progress.lightingMode}
            onToggleSound={toggleSound}
            onToggleLighting={toggleLighting}
            onCompleteMission={handleCompleteMission}
          />
        )}

        {tab === 'guide' && <GuideView />}

        {tab === 'quiz' && (
          <QuizView
            progress={progress}
            onSaveQuizScore={handleSaveQuizScore}
            onResetAll={handleResetAll}
            onLaunchMission={handleLaunchMission}
          />
        )}
      </main>

      {/* Fixed Mobile-First Bottom Tab Bar (max 4 tabs, >= 44px targets, safe area) */}
      <nav
        aria-label="Glavna navigacija"
        className="pb-safe fixed right-0 bottom-0 left-0 z-40 border-t border-[#0B3B60]/12 bg-white"
      >
        <div className="mx-auto grid h-[60px] max-w-lg grid-cols-4 items-center">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  apronAudio.playClick();
                  stopSpeech();
                  setTab(t.id);
                }}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition active:scale-[0.96] ${
                  active ? 'text-[#0B3B60]' : 'text-[#64748B]'
                }`}
              >
                {active && (
                  <span className="absolute top-0 h-[3px] w-10 rounded-b-full bg-[#0B3B60]" />
                )}
                <Icon className="h-5 w-5 shrink-0" />
                <span className="whitespace-nowrap">{t.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
