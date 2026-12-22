import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY?.trim() || '';
const ai = GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;
const audioAi = GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const localizedContentCache = new Map<string, { guideSections: unknown[]; bestiary: Record<string, unknown> }>();
const localizedInflight = new Map<string, Promise<{ guideSections: unknown[]; bestiary: Record<string, unknown> } | null>>();
const packLocaleCache = new Map<string, Record<string, string>>();
const packLocaleInflight = new Map<string, Promise<Record<string, string> | null>>();
const MAX_TTS_CACHE = 96;
const neuralTtsCache = new Map<string, Buffer>();

const PVP_W = 1380;
const PVP_H = 820;
const PVP_AUTO_RANGE = 900;
const AUTO_SPREAD: Record<number, { angles: readonly number[]; offsets: readonly number[] }> = {
  2: { angles: [-0.075, 0.075], offsets: [-3.5, 3.5] },
  3: { angles: [-0.14, 0, 0.14], offsets: [-4.5, 0, 4.5] },
  4: { angles: [-0.195, -0.065, 0.065, 0.195], offsets: [-5.5, -1.8, 1.8, 5.5] },
  5: { angles: [-0.24, -0.12, 0, 0.12, 0.24], offsets: [-6.5, -3.2, 0, 3.2, 6.5] },
  6: { angles: [-0.28, -0.168, -0.056, 0.056, 0.168, 0.28], offsets: [-8, -4.8, -1.6, 1.6, 4.8, 8] },
  7: { angles: [-0.32, -0.213, -0.106, 0, 0.106, 0.213, 0.32], offsets: [-9, -6, -3, 0, 3, 6, 9] },
  8: { angles: [-0.36, -0.257, -0.154, -0.051, 0.051, 0.154, 0.257, 0.36], offsets: [-10, -7.2, -4.4, -1.5, 1.5, 4.4, 7.2, 10] },
};
const MANUAL_SPREAD: Record<number, { angles: readonly number[]; offsets: readonly number[] }> = {
  3: { angles: [-0.17, 0, 0.17], offsets: [-5, 0, 5] },
  4: { angles: [-0.225, -0.075, 0.075, 0.225], offsets: [-6, -2, 2, 6] },
  5: { angles: [-0.27, -0.135, 0, 0.135, 0.27], offsets: [-7, -3.5, 0, 3.5, 7] },
  6: { angles: [-0.31, -0.186, -0.062, 0.062, 0.186, 0.31], offsets: [-9, -5.4, -1.8, 1.8, 5.4, 9] },
  7: { angles: [-0.35, -0.233, -0.116, 0, 0.116, 0.233, 0.35], offsets: [-10.5, -7, -3.5, 0, 3.5, 7, 10.5] },
  8: { angles: [-0.39, -0.278, -0.167, -0.055, 0.055, 0.167, 0.278, 0.39], offsets: [-11.5, -8.2, -4.9, -1.6, 1.6, 4.9, 8.2, 11.5] },
};

// Balanced tactical cover: 2 Large Center zones + 2 Small Side/Flank zones with wide clear lanes
const PILLARS = [
  { x: PVP_W / 2, y: PVP_H / 2 - 172, r: 56 },
  { x: PVP_W / 2, y: PVP_H / 2 + 172, r: 56 },
  { x: 405, y: PVP_H / 2, r: 30 },
  { x: PVP_W - 405, y: PVP_H / 2, r: 30 },
];

type PowerUpKind = 'shield_boost' | 'rapid_fire' | 'overcharge' | 'multishot';

interface ServerFighter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  shieldRegenDelay: number;
  guardTimer: number;
  guardCooldown: number;
  guardMaxCooldown: number;
  overchargeTimer: number;
  rapidFireTimer: number;
  multishotTimer: number;
  dashCharges: number;
  maxDashCharges: number;
  dashRecharge: number;
  dashRechargeTime: number;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;
  invulnTimer: number;
  strikeCooldown: number;
  strikeAnimTimer: number;
  strikeAngle: number;
  facingAngle: number;
  hurtFlash: number;
  autoFireCooldown: number;
  dashCritWindow: number;
  mx: number;
  my: number;
  strikeBuf: number;
  dashBuf: number;
  guardBuf: number;
}

interface ServerProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  owner: 1 | 2;
  damage: number;
  life: number;
  color: string;
}

interface ServerPowerUp {
  id: number;
  kind: PowerUpKind;
  x: number;
  y: number;
  r: number;
  life: number;
  maxLife: number;
}

interface BattleEvent {
  kind: 'hit' | 'block' | 'deflect' | 'dash' | 'strike' | 'auto_shot' | 'powerup' | 'round_over';
  x: number;
  y: number;
  color?: string;
  text?: string;
  role?: 1 | 2;
}

const MAX_SESSIONS = 200_000;
const MAX_ROOMS = 50_000;
const MAX_WAITING_ROOMS = 50_000;
const MAX_ACTIVE_INVITES_PER_SENDER = 20;
const MAX_ROOM_PROJECTILES = 200;
const MAX_ROOM_EVENTS = 24;
const MAX_PRESENCE_RETURN = 120;
const MAX_SERVER_PROJ_POOL = 2048;
const RECONNECT_GRACE_MS = 45_000;
const WAITING_ROOM_TTL_MS = 60 * 60 * 1000; // 1 hour (60 minutes / 3600 seconds)
const INVITE_TTL_MS = 60 * 60 * 1000; // 1 hour
const ROOM_IDLE_ACTIVE_MS = 15 * 60_000;
const ROOM_IDLE_FINISHED_MS = 10 * 60_000;

interface PlayerSession {
  playerId: string;
  tag: string;
  name: string;
  ws: WebSocket;
  roomId: string | null;
  waitingRoomCode: string | null;
  status: 'online' | 'in_battle';
  isAlive: boolean;
  disconnectedAt: number | null;
  lastChatAt: number;
  lastEmoteAt: number;
  lastInviteAt: number;
  lastRoomCreateAt: number;
  lastPresenceAt: number;
  lastVoiceAt: number;
  inputWindowStart: number;
  inputCount: number;
  rtcWindowStart: number;
  rtcCount: number;
}

interface ServerChatMessage {
  id: string;
  scope: 'lobby' | 'room';
  senderId: string;
  senderName: string;
  senderTag: string;
  text: string;
  timestamp: number;
  edited?: boolean;
}

const DEFAULT_WIN_TARGET = 10;
const MIN_WIN_TARGET = 1;
const MAX_WIN_TARGET = 999;
const MIN_SERIES_MATCHES = 1;
const MAX_SERIES_MATCHES = 999;

function sanitizeWinTarget(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return DEFAULT_WIN_TARGET;
  const n = Math.floor(raw);
  return Math.max(MIN_WIN_TARGET, Math.min(MAX_WIN_TARGET, n));
}

function sanitizeSeriesMatches(raw: unknown): number | undefined {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return undefined;
  const n = Math.floor(raw);
  return Math.max(MIN_SERIES_MATCHES, Math.min(MAX_SERIES_MATCHES, n));
}

interface PendingInvite {
  inviteId: string;
  fromId: string;
  targetId: string;
  winTarget: number;
  seriesMatches?: number;
  expiresAt: number;
}

interface WaitingRoom {
  code: string;
  hostId: string;
  winTarget: number;
  seriesMatches?: number;
  createdAt: number;
  expiresAt: number;
}

interface BattleRoom {
  roomId: string;
  p1Id: string;
  p2Id: string;
  p1Name: string;
  p2Name: string;
  p1Wins: number;
  p2Wins: number;
  winTarget: number;
  seriesMatches?: number;
  seriesFinished: boolean;
  roundNumber: number;
  winner: 1 | 2 | null;
  matchWinner: 1 | 2 | null;
  p1RematchReady: boolean;
  p2RematchReady: boolean;
  roundElapsed: number;
  powerUpSpawnTimer: number;
  nextEntityId: number;
  lastActivityAt: number;
  p1: ServerFighter;
  p2: ServerFighter;
  projectiles: ServerProjectile[];
  powerUps: ServerPowerUp[];
  pendingEvents: BattleEvent[];
  chatHistory: ServerChatMessage[];
  finished: boolean;
}

function createServerFighter(role: 1 | 2): ServerFighter {
  const x = role === 1 ? 135 : PVP_W - 135;
  const y = PVP_H / 2;
  const facing = role === 1 ? 0 : Math.PI;
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    r: 20,
    hp: 1000,
    maxHp: 1000,
    shield: 150,
    maxShield: 150,
    shieldRegenDelay: 0,
    guardTimer: 0,
    guardCooldown: 0,
    guardMaxCooldown: 3.2,
    overchargeTimer: 0,
    rapidFireTimer: 0,
    multishotTimer: 0,
    dashCharges: 2,
    maxDashCharges: 2,
    dashRecharge: 0,
    dashRechargeTime: 1.05,
    dashTimer: 0,
    dashDirX: Math.cos(facing),
    dashDirY: Math.sin(facing),
    invulnTimer: 0.7,
    strikeCooldown: 0,
    strikeAnimTimer: 0,
    strikeAngle: facing,
    facingAngle: facing,
    hurtFlash: 0,
    autoFireCooldown: 0.45,
    dashCritWindow: 0,
    mx: 0,
    my: 0,
    strikeBuf: 0,
    dashBuf: 0,
    guardBuf: 0,
  };
}

function normalizeAngle(a: number): number {
  let angle = a;
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

function computeServerLeadAngle(f: ServerFighter, foe: ServerFighter, projSpeed: number): number {
  const dx = foe.x - f.x;
  const dy = foe.y - f.y;
  const dist = Math.hypot(dx, dy);
  const tLead = Math.min(0.3, dist / Math.max(260, projSpeed)) * 0.8;
  return Math.atan2(foe.y + foe.vy * tLead - f.y, foe.x + foe.vx * tLead - f.x);
}

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Traveler';
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 22);
  return cleaned.length >= 2 ? cleaned : 'Traveler';
}

function sanitizePlayerId(raw: unknown): string {
  if (typeof raw === 'string' && /^[a-zA-Z0-9_-]{6,42}$/.test(raw)) {
    return raw;
  }
  return `p_${crypto.randomBytes(6).toString('hex')}`;
}

