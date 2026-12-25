import React from 'react';
import { Mail, Phone, Play } from 'lucide-react';
import { SHOW_CONTACTS } from '../config';
import { FOD_REPORTING, MAY_REPORT, MUST_REPORT, REPORT_CONTACTS, REPORT_CONTENT } from '../data/reporting';
import { pick, tx } from '../game/types';
import type { AppLang } from '../utils/progressStore';

const tel = (p: string) => `tel:${p.replace(/\s/g, '')}`;

/** What to report, to whom and how. Used by the sheet on the landing page and by the handbook. */
export const ReportGuide: React.FC<{ language: AppLang; onPractise?: () => void }> = ({ language, onPractise }) => {
  const isEn = language === 'en';
  const L = (cg: string, en: string) => (isEn ? en : cg);
  const body = [...REPORT_CONTENT.map((c) => `${pick(c.title, language)}:\n\n`), L('Kontakt (nije obavezno):', 'Contact (optional):')].join('\n');
  const mail = `mailto:${REPORT_CONTACTS.email}?subject=${encodeURIComponent(L('Prijava događaja – Aerodrom Tivat', 'Occurrence report – Tivat Airport'))}&body=${encodeURIComponent(body)}`;
  const h3 = 'font-display text-xl font-bold text-[#0E2439]';

  return (
    <div data-report-guide className="space-y-6">
      <section className="rounded-2xl bg-[#B91C1C] p-4 text-white sm:p-5">
        <h3 className="font-display text-2xl leading-tight font-bold">{L('Ugrožena je sigurnost? Javi odmah.', 'Safety was endangered? Report at once.')}</h3>
        <p className="mt-1 text-sm leading-relaxed">
          {L('Ako je neko povrijeđen ili gori, prvo pozovi pomoć. Zatim javi dežurnom šefu smjene.', 'If someone is hurt or there is a fire, call for help first. Then tell the duty shift supervisor.')}
        </p>
        {SHOW_CONTACTS && <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {[REPORT_CONTACTS.shift, REPORT_CONTACTS.planning].map((c, i) => (
            <a
              key={c.phone}
              href={tel(c.phone)}
              className={`flex min-h-[60px] items-center gap-3 rounded-xl px-3.5 py-2.5 active:scale-[0.99] ${i === 0 ? 'bg-white text-[#0E2439]' : 'border border-white/50 text-white'}`}
            >
              <Phone className="h-5 w-5 shrink-0" />
              <span>
                <span className="block text-xs leading-snug font-semibold">{pick(c.label, language)}</span>
                <span className="font-mono-num block text-base font-bold">{c.phone}</span>
              </span>
            </a>
          ))}
        </div>}
      </section>

      <div className="grid gap-6 sm:grid-cols-2">
        <section>
          <h3 className={h3}>{L('Obavezno prijavi', 'You must report')}</h3>
          <ul className="mt-2 divide-y divide-[#E2E8F0] rounded-2xl border border-[#FCA5A5] bg-white px-3.5">
            {MUST_REPORT.map((t) => <li key={t.cg} className="py-2.5 text-sm leading-snug text-[#0E2439]">{pick(t, language)}</li>)}
          </ul>
        </section>
        <section>
          <h3 className={h3}>{L('Možeš i dobrovoljno', 'You may also report')}</h3>
          <ul className="mt-2 divide-y divide-[#E2E8F0] rounded-2xl border border-[#93C5FD] bg-white px-3.5">
            {MAY_REPORT.map((t) => <li key={t.cg} className="py-2.5 text-sm leading-snug text-[#0E2439]">{pick(t, language)}</li>)}
          </ul>
          <p className="mt-2 rounded-xl bg-[#FEF3C7] px-3.5 py-2.5 text-sm leading-snug font-semibold text-[#0E2439]">
            {L('Nijesi siguran da li je obavezno? Prijavi. Dalje procjenjuje Menadžer za sigurnost.', 'Not sure whether it is mandatory? Report it. The Safety Manager decides what follows.')}
          </p>
        </section>
      </div>

      <section data-fod-reporting>
        <h3 className={h3}>{L('Našao si FOD?', 'Found FOD?')}</h3>
        <dl className="mt-2 grid gap-3 sm:grid-cols-2">
          {FOD_REPORTING.map((f) => (
            <div key={f.what.cg} className="rounded-2xl border border-[#E2E8F0] bg-white p-3.5">
              <dt className="text-sm leading-snug text-[#475569]">{pick(f.what, language)}</dt>
              <dd className="mt-1 text-base font-bold text-[#0E2439]">{pick(f.whom, language)}</dd>
              <dd className="text-sm leading-snug text-[#475569]">{pick(f.then, language)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h3 className={h3}>{L('Šta da kažeš ili napišeš', 'What to say or write')}</h3>
        <dl className="mt-2 grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {REPORT_CONTENT.map((c) => (
            <div key={c.title.cg}>
              <dt className="text-sm font-bold text-[#0E2439]">{pick(c.title, language)}</dt>
              <dd className="text-sm leading-snug text-[#475569]">{pick(c.text, language)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h3 className={h3}>{L('Kako se šalje dobrovoljna prijava', 'How to send a voluntary report')}</h3>
        <ul className="mt-2 space-y-2 text-sm leading-relaxed text-[#334155]">
          <li><strong className="text-[#0E2439]">{L('QR kod na oglasnoj tabli', 'QR code on the notice board')}:</strong> {L('otvara obrazac u Galiotu. Možeš sakriti svoje ime.', 'opens the form in Galiot. You can hide your name.')}</li>
          {SHOW_CONTACTS && <li><strong className="text-[#0E2439]">E-mail:</strong> {REPORT_CONTACTS.email}. {L('Dodaj sliku ili snimak. Tvoja adresa se vidi, pa ovo nije anonimno.', 'Add a photo or video. Your address is visible, so this is not anonymous.')}</li>}
          <li><strong className="text-[#0E2439]">{L('Usmeno', 'In person')}:</strong> {L('šefu smjene, šefu službe ili Menadžeru za sigurnost.', 'to the shift supervisor, head of service or Safety Manager.')}</li>
          <li><strong className="text-[#0E2439]">{L('Papirni obrazac', 'Paper form')}:</strong> {L('u sanduče kod službenog prolaza „C“, u prizemlju administrativne zgrade.', 'into the box by staff passage “C”, on the ground floor of the administration building.')}</li>
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          {SHOW_CONTACTS && <a href={mail} className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border-2 border-[#0B3B60] bg-white px-4 text-sm font-bold text-[#0B3B60] active:scale-[0.98]">
            <Mail className="h-4 w-4" />
            {L('Napiši prijavu e-mailom', 'Write a report by e-mail')}
          </a>}
          {onPractise && (
            <button type="button" data-report-practise onClick={onPractise} className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0B3B60] px-4 text-sm font-bold text-white active:scale-[0.98]">
              <Play className="h-4 w-4 fill-current" />
              {L('Vježbaj prijavljivanje', 'Practise reporting')}
            </button>
          )}
        </div>
      </section>

      <section className="rounded-2xl bg-[#DCFCE7] p-4 text-[#14532D]">
        <h3 className="font-display text-xl font-bold">{L('Za slučajnu grešku se ne kažnjava', 'Honest mistakes are not punished')}</h3>
        <p className="mt-1 text-sm leading-relaxed">
          {L(
            'To je Kultura povjerenja i pravičnosti. Tvoje ime ostaje povjerljivo, osim ako zakon traži drugačije. Ne štiti grubu nemarnost ni namjerno kršenje pravila.',
            'This is Just Culture. Your name stays confidential unless the law requires otherwise. It does not protect gross negligence or deliberate violations.',
          )}
        </p>
      </section>

      <p className="text-xs leading-relaxed text-[#475569]">
        {pick(tx('Poslije prijave: šef smjene u roku od 24 sata šalje izvještaj Menadžeru za sigurnost, a on najkasnije za 72 sata obavještava nadležne vlasti. Izvor: Priručnik upravljanja sigurnošću PRI.03.01, izdanje 03, dio 3 i 5.4.', 'After the report: within 24 hours the shift supervisor sends it to the Safety Manager, who informs the authorities within 72 hours at most. Source: Safety Management Manual PRI.03.01, edition 03, parts 3 and 5.4.'), language)}
      </p>
    </div>
  );
};
