import type { AppLang, ParkingMode, WeatherMode } from './progressStore';

export interface UiDictionary {
  nav: {
    home: string;
    game: string;
    radio: string;
    guide: string;
    quiz: string;
    help: string;
    info: string;
    ariaLabel: string;
  };
  startBtn: string;
  hero: {
    title: string;
    subtitle: string;
    ctaGame: string;
    ctaGuide: string;
  };
  kpi: {
    sepLabel: string;
    marshalLabel: string;
    arrivalLabel: string;
    gaLabel: string;
    blastLabel: string;
    engineTestLabel: string;
  };
  home: {
    chooseMission: string;
    completedOf: (done: number, total: number) => string;
    pointsSuffix: string;
    launchMission: string;
    purposeTitle: string;
    purposeBody: string;
  };
  weather: {
    label: string;
    options: Record<WeatherMode, string>;
    badge: Record<WeatherMode, string>;
  };
  parking: {
    label: string;
    options: Record<ParkingMode, string>;
    shortHint: Record<ParkingMode, string>;
  };
  game: {
    camera: string;
    camDefault: string;
    camTower: string;
    camTop: string;
    camChase: string;
    hidePanel: string;
    showTask: string;
    lightAria: string;
    soundAria: string;
    resetAria: string;
    freeDriveHint: string;
    showBlast: string;
    hideBlast: string;
    readMsg: string;
    close: string;
    radioTitle: string;
    readVhf: string;
    authFree: string;
    authOc: string;
    authKl: string;
    loading3d: string;
    webglUnavailable: string;
    steerLeft: string;
    driveFwd: string;
    driveBack: string;
    steerRight: string;
  };
  guide: {
    title: string;
    searchPlaceholder: string;
    voiceBtn: string;
    readChapter: string;
    close: string;
    voiceSheetTitle: string;
    voiceSheetDesc: string;
    activeVoice: string;
    testVoice: string;
    testPhrase: string;
    autoVoice: string;
    pickedPhrase: string;
    filters: {
      sve: string;
      zone: string;
      odlazak: string;
      dolazak: string;
      ga: string;
      jet_blast: string;
      akl: string;
      odgovornosti: string;
    };
  };
  quiz: {
    title: string;
    subtitle: string;
    doneMissions: string;
    bestScore: string;
    attempts: string;
    questionOf: (curr: number, total: number) => string;
    correctCount: (count: number) => string;
    readQuestion: string;
    readExplanation: string;
    nextQuestion: string;
    showResults: string;
    resultTitle: (score: number, total: number) => string;
    resultGood: string;
    resultReview: string;
    retryQuiz: string;
    missionStatus: string;
    reset: string;
    playArrow: string;
    resetTitle: string;
    resetBody: string;
    cancel: string;
    confirmDelete: string;
  };
  speak: {
    read: string;
    stop: string;
  };
}

