export type ConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting';

export interface PlayerProfile {
  playerId: string;
  name: string;
  avatar?: string;
}

export interface MultiplayerCallbacks {
  onStatusChange?: (status: ConnectionStatus) => void;
  onOpponentJoined?: (profile: PlayerProfile) => void;
  onOpponentLeft?: () => void;
  onOpponentReconnecting?: () => void;
  onOpponentRecovered?: () => void;
  onRoomCreated?: (data: { roomCode: string; role: 'host' | 'guest' }) => void;
  onRoomJoined?: (data: {
    roomCode: string;
    role: 'host' | 'guest';
    players?: PlayerProfile[];
  }) => void;
  onRoomState?: (state: unknown) => void;
  onRoomError?: (message: string) => void;
  onInviteReceived?: (data: { from: PlayerProfile; roomCode?: string }) => void;
  onInviteResponse?: (data: { accepted: boolean; from?: PlayerProfile }) => void;
  onMatchFound?: (data: { roomCode: string; opponent?: PlayerProfile }) => void;
  onChatHistory?: (messages: unknown[]) => void;
  onChatMessage?: (message: unknown) => void;
  onChatEdited?: (message: unknown) => void;
  onChatDeleted?: (data: { id: string }) => void;
  onMove?: (data: unknown) => void;
  onRtcSignal?: (data: unknown) => void;
  onGroupLobbyState?: (data: unknown) => void;
  onPeerVoiceState?: (data: unknown) => void;
}

const SUPABASE_URL = 'https://yvrommlvfjzqtbyfrjsq.supabase.co';
const SUPABASE_ANON_KEY = '';
const SUPABASE_CDNS = [
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm',
  'https://esm.sh/@supabase/supabase-js@2',
];

const STORAGE_KEY_PROFILE = 'alo_chhaya_player_profile_v1';
const STORAGE_KEY_SESSION = 'alo_chhaya_session_id_v1';
const STORAGE_KEY_SUPABASE_KEY = 'alo_chhaya_supabase_anon_key_v1';
const BROADCAST_CHANNEL_NAME = 'alo_chhaya_multiplayer_bus_v1';

interface SupabaseChannelLike {
  on: (
    type: 'presence' | 'broadcast',
    filter: Record<string, string>,
    callback: (payload: Record<string, unknown>) => void
  ) => SupabaseChannelLike;
  subscribe: (callback?: (status: string) => void) => SupabaseChannelLike;
  track: (state: Record<string, unknown>) => Promise<unknown>;
  send: (payload: Record<string, unknown>) => Promise<unknown>;
  presenceState: () => Record<string, Array<Record<string, unknown>>>;
}

interface SupabaseClientLike {
  channel: (
    name: string,
    opts?: Record<string, unknown>
  ) => SupabaseChannelLike;
  removeChannel: (channel: SupabaseChannelLike) => Promise<unknown>;
}

