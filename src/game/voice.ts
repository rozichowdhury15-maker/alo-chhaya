import { multiplayerClient, PeerVoiceStateMessage, RtcSignalMessage } from './multiplayer';
import { VoiceStateSnapshot } from './types';

export const INITIAL_VOICE_STATE: VoiceStateSnapshot = {
  status: 'idle',
  micAvailable: false,
  micPermissionDenied: false,
  myMicMuted: false,
  remoteMuted: false,
  mySpeaking: false,
  peerSpeaking: false,
  peerMicMuted: false,
  peerVoiceReady: false,
};

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun3.l.google.com:19302' },
  { urls: 'stun:stun4.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:global.stun.twilio.com:3478' },
  { urls: 'stun:stun.stunprotocol.org:3478' },
];

function preferClearOpusSdp(sdp: string): string {
  if (!sdp) return sdp;
  const lines = sdp.split(/\r\n/);
  const opusLine = lines.find((line) => /a=rtpmap:(\d+)\s+opus\/48000/i.test(line));
  if (!opusLine) return sdp;
  const match = opusLine.match(/a=rtpmap:(\d+)\s+opus\/48000/i);
  const pt = match?.[1];
  if (!pt) return sdp;
  const fmtpPrefix = `a=fmtp:${pt} `;
  let updated = false;
  const out = lines.map((line) => {
    if (!line.startsWith(fmtpPrefix)) return line;
    updated = true;
    const rawParams = line.slice(fmtpPrefix.length).trim();
    const map = new Map<string, string>();
    for (const part of rawParams.split(';')) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const eq = trimmed.indexOf('=');
      if (eq >= 0) {
        map.set(trimmed.slice(0, eq).trim(), trimmed.slice(eq + 1).trim());
      } else {
        map.set(trimmed, '');
      }
    }
    map.set('minptime', '10');
    map.set('useinbandfec', '1');
    map.set('usedtx', '0');
    map.set('maxaveragebitrate', '44000');
    const serialized = Array.from(map.entries())
      .map(([k, v]) => (v ? `${k}=${v}` : k))
      .join(';');
    return `${fmtpPrefix}${serialized}`;
  });
  if (!updated) {
    const idx = out.findIndex((line) => line.startsWith(`a=rtpmap:${pt} `));
    if (idx >= 0) {
      out.splice(idx + 1, 0, `${fmtpPrefix}minptime=10;useinbandfec=1;usedtx=0;maxaveragebitrate=44000`);
    }
  }
  return out.join('\r\n');
}

export class VoiceChatManager {
  private roomId: string | null = null;
  private role: 1 | 2 = 1;
  private pc: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private remoteAudioEl: HTMLAudioElement | null = null;
  private audioSender: RTCRtpSender | null = null;
  private pendingCandidates: RTCIceCandidateInit[] = [];
  private signalChain: Promise<void> = Promise.resolve();
  private makingOffer = false;

  private audioCtx: AudioContext | null = null;
  private localSourceNode: MediaStreamAudioSourceNode | null = null;
  private remoteSourceNode: MediaStreamAudioSourceNode | null = null;
  private localAnalyser: AnalyserNode | null = null;
  private remoteAnalyser: AnalyserNode | null = null;
  private localData: Uint8Array<ArrayBuffer> | null = null;
  private remoteData: Uint8Array<ArrayBuffer> | null = null;
  private meterTimer: number | null = null;
  private disconnectRetryTimer: number | null = null;
  private peerSpeakingHoldUntil = 0;
  private lastSentVoiceKey = '';

  private snapshot: VoiceStateSnapshot = { ...INITIAL_VOICE_STATE };
  private listener: ((snap: VoiceStateSnapshot) => void) | null = null;

  public subscribe(listener: (snap: VoiceStateSnapshot) => void): () => void {
    this.listener = listener;
    listener({ ...this.snapshot });
    return () => {
      if (this.listener === listener) {
        this.listener = null;
      }
    };
  }

  public getSnapshot(): VoiceStateSnapshot {
    return { ...this.snapshot };
  }

