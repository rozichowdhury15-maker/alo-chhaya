/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AchievementsOverlay,
  AchievementToast,
} from './components/AchievementsOverlay';
import {
  BestiaryCodexModal,
  BestiaryDiscoveryOverlay,
} from './components/BestiaryOverlay';
import { CharacterBundlesModal } from './components/CharacterBundlesModal';
import { GameHUD } from './components/GameHUD';
import { GroupLobbyModal } from './components/GroupLobbyModal';
import { IncomingInviteToast } from './components/IncomingInviteToast';
import { LanguagePickerModal } from './components/LanguagePickerModal';
import { LevelSelectModal } from './components/LevelSelectModal';
import {
  DesignBriefModal,
  GameOverModal,
  PauseModal,
  ResumeCountdownOverlay,
  SceneTransitionModal,
  VersusResultModal,
  VictoryModal,
} from './components/Modals';
import { OnlineBattleModal } from './components/OnlineBattleModal';
import {
  BoxShopModal,
  DailyQuestsModal,
  MenuDrawerModal,
  PlayerProfileModal,
  SquadEditorModal,
  TechLabModal,
} from './components/ShopAndMenuModals';
import { TitleScreen } from './components/TitleScreen';
import { VersusHUD } from './components/VersusHUD';
import {
  ACHIEVEMENTS,
  AchievementId,
  AchievementSaveState,
  DEFAULT_ACHIEVEMENT_STATE,
} from './game/achievements';
import { soundEngine } from './game/audio';
import { BESTIARY_ORDER } from './game/bestiary';
import { DEFAULT_BUNDLE_ID, getBundleById } from './game/bundles';
import { AchievementEvent, GameEngine } from './game/engine';
import { formatNumber } from './game/format';
import { localizeRedeemLabel, localizeServerMessage } from './game/gameDataI18n';
import {
  isRtlLanguage,
  loadSavedLanguage,
  normalizeLanguageCode,
  saveLanguage,
  t,
  td,
  useI18nSync,
} from './game/languages';
import { MAX_LEVEL, TIER_LEVEL_SPAN } from './game/levels';
import {
  computeTechBonusMultipliers,
  generateStageVictoryRewards,
  loadMetaState,
  REDEEM_CODES,
  rollShopBoxRewards,
  saveMetaState,
  ShopBoxDef,
  TECH_UPGRADES,
} from './game/metaProgression';
import { multiplayerClient, PlayerProfile } from './game/multiplayer';
import { pickRandomRelics, RelicDefinition } from './game/relics';
import { INITIAL_VOICE_STATE, voiceChatManager } from './game/voice';
import {
  ChatMessage,
  ConnectionStatus,
  EmoteId,
  EnemyKind,
  GameMode,
  GameState,
  GroupLobbyDurationSec,
  GroupLobbyState,
  HomeModeTab,
  HudSnapshot,
  IncomingInvite,
  Language,
  MetaProgressionState,
  OnlineEmoteEvent,
  OnlinePlayer,
  RelicId,
  RewardItem,
  SquadSlot,
  StageVariant,
  TechUpgradeId,
  VoiceStateSnapshot,
  WeaponFireMode,
} from './game/types';

const BESTIARY_STORAGE_KEY = 'alo_chhaya_bestiary_v1';
const BEST_SCORE_STORAGE_KEY = 'alo_chhaya_best_score_v1';
const UNLOCKED_LEVEL_STORAGE_KEY = 'alo_chhaya_strict_unlocked_v2';
const CURRENT_LEVEL_STORAGE_KEY = 'alo_chhaya_strict_current_v2';
const ACHIEVEMENTS_STORAGE_KEY = 'alo_chhaya_achievements_v1';
const BUNDLE_STORAGE_KEY = 'alo_chhaya_equipped_bundle_v1';
const OPPONENT_BUNDLE_STORAGE_KEY = 'alo_chhaya_opponent_bundle_v1';
const WIN_TARGET_STORAGE_KEY = 'alo_chhaya_win_target_v1';
const ONLINE_MATCH_COUNT_STORAGE_KEY = 'alo_chhaya_online_match_count_v1';
const FRIEND_WINS_STORAGE_KEY = 'alo_chhaya_friend_wins_v1';
const TOUCH_SENSITIVITY_STORAGE_KEY = 'alo_chhaya_sensitivity_v1';
const MUSIC_VOLUME_STORAGE_KEY = 'alo_chhaya_music_vol_v1';
const SFX_VOLUME_STORAGE_KEY = 'alo_chhaya_sfx_vol_v1';
const DEFAULT_OPPONENT_BUNDLE_ID = 'bundle-02';

function loadMusicVolume(): number {
  try {
    const raw = window.localStorage.getItem(MUSIC_VOLUME_STORAGE_KEY);
    const num = raw ? Number(raw) : 0.7;
    return Number.isFinite(num) && num >= 0 && num <= 1 ? num : 0.7;
  } catch {
    return 0.7;
  }
}

function loadSfxVolume(): number {
  try {
    const raw = window.localStorage.getItem(SFX_VOLUME_STORAGE_KEY);
    const num = raw ? Number(raw) : 0.85;
    return Number.isFinite(num) && num >= 0 && num <= 1 ? num : 0.85;
  } catch {
    return 0.85;
  }
}

function loadWinTarget(): number {
  try {
    const raw = window.localStorage.getItem(WIN_TARGET_STORAGE_KEY);
    const num = raw ? Number(raw) : 10;
    return Number.isFinite(num) && num >= 1 ? Math.min(999, Math.floor(num)) : 10;
  } catch {
    return 10;
  }
}

function loadOnlineMatchCount(): number {
  try {
    const raw = window.localStorage.getItem(ONLINE_MATCH_COUNT_STORAGE_KEY);
    const num = raw ? Number(raw) : 5;
    return Number.isFinite(num) && num >= 1 ? Math.min(999, Math.floor(num)) : 5;
  } catch {
    return 5;
  }
}

function loadFriendMatchWins(): number {
  try {
    const raw = window.localStorage.getItem(FRIEND_WINS_STORAGE_KEY);
    const num = raw ? Number(raw) : 0;
    return Number.isFinite(num) && num >= 0 ? Math.floor(num) : 0;
  } catch {
    return 0;
  }
}

function loadTouchSensitivity(): number {
  try {
    const raw = window.localStorage.getItem(TOUCH_SENSITIVITY_STORAGE_KEY);
    const num = raw ? Number(raw) : 1.0;
    return Number.isFinite(num) && num >= 0.7 && num <= 1.6 ? num : 1.0;
  } catch {
    return 1.0;
  }
}

