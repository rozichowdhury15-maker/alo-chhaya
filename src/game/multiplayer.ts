import {
  ChatMessage,
  ChatScope,
  ConnectionStatus,
  EmoteId,
  GroupLobbyDurationSec,
  GroupLobbyParticipant,
  GroupLobbyState,
  IncomingInvite,
  OnlineEmoteEvent,
  OnlinePlayer,
  RemoteBattleState,
} from './types';
import { isValidEmoteId } from './emotes';

const NAME_STORAGE_KEY = 'alo_chhaya_player_name_v1';
const SESSION_ID_STORAGE_KEY = 'alo_chhaya_session_id_v1';

export interface PlayerProfile {
  playerId: string;
  name: string;
  tag: string;
}

export interface BattleInputPayload {
  mx: number;
  my: number;
  strike?: boolean;
  dash?: boolean;
  guard?: boolean;
}

export interface RtcSignalMessage {
  roomId: string;
  fromId: string;
  signalType: 'offer' | 'answer' | 'ice' | 'hangup';
  payload: Record<string, unknown>;
}

export interface PeerVoiceStateMessage {
  roomId: string;
  fromId: string;
  micMuted: boolean;
  speaking: boolean;
  voiceReady: boolean;
}

export interface MultiplayerCallbacks {
  onStatusChange?: (status: ConnectionStatus) => void;
  onWelcome?: (profile: PlayerProfile) => void;
  onPresenceList?: (players: OnlinePlayer[]) => void;
  onInviteSent?: (data: { inviteId: string; targetId: string; targetName: string }) => void;
  onInviteReceived?: (invite: IncomingInvite) => void;
  onInviteDeclined?: (data: { inviteId: string; targetName: string }) => void;
  onInviteError?: (message: string) => void;
  onRoomCreated?: (data: { code: string; createdAt: number; expiresAt: number; seriesMatches?: number }) => void;
  onRoomCancelled?: (data: { code: string }) => void;
  onRoomError?: (message: string) => void;
  onRoomJoined?: (data: {
    roomId: string;
    role: 1 | 2;
    p1Name: string;
    p2Name: string;
    state: RemoteBattleState;
  }) => void;
  onRoomState?: (state: RemoteBattleState) => void;
  onRematchStart?: (state: RemoteBattleState) => void;
  onOpponentLeft?: (data: { roomId: string; leaverName: string }) => void;
  onOpponentReconnecting?: (data: { roomId: string; playerName: string }) => void;
  onOpponentReconnected?: (data: { roomId: string; playerName: string }) => void;
  onChatHistory?: (scope: ChatScope, messages: ChatMessage[]) => void;
  onChatMessage?: (message: ChatMessage) => void;
  onChatDelete?: (data: { scope: ChatScope; messageId: string }) => void;
  onChatEdit?: (data: { scope: ChatScope; messageId: string; text: string; edited: boolean }) => void;
  onEmoteEvent?: (event: OnlineEmoteEvent) => void;
  onRtcSignal?: (signal: RtcSignalMessage) => void;
  onPeerVoiceState?: (voice: PeerVoiceStateMessage) => void;
  onGroupLobbyState?: (lobby: GroupLobbyState) => void;
  onGroupLobbyLaunchSolo?: (data: {
    groupSize: number;
    durationSec: GroupLobbyDurationSec;
  }) => void;
}

function createRandomPlayerId(): string {
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `p_${hex}`;
}

function createDefaultName(): string {
  const num = 1000 + Math.floor(Math.random() * 9000);
  return `Lantern-${num}`;
}

function loadOrCreateProfile(): PlayerProfile {
  let playerId = '';
  let name = '';

  // Keep playerId per browser tab/session (sessionStorage) so opening two tabs on one device
  // never kicks the other tab offline, while page reloads retain the exact same ID & #Tag.
  try {
    const sid = window.sessionStorage.getItem(SESSION_ID_STORAGE_KEY);
    if (sid && /^[a-zA-Z0-9_-]{6,42}$/.test(sid)) {
      playerId = sid;
    }
  } catch {
    // ignore storage errors
  }

  if (!playerId) {
    playerId = createRandomPlayerId();
    try {
      window.sessionStorage.setItem(SESSION_ID_STORAGE_KEY, playerId);
    } catch {
      // ignore storage errors
    }
  }

  try {
    const storedName = window.localStorage.getItem(NAME_STORAGE_KEY);
    if (storedName && storedName.trim().length >= 2) {
      name = storedName.trim().slice(0, 22);
    }
  } catch {
    // ignore storage errors
  }

  if (!name) {
    name = createDefaultName();
    try {
      window.localStorage.setItem(NAME_STORAGE_KEY, name);
    } catch {
      // ignore storage errors
    }
  }

  return {
    playerId,
    name,
    tag: '',
  };
}

