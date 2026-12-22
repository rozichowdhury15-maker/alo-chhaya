import React from 'react';
import { Sparkles } from 'lucide-react';
import { EMOTE_DEFS, EMOTE_MAP, EmoteId } from '../game/emotes';
import { t, td } from '../game/languages';
import { Language, OnlineEmoteEvent } from '../game/types';

interface EmoteBarProps {
  lang: Language;
  onTriggerEmote: (emoteId: EmoteId) => void;
  disabled?: boolean;
  compact?: boolean;
  latestEmote?: OnlineEmoteEvent | null;
  myPlayerId?: string;
  showHint?: boolean;
}

export const EmoteBar: React.FC<EmoteBarProps> = ({
  lang,
  onTriggerEmote,
  disabled = false,
  compact = false,
  latestEmote = null,
  myPlayerId = '',
  showHint = false,
}) => {
  const latestDef = latestEmote ? EMOTE_MAP[latestEmote.emoteId] : null;
  const senderLabel =
    latestEmote && latestEmote.senderId === myPlayerId
      ? t(lang, 'you')
      : latestEmote?.senderName ?? '';

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      {showHint && (
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FFFFFF] shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-[#FFB000] shrink-0" />
            <span>
              {t(lang, 'emotes')} ({td(EMOTE_DEFS.length, lang)})
            </span>
          </div>
          <span className="text-[11px] font-medium text-slate-300 truncate">{t(lang, 'emotesHint')}</span>
        </div>
      )}

      {latestEmote && latestDef && (
        <div
          className="flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold animate-modal-in"
          style={{
            backgroundColor: latestDef.bubbleBg,
            borderColor: latestDef.borderColor,
            color: '#F8FAFC',
          }}
        >
          <span className="text-base leading-none">{latestDef.emoji}</span>
          <span className="truncate">
            {t(lang, 'sentEmoteStatus', {
              name: senderLabel,
              emote: t(lang, latestDef.labelKey),
            })}
          </span>
        </div>
      )}

      <div
        className={
          compact
            ? 'max-h-[206px] overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-4 gap-1.5'
            : 'max-h-[264px] overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2'
        }
      >
        {EMOTE_DEFS.map((em) => (
          <button
            key={em.id}
            type="button"
            disabled={disabled}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onTriggerEmote(em.id);
            }}
            aria-label={t(lang, em.labelKey)}
            className={`touch-manipulation ${
              compact ? 'min-h-[40px] px-2 py-1.5' : 'min-h-[44px] px-2.5 py-2'
            } rounded-xl border border-[#2A3868] bg-[#0B1021] hover:border-[#FFB000] hover:bg-[#1C2647] disabled:opacity-45 disabled:cursor-not-allowed active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap min-w-0`}
          >
            <span className={compact ? 'text-base leading-none shrink-0' : 'text-lg leading-none shrink-0'}>
              {em.emoji}
            </span>
            <span className="text-[11px] sm:text-xs font-extrabold text-[#FFFFFF] truncate">
              {t(lang, em.labelKey)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
