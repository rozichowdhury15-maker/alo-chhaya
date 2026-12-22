import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Gamepad2,
  Layers,
  ListChecks,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  computeCompletionStats,
  createBlankDoc,
  createDefaultAloChhayaDoc,
  downloadTextFile,
  GameDesignDocument,
  getStatusLabel,
  loadActiveDraft,
  loadSavedDesignDocs,
  makeId,
  MilestonePriority,
  MilestoneStatus,
  parseImportedDoc,
  PLATFORM_OPTIONS,
  PRODUCTION_STATUS_OPTIONS,
  ProductionStatus,
  saveActiveDraft,
  saveDesignDocs,
  serializeDocToCsv,
  serializeDocToJson,
  serializeDocToMarkdown,
  serializeDocToPrintableHtml,
  slugifyFilename,
} from '../game/designFormTypes';
import { getLanguageMeta, td } from '../game/languages';
import { Language } from '../game/types';
import { SpeechController, VoiceReadoutButton } from './VoiceReadoutButton';

type FormTab = 'overview' | 'mechanics' | 'world' | 'production' | 'library';

interface GameDesignFormStudioProps {
  lang: Language;
  speech: SpeechController;
}

const INPUT_CLASS =
  'w-full rounded-xl bg-[#0B1021] border border-[#2A3868] focus:border-[#FFB000] focus:outline-none px-3.5 py-2.5 text-sm font-medium text-[#FFFFFF] placeholder:text-slate-500 transition-colors';

const TEXTAREA_CLASS = `${INPUT_CLASS} min-h-[84px] resize-y leading-relaxed`;

const LABEL_CLASS = 'block text-xs font-extrabold text-slate-300 mb-1.5';