function saveName(name: string): void {
  try {
    window.localStorage.setItem(NAME_STORAGE_KEY, name);
  } catch {
    // ignore storage errors
  }
}

export class MultiplayerClient {
  private profile: PlayerProfile;
  private ws: WebSocket | null = null;
  private status: ConnectionStatus = 'disconnected';
  private callbacks: MultiplayerCallbacks = {};
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private reconnectAttempts = 0;
  private intentionallyClosed = false;
  private lastInputSentAt = 0;
  private lastVoiceStateKey = '';
  private lastVoiceSentAt = 0;
  private pendingActionsAfterWelcome: Array<() => void> = [];
  private lifecycleBound = false;

  constructor() {
    this.profile = loadOrCreateProfile();
  }

  public getProfile(): PlayerProfile {
    return { ...this.profile };
  }

  public getStatus(): ConnectionStatus {
    return this.status;
  }

  public setCallbacks(callbacks: MultiplayerCallbacks): void {
    this.callbacks = callbacks;
  }

  public connect(): void {
    this.bindLifecycleListeners();
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.intentionallyClosed = false;
    this.clearReconnectTimer();
    this.setStatus(this.reconnectAttempts > 0 ? 'reconnecting' : 'connecting');

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws`;

    let socket: WebSocket;
    try {
      socket = new WebSocket(wsUrl);
    } catch {
      this.scheduleReconnect();
      return;
    }

    this.ws = socket;

    socket.onopen = () => {
      if (this.ws !== socket) return;
      this.reconnectAttempts = 0;
      this.setStatus('connected');
      this.startHeartbeat();
      this.sendRaw({
        type: 'hello',
        playerId: this.profile.playerId,
        name: this.profile.name,
      });
    };

    socket.onmessage = (event) => {
      if (this.ws !== socket) return;
      let data: Record<string, unknown>;
      try {
        const parsed = JSON.parse(String(event.data));
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
        data = parsed as Record<string, unknown>;
      } catch {
        return;
      }

      const type = data.type;
      if (typeof type !== 'string') return;

      switch (type) {
        case 'pong':
          break;
        case 'welcome': {
          const playerId = typeof data.playerId === 'string' ? data.playerId : this.profile.playerId;
          const tag = typeof data.tag === 'string' ? data.tag : this.profile.tag;
          const name = typeof data.name === 'string' ? data.name : this.profile.name;
          this.profile = { playerId, tag, name };
          saveName(name);
          this.callbacks.onWelcome?.(this.getProfile());
          if (this.pendingActionsAfterWelcome.length > 0) {
            const queued = this.pendingActionsAfterWelcome.splice(0, this.pendingActionsAfterWelcome.length);
            for (const fn of queued) {
              fn();
            }
          }
          break;
        }
        case 'presence_list': {
          if (Array.isArray(data.players)) {
            const cleaned: OnlinePlayer[] = data.players
              .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
              .map((p) => ({
                playerId: String(p.playerId ?? ''),
                tag: String(p.tag ?? ''),
                name: String(p.name ?? 'Traveler'),
                status: p.status === 'in_battle' ? ('in_battle' as const) : ('online' as const),
              }))
              .filter((p) => p.playerId.length > 0);
            this.callbacks.onPresenceList?.(cleaned);
          }
          break;
        }
        case 'invite_sent': {
          this.callbacks.onInviteSent?.({
            inviteId: String(data.inviteId ?? ''),
            targetId: String(data.targetId ?? ''),
            targetName: String(data.targetName ?? 'Friend'),
          });
          break;
        }
        case 'invite_received': {
          this.callbacks.onInviteReceived?.({
            inviteId: String(data.inviteId ?? ''),
            fromId: String(data.fromId ?? ''),
            fromName: String(data.fromName ?? 'Challenger'),
            fromTag: String(data.fromTag ?? ''),
            winTarget: typeof data.winTarget === 'number' ? data.winTarget : undefined,
            seriesMatches:
              typeof data.seriesMatches === 'number' ? data.seriesMatches : undefined,
          });
          break;
        }
        case 'invite_declined': {
          this.callbacks.onInviteDeclined?.({
            inviteId: String(data.inviteId ?? ''),
            targetName: String(data.targetName ?? 'Friend'),
          });
          break;
        }
        case 'invite_error': {
          this.callbacks.onInviteError?.(String(data.message ?? 'Invite failed.'));
          break;
        }
        case 'room_created': {
          const code = String(data.code ?? '');
          if (code) {
            const now = Date.now();
            const createdAt =
              typeof data.createdAt === 'number' && Number.isFinite(data.createdAt)
                ? data.createdAt
                : now;
            const expiresAt =
              typeof data.expiresAt === 'number' && Number.isFinite(data.expiresAt)
                ? data.expiresAt
                : createdAt + 3_600_000;
            const seriesMatches =
              typeof data.seriesMatches === 'number' && Number.isFinite(data.seriesMatches)
                ? data.seriesMatches
                : undefined;
            this.callbacks.onRoomCreated?.({ code, createdAt, expiresAt, seriesMatches });
          }
          break;
        }
        case 'room_cancelled': {
          this.callbacks.onRoomCancelled?.({ code: String(data.code ?? '') });
          break;
        }
        case 'room_error': {
          this.callbacks.onRoomError?.(String(data.message ?? 'Room error.'));
          break;
        }
        case 'room_joined': {
          const role = data.role === 2 ? 2 : 1;
          const state = data.state as RemoteBattleState | undefined;
          if (state && typeof data.roomId === 'string') {
            this.callbacks.onRoomJoined?.({
              roomId: data.roomId,
              role,
              p1Name: String(data.p1Name ?? 'P1'),
              p2Name: String(data.p2Name ?? 'P2'),
              state,
            });
          }
          break;
        }
        case 'room_state': {
          this.callbacks.onRoomState?.(data as unknown as RemoteBattleState);
          break;
        }
        case 'room_rematch_start': {
          const state = data.state as RemoteBattleState | undefined;
          if (state) {
            this.callbacks.onRematchStart?.(state);
          }
          break;
        }
        case 'opponent_left': {
          this.callbacks.onOpponentLeft?.({
            roomId: String(data.roomId ?? ''),
            leaverName: String(data.leaverName ?? 'Opponent'),
          });
          break;
        }
        case 'opponent_reconnecting': {
          this.callbacks.onOpponentReconnecting?.({
            roomId: String(data.roomId ?? ''),
            playerName: String(data.playerName ?? 'Opponent'),
          });
          break;
        }
        case 'opponent_reconnected': {
          this.callbacks.onOpponentReconnected?.({
            roomId: String(data.roomId ?? ''),
            playerName: String(data.playerName ?? 'Opponent'),
          });
          break;
        }
        case 'chat_history': {
          const scope: ChatScope = data.scope === 'room' ? 'room' : 'lobby';
          if (Array.isArray(data.messages)) {
            const parsed: ChatMessage[] = data.messages
              .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
              .map((m) => ({
                id: String(m.id ?? ''),
                scope: (m.scope === 'room' ? 'room' : scope) as ChatScope,
                senderId: String(m.senderId ?? ''),
                senderName: String(m.senderName ?? 'Traveler'),
                senderTag: String(m.senderTag ?? ''),
                text: String(m.text ?? ''),
                timestamp: typeof m.timestamp === 'number' ? m.timestamp : Date.now(),
                edited: m.edited === true,
              }))
              .filter((m) => m.id.length > 0 && m.text.length > 0);
            this.callbacks.onChatHistory?.(scope, parsed);
          }
          break;
        }
        case 'chat_message': {
          const m = data.message as Record<string, unknown> | undefined;
          if (m && typeof m === 'object') {
            const cleaned: ChatMessage = {
              id: String(m.id ?? ''),
              scope: m.scope === 'room' ? 'room' : 'lobby',
              senderId: String(m.senderId ?? ''),
              senderName: String(m.senderName ?? 'Traveler'),
              senderTag: String(m.senderTag ?? ''),
              text: String(m.text ?? ''),
              timestamp: typeof m.timestamp === 'number' ? m.timestamp : Date.now(),
              edited: m.edited === true,
            };
            if (cleaned.id && cleaned.text) {
              this.callbacks.onChatMessage?.(cleaned);
            }
          }
          break;
        }
        case 'chat_delete': {
          const messageId = typeof data.messageId === 'string' ? data.messageId : '';
          const scope: ChatScope = data.scope === 'room' ? 'room' : 'lobby';
          if (messageId) {
            this.callbacks.onChatDelete?.({ scope, messageId });
          }
          break;
        }
        case 'chat_edit': {
          const messageId = typeof data.messageId === 'string' ? data.messageId : '';
          const text = typeof data.text === 'string' ? data.text : '';
          const scope: ChatScope = data.scope === 'room' ? 'room' : 'lobby';
          if (messageId && text) {
            this.callbacks.onChatEdit?.({
              scope,
              messageId,
              text,
              edited: data.edited !== false,
            });
          }
          break;
        }
        case 'emote_event': {
          const ev = data.event as Record<string, unknown> | undefined;
          if (ev && typeof ev === 'object' && isValidEmoteId(ev.emoteId)) {
            const cleaned: OnlineEmoteEvent = {
              id: String(ev.id ?? ''),
              scope: ev.scope === 'room' ? 'room' : 'lobby',
              emoteId: ev.emoteId,
              senderId: String(ev.senderId ?? ''),
              senderName: String(ev.senderName ?? 'Traveler'),
              senderTag: String(ev.senderTag ?? ''),
              role: ev.role === 1 || ev.role === 2 ? ev.role : undefined,
              timestamp: typeof ev.timestamp === 'number' ? ev.timestamp : Date.now(),
            };
            if (cleaned.id) {
              this.callbacks.onEmoteEvent?.(cleaned);
            }
          }
          break;
        }
        case 'rtc_signal': {
          const signalType = data.signalType;
          const payload = data.payload;
          if (
            (signalType === 'offer' ||
              signalType === 'answer' ||
              signalType === 'ice' ||
              signalType === 'hangup') &&
            payload &&
            typeof payload === 'object' &&
            !Array.isArray(payload)
          ) {
            this.callbacks.onRtcSignal?.({
              roomId: String(data.roomId ?? ''),
              fromId: String(data.fromId ?? ''),
              signalType,
              payload: payload as Record<string, unknown>,
            });
          }
          break;
        }
        case 'peer_voice_state': {
          this.callbacks.onPeerVoiceState?.({
            roomId: String(data.roomId ?? ''),
            fromId: String(data.fromId ?? ''),
            micMuted: data.micMuted === true,
            speaking: data.speaking === true,
            voiceReady: data.voiceReady === true,
          });
          break;
        }
        case 'group_lobby_state': {
          const rawLobby = data.lobby as Record<string, unknown> | undefined;
          if (rawLobby && typeof rawLobby === 'object') {
            const rawDuration = rawLobby.durationSec;
            const durationSec: GroupLobbyDurationSec =
              rawDuration === 20
                ? 20
                : rawDuration === 30
                ? 30
                : rawDuration === 50
                ? 50
                : rawDuration === 60
                ? 60
                : 10;
            const maxPlayers =
              typeof rawLobby.maxPlayers === 'number' && Number.isFinite(rawLobby.maxPlayers)
                ? Math.max(2, Math.min(50, Math.floor(rawLobby.maxPlayers)))
                : 50;
            const status = rawLobby.status === 'counting' ? 'counting' : 'waiting';
            const endsAt =
              typeof rawLobby.endsAt === 'number' && Number.isFinite(rawLobby.endsAt)
                ? rawLobby.endsAt
                : null;
            const serverNow =
              typeof rawLobby.serverNow === 'number' && Number.isFinite(rawLobby.serverNow)
                ? rawLobby.serverNow
                : Date.now();
            const rawParticipants = Array.isArray(rawLobby.participants) ? rawLobby.participants : [];
            const participants: GroupLobbyParticipant[] = rawParticipants
              .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
              .map((p) => ({
                playerId: String(p.playerId ?? ''),
                tag: String(p.tag ?? ''),
                name: String(p.name ?? 'Traveler'),
                bundleId: String(p.bundleId ?? 'bundle-01'),
                joinedAt: typeof p.joinedAt === 'number' ? p.joinedAt : Date.now(),
              }))
              .filter((p) => p.playerId.length > 0)
              .slice(0, maxPlayers);

            this.callbacks.onGroupLobbyState?.({
              maxPlayers,
              durationSec,
              status,
              endsAt,
              serverNow,
              participants,
            });
          }
          break;
        }
        case 'group_lobby_launch_solo': {
          const rawDuration = data.durationSec;
          const durationSec: GroupLobbyDurationSec =
            rawDuration === 20
              ? 20
              : rawDuration === 30
              ? 30
              : rawDuration === 50
              ? 50
              : rawDuration === 60
              ? 60
              : 10;
          const groupSize =
            typeof data.groupSize === 'number' && Number.isFinite(data.groupSize)
              ? Math.max(1, Math.floor(data.groupSize))
              : 1;
          this.callbacks.onGroupLobbyLaunchSolo?.({ groupSize, durationSec });
          break;
        }
      }
    };

    socket.onclose = () => {
      if (this.ws !== socket) return;
      this.ws = null;
      this.stopHeartbeat();
      if (this.intentionallyClosed) {
        this.setStatus('disconnected');
      } else {
        this.scheduleReconnect();
      }
    };

    socket.onerror = () => {
      // onclose handles reconnect
    };
  }

  public disconnect(): void {
    this.intentionallyClosed = true;
    this.clearReconnectTimer();
    this.stopHeartbeat();
    this.lastVoiceStateKey = '';
    if (this.ws) {
      const sock = this.ws;
      this.ws = null;
      sock.onopen = null;
      sock.onmessage = null;
      sock.onclose = null;
      sock.onerror = null;
      try {
        sock.close(1000, 'Client disconnect');
      } catch {
        // ignore
      }
    }
    this.callbacks = {};
    this.setStatus('disconnected');
  }

  public refreshPresence(searchQuery?: string): void {
    const cleanedQ = typeof searchQuery === 'string' ? searchQuery.trim().slice(0, 48) : '';
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendRaw(
        cleanedQ
          ? { type: 'presence_refresh', q: cleanedQ }
          : { type: 'presence_refresh' }
      );
    } else {
      const url = cleanedQ
        ? `/api/online/players?q=${encodeURIComponent(cleanedQ)}`
        : '/api/online/players';
      fetch(url)
        .then((res) => (res.ok ? res.json() : null))
        .then((payload) => {
          if (payload && Array.isArray(payload.players)) {
            this.callbacks.onPresenceList?.(payload.players);
          }
        })
        .catch(() => {
          // ignore network errors during background poll
        });
    }
  }

  public updateName(rawName: string): void {
    const cleaned = rawName.replace(/\s+/g, ' ').trim().slice(0, 22);
    if (cleaned.length < 2) return;
    this.profile = { ...this.profile, name: cleaned };
    saveName(cleaned);
    this.sendRaw({ type: 'update_name', name: cleaned });
  }

  public sendInvite(targetId: string, winTarget?: number, seriesMatches?: number): void {
    if (!targetId) return;
    this.sendRaw({ type: 'invite_send', targetId, winTarget, seriesMatches });
  }

  public respondInvite(inviteId: string, accept: boolean): void {
    if (!inviteId) return;
    this.sendRaw({ type: 'invite_respond', inviteId, accept });
  }

  public createRoom(winTarget?: number, seriesMatches?: number): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.queueAfterWelcome(() =>
        this.sendRaw({ type: 'room_create', winTarget, seriesMatches })
      );
      this.connect();
      return;
    }
    this.sendRaw({ type: 'room_create', winTarget, seriesMatches });
  }

  public cancelRoom(): void {
    this.sendRaw({ type: 'room_cancel' });
  }

  public joinRoomCode(rawCodeOrUrl: string): void {
    const text = rawCodeOrUrl.trim();
    if (!text) return;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.queueAfterWelcome(() => this.sendRaw({ type: 'room_join', code: text }));
      this.connect();
      return;
    }
    this.sendRaw({ type: 'room_join', code: text });
  }

  public sendBattleInput(input: BattleInputPayload): void {
    const hasAction = Boolean(input.strike || input.dash || input.guard);
    const now = performance.now();
    if (!hasAction && now - this.lastInputSentAt < 22) {
      return;
    }
    this.lastInputSentAt = now;
    this.sendRaw({
      type: 'battle_input',
      mx: input.mx,
      my: input.my,
      strike: Boolean(input.strike),
      dash: Boolean(input.dash),
      guard: Boolean(input.guard),
    });
  }

  public requestRematch(): void {
    this.sendRaw({ type: 'battle_rematch' });
  }

  public leaveBattle(): void {
    this.sendRaw({ type: 'battle_leave' });
  }

  public joinGroupLobby(bundleId: string, durationSec?: GroupLobbyDurationSec): void {
    const payload = {
      type: 'group_lobby_join',
      bundleId,
      ...(durationSec ? { durationSec } : {}),
    };
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.queueAfterWelcome(() => this.sendRaw(payload));
      this.connect();
      return;
    }
    this.sendRaw(payload);
  }

  public leaveGroupLobby(): void {
    this.sendRaw({ type: 'group_lobby_leave' });
  }

  public setGroupLobbyTimer(durationSec: GroupLobbyDurationSec): void {
    const payload = { type: 'group_lobby_set_timer', durationSec };
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.queueAfterWelcome(() => this.sendRaw(payload));
      this.connect();
      return;
    }
    this.sendRaw(payload);
  }

  public sendChatMessage(scope: ChatScope, text: string): void {
    const cleaned = text.replace(/\s+/g, ' ').trim().slice(0, 220);
    if (!cleaned) return;
    this.sendRaw({ type: 'chat_send', scope, text: cleaned });
  }

  public deleteChatMessage(scope: ChatScope, messageId: string): void {
    if (!messageId) return;
    this.sendRaw({ type: 'chat_delete', scope, messageId });
  }

  public editChatMessage(scope: ChatScope, messageId: string, text: string): void {
    const cleaned = text.replace(/\s+/g, ' ').trim().slice(0, 220);
    if (!messageId || !cleaned) return;
    this.sendRaw({ type: 'chat_edit', scope, messageId, text: cleaned });
  }

  public sendEmote(scope: ChatScope, emoteId: EmoteId): void {
    if (!isValidEmoteId(emoteId)) return;
    this.sendRaw({ type: 'emote_send', scope, emoteId });
  }

  public sendRtcSignal(
    signalType: 'offer' | 'answer' | 'ice' | 'hangup',
    payload: unknown
  ): void {
    this.sendRaw({ type: 'rtc_signal', signalType, payload });
  }

  public sendVoiceState(state: {
    micMuted: boolean;
    speaking: boolean;
    voiceReady: boolean;
  }): void {
    const key = `${state.micMuted ? 1 : 0}${state.speaking ? 1 : 0}${state.voiceReady ? 1 : 0}`;
    const now = performance.now();
    if (key === this.lastVoiceStateKey && now - this.lastVoiceSentAt < 500) {
      return;
    }
    this.lastVoiceStateKey = key;
    this.lastVoiceSentAt = now;
    this.sendRaw({
      type: 'voice_state',
      micMuted: state.micMuted,
      speaking: state.speaking,
      voiceReady: state.voiceReady,
    });
  }

  private setStatus(next: ConnectionStatus): void {
    if (this.status === next) return;
    this.status = next;
    this.callbacks.onStatusChange?.(next);
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimer = window.setInterval(() => {
      this.sendRaw({ type: 'ping' });
    }, 18_000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private scheduleReconnect(): void {
    this.clearReconnectTimer();
    this.reconnectAttempts += 1;
    const delayMs = Math.min(5000, 1100 + this.reconnectAttempts * 600);
    this.setStatus('reconnecting');
    this.reconnectTimer = window.setTimeout(() => {
      if (!this.intentionallyClosed) {
        this.connect();
      }
    }, delayMs);
  }

  private queueAfterWelcome(fn: () => void): void {
    if (this.pendingActionsAfterWelcome.length >= 6) {
      this.pendingActionsAfterWelcome.shift();
    }
    this.pendingActionsAfterWelcome.push(fn);
  }

  private bindLifecycleListeners(): void {
    if (this.lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.lifecycleBound = true;
    const ensureConnected = () => {
      if (this.intentionallyClosed) return;
      if (!this.ws || this.ws.readyState === WebSocket.CLOSED || this.ws.readyState === WebSocket.CLOSING) {
        this.reconnectAttempts = 0;
        this.connect();
      } else if (this.ws.readyState === WebSocket.OPEN) {
        this.sendRaw({ type: 'ping' });
      }
    };
    window.addEventListener('online', ensureConnected);
    window.addEventListener('pageshow', ensureConnected);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        ensureConnected();
      }
    });
  }

  private sendRaw(payload: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }
}

export const multiplayerClient = new MultiplayerClient();
