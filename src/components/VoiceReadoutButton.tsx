import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Square, Volume2, X } from 'lucide-react';
import { t } from '../game/languages';
import { SpeechStartResult, speakTextSection, stopSpeech } from '../game/tts';
import { Language } from '../game/types';

export interface ActiveSpeechMeta {
  locale: string;
  voiceName: string;
  hasNativeVoice: boolean;
  hasBengaliText: boolean;
}

export function useSpeechController(lang: Language) {
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [activeMeta, setActiveMeta] = useState<ActiveSpeechMeta | null>(null);
  const [notice, setNotice] = useState<{ text: string; tone: 'info' | 'warn' } | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const activeKeyRef = useRef<string | null>(null);
  const pendingKeyRef = useRef<string | null>(null);
  const prepareTokenRef = useRef<number>(0);
  activeKeyRef.current = speakingKey;
  pendingKeyRef.current = pendingKey;

  const showNotice = useCallback((text: string, tone: 'info' | 'warn', persistMs: number = 5000) => {
    setNotice({ text, tone });
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
    if (persistMs > 0) {
      noticeTimerRef.current = window.setTimeout(() => {
        setNotice(null);
        noticeTimerRef.current = null;
      }, persistMs);
    }
  }, []);

  const stop = useCallback(() => {
    prepareTokenRef.current += 1;
    stopSpeech();
    activeKeyRef.current = null;
    pendingKeyRef.current = null;
    setSpeakingKey(null);
    setPendingKey(null);
    setActiveMeta(null);
  }, []);

  useEffect(() => {
    return () => {
      prepareTokenRef.current += 1;
      stopSpeech();
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    stop();
    setNotice(null);
  }, [lang, stop]);

  const toggleSpeak = useCallback(
    (sectionKey: string, textOrLoader: string | (() => Promise<string> | string)) => {
      if (activeKeyRef.current === sectionKey || pendingKeyRef.current === sectionKey) {
        stop();
        return;
      }

      prepareTokenRef.current += 1;
      const myToken = prepareTokenRef.current;
      stopSpeech();
      activeKeyRef.current = null;
      pendingKeyRef.current = sectionKey;
      setSpeakingKey(null);
      setActiveMeta(null);
      setPendingKey(sectionKey);
      setNotice(null);

      const startWithResolvedText = (resolvedText: string) => {
        if (myToken !== prepareTokenRef.current) return;
        const trimmed = resolvedText.trim();
        if (!trimmed) {
          pendingKeyRef.current = null;
          setPendingKey(null);
          return;
        }

        speakTextSection({
          sectionKey,
          text: trimmed,
          lang,
          onStart: (key, result: SpeechStartResult) => {
            if (myToken !== prepareTokenRef.current) return;
            pendingKeyRef.current = null;
            setPendingKey(null);
            activeKeyRef.current = key;
            setSpeakingKey(key);
            setActiveMeta({
              locale: result.locale,
              voiceName: result.voiceName,
              hasNativeVoice: result.hasNativeVoice,
              hasBengaliText: result.hasBengaliText,
            });
            if (!result.hasNativeVoice) {
              const msg =
                result.hasBengaliText || lang === 'bn'
                  ? t(lang, 'voiceNoNativeBanglaNotice')
                  : t(lang, 'voiceLocaleFallbackNotice');
              showNotice(msg, 'warn', 0);
            }
          },
          onEnd: (key) => {
            if (myToken !== prepareTokenRef.current) return;
            pendingKeyRef.current = null;
            setPendingKey(null);
            if (activeKeyRef.current === key) {
              activeKeyRef.current = null;
              setSpeakingKey(null);
              setActiveMeta(null);
            }
          },
          onError: (key) => {
            if (myToken !== prepareTokenRef.current) return;
            pendingKeyRef.current = null;
            setPendingKey(null);
            if (activeKeyRef.current === key || activeKeyRef.current === null) {
              activeKeyRef.current = null;
              setSpeakingKey(null);
              setActiveMeta(null);
            }
            showNotice(t(lang, 'voiceUnavailableNotice'), 'warn', 5500);
          },
        });
      };

      if (typeof textOrLoader === 'string') {
        startWithResolvedText(textOrLoader);
        return;
      }

      Promise.resolve(textOrLoader())
        .then((resolved) => {
          startWithResolvedText(resolved);
        })
        .catch(() => {
          if (myToken !== prepareTokenRef.current) return;
          pendingKeyRef.current = null;
          setPendingKey(null);
          showNotice(t(lang, 'voiceUnavailableNotice'), 'warn', 5500);
        });
    },
    [lang, showNotice, stop]
  );

  const activeVoiceLabel = activeMeta
    ? activeMeta.voiceName
      ? `${activeMeta.voiceName.length > 26 ? `${activeMeta.voiceName.slice(0, 24)}…` : activeMeta.voiceName} (${activeMeta.locale})`
      : activeMeta.locale
    : '';

  return {
    speakingKey,
    pendingKey,
    activeMeta,
    activeVoiceLabel,
    notice,
    dismissNotice: () => setNotice(null),
    stop,
    toggleSpeak,
  };
}

export type SpeechController = ReturnType<typeof useSpeechController>;

interface SpeechStatusBannerProps {
  lang: Language;
  speech: SpeechController;
  compact?: boolean;
}

export const SpeechStatusBanner: React.FC<SpeechStatusBannerProps> = ({
  lang,
  speech,
  compact = false,
}) => {
  const isSpeaking = speech.speakingKey !== null;
  if (!isSpeaking && !speech.notice) return null;

  if (isSpeaking) {
    const missingNative = speech.activeMeta && !speech.activeMeta.hasNativeVoice;
    const fallbackText =
      missingNative && (speech.activeMeta?.hasBengaliText || lang === 'bn')
        ? t(lang, 'voiceNoNativeBanglaNotice')
        : missingNative
        ? t(lang, 'voiceLocaleFallbackNotice')
        : null;

    return (
      <div
        role="status"
        aria-live="polite"
        className={`${compact ? 'p-2.5' : 'px-3.5 py-2.5'} rounded-xl border-2 border-[#FFB000] bg-[#141B33] text-[#FFFFFF] shadow-lg`}
      >
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" aria-hidden="true" />
            <Volume2 className="w-4 h-4 text-[#FFB000] shrink-0" />
            <span className="text-xs font-extrabold text-[#FFFFFF] truncate">
              {t(lang, 'voiceActiveBanner', { voice: speech.activeVoiceLabel || lang })}
            </span>
          </div>

          <button
            type="button"
            onClick={speech.stop}
            className="touch-manipulation active:scale-95 min-h-[36px] px-3 py-1 rounded-lg bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] text-[#0B1021] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <Square className="w-3 h-3 fill-current shrink-0" />
            <span>{t(lang, 'voiceStop')}</span>
          </button>
        </div>

        {fallbackText && (
          <div className="mt-2 pt-2 border-t border-white/10 flex items-start gap-1.5 text-[11px] font-semibold text-amber-300 leading-snug">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
            <span>{fallbackText}</span>
          </div>
        )}
      </div>
    );
  }

  if (!speech.notice) return null;

  return (
    <div
      role={speech.notice.tone === 'warn' ? 'alert' : 'status'}
      className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
        speech.notice.tone === 'warn'
          ? 'bg-rose-950/60 border-rose-500/70 text-rose-200'
          : 'bg-[#141B33] border-[#FFB000]/60 text-[#FFB000]'
      }`}
    >
      <span>{speech.notice.text}</span>
      <button
        type="button"
        onClick={speech.dismissNotice}
        aria-label={t(lang, 'close')}
        className="touch-manipulation min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md bg-[#0B1021] border border-[#2A3868] text-[#FFFFFF] cursor-pointer shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

interface VoiceReadoutButtonProps {
  lang: Language;
  active: boolean;
  pending?: boolean;
  onClick: () => void;
  idleLabel?: string;
  compact?: boolean;
}

export const VoiceReadoutButton: React.FC<VoiceReadoutButtonProps> = ({
  lang,
  active,
  pending = false,
  onClick,
  idleLabel,
  compact = false,
}) => {
  const isEngaged = active || pending;
  const displayLabel = isEngaged ? t(lang, 'voiceStop') : idleLabel ?? t(lang, 'voiceReadout');

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isEngaged}
      aria-busy={pending}
      aria-label={isEngaged ? t(lang, 'voiceStop') : idleLabel ?? t(lang, 'voiceReadout')}
      className={`touch-manipulation active:scale-95 ${
        compact ? 'min-h-[34px] px-2.5 py-1 text-[11px]' : 'min-h-[38px] px-3 py-1.5 text-xs'
      } rounded-lg border font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all ${
        isEngaged
          ? 'bg-[#FFB000] hover:bg-[#FFC425] border-[#FFCA28] text-[#0B1021] shadow-sm'
          : 'bg-[#141B33] hover:bg-[#1C2647] border-[#2A3868] hover:border-[#FFB000]/80 text-[#FFB000]'
      }`}
    >
      {isEngaged ? (
        <>
          <Square className="w-3 h-3 fill-current shrink-0" />
          <span>{displayLabel}</span>
          <span
            className={`w-1.5 h-1.5 rounded-full bg-[#0B1021] shrink-0 ${
              pending ? 'animate-ping' : 'animate-pulse'
            }`}
            aria-hidden="true"
          />
        </>
      ) : (
        <>
          <Volume2 className="w-3.5 h-3.5 shrink-0" />
          <span>{displayLabel}</span>
        </>
      )}
    </button>
  );
};

