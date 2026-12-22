import React from 'react';
import { Check, Swords, X } from 'lucide-react';
import { t, td } from '../game/languages';
import { IncomingInvite, Language } from '../game/types';

interface IncomingInviteToastProps {
  invite: IncomingInvite;
  lang: Language;
  onAccept: (inviteId: string) => void;
  onDecline: (inviteId: string) => void;
}

export const IncomingInviteToast: React.FC<IncomingInviteToastProps> = ({
  invite,
  lang,
  onAccept,
  onDecline,
}) => (
  <div
    onPointerDown={(e) => e.stopPropagation()}
    className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,420px)] bg-[#141B33] border-2 border-[#7C3AED] rounded-2xl p-4 shadow-2xl animate-modal-in text-[#FFFFFF]"
  >
    <div className="flex items-start gap-3">
      <div className="w-10 h-10 rounded-xl bg-[#7C3AED] border border-[#8B5CF6]/80 text-[#FFFFFF] flex items-center justify-center shrink-0">
        <Swords className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-[#FFB000] uppercase tracking-wider">
            {t(lang, 'battleInvite')}
          </span>
          {invite.seriesMatches && invite.seriesMatches > 0 ? (
            <span className="text-[11px] font-mono-num font-extrabold text-[#0B1021] bg-[#FFB000] border border-[#FFCA28] px-1.5 py-0.5 rounded">
              {invite.seriesMatches === 1
                ? t(lang, 'matchSingleUnit')
                : t(lang, 'matchesUnit', { n: td(invite.seriesMatches, lang) })}
            </span>
          ) : (
            invite.winTarget &&
            invite.winTarget > 0 && (
              <span className="text-[11px] font-mono-num font-extrabold text-[#0B1021] bg-[#FFB000] border border-[#FFCA28] px-1.5 py-0.5 rounded">
                {t(lang, 'targetRoundsShort', { n: td(invite.winTarget, lang) })}
              </span>
            )
          )}
        </div>
        <div className="text-sm sm:text-base font-extrabold text-[#FFFFFF] mt-0.5 truncate">
          {invite.fromName}{' '}
          <span className="text-xs font-mono-num font-bold text-[#FFB000]">#{invite.fromTag}</span>
        </div>
        <p className="text-xs font-medium text-slate-300 mt-0.5">{t(lang, 'inviteChallengeDesc')}</p>

        <div className="flex items-center gap-2 mt-3">
          <button
            type="button"
            onClick={() => onAccept(invite.inviteId)}
            className="touch-manipulation flex-1 min-h-[44px] px-4 py-2 bg-[#FFB000] hover:bg-[#FFC425] active:scale-95 border border-[#FFCA28] text-[#0B1021] text-xs sm:text-sm font-extrabold rounded-xl inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{t(lang, 'accept')}</span>
          </button>
          <button
            type="button"
            onClick={() => onDecline(invite.inviteId)}
            className="touch-manipulation flex-1 min-h-[44px] px-4 py-2 bg-[#0B1021] hover:bg-[#1C2647] active:scale-95 border border-[#2A3868] text-[#FFFFFF] text-xs sm:text-sm font-extrabold rounded-xl inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>{t(lang, 'decline')}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
);
