/**
 * Original Web Audio API synthesis for GitWrap story transitions.
 * Zero external audio files — muted by default for autoplay respect.
 */

export type WrapSoundController = {
  enabled: boolean;
  setEnabled: (on: boolean) => void;
  chimeForSlide: (slideIndex: number, contributionHint?: number) => void;
  dispose: () => void;
};

let sharedCtx: AudioContext | null = null;

function ctx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!sharedCtx) sharedCtx = new AC();
  return sharedCtx;
}

/** Warm pentatonic-ish degrees — pitch responds to contribution rhythm. */
const DEGREES = [0, 2, 4, 7, 9, 12, 14];

export function createWrapSound(): WrapSoundController {
  let enabled = false;

  return {
    get enabled() {
      return enabled;
    },
    setEnabled(on: boolean) {
      enabled = on;
      const audio = ctx();
      if (on && audio?.state === "suspended") {
        void audio.resume();
      }
    },
    chimeForSlide(slideIndex: number, contributionHint = 20) {
      if (!enabled) return;
      const audio = ctx();
      if (!audio) return;
      if (audio.state === "suspended") void audio.resume();

      const now = audio.currentTime;
      const base = 220 + Math.min(180, contributionHint * 0.8);
      const degree = DEGREES[slideIndex % DEGREES.length]!;
      const freq = base * Math.pow(2, degree / 12);
      const third = freq * Math.pow(2, 4 / 12);

      softTone(audio, freq, now, 0.55, 0.045);
      softTone(audio, third, now + 0.08, 0.4, 0.03);
      // Soft pulse under the chime
      softTone(audio, freq / 2, now, 0.7, 0.02, "triangle");
    },
    dispose() {
      enabled = false;
    },
  };
}

function softTone(
  audio: AudioContext,
  frequency: number,
  when: number,
  duration: number,
  gainValue: number,
  type: OscillatorType = "sine",
) {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const filter = audio.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 1800;
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(gainValue, when + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(audio.destination);
  osc.start(when);
  osc.stop(when + duration + 0.05);
}
