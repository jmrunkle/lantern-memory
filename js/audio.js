// Web Speech API wrapper with persistent voice/rate selection and safe sequence cancellation.

let selectedVoiceURI = "";
let speechRate = 0.88;
let playbackId = 0;

function hasSpeech() {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance !== "undefined"
  );
}

export function isSpeechSupported() {
  return hasSpeech();
}

export function getAvailableVoices() {
  if (!hasSpeech()) return [];
  const voices = window.speechSynthesis.getVoices() || [];
  const englishVoices = voices.filter((v) => /^en/i.test(v.lang));
  const pool = englishVoices.length > 0 ? englishVoices : voices;
  return [...pool].sort((a, b) => a.name.localeCompare(b.name));
}

export function onVoicesChanged(callback) {
  if (!hasSpeech() || typeof callback !== "function") return () => {};
  const synth = window.speechSynthesis;
  let fallbackTimer = null;
  const handler = () => {
    if (fallbackTimer) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    callback(getAvailableVoices());
  };

  if (getAvailableVoices().length === 0) {
    fallbackTimer = setTimeout(() => {
      fallbackTimer = null;
      const loaded = getAvailableVoices();
      if (loaded.length > 0) callback(loaded);
    }, 250);
  }

  if (typeof synth.addEventListener === "function") {
    synth.addEventListener("voiceschanged", handler);
    return () => {
      if (fallbackTimer) clearTimeout(fallbackTimer);
      synth.removeEventListener("voiceschanged", handler);
    };
  }
  const prev = synth.onvoiceschanged;
  synth.onvoiceschanged = () => {
    if (typeof prev === "function") prev();
    handler();
  };
  return () => {
    if (fallbackTimer) clearTimeout(fallbackTimer);
    if (synth.onvoiceschanged === handler) {
      synth.onvoiceschanged = prev || null;
    }
  };
}

export function setVoice(voiceURI) {
  selectedVoiceURI = String(voiceURI || "");
}

export function getVoiceURI() {
  return selectedVoiceURI;
}

export function setRate(rate) {
  const n = Number(rate);
  if (Number.isFinite(n)) {
    speechRate = Math.max(0.6, Math.min(1.2, Math.round(n * 100) / 100));
  }
  return speechRate;
}

export function getRate() {
  return speechRate;
}

function resolveVoiceObject() {
  if (!hasSpeech()) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;

  if (selectedVoiceURI) {
    const match = voices.find((v) => v.voiceURI === selectedVoiceURI);
    if (match) return match;
  }

  return (
    voices.find((v) => /^en-US/i.test(v.lang)) ||
    voices.find((v) => /^en/i.test(v.lang)) ||
    voices[0]
  );
}

export function stopSpeech() {
  playbackId += 1;
  if (hasSpeech()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser quirks when nothing is speaking.
    }
  }
}

export function speakText(text, { onStart, onEnd, onError } = {}) {
  stopSpeech();
  if (!hasSpeech() || !text) {
    if (typeof onEnd === "function") onEnd();
    return false;
  }

  const currentId = playbackId;
  const utterance = new SpeechSynthesisUtterance(String(text));
  const voice = resolveVoiceObject();
  if (voice) utterance.voice = voice;
  utterance.rate = speechRate;
  utterance.pitch = 1.0;

  utterance.onstart = () => {
    if (currentId !== playbackId) return;
    if (typeof onStart === "function") onStart();
  };

  utterance.onend = () => {
    if (currentId !== playbackId) return;
    if (typeof onEnd === "function") onEnd();
  };

  utterance.onerror = (evt) => {
    if (currentId !== playbackId) return;
    if (typeof onError === "function") onError(evt);
    else if (typeof onEnd === "function") onEnd();
  };

  try {
    window.speechSynthesis.speak(utterance);
    return true;
  } catch (err) {
    if (typeof onError === "function") onError(err);
    return false;
  }
}

export function speakPhrasesSequence(
  phrases,
  { onPhraseStart, onPhraseEnd, onComplete, pauseMs = 380 } = {}
) {
  stopSpeech();
  if (!hasSpeech() || !Array.isArray(phrases) || phrases.length === 0) {
    if (typeof onComplete === "function") onComplete();
    return false;
  }

  const currentId = playbackId;
  let index = 0;

  const speakNext = () => {
    if (currentId !== playbackId) return;
    if (index >= phrases.length) {
      if (typeof onComplete === "function") onComplete();
      return;
    }

    const activeIndex = index;
    const text = String(phrases[activeIndex] || "");
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = resolveVoiceObject();
    if (voice) utterance.voice = voice;
    utterance.rate = speechRate;
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      if (currentId !== playbackId) return;
      if (typeof onPhraseStart === "function") onPhraseStart(activeIndex);
    };

    const finishStep = () => {
      if (currentId !== playbackId) return;
      if (typeof onPhraseEnd === "function") onPhraseEnd(activeIndex);
      index += 1;
      if (index >= phrases.length) {
        if (typeof onComplete === "function") onComplete();
      } else {
        setTimeout(speakNext, pauseMs);
      }
    };

    utterance.onend = finishStep;
    utterance.onerror = finishStep;

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      finishStep();
    }
  };

  speakNext();
  return true;
}

/* ---------- Gentle Celebration Chime (Web Audio API) ---------- */

let sharedAudioCtx = null;

export function playGentleChime() {
  try {
    const AudioCtx =
      typeof window !== "undefined" &&
      (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtx) return false;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }

    const now = sharedAudioCtx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5 warm lantern chord
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.075;
      const osc = sharedAudioCtx.createOscillator();
      const gain = sharedAudioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.07, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
      osc.connect(gain);
      gain.connect(sharedAudioCtx.destination);
      osc.start(start);
      osc.stop(start + 0.48);
    });
    return true;
  } catch {
    return false;
  }
}
