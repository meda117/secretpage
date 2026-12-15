import React, { useState, useEffect, useMemo, useRef, Suspense, lazy } from 'react';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, getDoc, doc, getDocs, serverTimestamp, query, orderBy, updateDoc, where, onSnapshot, deleteDoc, arrayUnion } from 'firebase/firestore'; 
import { getAuth, signInAnonymously, onAuthStateChanged, signInWithEmailAndPassword, setPersistence, inMemoryPersistence, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { Heart, Music, Image as ImageIcon, Calendar, Lock, X, Play, Pause, SkipForward, SkipBack, ListMusic, Sparkles, Link as LinkIcon, Trash2, Plus, Users, Eye, Copy, LayoutDashboard, LogOut, Globe, Star, Gift, Sun, Moon, Rocket, LayoutList, Gem, Home, MessageCircle, Send, Cake, HeartHandshake, Zap, Award, Lightbulb, Smile, Camera, Infinity, Flame, Bird, Anchor, Coffee, Crown, Key, MapPin, Shield, CheckCircle, Check, CheckCheck, RefreshCw, ChevronRight, ChevronLeft, ChevronUp, ChevronDown, ListOrdered, Milestone, Edit3, Type, UploadCloud, MonitorPlay, Video as VideoIcon, AlertCircle, Loader2, FileAudio, Wifi, WifiOff, Info, Clock, Palette, Quote, Disc, Film, MailOpen, XCircle, TrendingUp, Phone, User, Activity, Gamepad2, Menu, BarChart3, Settings, BellRing, MessageSquare, PhoneCall, Move, Mic, Square, Smartphone, Laptop, Download, Dices } from 'lucide-react';

import { db, auth, appCheck } from '../config/firebase.js';
import { CLOUDINARY_CLOUD_NAME, CLOUDINARY_UPLOAD_PRESET, getOptimizedUrl, playSoftNotificationChime, playChatNotificationSound, ICON_LIBRARY, ANIMATION_TYPES, PREDEFINED_THEMES } from '../utils/helpers.js';

const AnimatedCounter = ({ end, duration = 2000, suffix = "" }) => {
    const [count, setCount] = useState(0);
    const ref = useRef(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setIsVisible(true);
                observer.disconnect();
            }
        }, { threshold: 0.1 });
        if (ref.current) observer.observe(ref.current);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (!isVisible) return;
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            const easeOut = 1 - Math.pow(1 - progress, 4);
            const finalCount = Math.floor(easeOut * end);
            setCount(finalCount);
            if (progress < 1) {
                window.requestAnimationFrame(step);
            } else {
                setCount(end); // Ensure exact final number
            }
        };
        window.requestAnimationFrame(step);
    }, [end, duration, isVisible]);

    return <span ref={ref}>{count.toLocaleString('en-US')}{suffix}</span>;
};