function makeShortTag(playerId: string): string {
  const hash = crypto.createHash('sha256').update(playerId).digest('hex');
  return hash.slice(0, 4).toUpperCase();
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const VALID_EMOTE_IDS = new Set([
  'cry',
  'laugh',
  'victory',
  'gg',
  'shocked',
  'angry',
  'wave',
  'cool',
  'heart',
  'thinking',
  'fire',
  'mindblown',
  'tease',
  'salute',
  'highfive',
  'sleepy',
  'scared',
  'party',
  'thumbsup',
  'shhh',
  'rofl',
  'wink',
  'smirk',
  'starstruck',
  'pleading',
  'sweat',
  'dizzy',
  'nerd',
  'king',
  'flex',
  'rock',
  'peace',
  'hundred',
  'bullseye',
  'lightning',
  'boom',
  'rocket',
  'gem',
  'clown',
  'ghost',
  'devil',
  'angel',
  'robot',
  'alien',
  'skull',
  'eyes',
  'rage',
  'eyeroll',
  'zipped',
  'medal',
]);

const sessions = new Map<string, PlayerSession>();
const disconnectedSessions = new Set<string>();
const invites = new Map<string, PendingInvite>();
const waitingRooms = new Map<string, WaitingRoom>();
const rooms = new Map<string, BattleRoom>();
const lobbyChatHistory: ServerChatMessage[] = [];
const MAX_LOBBY_CHAT_HISTORY = 30;
const MAX_ROOM_CHAT_HISTORY = 40;
const MAX_GROUP_LOBBY_PLAYERS = 50;
const serverProjectilePool: ServerProjectile[] = [];
let presenceFlushTimer: NodeJS.Timeout | null = null;

type GroupLobbyDurationSec = 10 | 20 | 30 | 50 | 60;

interface GroupLobbyMember {
  playerId: string;
  tag: string;
  name: string;
  bundleId: string;
  joinedAt: number;
}

const groupLobby: {
  maxPlayers: number;
  durationSec: GroupLobbyDurationSec;
  status: 'waiting' | 'counting';
  endsAt: number | null;
  members: Map<string, GroupLobbyMember>;
} = {
  maxPlayers: MAX_GROUP_LOBBY_PLAYERS,
  durationSec: 10,
  status: 'waiting',
  endsAt: null,
  members: new Map(),
};

function sanitizeGroupDuration(raw: unknown): GroupLobbyDurationSec {
  return raw === 20 ? 20 : raw === 30 ? 30 : raw === 50 ? 50 : raw === 60 ? 60 : 10;
}

function sanitizeBundleId(raw: unknown): string {
  if (typeof raw === 'string' && /^bundle-\d{2,3}$/.test(raw)) {
    return raw;
  }
  return 'bundle-01';
}

function buildGroupLobbyPayload() {
  return {
    type: 'group_lobby_state',
    lobby: {
      maxPlayers: groupLobby.maxPlayers,
      durationSec: groupLobby.durationSec,
      status: groupLobby.status,
      endsAt: groupLobby.endsAt,
      serverNow: Date.now(),
      participants: Array.from(groupLobby.members.values()).slice(0, MAX_GROUP_LOBBY_PLAYERS),
    },
  };
}

function broadcastGroupLobbyState(): void {
  const payload = JSON.stringify(buildGroupLobbyPayload());
  for (const s of sessions.values()) {
    if (
      s.status !== 'in_battle' &&
      s.disconnectedAt === null &&
      s.ws.readyState === WebSocket.OPEN
    ) {
      s.ws.send(payload);
    }
  }
}

function removePlayerFromGroupLobby(playerId: string): void {
  if (!groupLobby.members.has(playerId)) return;
  groupLobby.members.delete(playerId);
  if (groupLobby.members.size === 0) {
    groupLobby.status = 'waiting';
    groupLobby.endsAt = null;
  }
  broadcastGroupLobbyState();
}

function tickGroupLobbyAutoStart(nowMs: number): void {
  if (groupLobby.status !== 'counting' || groupLobby.endsAt === null || nowMs < groupLobby.endsAt) {
    return;
  }

  const usedDuration = groupLobby.durationSec;
  const activeSessions: PlayerSession[] = [];
  for (const member of groupLobby.members.values()) {
    const s = sessions.get(member.playerId);
    if (
      s &&
      s.disconnectedAt === null &&
      s.ws.readyState === WebSocket.OPEN &&
      s.status !== 'in_battle'
    ) {
      activeSessions.push(s);
    }
  }

  groupLobby.members.clear();
  groupLobby.status = 'waiting';
  groupLobby.endsAt = null;
  broadcastGroupLobbyState();

  if (activeSessions.length === 0) {
    return;
  }

  const totalCount = activeSessions.length;
  for (const s of activeSessions) {
    sendJson(s.ws, {
      type: 'group_lobby_launch_solo',
      groupSize: totalCount,
      durationSec: usedDuration,
    });
  }
}

function acquireRoomProjectile(
  room: BattleRoom,
  x: number,
  y: number,
  vx: number,
  vy: number,
  r: number,
  owner: 1 | 2,
  damage: number,
  life: number,
  color: string
): void {
  if (room.projectiles.length >= MAX_ROOM_PROJECTILES) return;
  const pooled = serverProjectilePool.pop();
  if (pooled) {
    pooled.id = room.nextEntityId++;
    pooled.x = x;
    pooled.y = y;
    pooled.vx = vx;
    pooled.vy = vy;
    pooled.r = r;
    pooled.owner = owner;
    pooled.damage = damage;
    pooled.life = life;
    pooled.color = color;
    room.projectiles.push(pooled);
    return;
  }
  room.projectiles.push({
    id: room.nextEntityId++,
    x,
    y,
    vx,
    vy,
    r,
    owner,
    damage,
    life,
    color,
  });
}

function releaseRoomProjectileAt(room: BattleRoom, index: number): void {
  const arr = room.projectiles;
  const item = arr[index];
  const last = arr.pop();
  if (index < arr.length && last) {
    arr[index] = last;
  }
  if (item && serverProjectilePool.length < MAX_SERVER_PROJ_POOL) {
    serverProjectilePool.push(item);
  }
}

function releaseAllRoomProjectiles(room: BattleRoom): void {
  while (room.projectiles.length > 0) {
    const item = room.projectiles.pop();
    if (item && serverProjectilePool.length < MAX_SERVER_PROJ_POOL) {
      serverProjectilePool.push(item);
    }
  }
}

function releaseRoomPowerUpAt(room: BattleRoom, index: number): void {
  const arr = room.powerUps;
  const last = arr.pop();
  if (index < arr.length && last) {
    arr[index] = last;
  }
}

function pushRoomEvent(room: BattleRoom, event: BattleEvent): void {
  if (room.pendingEvents.length >= MAX_ROOM_EVENTS) {
    if (event.kind === 'round_over') {
      room.pendingEvents[room.pendingEvents.length - 1] = event;
    }
    return;
  }
  room.pendingEvents.push(event);
}

function sanitizeChatText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220);
  return cleaned;
}

function sanitizeRtcPayload(
  signalType: 'offer' | 'answer' | 'ice' | 'hangup',
  raw: unknown
): Record<string, unknown> | null {
  if (signalType === 'hangup') return {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (signalType === 'offer' || signalType === 'answer') {
    const sdp = obj.sdp;
    const type = obj.type;
    if (typeof sdp !== 'string' || sdp.length === 0 || sdp.length > 64000) return null;
    if (type !== signalType) return null;
    return { type, sdp };
  }
  const candidate = obj.candidate;
  if (typeof candidate !== 'string' || candidate.length > 2048) return null;
  const sdpMid = typeof obj.sdpMid === 'string' ? obj.sdpMid.slice(0, 64) : null;
  const sdpMLineIndex =
    typeof obj.sdpMLineIndex === 'number' && Number.isInteger(obj.sdpMLineIndex) && obj.sdpMLineIndex >= 0
      ? obj.sdpMLineIndex
      : null;
  return { candidate, sdpMid, sdpMLineIndex };
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 20; attempt++) {
    const bytes = crypto.randomBytes(6);
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
    }
    if (!waitingRooms.has(code)) {
      return code;
    }
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function sanitizeRoomCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let text = raw.trim();
  const match = text.match(/[?&]room=([a-zA-Z0-9_-]+)/i);
  if (match && match[1]) {
    text = match[1];
  }
  const cleaned = text.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 10);
  return /^[A-Z0-9]{4,10}$/.test(cleaned) ? cleaned : '';
}

function clearWaitingRoomForSession(session: PlayerSession): void {
  if (!session.waitingRoomCode) return;
  const existing = waitingRooms.get(session.waitingRoomCode);
  if (existing && existing.hostId === session.playerId) {
    waitingRooms.delete(session.waitingRoomCode);
  }
  session.waitingRoomCode = null;
}