function loadEquippedBundleId(): string {
  try {
    const raw = window.localStorage.getItem(BUNDLE_STORAGE_KEY);
    if (raw) {
      return getBundleById(raw).id;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_BUNDLE_ID;
}

function loadOpponentBundleId(): string {
  try {
    const raw = window.localStorage.getItem(OPPONENT_BUNDLE_STORAGE_KEY);
    if (raw) {
      return getBundleById(raw).id;
    }
  } catch {
    // ignore storage errors
  }
  return getBundleById(DEFAULT_OPPONENT_BUNDLE_ID).id;
}

function loadDiscoveredEnemies(): EnemyKind[] {
  try {
    const raw = window.localStorage.getItem(BESTIARY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((k): k is EnemyKind => BESTIARY_ORDER.includes(k));
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function loadBestScore(): number {
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_STORAGE_KEY);
    const num = raw ? Number(raw) : 0;
    return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
  } catch {
    return 0;
  }
}

function loadUnlockedLevel(): number {
  try {
    const raw = window.localStorage.getItem(UNLOCKED_LEVEL_STORAGE_KEY);
    const num = raw ? Number(raw) : 1;
    return Number.isFinite(num) && num >= 1 ? Math.min(MAX_LEVEL, Math.floor(num)) : 1;
  } catch {
    return 1;
  }
}

function loadCurrentLevel(): number {
  const unlocked = loadUnlockedLevel();
  try {
    const raw = window.localStorage.getItem(CURRENT_LEVEL_STORAGE_KEY);
    const num = raw ? Number(raw) : unlocked;
    return Number.isFinite(num) && num >= 1 ? Math.min(unlocked, Math.floor(num)) : unlocked;
  } catch {
    return unlocked;
  }
}

function loadAchievementState(): AchievementSaveState {
  try {
    const raw = window.localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
    if (!raw) return DEFAULT_ACHIEVEMENT_STATE;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_ACHIEVEMENT_STATE;
    return {
      unlocked: parsed.unlocked && typeof parsed.unlocked === 'object' ? parsed.unlocked : {},
      stats: {
        ...DEFAULT_ACHIEVEMENT_STATE.stats,
        ...(parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : {}),
      },
    };
  } catch {
    return DEFAULT_ACHIEVEMENT_STATE;
  }
}

const INITIAL_HUD: HudSnapshot = {
  mode: 'SOLO',
  hp: 100,
  maxHp: 100,
  shield: 50,
  maxShield: 50,
  guardReadyRatio: 1,
  guardActive: false,
  spirit: 40,
  maxSpirit: 100,
  dashCharges: 2,
  maxDashCharges: 2,
  dashRechargeRatio: 0,
  overchargeTimer: 0,
  rapidFireTimer: 0,
  multishotTimer: 0,
  magnetTimer: 0,
  slowTimer: 0,
  speedBoostTimer: 0,
  score: 0,
  bestScore: 0,
  combo: 0,
  comboTimer: 0,
  scene: 1,
  braziersLit: 0,
  braziersTotal: 2,
  enemiesRemaining: 0,
  waveStage: 1,
  wavesTotal: 5,
  waveBannerText: '',
  waveBannerTimer: 0,
  powerLevel: 4,
  weaponMode: 'default',
  skills: {
    missile: { cooldown: 0, maxCooldown: 9, ready: true },
    surge: { cooldown: 0, maxCooldown: 12, ready: true },
    wave: { cooldown: 0, maxCooldown: 10, ready: true },
    lifeSurge: { cooldown: 0, maxCooldown: 14, ready: true },
  },
  portalOpen: false,
  bossActive: false,
  bossHp: 0,
  bossMaxHp: 1,
  bossPhase: 1,
  elapsedSeconds: 0,
  totalBraziersLitRun: 0,
  totalEnemiesDefeated: 0,
  bestCombo: 0,
  activeRelics: [],
  level: 1,
  maxLevel: TIER_LEVEL_SPAN,
  dangerTier: 1,
  tierNameEn: 'Standard',
  tierNameBn: 'সাধারণ',
  tierColor: '#FCD34D',
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [gameMode, setGameMode] = useState<GameMode>('SOLO');
  const [lang, setLang] = useState<Language>(loadSavedLanguage);
  const { version: i18nVersion } = useI18nSync(lang);
  const [muted, setMuted] = useState<boolean>(false);
  const [musicVolume, setMusicVolume] = useState<number>(loadMusicVolume);
  const [soundVolume, setSoundVolume] = useState<number>(loadSfxVolume);
  const [showBrief, setShowBrief] = useState<boolean>(false);
  const [briefInitialTab, setBriefInitialTab] = useState<'guide' | 'form'>('guide');
  const [showBestiary, setShowBestiary] = useState<boolean>(false);
  const [showAchievements, setShowAchievements] = useState<boolean>(false);
  const [showLevelSelect, setShowLevelSelect] = useState<boolean>(false);
  const [showBundles, setShowBundles] = useState<boolean>(false);
  const [showOnlineLobby, setShowOnlineLobby] = useState<boolean>(false);
  const [showGroupLobby, setShowGroupLobby] = useState<boolean>(false);
  const [showLanguagePicker, setShowLanguagePicker] = useState<boolean>(false);
  const [showSquadModal, setShowSquadModal] = useState<boolean>(false);
  const [showShopModal, setShowShopModal] = useState<boolean>(false);
  const [showTechModal, setShowTechModal] = useState<boolean>(false);
  const [showMenuModal, setShowMenuModal] = useState<boolean>(false);
  const [showQuestsModal, setShowQuestsModal] = useState<boolean>(false);
  const [showProfileModal, setShowProfileModal] = useState<boolean>(false);
  const [meta, setMeta] = useState<MetaProgressionState>(() => loadMetaState(loadEquippedBundleId()));
  const [activeModeTab, setActiveModeTab] = useState<HomeModeTab>('adventure');
  const [stageRewards, setStageRewards] = useState<RewardItem[]>([]);
  const [resumeCountdown, setResumeCountdown] = useState<number | null>(null);
  const [equippedBundleId, setEquippedBundleId] = useState<string>(loadEquippedBundleId);
  const [opponentBundleId, setOpponentBundleId] = useState<string>(loadOpponentBundleId);
  const [versusWinTarget, setVersusWinTarget] = useState<number>(loadWinTarget);
  const [onlineMatchCount, setOnlineMatchCount] = useState<number>(loadOnlineMatchCount);
  const [friendMatchWins, setFriendMatchWins] = useState<number>(loadFriendMatchWins);
  const [justWonFriendMatch, setJustWonFriendMatch] = useState<boolean>(false);
  const [touchSensitivity, setTouchSensitivity] = useState<number>(loadTouchSensitivity);
  const [touchResetKey, setTouchResetKey] = useState<number>(0);
  const [bundlePickerTarget, setBundlePickerTarget] = useState<'p1' | 'p2'>('p1');
  const [bestiaryFocus, setBestiaryFocus] = useState<EnemyKind | undefined>(undefined);
  const [discoveredEnemies, setDiscoveredEnemies] = useState<EnemyKind[]>(loadDiscoveredEnemies);
  const [activeDiscovery, setActiveDiscovery] = useState<EnemyKind | null>(null);
  const [achievementState, setAchievementState] = useState<AchievementSaveState>(loadAchievementState);
  const [activeAchievementToast, setActiveAchievementToast] = useState<AchievementId | null>(null);
  const [bestScore, setBestScore] = useState<number>(loadBestScore);
  const [unlockedLevel, setUnlockedLevel] = useState<number>(loadUnlockedLevel);
  const [selectedStartLevel, setSelectedStartLevel] = useState<number>(loadCurrentLevel);
  const [relicChoices, setRelicChoices] = useState<RelicDefinition[]>([]);
  const [selectedRelic, setSelectedRelic] = useState<RelicId | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(() => ({ ...INITIAL_HUD, bestScore: loadBestScore() }));
  const [nextLevel, setNextLevel] = useState<number>(2);

  // Real-time Online Multiplayer state
  const [playerProfile, setPlayerProfile] = useState<PlayerProfile>(() => multiplayerClient.getProfile());
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');
  const [onlinePlayers, setOnlinePlayers] = useState<OnlinePlayer[]>([]);
  const [invitedTargets, setInvitedTargets] = useState<Record<string, boolean>>({});
  const [incomingInvite, setIncomingInvite] = useState<IncomingInvite | null>(null);
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [activeRoomExpiresAt, setActiveRoomExpiresAt] = useState<number | null>(null);
  const [activeRoomSeriesMatches, setActiveRoomSeriesMatches] = useState<number>(onlineMatchCount);
  const [initialJoinCode, setInitialJoinCode] = useState<string>('');
  const [onlineNotice, setOnlineNotice] = useState<string | null>(null);
  const [lobbyMessages, setLobbyMessages] = useState<ChatMessage[]>([]);
  const [roomMessages, setRoomMessages] = useState<ChatMessage[]>([]);
  const [latestLobbyEmote, setLatestLobbyEmote] = useState<OnlineEmoteEvent | null>(null);
  const [latestRoomEmote, setLatestRoomEmote] = useState<OnlineEmoteEvent | null>(null);
  const [voiceState, setVoiceState] = useState<VoiceStateSnapshot>(INITIAL_VOICE_STATE);
  const [groupLobby, setGroupLobby] = useState<GroupLobbyState>(() => ({
    maxPlayers: 50,
    durationSec: 10,
    status: 'waiting',
    endsAt: null,
    serverNow: Date.now(),
    participants: [],
  }));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const playerIdRef = useRef<string>(multiplayerClient.getProfile().playerId);
  const langRef = useRef<Language>(lang);
  const selectedStartLevelRef = useRef<number>(selectedStartLevel);
  selectedStartLevelRef.current = selectedStartLevel;
  const equippedBundleIdRef = useRef<string>(equippedBundleId);
  equippedBundleIdRef.current = equippedBundleId;
  const gameStateRef = useRef<GameState>(gameState);
  const activeRoomCodeRef = useRef<string | null>(activeRoomCode);
  activeRoomCodeRef.current = activeRoomCode;
  const gameModeRef = useRef<GameMode>(gameMode);
  const activeVariantRef = useRef<StageVariant>('adventure');
  const resumeIntervalRef = useRef<number | null>(null);
  const onlineRoomRef = useRef<{ roomId: string; role: 1 | 2; p1Name: string; p2Name: string } | null>(null);
  const pendingAutoJoinCodeRef = useRef<string | null>(null);
  const showBestiaryRef = useRef<boolean>(showBestiary);
  const showBriefRef = useRef<boolean>(showBrief);
  const showAchievementsRef = useRef<boolean>(showAchievements);
  const showLevelSelectRef = useRef<boolean>(showLevelSelect);
  const showBundlesRef = useRef<boolean>(showBundles);
  const showOnlineLobbyRef = useRef<boolean>(showOnlineLobby);
  const showGroupLobbyRef = useRef<boolean>(showGroupLobby);
  const showLanguagePickerRef = useRef<boolean>(showLanguagePicker);
  const showSquadModalRef = useRef<boolean>(showSquadModal);
  const showShopModalRef = useRef<boolean>(showShopModal);
  const showTechModalRef = useRef<boolean>(showTechModal);
  const showMenuModalRef = useRef<boolean>(showMenuModal);
  const showQuestsModalRef = useRef<boolean>(showQuestsModal);
  const showProfileModalRef = useRef<boolean>(showProfileModal);
  const achievementStateRef = useRef<AchievementSaveState>(achievementState);
  const hudRef = useRef<HudSnapshot>(hud);
  const discoveryTimerRef = useRef<number | null>(null);
  const achievementToastTimerRef = useRef<number | null>(null);
  const lobbyEmoteTimerRef = useRef<number | null>(null);
  const roomEmoteTimerRef = useRef<number | null>(null);
  const pausedByBestiaryRef = useRef<boolean>(false);
  const pausedByBundlesRef = useRef<boolean>(false);

  const controlsActive =
    gameState === 'PLAYING' &&
    resumeCountdown === null &&
    !showBestiary &&
    !showBrief &&
    !showAchievements &&
    !showLevelSelect &&
    !showBundles &&
    !showOnlineLobby &&
    !showGroupLobby &&
    !showLanguagePicker &&
    !showSquadModal &&
    !showShopModal &&
    !showTechModal &&
    !showMenuModal &&
    !showQuestsModal &&
    !showProfileModal;

  useEffect(() => {
    gameStateRef.current = gameState;
    soundEngine.setAmbienceActive(controlsActive);
    if (!controlsActive) {
      engineRef.current?.clearAllInputs();
      setTouchResetKey((k) => k + 1);
    }
  }, [controlsActive, gameState]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    gameModeRef.current = gameMode;
  }, [gameMode]);

  useEffect(() => {
    showOnlineLobbyRef.current = showOnlineLobby;
  }, [showOnlineLobby]);

  useEffect(() => {
    showGroupLobbyRef.current = showGroupLobby;
  }, [showGroupLobby]);

  useEffect(() => {
    showLanguagePickerRef.current = showLanguagePicker;
  }, [showLanguagePicker]);

  useEffect(() => {
    showLevelSelectRef.current = showLevelSelect;
  }, [showLevelSelect]);

  useEffect(() => {
    showBundlesRef.current = showBundles;
  }, [showBundles]);

  useEffect(() => {
    showBestiaryRef.current = showBestiary;
  }, [showBestiary]);

  useEffect(() => {
    showBriefRef.current = showBrief;
  }, [showBrief]);

  useEffect(() => {
    showAchievementsRef.current = showAchievements;
  }, [showAchievements]);

  useEffect(() => {
    showSquadModalRef.current = showSquadModal;
  }, [showSquadModal]);

  useEffect(() => {
    showShopModalRef.current = showShopModal;
  }, [showShopModal]);

  useEffect(() => {
    showTechModalRef.current = showTechModal;
  }, [showTechModal]);

  useEffect(() => {
    showMenuModalRef.current = showMenuModal;
  }, [showMenuModal]);

  useEffect(() => {
    showQuestsModalRef.current = showQuestsModal;
  }, [showQuestsModal]);

  useEffect(() => {
    showProfileModalRef.current = showProfileModal;
  }, [showProfileModal]);

  useEffect(() => {
    saveLanguage(lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtlLanguage(lang) ? 'rtl' : 'ltr';
    document.title = t(lang, 'appTitle');
    engineRef.current?.setLanguage(lang);
  }, [lang, i18nVersion]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BUNDLE_STORAGE_KEY, equippedBundleId);
    } catch {
      // ignore storage errors
    }
    engineRef.current?.setEquippedBundle(equippedBundleId);
    setMeta((prevMeta) => {
      const sq = prevMeta.squads[prevMeta.activeSquadIdx];
      if (!sq || sq.mainBundleId === equippedBundleId) return prevMeta;
      return {
        ...prevMeta,
        squads: prevMeta.squads.map((s, i) =>
          i === prevMeta.activeSquadIdx ? { ...s, mainBundleId: equippedBundleId } : s
        ) as [SquadSlot, SquadSlot, SquadSlot, SquadSlot],
      };
    });
  }, [equippedBundleId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(OPPONENT_BUNDLE_STORAGE_KEY, opponentBundleId);
    } catch {
      // ignore storage errors
    }
    engineRef.current?.setOpponentBundle(opponentBundleId);
  }, [opponentBundleId]);

  useEffect(() => {
    const safe = Number.isFinite(versusWinTarget)
      ? Math.max(1, Math.min(999, Math.floor(versusWinTarget)))
      : 10;
    try {
      window.localStorage.setItem(WIN_TARGET_STORAGE_KEY, String(safe));
    } catch {
      // ignore storage errors
    }
    engineRef.current?.setVersusWinTarget(safe);
  }, [versusWinTarget]);

  useEffect(() => {
    const safe = Number.isFinite(onlineMatchCount)
      ? Math.max(1, Math.min(999, Math.floor(onlineMatchCount)))
      : 5;
    try {
      window.localStorage.setItem(ONLINE_MATCH_COUNT_STORAGE_KEY, String(safe));
    } catch {
      // ignore storage errors
    }
  }, [onlineMatchCount]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FRIEND_WINS_STORAGE_KEY, String(Math.max(0, Math.floor(friendMatchWins))));
    } catch {
      // ignore storage errors
    }
  }, [friendMatchWins]);

  useEffect(() => {
    const safe = Number.isFinite(touchSensitivity) ? Math.max(0.65, Math.min(1.6, touchSensitivity)) : 1.0;
    try {
      window.localStorage.setItem(TOUCH_SENSITIVITY_STORAGE_KEY, String(safe));
    } catch {
      // ignore storage errors
    }
    engineRef.current?.setTouchSensitivity(safe);
  }, [touchSensitivity]);

  useEffect(() => {
    const safe = Math.max(0, Math.min(1, Number.isFinite(musicVolume) ? musicVolume : 0.7));
    try {
      window.localStorage.setItem(MUSIC_VOLUME_STORAGE_KEY, String(safe));
    } catch {
      // ignore storage errors
    }
    soundEngine.setMusicVolume(safe);
  }, [musicVolume]);

  useEffect(() => {
    const safe = Math.max(0, Math.min(1, Number.isFinite(soundVolume) ? soundVolume : 0.85));
    try {
      window.localStorage.setItem(SFX_VOLUME_STORAGE_KEY, String(safe));
    } catch {
      // ignore storage errors
    }
    soundEngine.setSfxVolume(safe);
  }, [soundVolume]);

  useEffect(() => {
    saveMetaState(meta);
    const activeSquad = meta.squads[meta.activeSquadIdx];
    const techBonuses = computeTechBonusMultipliers(activeSquad, meta.techLevels);
    engineRef.current?.setSquadLoadout({
      leftDroneId: activeSquad.leftDroneId,
      rightDroneId: activeSquad.rightDroneId,
      damageMult: techBonuses.damageMult,
      bonusShield: techBonuses.bonusShield,
      bonusHp: techBonuses.bonusHp,
      dronePowerMult: techBonuses.dronePowerMult,
      cooldownMult: techBonuses.cooldownMult,
      critBonus: techBonuses.critBonus,
      powerLevel: techBonuses.powerLevel,
    });
  }, [meta]);

  // Connect WebSocket presence & online friend battle service once
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const roomParam = params.get('room');
      if (roomParam) {
        const cleaned = roomParam.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 10);
        if (/^[A-Z0-9]{4,10}$/.test(cleaned)) {
          pendingAutoJoinCodeRef.current = cleaned;
          setInitialJoinCode(cleaned);
          setShowOnlineLobby(true);
          setOnlineNotice(t(langRef.current, 'onlineJoiningRoomNotice', { code: cleaned }));
        }
        params.delete('room');
        const nextQuery = params.toString();
        const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // ignore URL parsing issues
    }

    const unsubscribeVoice = voiceChatManager.subscribe(setVoiceState);

    multiplayerClient.setCallbacks({
      onStatusChange: (status) => setConnectionStatus(status),
      onWelcome: (profile) => {
        playerIdRef.current = profile.playerId;
        setPlayerProfile(profile);
        if (pendingAutoJoinCodeRef.current) {
          const codeToJoin = pendingAutoJoinCodeRef.current;
          pendingAutoJoinCodeRef.current = null;
          multiplayerClient.joinRoomCode(codeToJoin);
        }
      },
      onPresenceList: (players) => setOnlinePlayers(players),
      onInviteSent: ({ targetId, targetName }) => {
        setInvitedTargets((prev) => ({ ...prev, [targetId]: true }));
        setOnlineNotice(t(langRef.current, 'onlineInviteSentNotice', { name: targetName }));
      },
      onInviteReceived: (invite) => {
        soundEngine.playDiscoveryChime();
        setIncomingInvite(invite);
      },
      onInviteDeclined: ({ targetName }) => {
        setInvitedTargets({});
        setOnlineNotice(t(langRef.current, 'onlineInviteDeclinedNotice', { name: targetName }));
      },
      onInviteError: (message) => {
        setInvitedTargets({});
        setOnlineNotice(localizeServerMessage(message, langRef.current));
      },
      onRoomCreated: ({ code, createdAt, expiresAt, seriesMatches }) => {
        const validUntil =
          typeof expiresAt === 'number' && Number.isFinite(expiresAt)
            ? expiresAt
            : createdAt + 3_600_000;
        const resolvedSeries =
          typeof seriesMatches === 'number' && Number.isFinite(seriesMatches)
            ? Math.max(1, Math.min(999, Math.floor(seriesMatches)))
            : onlineMatchCount;
        const isNewRoom = activeRoomCodeRef.current !== code;
        activeRoomCodeRef.current = code;
        setActiveRoomCode(code);
        setActiveRoomExpiresAt(validUntil);
        setActiveRoomSeriesMatches(resolvedSeries);
        setOnlineNotice(
          t(langRef.current, 'onlineRoomReadyNotice', {
            code,
            n: td(resolvedSeries, langRef.current),
          })
        );
        if (isNewRoom) {
          try {
            const link = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(code)}`;
            void navigator.clipboard?.writeText(link).catch(() => {});
          } catch {
            // ignore clipboard denial
          }
        }
      },
      onRoomCancelled: () => {
        activeRoomCodeRef.current = null;
        setActiveRoomCode(null);
        setActiveRoomExpiresAt(null);
        setOnlineNotice(null);
      },
      onRoomError: (message) => {
        setOnlineNotice(localizeServerMessage(message, langRef.current));
        setShowOnlineLobby(true);
      },
      onRoomJoined: ({ roomId, role, p1Name, p2Name, state }) => {
        soundEngine.unlock();
        const isSameLiveRoom =
          onlineRoomRef.current?.roomId === roomId && gameModeRef.current === 'ONLINE_VERSUS';
        onlineRoomRef.current = { roomId, role, p1Name, p2Name };
        setActiveRoomCode(null);
        setActiveRoomExpiresAt(null);
        setInitialJoinCode('');
        setIncomingInvite(null);
        setInvitedTargets({});
        setOnlineNotice(null);
        setJustWonFriendMatch(false);
        if (!isSameLiveRoom) {
          setRoomMessages([]);
        }
        setShowOnlineLobby(false);
        setShowGroupLobby(false);
        setShowBrief(false);
        setShowBestiary(false);
        setShowAchievements(false);
        setShowLevelSelect(false);
        setShowBundles(false);
        setActiveDiscovery(null);
        setGameMode('ONLINE_VERSUS');
        setGameState('PLAYING');
        if (isSameLiveRoom) {
          engineRef.current?.applyOnlineRoomState(state, true);
        } else {
          engineRef.current?.startOnlineVersusMatch(roomId, role, p1Name, p2Name, state);
          void voiceChatManager.start(roomId, role);
        }
      },
      onRoomState: (state) => {
        engineRef.current?.applyOnlineRoomState(state, false);
      },
      onRematchStart: (state) => {
        const room = onlineRoomRef.current;
        if (!room) return;
        soundEngine.unlock();
        setJustWonFriendMatch(false);
        setGameMode('ONLINE_VERSUS');
        setGameState('PLAYING');
        engineRef.current?.startOnlineVersusMatch(
          room.roomId,
          room.role,
          state.p1Name,
          state.p2Name,
          state
        );
      },
      onOpponentLeft: ({ leaverName }) => {
        onlineRoomRef.current = null;
        voiceChatManager.stop();
        setRoomMessages([]);
        if (gameModeRef.current === 'ONLINE_VERSUS') {
          engineRef.current?.setPaused(true);
          setGameMode('SOLO');
          setGameState('TITLE_MENU');
          setShowOnlineLobby(true);
          setOnlineNotice(t(langRef.current, 'onlineOpponentLeftNotice', { name: leaverName }));
        }
      },
      onChatHistory: (scope, messages) => {
        if (scope === 'room') {
          setRoomMessages(messages.slice(-40));
        } else {
          setLobbyMessages(messages.slice(-40));
        }
      },
      onChatMessage: (message) => {
        if (message.scope === 'room') {
          setRoomMessages((prev) =>
            prev.some((m) => m.id === message.id) ? prev : [...prev.slice(-59), message]
          );
        } else {
          setLobbyMessages((prev) =>
            prev.some((m) => m.id === message.id) ? prev : [...prev.slice(-59), message]
          );
        }
      },
      onChatDelete: ({ scope, messageId }) => {
        const removeDeleted = (prev: ChatMessage[]) =>
          prev.filter((m) => m.id !== messageId);
        if (scope === 'room') {
          setRoomMessages(removeDeleted);
        } else {
          setLobbyMessages(removeDeleted);
        }
      },
      onChatEdit: ({ scope, messageId, text, edited }) => {
        const applyEdit = (prev: ChatMessage[]) =>
          prev.map((m) =>
            m.id === messageId ? { ...m, text, edited } : m
          );
        if (scope === 'room') {
          setRoomMessages(applyEdit);
        } else {
          setLobbyMessages(applyEdit);
        }
      },
      onEmoteEvent: (event) => {
        if (event.scope === 'room') {
          setLatestRoomEmote(event);
          if (roomEmoteTimerRef.current !== null) {
            window.clearTimeout(roomEmoteTimerRef.current);
          }
          roomEmoteTimerRef.current = window.setTimeout(() => {
            setLatestRoomEmote(null);
            roomEmoteTimerRef.current = null;
          }, 3400);
          if (event.senderId !== playerIdRef.current) {
            const targetRole: 1 | 2 =
              event.role ?? (onlineRoomRef.current?.role === 1 ? 2 : 1);
            engineRef.current?.triggerEmote(targetRole, event.emoteId, true);
          }
        } else {
          setLatestLobbyEmote(event);
          if (lobbyEmoteTimerRef.current !== null) {
            window.clearTimeout(lobbyEmoteTimerRef.current);
          }
          lobbyEmoteTimerRef.current = window.setTimeout(() => {
            setLatestLobbyEmote(null);
            lobbyEmoteTimerRef.current = null;
          }, 3400);
          if (event.senderId !== playerIdRef.current && showOnlineLobbyRef.current) {
            soundEngine.playEmote(event.emoteId);
          }
        }
      },
      onRtcSignal: (signal) => {
        voiceChatManager.handleRtcSignal(signal);
      },
      onPeerVoiceState: (voice) => {
        voiceChatManager.handlePeerVoiceState(voice);
      },
      onGroupLobbyState: (lobby) => {
        setGroupLobby(lobby);
      },
      onGroupLobbyLaunchSolo: ({ groupSize }) => {
        soundEngine.unlock();
        if (resumeIntervalRef.current !== null) {
          window.clearInterval(resumeIntervalRef.current);
          resumeIntervalRef.current = null;
        }
        setResumeCountdown(null);
        setShowOnlineLobby(false);
        setShowGroupLobby(false);
        setShowBrief(false);
        setShowBestiary(false);
        setShowAchievements(false);
        setShowLevelSelect(false);
        setShowBundles(false);
        setShowSquadModal(false);
        setShowShopModal(false);
        setShowTechModal(false);
        setShowMenuModal(false);
        setShowQuestsModal(false);
        setShowProfileModal(false);
        setActiveDiscovery(null);
        setOnlineNotice(
          t(langRef.current, 'groupLobbyAutoLaunchedNotice', {
            count: td(groupSize, langRef.current),
          })
        );
        activeVariantRef.current = 'group_50';
        setGameMode('SOLO');
        setGameState('PLAYING');
        engineRef.current?.startNewRun(1, 'group_50');
      },
    });
    multiplayerClient.connect();
    return () => {
      if (lobbyEmoteTimerRef.current !== null) {
        window.clearTimeout(lobbyEmoteTimerRef.current);
      }
      if (roomEmoteTimerRef.current !== null) {
        window.clearTimeout(roomEmoteTimerRef.current);
      }
      unsubscribeVoice();
      voiceChatManager.stop();
      multiplayerClient.disconnect();
    };
  }, []);

  useEffect(() => {
    hudRef.current = hud;
    if (hud.bestScore > bestScore) {
      setBestScore(hud.bestScore);
    }
  }, [hud, bestScore]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(bestScore));
    } catch {
      // ignore storage errors
    }
    engineRef.current?.setBestScore(bestScore);
  }, [bestScore]);

  useEffect(() => {
    try {
      window.localStorage.setItem(UNLOCKED_LEVEL_STORAGE_KEY, String(unlockedLevel));
    } catch {
      // ignore storage errors
    }
  }, [unlockedLevel]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CURRENT_LEVEL_STORAGE_KEY, String(selectedStartLevel));
    } catch {
      // ignore storage errors
    }
  }, [selectedStartLevel]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BESTIARY_STORAGE_KEY, JSON.stringify(discoveredEnemies));
    } catch {
      // ignore storage errors
    }
    engineRef.current?.setDiscoveredKinds(discoveredEnemies);
  }, [discoveredEnemies]);

  const showAchievementToast = useCallback((id: AchievementId) => {
    soundEngine.playDiscoveryChime();
    setActiveAchievementToast(id);
    if (achievementToastTimerRef.current !== null) {
      window.clearTimeout(achievementToastTimerRef.current);
    }
    achievementToastTimerRef.current = window.setTimeout(() => {
      setActiveAchievementToast((curr) => (curr === id ? null : curr));
    }, 4500);
  }, []);

  useEffect(() => {
    achievementStateRef.current = achievementState;
    try {
      window.localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(achievementState));
    } catch {
      // ignore storage errors
    }
  }, [achievementState]);

  useEffect(() => {
    if (discoveredEnemies.length < BESTIARY_ORDER.length) return;
    if (achievementStateRef.current.unlocked.bestiary_completionist) return;
    const nextState: AchievementSaveState = {
      ...achievementStateRef.current,
      unlocked: {
        ...achievementStateRef.current.unlocked,
        bestiary_completionist: new Date().toISOString(),
      },
    };
    achievementStateRef.current = nextState;
    setAchievementState(nextState);
    showAchievementToast('bestiary_completionist');
  }, [discoveredEnemies.length, showAchievementToast]);

  const toggleMute = useCallback(() => {
    soundEngine.unlock();
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleSelectLang = useCallback((nextLang: Language) => {
    setLang(normalizeLanguageCode(nextLang));
  }, []);

  const closeTitleOverlays = useCallback((keepOnlineLobby: boolean = false) => {
    setShowBrief(false);
    setShowBestiary(false);
    setShowAchievements(false);
    setShowLevelSelect(false);
    setShowBundles(false);
    setShowSquadModal(false);
    setShowShopModal(false);
    setShowTechModal(false);
    setShowMenuModal(false);
    setShowQuestsModal(false);
    setShowProfileModal(false);
    setShowGroupLobby(false);
    if (!keepOnlineLobby) {
      setShowOnlineLobby(false);
    }
  }, []);

  const openBestiary = useCallback((focusKind?: EnemyKind) => {
    if (focusKind) setBestiaryFocus(focusKind);
    setActiveDiscovery(null);
    closeTitleOverlays();
    if (gameStateRef.current === 'PLAYING') {
      engineRef.current?.setPaused(true);
      pausedByBestiaryRef.current = true;
    } else {
      pausedByBestiaryRef.current = false;
    }
    setShowBestiary(true);
  }, [closeTitleOverlays]);

  const closeBestiary = useCallback(() => {
    setShowBestiary(false);
    if (pausedByBestiaryRef.current && gameStateRef.current === 'PLAYING') {
      engineRef.current?.setPaused(false);
      setTouchResetKey((k) => k + 1);
    }
    pausedByBestiaryRef.current = false;
  }, []);

  const openBundleSelector = useCallback(
    (target: 'p1' | 'p2' = 'p1', keepOnlineLobby: boolean = false) => {
      closeTitleOverlays(keepOnlineLobby);
      if (gameStateRef.current === 'PLAYING' && gameModeRef.current !== 'ONLINE_VERSUS') {
        engineRef.current?.setPaused(true);
        pausedByBundlesRef.current = true;
      } else {
        pausedByBundlesRef.current = false;
      }
      setBundlePickerTarget(target);
      setShowBundles(true);
    },
    [closeTitleOverlays]
  );

  const closeBundleSelector = useCallback(() => {
    setShowBundles(false);
    if (pausedByBundlesRef.current && gameStateRef.current === 'PLAYING') {
      engineRef.current?.setPaused(false);
      setTouchResetKey((k) => k + 1);
    }
    pausedByBundlesRef.current = false;
  }, []);

  const handleResetBestiary = useCallback(() => {
    setDiscoveredEnemies([]);
    setActiveDiscovery(null);
    engineRef.current?.setDiscoveredKinds([]);
  }, []);

  const handleResetAchievements = useCallback(() => {
    achievementStateRef.current = DEFAULT_ACHIEVEMENT_STATE;
    setAchievementState(DEFAULT_ACHIEVEMENT_STATE);
    setActiveAchievementToast(null);
  }, []);

  const handleAchievementEvent = useCallback(
    (event: AchievementEvent) => {
      if (event.type === 'enemy_defeated') {
        setMeta((prevMeta) => ({
          ...prevMeta,
          totalKills: prevMeta.totalKills + 1,
          quests: prevMeta.quests.map((q) =>
            q.id === 'q_defeat_30' ? { ...q, progress: q.progress + 1 } : q
          ),
        }));
        return;
      }
      if (event.type === 'skill_used') {
        setMeta((prevMeta) => ({
          ...prevMeta,
          quests: prevMeta.quests.map((q) =>
            q.id === 'q_skill_5' ? { ...q, progress: q.progress + 1 } : q
          ),
        }));
        return;
      }

      const prev = achievementStateRef.current;
      const nextUnlocked = { ...prev.unlocked };
      const nextStats = { ...prev.stats };
      const nowIso = new Date().toISOString();
      const newlyUnlocked: AchievementId[] = [];

      const tryUnlock = (id: AchievementId) => {
        if (!nextUnlocked[id]) {
          nextUnlocked[id] = nowIso;
          newlyUnlocked.push(id);
        }
      };

      switch (event.type) {
        case 'level_cleared':
          nextStats.levelsCleared += 1;
          nextStats.fastestClearSec =
            nextStats.fastestClearSec === null
              ? event.durationSeconds
              : Math.min(nextStats.fastestClearSec, event.durationSeconds);
          tryUnlock('first_spark');
          if (event.hpLost === 0) {
            nextStats.perfectClears += 1;
            tryUnlock('perfect_clear');
          }
          if (event.durationSeconds <= 45) {
            tryUnlock('quick_finisher');
          }
          setMeta((prevMeta) => ({
            ...prevMeta,
            quests: prevMeta.quests.map((q) =>
              q.id === 'q_clear_2' ? { ...q, progress: q.progress + 1 } : q
            ),
          }));
          break;
        case 'boss_defeated':
          nextStats.bossesDefeated += 1;
          tryUnlock('boss_vanquisher');
          setMeta((prevMeta) => ({
            ...prevMeta,
            totalBossesDefeated: prevMeta.totalBossesDefeated + 1,
          }));
          break;
        case 'combo':
          nextStats.bestCombo = Math.max(nextStats.bestCombo, event.combo);
          if (event.combo >= 15) {
            tryUnlock('combo_15');
          }
          break;
        case 'brazier_lit':
          nextStats.braziersLit += 1;
          if (nextStats.braziersLit >= 25) {
            tryUnlock('flame_keeper');
          }
          break;
        case 'guard_block':
          nextStats.guardBlocks += 1;
          if (nextStats.guardBlocks >= 5) {
            tryUnlock('shield_defender');
          }
          break;
      }

      const nextState: AchievementSaveState = {
        unlocked: nextUnlocked,
        stats: nextStats,
      };
      achievementStateRef.current = nextState;
      setAchievementState(nextState);

      if (newlyUnlocked.length > 0) {
        showAchievementToast(newlyUnlocked[0]);
      }
    },
    [showAchievementToast]
  );

  // Global 'M' (mute) and 'B' (bestiary) shortcuts (disabled while typing in inputs)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl &&
        (targetEl.tagName === 'INPUT' ||
          targetEl.tagName === 'TEXTAREA' ||
          targetEl.tagName === 'SELECT' ||
          targetEl.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'KeyM') {
        toggleMute();
      } else if (e.code === 'KeyB') {
        if (showBestiary) {
          closeBestiary();
        } else {
          openBestiary();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleMute, showBestiary, openBestiary, closeBestiary]);

  // Mount isolated Canvas engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(canvas, {
      onHudUpdate: (snapshot) => {
        hudRef.current = snapshot;
        setHud(snapshot);
      },
      onLevelCleared: (upcomingLevel) => {
        const clampedNext = Math.min(MAX_LEVEL, upcomingLevel);
        const clearedStage = Math.max(1, upcomingLevel - 1);
        const isBossClear = clearedStage % 10 === 0;
        const rewards = generateStageVictoryRewards(
          clearedStage,
          hudRef.current.score,
          activeVariantRef.current,
          isBossClear
        );

        setStageRewards(rewards);
        setMeta((prevMeta) => {
          let addCoins = 0;
          let addGems = 0;
          let addStones = 0;
          let addHero = 0;
          let addDrone = 0;
          rewards.forEach((r) => {
            if (r.kind === 'coins') addCoins += r.amount;
            else if (r.kind === 'gems') addGems += r.amount;
            else if (r.kind === 'evo_stones') addStones += r.amount;
            else if (r.kind === 'hero_card') addHero += r.amount;
            else if (r.kind === 'drone_card') addDrone += r.amount;
          });
          return {
            ...prevMeta,
            coins: prevMeta.coins + addCoins,
            gems: prevMeta.gems + addGems,
            evoStones: prevMeta.evoStones + addStones,
            heroCards: prevMeta.heroCards + addHero,
            droneCards: prevMeta.droneCards + addDrone,
            victories: prevMeta.victories + 1,
          };
        });

        const isGroup50 = activeVariantRef.current === 'group_50';
        if (isGroup50) {
          setActiveDiscovery(null);
          engine.setPaused(true);
          engine.triggerFireworksCelebration(7.0, 'grand');
          soundEngine.playVictoryFanfare();
          setGameState('VICTORY');
          return;
        }

        setUnlockedLevel((prev) => Math.max(prev, clampedNext));
        setSelectedStartLevel(clampedNext);
        setNextLevel(clampedNext);

        const offerRelic = clampedNext === 2 || (clampedNext - 1) % 10 === 0;
        const choices = offerRelic ? pickRandomRelics(hudRef.current.activeRelics, 3) : [];
        setRelicChoices(choices);
        setSelectedRelic(choices[0]?.id ?? null);
        setActiveDiscovery(null);
        engine.setPaused(true);
        engine.triggerFireworksCelebration(5.5, isBossClear ? 'grand' : 'round');
        soundEngine.playVictoryFanfare();
        setGameState('SCENE_TRANSITION');
      },
      onVictory: (finalSnapshot) => {
        setHud(finalSnapshot);
        setBestScore((prev) => Math.max(prev, finalSnapshot.score));
        setUnlockedLevel(MAX_LEVEL);
        setActiveDiscovery(null);
        const finalRewards = generateStageVictoryRewards(
          finalSnapshot.level,
          finalSnapshot.score,
          activeVariantRef.current,
          true
        );
        setStageRewards(finalRewards);
        setMeta((prevMeta) => ({
          ...prevMeta,
          coins: prevMeta.coins + finalRewards.filter((r) => r.kind === 'coins').reduce((s, r) => s + r.amount, 0),
          gems: prevMeta.gems + finalRewards.filter((r) => r.kind === 'gems').reduce((s, r) => s + r.amount, 0),
          evoStones: prevMeta.evoStones + finalRewards.filter((r) => r.kind === 'evo_stones').reduce((s, r) => s + r.amount, 0),
          victories: prevMeta.victories + 1,
        }));
        engine.setPaused(true);
        engine.triggerFireworksCelebration(7.5, 'grand');
        soundEngine.playVictoryFanfare();
        setGameState('VICTORY');
      },
      onGameOver: (finalSnapshot) => {
        setHud(finalSnapshot);
        setBestScore((prev) => Math.max(prev, finalSnapshot.score));
        setActiveDiscovery(null);
        setGameState('GAME_OVER');
      },
      onVersusMatchOver: (finalSnapshot) => {
        setHud(finalSnapshot);
        setActiveDiscovery(null);
        const vs = finalSnapshot.versus;
        const wonLocally =
          vs?.online
            ? vs.online.myRole === vs.winner
            : Boolean(vs && vs.winner === 1);
        if (wonLocally) {
          setFriendMatchWins((prev) => prev + 1);
          setJustWonFriendMatch(true);
        } else {
          setJustWonFriendMatch(false);
        }
        setGameState('VERSUS_OVER');
      },
      onOnlineInput: (input) => {
        multiplayerClient.sendBattleInput(input);
      },
      onPauseRequest: () => {
        if (showLanguagePickerRef.current) {
          setShowLanguagePicker(false);
          return;
        }
        if (showBundlesRef.current) {
          closeBundleSelector();
          return;
        }
        if (showOnlineLobbyRef.current) {
          setShowOnlineLobby(false);
          return;
        }
        if (showGroupLobbyRef.current) {
          setShowGroupLobby(false);
          return;
        }
        if (showLevelSelectRef.current) {
          setShowLevelSelect(false);
          return;
        }
        if (showSquadModalRef.current) {
          setShowSquadModal(false);
          return;
        }
        if (showShopModalRef.current) {
          setShowShopModal(false);
          return;
        }
        if (showTechModalRef.current) {
          setShowTechModal(false);
          return;
        }
        if (showMenuModalRef.current) {
          setShowMenuModal(false);
          return;
        }
        if (showQuestsModalRef.current) {
          setShowQuestsModal(false);
          return;
        }
        if (showProfileModalRef.current) {
          setShowProfileModal(false);
          return;
        }
        if (showAchievementsRef.current) {
          setShowAchievements(false);
          return;
        }
        if (showBestiaryRef.current) {
          closeBestiary();
          return;
        }
        if (showBriefRef.current) {
          setShowBrief(false);
          return;
        }
        if (gameStateRef.current === 'PLAYING') {
          engine.setPaused(true);
          setTouchResetKey((k) => k + 1);
          setGameState('PAUSED');
        } else if (gameStateRef.current === 'PAUSED') {
          engine.setPaused(false);
          setTouchResetKey((k) => k + 1);
          setGameState('PLAYING');
        }
      },
      onEnemyFirstInteraction: (kind) => {
        setDiscoveredEnemies((prev) => (prev.includes(kind) ? prev : [...prev, kind]));
        setActiveDiscovery(kind);
        if (discoveryTimerRef.current !== null) {
          window.clearTimeout(discoveryTimerRef.current);
        }
        discoveryTimerRef.current = window.setTimeout(() => {
          setActiveDiscovery((curr) => (curr === kind ? null : curr));
        }, 9000);
      },
      onAchievementEvent: handleAchievementEvent,
    });

    engine.setLanguage(lang);
    engine.setDiscoveredKinds(discoveredEnemies);
    engine.setBestScore(bestScore);
    engine.setEquippedBundle(equippedBundleId);
    engine.setOpponentBundle(opponentBundleId);
    engine.setVersusWinTarget(versusWinTarget);
    engine.setTouchSensitivity(touchSensitivity);
    const activeSquad = meta.squads[meta.activeSquadIdx];
    const techBonuses = computeTechBonusMultipliers(activeSquad, meta.techLevels);
    engine.setSquadLoadout({
      leftDroneId: activeSquad.leftDroneId,
      rightDroneId: activeSquad.rightDroneId,
      damageMult: techBonuses.damageMult,
      bonusShield: techBonuses.bonusShield,
      bonusHp: techBonuses.bonusHp,
      dronePowerMult: techBonuses.dronePowerMult,
      cooldownMult: techBonuses.cooldownMult,
      critBonus: techBonuses.critBonus,
      powerLevel: techBonuses.powerLevel,
    });
    soundEngine.setMusicVolume(musicVolume);
    soundEngine.setSfxVolume(soundVolume);
    engineRef.current = engine;

    return () => {
      if (discoveryTimerRef.current !== null) {
        window.clearTimeout(discoveryTimerRef.current);
      }
      if (achievementToastTimerRef.current !== null) {
        window.clearTimeout(achievementToastTimerRef.current);
      }
      if (resumeIntervalRef.current !== null) {
        window.clearInterval(resumeIntervalRef.current);
      }
      engine.destroy();
      engineRef.current = null;
      soundEngine.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStartGame = useCallback(
    (startLevel: number = 1, variant?: StageVariant) => {
      soundEngine.unlock();
      if (resumeIntervalRef.current !== null) {
        window.clearInterval(resumeIntervalRef.current);
        resumeIntervalRef.current = null;
      }
      setResumeCountdown(null);
      const safeLevel = Math.max(1, Math.min(unlockedLevel, Math.floor(startLevel)));
      const resolvedVariant: StageVariant = variant ?? 'adventure';
      activeVariantRef.current = resolvedVariant;
      setGameMode('SOLO');
      if (resolvedVariant !== 'group_50') {
        setSelectedStartLevel(safeLevel);
      }
      setMeta((prevMeta) => ({ ...prevMeta, matchesPlayed: prevMeta.matchesPlayed + 1 }));
      setShowBrief(false);
      setShowBestiary(false);
      setShowAchievements(false);
      setShowLevelSelect(false);
      setShowBundles(false);
      setShowSquadModal(false);
      setShowShopModal(false);
      setShowTechModal(false);
      setShowMenuModal(false);
      setShowQuestsModal(false);
      setShowProfileModal(false);
      pausedByBundlesRef.current = false;
      setGameState('PLAYING');
      engineRef.current?.startNewRun(resolvedVariant === 'group_50' ? 1 : safeLevel, resolvedVariant);
    },
    [unlockedLevel]
  );

  const handleStartVersus = useCallback(() => {
    soundEngine.unlock();
    if (resumeIntervalRef.current !== null) {
      window.clearInterval(resumeIntervalRef.current);
      resumeIntervalRef.current = null;
    }
    setResumeCountdown(null);
    setJustWonFriendMatch(false);
    setGameMode('VERSUS');
    setMeta((prevMeta) => ({ ...prevMeta, matchesPlayed: prevMeta.matchesPlayed + 1 }));
    setShowBrief(false);
    setShowBestiary(false);
    setShowAchievements(false);
    setShowLevelSelect(false);
    setShowBundles(false);
    setShowSquadModal(false);
    setShowShopModal(false);
    setShowTechModal(false);
    setShowMenuModal(false);
    setShowQuestsModal(false);
    setShowProfileModal(false);
    pausedByBundlesRef.current = false;
    setActiveDiscovery(null);
    setGameState('PLAYING');
    engineRef.current?.startVersusMatch(true);
  }, []);

  const handleRematchVersus = useCallback(() => {
    soundEngine.unlock();
    if (gameModeRef.current === 'ONLINE_VERSUS') {
      multiplayerClient.requestRematch();
      return;
    }
    setJustWonFriendMatch(false);
    setGameMode('VERSUS');
    setShowBrief(false);
    setGameState('PLAYING');
    engineRef.current?.startVersusMatch(false);
  }, []);

  const handleResume = useCallback(() => {
    setShowBrief(false);
    setShowLevelSelect(false);
    setTouchResetKey((k) => k + 1);
    if (resumeIntervalRef.current !== null) {
      window.clearInterval(resumeIntervalRef.current);
      resumeIntervalRef.current = null;
    }
    if (gameModeRef.current === 'ONLINE_VERSUS') {
      setResumeCountdown(null);
      engineRef.current?.setPaused(false);
      setGameState('PLAYING');
      return;
    }
    setGameState('PLAYING');
    setResumeCountdown(3);
    let current = 3;
    resumeIntervalRef.current = window.setInterval(() => {
      current -= 1;
      if (current <= 0) {
        if (resumeIntervalRef.current !== null) {
          window.clearInterval(resumeIntervalRef.current);
          resumeIntervalRef.current = null;
        }
        setResumeCountdown(null);
        engineRef.current?.setPaused(false);
      } else {
        setResumeCountdown(current);
      }
    }, 750);
  }, []);

  const handlePause = useCallback(() => {
    if (gameStateRef.current === 'PLAYING') {
      if (resumeIntervalRef.current !== null) {
        window.clearInterval(resumeIntervalRef.current);
        resumeIntervalRef.current = null;
      }
      setResumeCountdown(null);
      engineRef.current?.setPaused(true);
      setTouchResetKey((k) => k + 1);
      setGameState('PAUSED');
    }
  }, []);

  const handleContinueLevel = useCallback(() => {
    soundEngine.unlock();
    engineRef.current?.stopFireworksCelebration();
    engineRef.current?.setPaused(false);
    if (selectedRelic) {
      engineRef.current?.applyRelic(selectedRelic);
    }
    engineRef.current?.advanceToNextLevelSeamless(nextLevel);
    setGameState('PLAYING');
  }, [nextLevel, selectedRelic]);

  const handleRetryLevel = useCallback(() => {
    soundEngine.unlock();
    if (resumeIntervalRef.current !== null) {
      window.clearInterval(resumeIntervalRef.current);
      resumeIntervalRef.current = null;
    }
    setResumeCountdown(null);
    setShowBrief(false);
    setShowLevelSelect(false);
    if (gameMode === 'VERSUS') {
      engineRef.current?.startVersusMatch(false);
    } else {
      engineRef.current?.retryCurrentLevel();
    }
    setGameState('PLAYING');
  }, [gameMode]);

  const handleSelectLevelFromModal = useCallback(
    (level: number) => {
      if (!Number.isFinite(level) || level < 1 || level > unlockedLevel) {
        return;
      }
      const safeLevel = Math.max(1, Math.min(unlockedLevel, Math.floor(level)));
      setSelectedStartLevel(safeLevel);
      setShowLevelSelect(false);
      setShowBrief(false);
      setShowBestiary(false);
      setShowAchievements(false);
      setActiveDiscovery(null);

      if (gameStateRef.current === 'TITLE_MENU') {
        const chosenVariant: StageVariant =
          activeModeTab === 'hunter'
            ? 'hunter'
            : activeModeTab === 'titan_boss'
            ? 'titan_boss'
            : activeModeTab === 'quick_play'
            ? 'quick_play'
            : 'adventure';
        handleStartGame(safeLevel, chosenVariant);
      } else {
        soundEngine.unlock();
        setGameState('PLAYING');
        engineRef.current?.jumpToLevel(
          safeLevel,
          t(lang, 'levelN', { n: formatNumber(safeLevel, lang) })
        );
      }
    },
    [activeModeTab, handleStartGame, lang, unlockedLevel]
  );

  const handleReturnTitle = useCallback(() => {
    if (resumeIntervalRef.current !== null) {
      window.clearInterval(resumeIntervalRef.current);
      resumeIntervalRef.current = null;
    }
    setResumeCountdown(null);
    setShowLevelSelect(false);
    setShowBrief(false);
    if (gameModeRef.current === 'ONLINE_VERSUS') {
      onlineRoomRef.current = null;
      voiceChatManager.stop();
      setRoomMessages([]);
      setLatestRoomEmote(null);
      multiplayerClient.leaveBattle();
    }
    engineRef.current?.stopFireworksCelebration();
    engineRef.current?.setPaused(true);
    setJustWonFriendMatch(false);
    setGameMode('SOLO');
    setGameState('TITLE_MENU');
  }, []);

  const handleSelectMainBundle = useCallback((bundleId: string) => {
    setEquippedBundleId(bundleId);
    setMeta((prevMeta) => ({
      ...prevMeta,
      squads: prevMeta.squads.map((sq, i) =>
        i === prevMeta.activeSquadIdx ? { ...sq, mainBundleId: bundleId } : sq
      ) as [SquadSlot, SquadSlot, SquadSlot, SquadSlot],
    }));
  }, []);

  const handleSelectSquadSlot = useCallback((idx: 0 | 1 | 2 | 3) => {
    const targetSquad = meta.squads[idx];
    if (targetSquad) {
      setEquippedBundleId(targetSquad.mainBundleId);
    }
    setMeta((prevMeta) => ({
      ...prevMeta,
      activeSquadIdx: idx,
    }));
  }, [meta.squads]);

  const handleSelectDrone = useCallback((side: 'left' | 'right', droneId: string) => {
    setMeta((prevMeta) => ({
      ...prevMeta,
      squads: prevMeta.squads.map((sq, i) =>
        i === prevMeta.activeSquadIdx
          ? side === 'left'
            ? { ...sq, leftDroneId: droneId }
            : { ...sq, rightDroneId: droneId }
          : sq
      ) as [SquadSlot, SquadSlot, SquadSlot, SquadSlot],
    }));
  }, []);

  const handleUpgradeSquadDrones = useCallback(() => {
    setMeta((prevMeta) => {
      const sq = prevMeta.squads[prevMeta.activeSquadIdx];
      if (!sq || sq.droneLevel >= 30) return prevMeta;
      const upgradeCoins = 300 + sq.droneLevel * 220;
      const upgradeCards = 1 + Math.floor(sq.droneLevel / 2);
      if (prevMeta.coins < upgradeCoins || prevMeta.droneCards < upgradeCards) {
        return prevMeta;
      }
      soundEngine.playDiscoveryChime();
      return {
        ...prevMeta,
        coins: prevMeta.coins - upgradeCoins,
        droneCards: prevMeta.droneCards - upgradeCards,
        squads: prevMeta.squads.map((s, i) =>
          i === prevMeta.activeSquadIdx ? { ...s, droneLevel: s.droneLevel + 1 } : s
        ) as [SquadSlot, SquadSlot, SquadSlot, SquadSlot],
      };
    });
  }, []);

  const handleOpenBox = useCallback(
    (box: ShopBoxDef, count: 1 | 20): RewardItem[] | null => {
      const cost = count === 20 ? box.priceX20 : box.priceSingle;
      const balance = box.currency === 'coins' ? meta.coins : meta.gems;
      if (balance < cost) return null;
      const rewards = rollShopBoxRewards(box, count);
      soundEngine.playDiscoveryChime();
      setMeta((prevMeta) => {
        const curBal = box.currency === 'coins' ? prevMeta.coins : prevMeta.gems;
        if (curBal < cost) return prevMeta;
        let nextCoins = box.currency === 'coins' ? prevMeta.coins - cost : prevMeta.coins;
        let nextGems = box.currency === 'gems' ? prevMeta.gems - cost : prevMeta.gems;
        let nextStones = prevMeta.evoStones;
        let nextHero = prevMeta.heroCards;
        let nextDrone = prevMeta.droneCards;
        rewards.forEach((r) => {
          if (r.kind === 'coins') nextCoins += r.amount;
          else if (r.kind === 'gems') nextGems += r.amount;
          else if (r.kind === 'evo_stones') nextStones += r.amount;
          else if (r.kind === 'hero_card') nextHero += r.amount;
          else if (r.kind === 'drone_card') nextDrone += r.amount;
        });
        return {
          ...prevMeta,
          coins: nextCoins,
          gems: nextGems,
          evoStones: nextStones,
          heroCards: nextHero,
          droneCards: nextDrone,
          quests: prevMeta.quests.map((q) =>
            q.id === 'q_box_1' ? { ...q, progress: q.progress + (count === 20 ? 20 : 1) } : q
          ),
        };
      });
      return rewards;
    },
    [meta.coins, meta.gems]
  );

  const handleUpgradeTech = useCallback((id: TechUpgradeId) => {
    const def = TECH_UPGRADES.find((item) => item.id === id);
    if (!def) return;
    setMeta((prevMeta) => {
      const lv = prevMeta.techLevels[id] || 1;
      if (lv >= def.maxLevel) return prevMeta;
      const coinCost = def.baseCoins + (lv - 1) * def.stepCoins;
      const stoneCost = def.baseStones + Math.floor((lv - 1) / 2);
      if (prevMeta.coins < coinCost || prevMeta.evoStones < stoneCost) return prevMeta;
      soundEngine.playDiscoveryChime();
      return {
        ...prevMeta,
        coins: prevMeta.coins - coinCost,
        evoStones: prevMeta.evoStones - stoneCost,
        techLevels: {
          ...prevMeta.techLevels,
          [id]: lv + 1,
        },
        quests: prevMeta.quests.map((q) =>
          q.id === 'q_upgrade_tech' ? { ...q, progress: q.progress + 1 } : q
        ),
      };
    });
  }, []);

  const handleClaimQuest = useCallback((questId: string) => {
    setMeta((prevMeta) => {
      const target = prevMeta.quests.find((q) => q.id === questId);
      if (!target || target.claimed || target.progress < target.target) return prevMeta;
      soundEngine.playDiscoveryChime();
      return {
        ...prevMeta,
        coins: prevMeta.coins + target.rewardCoins,
        gems: prevMeta.gems + target.rewardGems,
        evoStones: prevMeta.evoStones + target.rewardStones,
        quests: prevMeta.quests.map((q) =>
          q.id === questId ? { ...q, claimed: true } : q
        ),
      };
    });
  }, []);

  const handleClaimMail = useCallback((mailId: string) => {
    setMeta((prevMeta) => {
      const mail = prevMeta.mail.find((m) => m.id === mailId);
      if (!mail || mail.claimed) return prevMeta;
      soundEngine.playDiscoveryChime();
      return {
        ...prevMeta,
        coins: prevMeta.coins + mail.rewardCoins,
        gems: prevMeta.gems + mail.rewardGems,
        evoStones: prevMeta.evoStones + mail.rewardStones,
        mail: prevMeta.mail.map((m) =>
          m.id === mailId ? { ...m, claimed: true } : m
        ),
      };
    });
  }, []);

  const handleClaimDailyGift = useCallback((): boolean => {
    const today = new Date().toISOString().slice(0, 10);
    if (meta.lastDailyGiftDay === today) return false;
    soundEngine.playDiscoveryChime();
    setMeta((prevMeta) => {
      if (prevMeta.lastDailyGiftDay === today) return prevMeta;
      return {
        ...prevMeta,
        coins: prevMeta.coins + 1000,
        gems: prevMeta.gems + 50,
        evoStones: prevMeta.evoStones + 5,
        energy: Math.min(prevMeta.maxEnergy + 50, prevMeta.energy + 30),
        lastDailyGiftDay: today,
        dailyGiftClaimedCount: prevMeta.dailyGiftClaimedCount + 1,
      };
    });
    return true;
  }, [meta.lastDailyGiftDay]);

  const handleRedeemCode = useCallback(
    (rawCode: string): { ok: boolean; label?: string } => {
      const code = rawCode.trim().toUpperCase();
      const entry = REDEEM_CODES[code];
      if (!entry || meta.redeemedCodes.includes(code)) {
        return { ok: false };
      }
      soundEngine.playDiscoveryChime();
      setMeta((prevMeta) => {
        if (prevMeta.redeemedCodes.includes(code)) return prevMeta;
        return {
          ...prevMeta,
          coins: prevMeta.coins + entry.coins,
          gems: prevMeta.gems + entry.gems,
          evoStones: prevMeta.evoStones + entry.stones,
          energy: Math.min(prevMeta.maxEnergy + 50, prevMeta.energy + entry.energy),
          redeemedCodes: [...prevMeta.redeemedCodes, code],
        };
      });
      return { ok: true, label: localizeRedeemLabel(code, lang, entry.labelEn, entry.labelBn) };
    },
    [lang, meta.redeemedCodes]
  );

  const handleSaveProfileName = useCallback((name: string) => {
    const cleaned = name.trim().slice(0, 18);
    if (!cleaned) return;
    multiplayerClient.updateName(cleaned);
    setPlayerProfile((prev) => ({ ...prev, name: cleaned }));
  }, []);

  const handleSendRoomEmote = useCallback(
    (emoteId: EmoteId) => {
      soundEngine.unlock();
      if (gameModeRef.current === 'ONLINE_VERSUS') {
        const myRole = onlineRoomRef.current?.role ?? 1;
        engineRef.current?.triggerEmote(myRole, emoteId, true);
        multiplayerClient.sendEmote('room', emoteId);
      } else {
        engineRef.current?.triggerEmote(1, emoteId, true);
        const localEvent: OnlineEmoteEvent = {
          id: `local_${Date.now()}`,
          scope: 'room',
          emoteId,
          senderId: playerIdRef.current,
          senderName: playerProfile.name,
          senderTag: playerProfile.tag,
          role: 1,
          timestamp: Date.now(),
        };
        setLatestRoomEmote(localEvent);
        if (roomEmoteTimerRef.current !== null) {
          window.clearTimeout(roomEmoteTimerRef.current);
        }
        roomEmoteTimerRef.current = window.setTimeout(() => {
          setLatestRoomEmote(null);
          roomEmoteTimerRef.current = null;
        }, 3200);
      }
    },
    [playerProfile.name, playerProfile.tag]
  );

  const handleSendLobbyEmote = useCallback((emoteId: EmoteId) => {
    soundEngine.playEmote(emoteId);
    multiplayerClient.sendEmote('lobby', emoteId);
  }, []);

  const handleTouchMove = useCallback((dx: number, dy: number) => engineRef.current?.triggerTouchMove(dx, dy), []);
  const handleTouchStrike = useCallback(() => engineRef.current?.triggerStrike(), []);
  const handleStrikeHeldChange = useCallback((held: boolean) => engineRef.current?.setStrikeHeld(held), []);
  const handleTouchDash = useCallback(() => engineRef.current?.triggerDash(), []);
  const handleTouchGuard = useCallback(() => engineRef.current?.triggerGuard(), []);
  const handleTouchPulse = useCallback(() => engineRef.current?.triggerPulse(), []);
  const handleTriggerSkillMissile = useCallback(() => engineRef.current?.triggerSkillMissile(), []);
  const handleTriggerSkillSurge = useCallback(() => engineRef.current?.triggerSkillSurge(), []);
  const handleTriggerSkillWave = useCallback(() => engineRef.current?.triggerSkillShieldWave(), []);
  const handleSetWeaponMode = useCallback((mode: WeaponFireMode) => engineRef.current?.setWeaponMode(mode), []);
  const handleTriggerLifeSurge = useCallback(() => engineRef.current?.triggerLifeSurge(), []);
  const handleP2TouchMove = useCallback((dx: number, dy: number) => engineRef.current?.triggerP2TouchMove(dx, dy), []);
  const handleP2TouchStrike = useCallback(() => engineRef.current?.triggerP2Strike(), []);
  const handleP2StrikeHeldChange = useCallback((held: boolean) => engineRef.current?.setP2StrikeHeld(held), []);
  const handleP2TouchDash = useCallback(() => engineRef.current?.triggerP2Dash(), []);
  const handleP2TouchGuard = useCallback(() => engineRef.current?.triggerP2Guard(), []);
  const handleToggleMyMic = useCallback(() => {
    voiceChatManager.unlockPlayback();
    void voiceChatManager.toggleMyMic();
  }, []);
  const handleToggleMuteFriend = useCallback(() => {
    voiceChatManager.unlockPlayback();
    voiceChatManager.toggleRemoteMute();
  }, []);
  const handleRetryVoice = useCallback(() => {
    void voiceChatManager.retryVoice();
  }, []);
  const handleSendRoomChat = useCallback((text: string) => multiplayerClient.sendChatMessage('room', text), []);
  const handleDeleteRoomChat = useCallback((id: string) => multiplayerClient.deleteChatMessage('room', id), []);
  const handleEditRoomChat = useCallback((id: string, text: string) => multiplayerClient.editChatMessage('room', id, text), []);
  const handleOpenChangeOpponentHud = useCallback(() => openBundleSelector('p2'), [openBundleSelector]);
  const handleOpenBestiaryHud = useCallback(() => openBestiary(), [openBestiary]);
  const handleZoomIn = useCallback(() => {
    engineRef.current?.zoomIn();
  }, []);
  const handleZoomOut = useCallback(() => {
    engineRef.current?.zoomOut();
  }, []);
  const handleZoomFit = useCallback(() => {
    engineRef.current?.resetCameraZoom();
  }, []);

  return (
    <main
      dir={isRtlLanguage(lang) ? 'rtl' : 'ltr'}
      className="fixed inset-0 w-full h-[100dvh] overflow-hidden bg-[#0B1021]"
    >
      {/* Isolated Canvas Viewport */}
      <div className="absolute inset-0 w-full h-full">
        <canvas ref={canvasRef} className="block w-full h-full cursor-crosshair outline-none select-none touch-none" />
      </div>

      {/* Title Screen */}
      {gameState === 'TITLE_MENU' && (
        <TitleScreen
          lang={lang}
          muted={muted}
          modalOpen={
            showBrief ||
            showBestiary ||
            showAchievements ||
            showLevelSelect ||
            showBundles ||
            showOnlineLobby ||
            showGroupLobby ||
            showLanguagePicker ||
            showSquadModal ||
            showShopModal ||
            showTechModal ||
            showMenuModal ||
            showQuestsModal ||
            showProfileModal
          }
          bestScore={bestScore}
          unlockedLevel={unlockedLevel}
          selectedLevel={selectedStartLevel}
          equippedBundleId={equippedBundleId}
          opponentBundleId={opponentBundleId}
          winTarget={versusWinTarget}
          achievementsUnlocked={Object.keys(achievementState.unlocked).length}
          achievementsTotal={ACHIEVEMENTS.length}
          onlineCount={onlinePlayers.length}
          groupLobbyCount={groupLobby.participants.length}
          meta={meta}
          profile={playerProfile}
          activeModeTab={activeModeTab}
          onChangeModeTab={setActiveModeTab}
          onSelectSquadSlot={handleSelectSquadSlot}
          onSelectLevel={setSelectedStartLevel}
          onChangeWinTarget={setVersusWinTarget}
          onOpenLanguagePicker={() => setShowLanguagePicker(true)}
          onToggleMute={toggleMute}
          onStartGame={handleStartGame}
          onStartVersus={handleStartVersus}
          onOpenBundles={() => openBundleSelector('p1')}
          onOpenOpponentBundles={() => openBundleSelector('p2')}
          onOpenOnlineLobby={() => {
  closeTitleOverlays();
  setOnlineNotice(null);
  setShowGroupLobby(false);
  setShowOnlineLobby(true);
}}
onOpenGroupLobby={() => {
  closeTitleOverlays();
  setShowOnlineLobby(false);
  setShowGroupLobby(true);
}}
          
            closeTitleOverlays();
            setOnlineNotice(null);
            setShowOnlineLobby(true);
          }}
          onOpenGroupLobby={() => {
            closeTitleOverlays();
            setShowGroupLobby(true);
          }}
          onOpenLevelSelect={() => {
            closeTitleOverlays();
            setShowLevelSelect(true);
          }}
          onOpenBrief={() => {
            closeTitleOverlays();
            setBriefInitialTab('guide');
            setShowBrief(true);
          }}
          onOpenDesignForm={() => {
            closeTitleOverlays();
            setBriefInitialTab('form');
            setShowBrief(true);
          }}
          onOpenBestiary={() => openBestiary()}
          onOpenAchievements={() => {
            closeTitleOverlays();
            setShowAchievements(true);
          }}
          onOpenSquadModal={() => {
            closeTitleOverlays();
            setShowSquadModal(true);
          }}
          onOpenShopModal={() => {
            closeTitleOverlays();
            setShowShopModal(true);
          }}
          onOpenTechModal={() => {
            closeTitleOverlays();
            setShowTechModal(true);
          }}
          onOpenMenuModal={() => {
            closeTitleOverlays();
            setShowMenuModal(true);
          }}
          onOpenQuestsModal={() => {
            closeTitleOverlays();
            setShowQuestsModal(true);
          }}
          onOpenProfileModal={() => {
            closeTitleOverlays();
            setShowProfileModal(true);
          }}
        />
      )}

      {/* Active Play Perimeter HUD (Solo vs 2P Friend Battle Local/Online) */}
      {gameState !== 'TITLE_MENU' && (gameMode === 'VERSUS' || gameMode === 'ONLINE_VERSUS') && (
        <VersusHUD
          hud={hud}
          lang={lang}
          muted={muted}
          controlsActive={controlsActive}
          resetKey={touchResetKey}
          connectionStatus={connectionStatus}
          myPlayerId={playerProfile.playerId}
          voiceState={voiceState}
          roomMessages={roomMessages}
          latestRoomEmote={latestRoomEmote}
          onToggleMute={toggleMute}
          onToggleMyMic={handleToggleMyMic}
          onToggleMuteFriend={handleToggleMuteFriend}
          onRetryVoice={handleRetryVoice}
          onSendRoomMessage={handleSendRoomChat}
          onDeleteRoomMessage={handleDeleteRoomChat}
          onEditRoomMessage={handleEditRoomChat}
          onSendEmote={handleSendRoomEmote}
          onOpenChangeOpponent={handleOpenChangeOpponentHud}
          onPause={handlePause}
          onP1Move={handleTouchMove}
          onP1Strike={handleTouchStrike}
          onP1StrikeHeldChange={handleStrikeHeldChange}
          onP1Dash={handleTouchDash}
          onP1Guard={handleTouchGuard}
          onP2Move={handleP2TouchMove}
          onP2Strike={handleP2TouchStrike}
          onP2StrikeHeldChange={handleP2StrikeHeldChange}
          onP2Dash={handleP2TouchDash}
          onP2Guard={handleP2TouchGuard}
          cameraZoom={hud.cameraZoom}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onZoomFit={handleZoomFit}
        />
      )}

      {gameState !== 'TITLE_MENU' && gameMode === 'SOLO' && (
        <GameHUD
          hud={hud}
          lang={lang}
          muted={muted}
          controlsActive={controlsActive}
          resetKey={touchResetKey}
          discoveredCount={discoveredEnemies.length}
          totalBestiaryCount={BESTIARY_ORDER.length}
          onToggleMute={toggleMute}
          onPause={handlePause}
          onOpenBestiary={handleOpenBestiaryHud}
          onTouchMove={handleTouchMove}
          onTouchStrike={handleTouchStrike}
          onStrikeHeldChange={handleStrikeHeldChange}
          onTouchDash={handleTouchDash}
          onTouchGuard={handleTouchGuard}
          onTouchPulse={handleTouchPulse}
          onTriggerSkillMissile={handleTriggerSkillMissile}
          onTriggerSkillSurge={handleTriggerSkillSurge}
          onTriggerSkillWave={handleTriggerSkillWave}
          onSetWeaponMode={handleSetWeaponMode}
          onTriggerLifeSurge={handleTriggerLifeSurge}
          cameraZoom={hud.cameraZoom}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onZoomFit={handleZoomFit}
        />
      )}

      {/* First-Interaction Bestiary Discovery Overlay */}
      {gameState === 'PLAYING' && gameMode === 'SOLO' && activeDiscovery && !showBestiary && (
        <BestiaryDiscoveryOverlay
          kind={activeDiscovery}
          lang={lang}
          onDismiss={() => setActiveDiscovery(null)}
          onOpenCodex={(kind) => openBestiary(kind)}
        />
      )}

      {/* 3-2-1 Resume Countdown Overlay */}
      {resumeCountdown !== null && gameState === 'PLAYING' && (
        <ResumeCountdownOverlay secondsLeft={resumeCountdown} lang={lang} />
      )}

      {/* Stage Victory + Rewards + Optional Relic Modal */}
      {gameState === 'SCENE_TRANSITION' && (
        <SceneTransitionModal
          nextLevel={nextLevel}
          score={hud.score}
          lang={lang}
          rewards={stageRewards}
          ownedBalances={{
            coins: meta.coins,
            gems: meta.gems,
            stones: meta.evoStones,
            heroCards: meta.heroCards,
            droneCards: meta.droneCards,
          }}
          relicChoices={relicChoices}
          selectedRelic={selectedRelic}
          onSelectRelic={setSelectedRelic}
          onContinue={handleContinueLevel}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {/* Pause / Close Menu Modal */}
      {gameState === 'PAUSED' && !showBrief && !showBestiary && !showLevelSelect && !showBundles && (
        <PauseModal
          lang={lang}
          muted={muted}
          musicVolume={musicVolume}
          soundVolume={soundVolume}
          touchSensitivity={touchSensitivity}
          level={hud.level}
          isVersus={gameMode === 'VERSUS' || gameMode === 'ONLINE_VERSUS'}
          isOnlineVersus={gameMode === 'ONLINE_VERSUS'}
          isGroup50={hud.isGroup50Battle}
          onResume={handleResume}
          onRestartLevel={handleRetryLevel}
          onOpenLevelSelect={() => setShowLevelSelect(true)}
          onOpenBundles={() => openBundleSelector('p1')}
          onOpenOpponentBundles={
            gameMode === 'VERSUS' || gameMode === 'ONLINE_VERSUS'
              ? () => openBundleSelector('p2')
              : undefined
          }
          onOpenLanguagePicker={() => setShowLanguagePicker(true)}
          onToggleMute={toggleMute}
          onChangeMusicVolume={setMusicVolume}
          onChangeSoundVolume={setSoundVolume}
          onChangeTouchSensitivity={(val) => setTouchSensitivity(val)}
          onOpenBestiary={() => openBestiary()}
          onOpenBrief={() => {
            setBriefInitialTab('guide');
            setShowBrief(true);
          }}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {/* 2P Friend Battle Result & Winner Celebration Modal */}
      {gameState === 'VERSUS_OVER' && !showBundles && (
        <VersusResultModal
          hud={hud}
          lang={lang}
          myPlayerId={playerProfile.playerId}
          friendMatchWins={friendMatchWins}
          justWonFriendMatch={justWonFriendMatch}
          latestEmote={latestRoomEmote}
          onSendEmote={handleSendRoomEmote}
          onOpenOpponentBundles={() => openBundleSelector('p2')}
          onRematch={handleRematchVersus}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {/* Victory Modal */}
      {gameState === 'VICTORY' && (
        <VictoryModal
          hud={hud}
          lang={lang}
          onPlayAgain={() => handleStartGame(1, hud.isGroup50Battle ? 'group_50' : undefined)}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {/* Game Over Modal */}
      {gameState === 'GAME_OVER' && (
        <GameOverModal
          hud={hud}
          lang={lang}
          onRetryScene={handleRetryLevel}
          onRestartRun={() => handleStartGame(1, hud.isGroup50Battle ? 'group_50' : undefined)}
        />
      )}

      {/* Level Select Modal */}
      {showLevelSelect && (
        <LevelSelectModal
          lang={lang}
          currentLevel={gameState === 'TITLE_MENU' ? selectedStartLevel : hud.level}
          unlockedLevel={unlockedLevel}
          onSelectLevel={handleSelectLevelFromModal}
          onClose={() => setShowLevelSelect(false)}
        />
      )}

      {/* Character Bundles (210) Selector Modal (P1 & Opponent P2) */}
      {showBundles && (
        <CharacterBundlesModal
          lang={lang}
          equippedBundleId={equippedBundleId}
          opponentBundleId={opponentBundleId}
          initialTargetSide={bundlePickerTarget}
          onSelectBundle={handleSelectMainBundle}
          onSelectOpponentBundle={(bundleId) => setOpponentBundleId(bundleId)}
          onEquipAndPlay={(bundleId, targetSide) => {
            if (targetSide === 'p2') {
              setOpponentBundleId(bundleId);
            } else {
              handleSelectMainBundle(bundleId);
            }
            closeBundleSelector();
            if (gameState === 'TITLE_MENU' && !showOnlineLobby) {
              if (targetSide === 'p2') {
                handleStartVersus();
              } else {
                handleStartGame(selectedStartLevel);
              }
            } else if (gameState === 'PAUSED') {
              handleResume();
            }
          }}
          onClose={closeBundleSelector}
        />
      )}

      {/* Squad Editor Modal */}
      {showSquadModal && (
        <SquadEditorModal
          lang={lang}
          meta={meta}
          onSelectSquadSlot={handleSelectSquadSlot}
          onSelectDrone={handleSelectDrone}
          onUpgradeSquadDrones={handleUpgradeSquadDrones}
          onOpenBundlePicker={() => {
            setShowSquadModal(false);
            openBundleSelector('p1');
          }}
          onClose={() => setShowSquadModal(false)}
        />
      )}

      {/* Box Shop Modal */}
      {showShopModal && (
        <BoxShopModal
          lang={lang}
          meta={meta}
          onOpenBox={handleOpenBox}
          onClose={() => setShowShopModal(false)}
        />
      )}

      {/* Tech Lab Modal */}
      {showTechModal && (
        <TechLabModal
          lang={lang}
          meta={meta}
          onUpgradeTech={handleUpgradeTech}
          onClose={() => setShowTechModal(false)}
        />
      )}

      {/* Daily Quests Modal */}
      {showQuestsModal && (
        <DailyQuestsModal
          lang={lang}
          meta={meta}
          onClaimQuest={handleClaimQuest}
          onClose={() => setShowQuestsModal(false)}
        />
      )}

      {/* Player Profile Modal */}
      {showProfileModal && (
        <PlayerProfileModal
          lang={lang}
          profile={playerProfile}
          meta={meta}
          bestScore={bestScore}
          unlockedLevel={unlockedLevel}
          onSaveName={handleSaveProfileName}
          onClose={() => setShowProfileModal(false)}
        />
      )}

      {/* Full Menu Drawer Modal */}
      {showMenuModal && (
        <MenuDrawerModal
          lang={lang}
          meta={meta}
          muted={muted}
          musicVolume={musicVolume}
          soundVolume={soundVolume}
          touchSensitivity={touchSensitivity}
          onChangeMusicVolume={setMusicVolume}
          onChangeSoundVolume={setSoundVolume}
          onChangeTouchSensitivity={setTouchSensitivity}
          onToggleMute={toggleMute}
          onOpenLanguagePicker={() => setShowLanguagePicker(true)}
          onOpenOnlineLobby={() => {
            closeTitleOverlays();
            setOnlineNotice(null);
            setShowOnlineLobby(true);
          }}
          onOpenAchievements={() => {
            closeTitleOverlays();
            setShowAchievements(true);
          }}
          onOpenBestiary={() => openBestiary()}
          onOpenBrief={() => {
            closeTitleOverlays();
            setBriefInitialTab('guide');
            setShowBrief(true);
          }}
          onClaimMail={handleClaimMail}
          onClaimDailyGift={handleClaimDailyGift}
          onRedeemCode={handleRedeemCode}
          onClose={() => setShowMenuModal(false)}
        />
      )}

      {/* Achievements Overlay */}
      {showAchievements && (
        <AchievementsOverlay
          lang={lang}
          state={achievementState}
          discoveredBestiaryCount={discoveredEnemies.length}
          onClose={() => setShowAchievements(false)}
          onReset={handleResetAchievements}
        />
      )}

      {/* Achievement Unlock Toast */}
      {activeAchievementToast && !showAchievements && !showBestiary && !showBrief && !showLevelSelect && (
        <AchievementToast
          id={activeAchievementToast}
          lang={lang}
          onDismiss={() => setActiveAchievementToast(null)}
        />
      )}

      {/* Bestiary Codex Modal */}
      {showBestiary && (
        <BestiaryCodexModal
          lang={lang}
          discovered={discoveredEnemies}
          initialKind={bestiaryFocus}
          onClose={closeBestiary}
          onResetDiscovered={handleResetBestiary}
        />
      )}

      {/* Game Design Brief & Interactive Production Form Modal */}
      {showBrief && (
        <DesignBriefModal
          lang={lang}
          initialTab={briefInitialTab}
          onClose={() => setShowBrief(false)}
        />
      )}

      {/* Online Friend Search & Invite Lobby */}
      {showOnlineLobby && (
        <OnlineBattleModal
          lang={lang}
          profile={playerProfile}
          connectionStatus={connectionStatus}
          players={onlinePlayers}
          invitedTargets={invitedTargets}
          activeRoomCode={activeRoomCode}
          activeRoomExpiresAt={activeRoomExpiresAt}
          activeRoomSeriesMatches={activeRoomSeriesMatches}
          matchCount={onlineMatchCount}
          initialJoinCode={initialJoinCode}
          notice={onlineNotice}
          lobbyMessages={lobbyMessages}
          latestLobbyEmote={latestLobbyEmote}
          onSaveName={(name) => multiplayerClient.updateName(name)}
          onChangeMatchCount={(nextCount) => {
            const clamped = Math.max(1, Math.min(999, Math.floor(nextCount)));
            setOnlineMatchCount(clamped);
            if (activeRoomCode && connectionStatus === 'connected') {
              multiplayerClient.createRoom(versusWinTarget, clamped);
            }
          }}
          onInvitePlayer={(targetId) =>
            multiplayerClient.sendInvite(targetId, versusWinTarget, onlineMatchCount)
          }
          onCreateRoom={() => multiplayerClient.createRoom(versusWinTarget, onlineMatchCount)}
          onCancelRoom={() => multiplayerClient.cancelRoom()}
          onJoinRoomCode={(codeOrUrl) => multiplayerClient.joinRoomCode(codeOrUrl)}
          onSendLobbyMessage={(text) => multiplayerClient.sendChatMessage('lobby', text)}
          onDeleteLobbyMessage={(id) => multiplayerClient.deleteChatMessage('lobby', id)}
          onEditLobbyMessage={(id, text) => multiplayerClient.editChatMessage('lobby', id, text)}
          onSendLobbyEmote={handleSendLobbyEmote}
          onRefreshPlayers={(query) => multiplayerClient.refreshPresence(query)}
          onClose={() => setShowOnlineLobby(false)}
        />
      )}

      {/* 50-Player Group Lobby + 10s / 20s / 30s Auto-Start Timer Modal */}
      {showGroupLobby && (
        <GroupLobbyModal
          lang={lang}
          myPlayerId={playerProfile.playerId}
          connectionStatus={connectionStatus}
          lobby={groupLobby}
          onJoin={() =>
            multiplayerClient.joinGroupLobby(equippedBundleIdRef.current, groupLobby.durationSec)
          }
          onLeave={() => multiplayerClient.leaveGroupLobby()}
          onSelectDuration={(sec: GroupLobbyDurationSec) =>
            multiplayerClient.setGroupLobbyTimer(sec)
          }
          onClose={() => setShowGroupLobby(false)}
        />
      )}

      {/* Incoming Online Battle Invite Prompt */}
      {incomingInvite && gameMode !== 'ONLINE_VERSUS' && (
        <IncomingInviteToast
          invite={incomingInvite}
          lang={lang}
          onAccept={(inviteId) => {
            soundEngine.unlock();
            multiplayerClient.respondInvite(inviteId, true);
            setIncomingInvite(null);
          }}
          onDecline={(inviteId) => {
            multiplayerClient.respondInvite(inviteId, false);
            setIncomingInvite(null);
          }}
        />
      )}

      {/* 100-Language Picker Modal */}
      {showLanguagePicker && (
        <LanguagePickerModal
          lang={lang}
          onSelectLang={handleSelectLang}
          onClose={() => setShowLanguagePicker(false)}
        />
      )}
    </main>
  );
}
