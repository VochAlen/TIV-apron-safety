import React from 'react';
import {
  Box,
  Compass,
  GraduationCap,
  Layers,
  ShieldCheck,
  Smartphone,
  Volume2,
  BookOpen,
  CloudLightning,
  Megaphone,
  Mic,
  ScanSearch,
  Users,
} from 'lucide-react';
import type { AppLang } from '../utils/progressStore';
import { MISSIONS } from '../data/procedureData';
import { QUESTION_BANK } from '../game/bank';
import { ROLES } from '../game/types';

interface InfoViewProps {
  language: AppLang;
}

const TypeScriptIcon: React.FC<{ className?: string }> = ({ className = 'h-7 w-7' }) => (
  <svg viewBox="0 0 128 128" className={className} aria-hidden="true">
    <rect width="128" height="128" rx="20" fill="#3178C6" />
    <path
      d="M55.5 67.2H42.2V106H32.1V67.2H18.9V58.6H55.5v8.6ZM106.2 69.1c-2.5-1.5-5.6-2.5-9.2-2.5-4.3 0-7.2 1.7-7.2 4.7 0 2.9 2.2 4.3 7.8 6.4 8.6 3.1 13.7 7.1 13.7 15.1 0 9.1-7.1 14.5-18.3 14.5-5.6 0-11-1.3-14.6-3.2l2.3-8.5c3.2 1.7 7.8 3.2 12.6 3.2 5.1 0 7.9-2 7.9-5.2 0-3.1-2.3-4.7-7.9-6.8-8.3-3-13.5-7.4-13.5-14.8 0-8.6 6.8-14.3 17.5-14.3 5.1 0 9.2 1 12.1 2.4l-3.2 8.7Z"
      fill="#FFFFFF"
    />
  </svg>
);

const ViteIcon: React.FC<{ className?: string }> = ({ className = 'h-7 w-7' }) => (
  <svg viewBox="0 0 128 128" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="vite-grad-a" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#41D1FF" />
        <stop offset="100%" stopColor="#BD34FE" />
      </linearGradient>
      <linearGradient id="vite-grad-b" x1="50%" y1="0%" x2="50%" y2="100%">
        <stop offset="0%" stopColor="#FFEA83" />
        <stop offset="8%" stopColor="#FFDD35" />
        <stop offset="100%" stopColor="#FFA800" />
      </linearGradient>
    </defs>
    <path
      d="M119.5 23.6 67.3 117c-1.1 2-3.9 2-5 0L8.5 23.6c-1.2-2.2.7-4.8 3.1-4.3l52.2 9.3c.4.1.8.1 1.2 0l51.4-9.3c2.4-.4 4.3 2.1 3.1 4.3Z"
      fill="url(#vite-grad-a)"
    />
    <path
      d="M87.4 8 47.6 15.8c-.7.1-1.2.7-1.2 1.4l-2.4 41.3c-.1 1 .9 1.8 1.9 1.6l11.1-2.6c1-.2 1.9.7 1.7 1.7l-3.3 16.1c-.2 1 .8 1.9 1.8 1.6l6.8-2.1c1-.3 2 .6 1.8 1.6l-5.2 25.3c-.3 1.6 1.8 2.4 2.7 1.1l.6-.9 32.8-65.4c.5-1.1-.4-2.3-1.6-2.1l-11.4 2.2c-1.1.2-2-.8-1.7-1.8L89.2 9.7c.3-1.1-.7-2-1.8-1.7Z"
      fill="url(#vite-grad-b)"
    />
  </svg>
);

const GitHubIcon: React.FC<{ className?: string }> = ({ className = 'h-7 w-7' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
    />
  </svg>
);

const VercelIcon: React.FC<{ className?: string }> = ({ className = 'h-7 w-7' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M12 2 24 22H0L12 2Z" />
  </svg>
);

const ReactIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="2.1" fill="#0EA5E9" />
    <ellipse cx="12" cy="12" rx="10" ry="3.8" stroke="#0EA5E9" strokeWidth="1.5" />
    <ellipse
      cx="12"
      cy="12"
      rx="10"
      ry="3.8"
      stroke="#0EA5E9"
      strokeWidth="1.5"
      transform="rotate(60 12 12)"
    />
    <ellipse
      cx="12"
      cy="12"
      rx="10"
      ry="3.8"
      stroke="#0EA5E9"
      strokeWidth="1.5"
      transform="rotate(120 12 12)"
    />
  </svg>
);

const TailwindIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="#06B6D4" aria-hidden="true">
    <path d="M12 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35.98 1 2.09 2.15 4.59 2.15 2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.3-.74-1.91-1.35C15.61 7.15 14.5 6 12 6ZM7 12c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.3.74 1.91 1.35C8.39 16.85 9.5 18 12 18c2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.3-.74-1.91-1.35C10.61 13.15 9.5 12 7 12Z" />
  </svg>
);

