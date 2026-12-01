import { useCallback, useEffect, useRef, useState } from 'react';
import type { VoiceSignalPayload } from '../shared/types';

export interface LiveVoiceState {
  supported: boolean;
  isOnlineRoom: boolean;
  joined: boolean;
  partnerJoined: boolean;
  muted: boolean;
  partnerMuted: boolean;
  deafened: boolean;
  youSpeaking: boolean;
  partnerSpeaking: boolean;
  connectionState: 'idle' | 'connecting' | 'connected' | 'error';
  voiceError: string | null;
  joinVoice: () => Promise<void>;
  leaveVoice: () => void;
  toggleMute: () => void;
  toggleDeafen: () => void;
  dismissError: () => void;
}

interface UseVoiceChatOptions {
  isOnlineRoom: boolean;
  yourId: string | null;
  partnerId: string | null;
  sendSignal: (payload: VoiceSignalPayload) => void;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

function startVolumeMonitor(
  stream: MediaStream,
  onSpeakingChange: (speaking: boolean) => void
): () => void {
  const AudioCtx =
    typeof window !== 'undefined'
      ? window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext
      : undefined;
  if (!AudioCtx) return () => {};

  let ctx: AudioContext | null = null;
  let rafId = 0;
  let lastState = false;

  try {
    ctx = new AudioCtx();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        sum += data[i];
      }
      const avg = sum / data.length;
      const speaking = avg > 16;
      if (speaking !== lastState) {
        lastState = speaking;
        onSpeakingChange(speaking);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
  } catch {
    return () => {};
  }

  return () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    onSpeakingChange(false);
    if (ctx && ctx.state !== 'closed') {
      ctx.close().catch(() => {});
    }
  };
}