function buildPresenceList(
  rawQuery?: string,
  excludePlayerId?: string,
  limit: number = MAX_PRESENCE_RETURN
) {
  const q = typeof rawQuery === 'string' ? rawQuery.trim().toLowerCase().slice(0, 48) : '';
  const cleanQ = q.replace(/^#+/, '').trim();
  const ready: Array<{ playerId: string; tag: string; name: string; status: 'online' | 'in_battle' }> = [];
  const inBattle: Array<{ playerId: string; tag: string; name: string; status: 'online' | 'in_battle' }> = [];

  for (const s of sessions.values()) {
    if (s.disconnectedAt !== null) continue;
    if (excludePlayerId && s.playerId === excludePlayerId) continue;
    if (q) {
      const nameLow = s.name.toLowerCase();
      const tagLow = s.tag.toLowerCase();
      const idLow = s.playerId.toLowerCase();
      if (
        !nameLow.includes(q) &&
        !(cleanQ && tagLow.includes(cleanQ)) &&
        !`#${tagLow}`.includes(q) &&
        !`${nameLow}#${tagLow}`.includes(q) &&
        !(cleanQ && idLow.includes(cleanQ))
      ) {
        continue;
      }
    }
    const dto = {
      playerId: s.playerId,
      tag: s.tag,
      name: s.name,
      status: s.status,
    };
    if (s.status === 'online') {
      ready.push(dto);
      if (!q && ready.length >= limit) break;
    } else if (ready.length + inBattle.length < limit) {
      inBattle.push(dto);
    }
  }

  if (ready.length >= limit) {
    return ready.slice(0, limit);
  }
  const remaining = limit - ready.length;
  return remaining > 0 ? ready.concat(inBattle.slice(0, remaining)) : ready;
}

function flushPresenceBroadcast(): void {
  presenceFlushTimer = null;
  const list = buildPresenceList(undefined, undefined, MAX_PRESENCE_RETURN);
  const msg = JSON.stringify({ type: 'presence_list', players: list });
  for (const s of sessions.values()) {
    if (
      s.status !== 'in_battle' &&
      s.disconnectedAt === null &&
      s.ws.readyState === WebSocket.OPEN
    ) {
      s.ws.send(msg);
    }
  }
}

function schedulePresenceBroadcast(): void {
  if (presenceFlushTimer !== null) return;
  presenceFlushTimer = setTimeout(flushPresenceBroadcast, 1200);
}

function pickSafeServerOrbPosition(radius: number): { x: number; y: number } {
  const candidates = [
    { x: PVP_W / 2, y: PVP_H / 2 },
    { x: PVP_W / 2, y: 105 },
    { x: PVP_W / 2, y: PVP_H - 105 },
    { x: PVP_W / 2 - 135, y: PVP_H / 2 + (Math.random() - 0.5) * 180 },
    { x: PVP_W / 2 + 135, y: PVP_H / 2 + (Math.random() - 0.5) * 180 },
    { x: 520, y: 210 },
    { x: 520, y: PVP_H - 210 },
    { x: PVP_W - 520, y: 210 },
    { x: PVP_W - 520, y: PVP_H - 210 },
  ];
  for (let attempt = 0; attempt < 16; attempt++) {
    const base =
      attempt < 6
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : {
            x: 240 + Math.random() * (PVP_W - 480),
            y: 110 + Math.random() * (PVP_H - 220),
          };
    const jitterX = attempt < 6 ? (Math.random() - 0.5) * 44 : 0;
    const jitterY = attempt < 6 ? (Math.random() - 0.5) * 44 : 0;
    const x = clamp(base.x + jitterX, 140, PVP_W - 140);
    const y = clamp(base.y + jitterY, 100, PVP_H - 100);
    const clear = PILLARS.every((pil) => Math.hypot(x - pil.x, y - pil.y) >= pil.r + radius + 24);
    if (clear) return { x, y };
  }
  return { x: PVP_W / 2, y: PVP_H / 2 };
}

function spawnRoomPowerUp(room: BattleRoom, rawX?: number, rawY?: number): void {
  if (room.powerUps.length >= 2) return;
  const kinds: PowerUpKind[] = ['multishot', 'multishot', 'overcharge', 'rapid_fire', 'shield_boost'];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  const pos =
    rawX !== undefined && rawY !== undefined
      ? { x: rawX, y: rawY }
      : pickSafeServerOrbPosition(18);
  const orbLife = 16;
  room.powerUps.push({
    id: room.nextEntityId++,
    kind,
    x: pos.x,
    y: pos.y,
    r: 18,
    life: orbLife,
    maxLife: orbLife,
  });
}

function createRoom(
  p1Session: PlayerSession,
  p2Session: PlayerSession,
  winTarget: number = DEFAULT_WIN_TARGET,
  seriesMatches?: number
): BattleRoom | null {
  if (rooms.size >= MAX_ROOMS) {
    return null;
  }
  const safeSeries = sanitizeSeriesMatches(seriesMatches);
  const safeTarget = safeSeries ?? sanitizeWinTarget(winTarget);
  const roomId = `room_${crypto.randomBytes(5).toString('hex')}`;
  const room: BattleRoom = {
    roomId,
    p1Id: p1Session.playerId,
    p2Id: p2Session.playerId,
    p1Name: p1Session.name,
    p2Name: p2Session.name,
    p1Wins: 0,
    p2Wins: 0,
    winTarget: safeTarget,
    seriesMatches: safeSeries,
    seriesFinished: false,
    roundNumber: 1,
    winner: null,
    matchWinner: null,
    p1RematchReady: false,
    p2RematchReady: false,
    roundElapsed: 0,
    powerUpSpawnTimer: 6.5,
    nextEntityId: 1,
    lastActivityAt: Date.now(),
    p1: createServerFighter(1),
    p2: createServerFighter(2),
    projectiles: [],
    powerUps: [],
    pendingEvents: [],
    chatHistory: [],
    finished: false,
  };
  spawnRoomPowerUp(room, PVP_W / 2, PVP_H / 2);
  rooms.set(roomId, room);

  removePlayerFromGroupLobby(p1Session.playerId);
  removePlayerFromGroupLobby(p2Session.playerId);
  clearWaitingRoomForSession(p1Session);
  clearWaitingRoomForSession(p2Session);
  p1Session.roomId = roomId;
  p1Session.status = 'in_battle';
  p2Session.roomId = roomId;
  p2Session.status = 'in_battle';
  return room;
}

function resetRoomForNextRound(room: BattleRoom): void {
  releaseAllRoomProjectiles(room);
  if (room.seriesFinished || room.matchWinner !== null) {
    room.p1Wins = 0;
    room.p2Wins = 0;
    room.roundNumber = 1;
    room.matchWinner = null;
    room.seriesFinished = false;
  } else {
    room.roundNumber += 1;
  }
  room.winner = null;
  room.finished = false;
  room.p1RematchReady = false;
  room.p2RematchReady = false;
  room.roundElapsed = 0;
  room.powerUpSpawnTimer = 6.5;
  room.lastActivityAt = Date.now();
  room.p1 = createServerFighter(1);
  room.p2 = createServerFighter(2);
  room.powerUps = [];
  room.pendingEvents = [];
  spawnRoomPowerUp(room, PVP_W / 2, PVP_H / 2);
}

function buildRoomStatePayload(room: BattleRoom) {
  const toFighterDto = (f: ServerFighter) => ({
    x: Math.round(f.x * 10) / 10,
    y: Math.round(f.y * 10) / 10,
    vx: Math.round(f.vx),
    vy: Math.round(f.vy),
    hp: Math.max(0, Math.round(f.hp)),
    maxHp: f.maxHp,
    shield: Math.max(0, Math.round(f.shield)),
    maxShield: f.maxShield,
    facingAngle: Math.round(f.facingAngle * 1000) / 1000,
    strikeAnimTimer: Math.max(0, Math.round(f.strikeAnimTimer * 100) / 100),
    strikeAngle: Math.round(f.strikeAngle * 1000) / 1000,
    guardTimer: Math.max(0, Math.round(f.guardTimer * 100) / 100),
    guardReadyRatio: f.guardCooldown <= 0 ? 1 : Math.max(0, Math.min(1, 1 - f.guardCooldown / f.guardMaxCooldown)),
    dashCharges: f.dashCharges,
    maxDashCharges: f.maxDashCharges,
    dashRechargeRatio: f.dashRecharge / f.dashRechargeTime,
    dashTimer: Math.max(0, Math.round(f.dashTimer * 100) / 100),
    invulnTimer: Math.max(0, Math.round(f.invulnTimer * 100) / 100),
    hurtFlash: Math.max(0, Math.round(f.hurtFlash * 100) / 100),
    rapidFireTimer: Math.max(0, Math.round(f.rapidFireTimer * 10) / 10),
    overchargeTimer: Math.max(0, Math.round(f.overchargeTimer * 10) / 10),
    multishotTimer: Math.max(0, Math.round(f.multishotTimer * 10) / 10),
  });

  return {
    type: 'room_state',
    roomId: room.roomId,
    p1Name: room.p1Name,
    p2Name: room.p2Name,
    p1Wins: room.p1Wins,
    p2Wins: room.p2Wins,
    winTarget: room.winTarget,
    seriesMatches: room.seriesMatches,
    seriesFinished: room.seriesFinished,
    roundNumber: room.roundNumber,
    winner: room.winner,
    matchWinner: room.matchWinner,
    roundSeconds: Math.floor(room.roundElapsed),
    nextOrbIn: room.powerUps.length >= 2 ? 0 : Math.max(0, Math.ceil(room.powerUpSpawnTimer)),
    p1RematchReady: room.p1RematchReady,
    p2RematchReady: room.p2RematchReady,
    p1: toFighterDto(room.p1),
    p2: toFighterDto(room.p2),
    projectiles: room.projectiles.map((p) => ({
      x: Math.round(p.x * 10) / 10,
      y: Math.round(p.y * 10) / 10,
      vx: Math.round(p.vx),
      vy: Math.round(p.vy),
      r: p.r,
      owner: p.owner,
      color: p.color,
    })),
    powerUps: room.powerUps.map((pu) => ({
      kind: pu.kind,
      x: Math.round(pu.x),
      y: Math.round(pu.y),
      r: pu.r,
      life: Math.max(0, Math.round(pu.life * 10) / 10),
      maxLife: pu.maxLife,
    })),
    events: room.pendingEvents,
  };
}

function hurtServerFighter(room: BattleRoom, victimRole: 1 | 2, amount: number, knockAngle: number): void {
  if (room.finished) return;
  const f = victimRole === 1 ? room.p1 : room.p2;
  if (f.invulnTimer > 0) return;

  if (f.guardTimer > 0) {
    const chip = Math.max(0, Math.round(amount * 0.15));
    f.shield = Math.max(0, f.shield - chip);
    f.invulnTimer = 0.22;
    f.vx += Math.cos(knockAngle) * 90;
    f.vy += Math.sin(knockAngle) * 90;
    pushRoomEvent(room, { kind: 'block', x: f.x, y: f.y, color: '#38BDF8', text: 'GUARD!' });
    return;
  }

  f.shieldRegenDelay = 3.5;
  const absorbed = Math.min(f.shield, amount);
  f.shield -= absorbed;
  const hpDamage = amount - absorbed;
  if (hpDamage > 0) {
    f.hp = Math.max(0, f.hp - hpDamage);
  }
  f.invulnTimer = 0.22;
  f.hurtFlash = 0.16;
  f.vx += Math.cos(knockAngle) * 165;
  f.vy += Math.sin(knockAngle) * 165;

  pushRoomEvent(room, {
    kind: 'hit',
    x: f.x,
    y: f.y,
    color: hpDamage > 0 ? '#EF4444' : '#38BDF8',
    text: hpDamage > 0 ? `-${Math.round(hpDamage)}` : `-${Math.round(absorbed)}`,
    role: victimRole,
  });

  if (f.hp <= 0) {
    room.finished = true;
    room.winner = victimRole === 1 ? 2 : 1;
    if (room.winner === 1) room.p1Wins += 1;
    else room.p2Wins += 1;
    if (room.seriesMatches && room.seriesMatches > 0) {
      if (room.roundNumber >= room.seriesMatches) {
        room.seriesFinished = true;
        room.matchWinner =
          room.p1Wins > room.p2Wins ? 1 : room.p2Wins > room.p1Wins ? 2 : null;
      }
    } else {
      const wWins = room.winner === 1 ? room.p1Wins : room.p2Wins;
      if (wWins >= room.winTarget) {
        room.matchWinner = room.winner;
        room.seriesFinished = true;
      }
    }
    pushRoomEvent(room, {
      kind: 'round_over',
      x: f.x,
      y: f.y,
      role: room.winner,
    });
  }
}

function tickFighter(room: BattleRoom, role: 1 | 2, dt: number): void {
  const f = role === 1 ? room.p1 : room.p2;
  const foe = role === 1 ? room.p2 : room.p1;

  f.invulnTimer = Math.max(0, f.invulnTimer - dt);
  f.strikeCooldown = Math.max(0, f.strikeCooldown - dt);
  f.strikeAnimTimer = Math.max(0, f.strikeAnimTimer - dt);
  f.hurtFlash = Math.max(0, f.hurtFlash - dt);
  f.guardTimer = Math.max(0, f.guardTimer - dt);
  f.guardCooldown = Math.max(0, f.guardCooldown - dt);
  f.shieldRegenDelay = Math.max(0, f.shieldRegenDelay - dt);
  f.overchargeTimer = Math.max(0, f.overchargeTimer - dt);
  f.rapidFireTimer = Math.max(0, f.rapidFireTimer - dt);
  f.multishotTimer = Math.max(0, f.multishotTimer - dt);
  f.strikeBuf = Math.max(0, f.strikeBuf - dt);
  f.dashBuf = Math.max(0, f.dashBuf - dt);
  f.guardBuf = Math.max(0, f.guardBuf - dt);
  f.dashCritWindow = Math.max(0, f.dashCritWindow - dt);

  if (f.shieldRegenDelay <= 0 && f.shield < f.maxShield) {
    f.shield = Math.min(f.maxShield, f.shield + 6.5 * dt);
  }
  if (f.dashCharges < f.maxDashCharges) {
    f.dashRecharge += dt;
    if (f.dashRecharge >= f.dashRechargeTime) {
      f.dashCharges += 1;
      f.dashRecharge = 0;
    }
  }

  let mx = f.mx;
  let my = f.my;
  const mag = Math.hypot(mx, my);
  if (mag > 1) {
    mx /= mag;
    my /= mag;
  }

  const distToFoe = Math.hypot(foe.x - f.x, foe.y - f.y);
  if (distToFoe <= PVP_AUTO_RANGE + 140) {
    const targetAng = computeServerLeadAngle(f, foe, 940);
    const diff = normalizeAngle(targetAng - f.facingAngle);
    f.facingAngle = normalizeAngle(f.facingAngle + diff * (1 - Math.exp(-34 * dt)));
  } else if (mag > 0.1) {
    const targetAng = Math.atan2(my, mx);
    const diff = normalizeAngle(targetAng - f.facingAngle);
    f.facingAngle = normalizeAngle(f.facingAngle + diff * (1 - Math.exp(-26 * dt)));
  }

  if (f.dashBuf > 0 && f.dashCharges > 0 && f.dashTimer <= 0) {
    f.dashBuf = 0;
    f.dashCharges -= 1;
    f.dashTimer = 0.16;
    f.dashCritWindow = 0.4;
    f.invulnTimer = Math.max(f.invulnTimer, 0.28);
    if (mag > 0.1) {
      f.dashDirX = mx;
      f.dashDirY = my;
    } else {
      f.dashDirX = Math.cos(f.facingAngle);
      f.dashDirY = Math.sin(f.facingAngle);
    }
    pushRoomEvent(room, {
      kind: 'dash',
      x: f.x,
      y: f.y,
      color: role === 1 ? '#FDE68A' : '#FDA4AF',
      role,
    });
  }

  if (f.dashTimer > 0) {
    f.dashTimer -= dt;
    f.dashCritWindow = 0.26;
    f.vx = f.dashDirX * 1480;
    f.vy = f.dashDirY * 1480;
  } else {
    const moveSpeed = 740;
    const accel = 1 - Math.exp(-38 * dt);
    f.vx += (mx * moveSpeed - f.vx) * accel;
    f.vy += (my * moveSpeed - f.vy) * accel;
  }

  f.x = clamp(f.x + f.vx * dt, 66, PVP_W - 66);
  f.y = clamp(f.y + f.vy * dt, 66, PVP_H - 66);

  for (const pil of PILLARS) {
    const pdx = f.x - pil.x;
    const pdy = f.y - pil.y;
    const pdist = Math.hypot(pdx, pdy);
    const minDist = f.r + pil.r;
    if (pdist < minDist && pdist > 0.001) {
      const push = minDist - pdist;
      f.x += (pdx / pdist) * push;
      f.y += (pdy / pdist) * push;
    }
  }

  // Guard
  if (f.guardBuf > 0 && f.guardCooldown <= 0) {
    f.guardBuf = 0;
    f.guardTimer = 1.05;
    f.guardCooldown = f.guardMaxCooldown;
    f.shield = Math.min(f.maxShield, f.shield + 10);
    pushRoomEvent(room, {
      kind: 'block',
      x: f.x,
      y: f.y,
      color: role === 1 ? '#38BDF8' : '#F472B6',
      role,
    });
    for (const proj of room.projectiles) {
      if (proj.owner === role) continue;
      if (Math.hypot(proj.x - f.x, proj.y - f.y) <= 84) {
        proj.owner = role;
        proj.damage = Math.max(85, proj.damage * 2);
        proj.color = role === 1 ? '#FDE047' : '#F472B6';
        proj.life = 1.6;
        const ang = Math.atan2(proj.y - f.y, proj.x - f.x);
        const spd = Math.hypot(proj.vx, proj.vy) * 1.45;
        proj.vx = Math.cos(ang) * spd;
        proj.vy = Math.sin(ang) * spd;
        pushRoomEvent(room, { kind: 'deflect', x: proj.x, y: proj.y, color: proj.color });
      }
    }
  }

  // Manual Strike
  if (f.strikeBuf > 0 && f.strikeCooldown <= 0) {
    f.strikeBuf = 0;
    const isDashCrit = f.dashCritWindow > 0;
    const isOvercharged = f.overchargeTimer > 0;
    const isRapid = f.rapidFireTimer > 0;
    const isMultishot = f.multishotTimer > 0;
    f.dashCritWindow = 0;
    f.strikeCooldown = isOvercharged || isRapid ? 0.14 : 0.2;
    f.strikeAnimTimer = 0.2;
    f.strikeAngle = f.facingAngle;

    f.x = clamp(f.x + Math.cos(f.strikeAngle) * (isDashCrit ? 15 : 9), 66, PVP_W - 66);
    f.y = clamp(f.y + Math.sin(f.strikeAngle) * (isDashCrit ? 15 : 9), 66, PVP_H - 66);
    for (const pil of PILLARS) {
      const pdx = f.x - pil.x;
      const pdy = f.y - pil.y;
      const pdist = Math.hypot(pdx, pdy);
      const minDist = f.r + pil.r;
      if (pdist < minDist && pdist > 0.001) {
        f.x += (pdx / pdist) * (minDist - pdist);
        f.y += (pdy / pdist) * (minDist - pdist);
      }
    }

    pushRoomEvent(room, { kind: 'strike', x: f.x, y: f.y, role });

    const reach = 98 * (isDashCrit ? 1.12 : 1) * (isOvercharged ? 1.14 : 1);
    const dx = foe.x - f.x;
    const dy = foe.y - f.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= reach + foe.r) {
      const angleTo = Math.atan2(dy, dx);
      const diff = Math.abs(normalizeAngle(angleTo - f.strikeAngle));
      if (diff <= Math.PI * 0.5 || dist < f.r + foe.r + 12) {
        let dmg = 95;
        if (isDashCrit) dmg = Math.round(dmg * 1.4);
        if (isOvercharged) dmg = Math.round(dmg * 1.35);
        if (isMultishot) dmg = Math.round(dmg * 1.15);
        hurtServerFighter(room, role === 1 ? 2 : 1, dmg, angleTo);
      }
    }

    for (const proj of room.projectiles) {
      if (proj.owner === role) continue;
      const pdx = proj.x - f.x;
      const pdy = proj.y - f.y;
      const pdist = Math.hypot(pdx, pdy);
      if (pdist <= reach + proj.r + 12) {
        const angleTo = Math.atan2(pdy, pdx);
        const diff = Math.abs(normalizeAngle(angleTo - f.strikeAngle));
        if (diff <= Math.PI * 0.5 + 0.2) {
          proj.owner = role;
          proj.damage = Math.max(85, Math.round(proj.damage * 1.6));
          proj.color = role === 1 ? '#FDE047' : '#F472B6';
          proj.life = 1.6;
          const speed = Math.hypot(proj.vx, proj.vy) * 1.45;
          proj.vx = Math.cos(f.strikeAngle) * speed;
          proj.vy = Math.sin(f.strikeAngle) * speed;
          pushRoomEvent(room, { kind: 'deflect', x: proj.x, y: proj.y, color: proj.color });
        }
      }
    }

    const manualSpeed = isOvercharged || isDashCrit || isMultishot ? 990 : 900;
    const strikeShotAngle = computeServerLeadAngle(f, foe, manualSpeed);
    const muzzleX = f.x + Math.cos(strikeShotAngle) * (f.r + 6);
    const muzzleY = f.y + Math.sin(strikeShotAngle) * (f.r + 6);
    const perpX = -Math.sin(strikeShotAngle);
    const perpY = Math.cos(strikeShotAngle);
    const bonusCount =
      (isMultishot ? 1 : 0) + (isOvercharged ? 1 : 0) + (isRapid ? 1 : 0) + (isDashCrit ? 1 : 0);
    const manualCount = Math.min(8, 5 + bonusCount);
    const pattern = MANUAL_SPREAD[manualCount] ?? MANUAL_SPREAD[5];
    let orbDmg = 26;
    if (isDashCrit) orbDmg = 34;
    if (isOvercharged) orbDmg = 38;
    if (isMultishot) orbDmg += 8;

    for (let idx = 0; idx < pattern.angles.length; idx++) {
      const ang = strikeShotAngle + pattern.angles[idx];
      const lat = pattern.offsets[idx];
      acquireRoomProjectile(
        room,
        muzzleX + perpX * lat,
        muzzleY + perpY * lat,
        Math.cos(ang) * manualSpeed,
        Math.sin(ang) * manualSpeed,
        isOvercharged || isDashCrit || isMultishot ? 6.8 : 6,
        role,
        orbDmg,
        1.05,
        isMultishot
          ? '#22D3EE'
          : role === 1
          ? isDashCrit
            ? '#FDE047'
            : '#F59E0B'
          : isDashCrit
          ? '#FBCFE8'
          : '#F43F5E'
      );
    }
  }

  // Auto-fire from front toward opponent in range
  f.autoFireCooldown = Math.max(0, f.autoFireCooldown - dt);
  if (distToFoe <= PVP_AUTO_RANGE && f.autoFireCooldown <= 0 && f.hp > 0 && foe.hp > 0) {
    const isOvercharged = f.overchargeTimer > 0;
    const isRapid = f.rapidFireTimer > 0;
    const isMultishot = f.multishotTimer > 0;
    const bulletSpeed = isOvercharged || isRapid || isMultishot ? 1020 : 920;
    const shotAngle = computeServerLeadAngle(f, foe, bulletSpeed);
    const muzzleX = f.x + Math.cos(shotAngle) * (f.r + 5);
    const muzzleY = f.y + Math.sin(shotAngle) * (f.r + 5);
    const perpX = -Math.sin(shotAngle);
    const perpY = Math.cos(shotAngle);
    const bonusAuto = (isMultishot ? 2 : 0) + (isOvercharged ? 1 : 0) + (isRapid ? 1 : 0);
    const shotCount = Math.min(8, 4 + bonusAuto);
    const pattern = AUTO_SPREAD[shotCount] ?? AUTO_SPREAD[4];
    const dmg = 16 + (isMultishot ? 5 : 0) + (isOvercharged ? 7 : 0);
    const color =
      isMultishot
        ? '#22D3EE'
        : role === 1
        ? isRapid
          ? '#FB923C'
          : '#FBBF24'
        : isRapid
        ? '#F472B6'
        : '#FB7185';

    for (let idx = 0; idx < pattern.angles.length; idx++) {
      const ang = shotAngle + pattern.angles[idx];
      const lat = pattern.offsets[idx];
      acquireRoomProjectile(
        room,
        muzzleX + perpX * lat,
        muzzleY + perpY * lat,
        Math.cos(ang) * bulletSpeed,
        Math.sin(ang) * bulletSpeed,
        isOvercharged || isMultishot ? 5.8 : 5.0,
        role,
        dmg,
        0.92,
        color
      );
    }
    f.autoFireCooldown = (isOvercharged ? 0.11 : 0.138) / (isRapid ? 1.65 : 1);
    pushRoomEvent(room, { kind: 'auto_shot', x: muzzleX, y: muzzleY, role });
  }
}

