import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { AppLang } from '../utils/progressStore';
import { ReportGuide } from './ReportGuide';

export const ReportSheet: React.FC<{ language: AppLang; onClose: () => void; onPractise: () => void }> = ({ language, onClose, onPractise }) => {
  const isEn = language === 'en';
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <div role="dialog" aria-modal="true" data-report-sheet aria-label={isEn ? 'Report an event' : 'Prijavi događaj'} className="pt-safe pb-safe fixed inset-0 z-50 overflow-y-auto bg-[#F4F7FA]">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2E8F0] bg-white px-4 py-1.5">
        <p className="text-sm font-bold text-[#0E2439]">{isEn ? 'Report an event' : 'Prijavi događaj'}</p>
        <button type="button" onClick={onClose} className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#F1F5F9] px-3 text-xs font-semibold text-[#0E2439] active:scale-[0.98]">
          <X className="h-4 w-4" />
          {isEn ? 'Close' : 'Zatvori'}
        </button>
      </div>
      <div className="mx-auto max-w-4xl p-4">
        <ReportGuide language={language} onPractise={onPractise} />
      </div>
    </div>
  );
};