const DynamicBackground = ({ isDarkMode, type = 'classic', customColors }) => {
    const particles = useMemo(() => {
        const count = ['stars', 'snow', 'confetti'].includes(type) ? 100 : ['ramadan', 'eid', 'birthday', 'romantic', 'friends', 'portfolio-mixed'].includes(type) ? 30 : 40; 
        return [...Array(count)].map((_, i) => ({
            id: i,
            left: `${Math.random() * 100}%`,
            top: type === 'snow' ? `-${Math.random() * 20}%` : `${Math.random() * 100}%`,
            size: Math.random() * (type === 'stars' ? 3 : 15) + 5 + 'px', 
            duration: Math.random() * 10 + 5 + 's',
            delay: `-${Math.random() * 10}s`,
            rotation: `${Math.random() * 360}deg`
        }));
    }, [type]);

    const bgStyle = customColors?.start && customColors?.end 
        ? { background: `linear-gradient(180deg, ${customColors.start} 0%, ${customColors.end} 100%)` } 
        : {};
    const baseGradient = customColors?.start ? '' : (isDarkMode ? 'bg-[#050511]' : 'bg-[#fff0f5]');

    return (
        <div className={`fixed inset-0 pointer-events-none z-0 overflow-hidden h-full w-full ${baseGradient}`} style={bgStyle}>
            {(!['matrix', 'stars'].includes(type)) && (
                <>
                    <div className={`absolute top-[-10%] left-[-10%] w-[600px] h-[600px] rounded-full blur-[120px] opacity-20 animate-float ${isDarkMode ? 'bg-indigo-600' : 'bg-rose-400'}`}></div>
                    <div className={`absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full blur-[120px] opacity-20 animate-float ${isDarkMode ? 'bg-purple-600' : 'bg-purple-400'}`} style={{animationDelay: '2s'}}></div>
                </>
            )}

            {particles.map((p, index) => {
                const glowStyle = { 
                    left: p.left, top: p.top, width: p.size, height: p.size, 
                    animationDuration: p.duration, animationDelay: p.delay,
                };

                if (type === 'classic') return <div key={p.id} className={`absolute rounded-full animate-rise ${isDarkMode ? 'bg-white/10' : 'bg-indigo-400/20'}`} style={{ ...glowStyle, top: 'auto', bottom: '-20px', boxShadow: `0 0 10px 2px rgba(255, 255, 255, 0.2)` }}></div>;
                if (type === 'love') return <div key={p.id} className={`absolute animate-rise text-red-500/50 drop-shadow-md`} style={{ ...glowStyle, top: 'auto', bottom: '-20px', fontSize: parseInt(p.size)*1.5 + 'px' }}>{index % 3 === 0 ? '💖' : '❤️'}</div>;
                if (type === 'romantic') return <div key={p.id} className={`absolute animate-slow-drift text-rose-400/60 drop-shadow-lg`} style={{ ...glowStyle, top: 'auto', bottom: '-50px', fontSize: parseInt(p.size)*2 + 'px', filter: 'blur(0.5px)' }}>{['🌹', '✨', '💍', '🤍'][index % 4]}</div>;
                if (type === 'stars') return <div key={p.id} className={`absolute rounded-full animate-twinkle bg-white shadow-[0_0_5px_white]`} style={{...glowStyle, boxShadow: '0 0 8px 2px white'}}></div>;
                if (type === 'snow') return <div key={p.id} className={`absolute rounded-full animate-fall bg-white/70`} style={{...glowStyle, boxShadow: '0 0 5px white'}}></div>;
                if (type === 'fireflies') return <div key={p.id} className={`absolute rounded-full bg-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.8)] animate-float`} style={{ left: p.left, top: p.top, width: '6px', height: '6px', animationDuration: p.duration, animationDelay: p.delay }}></div>;
                if (type === 'ramadan') return <div key={p.id} className={`absolute animate-rise opacity-70`} style={{ ...glowStyle, top: 'auto', bottom: '-50px', fontSize: parseInt(p.size)*2 + 'px' }}>{['🌙', '⭐', '✨', '🏮'][index % 4]}</div>;
                if (type === 'eid') return <div key={p.id} className={`absolute animate-rise opacity-80`} style={{ ...glowStyle, top: 'auto', bottom: '-50px', fontSize: parseInt(p.size)*2 + 'px' }}>{['🎈', '🎊', '🎇', '✨'][index % 4]}</div>;
                if (type === 'birthday') return <div key={p.id} className={`absolute animate-rise opacity-80`} style={{ ...glowStyle, top: 'auto', bottom: '-50px', fontSize: parseInt(p.size)*2 + 'px' }}>{['🎈', '🎁', '🎂', '🎉'][index % 4]}</div>;
                if (type === 'friends') return <div key={p.id} className={`absolute animate-bounce-float opacity-70`} style={{ ...glowStyle, top: 'auto', bottom: '-50px', fontSize: parseInt(p.size)*2 + 'px' }}>{['✌️', '🥂', '💛', '✨'][index % 4]}</div>;
                if (type === 'matrix') return <div key={p.id} className={`absolute animate-fall text-green-500 font-mono text-xs opacity-50`} style={{ ...glowStyle }}>{String.fromCharCode(0x30A0 + Math.random() * 96)}</div>;
                if (type === 'portfolio-mixed') return <div key={p.id} className={`absolute animate-slow-drift opacity-60 hover:opacity-100 transition-opacity`} style={{ ...glowStyle, top: 'auto', bottom: '-50px', fontSize: parseInt(p.size)*1.5 + 'px' }}>{['✨', '💖', '🎁', '🎉', '🎈', '🔮'][index % 6]}</div>;

                return null;
            })}
            <style>{`
                @keyframes float { 0%, 100% { transform: translate(0, 0) rotate(0deg); } 50% { transform: translate(30px, -30px) rotate(10deg); } }
                @keyframes rise { 0% { transform: translateY(0) scale(1) rotate(0deg); opacity: 0; } 20% { opacity: 1; } 80% { opacity: 1; } 100% { transform: translateY(-100vh) scale(1.5) rotate(45deg); opacity: 0; } }
                @keyframes slow-drift { 0% { transform: translateY(0) rotate(0deg); opacity: 0; } 50% { opacity: 0.6; transform: translateY(-50vh) translateX(50px) rotate(180deg); } 100% { transform: translateY(-100vh) translateX(-50px) rotate(360deg); opacity: 0; } }
                @keyframes bounce-float { 0%, 100% { transform: translateY(0) scale(1); opacity:0;} 50% { transform: translateY(-80vh) scale(1.2); opacity:1;} }
                @keyframes fall { 0% { transform: translateY(-10vh) rotate(0deg); opacity: 0; } 10% { opacity: 1; } 100% { transform: translateY(110vh) rotate(360deg); opacity: 0; } }
                @keyframes twinkle { 0%, 100% { opacity: 0.1; transform: scale(0.8); } 50% { opacity: 1; transform: scale(1.2); } }
                
                .animate-float { animation: float 10s ease-in-out infinite; }
                .animate-rise { animation: rise linear infinite; }
                .animate-slow-drift { animation: slow-drift linear infinite; }
                .animate-bounce-float { animation: bounce-float cubic-bezier(0.4, 0, 0.2, 1) infinite; }
                .animate-fall { animation: fall linear infinite; }
                .animate-twinkle { animation: twinkle linear infinite; }
                
                @keyframes soft-pulse { 0%, 100% { opacity: 1; transform: scale(1); filter: brightness(1); } 50% { opacity: 0.8; transform: scale(0.98); filter: brightness(1.2); } }
                .animate-soft-pulse { animation: soft-pulse 3s ease-in-out infinite; }
                
                /* POPUP ANIMATION (Spring Physics) */
                @keyframes modal-spring {
                    0% { opacity: 0; transform: scale(0.5) translateY(50px); }
                    60% { opacity: 1; transform: scale(1.05) translateY(-10px); }
                    100% { opacity: 1; transform: scale(1) translateY(0); }
                }
                .animate-modal-spring { animation: modal-spring 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
                
                /* Inner Glowing Edge Animation */
                @keyframes edge-glow {
                    0%, 100% { box-shadow: inset 0 0 20px var(--accent-color-30), inset 0 0 10px var(--accent-color-10), 0 0 10px rgba(0,0,0,0.5); border-color: var(--accent-color-50); }
                    50% { box-shadow: inset 0 0 40px var(--accent-color-50), inset 0 0 20px var(--accent-color-30), 0 0 15px rgba(0,0,0,0.7); border-color: var(--accent-color); }
                }
                .animate-edge-glow { animation: edge-glow 3s infinite alternate; }

                /* Error Shake Animation */
                @keyframes shake {
                    0%, 100% { transform: translateX(0); }
                    10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
                    20%, 40%, 60%, 80% { transform: translateX(5px); }
                }
                .animate-shake { animation: shake 0.5s cubic-bezier(.36,.07,.19,.97) both; }

                /* Cinematic Fade & Blur Out */
                @keyframes blur-out-scale {
                    0% { opacity: 1; transform: scale(1); filter: blur(0px); }
                    100% { opacity: 0; transform: scale(1.2); filter: blur(10px); }
                }
                .animate-blur-out { animation: blur-out-scale 0.8s ease-in forwards; }
            `}</style>
        </div>
    );
};

