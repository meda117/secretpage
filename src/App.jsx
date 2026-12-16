import React, { useState, useEffect, useMemo, useCallback, Suspense, lazy } from 'react';
import { doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';
import {
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
  setPersistence,
  inMemoryPersistence,
  browserSessionPersistence,
  RecaptchaVerifier,
  PhoneAuthProvider,
  PhoneMultiFactorGenerator,
  getMultiFactorResolver,
  onAuthStateChanged,
} from 'firebase/auth';
import { X, Shield, Loader2, Lock } from 'lucide-react';

import { db, auth } from './config/firebase.js';
import { LoadingScreen } from './components/SharedUI.jsx';
import {
  checkRateLimit,
  recordFailedAttempt,
  resetRateLimit,
  encryptJson,
  markMemoryUnlockedInSession,
} from './utils/security.js';
import { preloadYouTubeApi } from './utils/audioEngine.js';

// Lazy load main pages
const PortfolioLanding = lazy(() => import('./pages/Portfolio.jsx'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard.jsx'));
const MemoryEditor = lazy(() => import('./pages/MemoryEditor.jsx'));
const MemoryView = lazy(() => import('./pages/MemoryView.jsx'));
const PasswordWall = lazy(() => import('./pages/MemoryView.jsx').then((m) => ({ default: m.PasswordWall })));
const QuizGame = lazy(() => import('./pages/MemoryView.jsx').then((m) => ({ default: m.QuizGame })));
const MusicPlayer = lazy(() => import('./pages/MemoryView.jsx').then((m) => ({ default: m.MusicPlayer })));

// ============================================================================
// Verify that the currently signed-in Firebase user is an active Admin
// backed by Firestore `admins/{uid}` (strictly admin-only, no hardcoded secrets)
// ============================================================================
async function verifyServerAdmin(user) {
  if (!user || user.isAnonymous || !db) return false;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists() && adminSnap.data()?.role === 'admin' && adminSnap.data()?.active === true;
  } catch {
    return false;
  }
}

const AdminLogin = ({ onCancel, onLogin, isDarkMode }) => {
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState(1); // 1 = Email+Pass, 2 = True Firebase MFA OTP
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [mfaResolver, setMfaResolver] = useState(null);
  const [verificationId, setVerificationId] = useState(null);
  const [maskedPhone, setMaskedPhone] = useState('');

  useEffect(() => {
    return () => {
      if (window.recaptchaVerifier) {
        try {
          window.recaptchaVerifier.clear();
        } catch {}
        window.recaptchaVerifier = null;
      }
    };
  }, []);

  const setupRecaptcha = () => {
    if (!window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
      });
    }
    return window.recaptchaVerifier;
  };

  const handleLoginStep1 = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const rl = checkRateLimit('admin_login', 5, 120);
    if (!rl.allowed) {
      setErrorMsg(`تم قفل المحاولات مؤقتاً لأمان الحساب. انتظر ${rl.remainingSeconds} ثانية.`);
      return;
    }

    if (!email.trim() || !pass) {
      setErrorMsg('يرجى إدخال البريد الإلكتروني وكلمة المرور.');
      return;
    }

    setLoading(true);
    try {
      // Session-only persistence: closing the tab ends the admin session automatically
      await setPersistence(auth, browserSessionPersistence);
      const userCredential = await signInWithEmailAndPassword(auth, email.trim(), pass);

      const isAdmin = await verifyServerAdmin(userCredential.user);
      if (!isAdmin) {
        await signOut(auth);
        recordFailedAttempt('admin_login', 5, 120);
        setErrorMsg('بيانات الدخول غير صحيحة أو الحساب غير مصرح له.');
        setLoading(false);
        return;
      }

      resetRateLimit('admin_login');
      setPass('');
      onLogin(userCredential.user);
    } catch (error) {
      if (error?.code === 'auth/multi-factor-auth-required') {
        try {
          const resolver = getMultiFactorResolver(auth, error);
          const phoneHint = resolver.hints.find(
            (h) => h.factorId === PhoneMultiFactorGenerator.FACTOR_ID
          );
          if (!phoneHint) {
            setErrorMsg('نوع التحقق الثنائي غير مدعوم في هذه الواجهة.');
            setLoading(false);
            return;
          }
          const verifier = setupRecaptcha();
          const phoneProvider = new PhoneAuthProvider(auth);
          const verId = await phoneProvider.verifyPhoneNumber(
            { multiFactorHint: phoneHint, session: resolver.session },
            verifier
          );
          setMfaResolver(resolver);
          setVerificationId(verId);
          setMaskedPhone(phoneHint.phoneNumber || 'رقمك المسجل');
          setStep(2);
          setLoading(false);
          return;
        } catch (mfaErr) {
          setErrorMsg('تعذر إرسال رمز التحقق الثنائي (MFA). حاول مجدداً.');
          setLoading(false);
          return;
        }
      }

      const afterFail = recordFailedAttempt('admin_login', 5, 120);
      if (error?.code === 'auth/too-many-requests') {
        setErrorMsg('تم حظر الدخول مؤقتاً بسبب محاولات متكررة. حاول لاحقاً.');
      } else if (!afterFail.allowed) {
        setErrorMsg(`محاولات خاطئة متكررة. تم القفل لمدة ${afterFail.remainingSeconds} ثانية.`);
      } else {
        setErrorMsg('بيانات الدخول غير صحيحة.');
      }
    }
    setLoading(false);
  };

  const handleVerifyMFA = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!otp.trim() || !mfaResolver || !verificationId) return;

    setLoading(true);
    try {
      const cred = PhoneAuthProvider.credential(verificationId, otp.trim());
      const assertion = PhoneMultiFactorGenerator.assertion(cred);
      const userCredential = await mfaResolver.resolveSignIn(assertion);

      const isAdmin = await verifyServerAdmin(userCredential.user);
      if (!isAdmin) {
        await signOut(auth);
        setErrorMsg('هذا الحساب غير مصرح له بدخول لوحة الإدارة.');
        setStep(1);
        setLoading(false);
        return;
      }

      resetRateLimit('admin_login');
      setPass('');
      setOtp('');
      onLogin(userCredential.user);
    } catch {
      recordFailedAttempt('admin_login', 5, 120);
      setErrorMsg('رمز التحقق (OTP) غير صحيح أو منتهي الصلاحية.');
    }
    setLoading(false);
  };

  return (
    <div
      dir="rtl"
      className={`fixed inset-0 z-50 flex items-center justify-center backdrop-blur-xl ${
        isDarkMode ? 'bg-black/90' : 'bg-white/90'
      }`}
    >
      <div
        className={`glass-panel p-10 rounded-[2.5rem] w-full max-w-sm text-center relative shadow-2xl animate-modal-spring border-t border-indigo-500/30 ${
          isDarkMode ? 'text-white' : 'text-gray-900'
        }`}
      >
        <button
          type="button"
          onClick={onCancel}
          className={`absolute top-6 right-6 p-2 rounded-full transition ${
            isDarkMode ? 'bg-white/5 hover:bg-white/10' : 'bg-black/5 hover:bg-black/10'
          }`}
        >
          <X size={20} />
        </button>
        <div className="w-20 h-20 mx-auto bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-full flex items-center justify-center mb-6 shadow-lg shadow-indigo-500/30">
          {step === 1 ? <Shield size={32} /> : <Lock size={32} />}
        </div>
        <h2 className="text-2xl font-black mb-2 font-alexandria">لوحة التحكم الآمنة 🛡️</h2>
        <p className="text-sm opacity-60 mb-6">
          {step === 1
            ? 'تسجيل دخول الإدارة المصرح لها فقط.'
            : `أدخل رمز التحقق الثنائي المرسل إلى ${maskedPhone}`}
        </p>

        {errorMsg && (
          <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold leading-relaxed">
            {errorMsg}
          </div>
        )}

        <div id="recaptcha-container"></div>

        {step === 1 ? (
          <form onSubmit={handleLoginStep1} autoComplete="off">
            <input
              type="email"
              required
              autoComplete="username"
              className={`w-full p-4 rounded-xl mb-4 outline-none focus:border-indigo-500 transition-colors ${
                isDarkMode
                  ? 'bg-black/40 border border-white/10 text-white placeholder-gray-500'
                  : 'bg-white border border-gray-300 text-gray-900 shadow-sm placeholder-gray-400'
              }`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="البريد الإلكتروني للإدارة"
            />
            <input
              type="password"
              required
              autoComplete="current-password"
              className={`w-full p-4 rounded-xl mb-8 outline-none focus:border-indigo-500 transition-colors text-center tracking-widest text-lg font-mono ${
                isDarkMode
                  ? 'bg-black/40 border border-white/10 text-white placeholder-gray-500'
                  : 'bg-white border border-gray-300 text-gray-900 shadow-sm placeholder-gray-400'
              }`}
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              placeholder="••••••••••••"
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white py-4 rounded-xl font-bold flex justify-center items-center gap-2 shadow-lg disabled:opacity-50 transition-all active:scale-95 text-lg"
            >
              {loading ? <Loader2 size={24} className="animate-spin" /> : 'دخول آمن'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyMFA} autoComplete="off">
            <input
              type="text"
              inputMode="numeric"
              required
              maxLength={6}
              className={`w-full p-4 rounded-xl mb-8 outline-none focus:border-indigo-500 transition-colors text-center tracking-widest text-2xl font-mono ${
                isDarkMode
                  ? 'bg-black/40 border border-white/10 text-white placeholder-gray-500'
                  : 'bg-white border border-gray-300 text-gray-900 shadow-sm placeholder-gray-400'
              }`}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              autoFocus
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white py-4 rounded-xl font-bold flex justify-center items-center gap-2 shadow-lg disabled:opacity-50 transition-all active:scale-95 text-lg"
            >
              {loading ? <Loader2 size={24} className="animate-spin" /> : 'تأكيد التحقق الثنائي'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

const App = () => {
  const urlParams = new URLSearchParams(window.location.search);
  const initialId = urlParams.get('id');
  // Clean admin portal entry: ?portal=admin or #admin (security is enforced 100% by Firebase Auth + Firestore Rules)
  const isAdminRouteRequested = useMemo(() => {
    const portal = urlParams.get('portal');
    const hash = (window.location.hash || '').toLowerCase();
    return portal === 'admin' || hash === '#admin' || hash === '#/admin';
  }, []);

  const [route, setRoute] = useState(() => {
    if (initialId) return 'loading';
    if (isAdminRouteRequested) return 'admin_login';
    return 'portfolio';
  });
  const [memoryId] = useState(initialId);
  const [memoryData, setMemoryData] = useState(null);
  // Cryptographic vault session state kept strictly in memory (never written to localStorage)
  const [vaultSession, setVaultSession] = useState(null);
  const [editingMemory, setEditingMemory] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isQuizCompleted, setIsQuizCompleted] = useState(false);
  const [clientEditing, setClientEditing] = useState(false);
  const [isVerifiedAdmin, setIsVerifiedAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(!!initialId);

  const handleAdminLogout = useCallback(async () => {
    try {
      if (auth) await signOut(auth);
    } catch {}
    setIsVerifiedAdmin(false);
    setEditingMemory(null);
    setRoute('portfolio');
    try {
      window.history.replaceState({}, document.title, window.location.pathname);
    } catch {}
  }, []);

  // Auto-logout admin after 30 minutes of inactivity
  useEffect(() => {
    if (!isVerifiedAdmin || (route !== 'admin_dashboard' && route !== 'admin_editor')) return;
    let timer;
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        handleAdminLogout();
      }, 30 * 60 * 1000);
    };
    const events = ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    resetTimer();
    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [isVerifiedAdmin, route, handleAdminLogout]);

  // Monitor auth state for admin routes so revoking session immediately locks out UI
  useEffect(() => {
    if (!auth) return;
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (route === 'admin_dashboard' || route === 'admin_editor') {
        const ok = await verifyServerAdmin(user);
        if (!ok) {
          setIsVerifiedAdmin(false);
          setEditingMemory(null);
          setRoute('admin_login');
        }
      }
    });
    return () => unsub();
  }, [route]);

  const fetchMemory = useCallback(async (id) => {
    try {
      const docSnap = await getDoc(doc(db, 'memories', id));
      if (docSnap.exists() && !docSnap.data().isArchived) {
        setMemoryData({ id: docSnap.id, ...docSnap.data() });
        setIsLoading(false);
        setRoute('viewer');
      } else {
        setIsLoading(false);
        setRoute('portfolio');
      }
    } catch {
      setIsLoading(false);
      setRoute('portfolio');
    }
  }, []);

  useEffect(() => {
    // Preload MemoryView chunk + YouTube API in parallel with auth/fetch for instant rendering & audio
    if (initialId) {
      import('./pages/MemoryView.jsx').catch(() => {});
      preloadYouTubeApi();
    }

    const initializeAppAuth = async () => {
      if (auth) {
        try {
          if (isAdminRouteRequested) {
            // If an existing verified admin session is still active in this tab, restore it
            if (auth.currentUser && !auth.currentUser.isAnonymous) {
              const ok = await verifyServerAdmin(auth.currentUser);
              if (ok) {
                setIsVerifiedAdmin(true);
                setRoute('admin_dashboard');
              }
            }
          } else {
            // Visitor / customer session uses anonymous in-memory auth
            if (!auth.currentUser) {
              await setPersistence(auth, inMemoryPersistence);
              await signInAnonymously(auth);
            }
          }
        } catch {}
      }

      if (initialId) {
        fetchMemory(initialId);
      } else {
        setIsLoading(false);
      }
    };

    initializeAppAuth();
  }, [initialId, isAdminRouteRequested, fetchMemory]);

  useEffect(() => {
    document.body.className = isDarkMode ? 'dark' : 'light';
  }, [isDarkMode]);

  // Helper to persist quiz answers safely (supports both v2 Encrypted Vault and legacy v1)
  const saveQuizAnswers = async (updatedFullQuiz) => {
    setMemoryData((prev) => ({ ...prev, quiz: updatedFullQuiz }));
    try {
      if (memoryData?.securityVersion === 2 && vaultSession?.viewVaultId && vaultSession?.dekKey) {
        const encryptedQuiz = await encryptJson(updatedFullQuiz, vaultSession.dekKey);
        await setDoc(
          doc(db, 'memories', memoryId, 'vault', vaultSession.viewVaultId, 'live', 'state'),
          { encryptedQuiz },
          { merge: true }
        );
      } else {
        await updateDoc(doc(db, 'memories', memoryId), { quiz: updatedFullQuiz });
      }
    } catch (e) {
      console.error('Error saving answers:', e);
    }
  };

  if (isLoading && initialId) {
    return (
      <LoadingScreen
        text={memoryData?.loadingText || 'جاري التحميل'}
        animationType={memoryData?.backgroundAnimation || 'classic'}
        themeColors={memoryData?.themeColors}
        isDarkMode={isDarkMode}
      />
    );
  }

  if (route === 'viewer') {
    if (!isUnlocked) {
      return (
        <Suspense fallback={<LoadingScreen text="جاري التحميل" />}>
          <PasswordWall
            memoryData={memoryData}
          onUnlock={(unlockedPayload) => {
            if (unlockedPayload && unlockedPayload.mergedData) {
              setMemoryData(unlockedPayload.mergedData);
              setVaultSession(unlockedPayload.vaultSession || null);
            }
            markMemoryUnlockedInSession(memoryId);
            setIsUnlocked(true);
          }}
            isDarkMode={isDarkMode}
          />
        </Suspense>
      );
    }

    const unansweredQuiz = memoryData?.quiz?.filter((q) => !q.answer || q.answer.trim() === '') || [];
    const isQuizBeforePage = !memoryData.quizMode || memoryData.quizMode === 'before_page';

    if (clientEditing) {
      return (
        <Suspense fallback={<LoadingScreen text="جاري التحميل" />}>
          <MemoryEditor
            isDarkMode={isDarkMode}
            initialData={memoryData}
            isClientMode={true}
            existingMemoryId={memoryId}
            vaultSession={vaultSession}
            onCancel={() => setClientEditing(false)}
            onSave={(updatedMemoryData, updatedVaultSession) => {
              setClientEditing(false);
              if (updatedVaultSession) {
                setVaultSession((prev) => ({ ...(prev || {}), ...updatedVaultSession }));
              }
              if (updatedMemoryData) {
                setMemoryData((prev) => ({ ...prev, ...updatedMemoryData }));
              } else {
                setIsLoading(true);
                fetchMemory(memoryId);
              }
            }}
          />
        </Suspense>
      );
    }

    const showQuizBeforePage = isQuizBeforePage && unansweredQuiz.length > 0 && !isQuizCompleted;

    return (
      <Suspense fallback={<LoadingScreen text={memoryData?.loadingText || 'جاري التحميل'} />}>
        {showQuizBeforePage ? (
          <QuizGame
            quiz={unansweredQuiz}
            fullQuiz={memoryData.quiz}
            memoryId={memoryId}
            introMessage={memoryData.quizIntroMessage}
            animationType={memoryData.backgroundAnimation}
            onComplete={async (updatedFullQuiz) => {
              setIsQuizCompleted(true);
              setTimeout(
                () =>
                  document
                    .getElementById('quiz-section')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
                500
              );
              await saveQuizAnswers(updatedFullQuiz);
            }}
            isDarkMode={isDarkMode}
            themeColors={memoryData.themeColors}
          />
        ) : (
          <MemoryView
            data={memoryData}
            vaultSession={vaultSession}
            isDarkMode={isDarkMode}
            onEditClick={(editSessionOverride) => {
              if (editSessionOverride) {
                setVaultSession((prev) => ({ ...(prev || {}), ...editSessionOverride }));
              }
              setClientEditing(true);
            }}
            onQuizComplete={saveQuizAnswers}
          />
        )}
        <MusicPlayer playlist={memoryData?.playlist} isDarkMode={isDarkMode} />
      </Suspense>
    );
  }

  return (
    <>
      <style>{`
        ::-webkit-scrollbar { width: 8px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background-color: ${isDarkMode ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)'}; border-radius: 10px; border: 2px solid ${isDarkMode ? '#050511' : '#fff0f5'}; }
        ::-webkit-scrollbar-thumb:hover { background-color: ${isDarkMode ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)'}; }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; margin-block: 5px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background-color: rgba(156, 163, 175, 0.4); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background-color: rgba(156, 163, 175, 0.8); }
      `}</style>

      <Suspense fallback={<LoadingScreen text="جاري التحميل" />}>
        {route === 'admin_dashboard' && isVerifiedAdmin && (
          <AdminDashboard
            isDarkMode={isDarkMode}
            onLogOut={handleAdminLogout}
            onCreateNew={() => {
              setEditingMemory(null);
              setRoute('admin_editor');
            }}
            onEdit={(mem) => {
              setEditingMemory(mem);
              setRoute('admin_editor');
            }}
          />
        )}

        {route === 'admin_editor' && isVerifiedAdmin && (
          <MemoryEditor
            isDarkMode={isDarkMode}
            initialData={editingMemory}
            existingMemoryId={editingMemory?.id}
            onCancel={() => setRoute('admin_dashboard')}
            onSave={() => setRoute('admin_dashboard')}
          />
        )}

        {(route === 'portfolio' || route === 'admin_login' || !isVerifiedAdmin) &&
          route !== 'viewer' && (
            <>
              {(route === 'portfolio' || (!isVerifiedAdmin && route !== 'admin_login')) && (
                <PortfolioLanding
                  isDarkMode={isDarkMode}
                  toggleTheme={() => setIsDarkMode(!isDarkMode)}
                />
              )}
              {route === 'admin_login' && (
                <AdminLogin
                  isDarkMode={isDarkMode}
                  onCancel={() => {
                    setRoute('portfolio');
                    try {
                      window.history.replaceState({}, document.title, window.location.pathname);
                    } catch {}
                  }}
                  onLogin={() => {
                    setIsVerifiedAdmin(true);
                    setRoute('admin_dashboard');
                  }}
                />
              )}
            </>
          )}
      </Suspense>
    </>
  );
};

export default App;