function randomId(prefix = 'p'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function resolveSupabaseAnonKey(): string {
  try {
    const winKey = (window as unknown as { __SUPABASE_ANON_KEY__?: string })
      .__SUPABASE_ANON_KEY__;
    if (typeof winKey === 'string' && winKey.startsWith('eyJ')) return winKey;
  } catch {
    // ignore
  }
  try {
    const stored = window.localStorage?.getItem(STORAGE_KEY_SUPABASE_KEY);
    if (stored && stored.startsWith('eyJ')) return stored;
  } catch {
    // ignore
  }
  if (SUPABASE_ANON_KEY && SUPABASE_ANON_KEY.startsWith('eyJ')) {
    return SUPABASE_ANON_KEY;
  }
  return '';
}

function loadOrCreateProfile(): PlayerProfile {
  try {
    const raw = window.localStorage?.getItem(STORAGE_KEY_PROFILE);
    if (raw) {
      const parsed = JSON.parse(raw) as PlayerProfile;
      if (parsed?.playerId && parsed?.name) return parsed;
    }
  } catch {
    // ignore storage errors
  }

  const profile: PlayerProfile = {
    playerId: randomId('player'),
    name: `Player_${Math.floor(1000 + Math.random() * 9000)}`,
  };

  try {
    window.localStorage?.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
  return profile;
}

export class MultiplayerClient {
  private clientPromise: Promise<SupabaseClientLike | null> | null = null;
  private client: SupabaseClientLike | null = null;
  private profile: PlayerProfile = loadOrCreateProfile();
  private sessionId: string = randomId('sess');
  private status: ConnectionStatus = 'disconnected';
  private callbacks: MultiplayerCallbacks = {};
  private roomCode: string | null = null;
  private role: 'host' | 'guest' = 'host';
  private channel: SupabaseChannelLike | null = null;
  private lobbyChannel: SupabaseChannelLike | null = null;
  private broadcastBus: BroadcastChannel | null = null;
  private reconnectTimer: number | null = null;
  private chatHistory: unknown[] = [];

  constructor() {
    try {
      const savedSession = window.sessionStorage?.getItem(STORAGE_KEY_SESSION);
      if (savedSession) {
        this.sessionId = savedSession;
      } else {
        window.sessionStorage?.setItem(STORAGE_KEY_SESSION, this.sessionId);
      }
    } catch {
      // ignore storage errors
    }

    try {
      if (typeof BroadcastChannel !== 'undefined') {
        this.broadcastBus = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        this.broadcastBus.onmessage = (event: MessageEvent) => {
          const msg = event.data as
            | { type?: string; data?: unknown; senderId?: string; roomCode?: string }
            | undefined;
          if (!msg || msg.senderId === this.profile.playerId) return;
          if (msg.roomCode && this.roomCode && msg.roomCode !== this.roomCode) {
            return;
          }
          if (msg.type) {
            this.handleIncoming(msg.type, msg.data);
          }
        };
      }
    } catch {
      // ignore BroadcastChannel errors
    }
  }

  public setSupabaseKey(key: string): void {
    const clean = key.trim();
    if (!clean.startsWith('eyJ')) return;
    try {
      window.localStorage?.setItem(STORAGE_KEY_SUPABASE_KEY, clean);
    } catch {
      // ignore
    }
    this.client = null;
    this.clientPromise = null;
    this.status = 'disconnected';
    this.connect();
  }

  private async getClient(): Promise<SupabaseClientLike | null> {
    if (this.client) return this.client;
    if (this.clientPromise) return this.clientPromise;

    this.clientPromise = (async () => {
      const anonKey = resolveSupabaseAnonKey();
      if (!anonKey) {
        this.clientPromise = null;
        return null;
      }

      for (const url of SUPABASE_CDNS) {
        try {
          const mod = (await import(/* @vite-ignore */ url)) as {
            createClient?: (
              supabaseUrl: string,
              key: string,
              options?: Record<string, unknown>
            ) => SupabaseClientLike;
          };
          if (!mod?.createClient) continue;
          const created = mod.createClient(SUPABASE_URL, anonKey, {
            realtime: { params: { eventsPerSecond: 20 } },
          });
          this.client = created;
          return created;
        } catch (err) {
          console.error('[multiplayer] Supabase load failed:', url, err);
        }
      }
      this.clientPromise = null;
      return null;
    })();

    return this.clientPromise;
  }

  public getProfile(): PlayerProfile {
    return this.profile;
  }

  public getStatus(): ConnectionStatus {
    return this.status;
  }

  public getRoomCode(): string | null {
    return this.roomCode;
  }

  public setCallbacks(cb: MultiplayerCallbacks): void {
    this.callbacks = { ...this.callbacks, ...cb };
  }

  private setStatus(next: ConnectionStatus): void {
    this.status = next;
    this.callbacks.onStatusChange?.(next);
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer !== null) return;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      if (this.status === 'disconnected') return;
      if (this.client && this.lobbyChannel) {
        void this.client.removeChannel(this.lobbyChannel);
        this.lobbyChannel = null;
      }
      this.status = 'disconnected';
      this.connect();
    }, 6000);
  }

  public connect(): void {
    if (this.status === 'connected' || this.status === 'connecting') return;
    this.setStatus('connecting');

    void (async () => {
      const sb = await this.getClient();
      if (!sb) {
        // কি না থাকলে লোকাল ট্যাব-টু-ট্যাব মোডে কানেক্টেড দেখায় যাতে Reconnecting আটকে না থাকে
        this.setStatus('connected');
        return;
      }

      if (this.lobbyChannel) {
        void sb.removeChannel(this.lobbyChannel);
        this.lobbyChannel = null;
      }

      const lobby = sb.channel('alo-chhaya:lobby', {
        config: { presence: { key: this.profile.playerId } },
      });

      lobby
        .on('broadcast', { event: 'signal' }, (raw) => {
          const payload = raw.payload as
            | { type?: string; data?: unknown }
            | undefined;
          if (payload?.type) {
            this.handleIncoming(payload.type, payload.data);
          }
        })
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            if (this.reconnectTimer !== null) {
              window.clearTimeout(this.reconnectTimer);
              this.reconnectTimer = null;
            }
            this.setStatus('connected');
            void lobby.track({
              playerId: this.profile.playerId,
              name: this.profile.name,
              sessionId: this.sessionId,
            });
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            this.setStatus('reconnecting');
            this.scheduleReconnect();
          }
        });

      this.lobbyChannel = lobby;
    })();
  }

  public disconnect(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.leaveRoom();
    if (this.client && this.lobbyChannel) {
      void this.client.removeChannel(this.lobbyChannel);
      this.lobbyChannel = null;
    }
    this.setStatus('disconnected');
  }

  public updateName(name: string): void {
    const clean = name.trim().slice(0, 24);
    if (!clean) return;
    this.profile = { ...this.profile, name: clean };
    try {
      window.localStorage?.setItem(
        STORAGE_KEY_PROFILE,
        JSON.stringify(this.profile)
      );
    } catch {
      // ignore storage errors
    }
    if (this.lobbyChannel) {
      void this.lobbyChannel.track({
        playerId: this.profile.playerId,
        name: this.profile.name,
      });
    }
  }

  public createRoom(customCode?: string): void {
    const code = (
      customCode || Math.random().toString(36).slice(2, 7)
    ).toUpperCase();
    this.role = 'host';
    this.attachRoomChannel(code, () => {
      this.callbacks.onRoomCreated?.({ roomCode: code, role: 'host' });
    });
  }

  public joinRoom(code: string): void {
    const clean = code.trim().toUpperCase();
    if (!clean) {
      this.callbacks.onRoomError?.('Invalid room code');
      return;
    }
    this.role = 'guest';
    this.attachRoomChannel(clean, () => {
      this.callbacks.onRoomJoined?.({
        roomCode: clean,
        role: 'guest',
        players: [this.profile],
      });
      this.sendEvent('player_joined', { profile: this.profile });
    });
  }

  public leaveRoom(): void {
    if (this.channel) {
      this.sendEvent('player_left', { playerId: this.profile.playerId });
      if (this.client) {
        void this.client.removeChannel(this.channel);
      }
      this.channel = null;
    }
    this.roomCode = null;
  }

  private attachRoomChannel(code: string, onSubscribed?: () => void): void {
    this.setStatus('connecting');
    this.roomCode = code;

    void (async () => {
      const sb = await this.getClient();
      if (!sb) {
        this.setStatus('connected');
        onSubscribed?.();
        return;
      }

      if (this.channel) {
        void sb.removeChannel(this.channel);
        this.channel = null;
      }

      const ch = sb.channel(`alo-chhaya:room:${code}`, {
        config: { presence: { key: this.profile.playerId } },
      });

      ch.on('presence', { event: 'join' }, (raw) => {
        const key = String(raw.key ?? '');
        if (!key || key === this.profile.playerId) return;
        const newPresences =
          (raw.newPresences as Array<{
            profile?: PlayerProfile;
            name?: string;
          }>) ?? [];
        const first = newPresences[0];
        this.callbacks.onOpponentJoined?.(
          first?.profile ?? {
            playerId: key,
            name: first?.name || 'Opponent',
          }
        );
      })
        .on('presence', { event: 'leave' }, (raw) => {
          const key = String(raw.key ?? '');
          if (key && key !== this.profile.playerId) {
            this.callbacks.onOpponentLeft?.();
          }
        })
        .on('broadcast', { event: 'game_event' }, (raw) => {
          const payload = raw.payload as
            | { type?: string; data?: unknown; senderId?: string }
            | undefined;
          if (!payload || payload.senderId === this.profile.playerId) return;
          if (payload.type) {
            this.handleIncoming(payload.type, payload.data);
          }
        })
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            this.setStatus('connected');
            void ch.track({
              playerId: this.profile.playerId,
              name: this.profile.name,
              profile: this.profile,
              role: this.role,
            });
            onSubscribed?.();
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            this.setStatus('reconnecting');
            this.scheduleReconnect();
          }
        });

      this.channel = ch;
    })();
  }

  private sendEvent(type: string, data: unknown): void {
    try {
      this.broadcastBus?.postMessage({
        type,
        data,
        senderId: this.profile.playerId,
        roomCode: this.roomCode,
        ts: Date.now(),
      });
    } catch {
      // ignore
    }

    const target = this.channel ?? this.lobbyChannel;
    if (!target) return;
    void target.send({
      type: 'broadcast',
      event: 'game_event',
      payload: {
        type,
        data,
        senderId: this.profile.playerId,
        ts: Date.now(),
      },
    });
  }

  private handleIncoming(type: string, data: unknown): void {
    switch (type) {
      case 'player_joined': {
        const d = data as { profile?: PlayerProfile };
        if (d?.profile) this.callbacks.onOpponentJoined?.(d.profile);
        break;
      }
      case 'player_left':
        this.callbacks.onOpponentLeft?.();
        break;
      case 'room_state':
        this.callbacks.onRoomState?.(data);
        break;
      case 'invite':
        this.callbacks.onInviteReceived?.(
          data as { from: PlayerProfile; roomCode?: string }
        );
        break;
      case 'invite_response':
        this.callbacks.onInviteResponse?.(
          data as { accepted: boolean; from?: PlayerProfile }
        );
        break;
      case 'match_found':
        this.callbacks.onMatchFound?.(
          data as { roomCode: string; opponent?: PlayerProfile }
        );
        break;
      case 'chat_message':
        this.chatHistory.push(data);
        this.callbacks.onChatMessage?.(data);
        break;
      case 'chat_edit':
        this.callbacks.onChatEdited?.(data);
        break;
      case 'chat_delete':
        this.callbacks.onChatDeleted?.(data as { id: string });
        break;
      case 'move':
      case 'battle_input':
        this.callbacks.onMove?.(data);
        break;
      case 'rtc_signal':
        this.callbacks.onRtcSignal?.(data);
        break;
      case 'group_lobby_state':
        this.callbacks.onGroupLobbyState?.(data);
        break;
      case 'voice_state':
        this.callbacks.onPeerVoiceState?.(data);
        break;
      default:
        break;
    }
  }

  public sendInvite(targetPlayerId: string): void {
    this.sendEvent('invite', {
      from: this.profile,
      targetPlayerId,
      roomCode: this.roomCode,
    });
  }

  public respondInvite(targetPlayerId: string, accepted: boolean): void {
    this.sendEvent('invite_response', {
      from: this.profile,
      targetPlayerId,
      accepted,
    });
  }

  public sendRoomState(state: unknown): void {
    this.sendEvent('room_state', state);
  }

  public sendMove(move: unknown): void {
    this.sendEvent('move', move);
  }

  public sendBattleInput(input: unknown): void {
    this.sendEvent('battle_input', input);
  }

  public requestChatHistory(scope = 'room'): void {
    this.callbacks.onChatHistory?.(
      this.chatHistory.filter(
        (m) => (m as { scope?: string })?.scope === scope || scope === 'room'
      )
    );
  }

  public sendChatMessage(text: string, scope = 'room'): void {
    const msg = {
      id: randomId('msg'),
      sender: this.profile,
      text,
      scope,
      timestamp: Date.now(),
    };
    this.chatHistory.push(msg);
    this.callbacks.onChatMessage?.(msg);
    this.sendEvent('chat_message', msg);
  }

  public editChatMessage(id: string, text: string): void {
    const payload = { id, text, edited: true };
    this.callbacks.onChatEdited?.(payload);
    this.sendEvent('chat_edit', payload);
  }

  public deleteChatMessage(id: string): void {
    this.callbacks.onChatDeleted?.({ id });
    this.sendEvent('chat_delete', { id });
  }

  public sendRtcSignal(signal: unknown): void {
    this.sendEvent('rtc_signal', signal);
  }

  public sendGroupLobbyState(state: unknown): void {
    this.sendEvent('group_lobby_state', state);
  }

  public sendVoiceState(speaking: boolean): void {
    this.sendEvent('voice_state', {
      playerId: this.profile.playerId,
      speaking,
    });
  }
}

export const multiplayer = new MultiplayerClient();
export const multiplayerClient = multiplayer;
