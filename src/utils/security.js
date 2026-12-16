// ============================================================================
// SecretPage Security & Cryptographic Vault Utilities (Web Crypto API)
// Provides:
// - PBKDF2-HMAC-SHA256 key derivation (200,000 iterations)
// - AES-256-GCM authenticated encryption for private customer data & chats
// - Deterministic unguessable Vault IDs (prevents direct Firestore reading)
// - Cryptographically secure password/token generation
// - URL, HTML, file upload, and brute-force rate-limit guards
// ============================================================================

const PBKDF2_ITERATIONS = 200000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

// --- Base64 / Hex Helpers ---
export function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function hexToBytes(hex) {
  const clean = (hex || '').trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.substr(i * 2, 2), 16);
  }
  return out;
}

export function bytesToBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToBytes(b64) {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

// --- Cryptographically Secure Random Generators ---
export function generateRandomHex(byteLength = 16) {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

export function generateStrongPassword(length = 8) {
  // Easy-to-read uppercase + digits (no 0/O/1/I/L ambiguity) -> 31^8 ≈ 8.5e11 combinations
  const alphabet = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  const buf = new Uint8Array(length);
  crypto.getRandomValues(buf);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[buf[i] % alphabet.length];
  }
  return out;
}

export async function sha256Hex(input) {
  const data = typeof input === 'string' ? encoder.encode(input) : input;
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(hashBuffer));
}

// --- AES-256-GCM DEK (Data Encryption Key) Helpers ---
export async function generateDekBase64() {
  const raw = new Uint8Array(32);
  crypto.getRandomValues(raw);
  return bytesToBase64(raw);
}

export async function importAesKeyFromBase64(dekB64) {
  const raw = base64ToBytes(dekB64);
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

export async function encryptJson(obj, aesKey) {
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const plaintext = encoder.encode(JSON.stringify(obj));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, plaintext);
  return {
    v: 2,
    iv: bytesToBase64(iv),
    ct: bytesToBase64(new Uint8Array(ciphertext)),
  };
}

export async function decryptJson(payload, aesKey) {
  if (!payload || !payload.iv || !payload.ct) {
    throw new Error('INVALID_CIPHERTEXT');
  }
  const iv = base64ToBytes(payload.iv);
  const ct = base64ToBytes(payload.ct);
  const plainBuffer = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, ct);
  return JSON.parse(decoder.decode(plainBuffer));
}

// --- Password -> (Vault ID + KEK) Derivation ---
export async function derivePasswordMaterial(password, saltHex, memoryId, purpose = 'view') {
  const normalizedPass = String(password || '').trim();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(`${purpose}:${memoryId}:${normalizedPass}`),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  // Derive 512 bits (64 bytes): first 32 bytes for AES-GCM KEK, last 32 bytes for Vault ID
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: hexToBytes(saltHex),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    512
  );

  const allBytes = new Uint8Array(derivedBits);
  const kekBytes = allBytes.slice(0, 32);
  const idSeedBytes = allBytes.slice(32, 64);

  const kek = await crypto.subtle.importKey('raw', kekBytes, { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt',
  ]);
  const vaultId = await sha256Hex(idSeedBytes);

  return { kek, vaultId };
}

// --- Public vs Private Field Separation for v2 Encrypted Vault ---
export const PUBLIC_SHELL_FIELDS = [
  'securityVersion',
  'isArchived',
  'loginTitle',
  'loginDescription',
  'loginIcon',
  'loginImage',
  'loginPlaceholder',
  'loginButtonText',
  'backgroundAnimation',
  'themeColors',
  'loadingText',
  'allowChat',
  'allowVoiceCall',
  'allowAppInstall',
  'allowGames',
  'viewSalt',
  'editSalt',
];

export const ADMIN_ONLY_FIELDS = [
  'isArchived',
  'showInPortfolio',
  'portfolioTitle',
  'allowChat',
  'allowVoiceCall',
  'allowAppInstall',
  'allowGames',
];

/**
 * Splits a full memory payload into:
 * - publicShell: safe non-sensitive login screen data (stored on memories/{id})
 * - privateContent: sensitive customer data (encrypted into memories/{id}/vault/{viewVaultId})
 */
