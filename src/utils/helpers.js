import { Heart, Music, Image as ImageIcon, Calendar, Lock, X, Play, Pause, SkipForward, SkipBack, ListMusic, Sparkles, Link as LinkIcon, Trash2, Plus, Users, Eye, Copy, LayoutDashboard, LogOut, Globe, Star, Gift, Sun, Moon, Rocket, LayoutList, Gem, Home, MessageCircle, Send, Cake, HeartHandshake, Zap, Award, Lightbulb, Smile, Camera, Infinity, Flame, Bird, Anchor, Coffee, Crown, Key, MapPin, Shield, CheckCircle, Check, CheckCheck, RefreshCw, ChevronRight, ChevronLeft, ChevronUp, ChevronDown, ListOrdered, Milestone, Edit3, Type, UploadCloud, MonitorPlay, Video as VideoIcon, AlertCircle, Loader2, FileAudio, Wifi, WifiOff, Info, Clock, Palette, Quote, Disc, Film, MailOpen, XCircle, TrendingUp, Phone, User, Activity, Gamepad2, Menu, BarChart3, Settings, BellRing, MessageSquare, PhoneCall, Move, Mic, Square, Smartphone, Laptop, Download, Dices } from 'lucide-react';

const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "";
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || "";

// Helper for fast loading and compressing images automatically
const getOptimizedUrl = (url, isVideo = false) => {
    if (!url || isVideo) return url;
    if (url.includes('res.cloudinary.com')) {
        return url.replace('/upload/', '/upload/w_800,q_auto,f_auto/');
    }
    return url;
};
const playSoftNotificationChime = () => {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(1046.50, ctx.currentTime); 
        osc.frequency.exponentialRampToValueAtTime(1318.51, ctx.currentTime + 0.1); 

        gainNode.gain.setValueAtTime(0, ctx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 1.5);
    } catch (e) {
        console.log("Audio play blocked", e);
    }
};

// --- Audio Helper for New Chat Messages ---
const playChatNotificationSound = () => {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.1);

        gainNode.gain.setValueAtTime(0, ctx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.4);
    } catch (e) {
        console.log("Chat audio play blocked", e);
    }
};
const ICON_LIBRARY = {
  Heart, Star, Gift, Sparkles, Flame, Infinity, 
  Smile, Camera, Music, Bird, Anchor, Coffee, 
  Crown, Key, MapPin, Gem, Sun, Moon, Rocket, Zap, Lock, Shield, BellRing, ListMusic
};

// --- Animations ---
const ANIMATION_TYPES = [
  { id: 'classic', name: 'كلاسيكي', icon: '🫧' },
  { id: 'love', name: 'قلوب', icon: '❤️' },
  { id: 'romantic', name: 'رومانسي/جواز', icon: '💍' },
  { id: 'stars', name: 'سماء ونجوم', icon: '✨' },
  { id: 'fireflies', name: 'يراعات', icon: '🧚' },
  { id: 'snow', name: 'ثلج', icon: '❄️' },
  { id: 'confetti', name: 'احتفال', icon: '🎉' },
  { id: 'birthday', name: 'عيد ميلاد', icon: '🎂' },
  { id: 'ramadan', name: 'رمضان', icon: '🌙' },
  { id: 'eid', name: 'العيد', icon: '🎈' },
  { id: 'friends', name: 'أصحاب', icon: '🥂' },
  { id: 'matrix', name: 'ماتريكس', icon: '💻' }
];

// --- Themes ---
const PREDEFINED_THEMES = [
  { id: 'romantic_dark', name: 'سهرة رومانسية', animation: 'love', colors: { start: '#2a0815', end: '#0f050b', accent: '#ff4d6d' } },
  { id: 'engagement', name: 'خطوبة وعشاق', animation: 'romantic', colors: { start: '#0d1b2a', end: '#040810', accent: '#e0a96d' } },
  { id: 'birthday_pop', name: 'عيد ميلاد مبهج', animation: 'confetti', colors: { start: '#3a0ca3', end: '#14053e', accent: '#f72585' } },
  { id: 'birthday_warm', name: 'حفلة ميلاد', animation: 'birthday', colors: { start: '#450a0a', end: '#170303', accent: '#f59e0b' } },
  { id: 'starry_night', name: 'سماء مرصعة بالنجوم', animation: 'stars', colors: { start: '#0b0c10', end: '#020204', accent: '#4ea8de' } },
  { id: 'winter_snow', name: 'شتاء دافئ', animation: 'snow', colors: { start: '#1b263b', end: '#0a0f18', accent: '#e0e1dd' } },
  { id: 'fireflies_forest', name: 'غابة اليراعات', animation: 'fireflies', colors: { start: '#132a13', end: '#040d04', accent: '#a7c957' } },
  { id: 'ramadan_gold', name: 'ليالي رمضان', animation: 'ramadan', colors: { start: '#073b4c', end: '#021117', accent: '#ffd166' } },
  { id: 'eid_joy', name: 'فرحة العيد', animation: 'eid', colors: { start: '#006d77', end: '#00262a', accent: '#83c5be' } },
  { id: 'best_friends', name: 'أصحاب العمر', animation: 'friends', colors: { start: '#451a03', end: '#1a0a01', accent: '#ffb703' } },
  { id: 'luxury_gold', name: 'فخامة كلاسيكية', animation: 'classic', colors: { start: '#1a1a1a', end: '#050505', accent: '#d4af37' } },
  { id: 'ocean_breeze', name: 'نسيم المحيط', animation: 'classic', colors: { start: '#003f5c', end: '#001a26', accent: '#00b4d8' } },
  { id: 'sunset_love', name: 'غروب الشمس', animation: 'love', colors: { start: '#4a0e4e', end: '#1a051d', accent: '#f8961e' } },
  { id: 'neon_cyber', name: 'نيون سايبر', animation: 'matrix', colors: { start: '#10002b', end: '#05000d', accent: '#e01e37' } },
  { id: 'pure_love', name: 'حب نقي', animation: 'love', colors: { start: '#3d0000', end: '#140000', accent: '#ff0000' } },
  { id: 'magical_night', name: 'ليلة سحرية', animation: 'fireflies', colors: { start: '#240046', end: '#0c0018', accent: '#ff9e00' } }
];

export { CLOUDINARY_CLOUD_NAME, CLOUDINARY_UPLOAD_PRESET, getOptimizedUrl, playSoftNotificationChime, playChatNotificationSound, ICON_LIBRARY, ANIMATION_TYPES, PREDEFINED_THEMES };