  public async start(roomId: string, role: 1 | 2): Promise<void> {
    this.stop();

    if (typeof window === 'undefined' || typeof RTCPeerConnection === 'undefined') {
      this.updateSnapshot({
        ...INITIAL_VOICE_STATE,
        status: 'unsupported',
      });
      return;
    }

    this.roomId = roomId;
    this.role = role;
    this.pendingCandidates = [];
    this.signalChain = Promise.resolve();
    this.lastSentVoiceKey = '';

    this.updateSnapshot({
      ...INITIAL_VOICE_STATE,
      status: 'connecting',
    });

    const pc = new RTCPeerConnection({
      iceServers: ICE_SERVERS,
      iceCandidatePoolSize: 4,
      bundlePolicy: 'max-bundle',
    });
    this.pc = pc;

    pc.onicecandidate = (event) => {
      if (this.pc !== pc || !event.candidate || !this.roomId) return;
      multiplayerClient.sendRtcSignal('ice', {
        candidate: event.candidate.candidate,
        sdpMid: event.candidate.sdpMid,
        sdpMLineIndex: event.candidate.sdpMLineIndex,
      });
    };

    pc.oniceconnectionstatechange = () => {
      if (this.pc !== pc) return;
      const st = pc.iceConnectionState;
      if (st === 'connected' || st === 'completed') {
        if (this.disconnectRetryTimer !== null) {
          window.clearTimeout(this.disconnectRetryTimer);
          this.disconnectRetryTimer = null;
        }
        this.updateSnapshot({ status: 'connected' });
        this.syncVoiceStateToPeer(true);
      } else if (st === 'failed') {
        if (this.disconnectRetryTimer !== null) {
          window.clearTimeout(this.disconnectRetryTimer);
          this.disconnectRetryTimer = null;
        }
        this.updateSnapshot({ status: 'error' });
        if (this.role === 1) {
          void this.renegotiate(true);
        }
      } else if (st === 'disconnected') {
        this.updateSnapshot({ status: 'connecting', peerSpeaking: false });
        if (this.disconnectRetryTimer === null) {
          this.disconnectRetryTimer = window.setTimeout(() => {
            this.disconnectRetryTimer = null;
            if (this.pc === pc && pc.iceConnectionState === 'disconnected') {
              void this.renegotiate(true);
            }
          }, 2500);
        }
      }
    };

    pc.onconnectionstatechange = () => {
      if (this.pc !== pc) return;
      if (pc.connectionState === 'connected') {
        if (this.disconnectRetryTimer !== null) {
          window.clearTimeout(this.disconnectRetryTimer);
          this.disconnectRetryTimer = null;
        }
        this.updateSnapshot({ status: 'connected' });
        this.syncVoiceStateToPeer(true);
      } else if (pc.connectionState === 'failed') {
        this.updateSnapshot({ status: 'error' });
      }
    };

    pc.ontrack = (event) => {
      if (this.pc !== pc) return;
      const stream = event.streams[0] ?? new MediaStream([event.track]);
      this.attachRemoteStream(stream);
    };

    // Prepare hidden remote audio playback element
    const audioEl = document.createElement('audio');
    audioEl.autoplay = true;
    audioEl.setAttribute('playsinline', 'true');
    audioEl.muted = this.snapshot.remoteMuted;
    audioEl.volume = 1;
    audioEl.style.display = 'none';
    document.body.appendChild(audioEl);
    this.remoteAudioEl = audioEl;

    // Request microphone gently; fall back to receive-only if user denies or device has no mic
    await this.captureLocalMic(false);

    if (this.pc !== pc) return;

    if (this.localStream) {
      const track = this.localStream.getAudioTracks()[0];
      if (track) {
        track.enabled = !this.snapshot.myMicMuted;
        this.audioSender = pc.addTrack(track, this.localStream);
      }
    } else {
      const transceiver = pc.addTransceiver('audio', { direction: 'sendrecv' });
      this.audioSender = transceiver.sender;
    }

    if (this.audioSender && typeof this.audioSender.getParameters === 'function') {
      try {
        const params = this.audioSender.getParameters();
        if (!params.encodings || params.encodings.length === 0) {
          params.encodings = [{}];
        }
        params.encodings[0].maxBitrate = 48000;
        void this.audioSender.setParameters(params).catch(() => {});
      } catch {
        // ignore unsupported setParameters
      }
    }

    this.startAudioActivityMeter();
    this.syncVoiceStateToPeer(true);

    if (this.role === 1) {
      await this.renegotiate(false);
    }
  }