export function splitMemoryPayload(fullData) {
  const publicShell = {
    securityVersion: 2,
    isArchived: Boolean(fullData.isArchived),
    loginTitle: fullData.loginTitle || 'رسالة خاصة',
    loginDescription: fullData.loginDescription || 'المحتوى ده سري، اكتب الباسورد عشان تفتح الهدية.',
    loginIcon: fullData.loginIcon || 'Lock',
    loginImage: fullData.loginImage || '',
    loginPlaceholder: fullData.loginPlaceholder || '****',
    loginButtonText: fullData.loginButtonText || 'فتح الرسالة ✨',
    backgroundAnimation: fullData.backgroundAnimation || 'classic',
    themeColors: fullData.themeColors || { start: '#0f172a', end: '#020617', accent: '#f43f5e' },
    loadingText: fullData.loadingText || 'جاري تجهيز الذكريات...',
    allowChat: Boolean(fullData.allowChat),
    allowVoiceCall: Boolean(fullData.allowVoiceCall),
    allowAppInstall: Boolean(fullData.allowAppInstall),
    allowGames: Boolean(fullData.allowGames),
  };

  // Everything sensitive goes inside the encrypted vault (preserves ALL memory fields)
  const privateContent = {
    recipientName: fullData.recipientName || '',
    senderName: fullData.senderName || '',
    memoryTitle: fullData.memoryTitle || '',
    eventTitle: fullData.eventTitle || '',
    mainMessage: fullData.mainMessage || '',
    timers: Array.isArray(fullData.timers) ? fullData.timers : [],
    timeline: Array.isArray(fullData.timeline) ? fullData.timeline : [],
    quiz: Array.isArray(fullData.quiz) ? fullData.quiz : [],
    notifications: Array.isArray(fullData.notifications) ? fullData.notifications : [],
    quizMode: fullData.quizMode || 'before_page',
    quizIntroMessage: fullData.quizIntroMessage || '',
    quizSectionText: fullData.quizSectionText || '',
    quizButtonText: fullData.quizButtonText || '',
    sectionOrder: Array.isArray(fullData.sectionOrder)
      ? fullData.sectionOrder
      : ['countdown', 'timeline', 'marquees', 'cards', 'gallery', 'quiz'],
    sectionTitles: fullData.sectionTitles || {
      countdown: '',
      timeline: '',
      gallery: '',
      cards: '',
      marquees: '',
      quiz: '',
    },
    playlist: Array.isArray(fullData.playlist) ? fullData.playlist : [],
    coverImage: fullData.coverImage || '',
    coverType: fullData.coverType || 'image',
    secretMessage: fullData.secretMessage || '',
    secretButtonLabel: fullData.secretButtonLabel || '',
    secretModalTitle: fullData.secretModalTitle || '',
    photos: Array.isArray(fullData.photos) ? fullData.photos : [],
    marquees: Array.isArray(fullData.marquees) ? fullData.marquees : [],
    flipCards: Array.isArray(fullData.flipCards) ? fullData.flipCards : [],
    backgroundAnimation: publicShell.backgroundAnimation,
    themeColors: publicShell.themeColors,
  };

  return { publicShell, privateContent };
}

/**
 * Builds all documents required to persist a v2 encrypted memory.
 * Works for both Admin creating/updating a memory AND migrating a v1 memory to v2.
 */
