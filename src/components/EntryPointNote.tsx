import React from 'react';
import { MapPin } from 'lucide-react';
import type { AppLang } from '../utils/progressStore';

/** "EA" and "EB" come from the agreement and are easily mistaken for parking stands. */
export const EntryPointNote: React.FC<{ language: AppLang }> = ({ language }) => {
  const isEn = language === 'en';
  return (
    <div className="mt-2 flex items-start gap-2 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2.5 text-xs leading-relaxed text-[#1E3A5F]">
      <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
      <p>
        {isEn ? (
          <>
            <strong>“EA” and “EB” are not parking stands.</strong> They are entry-exit positions on the edge between the apron and the stand taxilane: EA opposite TWY “A”, EB opposite TWY “B” (Article 4 and Annex 1).
          </>
        ) : (
          <>
            <strong>„EA“ i „EB“ nijesu parking pozicije.</strong> To su ulazno-izlazne pozicije na granici platforme i rulne staze za pristup parking pozicijama: EA naspram rulne staze „A“, EB naspram „B“ (član 4 i Prilog 1).
          </>
        )}
      </p>
    </div>
  );
};
