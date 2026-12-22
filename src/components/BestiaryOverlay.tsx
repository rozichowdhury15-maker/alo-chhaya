import React from 'react';
import { BookOpen, RotateCcw, ShieldAlert, Sparkles, X } from 'lucide-react';
import { BESTIARY_ENTRIES, BESTIARY_ORDER } from '../game/bestiary';
import {
  ensureLocalizedCodexAndGuide,
  getLocalizedBestiaryEntry,
  useLocalizedCodexAndGuide,
} from '../game/contentLocalization';
import { getLanguageMeta, t, td } from '../game/languages';
import { EnemyKind, Language } from '../game/types';
import { SpeechStatusBanner, useSpeechController, VoiceReadoutButton } from './VoiceReadoutButton';

interface EnemySigilProps {
  kind: EnemyKind;
  discovered?: boolean;
  size?: number;
}

export const EnemySigil: React.FC<EnemySigilProps> = ({
  kind,
  discovered = true,
  size = 44,
}) => {
  if (!discovered) {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="18" fill="#FEF3C7" stroke="#09090B" strokeWidth="2" />
        <text
          x="24"
          y="30"
          textAnchor="middle"
          fill="#92400E"
          fontSize="18"
          fontWeight="800"
        >
          ?
        </text>
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      {kind === 'wisp' && (
        <g>
          <circle cx="24" cy="24" r="15" fill="#312E81" stroke="#818CF8" strokeWidth="2.5" />
          <circle cx="19" cy="22" r="2.6" fill="#C7D2FE" />
          <circle cx="29" cy="22" r="2.6" fill="#C7D2FE" />
        </g>
      )}
      {kind === 'stalker' && (
        <g>
          <polygon
            points="40,24 12,10 18,24 12,38"
            fill="#1E1B4B"
            stroke="#A855F7"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="27" cy="24" r="3.5" fill="#F43F5E" />
        </g>
      )}
      {kind === 'spitter' && (
        <g>
          <circle cx="24" cy="24" r="16" fill="#3B0764" stroke="#E879F9" strokeWidth="2.5" />
          <circle cx="24" cy="24" r="6.5" fill="#F0ABFC" />
        </g>
      )}
      {kind === 'predictor' && (
        <g>
          <polygon
            points="42,24 24,8 8,24 24,40"
            fill="#082F49"
            stroke="#0EA5E9"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="26" cy="24" r="4.5" fill="#BAE6FD" />
        </g>
      )}
      {kind === 'shielded' && (
        <g>
          <circle cx="22" cy="24" r="14" fill="#1E293B" stroke="#94A3B8" strokeWidth="2.5" />
          <circle cx="21" cy="24" r="4.5" fill="#F59E0B" />
          <path d="M31 11 A16 16 0 0 1 31 37" fill="none" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {kind === 'splitter' && (
        <g>
          <circle cx="24" cy="24" r="15" fill="#431407" stroke="#FB923C" strokeWidth="2.5" />
          <circle cx="19" cy="21" r="3.5" fill="#FDBA74" />
          <circle cx="29" cy="27" r="3.5" fill="#FDBA74" />
        </g>
      )}
      {kind === 'healer' && (
        <g>
          <circle cx="24" cy="24" r="15" fill="#064E3B" stroke="#34D399" strokeWidth="2.5" />
          <rect x="21.5" y="15" width="5" height="18" rx="1" fill="#A7F3D0" />
          <rect x="15" y="21.5" width="18" height="5" rx="1" fill="#A7F3D0" />
        </g>
      )}
      {kind === 'brute' && (
        <g>
          <polygon
            points="24,5 39,13 42,29 32,42 16,42 6,29 9,13"
            fill="#450A0A"
            stroke="#F97316"
            strokeWidth="2.6"
          />
          <circle cx="24" cy="24" r="8" fill="#DC2626" stroke="#FDBA74" strokeWidth="2" />
          <circle cx="24" cy="24" r="3.5" fill="#FEF08A" />
        </g>
      )}
      {kind === 'giant_shooter' && (
        <g>
          <circle cx="24" cy="24" r="17" fill="#2E1065" stroke="#A855F7" strokeWidth="2.6" />
          <rect x="26" y="14" width="16" height="5" rx="2" fill="#C084FC" />
          <rect x="26" y="29" width="16" height="5" rx="2" fill="#C084FC" />
          <circle cx="22" cy="24" r="6.5" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.5" />
        </g>
      )}
      {kind === 'titan' && (
        <g>
          <polygon
            points="24,6 40,16 40,32 24,42 8,32 8,16"
            fill="#0F172A"
            stroke="#22D3EE"
            strokeWidth="2.6"
          />
          <circle cx="22" cy="24" r="6" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.6" />
          <path d="M33 10 A17 17 0 0 1 33 38" fill="none" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {kind === 'boss' && (
        <g>
          <path d="M16 14 L8 6 L14 20 Z" fill="#4C0519" />
          <path d="M32 14 L40 6 L34 20 Z" fill="#4C0519" />
          <circle cx="24" cy="25" r="15" fill="#1E0A2E" stroke="#FB7185" strokeWidth="2.8" />
          <circle cx="19" cy="22" r="3" fill="#FB7185" />
          <circle cx="29" cy="22" r="3" fill="#FB7185" />
        </g>
      )}
    </svg>
  );
};

interface BestiaryDiscoveryOverlayProps {
  kind: EnemyKind;
  lang: Language;
  onDismiss: () => void;
  onOpenCodex: (kind: EnemyKind) => void;
}

export const BestiaryDiscoveryOverlay: React.FC<BestiaryDiscoveryOverlayProps> = ({
  kind,
  lang,
  onDismiss,
  onOpenCodex,
}) => {
  const entry = BESTIARY_ENTRIES[kind];
  const { getBestiaryEntry } = useLocalizedCodexAndGuide(lang);
  const localized = getBestiaryEntry(kind);
  const isRtl = Boolean(getLanguageMeta(lang).rtl);
  const speech = useSpeechController(lang);
  const stopDiscoverySpeech = speech.stop;
  React.useEffect(() => {
    stopDiscoverySpeech();
  }, [kind, stopDiscoverySpeech]);
  const loadDiscoverySpeechText = React.useCallback(async () => {
    const bundle = await ensureLocalizedCodexAndGuide(lang);
    const fresh = getLocalizedBestiaryEntry(kind, lang, bundle?.bestiary);
    return `${fresh.name}, ${fresh.title}. ${fresh.lore} ${fresh.weaknesses.join(' ')}`;
  }, [kind, lang]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-44 sm:bottom-40 z-20 flex justify-center px-3 sm:px-4">
      <div
        role="status"
        aria-live="polite"
        dir={isRtl ? 'rtl' : 'ltr'}
        onPointerDown={(e) => e.stopPropagation()}
        className="pointer-events-auto w-full max-w-xl bg-[#141B33] border-2 border-[#FFB000] rounded-2xl p-4 sm:p-5 shadow-2xl transition-all duration-200 text-[#FFFFFF]"
      >
        <div className="flex items-start gap-3.5">
          <div className="shrink-0 w-12 h-12 rounded-xl bg-[#0B1021] border border-[#FFB000]/70 flex items-center justify-center shadow-xs">
            <EnemySigil kind={kind} size={42} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-extrabold text-[#FFB000] tracking-wide">
                  {t(lang, 'bestiaryUnlocked')} · {localized.habitat}
                </div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#FFFFFF] leading-snug">
                  {localized.name}
                  <span className="ml-2 text-xs font-semibold text-slate-300">
                    {localized.title}
                  </span>
                </h3>
              </div>

              <button
                type="button"
                onClick={() => {
                  speech.stop();
                  onDismiss();
                }}
                aria-label={t(lang, 'close')}
                className="touch-manipulation min-h-[40px] min-w-[40px] w-10 h-10 flex items-center justify-center rounded-lg bg-[#0B1021] border border-[#2A3868] text-[#FFFFFF] hover:bg-[#1C2647] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm font-medium text-slate-200 mt-1.5 leading-relaxed">
              {localized.lore}
            </p>

            <div className="mt-3 pt-2.5 border-t border-white/10">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-rose-400 mb-1">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                <span>{t(lang, 'weaknesses')}</span>
              </div>
              <ul className="space-y-1 text-xs font-medium text-slate-200">
                {localized.weaknesses.map((w, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[#FFB000] font-bold mt-0.5" aria-hidden="true">
                      •
                    </span>
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2 border-t border-white/10">
              <span className="text-[11px] font-bold text-slate-300 font-mono-num">
                {t(lang, 'hpShort')} {td(entry.hp, lang)} · {localized.threat}
              </span>

              <div className="flex items-center gap-1.5 shrink-0">
                <VoiceReadoutButton
                  lang={lang}
                  compact
                  active={speech.speakingKey === `discovery:${kind}`}
                  pending={speech.pendingKey === `discovery:${kind}`}
                  onClick={() => speech.toggleSpeak(`discovery:${kind}`, loadDiscoverySpeechText)}
                />
                <button
                  type="button"
                  onClick={() => {
                    speech.stop();
                    onOpenCodex(kind);
                  }}
                  className="touch-manipulation active:scale-95 min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-extrabold text-[#0B1021] bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{t(lang, 'openBestiary')}</span>
                </button>
              </div>
            </div>

            {(speech.speakingKey !== null || speech.notice) && (
              <div className="mt-2.5">
                <SpeechStatusBanner lang={lang} speech={speech} compact />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface BestiaryCodexModalProps {
  lang: Language;
  discovered: EnemyKind[];
  initialKind?: EnemyKind;
  onClose: () => void;
  onResetDiscovered: () => void;
}

export const BestiaryCodexModal: React.FC<BestiaryCodexModalProps> = ({
  lang,
  discovered,
  initialKind,
  onClose,
  onResetDiscovered,
}) => {
  const [selectedKind, setSelectedKind] = React.useState<EnemyKind>(
    initialKind ?? discovered[0] ?? 'wisp'
  );
  const speech = useSpeechController(lang);

  const handleCloseModal = React.useCallback(() => {
    speech.stop();
    onClose();
  }, [onClose, speech]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.stopPropagation();
        handleCloseModal();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleCloseModal]);

  const handleSelectEnemy = (kind: EnemyKind) => {
    if (kind !== selectedKind) {
      speech.stop();
      setSelectedKind(kind);
    }
  };

  const handleReset = () => {
    speech.stop();
    onResetDiscovered();
  };

  const isDiscovered = discovered.includes(selectedKind);
  const entry = BESTIARY_ENTRIES[selectedKind];
  const { getBestiaryEntry } = useLocalizedCodexAndGuide(lang);
  const localized = getBestiaryEntry(selectedKind);
  const isRtl = Boolean(getLanguageMeta(lang).rtl);
  const entryName = localized.name;
  const entryTitle = localized.title;
  const entryHabitat = localized.habitat;
  const entryLore = localized.lore;
  const entryWeaknesses = localized.weaknesses;
  const entryTip = localized.counterTip;
  const loadEntrySpeechText = React.useCallback(
    async (part: 'all' | 'lore' | 'weaknesses' | 'tactical') => {
      const bundle = await ensureLocalizedCodexAndGuide(lang);
      const fresh = getLocalizedBestiaryEntry(selectedKind, lang, bundle?.bestiary);
      if (part === 'lore') return fresh.lore;
      if (part === 'weaknesses') return fresh.weaknesses.join(' ');
      if (part === 'tactical') return fresh.counterTip;
      return `${fresh.name}, ${fresh.title}. ${fresh.habitat}. ${t(lang, 'lore')}: ${fresh.lore} ${t(lang, 'weaknesses')}: ${fresh.weaknesses.join(' ')} ${t(lang, 'tacticalNote')}: ${fresh.counterTip}`;
    },
    [lang, selectedKind]
  );

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B1021]/80 backdrop-blur-xs p-2 sm:p-6"
    >
      <div
        role="dialog"
        aria-modal="true"
        dir={isRtl ? 'rtl' : 'ltr'}
        aria-label={t(lang, 'enemyBestiary')}
        className="animate-modal-in w-full max-w-3xl h-[92dvh] sm:h-auto sm:max-h-[88dvh] flex flex-col bg-[#0B1021] border-2 border-[#2A3868] rounded-2xl shadow-2xl overflow-hidden text-[#FFFFFF]"
      >
        {/* Pinned Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-3.5 sm:px-6 py-3 sm:py-4 border-b border-[#2A3868] bg-[#141B33] min-w-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#FFB000] border border-[#FFCA28] flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-[#0B1021]" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base sm:text-xl font-extrabold text-[#FFFFFF] truncate">
                {t(lang, 'enemyBestiary')}
              </h2>
              <p className="text-[11px] sm:text-xs font-semibold text-slate-300 font-mono-num truncate">
                {t(lang, 'discoveredCount', {
                  count: td(discovered.length, lang),
                  total: td(BESTIARY_ORDER.length, lang),
                })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="touch-manipulation active:scale-95 min-h-[40px] sm:min-h-[42px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-extrabold text-[#0B1021] bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] rounded-lg transition-all cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>{t(lang, 'reset')}</span>
            </button>

            <button
              type="button"
              onClick={handleCloseModal}
              aria-label={t(lang, 'close')}
              className="touch-manipulation active:scale-95 min-h-[44px] min-w-[44px] w-11 h-11 flex items-center justify-center rounded-xl bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body Split: Unclipped Wrapped Grid on Mobile + Sidebar on Desktop */}
        <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[240px_1fr] overflow-hidden">
          {/* Top (Mobile) / Left (Desktop) Selector List */}
          <div className="shrink-0 max-h-[196px] md:max-h-none overflow-y-auto overscroll-contain border-b md:border-b-0 md:border-r border-[#2A3868] p-2.5 sm:p-3 grid grid-cols-2 min-[400px]:grid-cols-3 md:flex md:flex-col gap-1.5 sm:gap-2 bg-[#141B33]/75">
            {BESTIARY_ORDER.map((kind) => {
              const item = getBestiaryEntry(kind);
              const unlocked = discovered.includes(kind);
              const active = selectedKind === kind;
              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => handleSelectEnemy(kind)}
                  className={`touch-manipulation active:scale-95 min-w-0 min-h-[44px] flex items-center gap-2 sm:gap-3 px-2 sm:px-3 py-1.5 sm:py-2.5 rounded-xl text-left transition-all cursor-pointer border ${
                    active
                      ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021] shadow-xs'
                      : 'bg-[#141B33] border-[#2A3868] hover:border-[#FFB000]/70 text-[#FFFFFF]'
                  }`}
                >
                  <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg bg-[#0B1021] border border-[#FFB000]/50 flex items-center justify-center shrink-0">
                    <EnemySigil kind={kind} discovered={unlocked} size={26} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] sm:text-sm font-extrabold leading-tight truncate">
                      {unlocked ? item.name : t(lang, 'undiscovered')}
                    </div>
                    <div className={`text-[10px] sm:text-[11px] font-medium truncate ${active ? 'text-[#0B1021]/80' : 'text-slate-300'}`}>
                      {unlocked ? item.threat : '???'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Entry Detail */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 bg-[#0B1021]">
            {(speech.speakingKey !== null || speech.notice) && (
              <div className="sticky top-0 z-10 mb-4">
                <SpeechStatusBanner lang={lang} speech={speech} />
              </div>
            )}

            {isDiscovered ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#141B33] border border-[#FFB000]/70 flex items-center justify-center shrink-0 shadow-xs">
                      <EnemySigil kind={selectedKind} size={50} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs text-[#FFB000] font-extrabold">
                        {entryHabitat}
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono-num">
                          {t(lang, 'hpShort')} {td(entry.hp, lang)}
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-extrabold text-[#FFFFFF] mt-0.5 leading-tight">
                        {entryName}
                      </h3>
                      <p className="text-xs sm:text-sm font-medium text-slate-300">
                        {entryTitle}
                      </p>
                    </div>
                  </div>

                  <VoiceReadoutButton
                    lang={lang}
                    active={speech.speakingKey === `all:${selectedKind}`}
                    pending={speech.pendingKey === `all:${selectedKind}`}
                    onClick={() =>
                      speech.toggleSpeak(`all:${selectedKind}`, () => loadEntrySpeechText('all'))
                    }
                    idleLabel={t(lang, 'voiceReadAll')}
                  />
                </div>

                <div className="pt-4 border-t border-white/10">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                      {t(lang, 'lore')}
                    </h4>
                    <VoiceReadoutButton
                      lang={lang}
                      compact
                      active={speech.speakingKey === `lore:${selectedKind}`}
                      pending={speech.pendingKey === `lore:${selectedKind}`}
                      onClick={() =>
                        speech.toggleSpeak(`lore:${selectedKind}`, () =>
                          loadEntrySpeechText('lore')
                        )
                      }
                    />
                  </div>
                  <p className="text-sm font-medium text-slate-200 leading-relaxed">
                    {entryLore}
                  </p>
                </div>

                <div className="pt-4 border-t border-white/10">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-rose-400">
                      <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>{t(lang, 'weaknesses')}</span>
                    </h4>
                    <VoiceReadoutButton
                      lang={lang}
                      compact
                      active={speech.speakingKey === `weaknesses:${selectedKind}`}
                      pending={speech.pendingKey === `weaknesses:${selectedKind}`}
                      onClick={() =>
                        speech.toggleSpeak(`weaknesses:${selectedKind}`, () =>
                          loadEntrySpeechText('weaknesses')
                        )
                      }
                    />
                  </div>
                  <ul className="space-y-2 text-sm font-medium text-slate-200">
                    {entryWeaknesses.map((w, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="text-[#FFB000] font-bold mt-0.5" aria-hidden="true">
                          •
                        </span>
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-white/10">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-[#DDD6FE]">
                      <Sparkles className="w-4 h-4 text-[#7C3AED] shrink-0" />
                      <span>{t(lang, 'tacticalNote')}</span>
                    </h4>
                    <VoiceReadoutButton
                      lang={lang}
                      compact
                      active={speech.speakingKey === `tactical:${selectedKind}`}
                      pending={speech.pendingKey === `tactical:${selectedKind}`}
                      onClick={() =>
                        speech.toggleSpeak(`tactical:${selectedKind}`, () =>
                          loadEntrySpeechText('tactical')
                        )
                      }
                    />
                  </div>
                  <p className="text-sm font-medium text-slate-200 leading-relaxed">
                    {entryTip}
                  </p>
                </div>
              </div>
            ) : (
              <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center px-4">
                <div className="w-20 h-20 rounded-2xl bg-[#141B33] border border-[#2A3868] flex items-center justify-center shadow-xs">
                  <EnemySigil kind={selectedKind} discovered={false} size={64} />
                </div>
                <h3 className="text-lg font-extrabold text-[#FFFFFF] mt-4">
                  {t(lang, 'notYetEncountered')}
                </h3>
                <p className="text-sm font-medium text-slate-300 mt-1.5 max-w-sm">
                  {t(lang, 'notYetEncounteredDesc')}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