function cleanupSessionAndInvites(session: PlayerSession): void {
  removePlayerFromGroupLobby(session.playerId);
  clearWaitingRoomForSession(session);
  leaveRoomForSession(session);
  disconnectedSessions.delete(session.playerId);
  sessions.delete(session.playerId);
  for (const [invId, inv] of invites.entries()) {
    if (inv.fromId === session.playerId || inv.targetId === session.playerId) {
      invites.delete(invId);
    }
  }
  schedulePresenceBroadcast();
}

function tickRooms(dt: number): void {
  const now = Date.now();
  tickGroupLobbyAutoStart(now);

  if (disconnectedSessions.size > 0) {
    for (const pid of disconnectedSessions) {
      const s = sessions.get(pid);
      if (!s || s.disconnectedAt === null) {
        disconnectedSessions.delete(pid);
        continue;
      }
      if (now - s.disconnectedAt >= RECONNECT_GRACE_MS) {
        cleanupSessionAndInvites(s);
      }
    }
  }

  for (const [invId, inv] of invites.entries()) {
    if (inv.expiresAt <= now) {
      invites.delete(invId);
    }
  }
  for (const [code, wr] of waitingRooms.entries()) {
    if (wr.expiresAt <= now) {
      waitingRooms.delete(code);
      const host = sessions.get(wr.hostId);
      if (host && host.waitingRoomCode === code) {
        host.waitingRoomCode = null;
        if (host.disconnectedAt === null) {
          sendJson(host.ws, { type: 'room_cancelled', code });
        } else if (!host.roomId) {
          cleanupSessionAndInvites(host);
        }
      }
    }
  }

  for (const room of rooms.values()) {
    const s1 = sessions.get(room.p1Id);
    const s2 = sessions.get(room.p2Id);
    if (!s1 && !s2) {
      releaseAllRoomProjectiles(room);
      room.chatHistory.length = 0;
      rooms.delete(room.roomId);
      continue;
    }

    const idleLimit = room.finished ? ROOM_IDLE_FINISHED_MS : ROOM_IDLE_ACTIVE_MS;
    if (now - room.lastActivityAt >= idleLimit) {
      releaseAllRoomProjectiles(room);
      room.chatHistory.length = 0;
      if (s1 && s1.roomId === room.roomId) {
        s1.roomId = null;
        s1.status = 'online';
        if (s1.disconnectedAt === null) {
          sendJson(s1.ws, { type: 'opponent_left', roomId: room.roomId, leaverName: 'Idle Timeout' });
        }
      }
      if (s2 && s2.roomId === room.roomId) {
        s2.roomId = null;
        s2.status = 'online';
        if (s2.disconnectedAt === null) {
          sendJson(s2.ws, { type: 'opponent_left', roomId: room.roomId, leaverName: 'Idle Timeout' });
        }
      }
      rooms.delete(room.roomId);
      schedulePresenceBroadcast();
      continue;
    }

    if (!room.finished) {
      room.roundElapsed += dt;
      tickFighter(room, 1, dt);
      tickFighter(room, 2, dt);

      // Keep fighters separated
      const dx = room.p2.x - room.p1.x;
      const dy = room.p2.y - room.p1.y;
      const dist = Math.hypot(dx, dy);
      const minSep = room.p1.r + room.p2.r + 2;
      if (dist < minSep && dist > 0.001) {
        const overlap = (minSep - dist) * 0.5;
        const nx = dx / dist;
        const ny = dy / dist;
        room.p1.x = clamp(room.p1.x - nx * overlap, 66, PVP_W - 66);
        room.p1.y = clamp(room.p1.y - ny * overlap, 66, PVP_H - 66);
        room.p2.x = clamp(room.p2.x + nx * overlap, 66, PVP_W - 66);
        room.p2.y = clamp(room.p2.y + ny * overlap, 66, PVP_H - 66);
      }

      // Power-ups (O(1) swap-and-pop)
      if (room.powerUps.length < 2) {
        room.powerUpSpawnTimer -= dt;
        if (room.powerUpSpawnTimer <= 0) {
          room.powerUpSpawnTimer = 7.5 + Math.random() * 3;
          spawnRoomPowerUp(room);
        }
      }
      for (let i = room.powerUps.length - 1; i >= 0; i--) {
        const pu = room.powerUps[i];
        pu.life -= dt;
        if (pu.life <= 0) {
          releaseRoomPowerUpAt(room, i);
          continue;
        }
        const d1 = Math.hypot(room.p1.x - pu.x, room.p1.y - pu.y);
        const d2 = Math.hypot(room.p2.x - pu.x, room.p2.y - pu.y);
        const picker: 1 | 2 | null =
          d1 <= room.p1.r + pu.r + 8 ? 1 : d2 <= room.p2.r + pu.r + 8 ? 2 : null;
        if (picker) {
          const puKind = pu.kind;
          const puX = pu.x;
          const puY = pu.y;
          releaseRoomPowerUpAt(room, i);
          const f = picker === 1 ? room.p1 : room.p2;
          if (puKind === 'shield_boost') {
            f.shield = Math.min(f.maxShield, f.shield + 60);
            f.hp = Math.min(f.maxHp, f.hp + 75);
            pushRoomEvent(room, { kind: 'powerup', x: puX, y: puY, color: '#38BDF8', text: '+60 SHIELD / +75 HP!' });
          } else if (puKind === 'rapid_fire') {
            f.rapidFireTimer = 8.0;
            pushRoomEvent(room, { kind: 'powerup', x: puX, y: puY, color: '#FB923C', text: 'RAPID +SHOT!' });
          } else if (puKind === 'multishot') {
            f.multishotTimer = 9.0;
            pushRoomEvent(room, { kind: 'powerup', x: puX, y: puY, color: '#22D3EE', text: '3+ BULLET ORB!' });
          } else {
            f.overchargeTimer = 8.0;
            pushRoomEvent(room, { kind: 'powerup', x: puX, y: puY, color: '#FACC15', text: 'OVERCHARGE!' });
          }
        }
      }

      // Projectiles (pooled + O(1) swap-and-pop)
      for (let i = room.projectiles.length - 1; i >= 0; i--) {
        const proj = room.projectiles[i];
        proj.life -= dt;
        proj.x += proj.vx * dt;
        proj.y += proj.vy * dt;

        if (proj.life <= 0 || proj.x < 36 || proj.x > PVP_W - 36 || proj.y < 36 || proj.y > PVP_H - 36) {
          releaseRoomProjectileAt(room, i);
          continue;
        }

        let hitPillar = false;
        for (const pil of PILLARS) {
          if (Math.hypot(proj.x - pil.x, proj.y - pil.y) <= pil.r + proj.r) {
            releaseRoomProjectileAt(room, i);
            hitPillar = true;
            break;
          }
        }
        if (hitPillar) continue;

        const foe = proj.owner === 1 ? room.p2 : room.p1;
        const victimRole: 1 | 2 = proj.owner === 1 ? 2 : 1;
        if (Math.hypot(proj.x - foe.x, proj.y - foe.y) <= foe.r + proj.r) {
          if (foe.invulnTimer <= 0) {
            hurtServerFighter(room, victimRole, proj.damage, Math.atan2(proj.vy, proj.vx));
          }
          releaseRoomProjectileAt(room, i);
        }
      }
    }

    const statePayload = buildRoomStatePayload(room);
    if (s1 && s1.disconnectedAt === null) sendJson(s1.ws, statePayload);
    if (s2 && s2.disconnectedAt === null) sendJson(s2.ws, statePayload);
    room.pendingEvents.length = 0;
  }
}