export const UI_TEXT: Record<AppLang, UiDictionary> = {
  cg: {
    nav: {
      home: 'Početna',
      game: '3D Igra',
      radio: 'Radio',
      guide: 'Priručnik',
      quiz: 'Kviz',
      help: 'Uputstvo',
      info: 'Info',
      ariaLabel: 'Glavna navigacija',
    },
    startBtn: 'Start',
    hero: {
      title: 'Sigurnost na platformi',
      subtitle:
        '3D obuka za sve koji rade oko aviona: kretanje aviona i vozila, izduvni mlaz, točenje goriva, stepenice, FOD, grmljavina, radio-komunikacija i primopredaja smjene.',
      ctaGame: 'Započni 3D igru',
      ctaGuide: 'Priručnik',
    },
    kpi: {
      sepLabel: 'Sigurnosno razdvajanje (Cat C)',
      marshalLabel: 'Obavezan parker-signalista',
      arrivalLabel: 'Slobodna cesta u dolasku',
      gaLabel: 'GA sopstveni pogon (G1–G6)',
      blastLabel: 'Jet Blast High Risk (Cat C)',
      engineTestLabel: 'Jedino mjesto za test motora',
    },
    home: {
      chooseMission: 'Izaberi misiju',
      completedOf: (done, total) => `Završeno ${done}/${total}`,
      pointsSuffix: 'bod.',
      launchMission: 'Pokreni →',
      purposeTitle: 'Kome je namijenjeno',
      purposeBody:
        'Platforma Aerodroma Tivat je mala, a ljeti veoma prometna. Avioni, vozila, putnici i osoblje rade blizu jedni drugih, pa svako mora da zna svoja pravila i pravila drugih. Aplikacija ih objedinjuje iz procedura aerodroma, propisa ADR.OPS, karte platforme i dobre prakse. Uz svako pitanje piše odakle je pravilo. Namijenjena je osoblju Aerodroma Crne Gore (Operativni centar, Prihvat i otprema, Vatrogasno-spasilačka služba, Bezbjednost, Tehnička služba), kao i Jugopetrolu, keteringu, Tehničkoj službi Air Montenegro, JAT Tehnici i ostalim firmama koje rade na platformi.',
    },
    weather: {
      label: 'Vrijeme',
      options: {
        clear: 'Vedro',
        rain: 'Kiša',
        fog: 'Magla',
        low_vis: 'Slaba vidl.',
        storm: 'Grmljavina',
      },
      badge: {
        clear: 'CAVOK',
        rain: 'RA · Mokra staza',
        fog: 'FG · Gusta magla',
        low_vis: 'LVP · Slaba vidljivost',
        storm: 'TS · Grmljavina',
      },
    },
    parking: {
      label: 'Parkiranje',
      options: {
        angled_45: '45° (PSS/TWY)',
        standard: 'Nos prema zgradi',
        north: 'Nos u buru – sjever',
      },
      shortHint: {
        angled_45: 'Nos pod 45° ka PSS i TWY B',
        standard: 'Nos aviona prema zgradi terminala',
        north: 'Nos prema sjeveru, kod jake bure. Odlučuje šef smjene u OC. Izduvni mlaz ide ka jugu.',
      },
    },
    game: {
      camera: 'Kamera',
      camDefault: 'Fokus',
      camTower: 'TWR',
      camTop: 'Mapa',
      camChase: 'Auto',
      hidePanel: 'Sakrij panel',
      showTask: 'Prikaži zadatak',
      lightAria: 'Promijeni osvjetljenje',
      soundAria: 'Zvuk',
      resetAria: 'Resetuj misiju',
      freeDriveHint: 'Vozi FOLLOW ME po platformi Tivat (strelice / WASD ili dugmad).',
      showBlast: 'Prikaži Jet Blast',
      hideBlast: 'Sakrij Jet Blast',
      readMsg: 'Pročitaj poruku',
      close: 'Zatvori',
      radioTitle: 'Primjer VHF korespondencije',
      readVhf: 'Pročitaj VHF (SR)',
      authFree: 'AD Tivat — bez odobrenja',
      authOc: 'AD Tivat — potrebno OC',
      authKl: 'AKL Tivat — potrebno KL',
      loading3d: 'Učitavanje 3D platforme Tivat...',
      webglUnavailable: '3D scena nije dostupna',
      steerLeft: 'Skreni lijevo',
      driveFwd: 'Naprijed',
      driveBack: 'Nazad',
      steerRight: 'Skreni desno',
    },
    guide: {
      title: 'Priručnik procedura',
      searchPlaceholder: 'Pretraži pravila, pozicije, 4,5 m, GA1...',
      voiceBtn: 'Glas (SR)',
      readChapter: 'Čitaj poglavlje (SR)',
      close: 'Zatvori',
      voiceSheetTitle: 'Glas za čitanje (Web Speech API)',
      voiceSheetDesc:
        'Automatski se bira srpski ženski glas (sr-RS) ili najbliži regionalni glas dostupan u pretraživaču.',
      activeVoice: 'Trenutno aktivan glas:',
      testVoice: 'Testiraj glas',
      testPhrase:
        'Dobro došli na Aerodrom Tivat. Poštujte sigurnosno razdvajanje od četiri zarez pet metara i pratite znakove parkera signaliste.',
      autoVoice: 'Automatski (preporučen ženski SR glas)',
      pickedPhrase: 'Izabrani glas je aktivan za čitanje procedure.',
      filters: {
        sve: 'Sve',
        zone: 'Zone',
        odlazak: 'Odlazak',
        dolazak: 'Dolazak',
        ga: 'GA platforma',
        jet_blast: 'Jet blast',
        akl: 'AKL / SMATSA',
        odgovornosti: 'Uloge',
      },
    },
    quiz: {
      title: 'Kviz i napredak',
      subtitle:
        'Provjeri znanje ključnih pravila procedure Aerodroma Tivat. Rezultati se čuvaju na ovom uređaju.',
      doneMissions: 'Završene 3D misije',
      bestScore: 'Najbolji rezultat kviza',
      attempts: 'Pokušaji kviza',
      questionOf: (c, t) => `Pitanje ${c} od ${t}`,
      correctCount: (c) => `${c} tačnih`,
      readQuestion: 'Pročitaj pitanje',
      readExplanation: 'Pročitaj objašnjenje',
      nextQuestion: 'Sljedeće pitanje',
      showResults: 'Prikaži rezultat',
      resultTitle: (s, t) => `Rezultat: ${s}/${t}`,
      resultGood: 'Odlično poznavanje procedure sigurnog voženja na platformi Aerodroma Tivat.',
      resultReview: 'Preporučujemo kratko ponavljanje 3D misija i priručnika za potpunu sigurnost.',
      retryQuiz: 'Ponovi kviz',
      missionStatus: 'Status 3D trening misija',
      reset: 'Resetuj',
      playArrow: 'Igraj →',
      resetTitle: 'Obrisati sav napredak?',
      resetBody: 'Svi lokalno sačuvani rezultati 3D misija i kviza biće resetovani.',
      cancel: 'Otkaži',
      confirmDelete: 'Obriši',
    },
    speak: {
      read: 'Čitaj naglas',
      stop: 'Zaustavi',
    },
  },
  en: {
    nav: {
      home: 'Home',
      game: '3D Game',
      radio: 'Radio',
      guide: 'Handbook',
      quiz: 'Quiz',
      help: 'Guide',
      info: 'Info',
      ariaLabel: 'Main navigation',
    },
    startBtn: 'Start',
    hero: {
      title: 'Apron Safety',
      subtitle:
        '3D training for everyone who works around aircraft: aircraft and vehicle movement, jet blast, refuelling, stairs, FOD, thunderstorms, radio communication and shift handover.',
      ctaGame: 'Start 3D Game',
      ctaGuide: 'Handbook',
    },
    kpi: {
      sepLabel: 'Safety clearance (Cat C)',
      marshalLabel: 'Mandatory wing-walker',
      arrivalLabel: 'Clear service road on arrival',
      gaLabel: 'GA self-power (G1–G6)',
      blastLabel: 'Jet Blast High Risk (Cat C)',
      engineTestLabel: 'Only stand for engine run-up',
    },
    home: {
      chooseMission: 'Select a mission',
      completedOf: (done, total) => `Completed ${done}/${total}`,
      pointsSuffix: 'pts',
      launchMission: 'Launch →',
      purposeTitle: 'Who it is for',
      purposeBody:
        'Tivat Airport’s apron is small and very busy in summer. Aircraft, vehicles, passengers and staff work close together, so everyone must know their own rules and those of others. This app brings them together from airport procedures, ADR.OPS regulations, the apron chart and good practice. Every question shows where its rule comes from. It is intended for Airports of Montenegro staff (Operations Center, Ground Handling, Fire & Rescue, Security, Technical) as well as Jugopetrol, catering, Air Montenegro Technical, JAT Tehnika and other companies working on the apron.',
    },
    weather: {
      label: 'Weather',
      options: {
        clear: 'Clear',
        rain: 'Rain',
        fog: 'Fog',
        low_vis: 'Low vis.',
        storm: 'Thunder',
      },
      badge: {
        clear: 'CAVOK',
        rain: 'RA · Wet apron',
        fog: 'FG · Dense fog',
        low_vis: 'LVP · Low visibility',
        storm: 'TS · Thunderstorm',
      },
    },
    parking: {
      label: 'Parking',
      options: {
        angled_45: '45° (RWY/TWY)',
        standard: 'Nose to building',
        north: 'Nose into bura – north',
      },
      shortHint: {
        angled_45: 'Nose angled 45° toward RWY & TWY B',
        standard: 'Aircraft nose toward the terminal building',
        north: 'Nose to the north in strong bura wind. The OC shift supervisor decides. Jet blast goes south.',
      },
    },
    game: {
      camera: 'Camera',
      camDefault: 'Focus',
      camTower: 'TWR',
      camTop: 'Map',
      camChase: 'Chase',
      hidePanel: 'Hide panel',
      showTask: 'Show task',
      lightAria: 'Toggle lighting',
      soundAria: 'Audio',
      resetAria: 'Reset mission',
      freeDriveHint: 'Drive FOLLOW ME across Tivat apron (Arrow / WASD keys or touch buttons).',
      showBlast: 'Show Jet Blast',
      hideBlast: 'Hide Jet Blast',
      readMsg: 'Read message',
      close: 'Close',
      radioTitle: 'Sample VHF Phraseology',
      readVhf: 'Read VHF (EN)',
      authFree: 'AD Tivat — no clearance required',
      authOc: 'AD Tivat — OC clearance required',
      authKl: 'Tivat ATC — Tower clearance required',
      loading3d: 'Loading Tivat 3D apron...',
      webglUnavailable: '3D view unavailable',
      steerLeft: 'Steer left',
      driveFwd: 'Forward',
      driveBack: 'Reverse',
      steerRight: 'Steer right',
    },
    guide: {
      title: 'Procedures Handbook',
      searchPlaceholder: 'Search rules, stands, 4.5 m, GA1...',
      voiceBtn: 'Voice (EN)',
      readChapter: 'Read chapter (EN)',
      close: 'Close',
      voiceSheetTitle: 'Voice Reader (Web Speech API)',
      voiceSheetDesc:
        'Automatically picks a female English voice (en-GB / en-US) when English is active, or Serbian (sr-RS) in Montenegrin mode.',
      activeVoice: 'Active voice:',
      testVoice: 'Test voice',
      testPhrase:
        'Welcome to Tivat Airport. Maintain four point five meters clearance around Code C aircraft and follow the marshaller signals.',
      autoVoice: 'Automatic (recommended female voice)',
      pickedPhrase: 'Selected voice is now active for reading procedures.',
      filters: {
        sve: 'All',
        zone: 'Zones',
        odlazak: 'Departure',
        dolazak: 'Arrival',
        ga: 'GA Apron',
        jet_blast: 'Jet Blast',
        akl: 'AKL / SMATSA',
        odgovornosti: 'Roles',
      },
    },
    quiz: {
      title: 'Quiz & Progress',
      subtitle:
        'Test your knowledge of Tivat Airport apron procedures. Scores are saved locally on this device.',
      doneMissions: '3D Missions Completed',
      bestScore: 'Best Quiz Score',
      attempts: 'Quiz Attempts',
      questionOf: (c, t) => `Question ${c} of ${t}`,
      correctCount: (c) => `${c} correct`,
      readQuestion: 'Read question',
      readExplanation: 'Read explanation',
      nextQuestion: 'Next question',
      showResults: 'Show results',
      resultTitle: (s, t) => `Score: ${s}/${t}`,
      resultGood: 'Strong command of safe apron operations at Tivat Airport.',
      resultReview: 'Review the 3D missions and handbook to strengthen key safety rules.',
      retryQuiz: 'Retake quiz',
      missionStatus: '3D Training Mission Status',
      reset: 'Reset',
      playArrow: 'Play →',
      resetTitle: 'Reset all progress?',
      resetBody: 'All locally saved 3D mission scores and quiz results will be cleared.',
      cancel: 'Cancel',
      confirmDelete: 'Delete',
    },
    speak: {
      read: 'Read aloud',
      stop: 'Stop',
    },
  },
};