function formatShortTime(iso: string, isBn: boolean): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString(isBn ? 'bn-BD' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const GameDesignFormStudio: React.FC<GameDesignFormStudioProps> = ({ lang, speech }) => {
  const isBn = lang === 'bn';
  const isRtl = Boolean(getLanguageMeta(lang).rtl);

  const [savedDocs, setSavedDocs] = useState<GameDesignDocument[]>(() => {
    const existing = loadSavedDesignDocs();
    if (existing.length > 0) return existing;
    const starter = createDefaultAloChhayaDoc(lang);
    saveDesignDocs([starter]);
    return [starter];
  });

  const [doc, setDoc] = useState<GameDesignDocument>(() => {
    const draft = loadActiveDraft();
    if (draft) return draft;
    const existing = loadSavedDesignDocs();
    if (existing.length > 0) return existing[0];
    return createDefaultAloChhayaDoc(lang);
  });

  const [activeTab, setActiveTab] = useState<FormTab>('overview');
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [statusToast, setStatusToast] = useState<{ text: string; tone: 'ok' | 'warn' } | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [pasteImportText, setPasteImportText] = useState<string>('');
  const [showPasteImport, setShowPasteImport] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (text: string, tone: 'ok' | 'warn' = 'ok') => {
    setStatusToast({ text, tone });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setStatusToast(null);
      toastTimerRef.current = null;
    }, 3400);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Auto-save working draft so users never lose progress when closing the modal
  useEffect(() => {
    saveActiveDraft(doc);
  }, [doc]);

  const stats = useMemo(() => computeCompletionStats(doc), [doc]);

  const milestoneStats = useMemo(() => {
    const total = doc.milestones.length;
    const done = doc.milestones.filter((m) => m.status === 'done').length;
    const inProg = doc.milestones.filter((m) => m.status === 'in_progress').length;
    return {
      total,
      done,
      inProg,
      pct: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  }, [doc.milestones]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return savedDocs;
    return savedDocs.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.genre.toLowerCase().includes(q) ||
        item.leadDesigner.toLowerCase().includes(q)
    );
  }, [savedDocs, searchQuery]);

  const updateField = <K extends keyof GameDesignDocument>(
    key: K,
    value: GameDesignDocument[K]
  ) => {
    setDoc((prev) => ({
      ...prev,
      [key]: value,
      updatedAt: new Date().toISOString(),
    }));
    setIsDirty(true);
  };

  const togglePlatform = (platform: string) => {
    setDoc((prev) => {
      const exists = prev.platforms.includes(platform);
      const nextPlatforms = exists
        ? prev.platforms.filter((p) => p !== platform)
        : [...prev.platforms, platform];
      return {
        ...prev,
        platforms: nextPlatforms,
        updatedAt: new Date().toISOString(),
      };
    });
    setIsDirty(true);
  };

  const handleSaveToLibrary = () => {
    const now = new Date().toISOString();
    const cleanedTitle =
      doc.title.trim() || (isBn ? 'শিরোনামহীন গেম প্রজেক্ট' : 'Untitled Game Project');
    const savedRecord: GameDesignDocument = {
      ...doc,
      title: cleanedTitle,
      updatedAt: now,
    };
    const nextList = [savedRecord, ...savedDocs.filter((d) => d.id !== savedRecord.id)];
    const ok = saveDesignDocs(nextList);
    if (ok) {
      setSavedDocs(nextList);
      setDoc(savedRecord);
      setIsDirty(false);
      showToast(
        isBn
          ? 'ডিজাইন ফর্ম সফলভাবে সংরক্ষিত হয়েছে!'
          : 'Design form saved to library!',
        'ok'
      );
    } else {
      showToast(
        isBn
          ? 'ব্রাউজার স্টোরেজে সংরক্ষণ করা যায়নি।'
          : 'Could not save to browser storage.',
        'warn'
      );
    }
  };

  const handleDuplicateDoc = (source: GameDesignDocument) => {
    const now = new Date().toISOString();
    const copy: GameDesignDocument = {
      ...source,
      id: makeId('gdd'),
      title: `${source.title || (isBn ? 'প্রজেক্ট' : 'Project')} (${isBn ? 'কপি' : 'Copy'})`,
      createdAt: now,
      updatedAt: now,
    };
    const nextList = [copy, ...savedDocs];
    saveDesignDocs(nextList);
    setSavedDocs(nextList);
    setDoc(copy);
    setIsDirty(false);
    setActiveTab('overview');
    showToast(isBn ? 'একটি নতুন কপি তৈরি হয়েছে।' : 'Created a duplicate copy.', 'ok');
  };

  const handleDeleteDoc = (id: string) => {
    const nextList = savedDocs.filter((d) => d.id !== id);
    saveDesignDocs(nextList);
    setSavedDocs(nextList);
    setDeleteConfirmId(null);
    if (doc.id === id) {
      const fallback = nextList[0] ?? createBlankDoc(lang);
      setDoc(fallback);
      setIsDirty(false);
    }
    showToast(isBn ? 'সংরক্ষিত ফর্ম মুছে ফেলা হয়েছে।' : 'Saved form deleted.', 'ok');
  };

  const handleNewBlank = () => {
    const blank = createBlankDoc(lang);
    setDoc(blank);
    setIsDirty(true);
    setActiveTab('overview');
    showToast(isBn ? 'নতুন ফাঁকা ফর্ম খোলা হয়েছে।' : 'Opened a new blank form.', 'ok');
  };

  const handleLoadTemplate = () => {
    const template = createDefaultAloChhayaDoc(lang);
    template.id = makeId('gdd');
    setDoc(template);
    setIsDirty(true);
    setActiveTab('overview');
    showToast(
      isBn
        ? 'আলো ও ছায়া টেমপ্লেট লোড হয়েছে।'
        : 'Loaded Alo & Chhaya template.',
      'ok'
    );
  };

  const handleExport = (format: 'json' | 'md' | 'csv' | 'html') => {
    const base = slugifyFilename(doc.title);
    if (format === 'json') {
      downloadTextFile(`${base}.json`, serializeDocToJson(doc), 'application/json;charset=utf-8');
    } else if (format === 'md') {
      downloadTextFile(`${base}.md`, serializeDocToMarkdown(doc, lang), 'text/markdown;charset=utf-8');
    } else if (format === 'csv') {
      downloadTextFile(`${base}.csv`, serializeDocToCsv(doc, lang), 'text/csv;charset=utf-8');
    } else {
      downloadTextFile(
        `${base}-report.html`,
        serializeDocToPrintableHtml(doc, lang),
        'text/html;charset=utf-8'
      );
    }
    showToast(
      isBn
        ? `${format.toUpperCase()} ফাইল ডাউনলোড শুরু হয়েছে।`
        : `Exported ${format.toUpperCase()} file.`,
      'ok'
    );
  };

  const handleCopy = async (format: 'md' | 'json') => {
    const payload =
      format === 'json' ? serializeDocToJson(doc) : serializeDocToMarkdown(doc, lang);
    try {
      await navigator.clipboard.writeText(payload);
      showToast(
        isBn
          ? `${format.toUpperCase()} ক্লিপবোর্ডে কপি হয়েছে!`
          : `Copied ${format.toUpperCase()} to clipboard!`,
        'ok'
      );
    } catch {
      showToast(
        isBn
          ? 'ক্লিপবোর্ডে কপি করা যায়নি — ডাউনলোড বাটন ব্যবহার করুন।'
          : 'Clipboard unavailable — please use Download.',
        'warn'
      );
    }
  };

  const handleImportJsonText = (raw: string) => {
    const imported = parseImportedDoc(raw);
    if (!imported) {
      showToast(
        isBn
          ? 'সঠিক JSON ফর্ম ফাইল পাওয়া যায়নি।'
          : 'Invalid JSON design document.',
        'warn'
      );
      return;
    }
    const nextList = [imported, ...savedDocs.filter((d) => d.id !== imported.id)];
    saveDesignDocs(nextList);
    setSavedDocs(nextList);
    setDoc(imported);
    setIsDirty(false);
    setShowPasteImport(false);
    setPasteImportText('');
    setActiveTab('overview');
    showToast(
      isBn ? 'JSON ফর্ম সফলভাবে ইম্পোর্ট হয়েছে!' : 'JSON design form imported!',
      'ok'
    );
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleImportJsonText(reader.result);
      }
    };
    reader.onerror = () => {
      showToast(
        isBn ? 'ফাইল পড়া যায়নি।' : 'Could not read the selected file.',
        'warn'
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const summarySpeechText = useMemo(() => {
    const statusLabel = getStatusLabel(doc.status, lang);
    if (isBn) {
      return `${doc.title || 'গেম ডিজাইন ফর্ম'}। ${doc.tagline}। ধরন: ${doc.genre}। অবস্থা: ${statusLabel}। সারাংশ: ${doc.elevatorPitch}। মোট মাইলস্টোন ${doc.milestones.length} টি, সম্পন্ন হয়েছে ${milestoneStats.done} টি। ফর্ম সম্পূর্ণতার হার ${stats.percent} শতাংশ।`;
    }
    return `${doc.title || 'Game Design Form'}. ${doc.tagline}. Genre: ${doc.genre}. Status: ${statusLabel}. Summary: ${doc.elevatorPitch}. ${milestoneStats.done} of ${doc.milestones.length} milestones complete. Completion is ${stats.percent} percent.`;
  }, [doc, isBn, lang, milestoneStats.done, stats.percent]);

  const tabItems: { id: FormTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: isBn ? 'মূল তথ্য' : 'Overview', icon: <Sparkles className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'mechanics', label: isBn ? 'নিয়ন্ত্রণ' : 'Controls', icon: <Gamepad2 className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'world', label: isBn ? 'লেভেল ও শত্রু' : 'World & Foes', icon: <Layers className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'production', label: isBn ? 'প্রোডাকশন' : 'Production', icon: <ListChecks className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'library', label: isBn ? `সেভ ও এক্সপোর্ট (${td(savedDocs.length, lang)})` : `Save & Export (${savedDocs.length})`, icon: <FolderOpen className="w-3.5 h-3.5 shrink-0" /> },
  ];

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="flex flex-col gap-4">
      {/* Top Action & Completion Bar */}
      <div className="rounded-2xl bg-[#141B33] border border-[#2A3868] p-3.5 sm:p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-extrabold text-[#FFFFFF] truncate">
                {doc.title || (isBn ? 'শিরোনামহীন গেম প্রজেক্ট' : 'Untitled Game Project')}
              </h3>
              <span className="text-[11px] font-bold text-[#FFB000] font-mono-num">
                v{doc.version || '0.1.0'}
              </span>
              {isDirty && (
                <span className="text-[11px] font-bold text-amber-300">
                  • {isBn ? 'সংরক্ষণ বাকি' : 'Unsaved'}
                </span>
              )}
            </div>
            <p className="text-[11px] font-medium text-slate-300 mt-0.5">
              {isBn
                ? `সম্পূর্ণতা: ${td(stats.percent, lang)}% (${td(stats.filled, lang)}/${td(stats.total, lang)}) · অটো-ড্রাফট চালু`
                : `Completion: ${stats.percent}% (${stats.filled}/${stats.total}) · Auto-draft enabled`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            <VoiceReadoutButton
              lang={lang}
              compact
              active={speech.speakingKey === 'form:summary'}
              pending={speech.pendingKey === 'form:summary'}
              onClick={() => speech.toggleSpeak('form:summary', summarySpeechText)}
              idleLabel={isBn ? 'সারাংশ শুনুন' : 'Read Summary'}
            />
            <button
              type="button"
              onClick={handleSaveToLibrary}
              className="touch-manipulation active:scale-95 min-h-[36px] px-3 py-1.5 rounded-lg bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] text-[#0B1021] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-xs"
            >
              <Save className="w-3.5 h-3.5 shrink-0" />
              <span>{isBn ? 'সংরক্ষণ করুন' : 'Save'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleExport('json')}
              className="touch-manipulation active:scale-95 min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] hover:border-[#FFB000]/70 text-[#FFFFFF] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#FFB000] shrink-0" />
              <span>JSON</span>
            </button>
          </div>
        </div>

        {/* Completion Progress Track */}
        <div className="h-1.5 w-full rounded-full bg-[#0B1021] overflow-hidden border border-[#2A3868]/60">
          <div
            className="h-full bg-[#FFB000] transition-all duration-300"
            style={{ width: `${Math.max(4, stats.percent)}%` }}
          />
        </div>

        {statusToast && (
          <div
            role="status"
            aria-live="polite"
            className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 border ${
              statusToast.tone === 'ok'
                ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-200'
                : 'bg-rose-950/60 border-rose-500/60 text-rose-200'
            }`}
          >
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{statusToast.text}</span>
          </div>
        )}
      </div>

      {/* Section Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
        {tabItems.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`touch-manipulation active:scale-95 min-h-[40px] px-2.5 py-1.5 rounded-xl border text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                tab.id === 'library' ? 'col-span-2 sm:col-span-1' : ''
              } ${
                active
                  ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021] shadow-xs'
                  : 'bg-[#141B33] hover:bg-[#1C2647] border-[#2A3868] text-slate-200'
              }`}
            >
              {tab.icon}
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="rounded-2xl bg-[#141B33] border border-[#2A3868] p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS} htmlFor="gdd-title">
                {isBn ? 'গেমের নাম *' : 'Game Title *'}
              </label>
              <input
                id="gdd-title"
                type="text"
                value={doc.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder={isBn ? 'যেমন: আলো ও ছায়া' : 'e.g., Light & Shadow'}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS} htmlFor="gdd-tagline">
                {isBn ? 'ট্যাগলাইন / সংক্ষিপ্ত পরিচিতি' : 'Tagline / Hook'}
              </label>
              <input
                id="gdd-tagline"
                type="text"
                value={doc.tagline}
                onChange={(e) => updateField('tagline', e.target.value)}
                placeholder={isBn ? 'এক লাইনে গেমের মূল আকর্ষণ' : 'One-line hook for your game'}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS} htmlFor="gdd-genre">
                {isBn ? 'গেমের ধরন (Genre)' : 'Genre'}
              </label>
              <input
                id="gdd-genre"
                type="text"
                value={doc.genre}
                onChange={(e) => updateField('genre', e.target.value)}
                placeholder={isBn ? 'অ্যাকশন, RPG, শুটার...' : 'Action, RPG, Shooter...'}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS} htmlFor="gdd-status">
                  {isBn ? 'প্রোডাকশন অবস্থা' : 'Production Status'}
                </label>
                <select
                  id="gdd-status"
                  value={doc.status}
                  onChange={(e) => updateField('status', e.target.value as ProductionStatus)}
                  className={INPUT_CLASS}
                >
                  {PRODUCTION_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {isBn ? opt.bn : opt.en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="gdd-version">
                  {isBn ? 'ভার্সন' : 'Version'}
                </label>
                <input
                  id="gdd-version"
                  type="text"
                  value={doc.version}
                  onChange={(e) => updateField('version', e.target.value)}
                  placeholder="1.0.0"
                  className={`${INPUT_CLASS} font-mono-num`}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS} htmlFor="gdd-designer">
                {isBn ? 'প্রধান ডিজাইনার / নির্মাতা' : 'Lead Designer / Creator'}
              </label>
              <input
                id="gdd-designer"
                type="text"
                value={doc.leadDesigner}
                onChange={(e) => updateField('leadDesigner', e.target.value)}
                placeholder={isBn ? 'নাম লিখুন' : 'Enter name'}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS} htmlFor="gdd-engine">
                {isBn ? 'গেম ইঞ্জিন / প্রযুক্তি' : 'Engine / Tech Stack'}
              </label>
              <input
                id="gdd-engine"
                type="text"
                value={doc.engine}
                onChange={(e) => updateField('engine', e.target.value)}
                placeholder="React + Canvas / Unity / Godot"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* Platforms Multi-select */}
          <div>
            <span className={LABEL_CLASS}>{isBn ? 'টার্গেট প্ল্যাটফর্ম' : 'Target Platforms'}</span>
            <div className="flex flex-wrap gap-2">
              {PLATFORM_OPTIONS.map((platform) => {
                const selected = doc.platforms.includes(platform);
                return (
                  <button
                    key={platform}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => togglePlatform(platform)}
                    className={`touch-manipulation active:scale-95 min-h-[38px] px-3.5 py-1.5 rounded-lg border text-xs font-extrabold cursor-pointer transition-all ${
                      selected
                        ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021]'
                        : 'bg-[#0B1021] border-[#2A3868] text-slate-200 hover:border-[#FFB000]/70'
                    }`}
                  >
                    {platform}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS} htmlFor="gdd-audience">
                {isBn ? 'টার্গেট অডিয়েন্স' : 'Target Audience'}
              </label>
              <input
                id="gdd-audience"
                type="text"
                value={doc.targetAudience}
                onChange={(e) => updateField('targetAudience', e.target.value)}
                placeholder={isBn ? 'মোবাইল গেমার, ১৩+ বছর...' : 'Mobile gamers, ages 13+'}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="gdd-art">
                {isBn ? 'আর্ট স্টাইল ও কালার প্যালেট' : 'Art Style & Palette'}
              </label>
              <input
                id="gdd-art"
                type="text"
                value={doc.artStyle}
                onChange={(e) => updateField('artStyle', e.target.value)}
                placeholder={isBn ? 'যেমন: ডার্ক নেভি, সোনালি আলো...' : 'e.g., Dark navy, warm gold...'}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="gdd-pitch">
              {isBn ? 'মূল ধারণা ও সারাংশ (Elevator Pitch)' : 'Elevator Pitch'}
            </label>
            <textarea
              id="gdd-pitch"
              value={doc.elevatorPitch}
              onChange={(e) => updateField('elevatorPitch', e.target.value)}
              placeholder={isBn ? 'গেমের গল্প ও মূল অভিজ্ঞতা লিখুন...' : 'Summarize the core game fantasy and experience...'}
              className={TEXTAREA_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="gdd-usp">
              {isBn ? 'গেমের বিশেষত্ব (Unique Selling Points)' : 'Unique Selling Points (USP)'}
            </label>
            <textarea
              id="gdd-usp"
              value={doc.usp}
              onChange={(e) => updateField('usp', e.target.value)}
              placeholder={isBn ? 'অন্যান্য গেম থেকে কী আলাদা?' : 'What makes this game stand out?'}
              className={TEXTAREA_CLASS}
            />
          </div>
        </div>
      )}

      {/* TAB 2: CONTROLS & MECHANICS */}
      {activeTab === 'mechanics' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#141B33] border border-[#2A3868] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-extrabold text-[#FFB000]">
                {isBn ? 'নিয়ন্ত্রণ ও অ্যাকশন তালিকা' : 'Controls & Actions'}
              </h4>
              <button
                type="button"
                onClick={() =>
                  updateField('controls', [
                    ...doc.controls,
                    { id: makeId('ctrl'), action: '', keyboard: '', mobile: '', description: '' },
                  ])
                }
                className="touch-manipulation active:scale-95 min-h-[36px] px-3 py-1 rounded-lg bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] text-[#0B1021] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isBn ? 'যোগ করুন' : 'Add Control'}</span>
              </button>
            </div>

            <div className="space-y-3">
              {doc.controls.map((ctrl, idx) => (
                <div
                  key={ctrl.id}
                  className="rounded-xl bg-[#0B1021] border border-[#2A3868] p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#FFB000]">
                      #{td(idx + 1, lang)}
                    </span>
                    <button
                      type="button"
                      aria-label={isBn ? 'মুছুন' : 'Remove'}
                      onClick={() =>
                        updateField(
                          'controls',
                          doc.controls.filter((c) => c.id !== ctrl.id)
                        )
                      }
                      className="touch-manipulation min-h-[32px] min-w-[32px] rounded-lg bg-[#141B33] hover:bg-rose-950/70 border border-[#2A3868] hover:border-rose-500/60 text-slate-300 hover:text-rose-200 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={ctrl.action}
                      onChange={(e) =>
                        updateField(
                          'controls',
                          doc.controls.map((c) =>
                            c.id === ctrl.id ? { ...c, action: e.target.value } : c
                          )
                        )
                      }
                      placeholder={isBn ? 'কাজের নাম' : 'Action name'}
                      className={INPUT_CLASS}
                    />
                    <input
                      type="text"
                      value={ctrl.keyboard}
                      onChange={(e) =>
                        updateField(
                          'controls',
                          doc.controls.map((c) =>
                            c.id === ctrl.id ? { ...c, keyboard: e.target.value } : c
                          )
                        )
                      }
                      placeholder={isBn ? 'কীবোর্ড বাটন' : 'Keyboard / Mouse'}
                      className={INPUT_CLASS}
                    />
                    <input
                      type="text"
                      value={ctrl.mobile}
                      onChange={(e) =>
                        updateField(
                          'controls',
                          doc.controls.map((c) =>
                            c.id === ctrl.id ? { ...c, mobile: e.target.value } : c
                          )
                        )
                      }
                      placeholder={isBn ? 'মোবাইল টাচ' : 'Mobile touch'}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <input
                    type="text"
                    value={ctrl.description}
                    onChange={(e) =>
                      updateField(
                        'controls',
                        doc.controls.map((c) =>
                          c.id === ctrl.id ? { ...c, description: e.target.value } : c
                        )
                      )
                    }
                    placeholder={isBn ? 'বিস্তারিত বিবরণ...' : 'How it behaves in gameplay...'}
                    className={INPUT_CLASS}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#141B33] border border-[#2A3868] p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS} htmlFor="gdd-loop">
                {isBn ? 'কোর গেম লুপ' : 'Core Game Loop'}
              </label>
              <textarea
                id="gdd-loop"
                value={doc.coreLoop}
                onChange={(e) => updateField('coreLoop', e.target.value)}
                className={TEXTAREA_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="gdd-prog">
                {isBn ? 'অগ্রগতি ও রিওয়ার্ড সিস্টেম' : 'Progression & Rewards'}
              </label>
              <textarea
                id="gdd-prog"
                value={doc.progressionSystem}
                onChange={(e) => updateField('progressionSystem', e.target.value)}
                className={TEXTAREA_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="gdd-winloss">
                {isBn ? 'জয় ও পরাজয়ের শর্ত' : 'Win & Loss Conditions'}
              </label>
              <textarea
                id="gdd-winloss"
                value={doc.winLossConditions}
                onChange={(e) => updateField('winLossConditions', e.target.value)}
                className={TEXTAREA_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="gdd-diff">
                {isBn ? 'কঠিনতার স্তর ও ব্যালেন্সিং' : 'Difficulty Tiers & Balancing'}
              </label>
              <textarea
                id="gdd-diff"
                value={doc.difficultyNotes}
                onChange={(e) => updateField('difficultyNotes', e.target.value)}
                className={TEXTAREA_CLASS}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LEVELS & ENEMIES */}
      {activeTab === 'world' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#141B33] border border-[#2A3868] p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS} htmlFor="gdd-levels">
                {isBn ? 'মোট লেভেল / স্ট্রাকচার' : 'Total Levels / Structure'}
              </label>
              <input
                id="gdd-levels"
                type="text"
                value={doc.levelCount}
                onChange={(e) => updateField('levelCount', e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="gdd-bosses">
                {isBn ? 'বস মাইলস্টোন' : 'Boss Milestones'}
              </label>
              <input
                id="gdd-bosses"
                type="text"
                value={doc.bossMilestones}
                onChange={(e) => updateField('bossMilestones', e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="gdd-biomes">
                {isBn ? 'বায়োম ও পরিবেশ' : 'Biomes & Environments'}
              </label>
              <textarea
                id="gdd-biomes"
                value={doc.biomes}
                onChange={(e) => updateField('biomes', e.target.value)}
                className={TEXTAREA_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="gdd-powerups">
                {isBn ? 'পাওয়ার-আপ ও রিলিক' : 'Power-Ups & Relics'}
              </label>
              <textarea
                id="gdd-powerups"
                value={doc.powerUps}
                onChange={(e) => updateField('powerUps', e.target.value)}
                className={TEXTAREA_CLASS}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[#141B33] border border-[#2A3868] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-extrabold text-[#FFB000]">
                {isBn ? 'শত্রু ও বস স্পেসিফিকেশন' : 'Enemy & Boss Roster'}
              </h4>
              <button
                type="button"
                onClick={() =>
                  updateField('enemies', [
                    ...doc.enemies,
                    {
                      id: makeId('enemy'),
                      name: '',
                      role: '',
                      hp: '120',
                      threat: isBn ? 'মাঝারি' : 'Medium',
                      weakness: '',
                      counterTip: '',
                    },
                  ])
                }
                className="touch-manipulation active:scale-95 min-h-[36px] px-3 py-1 rounded-lg bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] text-[#0B1021] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isBn ? 'শত্রু যোগ' : 'Add Enemy'}</span>
              </button>
            </div>

            <div className="space-y-3">
              {doc.enemies.map((enemy) => (
                <div
                  key={enemy.id}
                  className="rounded-xl bg-[#0B1021] border border-[#2A3868] p-3 space-y-2.5"
                >
                  <div className="grid grid-cols-2 sm:grid-cols-[1.2fr_1.2fr_0.6fr_0.8fr_auto] gap-2">
                    <input
                      type="text"
                      value={enemy.name}
                      onChange={(e) =>
                        updateField(
                          'enemies',
                          doc.enemies.map((x) =>
                            x.id === enemy.id ? { ...x, name: e.target.value } : x
                          )
                        )
                      }
                      placeholder={isBn ? 'শত্রুর নাম' : 'Enemy name'}
                      className={INPUT_CLASS}
                    />
                    <input
                      type="text"
                      value={enemy.role}
                      onChange={(e) =>
                        updateField(
                          'enemies',
                          doc.enemies.map((x) =>
                            x.id === enemy.id ? { ...x, role: e.target.value } : x
                          )
                        )
                      }
                      placeholder={isBn ? 'ভূমিকা / ধরন' : 'Role / Type'}
                      className={INPUT_CLASS}
                    />
                    <input
                      type="text"
                      value={enemy.hp}
                      onChange={(e) =>
                        updateField(
                          'enemies',
                          doc.enemies.map((x) =>
                            x.id === enemy.id ? { ...x, hp: e.target.value } : x
                          )
                        )
                      }
                      placeholder="HP"
                      className={`${INPUT_CLASS} font-mono-num`}
                    />
                    <input
                      type="text"
                      value={enemy.threat}
                      onChange={(e) =>
                        updateField(
                          'enemies',
                          doc.enemies.map((x) =>
                            x.id === enemy.id ? { ...x, threat: e.target.value } : x
                          )
                        )
                      }
                      placeholder={isBn ? 'হুমকি' : 'Threat'}
                      className={INPUT_CLASS}
                    />
                    <button
                      type="button"
                      aria-label={isBn ? 'মুছুন' : 'Remove'}
                      onClick={() =>
                        updateField(
                          'enemies',
                          doc.enemies.filter((x) => x.id !== enemy.id)
                        )
                      }
                      className="touch-manipulation min-h-[40px] min-w-[40px] rounded-xl bg-[#141B33] hover:bg-rose-950/70 border border-[#2A3868] hover:border-rose-500/60 text-slate-300 hover:text-rose-200 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={enemy.weakness}
                      onChange={(e) =>
                        updateField(
                          'enemies',
                          doc.enemies.map((x) =>
                            x.id === enemy.id ? { ...x, weakness: e.target.value } : x
                          )
                        )
                      }
                      placeholder={isBn ? 'দুর্বলতা' : 'Weaknesses'}
                      className={INPUT_CLASS}
                    />
                    <input
                      type="text"
                      value={enemy.counterTip}
                      onChange={(e) =>
                        updateField(
                          'enemies',
                          doc.enemies.map((x) =>
                            x.id === enemy.id ? { ...x, counterTip: e.target.value } : x
                          )
                        )
                      }
                      placeholder={isBn ? 'মোকাবিলার কৌশল' : 'Counter tip'}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PRODUCTION & MILESTONES */}
      {activeTab === 'production' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#141B33] border border-[#2A3868] p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={LABEL_CLASS} htmlFor="gdd-release">
                {isBn ? 'প্রকাশের লক্ষ্য তারিখ' : 'Target Release Date'}
              </label>
              <input
                id="gdd-release"
                type="date"
                value={doc.releaseDate}
                onChange={(e) => updateField('releaseDate', e.target.value)}
                className={`${INPUT_CLASS} font-mono-num`}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="gdd-budget">
                {isBn ? 'আনুমানিক বাজেট' : 'Estimated Budget'}
              </label>
              <input
                id="gdd-budget"
                type="text"
                value={doc.budget}
                onChange={(e) => updateField('budget', e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="gdd-teamsize">
                {isBn ? 'টিম সদস্য সংখ্যা' : 'Team Size'}
              </label>
              <input
                id="gdd-teamsize"
                type="number"
                min={1}
                value={doc.teamSize}
                onChange={(e) => updateField('teamSize', e.target.value)}
                className={`${INPUT_CLASS} font-mono-num`}
              />
            </div>
            <div className="sm:col-span-3">
              <label className={LABEL_CLASS} htmlFor="gdd-roles">
                {isBn ? 'টিম সদস্য ও দায়িত্ব' : 'Team Roles & Ownership'}
              </label>
              <input
                id="gdd-roles"
                type="text"
                value={doc.teamRoles}
                onChange={(e) => updateField('teamRoles', e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="sm:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={LABEL_CLASS} htmlFor="gdd-audio">
                  {isBn ? 'অডিও ও ভয়েস পরিকল্পনা' : 'Audio & Voice Direction'}
                </label>
                <textarea
                  id="gdd-audio"
                  value={doc.audioDirection}
                  onChange={(e) => updateField('audioDirection', e.target.value)}
                  className={TEXTAREA_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="gdd-risks">
                  {isBn ? 'ঝুঁকি ও সমাধান পরিকল্পনা' : 'Risks & Mitigation'}
                </label>
                <textarea
                  id="gdd-risks"
                  value={doc.risks}
                  onChange={(e) => updateField('risks', e.target.value)}
                  className={TEXTAREA_CLASS}
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#141B33] border border-[#2A3868] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-extrabold text-[#FFB000]">
                  {isBn ? 'প্রোডাকশন মাইলস্টোন ও টাস্ক' : 'Production Milestones'}
                </h4>
                <p className="text-[11px] font-medium text-slate-300 mt-0.5">
                  {isBn
                    ? `সম্পন্ন: ${td(milestoneStats.done, lang)}/${td(milestoneStats.total, lang)} (${td(milestoneStats.pct, lang)}%) · চলমান: ${td(milestoneStats.inProg, lang)}`
                    : `Done: ${milestoneStats.done}/${milestoneStats.total} (${milestoneStats.pct}%) · In Progress: ${milestoneStats.inProg}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateField('milestones', [
                    ...doc.milestones,
                    {
                      id: makeId('ms'),
                      title: '',
                      owner: '',
                      dueDate: '',
                      priority: 'medium',
                      status: 'planned',
                      notes: '',
                    },
                  ])
                }
                className="touch-manipulation active:scale-95 min-h-[36px] px-3 py-1 rounded-lg bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] text-[#0B1021] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isBn ? 'মাইলস্টোন যোগ' : 'Add Milestone'}</span>
              </button>
            </div>

            <div className="h-2 w-full rounded-full bg-[#0B1021] overflow-hidden border border-[#2A3868]/60">
              <div
                className="h-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${milestoneStats.pct}%` }}
              />
            </div>

            <div className="space-y-3">
              {doc.milestones.map((ms) => (
                <div
                  key={ms.id}
                  className="rounded-xl bg-[#0B1021] border border-[#2A3868] p-3 space-y-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-[1.5fr_0.9fr_0.9fr_auto] gap-2">
                    <input
                      type="text"
                      value={ms.title}
                      onChange={(e) =>
                        updateField(
                          'milestones',
                          doc.milestones.map((m) =>
                            m.id === ms.id ? { ...m, title: e.target.value } : m
                          )
                        )
                      }
                      placeholder={isBn ? 'কাজ / মাইলস্টোন শিরোনাম' : 'Milestone title'}
                      className={INPUT_CLASS}
                    />
                    <input
                      type="text"
                      value={ms.owner}
                      onChange={(e) =>
                        updateField(
                          'milestones',
                          doc.milestones.map((m) =>
                            m.id === ms.id ? { ...m, owner: e.target.value } : m
                          )
                        )
                      }
                      placeholder={isBn ? 'দায়িত্বপ্রাপ্ত' : 'Owner'}
                      className={INPUT_CLASS}
                    />
                    <input
                      type="date"
                      value={ms.dueDate}
                      onChange={(e) =>
                        updateField(
                          'milestones',
                          doc.milestones.map((m) =>
                            m.id === ms.id ? { ...m, dueDate: e.target.value } : m
                          )
                        )
                      }
                      className={`${INPUT_CLASS} font-mono-num`}
                    />
                    <button
                      type="button"
                      aria-label={isBn ? 'মুছুন' : 'Remove'}
                      onClick={() =>
                        updateField(
                          'milestones',
                          doc.milestones.filter((m) => m.id !== ms.id)
                        )
                      }
                      className="touch-manipulation min-h-[40px] min-w-[40px] rounded-xl bg-[#141B33] hover:bg-rose-950/70 border border-[#2A3868] hover:border-rose-500/60 text-slate-300 hover:text-rose-200 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[0.7fr_0.8fr_1.5fr] gap-2">
                    <select
                      value={ms.priority}
                      onChange={(e) =>
                        updateField(
                          'milestones',
                          doc.milestones.map((m) =>
                            m.id === ms.id
                              ? { ...m, priority: e.target.value as MilestonePriority }
                              : m
                          )
                        )
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="high">{isBn ? 'উচ্চ গুরুত্ব' : 'High Priority'}</option>
                      <option value="medium">{isBn ? 'মাঝারি' : 'Medium Priority'}</option>
                      <option value="low">{isBn ? 'সাধারণ' : 'Low Priority'}</option>
                    </select>
                    <select
                      value={ms.status}
                      onChange={(e) =>
                        updateField(
                          'milestones',
                          doc.milestones.map((m) =>
                            m.id === ms.id
                              ? { ...m, status: e.target.value as MilestoneStatus }
                              : m
                          )
                        )
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="planned">{isBn ? 'পরিকল্পিত' : 'Planned'}</option>
                      <option value="in_progress">{isBn ? 'চলমান' : 'In Progress'}</option>
                      <option value="done">{isBn ? 'সম্পন্ন' : 'Done'}</option>
                    </select>
                    <input
                      type="text"
                      value={ms.notes}
                      onChange={(e) =>
                        updateField(
                          'milestones',
                          doc.milestones.map((m) =>
                            m.id === ms.id ? { ...m, notes: e.target.value } : m
                          )
                        )
                      }
                      placeholder={isBn ? 'সংক্ষিপ্ত নোট...' : 'Notes...'}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SAVED LIBRARY, IMPORT & EXPORT */}
      {activeTab === 'library' && (
        <div className="space-y-4">
          {/* Export & Import Panel */}
          <div className="rounded-2xl bg-[#141B33] border border-[#2A3868] p-4 sm:p-5 space-y-4">
            <h4 className="text-sm font-extrabold text-[#FFB000]">
              {isBn ? 'ফর্ম এক্সপোর্ট ও ইম্পোর্ট করুন' : 'Export & Import Document'}
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => handleExport('json')}
                className="touch-manipulation active:scale-95 min-h-[46px] px-3 py-2 rounded-xl bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] hover:border-[#FFB000] text-[#FFFFFF] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <FileCode2 className="w-4 h-4 text-[#FFB000] shrink-0" />
                <span>JSON</span>
              </button>
              <button
                type="button"
                onClick={() => handleExport('md')}
                className="touch-manipulation active:scale-95 min-h-[46px] px-3 py-2 rounded-xl bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] hover:border-[#FFB000] text-[#FFFFFF] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <FileText className="w-4 h-4 text-sky-400 shrink-0" />
                <span>Markdown</span>
              </button>
              <button
                type="button"
                onClick={() => handleExport('csv')}
                className="touch-manipulation active:scale-95 min-h-[46px] px-3 py-2 rounded-xl bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] hover:border-[#FFB000] text-[#FFFFFF] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>CSV / Excel</span>
              </button>
              <button
                type="button"
                onClick={() => handleExport('html')}
                className="touch-manipulation active:scale-95 min-h-[46px] px-3 py-2 rounded-xl bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] hover:border-[#FFB000] text-[#FFFFFF] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-violet-400 shrink-0" />
                <span>{isBn ? 'প্রিন্ট রিপোর্ট' : 'Printable HTML'}</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleCopy('md')}
                className="touch-manipulation active:scale-95 min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-[#FFB000]" />
                <span>{isBn ? 'Markdown কপি' : 'Copy Markdown'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopy('json')}
                className="touch-manipulation active:scale-95 min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-sky-400" />
                <span>{isBn ? 'JSON কপি' : 'Copy JSON'}</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="touch-manipulation active:scale-95 min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] text-[#0B1021] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{isBn ? 'JSON ইম্পোর্ট' : 'Import JSON File'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPasteImport((v) => !v)}
                className="touch-manipulation active:scale-95 min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>{isBn ? 'JSON পেস্ট করুন' : 'Paste JSON'}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileImport}
                className="hidden"
              />
            </div>

            {showPasteImport && (
              <div className="space-y-2 pt-2 border-t border-white/10">
                <textarea
                  value={pasteImportText}
                  onChange={(e) => setPasteImportText(e.target.value)}
                  placeholder={isBn ? 'এখানে JSON ডেটা পেস্ট করুন...' : 'Paste exported JSON here...'}
                  className={`${TEXTAREA_CLASS} font-mono text-xs min-h-[110px]`}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleImportJsonText(pasteImportText)}
                    className="touch-manipulation active:scale-95 min-h-[38px] px-4 py-1.5 rounded-lg bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] text-[#0B1021] text-xs font-extrabold cursor-pointer"
                  >
                    {isBn ? 'লোড করুন' : 'Load JSON'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPasteImport(false);
                      setPasteImportText('');
                    }}
                    className="touch-manipulation active:scale-95 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#0B1021] border border-[#2A3868] text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    {isBn ? 'বাতিল' : 'Cancel'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Saved Drafts Library */}
          <div className="rounded-2xl bg-[#141B33] border border-[#2A3868] p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-extrabold text-[#FFB000]">
                {isBn
                  ? `সংরক্ষিত ডিজাইন ফর্মসমূহ (${td(savedDocs.length, lang)})`
                  : `Saved Design Forms (${savedDocs.length})`}
              </h4>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleNewBlank}
                  className="touch-manipulation active:scale-95 min-h-[36px] px-3 py-1 rounded-lg bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] text-[#0B1021] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isBn ? 'নতুন ফর্ম' : 'New Blank'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleLoadTemplate}
                  className="touch-manipulation active:scale-95 min-h-[36px] px-3 py-1 rounded-lg bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-slate-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#FFB000]" />
                  <span>{isBn ? 'টেমপ্লেট লোড' : 'Load Template'}</span>
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isBn ? 'প্রজেক্ট, ধরন বা ডিজাইনার খুঁজুন...' : 'Search title, genre, or designer...'}
                className={`${INPUT_CLASS} ps-9`}
              />
            </div>

            <div className="space-y-2.5">
              {filteredDocs.length === 0 ? (
                <div className="py-6 text-center text-sm font-medium text-slate-400">
                  {isBn ? 'কোনো সংরক্ষিত ফর্ম পাওয়া যায়নি।' : 'No saved forms match your search.'}
                </div>
              ) : (
                filteredDocs.map((item) => {
                  const isCurrent = item.id === doc.id;
                  const itemStats = computeCompletionStats(item);
                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-3 ${
                        isCurrent
                          ? 'bg-[#1C2647] border-[#FFB000]'
                          : 'bg-[#0B1021] border-[#2A3868]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-[#FFFFFF] truncate">
                            {item.title || (isBn ? 'শিরোনামহীন প্রজেক্ট' : 'Untitled Project')}
                          </span>
                          <span className="text-[11px] font-bold text-[#FFB000] font-mono-num">
                            {td(itemStats.percent, lang)}%
                          </span>
                          {isCurrent && (
                            <span className="text-[10px] font-extrabold text-emerald-300">
                              • {isBn ? 'খোলা আছে' : 'Active'}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-300 mt-0.5 truncate">
                          {item.genre || '-'} · {getStatusLabel(item.status, lang)} ·{' '}
                          {formatShortTime(item.updatedAt, isBn)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setDoc(item);
                            setIsDirty(false);
                            setActiveTab('overview');
                            showToast(isBn ? 'ফর্ম লোড হয়েছে।' : 'Loaded saved form.', 'ok');
                          }}
                          className="touch-manipulation active:scale-95 min-h-[34px] px-3 py-1 rounded-lg bg-[#FFB000] hover:bg-[#FFC425] text-[#0B1021] text-xs font-extrabold cursor-pointer"
                        >
                          {isBn ? 'খুলুন' : 'Open'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateDoc(item)}
                          className="touch-manipulation active:scale-95 min-h-[34px] px-2.5 py-1 rounded-lg bg-[#141B33] hover:bg-[#1C2647] border border-[#2A3868] text-slate-200 text-xs font-bold cursor-pointer"
                        >
                          {isBn ? 'কপি' : 'Copy'}
                        </button>
                        {deleteConfirmId === item.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteDoc(item.id)}
                              className="touch-manipulation min-h-[34px] px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer"
                            >
                              {isBn ? 'নিশ্চিত মুছুন' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmId(null)}
                              className="touch-manipulation min-h-[34px] px-2 py-1 rounded-lg bg-[#141B33] border border-[#2A3868] text-slate-200 text-xs font-bold cursor-pointer"
                            >
                              {isBn ? 'না' : 'No'}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label={isBn ? 'মুছে ফেলুন' : 'Delete'}
                            onClick={() => setDeleteConfirmId(item.id)}
                            className="touch-manipulation min-h-[34px] min-w-[34px] rounded-lg bg-[#141B33] hover:bg-rose-950/70 border border-[#2A3868] hover:border-rose-500/60 text-slate-300 hover:text-rose-200 inline-flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
