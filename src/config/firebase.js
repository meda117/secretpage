import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyAxgxawMWe6gRc6PZEj4qGsY21VrLW7CAQ",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "secret-72655.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "secret-72655",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "secret-72655.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "720937094156",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:720937094156:web:8d8d8be4384f147f317229",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-264KMFBJFX"
};

const RECAPTCHA_SITE_KEY =
  import.meta.env.VITE_RECAPTCHA_SITE_KEY || '6LdNhIssAAAAAGfrlyJhg297c4YLw8Z4r8cFo-gV';

let app, db, auth, appCheck;
try {
  app = initializeApp(firebaseConfig);
  if (typeof window !== 'undefined') {
    // Allow debug token ONLY in local development
    if (import.meta.env.DEV && import.meta.env.VITE_APPCHECK_DEBUG_TOKEN) {
      self.FIREBASE_APPCHECK_DEBUG_TOKEN = import.meta.env.VITE_APPCHECK_DEBUG_TOKEN;
    }
    appCheck = initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(RECAPTCHA_SITE_KEY),
      isTokenAutoRefreshEnabled: true
    });
  }
  db = getFirestore(app);
  auth = getAuth(app);
} catch (error) {
  if (import.meta.env.DEV) {
    console.error("Firebase Initialization Error:", error);
  }
}

export { app, db, auth, appCheck };