export async function buildEncryptedMemoryBundle({
  memoryId,
  fullData,
  viewPassword,
  editPassword,
  existingDekB64 = null,
  existingViewSalt = null,
  existingEditSalt = null,
  existingEditToken = null,
}) {
  const viewSalt = existingViewSalt || generateRandomHex(16);
  const editSalt = existingEditSalt || generateRandomHex(16);
  const dekB64 = existingDekB64 || (await generateDekBase64());
  const editToken = existingEditToken || generateRandomHex(32);
  const editTokenHash = await sha256Hex(editToken);

  const dekKey = await importAesKeyFromBase64(dekB64);
  const { publicShell, privateContent } = splitMemoryPayload(fullData);

  // Derive view vault ID & KEK
  const viewMat = await derivePasswordMaterial(viewPassword, viewSalt, memoryId, 'view');
  const wrappedDekForView = await encryptJson({ dek: dekB64 }, viewMat.kek);
  const encryptedContent = await encryptJson(privateContent, dekKey);

  // Derive edit vault ID & KEK (if editPassword exists)
  let editVaultId = null;
  let editVaultDoc = null;
  if (editPassword && String(editPassword).trim()) {
    const editMat = await derivePasswordMaterial(editPassword, editSalt, memoryId, 'edit');
    editVaultId = editMat.vaultId;
    const wrappedEditBundle = await encryptJson(
      {
        dek: dekB64,
        viewVaultId: viewMat.vaultId,
        editToken,
        password: String(viewPassword || '').trim(),
        editPassword: String(editPassword || '').trim(),
      },
      editMat.kek
    );
    editVaultDoc = {
      v: 2,
      wrapped: wrappedEditBundle,
    };
  }

  // Encrypt existing chat messages if migrating from v1
  let encryptedChatMessages = [];
  if (Array.isArray(fullData.chatMessages) && fullData.chatMessages.length > 0) {
    encryptedChatMessages = await Promise.all(
      fullData.chatMessages.map(async (msg) => ({
        id: msg.id || Date.now() + Math.random(),
        enc: await encryptJson(msg, dekKey),
      }))
    );
  }

  return {
    publicDoc: {
      ...publicShell,
      viewSalt,
      editSalt,
      hasEditPassword: Boolean(editVaultId),
    },
    viewVaultId: viewMat.vaultId,
    viewVaultDoc: {
      v: 2,
      wrappedDek: wrappedDekForView,
      encryptedContent,
      hasEditPassword: Boolean(editVaultId),
    },
    liveStateDoc: {
      v: 2,
      encryptedChatMessages,
      chatBg: fullData.chatBg || '',
      chatBgOpacity: fullData.chatBgOpacity !== undefined ? fullData.chatBgOpacity : 0.2,
      chatBgPosition: fullData.chatBgPosition || { x: 50, y: 50 },
      chatPresence: {},
      pagePresence: {},
      rtcCall: null,
    },
    editVaultId,
    editVaultDoc,
    metaSecurityDoc: {
      v: 2,
      viewVaultId: viewMat.vaultId,
      editVaultId: editVaultId || '',
      editTokenHash: editVaultId ? editTokenHash : '',
    },
    adminRecordDoc: {
      id: memoryId,
      securityVersion: 2,
      memoryTitle: fullData.memoryTitle || '',
      recipientName: fullData.recipientName || '',
      senderName: fullData.senderName || '',
      password: String(viewPassword || '').trim(),
      editPassword: String(editPassword || '').trim(),
      viewSalt,
      editSalt,
      viewVaultId: viewMat.vaultId,
      editVaultId: editVaultId || '',
      dekB64,
      editToken,
      isArchived: Boolean(fullData.isArchived),
      showInPortfolio: Boolean(fullData.showInPortfolio),
      portfolioTitle: fullData.portfolioTitle || '',
      allowChat: Boolean(fullData.allowChat),
      allowVoiceCall: Boolean(fullData.allowVoiceCall),
      allowAppInstall: Boolean(fullData.allowAppInstall),
      allowGames: Boolean(fullData.allowGames),
    },
  };
}

// --- Client-Side Brute-Force Rate Limiter (Defense-in-Depth) ---
export function checkRateLimit(bucketKey, maxAttempts = 5, baseLockSeconds = 60) {
  try {
    const raw = sessionStorage.getItem(`rl_${bucketKey}`);
    if (!raw) return { allowed: true, remainingSeconds: 0 };
    const state = JSON.parse(raw);
    const now = Date.now();
    if (state.lockedUntil && now < state.lockedUntil) {
      return {
        allowed: false,
        remainingSeconds: Math.ceil((state.lockedUntil - now) / 1000),
      };
    }
    return { allowed: true, remainingSeconds: 0, attempts: state.attempts || 0 };
  } catch {
    return { allowed: true, remainingSeconds: 0 };
  }
}