  public stop(): void {
    if (this.roomId) {
      multiplayerClient.sendVoiceState({
        micMuted: true,
        speaking: false,
        voiceReady: false,
      });
    }

    this.roomId = null;
    this.pendingCandidates = [];
    this.makingOffer = false;
    this.audioSender = null;
    this.lastSentVoiceKey = '';
    this.peerSpeakingHoldUntil = 0;

    if (this.disconnectRetryTimer !== null) {
      window.clearTimeout(this.disconnectRetryTimer);
      this.disconnectRetryTimer = null;
    }

    if (this.meterTimer !== null) {
      window.clearInterval(this.meterTimer);
      this.meterTimer = null;
    }

    if (this.localStream) {
      for (const t of this.localStream.getTracks()) {
        try {
          t.stop();
        } catch {
          // ignore
        }
      }
      this.localStream = null;
    }

    if (this.remoteStream) {
      for (const t of this.remoteStream.getTracks()) {
        try {
          t.stop();
        } catch {
          // ignore
        }
      }
      this.remoteStream = null;
    }

    if (this.remoteAudioEl) {
      try {
        this.remoteAudioEl.pause();
        this.remoteAudioEl.srcObject = null;
        this.remoteAudioEl.remove();
      } catch {
        // ignore
      }
      this.remoteAudioEl = null;
    }

    if (this.pc) {
      this.pc.onicecandidate = null;
      this.pc.oniceconnectionstatechange = null;
      this.pc.onconnectionstatechange = null;
      this.pc.ontrack = null;
      try {
        this.pc.close();
      } catch {
        // ignore
      }
      this.pc = null;
    }

    try {
      this.localSourceNode?.disconnect();
      this.localAnalyser?.disconnect();
      this.remoteSourceNode?.disconnect();
      this.remoteAnalyser?.disconnect();
    } catch {
      // ignore
    }
    this.localSourceNode = null;
    this.remoteSourceNode = null;

    if (this.audioCtx) {
      try {
        void this.audioCtx.close();
      } catch {
        // ignore
      }
      this.audioCtx = null;
    }
    this.localAnalyser = null;
    this.remoteAnalyser = null;
    this.localData = null;
    this.remoteData = null;

    this.updateSnapshot({ ...INITIAL_VOICE_STATE });
  }

