/**
 * Client-side barcode normalization, duplicate-scan cooldown guard,
 * and Web Audio API / vibration feedback engine for Android and iOS.
 */

export function normalizeScannedBarcode(raw: string): string {
  return raw.replace(/[\u200B-\u200D\uFEFF]/g, "").trim().toUpperCase();
}

export interface ScanCooldownGuard {
  canScan(rawCode: string, now?: number): boolean;
  recordScan(rawCode: string, now?: number): void;
  reset(): void;
}

export function createScanCooldownGuard(cooldownMs: number = 2500): ScanCooldownGuard {
  let lastScannedCode = "";
  let lastScannedTime = 0;

  return {
    canScan(rawCode: string, now: number = Date.now()): boolean {
      const normalized = normalizeScannedBarcode(rawCode);
      if (!normalized) return false;
      if (normalized === lastScannedCode && now - lastScannedTime < cooldownMs) {
        return false;
      }
      return true;
    },
    recordScan(rawCode: string, now: number = Date.now()): void {
      lastScannedCode = normalizeScannedBarcode(rawCode);
      lastScannedTime = now;
    },
    reset(): void {
      lastScannedCode = "";
      lastScannedTime = 0;
    },
  };
}

let sharedAudioContext: AudioContext | null = null;

/**
 * Initializes or resumes AudioContext upon explicit user gesture (button tap),
 * required by iOS Safari and modern Chrome autoplay policies.
 */
export function unlockScannerAudio(): void {
  try {
    if (typeof window === "undefined") return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!sharedAudioContext) {
      sharedAudioContext = new AudioCtx();
    }
    if (sharedAudioContext.state === "suspended") {
      sharedAudioContext.resume().catch(() => {});
    }
  } catch {
    // Ignore audio permission or context creation errors
  }
}

/**
 * Synthesizes crisp POS-style chimes and haptic vibrations across mobile devices.
 */
export function playScannerFeedback(type: "success" | "not_found" | "error"): void {
  // 1. Android / supported mobile vibration
  try {
    if (typeof window !== "undefined" && typeof navigator !== "undefined" && "vibrate" in navigator) {
      if (type === "success") {
        navigator.vibrate(70);
      } else if (type === "not_found") {
        navigator.vibrate([100, 60, 140]);
      } else {
        navigator.vibrate([60, 40, 60]);
      }
    }
  } catch {
    // ignore vibration failure
  }

  // 2. Synthesized Web Audio API tone (works on both iPhone Safari and Android)
  try {
    if (typeof window === "undefined") return;
    unlockScannerAudio();
    if (!sharedAudioContext || sharedAudioContext.state !== "running") return;

    const ctx = sharedAudioContext;
    const now = ctx.currentTime;

    if (type === "success") {
      // High crisp POS beep: 1200Hz -> 1600Hz (90ms)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(1600, now + 0.08);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.09);
    } else if (type === "not_found") {
      // Attention double tone: 520Hz then 400Hz
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();

      osc1.type = "triangle";
      osc1.frequency.setValueAtTime(520, now);
      gain1.gain.setValueAtTime(0.25, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc1.connect(gain1);
      gain1.connect(ctx.destination);

      osc1.start(now);
      osc1.stop(now + 0.12);

      // Second tone
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();

      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(400, now + 0.14);
      gain2.gain.setValueAtTime(0.25, now + 0.14);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc2.connect(gain2);
      gain2.connect(ctx.destination);

      osc2.start(now + 0.14);
      osc2.stop(now + 0.28);
    } else {
      // Error buzz: 300Hz low tone
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(300, now);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.15);
    }
  } catch {
    // Ignore audio synthesis failure
  }
}
