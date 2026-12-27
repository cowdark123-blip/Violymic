let audioCtx: AudioContext | null = null;
let soundEnabled = true;
let unlockRegistered = false;

type AudioContextCtor = typeof AudioContext;

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

function ensureAudioContext(): AudioContext | null {
  if (!soundEnabled) return null;
  const Ctor = getAudioContextCtor();
  if (!Ctor) return null;

  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {
      // Ignore autoplay policy rejection until user gesture unlocks audio
    });
  }

  return audioCtx;
}

export function initAudioUnlock(): () => void {
  if (typeof window === 'undefined' || unlockRegistered) {
    return () => {};
  }

  unlockRegistered = true;

  const unlock = () => {
    const Ctor = getAudioContextCtor();
    if (Ctor) {
      if (!audioCtx) {
        try {
          audioCtx = new Ctor();
        } catch {
          // Ignore environments without audio hardware
        }
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
    }
    cleanup();
  };

  const cleanup = () => {
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
    unlockRegistered = false;
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });

  return cleanup;
}

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

interface ToneSpec {
  freq: number;
  startOffset: number;
  duration: number;
  type?: OscillatorType;
  gain?: number;
  endFreq?: number;
}

function playSequence(tones: ToneSpec[]): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  for (const tone of tones) {
    try {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      const start = now + tone.startOffset;
      const end = start + tone.duration;
      const peakGain = tone.gain ?? 0.12;

      osc.type = tone.type ?? 'sine';
      osc.frequency.setValueAtTime(tone.freq, start);
      if (tone.endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, tone.endFreq), end);
      }

      gainNode.gain.setValueAtTime(0.0001, start);
      gainNode.gain.linearRampToValueAtTime(peakGain, start + Math.min(0.02, tone.duration * 0.25));
      gainNode.gain.exponentialRampToValueAtTime(0.0001, end);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(start);
      osc.stop(end + 0.01);
    } catch {
      // Ignore individual scheduling errors gracefully
    }
  }
}

export function playClick(): void {
  playSequence([
    { freq: 560, endFreq: 420, startOffset: 0, duration: 0.05, type: 'triangle', gain: 0.08 },
  ]);
}

export function playCorrect(): void {
  playSequence([
    { freq: 523.25, startOffset: 0, duration: 0.11, type: 'triangle', gain: 0.12 },
    { freq: 659.25, startOffset: 0.08, duration: 0.12, type: 'triangle', gain: 0.13 },
    { freq: 783.99, startOffset: 0.16, duration: 0.2, type: 'sine', gain: 0.14 },
  ]);
}

export function playWrong(): void {
  playSequence([
    { freq: 310, endFreq: 260, startOffset: 0, duration: 0.14, type: 'sine', gain: 0.1 },
    { freq: 245, endFreq: 210, startOffset: 0.12, duration: 0.18, type: 'sine', gain: 0.09 },
  ]);
}

export function playGift(): void {
  playSequence([
    { freq: 587.33, startOffset: 0, duration: 0.09, type: 'sine', gain: 0.11 },
    { freq: 739.99, startOffset: 0.07, duration: 0.09, type: 'sine', gain: 0.12 },
    { freq: 880, startOffset: 0.14, duration: 0.12, type: 'triangle', gain: 0.12 },
    { freq: 1174.66, startOffset: 0.23, duration: 0.24, type: 'sine', gain: 0.14 },
  ]);
}

export function playRoundComplete(): void {
  playSequence([
    { freq: 523.25, startOffset: 0, duration: 0.11, type: 'triangle', gain: 0.12 },
    { freq: 659.25, startOffset: 0.1, duration: 0.11, type: 'triangle', gain: 0.12 },
    { freq: 783.99, startOffset: 0.2, duration: 0.12, type: 'triangle', gain: 0.13 },
    { freq: 1046.5, startOffset: 0.32, duration: 0.28, type: 'sine', gain: 0.15 },
  ]);
}

export function playFanfare(): void {
  playSequence([
    { freq: 523.25, startOffset: 0, duration: 0.11, type: 'triangle', gain: 0.13 },
    { freq: 659.25, startOffset: 0.1, duration: 0.11, type: 'triangle', gain: 0.13 },
    { freq: 783.99, startOffset: 0.2, duration: 0.11, type: 'triangle', gain: 0.14 },
    { freq: 1046.5, startOffset: 0.32, duration: 0.16, type: 'triangle', gain: 0.15 },
    { freq: 783.99, startOffset: 0.48, duration: 0.1, type: 'sine', gain: 0.12 },
    { freq: 1046.5, startOffset: 0.58, duration: 0.36, type: 'sine', gain: 0.16 },
  ]);
}
