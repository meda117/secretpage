// ============================================================================
// Instant Audio Engine (iOS Safari / Android Chrome Autoplay Unlock)
// Unlocks a shared HTMLAudioElement synchronously inside the user's button tap
// (e.g., "فتح الرسالة") so background music starts IMMEDIATELY once the page
// finishes decrypting, without hitting mobile autoplay restrictions or delays.
// ============================================================================

// Tiny 44-byte silent WAV data URI to bless the HTMLAudioElement inside a click gesture
const SILENT_WAV =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

let sharedAudio = null;
let audioUnlocked = false;
let ytPreloadStarted = false;

export function getSharedAudio() {
  if (typeof window === 'undefined') return null;
  if (!sharedAudio) {
    sharedAudio = new Audio();
    sharedAudio.preload = 'auto';
    sharedAudio.playsInline = true;
    sharedAudio.setAttribute('playsinline', '');
  }
  return sharedAudio;
}

/**
 * Call SYNCHRONOUSLY inside the user's "فتح الرسالة" click/submit handler
 * BEFORE any await! This permanently unlocks audio playback for this session.
 */
export function unlockAudioOnGesture() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      setTimeout(() => {
        try { ctx.close(); } catch {}
      }, 200);
    }
  } catch {}

  try {
    const audio = getSharedAudio();
    if (audio && !audioUnlocked) {
      audio.src = SILENT_WAV;
      audio.volume = 0.001;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.volume = 1;
          audioUnlocked = true;
        }).catch(() => {
          audio.volume = 1;
        });
      }
    }
  } catch {}
}

/**
 * Starts loading YouTube IFrame API early (e.g. while user types password)
 * so YouTube songs start playing with ZERO script download delay on unlock.
 */
export function preloadYouTubeApi() {
  if (typeof window === 'undefined' || ytPreloadStarted || window.YT) return;
  ytPreloadStarted = true;
  try {
    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
  } catch {}
}

/**
 * Immediately starts playing a direct audio track on the blessed shared Audio element
 * as soon as the playlist is decrypted (even before React finishes mounting MemoryView).
 */
export function primeDirectAudioTrack(url) {
  if (!url || typeof url !== 'string') return;
  if (url.includes('youtube.com') || url.includes('youtu.be')) return;
  try {
    const audio = getSharedAudio();
    if (!audio) return;
    if (audio.src !== url) {
      audio.src = url;
      audio.volume = 1;
    }
    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
  } catch {}
}