function leaveRoomForSession(session: PlayerSession): void {
  if (!session.roomId) return;
  const room = rooms.get(session.roomId);
  session.roomId = null;
  session.status = 'online';
  if (!room) return;

  releaseAllRoomProjectiles(room);
  const otherId = room.p1Id === session.playerId ? room.p2Id : room.p1Id;
  const other = sessions.get(otherId);
  if (other) {
    other.roomId = null;
    other.status = 'online';
    if (other.disconnectedAt === null) {
      sendJson(other.ws, {
        type: 'opponent_left',
        roomId: room.roomId,
        leaverName: session.name,
      });
    }
  }
  room.chatHistory.length = 0;
  rooms.delete(room.roomId);
  schedulePresenceBroadcast();
}

async function bootstrap(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      onlinePlayers: sessions.size,
      activeRooms: rooms.size,
      waitingRooms: waitingRooms.size,
    });
  });

  app.get('/api/online/players', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    res.json({ players: buildPresenceList(q) });
  });

  app.post('/api/localize-content', express.json({ limit: '64kb' }), async (req, res) => {
    if (!ai) {
      res.status(503).json({ error: 'Localization service unavailable' });
      return;
    }

    const lang = typeof req.body?.lang === 'string' ? req.body.lang.trim().slice(0, 24) : '';
    const languageName =
      typeof req.body?.languageName === 'string' ? req.body.languageName.trim().slice(0, 80) : lang;
    const guideSections = Array.isArray(req.body?.guideSections) ? req.body.guideSections : null;
    const bestiary =
      req.body?.bestiary && typeof req.body.bestiary === 'object' ? req.body.bestiary : null;

    if (!lang || !guideSections || !bestiary) {
      res.status(400).json({ error: 'Invalid localization payload' });
      return;
    }

    const cached = localizedContentCache.get(lang);
    if (cached) {
      res.json(cached);
      return;
    }

    try {
      let pending = localizedInflight.get(lang);
      if (!pending) {
        pending = (async () => {
          const prompt = `Translate the following action-game guide sections and enemy bestiary JSON from English into natural, idiomatic ${languageName} (language code "${lang}"). Preserve JSON keys and array structure verbatim, keep game terms clear and natural, and translate every string value accurately. Input JSON:\n${JSON.stringify({ guideSections, bestiary })}`;
          const interaction = await ai.interactions.create({
            model: 'gemini-4-hydrogen',
            input: prompt,
            system_instruction:
              'You are a precise game localization engine. Return ONLY valid JSON matching the exact input structure with all human-facing text translated into the target language.',
            response_format: { type: 'text', mime_type: 'application/json' },
            generation_config: { thinking_level: 'low' },
            store: false,
          });
          const rawText = interaction.output_text?.trim() || '';
          const parsed = JSON.parse(rawText) as {
            guideSections?: unknown[];
            bestiary?: Record<string, unknown>;
          };
          if (Array.isArray(parsed?.guideSections) && parsed?.bestiary && typeof parsed.bestiary === 'object') {
            const clean = {
              guideSections: parsed.guideSections,
              bestiary: parsed.bestiary,
            };
            localizedContentCache.set(lang, clean);
            return clean;
          }
          return null;
        })().finally(() => {
          localizedInflight.delete(lang);
        });
        localizedInflight.set(lang, pending);
      }

      const result = await pending;
      if (!result) {
        res.status(502).json({ error: 'Failed to parse localized content' });
        return;
      }
      res.json(result);
    } catch (err) {
      console.error('Localization error:', err);
      res.status(502).json({ error: 'Localization request failed' });
    }
  });

  app.post('/api/localize-pack', express.json({ limit: '160kb' }), async (req, res) => {
    if (!ai) {
      res.status(503).json({ error: 'Localization service unavailable' });
      return;
    }

    const lang = typeof req.body?.lang === 'string' ? req.body.lang.trim().slice(0, 24) : '';
    const languageName =
      typeof req.body?.languageName === 'string' ? req.body.languageName.trim().slice(0, 80) : lang;
    const bucket = typeof req.body?.bucket === 'string' ? req.body.bucket.trim().slice(0, 40) : 'default';
    const rawEntries = req.body?.entries;

    if (!lang || !rawEntries || typeof rawEntries !== 'object' || Array.isArray(rawEntries)) {
      res.status(400).json({ error: 'Invalid localization pack payload' });
      return;
    }

    const cleanEntries: Record<string, string> = {};
    let count = 0;
    for (const [k, v] of Object.entries(rawEntries)) {
      if (typeof v === 'string' && v.trim() && count < 220) {
        cleanEntries[k.slice(0, 96)] = v.slice(0, 600);
        count++;
      }
    }

    if (count === 0) {
      res.json({ translations: {} });
      return;
    }

    const hash = crypto.createHash('sha1').update(JSON.stringify(cleanEntries)).digest('hex').slice(0, 10);
    const cacheKey = `${lang}:${bucket}:${hash}`;
    const cached = packLocaleCache.get(cacheKey);
    if (cached) {
      res.json({ translations: cached });
      return;
    }

    try {
      let pending = packLocaleInflight.get(cacheKey);
      if (!pending) {
        pending = (async () => {
          const prompt = `Translate every string value in the JSON object below from English into natural, idiomatic ${languageName} (locale code "${lang}").
Rules:
1. Return ONLY a flat JSON object with the exact same keys as the input.
2. Preserve all {placeholder} tokens verbatim (for example {lv}, {n}, {name}, {wins}, {target}, {shots}, {bullet}, {shape}, {cadence}, {power}, {blast}, {hp}, {shield}, {req}).
3. Keep numbers and units adapted appropriately, and use natural, crisp game terminology in ${languageName}.
4. Do NOT leave English words untranslated unless they are alphanumeric proper model codes like "X", "V", or "MK-X".
Input JSON:
${JSON.stringify(cleanEntries)}`;

          const interaction = await ai.interactions.create({
            model: 'gemini-4-hydrogen',
            input: prompt,
            system_instruction:
              'You are an expert game UI & item localization engine. Output ONLY valid JSON mapping every input key to its natural translation in the target language.',
            response_format: { type: 'text', mime_type: 'application/json' },
            generation_config: { thinking_level: 'low' },
            store: false,
          });

          const rawText = (interaction.output_text || '')
            .trim()
            .replace(/^```json\s*/i, '')
            .replace(/^```\s*/i, '')
            .replace(/```$/i, '')
            .trim();
          const parsed = JSON.parse(rawText) as Record<string, unknown>;
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            return null;
          }

          const out: Record<string, string> = {};
          for (const key of Object.keys(cleanEntries)) {
            const val = parsed[key];
            if (typeof val === 'string' && val.trim()) {
              out[key] = val.trim();
            }
          }

          if (Object.keys(out).length > 0) {
            if (packLocaleCache.size >= 800) {
              const firstKey = packLocaleCache.keys().next().value;
              if (firstKey) packLocaleCache.delete(firstKey);
            }
            packLocaleCache.set(cacheKey, out);
            return out;
          }
          return null;
        })().finally(() => {
          packLocaleInflight.delete(cacheKey);
        });
        packLocaleInflight.set(cacheKey, pending);
      }

      const translations = await pending;
      if (!translations) {
        res.status(502).json({ error: 'Failed to parse localized pack' });
        return;
      }
      res.json({ translations });
    } catch (err) {
      console.error('Pack localization error:', err);
      res.status(502).json({ error: 'Pack localization request failed' });
    }
  });

  app.post('/api/tts', express.json({ limit: '16kb' }), async (req, res) => {
    if (!audioAi) {
      res.status(503).json({ error: 'Neural TTS unavailable' });
      return;
    }

    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const locale =
      typeof req.body?.locale === 'string' && /^[a-zA-Z]{2,4}(-[a-zA-Z0-9]{2,8})*$/.test(req.body.locale.trim())
        ? req.body.locale.trim()
        : 'en-US';
    const voice =
      typeof req.body?.voice === 'string' && ['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir'].includes(req.body.voice)
        ? req.body.voice
        : 'Kore';

    if (!rawText || rawText.length > 700) {
      res.status(400).json({ error: 'Invalid TTS text length' });
      return;
    }

    const cacheKey = `${locale}|${voice}|${rawText}`;
    const cachedWav = neuralTtsCache.get(cacheKey);
    if (cachedWav) {
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('X-TTS-Voice', `${voice} (${locale})`);
      res.send(cachedWav);
      return;
    }

    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: rawText,
            annotations: [
              {
                type: 'speech_metadata',
                style: 'Warm, sweet, gentle, clear, melodic female game guide narrator',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: locale,
              voice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'Empty TTS audio output' });
        return;
      }

      const wavBuffer = Buffer.from(audio.data, 'base64');
      if (neuralTtsCache.size >= MAX_TTS_CACHE) {
        const oldestKey = neuralTtsCache.keys().next().value;
        if (oldestKey) neuralTtsCache.delete(oldestKey);
      }
      neuralTtsCache.set(cacheKey, wavBuffer);

      res.setHeader('Content-Type', audio.mime_type || 'audio/wav');
      res.setHeader('X-TTS-Voice', `${voice} (${locale})`);
      res.send(wavBuffer);
    } catch (err) {
      console.error('Neural TTS error:', err);
      res.status(502).json({ error: 'Neural TTS generation failed' });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: 96 * 1024,
  });

  wss.on('connection', (ws) => {
    let currentSession: PlayerSession | null = null;
    let isSocketAlive = true;

    ws.on('pong', () => {
      isSocketAlive = true;
      if (currentSession) currentSession.isAlive = true;
    });

    ws.on('message', (raw) => {
      isSocketAlive = true;
      if (currentSession) currentSession.isAlive = true;

      let msg: Record<string, unknown>;
      try {
        const parsed = JSON.parse(raw.toString());
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
        msg = parsed as Record<string, unknown>;
      } catch {
        return;
      }

      const type = msg.type;
      if (typeof type !== 'string') return;

      if (type === 'ping') {
        sendJson(ws, { type: 'pong' });
        return;
      }

      if (type === 'hello') {
        const playerId = sanitizePlayerId(msg.playerId);
        const name = sanitizeName(msg.name);
        const existing = sessions.get(playerId);

        if (!existing && sessions.size >= MAX_SESSIONS) {
          sendJson(ws, { type: 'room_error', message: 'Server is at capacity. Please try again shortly.' });
          try {
            ws.close(1013, 'Server busy');
          } catch {
            // ignore
          }
          return;
        }

        // Seamless 12s reconnect into an active BattleRoom
        if (existing && existing.roomId && rooms.has(existing.roomId)) {
          const prevWs = existing.ws;
          existing.ws = ws;
          existing.disconnectedAt = null;
          existing.isAlive = true;
          existing.name = name;
          disconnectedSessions.delete(playerId);
          currentSession = existing;

          if (prevWs !== ws) {
            try {
              prevWs.close(1000, 'Reconnected session');
            } catch {
              // ignore
            }
          }

          const room = rooms.get(existing.roomId)!;
          if (room.p1Id === existing.playerId) room.p1Name = existing.name;
          else if (room.p2Id === existing.playerId) room.p2Name = existing.name;
          room.lastActivityAt = Date.now();

          const role: 1 | 2 = room.p1Id === existing.playerId ? 1 : 2;
          const otherId = role === 1 ? room.p2Id : room.p1Id;
          const other = sessions.get(otherId);
          if (other && other.disconnectedAt === null) {
            sendJson(other.ws, {
              type: 'opponent_reconnected',
              roomId: room.roomId,
              playerName: existing.name,
            });
          }

          sendJson(ws, {
            type: 'welcome',
            playerId: existing.playerId,
            tag: existing.tag,
            name: existing.name,
          });
          sendJson(ws, {
            type: 'chat_history',
            scope: 'lobby',
            messages: lobbyChatHistory,
          });
          sendJson(ws, {
            type: 'chat_history',
            scope: 'room',
            messages: room.chatHistory,
          });
          sendJson(ws, {
            type: 'room_joined',
            roomId: room.roomId,
            role,
            p1Name: room.p1Name,
            p2Name: room.p2Name,
            state: buildRoomStatePayload(room),
          });
          schedulePresenceBroadcast();
          return;
        }

        let preservedWaitingRoom: WaitingRoom | null = null;
        const now = Date.now();
        for (const wr of waitingRooms.values()) {
          if (wr.hostId === playerId && wr.expiresAt > now) {
            preservedWaitingRoom = wr;
            break;
          }
        }

        if (existing && existing.ws !== ws) {
          if (!preservedWaitingRoom) {
            clearWaitingRoomForSession(existing);
          } else {
            existing.waitingRoomCode = null;
          }
          leaveRoomForSession(existing);
          disconnectedSessions.delete(existing.playerId);
          try {
            existing.ws.close(1000, 'Replaced by newer connection');
          } catch {
            // ignore
          }
        }

        currentSession = {
          playerId,
          tag: makeShortTag(playerId),
          name,
          ws,
          roomId: null,
          waitingRoomCode: preservedWaitingRoom ? preservedWaitingRoom.code : null,
          status: 'online',
          isAlive: true,
          disconnectedAt: null,
          lastChatAt: 0,
          lastEmoteAt: 0,
          lastInviteAt: 0,
          lastRoomCreateAt: 0,
          lastPresenceAt: 0,
          lastVoiceAt: 0,
          inputWindowStart: now,
          inputCount: 0,
          rtcWindowStart: now,
          rtcCount: 0,
        };
        sessions.set(playerId, currentSession);
        sendJson(ws, {
          type: 'welcome',
          playerId: currentSession.playerId,
          tag: currentSession.tag,
          name: currentSession.name,
        });
        if (preservedWaitingRoom) {
          sendJson(ws, {
            type: 'room_created',
            code: preservedWaitingRoom.code,
            createdAt: preservedWaitingRoom.createdAt,
            expiresAt: preservedWaitingRoom.expiresAt,
          });
        }
        sendJson(ws, {
          type: 'chat_history',
          scope: 'lobby',
          messages: lobbyChatHistory,
        });
        sendJson(ws, {
          type: 'presence_list',
          players: buildPresenceList(undefined, currentSession.playerId),
        });
        sendJson(ws, buildGroupLobbyPayload());
        schedulePresenceBroadcast();
        return;
      }

      if (!currentSession) return;

      if (type === 'presence_refresh') {
        const now = Date.now();
        if (now - currentSession.lastPresenceAt < 400) {
          return;
        }
        currentSession.lastPresenceAt = now;
        const q = typeof msg.q === 'string' ? msg.q : undefined;
        sendJson(ws, {
          type: 'presence_list',
          players: buildPresenceList(q, currentSession.playerId),
        });
        return;
      }

      if (type === 'update_name') {
        currentSession.name = sanitizeName(msg.name);
        if (currentSession.roomId) {
          const room = rooms.get(currentSession.roomId);
          if (room) {
            if (room.p1Id === currentSession.playerId) room.p1Name = currentSession.name;
            else if (room.p2Id === currentSession.playerId) room.p2Name = currentSession.name;
          }
        }
        const groupMember = groupLobby.members.get(currentSession.playerId);
        if (groupMember) {
          groupMember.name = currentSession.name;
          broadcastGroupLobbyState();
        }
        sendJson(ws, {
          type: 'welcome',
          playerId: currentSession.playerId,
          tag: currentSession.tag,
          name: currentSession.name,
        });
        schedulePresenceBroadcast();
        return;
      }

      if (type === 'group_lobby_join') {
        if (currentSession.status === 'in_battle') {
          sendJson(ws, { type: 'room_error', message: 'You are already in a battle.' });
          return;
        }
        if (
          msg.durationSec === 10 ||
          msg.durationSec === 20 ||
          msg.durationSec === 30 ||
          msg.durationSec === 50 ||
          msg.durationSec === 60
        ) {
          if (groupLobby.status === 'waiting' || groupLobby.members.size === 0) {
            groupLobby.durationSec = sanitizeGroupDuration(msg.durationSec);
          }
        }
        const bundleId = sanitizeBundleId(msg.bundleId);
        const existingMember = groupLobby.members.get(currentSession.playerId);
        if (existingMember) {
          existingMember.name = currentSession.name;
          existingMember.bundleId = bundleId;
        } else {
          if (groupLobby.members.size >= MAX_GROUP_LOBBY_PLAYERS) {
            sendJson(ws, { type: 'room_error', message: 'Group lobby is full (50/50).' });
            return;
          }
          groupLobby.members.set(currentSession.playerId, {
            playerId: currentSession.playerId,
            tag: currentSession.tag,
            name: currentSession.name,
            bundleId,
            joinedAt: Date.now(),
          });
        }
        if (groupLobby.status === 'waiting') {
          groupLobby.status = 'counting';
          groupLobby.endsAt = Date.now() + groupLobby.durationSec * 1000;
        }
        broadcastGroupLobbyState();
        return;
      }

      if (type === 'group_lobby_leave') {
        removePlayerFromGroupLobby(currentSession.playerId);
        return;
      }

      if (type === 'group_lobby_set_timer') {
        const nextDuration = sanitizeGroupDuration(msg.durationSec);
        groupLobby.durationSec = nextDuration;
        if (groupLobby.status === 'counting' && groupLobby.members.size > 0) {
          groupLobby.endsAt = Date.now() + nextDuration * 1000;
        }
        broadcastGroupLobbyState();
        return;
      }

      if (type === 'invite_send') {
        const now = Date.now();
        if (now - currentSession.lastInviteAt < 450) {
          return;
        }
        currentSession.lastInviteAt = now;

        const targetId = typeof msg.targetId === 'string' ? msg.targetId : '';
        if (!targetId || targetId === currentSession.playerId) return;
        const target = sessions.get(targetId);
        if (!target || target.disconnectedAt !== null) {
          sendJson(ws, { type: 'invite_error', message: 'Player is no longer online.' });
          return;
        }
        if (currentSession.status === 'in_battle' || target.status === 'in_battle') {
          sendJson(ws, { type: 'invite_error', message: 'Player is already in a battle.' });
          return;
        }

        let activeSenderInvites = 0;
        for (const inv of invites.values()) {
          if (inv.fromId === currentSession.playerId) {
            if (inv.targetId === targetId) {
              sendJson(ws, { type: 'invite_sent', inviteId: inv.inviteId, targetId, targetName: target.name });
              return;
            }
            activeSenderInvites += 1;
          }
        }
        if (activeSenderInvites >= MAX_ACTIVE_INVITES_PER_SENDER) {
          sendJson(ws, { type: 'invite_error', message: 'Too many pending invites. Wait a moment.' });
          return;
        }

        const seriesMatches = sanitizeSeriesMatches(msg.seriesMatches);
        const winTarget = seriesMatches ?? sanitizeWinTarget(msg.winTarget);
        const inviteId = `inv_${crypto.randomBytes(5).toString('hex')}`;
        invites.set(inviteId, {
          inviteId,
          fromId: currentSession.playerId,
          targetId,
          winTarget,
          seriesMatches,
          expiresAt: now + INVITE_TTL_MS,
        });

        sendJson(ws, {
          type: 'invite_sent',
          inviteId,
          targetId,
          targetName: target.name,
        });
        sendJson(target.ws, {
          type: 'invite_received',
          inviteId,
          fromId: currentSession.playerId,
          fromName: currentSession.name,
          fromTag: currentSession.tag,
          winTarget,
          seriesMatches,
        });
        return;
      }

      if (type === 'invite_respond') {
        const inviteId = typeof msg.inviteId === 'string' ? msg.inviteId : '';
        const accept = msg.accept === true;
        const invite = invites.get(inviteId);
        if (!invite || invite.targetId !== currentSession.playerId) {
          return;
        }
        invites.delete(inviteId);
        const sender = sessions.get(invite.fromId);
        if (!sender || sender.disconnectedAt !== null) {
          if (accept) {
            sendJson(ws, { type: 'invite_error', message: 'Challenger disconnected.' });
          }
          return;
        }

        if (!accept) {
          sendJson(sender.ws, {
            type: 'invite_declined',
            inviteId,
            targetName: currentSession.name,
          });
          return;
        }

        if (sender.status === 'in_battle' || currentSession.status === 'in_battle') {
          sendJson(ws, { type: 'invite_error', message: 'Match is no longer available.' });
          return;
        }

        const room = createRoom(sender, currentSession, invite.winTarget, invite.seriesMatches);
        if (!room) {
          sendJson(ws, { type: 'invite_error', message: 'Battle arenas are currently full. Try again shortly.' });
          return;
        }
        const initialState = buildRoomStatePayload(room);

        sendJson(sender.ws, {
          type: 'room_joined',
          roomId: room.roomId,
          role: 1,
          p1Name: room.p1Name,
          p2Name: room.p2Name,
          state: initialState,
        });
        sendJson(currentSession.ws, {
          type: 'room_joined',
          roomId: room.roomId,
          role: 2,
          p1Name: room.p1Name,
          p2Name: room.p2Name,
          state: initialState,
        });
        schedulePresenceBroadcast();
        return;
      }

      if (type === 'battle_input') {
        if (!currentSession.roomId) return;
        const now = Date.now();
        if (now - currentSession.inputWindowStart >= 1000) {
          currentSession.inputWindowStart = now;
          currentSession.inputCount = 0;
        }
        currentSession.inputCount += 1;
        if (currentSession.inputCount > 48) return;

        const room = rooms.get(currentSession.roomId);
        if (!room || room.finished) return;
        const fighter =
          room.p1Id === currentSession.playerId
            ? room.p1
            : room.p2Id === currentSession.playerId
            ? room.p2
            : null;
        if (!fighter) return;

        room.lastActivityAt = now;
        const mx = typeof msg.mx === 'number' && Number.isFinite(msg.mx) ? clamp(msg.mx, -1, 1) : 0;
        const my = typeof msg.my === 'number' && Number.isFinite(msg.my) ? clamp(msg.my, -1, 1) : 0;
        fighter.mx = mx;
        fighter.my = my;
        if (msg.strike === true) fighter.strikeBuf = 0.14;
        if (msg.dash === true) fighter.dashBuf = 0.14;
        if (msg.guard === true) fighter.guardBuf = 0.18;
        return;
      }

      if (type === 'battle_rematch') {
        if (!currentSession.roomId) return;
        const room = rooms.get(currentSession.roomId);
        if (!room) return;
        room.lastActivityAt = Date.now();
        if (room.p1Id === currentSession.playerId) room.p1RematchReady = true;
        else if (room.p2Id === currentSession.playerId) room.p2RematchReady = true;
        else return;

        const s1 = sessions.get(room.p1Id);
        const s2 = sessions.get(room.p2Id);
        if (room.p1RematchReady && room.p2RematchReady) {
          resetRoomForNextRound(room);
          const nextState = buildRoomStatePayload(room);
          if (s1 && s1.disconnectedAt === null) sendJson(s1.ws, { type: 'room_rematch_start', state: nextState });
          if (s2 && s2.disconnectedAt === null) sendJson(s2.ws, { type: 'room_rematch_start', state: nextState });
        } else {
          const stateSnap = buildRoomStatePayload(room);
          if (s1 && s1.disconnectedAt === null) sendJson(s1.ws, stateSnap);
          if (s2 && s2.disconnectedAt === null) sendJson(s2.ws, stateSnap);
        }
        return;
      }

      if (type === 'room_create') {
        const now = Date.now();
        if (currentSession.status === 'in_battle') {
          sendJson(ws, { type: 'room_error', message: 'You are already in a battle.' });
          return;
        }
        const seriesMatches = sanitizeSeriesMatches(msg.seriesMatches);
        const winTarget = seriesMatches ?? sanitizeWinTarget(msg.winTarget);
        if (currentSession.waitingRoomCode && waitingRooms.has(currentSession.waitingRoomCode)) {
          const existingWaiting = waitingRooms.get(currentSession.waitingRoomCode)!;
          if (existingWaiting.expiresAt > now) {
            existingWaiting.winTarget = winTarget;
            existingWaiting.seriesMatches = seriesMatches;
            sendJson(ws, {
              type: 'room_created',
              code: currentSession.waitingRoomCode,
              createdAt: existingWaiting.createdAt,
              expiresAt: existingWaiting.expiresAt,
              seriesMatches: existingWaiting.seriesMatches,
            });
            return;
          }
          waitingRooms.delete(currentSession.waitingRoomCode);
          currentSession.waitingRoomCode = null;
        }
        if (now - currentSession.lastRoomCreateAt < 800) {
          return;
        }
        currentSession.lastRoomCreateAt = now;
        if (waitingRooms.size >= MAX_WAITING_ROOMS) {
          sendJson(ws, { type: 'room_error', message: 'Too many active rooms. Please try again shortly.' });
          return;
        }
        const code = generateRoomCode();
        const createdAt = now;
        const expiresAt = now + WAITING_ROOM_TTL_MS;
        waitingRooms.set(code, {
          code,
          hostId: currentSession.playerId,
          winTarget,
          seriesMatches,
          createdAt,
          expiresAt,
        });
        currentSession.waitingRoomCode = code;
        sendJson(ws, {
          type: 'room_created',
          code,
          createdAt,
          expiresAt,
          seriesMatches,
        });
        return;
      }

      if (type === 'room_cancel') {
        const oldCode = currentSession.waitingRoomCode;
        clearWaitingRoomForSession(currentSession);
        if (oldCode) {
          sendJson(ws, { type: 'room_cancelled', code: oldCode });
        }
        return;
      }

      if (type === 'room_join') {
        const code = sanitizeRoomCode(msg.code);
        if (!code) {
          sendJson(ws, { type: 'room_error', message: 'Please enter a valid 4–10 character room code.' });
          return;
        }
        const waiting = waitingRooms.get(code);
        if (!waiting || waiting.expiresAt <= Date.now()) {
          if (waiting) waitingRooms.delete(code);
          sendJson(ws, { type: 'room_error', message: 'Room code not found or expired.' });
          return;
        }
        const host = sessions.get(waiting.hostId);
        if (!host || host.disconnectedAt !== null || host.ws.readyState !== WebSocket.OPEN) {
          sendJson(ws, {
            type: 'room_error',
            message: 'Host is temporarily away or switching apps. Room stays valid for 1 hour — try again in a moment!',
          });
          return;
        }
        if (host.playerId === currentSession.playerId) {
          sendJson(ws, { type: 'room_error', message: 'You are hosting this room. Share the link or code with your friend!' });
          return;
        }
        if (host.status === 'in_battle' || currentSession.status === 'in_battle') {
          sendJson(ws, { type: 'room_error', message: 'Player is already in a battle.' });
          return;
        }

        const room = createRoom(host, currentSession, waiting.winTarget, waiting.seriesMatches);
        if (!room) {
          sendJson(ws, { type: 'room_error', message: 'Battle arenas are currently full. Try again shortly.' });
          return;
        }
        waitingRooms.delete(code);
        const initialState = buildRoomStatePayload(room);

        sendJson(host.ws, {
          type: 'room_joined',
          roomId: room.roomId,
          role: 1,
          p1Name: room.p1Name,
          p2Name: room.p2Name,
          state: initialState,
        });
        sendJson(currentSession.ws, {
          type: 'room_joined',
          roomId: room.roomId,
          role: 2,
          p1Name: room.p1Name,
          p2Name: room.p2Name,
          state: initialState,
        });
        schedulePresenceBroadcast();
        return;
      }

      if (type === 'chat_send') {
        const now = Date.now();
        if (now - currentSession.lastChatAt < 300) {
          return;
        }
        const text = sanitizeChatText(msg.text);
        if (!text) return;
        const scope = msg.scope === 'room' ? 'room' : 'lobby';
        currentSession.lastChatAt = now;

        const chatMsg: ServerChatMessage = {
          id: `msg_${crypto.randomBytes(5).toString('hex')}`,
          scope,
          senderId: currentSession.playerId,
          senderName: currentSession.name,
          senderTag: currentSession.tag,
          text,
          timestamp: now,
        };

        if (scope === 'room') {
          if (!currentSession.roomId) return;
          const room = rooms.get(currentSession.roomId);
          if (!room) return;
          room.chatHistory.push(chatMsg);
          if (room.chatHistory.length > MAX_ROOM_CHAT_HISTORY) {
            room.chatHistory.splice(0, room.chatHistory.length - MAX_ROOM_CHAT_HISTORY);
          }
          const s1 = sessions.get(room.p1Id);
          const s2 = sessions.get(room.p2Id);
          if (s1 && s1.disconnectedAt === null) sendJson(s1.ws, { type: 'chat_message', message: chatMsg });
          if (s2 && s2.disconnectedAt === null) sendJson(s2.ws, { type: 'chat_message', message: chatMsg });
          return;
        }

        lobbyChatHistory.push(chatMsg);
        if (lobbyChatHistory.length > MAX_LOBBY_CHAT_HISTORY) {
          lobbyChatHistory.splice(0, lobbyChatHistory.length - MAX_LOBBY_CHAT_HISTORY);
        }
        const chatPayload = JSON.stringify({ type: 'chat_message', message: chatMsg });
        for (const s of sessions.values()) {
          if (
            s.status !== 'in_battle' &&
            s.disconnectedAt === null &&
            s.ws.readyState === WebSocket.OPEN
          ) {
            s.ws.send(chatPayload);
          }
        }
        return;
      }

      if (type === 'chat_delete') {
        const now = Date.now();
        if (now - currentSession.lastChatAt < 180) {
          return;
        }
        const messageId = typeof msg.messageId === 'string' ? msg.messageId : '';
        if (!/^msg_[a-f0-9]{10}$/.test(messageId)) return;
        const scope = msg.scope === 'room' ? 'room' : 'lobby';
        currentSession.lastChatAt = now;

        if (scope === 'room') {
          if (!currentSession.roomId) return;
          const room = rooms.get(currentSession.roomId);
          if (!room) return;
          const idx = room.chatHistory.findIndex((m) => m.id === messageId);
          if (idx === -1 || room.chatHistory[idx].senderId !== currentSession.playerId) return;
          room.chatHistory.splice(idx, 1);
          const s1 = sessions.get(room.p1Id);
          const s2 = sessions.get(room.p2Id);
          const payload = { type: 'chat_delete', scope: 'room' as const, messageId };
          if (s1 && s1.disconnectedAt === null) sendJson(s1.ws, payload);
          if (s2 && s2.disconnectedAt === null) sendJson(s2.ws, payload);
          return;
        }

        const idx = lobbyChatHistory.findIndex((m) => m.id === messageId);
        if (idx === -1 || lobbyChatHistory[idx].senderId !== currentSession.playerId) return;
        lobbyChatHistory.splice(idx, 1);
        const deletePayload = JSON.stringify({
          type: 'chat_delete',
          scope: 'lobby',
          messageId,
        });
        for (const s of sessions.values()) {
          if (
            s.status !== 'in_battle' &&
            s.disconnectedAt === null &&
            s.ws.readyState === WebSocket.OPEN
          ) {
            s.ws.send(deletePayload);
          }
        }
        return;
      }

      if (type === 'chat_edit') {
        const now = Date.now();
        if (now - currentSession.lastChatAt < 180) {
          return;
        }
        const messageId = typeof msg.messageId === 'string' ? msg.messageId : '';
        if (!/^msg_[a-f0-9]{10}$/.test(messageId)) return;
        const text = sanitizeChatText(msg.text);
        if (!text) return;
        const scope = msg.scope === 'room' ? 'room' : 'lobby';
        currentSession.lastChatAt = now;

        if (scope === 'room') {
          if (!currentSession.roomId) return;
          const room = rooms.get(currentSession.roomId);
          if (!room) return;
          const target = room.chatHistory.find((m) => m.id === messageId);
          if (!target || target.senderId !== currentSession.playerId) return;
          target.text = text;
          target.edited = true;
          const s1 = sessions.get(room.p1Id);
          const s2 = sessions.get(room.p2Id);
          const payload = {
            type: 'chat_edit',
            scope: 'room' as const,
            messageId,
            text,
            edited: true,
          };
          if (s1 && s1.disconnectedAt === null) sendJson(s1.ws, payload);
          if (s2 && s2.disconnectedAt === null) sendJson(s2.ws, payload);
          return;
        }

        const target = lobbyChatHistory.find((m) => m.id === messageId);
        if (!target || target.senderId !== currentSession.playerId) return;
        target.text = text;
        target.edited = true;
        const editPayload = JSON.stringify({
          type: 'chat_edit',
          scope: 'lobby',
          messageId,
          text,
          edited: true,
        });
        for (const s of sessions.values()) {
          if (
            s.status !== 'in_battle' &&
            s.disconnectedAt === null &&
            s.ws.readyState === WebSocket.OPEN
          ) {
            s.ws.send(editPayload);
          }
        }
        return;
      }

      if (type === 'emote_send') {
        const now = Date.now();
        if (now - currentSession.lastEmoteAt < 380) {
          return;
        }
        const emoteId = typeof msg.emoteId === 'string' ? msg.emoteId : '';
        if (!VALID_EMOTE_IDS.has(emoteId)) return;
        const scope = msg.scope === 'room' ? 'room' : 'lobby';
        currentSession.lastEmoteAt = now;

        if (scope === 'room') {
          if (!currentSession.roomId) return;
          const room = rooms.get(currentSession.roomId);
          if (!room) return;
          const role: 1 | 2 = room.p1Id === currentSession.playerId ? 1 : 2;
          const event = {
            id: `emo_${crypto.randomBytes(5).toString('hex')}`,
            scope: 'room' as const,
            emoteId,
            senderId: currentSession.playerId,
            senderName: currentSession.name,
            senderTag: currentSession.tag,
            role,
            timestamp: now,
          };
          const payload = JSON.stringify({ type: 'emote_event', event });
          const s1 = sessions.get(room.p1Id);
          const s2 = sessions.get(room.p2Id);
          if (s1 && s1.disconnectedAt === null && s1.ws.readyState === WebSocket.OPEN) {
            s1.ws.send(payload);
          }
          if (s2 && s2.disconnectedAt === null && s2.ws.readyState === WebSocket.OPEN) {
            s2.ws.send(payload);
          }
          return;
        }

        const event = {
          id: `emo_${crypto.randomBytes(5).toString('hex')}`,
          scope: 'lobby' as const,
          emoteId,
          senderId: currentSession.playerId,
          senderName: currentSession.name,
          senderTag: currentSession.tag,
          timestamp: now,
        };
        const payload = JSON.stringify({ type: 'emote_event', event });
        for (const s of sessions.values()) {
          if (
            s.status !== 'in_battle' &&
            s.disconnectedAt === null &&
            s.ws.readyState === WebSocket.OPEN
          ) {
            s.ws.send(payload);
          }
        }
        return;
      }

      if (type === 'rtc_signal') {
        if (!currentSession.roomId) return;
        const now = Date.now();
        if (now - currentSession.rtcWindowStart >= 2000) {
          currentSession.rtcWindowStart = now;
          currentSession.rtcCount = 0;
        }
        currentSession.rtcCount += 1;
        if (currentSession.rtcCount > 60) return;

        const room = rooms.get(currentSession.roomId);
        if (!room) return;
        const rawSignalType = msg.signalType;
        if (
          rawSignalType !== 'offer' &&
          rawSignalType !== 'answer' &&
          rawSignalType !== 'ice' &&
          rawSignalType !== 'hangup'
        ) {
          return;
        }
        const safePayload = sanitizeRtcPayload(rawSignalType, msg.payload);
        if (safePayload === null) return;

        const otherId = room.p1Id === currentSession.playerId ? room.p2Id : room.p1Id;
        const other = sessions.get(otherId);
        if (other && other.disconnectedAt === null) {
          sendJson(other.ws, {
            type: 'rtc_signal',
            roomId: room.roomId,
            fromId: currentSession.playerId,
            signalType: rawSignalType,
            payload: safePayload,
          });
        }
        return;
      }

      if (type === 'voice_state') {
        if (!currentSession.roomId) return;
        const now = Date.now();
        if (now - currentSession.lastVoiceAt < 80) return;
        currentSession.lastVoiceAt = now;

        const room = rooms.get(currentSession.roomId);
        if (!room) return;
        const otherId = room.p1Id === currentSession.playerId ? room.p2Id : room.p1Id;
        const other = sessions.get(otherId);
        if (other && other.disconnectedAt === null) {
          sendJson(other.ws, {
            type: 'peer_voice_state',
            roomId: room.roomId,
            fromId: currentSession.playerId,
            micMuted: msg.micMuted === true,
            speaking: msg.speaking === true,
            voiceReady: msg.voiceReady === true,
          });
        }
        return;
      }

      if (type === 'battle_leave') {
        leaveRoomForSession(currentSession);
      }
    });

    ws.on('close', () => {
      if (!currentSession) return;
      const latest = sessions.get(currentSession.playerId);
      if (latest && latest.ws === ws) {
        if (latest.roomId && rooms.has(latest.roomId)) {
          latest.disconnectedAt = Date.now();
          disconnectedSessions.add(latest.playerId);
          const room = rooms.get(latest.roomId);
          if (room) {
            const otherId = room.p1Id === latest.playerId ? room.p2Id : room.p1Id;
            const other = sessions.get(otherId);
            if (other && other.disconnectedAt === null) {
              sendJson(other.ws, {
                type: 'opponent_reconnecting',
                roomId: room.roomId,
                playerName: latest.name,
              });
            }
          }
          schedulePresenceBroadcast();
          return;
        }
        if (latest.waitingRoomCode && waitingRooms.has(latest.waitingRoomCode)) {
          const wr = waitingRooms.get(latest.waitingRoomCode)!;
          if (wr.expiresAt > Date.now()) {
            latest.disconnectedAt = Date.now();
            schedulePresenceBroadcast();
            return;
          }
        }
        clearWaitingRoomForSession(latest);
        cleanupSessionAndInvites(latest);
      }
    });

    // Keep track of socket liveness for Cloud Run proxy timeouts
    (ws as WebSocket & { _isAliveRef?: () => boolean })._isAliveRef = () => isSocketAlive;
  });

  // WebSocket ping/pong keepalive every 20s to prevent Cloud Run / mobile proxy idle drops
  const keepaliveInterval = setInterval(() => {
    for (const session of sessions.values()) {
      if (session.disconnectedAt !== null) continue;
      if (!session.isAlive) {
        try {
          session.ws.terminate();
        } catch {
          // ignore
        }
        continue;
      }
      session.isAlive = false;
      if (session.ws.readyState === WebSocket.OPEN) {
        try {
          session.ws.ping();
        } catch {
          // ignore
        }
      }
    }
  }, 20_000);

  // 30 Hz authoritative room simulation tick
  let lastTick = performance.now();
  const tickInterval = setInterval(() => {
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.005, (now - lastTick) / 1000));
    lastTick = now;
    if (
      rooms.size > 0 ||
      invites.size > 0 ||
      waitingRooms.size > 0 ||
      disconnectedSessions.size > 0 ||
      groupLobby.status === 'counting'
    ) {
      tickRooms(dt);
    }
  }, 33);

  let isShuttingDown = false;
  const shutdown = () => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    clearInterval(keepaliveInterval);
    clearInterval(tickInterval);
    if (presenceFlushTimer !== null) {
      clearTimeout(presenceFlushTimer);
      presenceFlushTimer = null;
    }
    serverProjectilePool.length = 0;
    try {
      wss.close();
    } catch {
      // ignore
    }
    try {
      server.close(() => process.exit(0));
    } catch {
      process.exit(0);
    }
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/ws')) {
        return next();
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        return res.sendFile(indexHtml);
      }
      return res.status(404).send('App build not found');
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
