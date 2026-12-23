# Interna dokumenta

Ovi PDF-ovi se namjerno NE objavljuju sa aplikacijom (nisu u `public/`):

- Sporazum o koordinaciji AD Tivat – SMATSA
- PRO.03.07, radna verzija sa internim komentarima

Kada usvojena verzija PRO.03.07 bude spremna, stavi je u `public/assets/aistudio/` i upiši putanju u
`JET_BLAST_META.pdfPath` (`src/data/procedureData.ts`). Dugme u Priručniku se tada samo pojavljuje.
Za Sporazum važi isto preko `SMATSA_META.pdfPath` (`src/data/smatsaAgreement.ts`), ali samo ako je aplikacija iza prijave.
