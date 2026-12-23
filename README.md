# TIV Apron Safety Learning Game

3D igra, kviz i priručnik za osoblje na platformi Aerodroma Tivat (PRO. i PRO.03.07).

## Pokretanje

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # dist/
npm run lint     # provjera tipova
```

## Gdje se šta mijenja

| Šta | Fajl |
| --- | --- |
| Pitanja za kviz i misije | `src/game/bank.ts` |
| Misije i njihovi scenariji | `src/game/missions.ts` |
| Uloge i prag za prolaz | `src/game/types.ts` |
| Putanje aviona | `src/three/paths.ts` |
| Modeli (avioni, signalista, PAPI) | `src/three/models.ts` |
| Verzija procedure | `PROCEDURE_META`, `JET_BLAST_META` u `src/data/procedureData.ts` |

U bazi pitanja je tačan odgovor uvijek prvi u nizu `options`. Aplikacija ih miješa pri prikazu.
Kada se promijeni verzija procedure, stari ispiti se u evidenciji označavaju za ponavljanje.

Interni PDF-ovi su u `internal-docs/` i ne objavljuju se. Vidi `internal-docs/README.md`.
