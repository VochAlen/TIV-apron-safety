import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckSquare,
  Gamepad2,
  Globe,
  RotateCcw,
  ShieldAlert,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { apronAudio } from '../utils/audio';
import type { AppLang } from '../utils/progressStore';
import { QuickAklWizard } from './QuickAklWizard';
import { SpeakButton } from './SpeakButton';

export type NavTarget = 'home' | 'game' | 'radio' | 'guide' | 'quiz' | 'help' | 'info';

interface HelpViewProps {
  language: AppLang;
  onNavigateTab: (tab: NavTarget) => void;
  onLaunchMission: (missionId: string) => void;
}

interface FodCategory {
  id: string;
  title: string;
  examples: string;
  risk: string;
}

interface FodChecklistItem {
  id: string;
  text: string;
}

export const HelpView: React.FC<HelpViewProps> = ({
  language,
  onNavigateTab,
  onLaunchMission,
}) => {
  const isEn = language === 'en';
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [fodFilter, setFodFilter] = useState<'all' | 'rules' | 'types'>('all');

  const copy = useMemo(() => {
    if (isEn) {
      return {
        kicker: 'User Guide & Safety Briefing · Tivat Airport (LYTV)',
        title: 'How to Use the App & FOD Safety',
        subtitle:
          'Complete guide to the 3D simulation, knowledge quiz, procedures handbook, and mandatory Foreign Object Debris (FOD) rules for all apron personnel.',
        readAllLabel: 'Read FOD brief aloud',
        purposeTitle: 'Why This Application Exists',
        purposeBody1:
          'Tivat Airport’s apron layout, limited parking geometry, and nose-out / 45° angled stands create heightened operational risks related to wingtip clearance, service road crossings, Hot Spot HS1, and engine jet blast.',
        purposeBody2:
          'This interactive training tool turns official procedures PRO. (03SEP26), PRO.03.07 (28SEP26), and AD 2 LYTV 02.1-1 (30 OCT 25) into hands-on 3D practice so staff can rehearse critical decisions safely before stepping onto the active apron.',
        whoUsesLabel: 'Intended for',
        whoUses:
          'Airports of Montenegro staff (Operations Center, Ground Handling, Fire & Rescue, Security, Technical) as well as Jugopetrol, catering, Air Montenegro Technical, JAT Tehnika, cleaning teams, drivers, and international crews in coordination with Tivat ATC.',
        howTitle: 'How to Use the Application',
        steps: [
          {
            num: '01',
            title: 'How to Play the 3D Simulation',
            body: 'Open the 3D Game tab or tap any mission card on Home. Missions 01 to 13 test specific rules (authority zones, taxilane obstacles, marshalling, arrival road clearance, GA combined mode, jet blast, engine run-up on Stand 7, TO/GA blast, Hot Spot HS1, and passenger column protection). Marshaller Priorities, GA Dispatcher and a timed Shift are included. Mission 14 is Free Drive.',
            tips: [
              'Open the Display button on the right for camera, weather, parking, risk map and sound.',
              'Test adverse weather (Clear, Rain, Fog, Low Visibility) and compare 45° with nose-to-building parking.',
              'In Free Drive and driving missions, use Arrow / WASD keys or the on-screen thumb buttons to drive the FOLLOW ME vehicle.',
              'Every completed mission automatically saves your best score locally on this device.',
            ],
            cta: 'Open 3D Game',
            icon: Gamepad2,
            action: () => onLaunchMission('zones'),
          },
          {
            num: '02',
            title: 'How to Start the Quiz',
            body: 'Tap the Quiz tab in the top navigation bar or bottom mobile bar. Pick your role, then take a 12-question practice or a 20-question exam covering safe taxiing, marshalling signals, GA restrictions, jet blast zones, and engine run-up steps.',
            tips: [
              'Tap an answer to receive immediate procedural feedback and the exact rule reference.',
              'Use the Read aloud button on any question or explanation for audio briefing.',
              'Below the quiz, track your completion status across all 13 scored 3D missions and reset progress whenever needed.',
            ],
            cta: 'Open Quiz',
            icon: Award,
            action: () => onNavigateTab('quiz'),
          },
          {
            num: '03',
            title: 'Procedures Handbook & Voice Reader',
            body: 'Use the Handbook tab for instant reference to PRO., PRO.03.07, and AD 2 LYTV 02.1-1 rules, wing-walker diagrams, jet blast tables, and sample VHF radio phraseology.',
            tips: [
              'Filter by category (Zones, Departure, Arrival, GA Apron, Jet Blast, Roles) or search by keyword such as 4.5 m or Stand 7.',
              'Tap Voice (EN) to select a female English browser voice (or Serbian when switched to CG).',
            ],
            cta: 'Open Handbook',
            icon: BookOpen,
            action: () => onNavigateTab('guide'),
          },
          {
            num: '04',
            title: 'Language Switch & Offline Use (PWA)',
            body: 'Use the CG / EN toggle in the top bar at any time to switch every screen, quiz question, VHF transcript, and 3D zone label between Montenegrin and English.',
            tips: [
              'Install the app to your phone’s home screen from your browser menu for fast full-screen apron briefings.',
              'All training progress and quiz scores are stored locally on your device — no login or account required.',
            ],
            cta: 'Go to Home',
            icon: Globe,
            action: () => onNavigateTab('home'),
          },
        ],
        fodKicker: 'Mandatory Safety Briefing · All Apron Personnel',
        fodTitle: 'Foreign Object Debris (FOD) Basic Guide',
        fodLead:
          'FOD is any object, live or dead, located in an inappropriate place on the apron, taxilane, taxiway, or runway that could damage an aircraft or injure personnel. Preventing FOD is the direct responsibility of EVERY person working on the apron — regardless of department or contractor.',
        fodFilterAll: 'All FOD Rules',
        fodFilterRules: 'Action Steps',
        fodFilterTypes: 'Common FOD',
        fodActionTitle: 'The 4-Step Apron Rule: Spot, Stop, Remove, Report',
        fodActions: [
          {
            step: '01',
            title: 'Spot & Scan',
            text: 'Constantly scan your stand, service road, vehicle bed, and walking path during arrivals, servicing, and departure prep — especially under aircraft wings and behind wheels.',
          },
          {
            step: '02',
            title: 'Stop & Secure',
            text: 'Never leave loose items unattended where jet blast or wind can move them. Secure empty luggage carts, ULD containers, chocks, cones, and open doors before aircraft approach.',
          },
          {
            step: '03',
            title: 'Pick Up Immediately',
            text: 'If safe to do so (no active aircraft movement, beacon OFF, outside jet blast zones), pick up any loose debris right away and place it inside a designated covered FOD bin.',
          },
          {
            step: '04',
            title: 'Report to OC / Supervisor',
            text: 'Immediately report lost tools, aircraft hardware, large debris, spilled fluids, or suspected tire/blade damage to the Operations Center (OC) or your shift supervisor.',
          },
        ],
        fodCategoriesTitle: 'Most Common FOD Found on Airport Aprons',
        fodCategories: [
          {
            id: 'metal',
            title: 'Hardware & Metal',
            examples: 'Bolts, washers, rivets, lockwire, cotter pins, broken vehicle latches, lost keys.',
            risk: 'Severe turbine blade ingestion damage and high-speed tire punctures.',
          },
          {
            id: 'plastic',
            title: 'Plastics & Packaging',
            examples: 'Bottle caps, catering wrap, zip ties, tape scraps, baggage tags, ear plugs.',
            risk: 'Easily lifted by wind or jet blast; sucked straight into engine intakes.',
          },
          {
            id: 'tools',
            title: 'Tools & Loose Gear',
            examples: 'Wrenches, flashlights, pens, clipboards, headsets, phones, rags, safety vests.',
            risk: 'Critical hazard around engines, pitot tubes, and moving landing gear.',
          },
          {
            id: 'light_gse',
            title: 'Unsecured Equipment',
            examples: 'Empty ULDs, cardboard boxes, pallets, loose wheel chocks, unsecured cones.',
            risk: 'Becomes airborne projectiles during Code C breakaway thrust or run-ups.',
          },
          {
            id: 'nature',
            title: 'Natural & Weather Debris',
            examples: 'Loose gravel, sand, broken branches, leaves, bird feathers, ice fragments.',
            risk: 'Reduces braking friction and compromises intake and sensor clearance.',
          },
        ] as FodCategory[],
        fodGoldenTitle: 'Golden FOD Rules for Every Shift',
        fodGolden: [
          'Clean as you go — never assume someone else will pick up debris left on a stand or service road.',
          'Empty unsecured pockets and dashboard trays before working near aircraft intakes or open service hatches.',
          'Always perform a tool count before releasing an aircraft or clearing a maintenance stand.',
          'Park and brake all GSE inside marked areas; apply chocks/stabilizers so jet blast cannot move equipment.',
          'Respect Stand 7 engine run-up checks: inspect the entire blast and intake area for FOD before high-power testing.',
          'Perform a quick visual FOD walk around the stand before marshalling an arriving aircraft onto Stands 1–7 or GA stands.',
        ],
        fodConsequencesTitle: 'Why Zero-FOD Matters',
        fodConsequences: [
          { label: 'Engine Ingestion', detail: 'Even a single bolt or plastic cap can destroy turbine blades and ground an aircraft.' },
          { label: 'Tire & Hydraulic Cuts', detail: 'Sharp metal fragments cause blowouts during takeoff roll or taxi braking.' },
          { label: 'Jet Blast Projectiles', detail: 'Loose debris behind an A320/B737 becomes dangerous flying shrapnel.' },
          { label: 'Ground Delays & Injury', detail: 'Debris strikes endanger ramp staff and passengers during boarding and turnarounds.' },
        ],
        checklistTitle: 'Interactive Pre-Shift FOD Check',
        checklistDesc: 'Tap each item to complete a quick apron readiness check before starting work on your stand.',
        checklistReset: 'Reset checklist',
        checklistDone: 'Pre-shift FOD check complete — keep scanning throughout your shift.',
        checklistItems: [
          { id: 'c1', text: 'Stand surface and painted guidelines are free of gravel, plastic, metal, or paper.' },
          { id: 'c2', text: 'Service road ahead of Stands 1–3 is clear of debris and misplaced vehicles.' },
          { id: 'c3', text: 'All empty carts, containers, cones, and chocks are secured against wind and jet blast.' },
          { id: 'c4', text: 'No loose tools, rags, pens, or personal items left on vehicle beds or dashboards.' },
          { id: 'c5', text: 'Nearest covered FOD bin is accessible, closed, and not overflowing.' },
          { id: 'c6', text: 'Any missing tool, broken latch, or unusual debris has been reported to OC / Supervisor.' },
        ] as FodChecklistItem[],
        fodSpeechText:
          'Foreign Object Debris, or FOD, means any loose object on the apron, taxilane, or runway that could damage an aircraft or injure staff. Preventing FOD is the responsibility of every person working on the apron. Remember the four-step rule: Spot it, Stop and secure loose gear, Pick it up safely and place it in a covered FOD bin, and Report missing tools, hardware, or hazards to the Operations Center immediately.',
      };
    }

    return {
      kicker: 'Uputstvo za korišćenje i sigurnost · Aerodrom Tivat (LYTV)',
      title: 'Kako koristiti aplikaciju i FOD zaštita',
      subtitle:
        'Detaljno uputstvo za 3D simulaciju, kviz, priručnik procedura i obavezna pravila protiv stranih predmeta na platformi (FOD) za SVO osoblje.',
      readAllLabel: 'Pročitaj FOD uputstvo',
      purposeTitle: 'Svrha postojanja aplikacije',
      purposeBody1:
        'Platforma Aerodroma Tivat svojim dimenzijama, ograničenim prostorom za parkiranje i pozicijama „nosem ka rulnoj stazi“ ili pod uglom od 45° stvara povećane rizike u pogledu sigurnosti prolaza krila, prelaska servisne saobraćajnice, kritične tačke Hot Spot HS1 i izduvnog mlaza motora (jet blast).',
      purposeBody2:
        'Aplikacija pretvara važeće procedure PRO. (03SEP26), PRO.03.07 (28SEP26) i kartu AD 2 LYTV 02.1-1 (30 OCT 25) u interaktivnu 3D obuku kako bi osoblje moglo sigurno uvježbati ključne odluke prije izlaska na aktivnu platformu.',
      whoUsesLabel: 'Namijenjeno za',
      whoUses:
        'Osoblje Aerodroma Crne Gore (Operativni centar, Prihvat i otprema, Vatrogasno-spasilačka služba, Bezbjednost, Tehnička služba), kao i Jugopetrol, ketering, Tehničku službu Air Montenegro, JAT Tehniku, službe čišćenja, vozače i međunarodne posade u koordinaciji sa AKL Tivat.',
      howTitle: 'Kako koristiti aplikaciju',
      steps: [
        {
          num: '01',
          title: 'Kako igrati 3D simulaciju',
          body: 'Otvori karticu 3D Igra ili izaberi bilo koju misiju na Početnoj stranici. Misije 01 do 13 testiraju konkretna pravila (zone nadležnosti, prepreke na rulnoj stazi, signalizaciju parkera, slobodnu cestu u dolasku, GA kombinovani režim, jet blast, testiranje motora na poziciji 7, TO/GA snagu, Hot Spot HS1 i zaštitu kolone putnika). Tu su i Prioriteti signaliste, Dispečer GA i Smjena na vrijeme. Misija 14 je Slobodna vožnja.',
          tips: [
            'Dugme „Prikaz“ desno otvara kameru, vrijeme, parkiranje, mapu rizika i zvuk.',
            'Testiraj nepovoljne vremenske uslove (Vedro, Kiša, Magla, Slaba vidljivost) i uporedi parkiranje pod 45° i nosem prema zgradi.',
            'U misiji Slobodna vožnja koristi strelice / WASD na računaru ili dodirna dugmad na ekranu telefona za vožnju FOLLOW ME vozila.',
            'Svaka završena misija automatski čuva tvoj najbolji rezultat lokalno na ovom uređaju.',
          ],
          cta: 'Otvori 3D igru',
          icon: Gamepad2,
          action: () => onLaunchMission('zones'),
        },
        {
          num: '02',
          title: 'Kako pokrenuti kviz',
          body: 'Dodirni karticu Kviz u gornjem meniju ili u donjoj traci na telefonu. Izaberi ulogu, pa vježbu od 12 ili ispit od 20 pitanja o sigurnom voženju, signalizaciji, GA ograničenjima, zonama izduvnog mlaza i testiranju motora.',
          tips: [
            'Poslije svakog izbora odmah dobijaš povratnu informaciju i tačno objašnjenje prema proceduri.',
            'Dugme za čitanje naglas omogućava audio preslušavanje pitanja i objašnjenja.',
            'Ispod kviza prati status svih 13 bodovanih 3D misija i po potrebi resetuj lokalni napredak.',
          ],
          cta: 'Otvori kviz',
          icon: Award,
          action: () => onNavigateTab('quiz'),
        },
        {
          num: '03',
          title: 'Priručnik procedura i glasovni čitač',
          body: 'Kartica Priručnik pruža brzu pretragu pravila iz procedura PRO., PRO.03.07 i AD 2 LYTV 02.1-1, ilustracija znakova parkera-signaliste, tabela jet blast zona i primjera VHF korespondencije.',
          tips: [
            'Filtriraj poglavlja (Zone, Odlazak, Dolazak, GA platforma, Jet blast, Uloge) ili pretraži pojmove kao što su 4,5 m ili Pozicija 7.',
            'Dodirni Glas (SR) da izabereš srpski ženski glas u pretraživaču (ili engleski kada je uključen EN mod).',
          ],
          cta: 'Otvori priručnik',
          icon: BookOpen,
          action: () => onNavigateTab('guide'),
        },
        {
          num: '04',
          title: 'Prebacivanje jezika i offline rad (PWA)',
          body: 'Prekidač CG / EN u gornjem zaglavlju trenutno prevodi čitav interfejs, pitanja u kvizu, VHF transkripte i 3D oznake zona između crnogorskog i engleskog jezika.',
          tips: [
            'Aplikaciju možeš instalirati na početni ekran telefona preko menija pretraživača za brz pristup i rad bez interneta.',
            'Svi rezultati čuvaju se isključivo lokalno na tvom uređaju — bez prijave ili korisničkog naloga.',
          ],
          cta: 'Idi na Početnu',
          icon: Globe,
          action: () => onNavigateTab('home'),
        },
      ],
      fodKicker: 'Obavezno uputstvo · Za SVO osoblje na platformi',
      fodTitle: 'Foreign Object Debris (FOD) — Osnovna pravila',
      fodLead:
        'FOD predstavlja svaki strani predmet na platformi, rulnoj stazi ili poletno-sletnoj stazi koji može oštetiti vazduhoplov ili povrijediti osoblje. Sprječavanje FOD-a je lična odgovornost SVAKE osobe koja boravi ili radi na platformi — bez obzira na službu ili firmu.',
      fodFilterAll: 'Sve o FOD-u',
      fodFilterRules: 'Koraci i pravila',
      fodFilterTypes: 'Vrste FOD-a',
      fodActionTitle: 'Pravilo 4 koraka: Uoči — Osiguraj — Ukloni — Prijavi',
      fodActions: [
        {
          step: '01',
          title: 'Uoči i provjeravaj',
          text: 'Neprestano pregledaj parking poziciju, servisnu saobraćajnicu, vozilo i putanju kretanja — naročito oko usisnika motora, ispod krila i iza točkova.',
        },
        {
          step: '02',
          title: 'Osiguraj labave predmete',
          text: 'Ne ostavljaj neosigurane predmete koje vjetar ili izduvni mlaz mogu pokrenuti. Učvrsti prazne kontejnere, kolica, podmetače, čunjeve i otvorena vrata vozila prije prilaza vazduhoplova.',
        },
        {
          step: '03',
          title: 'Odmah ukloni',
          text: 'Ako je sigurno (nema aktivnog kretanja vazduhoplova, anti-collision svjetlo je ugašeno, van zone jet blast-a), odmah podigni predmet i odloži ga u zatvorenu FOD kantu.',
        },
        {
          step: '04',
          title: 'Prijavi OC / Šefu smjene',
          text: 'Odmah prijavi izgubljen alat, dijelove sa vazduhoplova, krupni otpad, prosute tečnosti ili sumnju na oštećenje guma i lopatica motora Operativnom centru (OC) ili šefu smjene.',
        },
      ],
      fodCategoriesTitle: 'Najčešći oblici FOD-a na platformi',
      fodCategories: [
        {
          id: 'metal',
          title: 'Metal i sitni djelovi',
          examples: 'Vijci, podloške, zakovice, žice za osiguranje, slomljene bravice, izgubljeni ključevi.',
          risk: 'Teško oštećenje lopatica motora pri usisavanju i probijanje guma vazduhoplova.',
        },
        {
          id: 'plastic',
          title: 'Plastika i ambalaža',
          examples: 'Čepovi, folija od keteringa, vezice, komadi trake, etikete prtljaga, čepovi za uši.',
          risk: 'Vjetar i jet blast ih lako podižu pravo u usisnike motora.',
        },
        {
          id: 'tools',
          title: 'Alat i lična oprema',
          examples: 'Ključevi, lampe, olovke, blokovi, slušalice, telefoni, krpe, dijelovi garderobe.',
          risk: 'Velika opasnost oko motora, senzora i pokretnih djelova stajnog trapa.',
        },
        {
          id: 'light_gse',
          title: 'Neosigurana oprema',
          examples: 'Prazni kontejneri za prtljag (ULD), kartoni, palete, labavi podmetači i čunjevi.',
          risk: 'Pretvaraju se u opasne projektile pri pokretanju motora ili testiranju na snazi.',
        },
        {
          id: 'nature',
          title: 'Prirodni i vremenski ostaci',
          examples: 'Šljunak, pijesak, granje, lišće, perje ptica, komadići leda.',
          risk: 'Smanjuju trenje kočenja i ugrožavaju čistoću usisnika i senzora.',
        },
      ] as FodCategory[],
      fodGoldenTitle: 'Zlatna FOD pravila za svaku smjenu',
      fodGolden: [
        'Čisti odmah za sobom — nikada ne očekuj da će neko drugi podići otpad sa pozicije ili servisne ceste.',
        'Isprazni otvorene džepove i instrument-table vozila prije rada u blizini usisnika motora i servisnih otvora.',
        'Uvijek izvrši provjeru broja alata nakon održavanja ili tehničke intervencije na vazduhoplovu.',
        'Parkiraj i zakoči vozila i opremu samo na propisanim mjestima; koristi podmetače i stabilizatore protiv jet blast-a.',
        'Prije testiranja motora na poziciji 7 obavezno provjeri čitavu zonu usisavanja i izduva na prisustvo FOD-a.',
        'Obavi brzi vizuelni FOD pregled pozicije prije navođenja vazduhoplova u dolasku na pozicije 1–7 i GA platformu.',
      ],
      fodConsequencesTitle: 'Zašto je nulta tolerancija na FOD presudna',
      fodConsequences: [
        { label: 'Usisavanje u motor', detail: 'Jedan jedini vijak ili plastični čep može oštetiti lopatice turbine i prizemljiti avion.' },
        { label: 'Oštećenje guma', detail: 'Oštri metalni predmeti mogu izazvati pucanje guma pri rulanju ili polijetanju.' },
        { label: 'Projektili u jet blast-u', detail: 'Otpad iza A320/B737 pod snagom motora postaje opasan leteći projektil.' },
        { label: 'Povrede i kašnjenja', detail: 'Strani predmeti ugrožavaju osoblje i putnike i uzrokuju vanredne zastoje saobraćaja.' },
      ],
      checklistTitle: 'Interaktivna FOD provjera prije smjene',
      checklistDesc: 'Dodirni svaku stavku da prođeš kratku provjeru spremnosti pozicije prije početka rada.',
      checklistReset: 'Resetuj listu',
      checklistDone: 'Osnovna FOD provjera je završena — nastavi da pratiš površinu tokom čitave smjene.',
      checklistItems: [
        { id: 'c1', text: 'Površina pozicije i oznake su čiste od šljunka, plastike, metala i papira.' },
        { id: 'c2', text: 'Servisna saobraćajnica ispred pozicija 1–3 je bez otpada i pogrešno parkiranih vozila.' },
        { id: 'c3', text: 'Prazna kolica, kontejneri, čunjevi i podmetači su osigurani od vjetra i jet blast-a.' },
        { id: 'c4', text: 'Nema labavog alata, krpa, olovaka ni ličnih stvari na vozilu ili prikolici.' },
        { id: 'c5', text: 'Najbliža zatvorena FOD kanta je dostupna, zatvorena i nije prepuna.' },
        { id: 'c6', text: 'Svaki nestali alat, oštećenje ili neuobičajeni predmet prijavljen je OC / šefu smjene.' },
      ] as FodChecklistItem[],
      fodSpeechText:
        'Foreign Object Debris, ili skraćeno FOD, označava svaki strani predmet na platformi, rulnoj ili poletno-sletnoj stazi koji može oštetiti vazduhoplov ili povrijediti osoblje. Sprječavanje FOD-a obaveza je svakog zaposlenog na platformi. Zapamti pravilo četiri koraka: uoči predmet, osiguraj labavu opremu, bezbjedno ga podigni i baci u zatvorenu FOD kantu, i odmah prijavi nestali alat ili opasnost Operativnom centru.',
    };
  }, [isEn]);

  const completedChecklist = copy.checklistItems.filter((item) => checkedIds[item.id]).length;
  const allChecked = completedChecklist === copy.checklistItems.length;

  const toggleItem = (id: string) => {
    apronAudio.playClick();
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resetChecklist = () => {
    apronAudio.playClick();
    setCheckedIds({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pt-5 pb-28 sm:px-6 sm:pt-7">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#475569]">{copy.kicker}</p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-[#0E2439] [text-wrap:balance] sm:text-4xl">
            {copy.title}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#334155]">
            {copy.subtitle}
          </p>
        </div>
        <div className="shrink-0">
          <SpeakButton
            id="help_fod_brief"
            text={copy.fodSpeechText}
            label={copy.readAllLabel}
            lang={language}
          />
        </div>
      </div>

      {/* Section 1: Purpose */}
      <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
        <h2 className="font-display text-2xl font-bold text-[#0E2439]">
          {copy.purposeTitle}
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-3 text-sm leading-relaxed text-[#334155] lg:col-span-8">
            <p>{copy.purposeBody1}</p>
            <p>{copy.purposeBody2}</p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 lg:col-span-4">
            <div className="text-xs font-semibold text-[#0B3B60]">
              {copy.whoUsesLabel}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
              {copy.whoUses}
            </p>
          </div>
        </div>
      </section>

      {/* One-Tap Quick Field Guide (SMATSA v4.0) */}
      <section className="mt-6">
        <QuickAklWizard language={language} />
      </section>

      {/* Section 2: How to Use Steps */}
      <section className="mt-8">
        <h2 className="font-display text-2xl font-bold text-[#0E2439] sm:text-3xl">
          {copy.howTitle}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {copy.steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono-num text-xs font-semibold text-[#0B3B60]">
                        {step.num}.
                      </span>
                      <h3 className="font-display mt-0.5 text-xl font-bold text-[#0E2439]">
                        {step.title}
                      </h3>
                    </div>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FA] text-[#0B3B60]">
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#334155]">
                    {step.body}
                  </p>
                  <ul className="mt-3 space-y-2 border-t border-[#F1F5F9] pt-3">
                    {step.tips.map((tip, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs leading-relaxed text-[#475569]"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B3B60]" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      apronAudio.playClick();
                      step.action();
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 text-xs font-semibold text-[#0B3B60] whitespace-nowrap transition hover:bg-[#EEF4FA] active:scale-[0.98]"
                  >
                    <span>{step.cta}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 3: Mandatory FOD Safety Guide */}
      <section className="mt-10 rounded-3xl border border-[#F5B400]/50 bg-white p-5 sm:p-7">
        <div className="flex flex-col gap-4 border-b border-[#E2E8F0] pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#B45309]">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{copy.fodKicker}</span>
            </div>
            <h2 className="font-display mt-1.5 text-2xl font-bold text-[#0E2439] sm:text-3xl">
              {copy.fodTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#334155]">
              {copy.fodLead}
            </p>
          </div>

          <div
            role="group"
            aria-label={isEn ? 'FOD section filter' : 'Filter FOD sekcije'}
            className="flex shrink-0 items-center gap-1 rounded-xl border border-[#CBD5E1] bg-[#F1F5F9] p-1"
          >
            {(
              [
                { id: 'all', label: copy.fodFilterAll },
                { id: 'rules', label: copy.fodFilterRules },
                { id: 'types', label: copy.fodFilterTypes },
              ] as const
            ).map((opt) => {
              const active = fodFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    apronAudio.playClick();
                    setFodFilter(opt.id);
                  }}
                  aria-pressed={active}
                  className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition active:scale-[0.97] ${
                    active
                      ? 'bg-[#0B3B60] text-white'
                      : 'text-[#475569] hover:text-[#0E2439]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4-Step Action Rule */}
        {(fodFilter === 'all' || fodFilter === 'rules') && (
          <div className="mt-6">
            <h3 className="font-display text-xl font-bold text-[#0E2439]">
              {copy.fodActionTitle}
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {copy.fodActions.map((act) => (
                <div
                  key={act.step}
                  className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                >
                  <div className="font-mono-num text-lg font-bold text-[#B45309]">
                    {act.step}
                  </div>
                  <h4 className="mt-1 text-base font-bold text-[#0E2439]">
                    {act.title}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                    {act.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Why Zero-FOD Matters Strip */}
        {(fodFilter === 'all' || fodFilter === 'rules') && (
          <div className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2 lg:col-span-4 flex items-center gap-2 text-sm font-bold text-[#991B1B]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{copy.fodConsequencesTitle}</span>
            </div>
            {copy.fodConsequences.map((c, idx) => (
              <div key={idx} className="rounded-xl bg-white/90 p-3">
                <div className="text-xs font-bold text-[#991B1B]">{c.label}</div>
                <p className="mt-1 text-xs leading-relaxed text-[#475569]">{c.detail}</p>
              </div>
            ))}
          </div>
        )}

        {/* Common FOD Categories */}
        {(fodFilter === 'all' || fodFilter === 'types') && (
          <div className="mt-6">
            <h3 className="font-display text-xl font-bold text-[#0E2439]">
              {copy.fodCategoriesTitle}
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {copy.fodCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-[#0E2439]">{cat.title}</h4>
                    <Trash2 className="h-4 w-4 shrink-0 text-[#64748B]" />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#334155]">
                    {cat.examples}
                  </p>
                  <p className="mt-2 border-t border-[#E2E8F0] pt-2 text-xs leading-relaxed text-[#B45309]">
                    {cat.risk}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Golden Rules + Interactive Checklist */}
        {(fodFilter === 'all' || fodFilter === 'rules') && (
          <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 lg:col-span-6">
              <h3 className="font-display text-xl font-bold text-[#0E2439]">
                {copy.fodGoldenTitle}
              </h3>
              <ul className="mt-3 space-y-2.5">
                {copy.fodGolden.map((rule, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-[#334155]"
                  >
                    <span className="font-mono-num mt-0.5 shrink-0 text-xs font-bold text-[#0B3B60]">
                      0{idx + 1}
                    </span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#CBD5E1] bg-white p-5 lg:col-span-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl font-bold text-[#0E2439]">
                    {copy.checklistTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                    {copy.checklistDesc}
                  </p>
                </div>
                <span className="font-mono-num shrink-0 text-sm font-bold text-[#0B3B60]">
                  {completedChecklist}/{copy.checklistItems.length}
                </span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                <div
                  className="h-full rounded-full bg-[#15803D] transition-all duration-200"
                  style={{
                    width: `${(completedChecklist / copy.checklistItems.length) * 100}%`,
                  }}
                />
              </div>

              <div className="mt-3 divide-y divide-[#F1F5F9]">
                {copy.checklistItems.map((item) => {
                  const done = !!checkedIds[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      aria-pressed={done}
                      className="flex min-h-[48px] w-full items-start gap-3 py-2.5 text-left transition active:scale-[0.99]"
                    >
                      {done ? (
                        <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />
                      ) : (
                        <Square className="mt-0.5 h-5 w-5 shrink-0 text-[#64748B]" />
                      )}
                      <span
                        className={`text-xs leading-relaxed sm:text-sm ${
                          done ? 'text-[#15803D] line-through' : 'text-[#0E2439]'
                        }`}
                      >
                        {item.text}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569]">
                  {allChecked ? (
                    <span className="font-semibold text-[#15803D]">{copy.checklistDone}</span>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#0B3B60]" />
                      <span>{isEn ? 'All personnel · LYTV Apron' : 'Svo osoblje · Platforma LYTV'}</span>
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={resetChecklist}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#334155] whitespace-nowrap transition hover:bg-[#E2E8F0] active:scale-[0.97]"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                  <span>{copy.checklistReset}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