export function recordFailedAttempt(bucketKey, maxAttempts = 5, baseLockSeconds = 60) {
  try {
    const raw = sessionStorage.getItem(`rl_${bucketKey}`);
    const state = raw ? JSON.parse(raw) : { attempts: 0, lockouts: 0, lockedUntil: 0 };
    state.attempts = (state.attempts || 0) + 1;
    if (state.attempts >= maxAttempts) {
      state.lockouts = (state.lockouts || 0) + 1;
      const lockSeconds = baseLockSeconds * Math.min(Math.pow(2, state.lockouts - 1), 16);
      state.lockedUntil = Date.now() + lockSeconds * 1000;
      state.attempts = 0;
    }
    sessionStorage.setItem(`rl_${bucketKey}`, JSON.stringify(state));
    return checkRateLimit(bucketKey, maxAttempts, baseLockSeconds);
  } catch {
    return { allowed: true, remainingSeconds: 0 };
  }
}

export function resetRateLimit(bucketKey) {
  try {
    sessionStorage.removeItem(`rl_${bucketKey}`);
  } catch {}
}

// --- Safe URL & Upload Validation ---
export function isSafeHttpUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeExternalUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return isSafeHttpUrl(candidate) ? candidate : '';
}

export function sanitizeMediaUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  // Allow only https:// or in-memory blob: URLs, and strip CSS/HTML breakout chars
  if (/[\r\n"'()\\<>]/.test(trimmed)) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'blob:') {
      return parsed.href;
    }
    return '';
  } catch {
    return '';
  }
}

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);
const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/webm',
  'audio/mp4',
  'audio/aac',
  'audio/x-m4a',
]);

export function validateUploadFile(file, kind = 'media') {
  if (!file) return { valid: false, error: 'لم يتم اختيار ملف.' };
  const mime = (file.type || '').toLowerCase();

  // Explicitly block dangerous executable/script/SVG files
  const nameLower = (file.name || '').toLowerCase();
  if (
    mime.includes('svg') ||
    mime.includes('html') ||
    mime.includes('javascript') ||
    /\.(svg|html|htm|js|mjs|php|exe|sh|bat)$/i.test(nameLower)
  ) {
    return { valid: false, error: 'نوع الملف غير مسموح به لأسباب أمنية.' };
  }

  if (kind === 'image') {
    if (!ALLOWED_IMAGE_MIMES.has(mime)) {
      return { valid: false, error: 'يُسمح فقط بصور JPG / PNG / WEBP / GIF.' };
    }
    if (file.size > 15 * 1024 * 1024) {
      return { valid: false, error: 'الحد الأقصى لحجم الصورة 15 ميجا.' };
    }
    return { valid: true };
  }

  if (kind === 'audio') {
    if (!ALLOWED_AUDIO_MIMES.has(mime) && !mime.startsWith('audio/')) {
      return { valid: false, error: 'يُسمح فقط بملفات الصوت (MP3 / WAV / OGG / M4A / WebM).' };
    }
    if (file.size > 25 * 1024 * 1024) {
      return { valid: false, error: 'الحد الأقصى لحجم الملف الصوتي 25 ميجا.' };
    }
    return { valid: true };
  }

  // 'media' = image or video
  if (ALLOWED_IMAGE_MIMES.has(mime)) {
    if (file.size > 15 * 1024 * 1024) {
      return { valid: false, error: 'الحد الأقصى لحجم الصورة 15 ميجا.' };
    }
    return { valid: true };
  }
  if (ALLOWED_VIDEO_MIMES.has(mime)) {
    if (file.size > 60 * 1024 * 1024) {
      return { valid: false, error: 'الحد الأقصى لحجم الفيديو 60 ميجا.' };
    }
    return { valid: true };
  }
  return { valid: false, error: 'نوع الملف غير مدعوم. يُسمح فقط بالصور والفيديوهات القياسية.' };
}

// --- Same-Origin Unlock Proof for games.html (survives noopener new tab, expires in 4h) ---
export function markMemoryUnlockedInSession(memoryId) {
  try {
    const payload = JSON.stringify({ ts: Date.now() });
    sessionStorage.setItem(`sp_unlocked_${memoryId}`, payload);
    localStorage.setItem(`sp_unlocked_${memoryId}`, payload);
  } catch {}
}
