import React from 'react';
import { SPEED_TABLE } from '../data/vehicles';
import { pick, tx, type Txt } from '../game/types';
import type { AppLang } from '../utils/progressStore';

/** `value` is the figure, `title` says what it is, `text` says what you must do. */
const RULES: { value: Txt; title: Txt; text: Txt; danger?: boolean }[] = [
  {
    value: tx('Pozicije 1, 2 i 3', 'Stands 1, 2 and 3'),
    title: tx('Ne staj ispred pozicije dok avion ulazi', 'Keep clear in front while an aircraft arrives'),
    text: tx(
      'Kada na poziciju ulazi avion raspona krila 33–36 m (A320, B737), servisna saobraćajnica ispred nje mora biti prazna. Vozila čekaju dok se avion potpuno ne zaustavi.',
      'When an aircraft with a 33–36 m wingspan (A320, B737) enters the stand, the service road in front of it must be empty. Vehicles wait until the aircraft has fully stopped.',
    ),
  },
  {
    value: tx('4,5 m', '4.5 m'),
    title: tx('Najmanji razmak aviona od vozila', 'Smallest gap between aircraft and vehicle'),
    text: tx(
      'Važi za avione kao što su A320 i B737 kada voze pored vozila koje je dijelom na rulnoj stazi. Pored vozila stoji parker-signalista.',
      'Applies to aircraft such as the A320 and B737 taxiing past a vehicle that is partly on the taxilane. A marshaller stands beside the vehicle.',
    ),
  },
  {
    value: tx('33–36 m', '33–36 m'),
    title: tx('Raspon krila za koji treba parker-signalista', 'Wingspan that needs a marshaller'),
    text: tx(
      'Kada takav avion kreće sa pozicije 1, 2, 3 ili 5, parker-signalista pazi da ne zakači avion parkiran na susjednoj poziciji. Sa pozicije 5 ka „B“ signalista stoji na poziciji 4, a posebno se pazi na duge avione: A321, B737-900, MAX 9, MAX 10 i E195-E2.',
      'When such an aircraft leaves Stand 1, 2, 3 or 5, a marshaller makes sure it does not hit the aircraft parked on the next stand. From Stand 5 towards “B” the marshaller is on Stand 4, with extra care for long aircraft: A321, B737-900, MAX 9, MAX 10 and E195-E2.',
    ),
  },
  {
    value: tx('Ispod 20 m', 'Under 20 m'),
    title: tx('Mali avioni na GA platformi', 'Small aircraft on the GA apron'),
    text: tx(
      'Samo avion raspona krila manjeg od 20 m smije tamo da vozi na sopstveni pogon. Veće vuče traktor.',
      'Only an aircraft with a wingspan under 20 m may move there under its own power. Larger ones are towed.',
    ),
  },
  {
    value: tx('0–60 m', '0–60 m'),
    title: tx('Opasna zona iza motora', 'Danger zone behind the engines'),
    text: tx(
      'Iza aviona kao što su A320 i B737 sa upaljenim motorima ne smiju biti ljudi ni vozila.',
      'No people or vehicles behind aircraft such as the A320 and B737 with engines running.',
    ),
    danger: true,
  },
  {
    value: tx('Pozicija 7', 'Stand 7'),
    title: tx('Jedino mjesto za test motora', 'The only stand for engine tests'),
    text: tx('Na ostalim pozicijama testiranje motora nije dozvoljeno.', 'Engine tests are not allowed on any other stand.'),
    danger: true,
  },
];

/** Speed limits as road signs, directly under the hero. */
export const SpeedSigns: React.FC<{ language: AppLang }> = ({ language }) => (
  <section data-speed-signs className="bg-[#0B3B60] text-white">
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9">
      <h2 className="font-display text-3xl font-bold sm:text-4xl">{pick(tx('Ograničenja brzine', 'Speed limits'), language)}</h2>
      <ul className="mt-5 grid grid-cols-3 gap-x-3 gap-y-5 lg:grid-cols-6">
        {SPEED_TABLE.map((s) => (
          <li key={s.place.cg} className="flex flex-col items-center text-center">
            <span className="flex h-20 w-20 flex-col sm:h-24 sm:w-24 items-center justify-center rounded-full border-8 border-[#DC2626] bg-white text-[#0E2439]">
              <span className="font-display text-3xl leading-none font-bold sm:text-4xl">{s.kmh}</span>
              <span className="mt-0.5 text-[11px] leading-none font-semibold">km/h</span>
            </span>
            <span className="mt-2.5 max-w-[11rem] text-[13px] leading-snug sm:text-sm font-semibold">{pick(s.place, language)}</span>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

/** Key rules of the apron, each explained in a full sentence. */
export const KeyRules: React.FC<{ language: AppLang }> = ({ language }) => (
  <section data-key-rules className="bg-[#F5B400] text-[#0E2439]">
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9">
      <h2 className="font-display text-3xl font-bold sm:text-4xl">{pick(tx('Pravila koja moraš znati', 'Rules you must know'), language)}</h2>
      <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {RULES.map((r) => (
          <li key={r.value.cg} className="overflow-hidden rounded-2xl bg-white">
            <p className={`font-display px-4 py-2.5 text-2xl font-bold text-white ${r.danger ? 'bg-[#B91C1C]' : 'bg-[#0E2439]'}`}>{pick(r.value, language)}</p>
            <div className="px-4 py-3">
              <h3 className="text-base leading-snug font-bold">{pick(r.title, language)}</h3>
              <p className="mt-1 text-sm leading-relaxed text-[#334155]">{pick(r.text, language)}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  </section>
);