const MISSION_EN: Record<string, { title: string; subtitle: string; badgeText: string }> = {
  zones: {
    title: 'Authority Zones',
    subtitle: 'AD Tivat, OC, and ATC (Tower) clearances',
    badgeText: '5 zones',
  },
  departure_obstacle: {
    title: 'Departure: Taxilane Obstacle',
    subtitle: 'Fuel tanker (4.5 m) & catering blockage',
    badgeText: 'FOLLOW ME',
  },
  marshalling: {
    title: 'Marshalling (33–36 m)',
    subtitle: 'Adjacent stand & wing-walker signals',
    badgeText: '6 departures',
  },
  priorities: {
    title: 'Marshaller Priorities',
    subtitle: 'Adjacent aircraft and three vehicles: whom do you guard?',
    badgeText: 'PRO. 5.2.1',
  },
  ga_dispatch: {
    title: 'GA Dispatcher',
    subtitle: 'Wingspan, MTOW, occupied bays and approved departures',
    badgeText: 'PRO. 5.3',
  },
  shift: {
    title: 'The Shift',
    subtitle: '12 events from both procedures in 5 minutes',
    badgeText: '5 min',
  },
  arrival_road: {
    title: 'Arrival: Stands 1, 2 & 3',
    subtitle: 'Keep the service road clear',
    badgeText: 'B738 / A320',
  },
  ga_combined: {
    title: 'General Aviation Apron',
    subtitle: 'Combined mode G1–G6 & GA1–GA12',
    badgeText: 'GA APN',
  },
  jet_blast: {
    title: 'Jet Blast Protection',
    subtitle: 'Deflectors 4–6, High Risk 0–60 m, MTOW < 2t',
    badgeText: 'PRO.03.07',
  },
  engine_test: {
    title: 'Engine Run-Up (Stand 7)',
    subtitle: 'STOP barrier, CH 2, fuel depot, Gate E',
    badgeText: 'PRO.03.07',
  },
  toga_blast: {
    title: 'Jet Blast: TO/GA (Code C)',
    subtitle: 'A320 / B737 at takeoff power (150–180 m)',
    badgeText: 'TO/GA 180 m',
  },
  hs1_hotspot: {
    title: 'Hot Spot HS1 (TWY B / GA)',
    subtitle: 'RWY 14/32 junction, 36 m limit, ATC 118.000',
    badgeText: 'LYTV HS1',
  },
  passenger_blast: {
    title: 'Passenger Column Protection',
    subtitle: 'Passenger safety priority vs. jet blast',
    badgeText: 'PRO.03.07 §5.3',
  },
  storm: {
    title: 'Thunderstorm',
    subtitle: 'When to stop refuelling and leave the apron',
    badgeText: 'ADR.OPS.D.060',
  },
  fod: {
    title: 'FOD Walk',
    subtitle: 'Find objects on the stand before the aircraft arrives',
    badgeText: 'ADR.OPS.B.016',
  },
  refuel: {
    title: 'Refuelling',
    subtitle: 'Find what is wrong around the tanker',
    badgeText: 'ADR.OPS.D.060',
  },
  stairs: {
    title: 'Stairs and Wingman',
    subtitle: 'Equipment check, approach without contact, reverse with a wingman',
    badgeText: 'Good practice',
  },
  driver: {
    title: 'Airside Driver',
    subtitle: 'The ADP, its categories and driver duties',
    badgeText: 'ADP · CAT 1 and 2',
  },
  handover: {
    title: 'Shift Handover',
    subtitle: 'What goes into the form and where',
    badgeText: 'ADR.OPS.B.003',
  },
  free_drive: {
    title: 'Free Drive',
    subtitle: 'Drive FOLLOW ME with traffic and OC / ATC clearances',
    badgeText: '3D Sandbox',
  },
};

export function getMissionCopy(
  mission: { id: string; title: string; subtitle: string; badgeText: string },
  lang: AppLang
) {
  if (lang === 'en' && MISSION_EN[mission.id]) {
    return MISSION_EN[mission.id];
  }
  return {
    title: mission.title,
    subtitle: mission.subtitle,
    badgeText: mission.badgeText,
  };
}
