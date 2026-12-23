import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { AppLang } from '../utils/progressStore';
import { stopSpeech } from '../utils/tts';
import { QuickAklWizard } from './QuickAklWizard';

/** Full-screen access to the field guide straight from the landing page. */
export const QuickGuideSheet: React.FC<{ language: AppLang; onClose: () => void }> = ({ language, onClose }) => {
  const isEn = language === 'en';
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
      stopSpeech();
    };
  }, []);
  return (
    <div role="dialog" aria-modal="true" aria-label={isEn ? 'Quick field guide' : 'Brzi vodič na terenu'} className="pt-safe pb-safe fixed inset-0 z-50 overflow-y-auto bg-[#F4F7FA]">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2E8F0] bg-white px-4 py-1.5">
        <p className="text-sm font-bold text-[#0E2439]">{isEn ? 'Quick field guide' : 'Brzi vodič na terenu'}</p>
        <button type="button" onClick={onClose} className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#F1F5F9] px-3 text-xs font-semibold text-[#0E2439] active:scale-[0.98]">
          <X className="h-4 w-4" />
          {isEn ? 'Close' : 'Zatvori'}
        </button>
      </div>
      <div className="mx-auto max-w-5xl p-4">
        <QuickAklWizard language={language} />
      </div>
    </div>
  );
};
