import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Globe, Search, X } from 'lucide-react';
import {
  FEATURED_LANGUAGE_CODES,
  getLanguageMeta,
  LANGUAGES,
  t,
  td,
} from '../game/languages';
import { Language } from '../game/types';

interface LanguagePickerModalProps {
  lang: Language;
  onSelectLang: (nextLang: Language) => void;
  onClose: () => void;
}

export const LanguagePickerModal: React.FC<LanguagePickerModalProps> = ({
  lang,
  onSelectLang,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement | null>(null);
  const activeMeta = getLanguageMeta(lang);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  const featuredEntries = useMemo(
    () =>
      FEATURED_LANGUAGE_CODES.map((code) => getLanguageMeta(code)),
    []
  );

  const filteredLanguages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LANGUAGES;
    return LANGUAGES.filter((entry) => {
      if (
        entry.nativeName.toLowerCase().includes(q) ||
        entry.englishName.toLowerCase().includes(q) ||
        entry.code.toLowerCase().includes(q) ||
        entry.region.toLowerCase().includes(q)
      ) {
        return true;
      }
      if (q.includes('中文') && entry.code.startsWith('zh')) return true;
      if ((q.includes('bangla') || q.includes('bengali')) && entry.code === 'bn') return true;
      if ((q.includes('farsi') || q.includes('persian')) && entry.code === 'fa') return true;
      if (q.includes('tagalog') && entry.code === 'tl') return true;
      if (q.includes('sorani') && entry.code === 'ckb') return true;
      if (q.includes('kurmanji') && entry.code === 'ku') return true;
      if (q.includes('twi') && entry.code === 'ak') return true;
      if ((q.includes('meitei') || q.includes('manipuri')) && entry.code === 'mni-Mtei') return true;
      if ((q.includes('newari') || q.includes('nepal bhasa')) && entry.code === 'new') return true;
      if (q.includes('scots') && entry.code === 'gd') return true;
      return false;
    });
  }, [query]);

  const handleChoose = (code: Language) => {
    onSelectLang(code);
    onClose();
  };

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6 bg-[#0B1021]/85 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'selectLanguageTitle')}
    >
      <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#0B1021] border-2 border-[#2A3868] rounded-2xl shadow-2xl overflow-hidden text-[#FFFFFF]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 bg-[#141B33] border-b border-[#2A3868]">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FFB000] border border-[#FFCA28] flex items-center justify-center shrink-0 mt-0.5">
              <Globe className="w-5 h-5 text-[#0B1021]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#FFFFFF] leading-tight">
                {t(lang, 'selectLanguageTitle')}
              </h2>
              <p className="text-xs sm:text-sm font-medium text-slate-300 mt-1">
                {t(lang, 'selectLanguageSubtitle', {
                  current: `${activeMeta.nativeName} (${activeMeta.englishName})`,
                })}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="touch-manipulation min-h-[44px] min-w-[44px] h-11 w-11 flex items-center justify-center rounded-xl bg-[#0B1021] hover:bg-[#1C2647] text-[#FFFFFF] border border-[#2A3868] cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB000]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Toolbar */}
        <div className="px-5 sm:px-6 py-3.5 bg-[#141B33]/90 border-b border-[#2A3868] flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(lang, 'searchLanguagesPlaceholder')}
              className="w-full min-h-[44px] pl-10 pr-10 py-2 bg-[#0B1021] border border-[#2A3868] rounded-xl text-sm font-semibold text-[#FFFFFF] placeholder:text-slate-400 focus:outline-none focus:border-[#FFB000]"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t(lang, 'reset')}
                className="touch-manipulation absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-[#FFFFFF] hover:bg-[#1C2647] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="text-xs sm:text-sm font-mono-num text-[#FFB000] font-extrabold whitespace-nowrap shrink-0">
            {t(lang, 'allLanguagesCount', { count: td(filteredLanguages.length, lang) })}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-5 bg-[#0B1021]">
          {/* Featured / Quick-Select Languages */}
          {query.trim() === '' && (
            <section>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 mb-2.5">
                {t(lang, 'featuredLanguages')}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {featuredEntries.map((entry) => {
                  const isActive = entry.code === activeMeta.code;
                  return (
                    <button
                      key={`feat-${entry.code}`}
                      type="button"
                      onClick={() => handleChoose(entry.code)}
                      className={`touch-manipulation min-h-[52px] px-3.5 py-2.5 rounded-xl border text-left transition-all duration-150 cursor-pointer flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB000] ${
                        isActive
                          ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021] shadow-sm'
                          : 'bg-[#141B33] border-[#2A3868] hover:border-[#FFB000]/80 hover:bg-[#1C2647] text-[#FFFFFF]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div
                          className="text-sm font-extrabold truncate"
                          dir={entry.rtl ? 'rtl' : 'ltr'}
                        >
                          {entry.nativeName}
                        </div>
                        <div className={`text-[11px] font-medium truncate ${isActive ? 'text-[#0B1021]/85' : 'text-slate-300'}`}>
                          {entry.englishName}
                        </div>
                      </div>
                      {isActive && <Check className="w-4 h-4 text-[#0B1021] shrink-0 stroke-[2.75]" />}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* All Languages Grid */}
          <section>
            {filteredLanguages.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-sm font-medium">
                {t(lang, 'noLanguagesMatched', { query })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {filteredLanguages.map((entry) => {
                  const isActive = entry.code === activeMeta.code;
                  return (
                    <button
                      key={entry.code}
                      type="button"
                      onClick={() => handleChoose(entry.code)}
                      className={`touch-manipulation min-h-[54px] px-3.5 py-2 rounded-xl border text-left transition-all duration-150 cursor-pointer flex items-center justify-between gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB000] ${
                        isActive
                          ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021] shadow-sm'
                          : 'bg-[#141B33] border-[#2A3868] hover:border-[#FFB000]/80 hover:bg-[#1C2647] text-[#FFFFFF]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="text-sm font-extrabold truncate"
                            dir={entry.rtl ? 'rtl' : 'ltr'}
                          >
                            {entry.nativeName}
                          </span>
                          {isActive && (
                            <span className="text-[11px] font-extrabold text-[#0B1021] shrink-0">
                              · {t(lang, 'activeLanguageBadge')}
                            </span>
                          )}
                        </div>
                        <div className={`text-xs font-medium truncate ${isActive ? 'text-[#0B1021]/85' : 'text-slate-300'}`}>
                          {entry.englishName} · <span className={`font-mono-num uppercase ${isActive ? 'text-[#0B1021]/75' : 'text-slate-400'}`}>{entry.code}</span>
                        </div>
                      </div>
                      {isActive && <Check className="w-4 h-4 text-[#0B1021] shrink-0 stroke-[2.75]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3 bg-[#141B33] border-t border-[#2A3868] flex items-center justify-between gap-3">
          <div className="text-xs font-bold text-slate-300 truncate">
            {activeMeta.nativeName} — {activeMeta.englishName}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="touch-manipulation min-h-[44px] px-5 py-2 text-sm font-extrabold text-[#FFFFFF] bg-[#7C3AED] hover:bg-[#6D28D9] border border-[#8B5CF6]/80 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t(lang, 'close')}
          </button>
        </div>
      </div>
    </div>
  );
};
