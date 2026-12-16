import { doc, getDoc, setDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import { signInAnonymously, setPersistence, inMemoryPersistence } from 'firebase/auth';
import { db, auth } from './config/firebase.js';

// Silence non-error console output in production builds
if (import.meta.env.PROD) {
  console.log = () => {};
  console.debug = () => {};
  console.info = () => {};
  console.warn = () => {};
}

// Strict HTML sanitizer to prevent Stored XSS
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Module-scoped private state (NEVER exposed on window)
let localDeviceId = localStorage.getItem('secret_games_device_id');
if (!localDeviceId) {
  const randBytes = new Uint8Array(8);
  crypto.getRandomValues(randBytes);
  const randHex = Array.from(randBytes, (b) => b.toString(16).padStart(2, '0')).join('');
  localDeviceId = 'dev_' + randHex;
  try {
    localStorage.setItem('secret_games_device_id', localDeviceId);
  } catch {}
}

let memoryData = null;
const memoryId = new URLSearchParams(window.location.search).get('id');
let gameUnsubscribe = null;

function pruneExpiredUnlockTokens() {
  try {
    const now = Date.now();
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith('sp_unlocked_')) {
        try {
          const parsed = JSON.parse(localStorage.getItem(k) || '{}');
          if (!parsed.ts || now - parsed.ts >= 4 * 60 * 60 * 1000) {
            localStorage.removeItem(k);
          }
        } catch {
          localStorage.removeItem(k);
        }
      }
    }
  } catch {}
}

