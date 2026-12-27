let cachedVietnameseVoice: SpeechSynthesisVoice | null = null;
let voicesListenerAttached = false;
let ttsEnabled = true;

function getSpeechSynthesis(): SpeechSynthesis | null {
  if (typeof window === 'undefined') return null;
  if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    return null;
  }
  return window.speechSynthesis;
}

function selectBestVietnameseVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const exactLocal = voices.find(
    (v) => v.lang.toLowerCase() === 'vi-vn' && v.localService,
  );
  if (exactLocal) return exactLocal;

  const exactAny = voices.find((v) => v.lang.toLowerCase() === 'vi-vn');
  if (exactAny) return exactAny;

  const prefixMatch = voices.find((v) => v.lang.toLowerCase().startsWith('vi'));
  if (prefixMatch) return prefixMatch;

  const nameMatch = voices.find((v) => v.name.toLowerCase().includes('vietnam'));
  return nameMatch ?? null;
}

function refreshVoices(): void {
  const synth = getSpeechSynthesis();
  if (!synth) return;
  try {
    const voices = synth.getVoices();
    cachedVietnameseVoice = selectBestVietnameseVoice(voices);
  } catch {
    cachedVietnameseVoice = null;
  }
}

export function initTts(): () => void {
  const synth = getSpeechSynthesis();
  if (!synth) return () => {};

  refreshVoices();

  if (!voicesListenerAttached && typeof synth.addEventListener === 'function') {
    voicesListenerAttached = true;
    synth.addEventListener('voiceschanged', refreshVoices);
    return () => {
      synth.removeEventListener('voiceschanged', refreshVoices);
      voicesListenerAttached = false;
    };
  }

  return () => {};
}

export function isTtsSupported(): boolean {
  return getSpeechSynthesis() !== null;
}

export function setTtsEnabled(enabled: boolean): void {
  ttsEnabled = enabled;
  if (!enabled) {
    stopSpeech();
  }
}

export function isTtsEnabled(): boolean {
  return ttsEnabled;
}

export function stopSpeech(): void {
  const synth = getSpeechSynthesis();
  if (!synth) return;
  try {
    synth.cancel();
  } catch {
    // Silent fallback
  }
}

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  force?: boolean;
}

export function speakVietnamese(text: string, options?: SpeakOptions): boolean {
  if (!options?.force && !ttsEnabled) return false;
  const trimmed = text.trim();
  if (!trimmed) return false;

  const synth = getSpeechSynthesis();
  if (!synth) return false;

  if (!voicesListenerAttached) {
    initTts();
  } else if (!cachedVietnameseVoice) {
    refreshVoices();
  }

  try {
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.lang = 'vi-VN';
    utterance.rate = options?.rate ?? 0.92;
    utterance.pitch = options?.pitch ?? 1.05;

    if (cachedVietnameseVoice) {
      utterance.voice = cachedVietnameseVoice;
    }

    synth.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