export const InfoView: React.FC<InfoViewProps> = ({ language }) => {
  const isEn = language === 'en';

  const coreTech = [
    {
      name: 'TypeScript',
      role: isEn ? 'Type-safe application logic' : 'Tipizirani kod i sigurnost logike',
      detail: isEn
        ? 'Strict static typing across 3D scene geometry, procedure datasets, bilingual dictionaries, and mission state.'
        : 'Stroga statička tipizacija za 3D geometriju, bazu procedura, dvojezični interfejs i logiku misija.',
      icon: TypeScriptIcon,
      accentBg: 'bg-[#EFF6FF]',
      accentBorder: 'border-[#BFDBFE]',
      iconColor: 'text-[#3178C6]',
    },
    {
      name: 'Vite',
      role: isEn ? 'Build engine & asset bundling' : 'Build alat i optimizacija paketa',
      detail: isEn
        ? 'Fast ES-module bundler powering development workflows, production builds, and PWA service worker generation.'
        : 'Brzi bundler za ES module, optimizovan produkcijski build i generisanje PWA service workera.',
      icon: ViteIcon,
      accentBg: 'bg-[#F5F3FF]',
      accentBorder: 'border-[#DDD6FE]',
      iconColor: 'text-[#6D28D9]',
    },
    {
      name: 'GitHub',
      role: isEn ? 'Source control & versioning' : 'Kontrola verzija i izvorni kod',
      detail: isEn
        ? 'Structured repository workflow for tracking procedure revisions, 3D scene improvements, and collaborative updates.'
        : 'Upravljanje izvornim kodom, praćenje revizija procedura i organizacija budućih unapređenja aplikacije.',
      icon: GitHubIcon,
      accentBg: 'bg-[#F1F5F9]',
      accentBorder: 'border-[#CBD5E1]',
      iconColor: 'text-[#0F172A]',
    },
    {
      name: 'Vercel',
      role: isEn ? 'Cloud hosting & delivery' : 'Hosting i isporuka aplikacije',
      detail: isEn
        ? 'Modern edge deployment pipeline designed for fast global HTTPS delivery and instant mobile PWA updates.'
        : 'Moderna cloud platforma za brzu HTTPS isporuku na mobilne uređaje i automatsko ažuriranje aplikacije.',
      icon: VercelIcon,
      accentBg: 'bg-[#F8FAFC]',
      accentBorder: 'border-[#CBD5E1]',
      iconColor: 'text-[#000000]',
    },
  ];

  const supportingTech = [
    {
      name: 'React 19',
      desc: isEn ? 'Modular UI components & state' : 'Modularni interfejs i stanje',
      icon: ReactIcon,
      iconBg: 'bg-[#F0F9FF]',
    },
    {
      name: 'Three.js',
      desc: isEn ? 'Real-time 3D WebGL apron scene' : '3D scena platforme',
      icon: ({ className }: { className?: string }) => (
        <Box className={`${className ?? 'h-6 w-6'} text-[#0B3B60]`} />
      ),
      iconBg: 'bg-[#EEF4FA]',
    },
    {
      name: 'Tailwind CSS 4',
      desc: isEn ? 'Mobile-first responsive design' : 'Mobile-first responzivni dizajn',
      icon: TailwindIcon,
      iconBg: 'bg-[#ECFEFF]',
    },
    {
      name: 'Web Speech API',
      desc: isEn ? 'Reading aloud and microphone' : 'Čitanje naglas i mikrofon',
      icon: ({ className }: { className?: string }) => (
        <Volume2 className={`${className ?? 'h-6 w-6'} text-[#0B3B60]`} />
      ),
      iconBg: 'bg-[#EEF4FA]',
    },
    {
      name: 'PWA',
      desc: isEn ? 'Installable & offline-ready app' : 'Instalacija i offline rad',
      icon: ({ className }: { className?: string }) => (
        <Smartphone className={`${className ?? 'h-6 w-6'} text-[#15803D]`} />
      ),
      iconBg: 'bg-[#F0FDF4]',
    },
    {
      name: 'Local Storage',
      desc: isEn ? 'Scores stay on the device' : 'Rezultati ostaju na uređaju',
      icon: ({ className }: { className?: string }) => (
        <ShieldCheck className={`${className ?? 'h-6 w-6'} text-[#0B3B60]`} />
      ),
      iconBg: 'bg-[#EEF4FA]',
    },
  ];

  const L = (cg: string, en: string) => (isEn ? en : cg);

  const sourceGroups: { title: string; items: { code: string; title: string }[] }[] = [
    {
      title: L('Procedure i dokumenta aerodroma', 'Airport procedures and documents'),
      items: [
        { code: 'PRO. · 03SEP26 · 01/00', title: L('Procedura o sigurnom voženju vazduhoplova na platformi Aerodroma Tivat', 'Procedure for Safe Aircraft Taxiing on the Apron of Tivat Airport') },
        { code: 'PRO. · 03SEP26 · 01/00', title: L('Procedura o pravilima kretanja vozila i vuči vazduhoplova na Aerodromu Tivat', 'Procedure for Vehicle Movement and Aircraft Towing at Tivat Airport') },
        { code: 'PRO.03.07 · 28SEP26 · 01/00', title: L('Procedura za zaštitu od izduvnog mlaza motora i testiranje motora', 'Jet Blast Protection and Aircraft Engine Run-Up Procedure') },
        { code: 'PRI.03.01 · 10JUN25 · 03/00', title: L('Priručnik upravljanja sigurnošću Aerodroma Tivat', 'Safety Management Manual of Tivat Airport') },
        { code: L('Izdanje 01 · Prilog A87', 'Edition 01 · Annex A87'), title: L('Uputstvo za izdavanje ADP dokumenata i Izjava zaposlenog', 'Instruction for Issuing ADPs and the Employee Statement') },
        { code: L('Verzija 1.0', 'Version 1.0'), title: L('Obrazac za primopredaju aktivnosti', 'Shift Handover Form') },
      ],
    },
    {
      title: L('Kontrola letenja i karta', 'Air traffic control and chart'),
      items: [
        { code: 'SMATSA v4.0 · 26.12.2024.', title: L('Sporazum o koordinaciji između Aerodroma Tivat i SMATSA (AKL Tivat)', 'Coordination Agreement between Tivat Airport and SMATSA (Tivat ATC)') },
        { code: 'AD 2 LYTV 02.1-1 · 30 OCT 25', title: L('AIP Srbija / Crna Gora: karta parkiranja vazduhoplova – ICAO', 'AIP Serbia / Montenegro: Aircraft Parking / Docking Chart – ICAO') },
      ],
    },
    {
      title: L('Propisi', 'Regulations'),
      items: [
        { code: 'ADR.OPS', title: L('Zahtjevi za rad aerodroma: primopredaja dužnosti, FOD, kretanje vozila, vremenske prilike i gorivo', 'Aerodrome operations requirements: handover of duties, FOD, vehicle movement, weather and fuel') },
        { code: L('EASA GH.OPS · od 27. 3. 2028.', 'EASA GH.OPS · from 27 March 2028'), title: L('Buduća pravila za zemaljsko opsluživanje, u aplikaciji označena datumom primjene', 'Upcoming ground handling rules, marked in the app with their date of application') },
      ],
    },
    {
      title: L('Samo za vježbu, ne ulazi u ispit', 'For practice only, not in the exam'),
      items: [
        { code: L('Nacrti · 26. 6. 2026.', 'Drafts · 26 June 2026'), title: L('Procedure za odobrenje i za pratnju vozila', 'Procedures for vehicle approval and vehicle escort') },
        { code: L('Dobra praksa', 'Good practice'), title: L('Preporuke struke, uvijek označene kao dobra praksa', 'Industry recommendations, always marked as good practice') },
      ],
    },
  ];

  const features = [
    { icon: Compass, title: L('3D misije', '3D missions'), text: L('Voženje i navođenje aviona, izduvni mlaz, točenje goriva, stepenice, vozači i ADP, brzina i vuča, grmljavina, FOD, primopredaja smjene i jedan događaj kroz sve uloge. Opasna greška se vidi i u 3D prikazu.', 'Aircraft taxiing and marshalling, jet blast, refuelling, stairs, drivers and the ADP, speed and towing, thunderstorms, FOD, shift handover and one event through all roles. A dangerous mistake is also shown in 3D.') },
    { icon: GraduationCap, title: L('Vježba i ispit po ulozi', 'Practice and exam by role'), text: L('Pitanja se biraju prema poslu koji radiš. Uz odgovor piše objašnjenje i dokument iz kojeg je pravilo.', 'Questions are chosen for the job you do. Each answer comes with an explanation and the document the rule is from.') },
    { icon: Mic, title: L('Razgovor sa tornjem', 'Talking to the tower'), text: L('Frazeologija iz Sporazuma sa SMATSA, od riječi do riječi. Poruku izgovoriš u mikrofon i dobiješ ocjenu.', 'Phraseology taken word for word from the SMATSA Agreement. Say the call into the microphone and get it scored.') },
    { icon: Megaphone, title: L('Prijava događaja', 'Reporting events'), text: L('Šta se mora, a šta može prijaviti, kome i kada. Pozivanje šefa smjene jednim dodirom.', 'What must and what may be reported, to whom and when. One tap calls the shift supervisor.') },
    { icon: ScanSearch, title: L('Dnevni FOD obilazak', 'Daily FOD walk'), text: L('Jedan minut dnevno: nađi šta ne pripada na poziciji i odluči kome se prijavljuje.', 'One minute a day: find what does not belong on the stand and decide who to report it to.') },
    { icon: CloudLightning, title: L('Pravila za grmljavinu', 'Thunderstorm rules'), text: L('Uvijek dostupna iz crvene trake na vrhu, sa vezom ka karti munja uživo.', 'Always available from the red bar at the top, with a link to a live lightning map.') },
    { icon: BookOpen, title: L('Priručnik i brzi vodič', 'Handbook and quick guide'), text: L('Zone, brzine, tabele izduvnog mlaza, znakovi signaliste i postupak korak po korak na terenu.', 'Zones, speeds, jet blast tables, marshalling signals and step-by-step procedures for use in the field.') },
  ];

  const adapt = [
    { title: L('Platforma i oznake', 'Apron and markings'), text: L('Pozicije, linije, saobraćajnice i objekti prema karti tog aerodroma.', 'Stands, lines, roads and buildings from that airport’s chart.') },
    { title: L('Procedure i brojevi', 'Procedures and figures'), text: L('Odobrenja, ograničenja brzine, razmaci, zone izduvnog mlaza i obrasci.', 'Clearances, speed limits, separations, jet blast zones and forms.') },
    { title: L('Radio-komunikacija', 'Radio communication'), text: L('Frazeologija, kanali i sporazum sa lokalnom kontrolom letenja.', 'Phraseology, channels and the agreement with local air traffic control.') },
    { title: L('Uloge i pitanja', 'Roles and questions'), text: L('Radna mjesta, misije i ispit prema organizaciji tog aerodroma.', 'Job roles, missions and exam to match that airport’s organisation.') },
    { title: L('Jezik i izgled', 'Language and look'), text: L('Drugi jezici, naziv i boje aerodroma.', 'Other languages, and the airport’s name and colours.') },
  ];

  const highlights = [
    {
      icon: Compass,
      value: String(MISSIONS.length),
      label: isEn ? 'Missions' : 'Misija',
    },
    {
      icon: GraduationCap,
      value: String(QUESTION_BANK.length),
      label: isEn ? 'Questions with sources' : 'Pitanja sa izvorom',
    },
    {
      icon: Layers,
      value: '2',
      label: isEn ? 'Languages (CG / EN)' : 'Jezika (CG / EN)',
    },
    {
      icon: Users,
      value: String(ROLES.length),
      label: isEn ? 'Apron roles' : 'Uloga na platformi',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pt-5 pb-28 sm:px-6 sm:pt-7">
      {/* Modern Creator Spotlight Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#081C2E] via-[#0B3252] to-[#0B3B60] p-6 text-white sm:p-9">
        {/* Subtle geometric aviation grid motif */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.09]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="info-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="white"
                strokeWidth="0.8"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#info-grid)" />
          <circle cx="88%" cy="30%" r="160" fill="none" stroke="white" strokeWidth="1" />
          <circle cx="88%" cy="30%" r="105" fill="none" stroke="white" strokeWidth="0.7" strokeDasharray="6 6" />
        </svg>

        <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3.5 sm:gap-4">
            {/* Geometric Creator Monogram */}
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/10 sm:h-14 sm:w-14">
              <span className="font-display text-xl font-bold tracking-tight text-[#F5B400] sm:text-2xl">
                A
              </span>
            </div>

            <div>
              <p className="text-xs font-medium tracking-wide text-[#BAE6FD]">
                {isEn
                  ? 'Created & Developed by · Tivat Airport (LYTV)'
                  : 'Autor i razvoj aplikacije · Aerodrom Tivat (LYTV)'}
              </p>
              <h1 className="font-display mt-0.5 text-xl leading-tight font-bold tracking-tight text-white sm:text-2xl">
                Alen
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#E2E8F0]">
                {isEn
                  ? 'Designed and built by Alen to bring the rules of safe work on Tivat Airport’s apron into a modern, interactive 3D experience accessible on any phone or desktop.'
                  : 'Aplikaciju je kreirao i razvio Alen sa ciljem da pravila sigurnog rada na platformi Aerodroma Tivat učini pristupačnim kroz modernu 3D obuku na telefonu i računaru.'}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#CBD5E1]">
                <span>Tivat, {isEn ? 'Montenegro' : 'Crna Gora'}</span>
                <span aria-hidden="true">·</span>
                <span>ICAO: LYTV</span>
                <span aria-hidden="true">·</span>
                <span>Progressive Web App</span>
              </div>
            </div>
          </div>
        </div>

        {/* Crisp Quantitative Highlights Strip */}
        <div className="relative z-10 mt-7 grid grid-cols-2 gap-3 border-t border-white/15 pt-5 sm:grid-cols-4">
          {highlights.map((h) => {
            const Icon = h.icon;
            return (
              <div key={h.label} className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#F5B400]">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-mono-num text-xl font-bold text-white">
                    {h.value}
                  </div>
                  <div className="text-[11px] text-[#CBD5E1]">{h.label}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* What the app contains */}
      <section className="mt-8">
        <h2 className="font-display text-2xl font-bold text-[#0E2439] sm:text-3xl">{L('Šta aplikacija sadrži', 'What the app contains')}</h2>
        <ul className="mt-4 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-start gap-3">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#0B3B60]" />
              <div>
                <h3 className="text-sm font-bold text-[#0E2439]">{title}</h3>
                <p className="mt-0.5 text-sm leading-relaxed text-[#475569]">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Adaptable to other airports */}
      <section data-adapt className="mt-8 rounded-2xl bg-[#0B3B60] p-5 text-white sm:p-7">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">{L('Prilagodljiva svakom aerodromu', 'Adaptable to any airport')}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#E2E8F0]">
          {L(
            'Ova verzija je urađena za Aerodrom Tivat. Ista aplikacija može se prilagoditi bilo kom aerodromu i njegovim procedurama, jer su pravila, pitanja i brojevi odvojeni od same igre.',
            'This version was made for Tivat Airport. The same app can be adapted to any airport and its procedures, because the rules, questions and figures are kept separate from the game itself.',
          )}
        </p>
        <dl className="mt-5 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {adapt.map((a) => (
            <div key={a.title} className="border-t border-white/20 pt-3">
              <dt className="text-sm font-bold text-[#F5B400]">{a.title}</dt>
              <dd className="mt-0.5 text-sm leading-relaxed text-[#E2E8F0]">{a.text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-xs leading-relaxed text-[#CBD5E1]">
          {L('Za prilagođavanje su potrebni karta platforme, važeće procedure i osoba na aerodromu koja potvrđuje sadržaj.', 'Adapting it takes an apron chart, the procedures in force and someone at the airport to confirm the content.')}
        </p>
      </section>

      {/* Core Tech Stack Showcase (TypeScript, Vite, GitHub, Vercel) */}
      <section className="mt-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#475569]">
            {isEn ? 'Modern Web Stack' : 'Tehnološki stek'}
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold text-[#0E2439] sm:text-3xl">
            {isEn
              ? 'Built with TypeScript, Vite, GitHub & Vercel'
              : 'Izrađeno uz TypeScript, Vite, GitHub i Vercel'}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            {isEn
              ? 'Core engineering tools chosen for fast loading on airport mobile networks, reliable type safety, clean source management, and effortless deployment.'
              : 'Ključni alati izabrani za brzo učitavanje na mobilnim mrežama, sigurnost koda, uredno verzionisanje i pouzdanu cloud isporuku.'}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {coreTech.map((tech) => {
            const Icon = tech.icon;
            return (
              <article
                key={tech.name}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 transition hover:border-[#0B3B60]/30"
              >
                <div>
                  <div
                    className={`flex h-13 w-13 items-center justify-center rounded-2xl border ${tech.accentBg} ${tech.accentBorder} ${tech.iconColor}`}
                  >
                    <Icon className="h-7 w-7" />
                  </div>
                  <h3 className="font-display mt-4 text-xl font-bold text-[#0E2439]">
                    {tech.name}
                  </h3>
                  <p className="mt-0.5 text-xs font-semibold text-[#0B3B60]">
                    {tech.role}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#475569]">
                    {tech.detail}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Supporting Platform Technologies */}
      <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
        <h3 className="font-display text-lg font-bold text-[#0E2439]">
          {isEn ? 'Additional Libraries & Capabilities' : 'Dodatne biblioteke i mogućnosti'}
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {supportingTech.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.name}
                className="flex items-center gap-3.5 rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] p-3.5"
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.iconBg}`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#0E2439]">{item.name}</div>
                  <div className="truncate text-xs text-[#475569]">{item.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Referenced Documentation & Disclaimer */}
      <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 lg:col-span-7">
          <h3 className="font-display text-xl font-bold text-[#0E2439]">
            {isEn ? 'Referenced Source Documents' : 'Referentna dokumentacija'}
          </h3>
          {sourceGroups.map((g) => (
            <div key={g.title} className="mt-4">
              <h4 className="text-xs font-semibold text-[#475569]">{g.title}</h4>
              <ul className="mt-1 divide-y divide-[#F1F5F9]">
                {g.items.map((src) => (
                  <li key={src.title} className="py-2">
                    <p className="text-sm text-[#0E2439]">{src.title}</p>
                    <p className="mt-0.5 text-xs font-semibold text-[#0B3B60]">{src.code}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="self-start rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 lg:col-span-5">
          <div>
            <h3 className="font-display text-xl font-bold text-[#0E2439]">
              {isEn ? 'Privacy & Training Notice' : 'Privatnost i napomena'}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#334155]">
              {isEn
                ? 'Your scores, role and settings stay only in this browser and the airport does not receive them. When you practise with the microphone, the browser may send the audio to its speech recognition service (Chrome sends it to Google). The app does not store the recording.'
                : 'Rezultati, uloga i podešavanja čuvaju se samo u ovom pretraživaču i aerodrom ih ne dobija. Kada vježbaš sa mikrofonom, pretraživač može poslati zvuk svojoj službi za prepoznavanje govora (Chrome ga šalje Google-u). Aplikacija snimak ne čuva.'}
            </p>
            <p className="mt-3 text-xs leading-relaxed text-[#475569]">
              {isEn
                ? 'This interactive simulator is intended for educational training and briefing support. On the active apron, always follow current approved airport procedures, AIP publications, and live ATC / Operations Center instructions.'
                : 'Ova interaktivna simulacija služi za obuku i pripremu osoblja. Na platformi uvijek postupaj prema važećim procedurama, AIP objavama i uputstvima AKL Tivat i Operativnog centra.'}
            </p>
          </div>
          <div className="mt-5 border-t border-[#E2E8F0] pt-3 text-xs text-[#64748B]">
            {isEn
              ? 'Made by Alen · Tivat Airport Safety Simulator'
              : 'Autor: Alen · Trening simulator Aerodroma Tivat'}
          </div>
        </div>
      </section>
    </div>
  );
};