  public unlockPlayback(): void {
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().catch(() => {});
    }
    if (this.remoteAudioEl && !this.snapshot.remoteMuted) {
      void this.remoteAudioEl.play().catch(() => {});
    }
  }

  public async retryVoice(): Promise<void> {
    this.unlockPlayback();
    if (!this.roomId) return;
    if (!this.pc || this.pc.connectionState === 'closed') {
      await this.start(this.roomId, this.role);
      return;
    }
    if (!this.localStream || this.localStream.getAudioTracks().length === 0) {
      const ok = await this.captureLocalMic(false);
      if (ok && this.localStream && this.pc) {
        const track = this.localStream.getAudioTracks()[0];
        if (track) {
          track.enabled = !this.snapshot.myMicMuted;
          if (this.audioSender) {
            await this.audioSender.replaceTrack(track).catch(() => {});
          } else {
            this.audioSender = this.pc.addTrack(track, this.localStream);
          }
        }
      }
    }
    this.updateSnapshot({ status: 'connecting' });
    await this.renegotiate(true);
  }

  public async toggleMyMic(): Promise<void> {
    this.unlockPlayback();
    if (!this.pc || !this.roomId) return;

    if (!this.localStream || this.localStream.getAudioTracks().length === 0) {
      const ok = await this.captureLocalMic(true);
      if (ok && this.localStream && this.pc) {
        const track = this.localStream.getAudioTracks()[0];
        if (track) {
          track.enabled = true;
          if (this.audioSender) {
            await this.audioSender.replaceTrack(track).catch(() => {});
          } else {
            this.audioSender = this.pc.addTrack(track, this.localStream);
            await this.renegotiate(false);
          }
          this.updateSnapshot({
            micAvailable: true,
            micPermissionDenied: false,
            myMicMuted: false,
          });
          this.syncVoiceStateToPeer(true);
        }
      }
      return;
    }

    const nextMuted = !this.snapshot.myMicMuted;
    for (const track of this.localStream.getAudioTracks()) {
      track.enabled = !nextMuted;
    }
    this.updateSnapshot({
      myMicMuted: nextMuted,
      mySpeaking: nextMuted ? false : this.snapshot.mySpeaking,
    });
    this.syncVoiceStateToPeer(true);
  }

  public setRemoteMuted(muted: boolean): void {
    if (this.remoteAudioEl) {
      this.remoteAudioEl.muted = muted;
      if (!muted) {
        void this.remoteAudioEl.play().catch(() => {});
      }
    }
    if (this.remoteStream) {
      for (const track of this.remoteStream.getAudioTracks()) {
        track.enabled = !muted;
      }
    }
    this.updateSnapshot({
      remoteMuted: muted,
      peerSpeaking: muted ? false : this.snapshot.peerSpeaking,
    });
  }

  public toggleRemoteMute(): void {
    this.setRemoteMuted(!this.snapshot.remoteMuted);
  }

  public handleRtcSignal(signal: RtcSignalMessage): void {
    if (!this.pc || !this.roomId || signal.roomId !== this.roomId) return;
    const activePc = this.pc;

    this.signalChain = this.signalChain
      .then(async () => {
        if (this.pc !== activePc) return;

        if (signal.signalType === 'offer' || signal.signalType === 'answer') {
          const sdp = typeof signal.payload.sdp === 'string' ? signal.payload.sdp : '';
          if (!sdp) return;
          const desc: RTCSessionDescriptionInit = {
            type: signal.signalType,
            sdp,
          };

          const isPolite = this.role === 2;
          const offerCollision =
            signal.signalType === 'offer' &&
            (this.makingOffer || activePc.signalingState !== 'stable');

          if (offerCollision && !isPolite) {
            return;
          }

          await activePc.setRemoteDescription(desc);
          await this.flushPendingCandidates(activePc);

          if (signal.signalType === 'offer') {
            const answer = await activePc.createAnswer();
            if (this.pc !== activePc) return;
            const tunedAnswer: RTCSessionDescriptionInit = answer.sdp
              ? { type: answer.type, sdp: preferClearOpusSdp(answer.sdp) }
              : answer;
            await activePc.setLocalDescription(tunedAnswer);
            if (activePc.localDescription) {
              multiplayerClient.sendRtcSignal('answer', {
                type: activePc.localDescription.type,
                sdp: activePc.localDescription.sdp,
              });
            }
          }
          return;
        }

        if (signal.signalType === 'ice') {
          const candidate =
            typeof signal.payload.candidate === 'string' ? signal.payload.candidate : '';
          if (!candidate) return;
          const iceInit: RTCIceCandidateInit = {
            candidate,
            sdpMid: typeof signal.payload.sdpMid === 'string' ? signal.payload.sdpMid : null,
            sdpMLineIndex:
              typeof signal.payload.sdpMLineIndex === 'number'
                ? signal.payload.sdpMLineIndex
                : null,
          };
          if (!activePc.remoteDescription) {
            this.pendingCandidates.push(iceInit);
          } else {
            await activePc.addIceCandidate(iceInit).catch(() => {});
          }
        }
      })
      .catch(() => {
        // Ignore transient SDP/ICE race errors
      });
  }

  public handlePeerVoiceState(voice: PeerVoiceStateMessage): void {
    if (!this.roomId || voice.roomId !== this.roomId) return;
    this.updateSnapshot({
      peerMicMuted: voice.micMuted,
      peerVoiceReady: voice.voiceReady,
      peerSpeaking: this.snapshot.remoteMuted || voice.micMuted ? false : voice.speaking,
    });
  }

  private async captureLocalMic(unmuteOnSuccess: boolean): Promise<boolean> {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      this.updateSnapshot({
        micAvailable: false,
        micPermissionDenied: true,
        myMicMuted: true,
      });
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
        video: false,
      });

      if (!this.pc || !this.roomId) {
        for (const t of stream.getTracks()) t.stop();
        return false;
      }

      this.localStream = stream;
      this.attachLocalAnalyser(stream);
      this.updateSnapshot({
        micAvailable: true,
        micPermissionDenied: false,
        myMicMuted: unmuteOnSuccess ? false : this.snapshot.myMicMuted,
      });
      return true;
    } catch {
      this.updateSnapshot({
        micAvailable: false,
        micPermissionDenied: true,
        myMicMuted: true,
        mySpeaking: false,
      });
      return false;
    }
  }

  private async renegotiate(iceRestart: boolean): Promise<void> {
    const pc = this.pc;
    if (!pc || !this.roomId) return;
    try {
      this.makingOffer = true;
      const offer = await pc.createOffer(iceRestart ? { iceRestart: true } : undefined);
      if (this.pc !== pc) return;
      const tunedOffer: RTCSessionDescriptionInit = offer.sdp
        ? { type: offer.type, sdp: preferClearOpusSdp(offer.sdp) }
        : offer;
      await pc.setLocalDescription(tunedOffer);
      if (pc.localDescription) {
        multiplayerClient.sendRtcSignal('offer', {
          type: pc.localDescription.type,
          sdp: pc.localDescription.sdp,
        });
      }
    } catch {
      // ignore
    } finally {
      this.makingOffer = false;
    }
  }

  private async flushPendingCandidates(pc: RTCPeerConnection): Promise<void> {
    while (this.pendingCandidates.length > 0 && this.pc === pc) {
      const next = this.pendingCandidates.shift();
      if (next) {
        await pc.addIceCandidate(next).catch(() => {});
      }
    }
  }

  private attachRemoteStream(stream: MediaStream): void {
    this.remoteStream = stream;
    for (const track of stream.getAudioTracks()) {
      track.enabled = !this.snapshot.remoteMuted;
    }
    if (this.remoteAudioEl) {
      this.remoteAudioEl.srcObject = stream;
      this.remoteAudioEl.muted = this.snapshot.remoteMuted;
      if (!this.snapshot.remoteMuted) {
        void this.remoteAudioEl.play().catch(() => {});
      }
    }
    this.attachRemoteAnalyser(stream);
  }

  private ensureAudioContext(): AudioContext | null {
    if (this.audioCtx) return this.audioCtx;
    const AudioContextCtor =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return null;
    try {
      this.audioCtx = new AudioContextCtor();
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  private attachLocalAnalyser(stream: MediaStream): void {
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    try {
      this.localSourceNode?.disconnect();
      this.localAnalyser?.disconnect();
    } catch {
      // ignore
    }
    try {
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      this.localSourceNode = source;
      this.localAnalyser = analyser;
      this.localData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    } catch {
      // ignore
    }
  }

  private attachRemoteAnalyser(stream: MediaStream): void {
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    try {
      this.remoteSourceNode?.disconnect();
      this.remoteAnalyser?.disconnect();
    } catch {
      // ignore
    }
    try {
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      this.remoteSourceNode = source;
      this.remoteAnalyser = analyser;
      this.remoteData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    } catch {
      // ignore
    }
  }

  private sampleEnergy(analyser: AnalyserNode | null, data: Uint8Array<ArrayBuffer> | null): number {
    if (!analyser || !data) return 0;
    analyser.getByteFrequencyData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      sum += data[i];
    }
    return sum / Math.max(1, data.length);
  }

  private startAudioActivityMeter(): void {
    if (this.meterTimer !== null) {
      window.clearInterval(this.meterTimer);
    }
    this.meterTimer = window.setInterval(() => {
      if (!this.roomId) return;

      const now = performance.now();
      const localLevel =
        this.snapshot.micAvailable && !this.snapshot.myMicMuted
          ? this.sampleEnergy(this.localAnalyser, this.localData)
          : 0;
      const mySpeaking = localLevel > 11;

      const remoteLevel = !this.snapshot.remoteMuted
        ? this.sampleEnergy(this.remoteAnalyser, this.remoteData)
        : 0;
      const peerSpeakingFromAudio = remoteLevel > 9;
      if (peerSpeakingFromAudio) {
        this.peerSpeakingHoldUntil = now + 450;
      }

      const nextPeerSpeaking =
        this.snapshot.remoteMuted || this.snapshot.peerMicMuted
          ? false
          : peerSpeakingFromAudio || now < this.peerSpeakingHoldUntil;

      if (
        mySpeaking !== this.snapshot.mySpeaking ||
        nextPeerSpeaking !== this.snapshot.peerSpeaking
      ) {
        this.updateSnapshot({
          mySpeaking,
          peerSpeaking: nextPeerSpeaking,
        });
      }
      this.syncVoiceStateToPeer(false);
    }, 130);
  }

  private syncVoiceStateToPeer(force: boolean): void {
    if (!this.roomId) return;
    const micMuted = !this.snapshot.micAvailable || this.snapshot.myMicMuted;
    const speaking = !micMuted && this.snapshot.mySpeaking;
    const voiceReady = this.snapshot.status === 'connected' || this.snapshot.micAvailable;
    const key = `${micMuted ? 1 : 0}:${speaking ? 1 : 0}:${voiceReady ? 1 : 0}`;
    if (!force && key === this.lastSentVoiceKey) return;
    this.lastSentVoiceKey = key;
    multiplayerClient.sendVoiceState({
      micMuted,
      speaking,
      voiceReady,
    });
  }

  private updateSnapshot(partial: Partial<VoiceStateSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...partial };
    this.listener?.({ ...this.snapshot });
  }
}

export const voiceChatManager = new VoiceChatManager();