const LoadingScreen = ({ text = "جاري التحميل", animationType = "classic", themeColors, isDarkMode = true }) => {
    return (
        <div dir="rtl" className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden ${isDarkMode ? 'bg-[#050511] text-white' : 'bg-[#fafafa] text-gray-900'}`}>
            <DynamicBackground isDarkMode={isDarkMode} type={animationType} customColors={themeColors} />
            <div className="relative z-10 flex flex-col items-center p-8 rounded-3xl backdrop-blur-md bg-black/10 border border-white/5 shadow-2xl">
                <div className="relative mb-6 flex items-center justify-center">
                    <div className="w-20 h-20 border-4 border-gray-500/30 border-t-indigo-500 border-r-pink-500 rounded-full animate-spin-smooth"></div>
                    <div className="absolute inset-0 flex items-center justify-center animate-pulse-slow">
                        <Heart size={28} className="text-pink-500 fill-pink-500 drop-shadow-[0_0_10px_rgba(236,72,153,0.8)]" />
                    </div>
                </div>
                <h2 className="text-xl md:text-2xl font-bold font-alexandria mb-3 tracking-wider text-center drop-shadow-md">{text}</h2>
                <div className="flex gap-2 mt-2">
                    <div className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{animationDelay: '0s'}}></div>
                    <div className="w-2 h-2 rounded-full bg-purple-400 animate-bounce" style={{animationDelay: '0.2s'}}></div>
                    <div className="w-2 h-2 rounded-full bg-pink-400 animate-bounce" style={{animationDelay: '0.4s'}}></div>
                </div>
            </div>
            <style>{`
                @keyframes spin-smooth { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
                .animate-spin-smooth { animation: spin-smooth 1.5s cubic-bezier(0.68, -0.55, 0.265, 1.55) infinite; }
                .animate-pulse-slow { animation: pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
            `}</style>
        </div>
    );
};

const AutoPlayVideo = ({ src, className }) => {
    const videoRef = useRef(null);
    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                videoRef.current.play().catch(() => {});
            } else {
                videoRef.current.pause();
            }
        }, { threshold: 0.5 });
        if (videoRef.current) observer.observe(videoRef.current);
        return () => observer.disconnect();
    }, []);

    return <video ref={videoRef} src={src} className={className} loop muted playsInline controls />;
};

const ScrollReveal = ({ children, delay = 0, className = '' }) => {
    const [isVisible, setIsVisible] = useState(false);
    const ref = useRef(null);
    
    useEffect(() => {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.unobserve(ref.current);
          }
        },
        { threshold: 0.1 }
      );
      if (ref.current) observer.observe(ref.current);
      return () => { if (ref.current) observer.unobserve(ref.current); };
    }, []);
    
    return (
      <div
        ref={ref}
        className={`transition-all duration-[600ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)] transform ${
          isVisible ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-16 scale-95"
        } ${className}`}
        style={{ transitionDelay: `${delay}ms` }}
      >
        {children}
      </div>
    );
};

const CustomFileUpload = ({ onChange, accept, label, uploading, progress, icon: Icon = UploadCloud }) => (
  <label className={`relative flex flex-col items-center justify-center w-full p-6 border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-300 group
    ${uploading ? 'bg-indigo-500/10 border-indigo-500' : 'bg-white/5 border-white/20 hover:bg-white/10 hover:border-indigo-400/50'}
  `}>
    <div className="flex flex-col items-center justify-center text-center w-full">
      {uploading ? (
        <div className="w-full max-w-[150px]">
           <div className="flex justify-between text-xs mb-1 text-indigo-400 font-bold">
               <span>جاري الرفع...</span>
               <span>{Math.round(progress)}%</span>
           </div>
           <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
               <div className="bg-indigo-500 h-2 rounded-full transition-all duration-300" style={{width: `${progress}%`}}></div>
           </div>
        </div>
      ) : (
        <>
            <Icon className="w-8 h-8 mb-3 text-gray-400 group-hover:text-indigo-400 transition-colors" />
            <p className="mb-1 text-sm font-bold text-gray-300 group-hover:text-white transition-colors">{label}</p>
            <p className="text-xs text-gray-500">اضغط للاختيار</p>
        </>
      )}
    </div>
    <input type="file" className="hidden" accept={accept} onChange={onChange} disabled={uploading}/>
  </label>
);


export { AnimatedCounter, DynamicBackground, LoadingScreen, AutoPlayVideo, ScrollReveal, CustomFileUpload };