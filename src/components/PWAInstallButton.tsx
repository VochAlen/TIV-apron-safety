import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0B3B60] font-semibold text-white transition active:scale-[0.98] ${
          compact ? 'px-3 text-xs' : 'px-4 py-2.5 text-sm'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span className="whitespace-nowrap">{compact ? 'Instaliraj' : 'Instaliraj aplikaciju'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white font-semibold text-[#0B3B60] transition active:scale-[0.98] ${
            compact ? 'px-3 text-xs' : 'px-4 py-2.5 text-sm'
          }`}
        >
          <Share className="h-4 w-4 shrink-0" />
          <span className="whitespace-nowrap">{compact ? 'Na ekran' : 'Dodaj na početni ekran'}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0E2439]/60 p-0 sm:items-center sm:p-4">
            <div className="animate-sheet-up w-full max-w-md rounded-t-3xl bg-white p-6 pb-8 shadow-2xl sm:rounded-2xl pb-safe">
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-[#CBD5E1] sm:hidden" />
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-display text-2xl font-bold text-[#0E2439]">
                  Instalacija na iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Zatvori uputstvo"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#475569] active:scale-[0.98]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[#334155]">
                <li>1. Dodirnite dugme <strong>Dijeli (Share)</strong> u donjoj traci Safari pregledača.</li>
                <li>2. Pomjerite meni nadole i izaberite <strong>Dodaj na početni ekran</strong>.</li>
                <li>3. Potvrdite dugmetom <strong>Dodaj</strong> za offline pristup proceduri i 3D igri.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#0B3B60] text-sm font-semibold text-white active:scale-[0.98]"
              >
                Razumijem
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
