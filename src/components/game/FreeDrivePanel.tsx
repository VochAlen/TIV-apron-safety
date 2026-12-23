import React from 'react';
import { AlertTriangle, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CheckCircle2, Radio } from 'lucide-react';
import { UI_TEXT } from '../../utils/i18n';
import type { AppLang } from '../../utils/progressStore';
import { SpeakButton } from '../SpeakButton';

interface Props {
  language: AppLang;
  clearance: { oc: boolean; kl: boolean };
  violations: number;
  message: { ok: boolean; text: string } | null;
  onRequest: (who: 'oc' | 'kl') => void;
  setDrive: (forward: number, turn: number) => void;
}

export const FreeDrivePanel: React.FC<Props> = ({ language, clearance, violations, message, onRequest, setDrive }) => {
  const isEn = language === 'en';
  const t = UI_TEXT[language];
  const intro = isEn
    ? 'Drive FOLLOW ME by the rules. Request clearance before entering the taxilane (OC) or TWY A, B and the runway (ATC). Keep away from the taxiing aircraft and watch for the red light on aircraft starting engines.'
    : 'Vozi FOLLOW ME po pravilima. Traži odobrenje prije ulaska na rulnu stazu (OC) ili na „A“, „B“ i PSS (KL). Drži razmak od aviona u kretanju i prati crveno svjetlo na avionu koji startuje motore.';
  const pad = 'flex min-h-[48px] items-center justify-center rounded-xl bg-[#F1F5F9] text-[#0B3B60] active:bg-[#0B3B60] active:text-white touch-none select-none';
  const hold = (f: number, r: number) => ({
    onPointerDown: () => setDrive(f, r),
    onPointerUp: () => setDrive(0, 0),
    onPointerLeave: () => setDrive(0, 0),
    onPointerCancel: () => setDrive(0, 0),
  });
  return (
    <div>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs leading-snug text-[#334155]">{intro}</p>
        <SpeakButton id="free_drive" text={message ? message.text : intro} compact lang={language} />
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {(['oc', 'kl'] as const).map((w) => (
          <button
            key={w}
            type="button"
            data-opt={w}
            onClick={() => onRequest(w)}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-semibold active:scale-[0.98] ${
              clearance[w] ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]' : 'border-[#CBD5E1] bg-white text-[#0B3B60]'
            }`}
          >
            <Radio className="h-3.5 w-3.5 shrink-0" />
            {clearance[w] ? (w === 'oc' ? (isEn ? 'OC approved' : 'OC odobrio') : isEn ? 'ATC approved' : 'KL odobrio') : w === 'oc' ? (isEn ? 'Ask OC' : 'Traži OC') : isEn ? 'Ask ATC' : 'Traži KL'}
          </button>
        ))}
        <div className={`flex min-h-[44px] items-center justify-center rounded-xl text-xs font-bold ${violations ? 'bg-[#FEE2E2] text-[#7F1D1D]' : 'bg-[#DCFCE7] text-[#14532D]'}`}>
          {isEn ? 'Violations' : 'Prekršaji'}: {violations}
        </div>
      </div>
      {message && (
        <div className={`mt-2 flex items-start gap-2 rounded-xl px-3 py-2 text-xs leading-snug ${message.ok ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-[#FEE2E2] text-[#7F1D1D]'}`}>
          {message.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}
      <div className="mt-2 grid grid-cols-4 gap-2">
        <button type="button" aria-label={t.game.steerLeft} className={pad} {...hold(0.8, 1)}><ArrowLeft className="h-5 w-5" /></button>
        <button type="button" aria-label={t.game.driveFwd} className={pad} {...hold(1, 0)}><ArrowUp className="h-5 w-5" /></button>
        <button type="button" aria-label={t.game.driveBack} className={pad} {...hold(-0.8, 0)}><ArrowDown className="h-5 w-5" /></button>
        <button type="button" aria-label={t.game.steerRight} className={pad} {...hold(0.8, -1)}><ArrowRight className="h-5 w-5" /></button>
      </div>
    </div>
  );
};