export function useVoiceChat({
  isOnlineRoom,
  yourId,
  partnerId,
  sendSignal,
}: UseVoiceChatOptions): LiveVoiceState & {
  handleIncomingSignal: (fromPlayerId: string, payload: VoiceSignalPayload) => void;
} {
  const [joined, setJoined] = useState(false);
  const [partnerJoined, setPartnerJoined] = useState(false);
  const [muted, setMuted] = useState(false);
  const [partnerMuted, setPartnerMuted] = useState(false);
  const [deafened, setDeafened] = useState(false);
  const [youSpeaking, setYouSpeaking] = useState(false);
  const [partnerSpeaking, setPartnerSpeaking] = useState(false);
  const [connectionState, setConnectionState] = useState<
    'idle' | 'connecting' | 'connected' | 'error'
  >('idle');
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const stopLocalMeterRef = useRef<() => void>(() => {});
  const stopRemoteMeterRef = useRef<() => void>(() => {});
  const joinedRef = useRef(false);
  const partnerJoinedRef = useRef(false);

  const supported =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof RTCPeerConnection !== 'undefined';

  const teardownPeer = useCallback(() => {
    stopRemoteMeterRef.current();
    stopRemoteMeterRef.current = () => {};
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    pendingIceRef.current = [];
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
      remoteAudioRef.current.remove();
      remoteAudioRef.current = null;
    }
    setPartnerSpeaking(false);
  }, []);

  const stopAll = useCallback(
    (notifyPartner: boolean) => {
      const wasJoined = joinedRef.current;
      joinedRef.current = false;
      setJoined(false);
      setMuted(false);
      setDeafened(false);
      setConnectionState('idle');
      stopLocalMeterRef.current();
      stopLocalMeterRef.current = () => {};
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      teardownPeer();
      if (notifyPartner && wasJoined) {
        sendSignal({ kind: 'leave' });
      }
    },
    [sendSignal, teardownPeer]
  );

  // Reset when leaving online room
  useEffect(() => {
    if (!isOnlineRoom) {
      partnerJoinedRef.current = false;
      setPartnerJoined(false);
      setPartnerMuted(false);
      stopAll(false);
    }
  }, [isOnlineRoom, stopAll]);

  useEffect(() => {
    return () => {
      stopAll(true);
    };
  }, [stopAll]);

  const ensurePeerConnection = useCallback(() => {
    if (pcRef.current) return pcRef.current;

    const pc = new RTCPeerConnection(RTC_CONFIG);
    pcRef.current = pc;

    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getTracks()) {
        pc.addTrack(track, localStreamRef.current);
      }
    }

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        sendSignal({ kind: 'ice', candidate: e.candidate.toJSON() });
      }
    };

    pc.ontrack = (e) => {
      const remoteStream = e.streams[0];
      if (!remoteStream) return;

      if (!remoteAudioRef.current) {
        const audio = document.createElement('audio');
        audio.autoplay = true;
        audio.setAttribute('playsinline', 'true');
        audio.style.display = 'none';
        document.body.appendChild(audio);
        remoteAudioRef.current = audio;
      }
      remoteAudioRef.current.srcObject = remoteStream;
      remoteAudioRef.current.muted = deafened;
      remoteAudioRef.current.play().catch(() => {});

      stopRemoteMeterRef.current();
      stopRemoteMeterRef.current = startVolumeMonitor(
        remoteStream,
        setPartnerSpeaking
      );
      setConnectionState('connected');
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setConnectionState('connected');
      } else if (
        pc.connectionState === 'failed' ||
        pc.connectionState === 'disconnected'
      ) {
        setConnectionState(partnerJoinedRef.current ? 'connecting' : 'idle');
      }
    };

    return pc;
  }, [deafened, sendSignal]);

  const startOffer = useCallback(async () => {
    try {
      const pc = ensurePeerConnection();
      setConnectionState('connecting');
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      if (pc.localDescription) {
        sendSignal({
          kind: 'offer',
          sdp: {
            type: pc.localDescription.type,
            sdp: pc.localDescription.sdp,
          },
        });
      }
    } catch {
      setVoiceError('Could not connect voice audio with your partner.');
      setConnectionState('error');
    }
  }, [ensurePeerConnection, sendSignal]);

  const joinVoice = useCallback(async () => {
    if (!isOnlineRoom) {
      setVoiceError('Live voice chat is available in Online Rooms.');
      return;
    }
    if (!supported) {
      setVoiceError('Live voice chat is not supported in this browser.');
      return;
    }
    if (joinedRef.current) return;

    setVoiceError(null);
    setConnectionState('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      localStreamRef.current = stream;
      joinedRef.current = true;
      setJoined(true);
      setMuted(false);

      stopLocalMeterRef.current();
      stopLocalMeterRef.current = startVolumeMonitor(stream, setYouSpeaking);

      sendSignal({ kind: 'join' });

      if (partnerJoinedRef.current) {
        // Deterministic initiator avoids WebRTC offer glare
        const isInitiator =
          !yourId || !partnerId ? true : yourId.localeCompare(partnerId) < 0;
        ensurePeerConnection();
        if (isInitiator) {
          await startOffer();
        }
      }
    } catch {
      stopAll(false);
      setVoiceError('Microphone access was denied or is unavailable.');
      setConnectionState('error');
    }
  }, [
    ensurePeerConnection,
    isOnlineRoom,
    partnerId,
    sendSignal,
    startOffer,
    stopAll,
    supported,
    yourId,
  ]);

  const leaveVoice = useCallback(() => {
    stopAll(true);
  }, [stopAll]);

  const toggleMute = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const nextMuted = !muted;
    for (const track of stream.getAudioTracks()) {
      track.enabled = !nextMuted;
    }
    setMuted(nextMuted);
    if (nextMuted) setYouSpeaking(false);
    sendSignal({ kind: 'mute', muted: nextMuted });
  }, [muted, sendSignal]);

  const toggleDeafen = useCallback(() => {
    const next = !deafened;
    setDeafened(next);
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = next;
    }
  }, [deafened]);

  const handleIncomingSignal = useCallback(
    async (fromPlayerId: string, payload: VoiceSignalPayload) => {
      if (!isOnlineRoom) return;

      if (payload.kind === 'join') {
        partnerJoinedRef.current = true;
        setPartnerJoined(true);
        setPartnerMuted(false);
        if (joinedRef.current) {
          sendSignal({ kind: 'mute', muted });
          const isInitiator =
            !yourId ? true : yourId.localeCompare(fromPlayerId) < 0;
          ensurePeerConnection();
          if (isInitiator) {
            await startOffer();
          }
        }
        return;
      }

      if (payload.kind === 'leave') {
        partnerJoinedRef.current = false;
        setPartnerJoined(false);
        setPartnerMuted(false);
        teardownPeer();
        setConnectionState(joinedRef.current ? 'idle' : 'idle');
        return;
      }

      if (payload.kind === 'mute') {
        setPartnerMuted(payload.muted);
        if (payload.muted) setPartnerSpeaking(false);
        return;
      }

      if (!joinedRef.current) return;

      const pc = ensurePeerConnection();

      if (payload.kind === 'offer') {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          while (pendingIceRef.current.length > 0) {
            const c = pendingIceRef.current.shift();
            if (c) await pc.addIceCandidate(new RTCIceCandidate(c));
          }
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          if (pc.localDescription) {
            sendSignal({
              kind: 'answer',
              sdp: {
                type: pc.localDescription.type,
                sdp: pc.localDescription.sdp,
              },
            });
          }
        } catch {
          setVoiceError('Could not answer partner voice connection.');
        }
        return;
      }

      if (payload.kind === 'answer') {
        try {
          if (pc.signalingState !== 'stable') {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            while (pendingIceRef.current.length > 0) {
              const c = pendingIceRef.current.shift();
              if (c) await pc.addIceCandidate(new RTCIceCandidate(c));
            }
          }
        } catch {
          // Ignore stale answer
        }
        return;
      }

      if (payload.kind === 'ice') {
        try {
          if (pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
          } else {
            pendingIceRef.current.push(payload.candidate);
          }
        } catch {
          // Ignore malformed ICE candidate
        }
      }
    },
    [
      ensurePeerConnection,
      isOnlineRoom,
      muted,
      sendSignal,
      startOffer,
      teardownPeer,
      yourId,
    ]
  );

  return {
    supported,
    isOnlineRoom,
    joined,
    partnerJoined,
    muted,
    partnerMuted,
    deafened,
    youSpeaking,
    partnerSpeaking,
    connectionState,
    voiceError,
    joinVoice,
    leaveVoice,
    toggleMute,
    toggleDeafen,
    dismissError: () => setVoiceError(null),
    handleIncomingSignal,
  };
}
