# TIV Apron Safety Learning Game

3D igra, kviz i priručnik za osoblje na platformi Aerodroma Tivat: kretanje aviona i vozila, izduvni mlaz, točenje goriva, FOD, grmljavina, radio-komunikacija i primopredaja smjene.

## Pokretanje

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # dist/
npm run lint     # provjera tipova
npm run check:frazeologija   # poredi poruke sa članom 10 Sporazuma
```

## Gdje se šta mijenja

| Šta | Fajl |
| --- | --- |
| Pitanja za kviz i misije | `src/game/bank.ts` |
| Misije i njihovi scenariji | `src/game/missions.ts` |
| Uloge i prag za prolaz | `src/game/types.ts` |
| Putanje aviona | `src/three/paths.ts` |
| Linije vodilje, brojevi pozicija i reflektori (iz karte AD 2 LYTV 02.1-1) | `src/data/apronChart.ts` |
| Modeli (avioni, signalista, PAPI) | `src/three/models.ts` |
| Frazeologija iz Sporazuma (v4.0, član 10) | `src/data/smatsaAgreement.ts` |
| Grmljavina: pravila, izvori i pitanja | `src/data/storm.ts` |
| FOD obilazak: predmeti, savjeti i pitanja | `src/data/fod.ts` |
| Točenje goriva i stepenice: pravila i pitanja | `src/data/turnaround.ts` |
| Vožnja stepenica (razmak, wingman) | `src/components/game/StairsMission.tsx` |
| Ograničenja brzine, prednost prolaza i vuča | `src/data/vehicles.ts` |
| Pravila i brojke na početnoj stranici | `src/components/KeyRules.tsx` |
| 3D izgled aerodroma: zgrade, toranj, planine, zaliv, deflektori | `src/three/airport.ts` |
| Dugi avioni sa pozicije 5 (dužina, raspon) | `LONG_TYPES` u `src/data/procedureData.ts` |
| Moje dužnosti po ulozi | `src/data/duties.ts` (slike u `src/components/DutyArt.tsx`) |
| Ko šta radi: događaji i redoslijed | `src/data/teamwork.ts` |
| Posljedica pogrešnog odgovora | `fail` u `src/game/missions.ts` |
| Prikaz ili sakrivanje svih telefona i e-mail adresa | `src/config.ts` (`SHOW_CONTACTS`) |
| Prijava događaja: kontakti, spiskovi, pitanja | `src/data/reporting.ts` |
| Vozači: ADP provjera i pitanja | `src/data/driver.ts` |
| Primopredaja smjene: događaji, polja i pitanja | `src/data/handover.ts` |
| Ocjenjivanje izgovorene poruke | `src/utils/radioCheck.ts` |
| Vježba i provjera sa mikrofonom | `src/components/RadioView.tsx`, `RadioTurn.tsx` |
| Verzija procedure | `PROCEDURE_META`, `JET_BLAST_META` u `src/data/procedureData.ts` |

U bazi pitanja je tačan odgovor uvijek prvi u nizu `options`. Aplikacija ih miješa pri prikazu.
Kada se promijeni verzija procedure, stari ispiti se u evidenciji označavaju za ponavljanje.

Interni PDF-ovi su u `internal-docs/` i ne objavljuju se. Vidi `internal-docs/README.md`.

## Frazeologija

Poruke su prepisane iz člana 10 Sporazuma. Isti tekst je u `scripts/frazeologija-clan-10.txt`.
Kada izađe nova verzija Sporazuma, izmijeni oba fajla i pokreni `npm run check:frazeologija`.
Engleski tekst je radni prevod, nije dio Sporazuma.

Prepoznavanje govora radi u Chrome-u i Edge-u, uz internet i HTTPS (ili localhost). Browser šalje
zvuk servisu proizvođača na obradu. Gdje mikrofon ne radi, poruka se može upisati.