function hasValidUnlockSession(id) {
  try {
    const raw = sessionStorage.getItem(`sp_unlocked_${id}`) || localStorage.getItem(`sp_unlocked_${id}`);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.ts === 'number' && Date.now() - parsed.ts < 4 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

function showError(message) {
  document.getElementById('loading-screen')?.classList.add('hidden');
  const errorScreen = document.getElementById('error-screen');
  errorScreen?.classList.remove('hidden');
  const msgEl = document.getElementById('error-message');
  if (msgEl) msgEl.innerText = message;
}

function initializeAppUI(data) {
  document.getElementById('loading-screen')?.classList.add('hidden');
  document.getElementById('main-content')?.classList.remove('hidden');
  const accentColor = data.themeColors?.accent || '#eab308';
  document.documentElement.style.setProperty('--accent-color', accentColor);
}

function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

async function init() {
  pruneExpiredUnlockTokens();

  if (!memoryId || !/^[A-Za-z0-9_-]{6,64}$/.test(memoryId)) {
    showError('عفواً، لم يتم العثور على رابط صالح.');
    return;
  }

  if (!hasValidUnlockSession(memoryId)) {
    showError('يرجى فتح صفحة الذكرى أولاً وإدخال كلمة المرور ثم الدخول لصالة الألعاب من داخلها 🔒');
    return;
  }

  try {
    await setPersistence(auth, inMemoryPersistence);
    await signInAnonymously(auth);

    const docRef = doc(db, 'memories', memoryId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      if (data.allowGames && !data.isArchived) {
        memoryData = data;
        initializeAppUI(data);
      } else {
        showError('عفواً، صالة الألعاب غير مفعلة لهذه الصفحة.');
      }
    } else {
      showError('عفواً، هذه الصفحة غير موجودة.');
    }
  } catch {
    showError('حدث خطأ أثناء الاتصال بالسيرفر. يرجى التأكد من اتصالك بالإنترنت وتحديث الصفحة.');
  }
}

function updateBgEmojis(emojisArr) {
  const bgContainer = document.getElementById('bg-emojis');
  if (!bgContainer || !emojisArr) return;

  bgContainer.innerHTML = '';
  const numEmojis = 6;
  for (let i = 0; i < numEmojis; i++) {
    const el = document.createElement('div');
    el.innerText = emojisArr[Math.floor(Math.random() * emojisArr.length)];
    el.className = 'absolute animate-float opacity-30 text-5xl';
    el.style.left = `${10 + Math.random() * 80}%`;
    el.style.top = `${10 + Math.random() * 80}%`;
    el.style.animationDelay = `${Math.random() * 2}s`;
    el.style.animationDuration = `${4 + Math.random() * 4}s`;
    bgContainer.appendChild(el);
  }
}

function openGame(gameId) {
  document.getElementById('main-content')?.classList.add('hidden');
  const container = document.getElementById('game-container');
  container?.classList.remove('hidden');
  container?.classList.add('flex');

  const titleEl = document.getElementById('current-game-title');
  const areaEl = document.getElementById('game-area');

  if (gameId === 'game-ajnek' && titleEl && areaEl) {
    titleEl.innerHTML = '<i data-lucide="users" class="w-5 h-5 text-yellow-500"></i> عاجنك وخابزك';
    initAjnekOnlineGame(areaEl);
  }
  refreshIcons();
}

async function closeGame() {
  if (confirm('هل أنت متأكد أنك تريد الخروج؟ إذا كنت في منتصف اللعبة سيتم إنهائها للطرف الآخر أيضاً.')) {
    if (gameUnsubscribe) {
      gameUnsubscribe();
      gameUnsubscribe = null;
    }

    if (db && memoryId) {
      try {
        const roomRef = doc(db, 'game_rooms', `${memoryId}_ajnek`);
        await updateDoc(roomRef, { status: 'closed' });
      } catch {}
    }

    document.getElementById('game-container')?.classList.add('hidden');
    document.getElementById('game-container')?.classList.remove('flex');
    document.getElementById('main-content')?.classList.remove('hidden');
    const gameArea = document.getElementById('game-area');
    if (gameArea) gameArea.innerHTML = '';
    const bgEmojis = document.getElementById('bg-emojis');
    if (bgEmojis) bgEmojis.innerHTML = '';
  }
}

function initAjnekOnlineGame(container) {
  const myDeviceId = localDeviceId;
  const roomRef = doc(db, 'game_rooms', `${memoryId}_ajnek`);

  const questions = [
    { id: 1, selfQ: 'إيه هو لونك المفضل؟ 🎨', guessQ: 'إيه هو لون [name] المفضل؟ 🎨', emoji: '🎨' },
    { id: 2, selfQ: 'أكتر أكلة بتحبها جداً؟ 🍕', guessQ: 'إيه هي أكتر أكلة [name] [v_love_ha] جداً؟ 🍕', emoji: '🍔' },
    { id: 3, selfQ: 'تاريخ ميلادك إمتى؟ (يوم وشهر) 🎂', guessQ: 'تاريخ ميلاد [name] إمتى؟ 🎂', emoji: '🎉' },
    { id: 4, selfQ: 'إيه أكتر حاجة بتعصبك؟ 😤', guessQ: 'إيه أكتر حاجة بتعصب [name]؟ 😤', emoji: '😠' },
    { id: 5, selfQ: 'أكتر اسم دلع بتحب تتنادى بيه؟ 🥰', guessQ: 'أكتر اسم دلع [name] [v_love_ho]؟ 🥰', emoji: '💖' },
    { id: 6, selfQ: 'لو هتسافر مكان واحد في العالم، تختار فين؟ ✈️', guessQ: 'لو [name] [v_travel] مكان واحد في العالم، [v_choose] فين؟ ✈️', emoji: '🌍' },
    { id: 7, selfQ: 'إيه هو مشروبك المفضل؟ ☕', guessQ: 'إيه هو مشروب [name] المفضل؟ ☕', emoji: '🧋' },
    { id: 8, selfQ: 'أكتر فيلم أو مسلسل بتحبه؟ 🎬', guessQ: 'أكتر فيلم أو مسلسل [name] [v_love_ho]؟ 🎬', emoji: '🍿' },
    { id: 9, selfQ: 'مقاس حذائك (كوتشي) كام؟ 👟', guessQ: 'مقاس حذاء [name] كام؟ 👟', emoji: '👞' },
    { id: 10, selfQ: 'إيه هي أكبر مخاوفك (فوبيا)؟ 👻', guessQ: 'إيه هي أكبر فوبيا/خوف عند [name]؟ 👻', emoji: '🕷️' },
  ];

  let myPlayerNum = null;
  let roomState = null;

  function showSplashIntro() {
    updateBgEmojis(['👨‍🍳', '👩‍🍳', '🥖', '🥨', '🥐', '🧠', '🤔', '✨']);
    container.innerHTML = `
      <div class="flex flex-col items-center justify-center min-h-[80vh] p-4 md:p-8 max-w-lg mx-auto animate-slide-up w-full">
        <div class="relative w-40 h-40 mb-6 flex items-center justify-center group">
          <div class="absolute inset-0 bg-gradient-to-br from-yellow-400 to-orange-500 blur-2xl rounded-full animate-pulse-glow opacity-50"></div>
          <div class="text-7xl absolute animate-bounce-rotate z-10 drop-shadow-2xl">🧠</div>
          <div class="text-5xl absolute -right-4 top-2 animate-float drop-shadow-xl" style="animation-delay: 0.5s;">🥖</div>
          <div class="text-5xl absolute -left-4 bottom-2 animate-float drop-shadow-xl" style="animation-delay: 1s;">👩‍❤️‍👨</div>
        </div>
        <h2 class="text-4xl md:text-5xl font-black font-alexandria text-white mb-8 drop-shadow-[0_0_20px_rgba(234,179,8,0.6)] text-center tracking-wide">
          عاجنك وخابزك
        </h2>
        <div class="bg-black/40 border border-white/10 rounded-[2rem] p-6 md:p-8 mb-10 w-full shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative overflow-hidden backdrop-blur-xl">
          <div class="absolute top-0 right-0 w-full h-1 bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500"></div>
          <h4 class="text-yellow-400 font-black text-xl mb-6 text-center border-b border-white/5 pb-4 flex items-center justify-center gap-2">
            <i data-lucide="scroll-text" class="w-6 h-6"></i> إزاي نلعب؟
          </h4>
          <div class="space-y-5 text-right">
            <p class="text-gray-200 text-sm md:text-base flex items-start gap-3 leading-relaxed">
              <span class="p-1.5 bg-white/10 rounded-xl text-yellow-400 shrink-0 shadow-inner"><i data-lucide="edit-3" class="w-4 h-4"></i></span>
              كل واحد فيكم هيجاوب على ١٠ أسئلة عن نفسه سراً في البداية.
            </p>
            <p class="text-gray-200 text-sm md:text-base flex items-start gap-3 leading-relaxed">
              <span class="p-1.5 bg-white/10 rounded-xl text-yellow-400 shrink-0 shadow-inner"><i data-lucide="brain" class="w-4 h-4"></i></span>
              بعد كده، هتبدأوا تخمنوا إجابات بعض في نفس اللحظة!
            </p>
            <p class="text-gray-200 text-sm md:text-base flex items-start gap-3 leading-relaxed">
              <span class="p-1.5 bg-white/10 rounded-xl text-yellow-400 shrink-0 shadow-inner"><i data-lucide="award" class="w-4 h-4"></i></span>
              اللي هيجمع نقط أكتر ومطابقة لتفكير التاني.. يبقى هو اللي عاجنه وخابزه 😉
            </p>
          </div>
        </div>
        <button id="yalla-bina-btn" class="w-full py-5 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-black rounded-[1.5rem] font-black text-2xl transition-transform active:scale-95 shadow-[0_15px_40px_rgba(245,158,11,0.4)] flex items-center justify-center gap-3 group">
          يلا بينا <i data-lucide="rocket" class="w-7 h-7 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform"></i>
        </button>
      </div>
    `;
    refreshIcons();

    document.getElementById('yalla-bina-btn').onclick = () => {
      container.innerHTML = `
        <div class="flex flex-col items-center justify-center h-full p-6 text-center animate-fade-in flex-1">
          <i data-lucide="loader-2" class="w-16 h-16 text-yellow-500 animate-spin mb-4 drop-shadow-[0_0_15px_rgba(234,179,8,0.5)]"></i>
          <h3 class="text-2xl font-bold font-alexandria text-white tracking-wider">جاري إنشاء الغرفة السحرية... ✨</h3>
        </div>
      `;
      refreshIcons();
      joinRoom();
    };
  }

  async function joinRoom() {
    try {
      const docSnap = await getDoc(roomRef);

      if (!docSnap.exists() || docSnap.data().status === 'closed') {
        myPlayerNum = 1;
        await setDoc(roomRef, {
          status: 'waiting',
          p1: { id: myDeviceId, name: memoryData?.recipientName || '', gender: '', ready: false, answers: {}, guesses: {}, score: 0 },
          p2: { id: null, name: memoryData?.senderName || '', gender: '', ready: false, answers: {}, guesses: {}, score: 0 },
          currentQ: 0,
          lastAction: Date.now(),
        });
      } else {
        const data = docSnap.data();
        if (data.p1.id === myDeviceId) {
          myPlayerNum = 1;
        } else if (data.p2.id === myDeviceId) {
          myPlayerNum = 2;
        } else if (!data.p2.id) {
          myPlayerNum = 2;
          await updateDoc(roomRef, {
            'p2.id': myDeviceId,
            status: 'waiting',
          });
        } else {
          alert('الغرفة ممتلئة حالياً.');
          closeGame();
          return;
        }
      }

      listenToRoom();
    } catch {
      alert('حدث خطأ أثناء الاتصال بغرفة اللعب.');
      closeGame();
    }
  }

  function listenToRoom() {
    gameUnsubscribe = onSnapshot(roomRef, (docSnap) => {
      if (docSnap.exists()) {
        roomState = docSnap.data();
        if (roomState.status === 'closed') {
          alert('تم إغلاق اللعبة من الطرف الآخر.');
          closeGame();
          return;
        }
        renderState();
      }
    });
  }

  function formatQuestion(qText, targetName, targetGender) {
    const safeName = escapeHtml(targetName);
    let txt = qText.replace(
      /\[name\]/g,
      `<span class="text-[var(--guess-theme)] underline decoration-wavy decoration-[var(--guess-theme)] underline-offset-4">${safeName}</span>`
    );

    if (targetGender === 'boy') {
      txt = txt
        .replace(/\[v_love_ha\]/g, 'بيحبها')
        .replace(/\[v_love_ho\]/g, 'بيحبه')
        .replace(/\[v_travel\]/g, 'هيسافر')
        .replace(/\[v_choose\]/g, 'هيختار');
    } else {
      txt = txt
        .replace(/\[v_love_ha\]/g, 'بتحبها')
        .replace(/\[v_love_ho\]/g, 'بتحبه')
        .replace(/\[v_travel\]/g, 'هتسافر')
        .replace(/\[v_choose\]/g, 'هتختار');
    }
    return txt;
  }

  function normalizeArabic(text) {
    if (!text) return '';
    return text
      .trim()
      .toLowerCase()
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[^ا-ي0-9a-z]/g, '');
  }

  function isMatch(ans1, ans2) {
    const norm1 = normalizeArabic(ans1);
    const norm2 = normalizeArabic(ans2);
    if (norm1 === norm2) return true;
    if (norm1.length > 2 && norm2.length > 2) {
      if (norm1.includes(norm2) || norm2.includes(norm1)) return true;
    }
    return false;
  }

  function renderState() {
    if (!roomState) return;

    const me = myPlayerNum === 1 ? roomState.p1 : roomState.p2;
    const other = myPlayerNum === 1 ? roomState.p2 : roomState.p1;

    container.innerHTML = '';

    if (roomState.status === 'waiting') {
      updateBgEmojis(['👋', '👀', '🎮', '✨', '⏳']);
      container.innerHTML = `
        <div class="flex flex-col items-center justify-center min-h-[80vh] p-4 md:p-8 max-w-lg mx-auto animate-pop w-full">
          <div class="text-center mb-8 relative">
            <div class="absolute -inset-4 bg-yellow-500/20 blur-xl rounded-full"></div>
            <div class="w-24 h-24 bg-gradient-to-br from-yellow-400 to-orange-500 text-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-[0_10px_30px_rgba(245,158,11,0.4)] relative z-10">
              <i data-lucide="globe" class="w-12 h-12 animate-pulse"></i>
            </div>
            <h3 class="text-4xl font-black font-alexandria mb-2 text-white drop-shadow-md relative z-10">غرفة اللعب</h3>
            <p class="text-gray-300 text-sm relative z-10">ظبط بياناتك واضغط جاهز عشان تبدأوا!</p>
          </div>

          <div class="w-full question-card p-6 rounded-[2rem] shadow-2xl mb-8 relative overflow-hidden">
            <div class="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl"></div>
            <div class="mb-6 relative z-10">
              <label class="text-xs font-bold opacity-70 mb-2 block text-yellow-400">اسمك إيه؟</label>
              <input id="my-name" type="text" maxlength="40" value="${escapeHtml(me.name)}" class="w-full bg-black/50 border border-white/10 p-4 rounded-xl text-center font-bold text-white outline-none focus:border-yellow-500 transition shadow-inner text-lg" placeholder="اكتب اسمك..." ${me.ready ? 'disabled' : ''} />
            </div>

            <div class="flex gap-4 mb-6 relative z-10">
              <label class="flex-1 cursor-pointer relative text-blue-400 group">
                <input type="radio" name="my_gender" value="boy" class="peer hidden gender-radio" ${me.gender === 'boy' ? 'checked' : ''} ${me.ready ? 'disabled' : ''}>
                <div class="p-4 text-center border-2 border-white/10 rounded-2xl transition-all peer-hover:border-blue-400/50 flex flex-col items-center gap-2 bg-black/20 group-active:scale-95">
                  <span class="text-4xl group-hover:animate-bounce">👦🏻</span>
                  <span class="text-sm font-bold">ولد</span>
                </div>
              </label>
              <label class="flex-1 cursor-pointer relative text-pink-400 group">
                <input type="radio" name="my_gender" value="girl" class="peer hidden gender-radio" ${me.gender === 'girl' ? 'checked' : ''} ${me.ready ? 'disabled' : ''}>
                <div class="p-4 text-center border-2 border-white/10 rounded-2xl transition-all peer-hover:border-pink-400/50 flex flex-col items-center gap-2 bg-black/20 group-active:scale-95">
                  <span class="text-4xl group-hover:animate-bounce">👩🏻</span>
                  <span class="text-sm font-bold">بنت</span>
                </div>
              </label>
            </div>

            ${
              me.ready
                ? `<div class="w-full py-4 bg-green-500/20 border border-green-500/50 text-green-400 rounded-2xl font-bold flex justify-center items-center gap-2 shadow-[inset_0_0_20px_rgba(34,197,94,0.2)] animate-pulse"><i data-lucide="check-circle" class="w-6 h-6"></i> جاهز وفي انتظار ${other.id ? 'الطرف التاني...' : 'دخول الطرف التاني...'}</div>`
                : `<button id="ready-btn" class="w-full py-4 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-black rounded-2xl font-black text-xl transition-transform active:scale-95 shadow-[0_10px_30px_rgba(245,158,11,0.4)] flex justify-center items-center gap-2"><i data-lucide="zap" class="w-6 h-6"></i> أنا جاهز!</button>`
            }
          </div>

          <div class="w-full glass-card p-4 rounded-2xl flex items-center justify-between shadow-lg">
            <div class="flex items-center gap-4">
              <div class="w-12 h-12 rounded-full bg-black/50 flex items-center justify-center border border-white/10 text-2xl shadow-inner">
                ${!other.id ? '⏳' : other.gender === 'boy' ? '👦🏻' : other.gender === 'girl' ? '👩🏻' : '👤'}
              </div>
              <div>
                <p class="font-bold text-white text-base">${!other.id ? 'الطرف التاني' : escapeHtml(other.name) || 'مجهول'}</p>
                <p class="text-xs ${other.ready ? 'text-green-400 font-bold' : 'text-gray-400'}">${!other.id ? 'لسه مدخلش الغرفة...' : other.ready ? 'جاهز للعب!' : 'بيجهز نفسه...'}</p>
              </div>
            </div>
            <div class="bg-black/40 p-2 rounded-full">
              ${other.ready ? '<i data-lucide="check-circle" class="text-green-400 w-6 h-6"></i>' : '<i data-lucide="loader-2" class="text-gray-500 w-6 h-6 animate-spin"></i>'}
            </div>
          </div>
        </div>
      `;

      let currentSelectedGender = me.gender;
      container.querySelectorAll('input[name="my_gender"]').forEach((radio) => {
        radio.addEventListener('change', (ev) => {
          currentSelectedGender = ev.target.value;
        });
      });

      if (!me.ready) {
        document.getElementById('ready-btn').onclick = async () => {
          const name = document.getElementById('my-name').value.trim().slice(0, 40);
          if (!name || !currentSelectedGender) return alert('لازم تكتب اسمك وتختار نوعك!');

          const updateObj = {
            [`p${myPlayerNum}.name`]: name,
            [`p${myPlayerNum}.gender`]: currentSelectedGender,
            [`p${myPlayerNum}.ready`]: true,
          };

          if (other.ready) {
            updateObj.status = 'playing_self';
          }

          try {
            await updateDoc(roomRef, updateObj);
          } catch {
            alert('حدث خطأ أثناء إرسال البيانات.');
          }
        };
      }
    } else if (roomState.status === 'playing_self') {
      const qIndex = roomState.currentQ;
      const q = questions[qIndex];
      const progress = (qIndex / questions.length) * 100;

      updateBgEmojis(['🤫', '✍️', '💭', '📝', q.emoji]);

      const myAns = me.answers[q.id];
      const otherAns = other.answers[q.id];

      if (!myAns) {
        document.documentElement.style.setProperty('--focus-color', 'rgba(59,130,246,0.4)');
        container.innerHTML = `
          <div class="max-w-lg mx-auto p-4 md:p-6 pt-8 w-full animate-pop flex-1 flex flex-col">
            <div class="mb-8 shrink-0 bg-black/40 p-4 rounded-2xl border border-white/5 backdrop-blur-md">
              <div class="flex justify-between items-center text-sm font-bold mb-3 text-gray-300">
                <span class="flex items-center gap-2"><span class="text-2xl animate-bounce-rotate">🤫</span> <span class="text-blue-400">إجاباتك السرية</span></span>
                <span class="bg-white/10 px-4 py-1.5 rounded-full font-mono text-white shadow-inner">${qIndex + 1} / 10</span>
              </div>
              <div class="w-full bg-black/60 rounded-full h-2.5 overflow-hidden border border-white/5 shadow-inner">
                <div class="bg-gradient-to-r from-blue-600 to-blue-400 h-full rounded-full transition-all duration-500 shadow-[0_0_15px_rgba(59,130,246,0.8)] relative" style="width: ${progress}%">
                  <div class="absolute inset-0 bg-white/20 w-full h-full" style="animation: shimmer 2s infinite linear;"></div>
                </div>
              </div>
            </div>

            <div class="question-card p-8 md:p-10 rounded-[2.5rem] text-center mb-8 relative flex-1 flex flex-col justify-center items-center">
              <div class="absolute -top-10 left-1/2 -translate-x-1/2 text-6xl drop-shadow-2xl animate-float">${q.emoji}</div>
              <h2 class="text-2xl md:text-3xl font-black font-alexandria text-white leading-relaxed mb-10 drop-shadow-md mt-4">${q.selfQ}</h2>
              <div class="w-full relative">
                <input type="text" id="ans-input" maxlength="150" class="input-glow w-full bg-black/60 border-2 border-white/10 focus:border-blue-500 p-5 md:p-6 rounded-2xl text-center font-bold text-xl text-white outline-none transition shadow-inner" placeholder="إجابتك بصراحة..." autocomplete="off" />
              </div>
            </div>

            <button id="submit-ans" class="w-full py-5 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white rounded-2xl font-black text-xl transition-all active:scale-95 shadow-[0_15px_40px_rgba(59,130,246,0.4)] shrink-0 flex justify-center items-center gap-2 hover:-translate-y-1">
              تأكيد وإرسال سراً <i data-lucide="lock" class="w-6 h-6"></i>
            </button>
          </div>
        `;

        setTimeout(() => document.getElementById('ans-input')?.focus(), 300);

        document.getElementById('submit-ans').onclick = async () => {
          const val = document.getElementById('ans-input').value.trim().slice(0, 150);
          if (!val) return;

          const updateObj = {
            [`p${myPlayerNum}.answers.${q.id}`]: val,
          };

          if (otherAns) {
            if (qIndex < questions.length - 1) {
              updateObj.currentQ = qIndex + 1;
            } else {
              updateObj.status = 'playing_guess';
              updateObj.currentQ = 0;
            }
          }

          try {
            await updateDoc(roomRef, updateObj);
          } catch {}
        };

        document.getElementById('ans-input').addEventListener('keypress', (e) => {
          if (e.key === 'Enter') document.getElementById('submit-ans').click();
        });
      } else {
        updateBgEmojis(['⏳', '☕', '👀', '📱']);
        container.innerHTML = `
          <div class="flex flex-col items-center justify-center min-h-[80vh] p-6 text-center animate-fade-in">
            <div class="w-24 h-24 bg-green-500/20 text-green-400 rounded-full flex items-center justify-center mb-8 border border-green-500/30 shadow-[0_0_40px_rgba(34,197,94,0.3)] relative">
              <div class="absolute inset-0 bg-green-500/10 rounded-full animate-ping"></div>
              <i data-lucide="check" class="w-12 h-12 relative z-10"></i>
            </div>
            <h3 class="text-3xl font-black font-alexandria text-white mb-4 drop-shadow-md">إجابتك في الحفظ والصون 🔒</h3>
            <div class="bg-black/30 p-4 rounded-xl border border-white/10 flex items-center gap-3">
              <i data-lucide="loader-2" class="w-5 h-5 text-yellow-500 animate-spin"></i>
              <p class="text-gray-300 font-bold">مستنيين <span class="text-yellow-400">${escapeHtml(other.name)}</span> يخلص...</p>
            </div>
          </div>
        `;
      }
    } else if (roomState.status === 'playing_guess') {
      const qIndex = roomState.currentQ;
      const q = questions[qIndex];
      const progress = (qIndex / questions.length) * 100;

      updateBgEmojis(['🤔', '🧠', '🎯', '👀', q.emoji]);

      const myGuess = me.guesses[q.id];
      const otherGuess = other.guesses[q.id];

      if (!myGuess) {
        const displayQ = formatQuestion(q.guessQ, other.name, other.gender);
        document.documentElement.style.setProperty('--guess-theme', '#a855f7');
        document.documentElement.style.setProperty('--focus-color', 'rgba(168,85,247,0.4)');

        container.innerHTML = `
          <div class="max-w-lg mx-auto p-4 md:p-6 pt-8 w-full animate-pop flex-1 flex flex-col">
            <div class="mb-8 shrink-0 bg-black/40 p-4 rounded-2xl border border-white/5 backdrop-blur-md">
              <div class="flex justify-between items-center text-sm font-bold mb-3 text-gray-300">
                <span class="flex items-center gap-2"><span class="text-2xl animate-pulse">🤔</span> <span class="text-purple-400">وقت التخمين!</span></span>
                <span class="bg-white/10 px-4 py-1.5 rounded-full font-mono text-white shadow-inner">${qIndex + 1} / 10</span>
              </div>
              <div class="w-full bg-black/60 rounded-full h-2.5 overflow-hidden border border-white/5 shadow-inner">
                <div class="bg-gradient-to-r from-purple-600 to-purple-400 h-full rounded-full transition-all duration-500 shadow-[0_0_15px_rgba(168,85,247,0.8)] relative" style="width: ${progress}%">
                  <div class="absolute inset-0 bg-white/20 w-full h-full" style="animation: shimmer 2s infinite linear;"></div>
                </div>
              </div>
            </div>

            <div class="question-card p-8 md:p-10 rounded-[2.5rem] border-t border-l border-purple-500/30 text-center shadow-[0_25px_50px_rgba(0,0,0,0.6)] mb-8 relative flex-1 flex flex-col justify-center items-center">
              <div class="absolute -top-10 left-1/2 -translate-x-1/2 w-20 h-20 bg-[#1a1a2e] rounded-full border-4 border-purple-500 flex items-center justify-center shadow-[0_0_30px_rgba(168,85,247,0.5)]">
                <i data-lucide="brain" class="w-10 h-10 text-purple-400 animate-pulse"></i>
              </div>
              <h2 class="text-2xl md:text-3xl font-black font-alexandria leading-relaxed mb-10 drop-shadow-md text-white mt-6">${displayQ}</h2>
              <div class="w-full relative">
                <input type="text" id="guess-input" maxlength="150" class="input-glow w-full bg-black/60 border-2 border-white/10 focus:border-white p-5 md:p-6 rounded-2xl text-center font-bold text-xl text-white outline-none transition shadow-inner" placeholder="يا ترى هيجاوب يقول إيه؟..." autocomplete="off" />
              </div>
            </div>

            <button id="submit-guess" class="w-full py-5 bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white rounded-2xl font-black text-xl transition-transform active:scale-95 shadow-[0_15px_40px_rgba(168,85,247,0.4)] shrink-0 flex justify-center items-center gap-3 hover:-translate-y-1">
              <i data-lucide="scan-eye" class="w-6 h-6"></i> اكشف النتيجة!
            </button>
          </div>
        `;

        setTimeout(() => document.getElementById('guess-input')?.focus(), 300);

        document.getElementById('submit-guess').onclick = async () => {
          const val = document.getElementById('guess-input').value.trim().slice(0, 150);
          if (!val) return;

          const realOtherAns = other.answers[q.id];
          const match = isMatch(val, realOtherAns);
          const newScore = me.score + (match ? 1 : 0);

          const updateObj = {
            [`p${myPlayerNum}.guesses.${q.id}`]: val,
            [`p${myPlayerNum}.score`]: newScore,
          };

          if (otherGuess) {
            if (qIndex < questions.length - 1) {
              updateObj.currentQ = qIndex + 1;
            } else {
              updateObj.status = 'finished';
            }
          }

          try {
            await updateDoc(roomRef, updateObj);
            showFeedback(match, val, realOtherAns, other.name, () => {});
          } catch {}
        };

        document.getElementById('guess-input').addEventListener('keypress', (e) => {
          if (e.key === 'Enter') document.getElementById('submit-guess').click();
        });
      } else {
        updateBgEmojis(['⏳', '😬', '👀', '⁉️']);
        container.innerHTML = `
          <div class="flex flex-col items-center justify-center min-h-[80vh] p-6 text-center animate-fade-in">
            <div class="w-24 h-24 bg-purple-500/20 text-purple-400 rounded-full flex items-center justify-center mb-8 border border-purple-500/30 shadow-[0_0_40px_rgba(168,85,247,0.3)] relative">
              <div class="absolute inset-0 bg-purple-500/10 rounded-full animate-ping"></div>
              <i data-lucide="eye" class="w-12 h-12 relative z-10 animate-pulse"></i>
            </div>
            <h3 class="text-3xl font-black font-alexandria text-white mb-4 drop-shadow-md">في انتظار ${escapeHtml(other.name)}...</h3>
            <div class="bg-black/30 p-4 rounded-xl border border-white/10 flex items-center justify-center gap-3 w-full max-w-xs mx-auto">
              <i data-lucide="loader-2" class="w-5 h-5 text-yellow-500 animate-spin"></i>
              <p class="text-gray-300 font-bold">بيفكر في إجابته...</p>
            </div>
          </div>
        `;
      }
    } else if (roomState.status === 'finished') {
      updateBgEmojis(['🏆', '🎉', '🎊', '✨', '❤️', '🔥']);
      const p1Percent = Math.round((roomState.p1.score / questions.length) * 100);
      const p2Percent = Math.round((roomState.p2.score / questions.length) * 100);

      const safeP1Name = escapeHtml(roomState.p1.name);
      const safeP2Name = escapeHtml(roomState.p2.name);

      let winnerText = '';
      let winDesc = '';
      let winnerColor = '';

      if (p1Percent > p2Percent) {
        winnerText = `🏆 ${safeP1Name} الفائز!`;
        winDesc = `<span class="text-blue-400 font-bold">${safeP1Name}</span> طلع عاجن <span class="text-purple-400 font-bold">${safeP2Name}</span> وخابزه أكتر! 🎉`;
        winnerColor = 'from-blue-600 to-blue-400';
      } else if (p2Percent > p1Percent) {
        winnerText = `🏆 ${safeP2Name} الفائز!`;
        winDesc = `<span class="text-purple-400 font-bold">${safeP2Name}</span> طلعت عاجنة <span class="text-blue-400 font-bold">${safeP1Name}</span> وخابزاه أكتر! 🎉`;
        winnerColor = 'from-purple-600 to-pink-500';
      } else {
        winnerText = '🤝 تعادل أسطوري!';
        winDesc = 'انتو الاتنين فاهمين بعض صح وحافظين بعض! ❤️';
        winnerColor = 'from-yellow-500 to-orange-500';
      }

      let tableHTML = `<div class="space-y-6 mt-12 w-full">`;
      questions.forEach((q) => {
        const p1Real = roomState.p1.answers[q.id] || '-';
        const p2Real = roomState.p2.answers[q.id] || '-';
        const p1Guess = roomState.p1.guesses[q.id] || '-';
        const p2Guess = roomState.p2.guesses[q.id] || '-';

        const p1Match = isMatch(p1Guess, p2Real);
        const p2Match = isMatch(p2Guess, p1Real);

        tableHTML += `
          <div class="question-card rounded-[2rem] p-6 text-right relative overflow-hidden hover:-translate-y-1 transition-transform">
            <div class="absolute top-0 right-0 w-16 h-16 bg-white/5 rounded-full blur-xl"></div>
            <h5 class="text-base md:text-lg font-bold text-white mb-5 border-b border-white/10 pb-3 pl-2 flex items-center gap-2">
              <span class="text-2xl">${q.emoji}</span> ${q.selfQ}
            </h5>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
              <div class="bg-black/50 p-5 rounded-2xl border-l-4 ${p1Match ? 'border-l-green-500 shadow-[inset_0_0_20px_rgba(34,197,94,0.05)]' : 'border-l-red-500 shadow-[inset_0_0_20px_rgba(239,68,68,0.05)]'} relative">
                <div class="absolute top-3 left-3 text-2xl">${p1Match ? '✅' : '❌'}</div>
                <div class="text-gray-400 mb-3 text-xs font-bold"><span class="text-blue-400">${safeP1Name}</span> خمن:</div>
                <div class="font-bold text-white text-lg mb-2">"${escapeHtml(p1Guess)}"</div>
                <div class="opacity-70 text-xs bg-white/5 p-2.5 rounded-xl mt-3 flex items-center gap-2">
                  <i data-lucide="info" class="w-4 h-4"></i> الحقيقة: <span class="font-bold text-white">"${escapeHtml(p2Real)}"</span>
                </div>
              </div>
              <div class="bg-black/50 p-5 rounded-2xl border-l-4 ${p2Match ? 'border-l-green-500 shadow-[inset_0_0_20px_rgba(34,197,94,0.05)]' : 'border-l-red-500 shadow-[inset_0_0_20px_rgba(239,68,68,0.05)]'} relative">
                <div class="absolute top-3 left-3 text-2xl">${p2Match ? '✅' : '❌'}</div>
                <div class="text-gray-400 mb-3 text-xs font-bold"><span class="text-purple-400">${safeP2Name}</span> خمن:</div>
                <div class="font-bold text-white text-lg mb-2">"${escapeHtml(p2Guess)}"</div>
                <div class="opacity-70 text-xs bg-white/5 p-2.5 rounded-xl mt-3 flex items-center gap-2">
                  <i data-lucide="info" class="w-4 h-4"></i> الحقيقة: <span class="font-bold text-white">"${escapeHtml(p1Real)}"</span>
                </div>
              </div>
            </div>
          </div>
        `;
      });
      tableHTML += `</div>`;

      container.innerHTML = `
        <div class="max-w-4xl mx-auto p-4 md:p-8 animate-slide-up pb-24 w-full flex flex-col items-center">
          <div class="w-full text-center mb-6 bg-gradient-to-b from-[#1a1a2e] to-black/60 p-8 md:p-12 rounded-[3rem] border border-white/10 shadow-[0_30px_60px_rgba(0,0,0,0.7)] relative overflow-hidden">
            <div class="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5 mix-blend-overlay"></div>
            <div class="absolute top-0 left-0 w-full h-2 bg-gradient-to-r ${winnerColor}"></div>
            <div class="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br ${winnerColor} rounded-full mb-6 shadow-xl animate-bounce-slow">
              <i data-lucide="trophy" class="w-10 h-10 text-white"></i>
            </div>
            <h2 class="text-4xl md:text-6xl font-black font-alexandria text-white mb-4 drop-shadow-2xl">${winnerText}</h2>
            <p class="text-gray-300 text-lg md:text-xl mb-10 max-w-md mx-auto leading-relaxed">${winDesc}</p>
            <div class="flex justify-center items-end gap-4 md:gap-12 mt-6 relative z-10">
              <div class="text-center flex flex-col items-center">
                <div class="w-24 h-24 md:w-32 md:h-32 rounded-full border-8 ${p1Percent > p2Percent ? 'border-yellow-400 shadow-[0_0_40px_rgba(250,204,21,0.6)] scale-110 z-20' : 'border-blue-500/30'} flex items-center justify-center text-3xl md:text-4xl font-black text-white bg-black/90 mb-4 transition-transform backdrop-blur-sm">
                  ${p1Percent}%
                </div>
                <span class="font-black text-xl text-blue-400 bg-blue-500/10 px-4 py-1 rounded-full border border-blue-500/20">${safeP1Name}</span>
              </div>
              <div class="text-5xl opacity-20 font-black italic pb-12">VS</div>
              <div class="text-center flex flex-col items-center">
                <div class="w-24 h-24 md:w-32 md:h-32 rounded-full border-8 ${p2Percent > p1Percent ? 'border-yellow-400 shadow-[0_0_40px_rgba(250,204,21,0.6)] scale-110 z-20' : 'border-purple-500/30'} flex items-center justify-center text-3xl md:text-4xl font-black text-white bg-black/90 mb-4 transition-transform backdrop-blur-sm">
                  ${p2Percent}%
                </div>
                <span class="font-black text-xl text-purple-400 bg-purple-500/10 px-4 py-1 rounded-full border border-purple-500/20">${safeP2Name}</span>
              </div>
            </div>
          </div>

          <div class="w-full flex items-center gap-4 mb-2 mt-8">
            <div class="h-px bg-white/10 flex-1"></div>
            <h3 class="text-2xl font-black font-alexandria text-white flex items-center gap-3"><i data-lucide="file-search" class="text-yellow-500 w-6 h-6"></i> المراجعة النهائية</h3>
            <div class="h-px bg-white/10 flex-1"></div>
          </div>

          ${tableHTML}

          <div class="mt-16 w-full max-w-md flex flex-col gap-4">
            <button id="restart-btn" class="w-full py-5 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-black rounded-2xl font-black text-xl transition-transform active:scale-95 shadow-[0_15px_40px_rgba(245,158,11,0.4)] flex items-center justify-center gap-3 hover:-translate-y-1">
              <i data-lucide="rotate-ccw" class="w-6 h-6"></i> نلعب جولة تانية؟
            </button>
            <button id="exit-game-final-btn" class="w-full py-5 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-bold text-lg transition-colors border border-white/10 flex items-center justify-center gap-3">
              <i data-lucide="log-out" class="w-5 h-5 opacity-70"></i> خروج لصالة الألعاب
            </button>
          </div>
        </div>
      `;

      document.getElementById('exit-game-final-btn').onclick = () => closeGame();
      document.getElementById('restart-btn').onclick = async () => {
        try {
          await updateDoc(roomRef, {
            status: 'waiting',
            'p1.ready': false,
            'p2.ready': false,
            'p1.answers': {},
            'p1.guesses': {},
            'p1.score': 0,
            'p2.answers': {},
            'p2.guesses': {},
            'p2.score': 0,
            currentQ: 0,
          });
        } catch {}
      };
    }

    refreshIcons();
  }

  function showFeedback(matched, guess, real, targetName, callback) {
    const overlay = document.createElement('div');
    overlay.className = 'fixed inset-0 z-[300] flex items-center justify-center p-4 backdrop-blur-2xl transition-all duration-300 bg-black/90';

    const bgColor = matched ? 'bg-gradient-to-br from-green-400 to-green-600' : 'bg-gradient-to-br from-red-500 to-rose-600';
    const shadowColor = matched ? 'rgba(34,197,94,0.6)' : 'rgba(239,68,68,0.6)';
    const icon = matched ? 'check-circle' : 'x-octagon';
    const title = matched ? 'عاش! إجابة صحيحة 🎯' : 'غلط للأسف 💔';
    const border = matched ? 'border-green-500/50' : 'border-red-500/50';

    overlay.innerHTML = `
      <div class="w-full max-w-sm bg-[#0a0a14] border-2 ${border} rounded-[2.5rem] p-8 text-center shadow-[0_20px_50px_rgba(0,0,0,0.8)] animate-pop transform scale-100 relative overflow-hidden">
        <div class="absolute inset-0 ${bgColor} opacity-10 pointer-events-none"></div>
        <div class="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl"></div>
        <div class="w-28 h-28 mx-auto rounded-full ${bgColor} text-white flex items-center justify-center mb-8 shadow-[0_0_50px_${shadowColor}] relative z-10 border-4 border-[#0a0a14]">
          <i data-lucide="${icon}" class="w-14 h-14"></i>
        </div>
        <h3 class="text-3xl font-black font-alexandria text-white mb-8 relative z-10 drop-shadow-md">${title}</h3>
        <div class="space-y-4 text-sm text-right bg-black/60 p-6 rounded-3xl border border-white/10 mb-10 relative z-10 shadow-inner">
          <div>
            <span class="opacity-50 block text-[10px] uppercase tracking-widest mb-2 font-bold">إجابتك (تخمينك):</span>
            <span class="font-black text-white text-xl block bg-white/5 p-3 rounded-xl border border-white/5 line-through decoration-red-500/50 decoration-2">${escapeHtml(guess)}</span>
          </div>
          <div class="pt-2">
            <span class="opacity-50 block text-[10px] uppercase tracking-widest mb-2 font-bold">إجابة <span class="text-purple-400">${escapeHtml(targetName)}</span> الحقيقية:</span>
            <span class="font-black ${matched ? 'text-green-400' : 'text-red-400'} text-xl block bg-${matched ? 'green' : 'red'}-500/10 p-3 rounded-xl border border-${matched ? 'green' : 'red'}-500/20">${escapeHtml(real)}</span>
          </div>
        </div>
        <button id="close-feedback" class="w-full py-5 bg-white hover:bg-gray-200 text-black rounded-2xl font-black text-xl transition-transform active:scale-95 shadow-xl relative z-10 flex items-center justify-center gap-2">
          كمل اللعب <i data-lucide="arrow-left" class="w-5 h-5"></i>
        </button>
      </div>
    `;

    if (matched) {
      const guessSpan = overlay.querySelector('span.line-through');
      if (guessSpan) guessSpan.classList.remove('line-through', 'decoration-red-500/50');
    }

    document.body.appendChild(overlay);
    refreshIcons();

    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        if (matched) {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(523.25, ctx.currentTime);
          osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1);
          osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2);
          gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
          osc.start(ctx.currentTime);
          osc.stop(ctx.currentTime + 0.5);
        } else {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(300, ctx.currentTime);
          osc.frequency.linearRampToValueAtTime(150, ctx.currentTime + 0.3);
          gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
          gainNode.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.3);
          osc.start(ctx.currentTime);
          osc.stop(ctx.currentTime + 0.3);
        }
      }
    } catch {}

    document.getElementById('close-feedback').onclick = () => {
      overlay.classList.add('opacity-0');
      overlay.querySelector('div').classList.add('scale-90');
      setTimeout(() => {
        overlay.remove();
        callback();
      }, 300);
    };
  }

  showSplashIntro();
}

window.addEventListener('DOMContentLoaded', () => {
  refreshIcons();
  document.getElementById('btn-open-ajnek')?.addEventListener('click', () => openGame('game-ajnek'));
  document.getElementById('btn-close-game')?.addEventListener('click', () => closeGame());
  document.querySelectorAll('[data-close-window]').forEach((btn) => {
    btn.addEventListener('click', () => window.close());
  });
  init();
});
