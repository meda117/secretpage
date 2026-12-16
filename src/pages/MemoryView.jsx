import React, { useState, useEffect, useMemo, useRef } from 'react';
import { getDoc, doc, updateDoc, setDoc, onSnapshot, arrayUnion } from 'firebase/firestore';
import { Heart, Music, Image as ImageIcon, Calendar, Lock, X, Play, Pause, SkipForward, SkipBack, ListMusic, Sparkles, Link as LinkIcon, Trash2, Plus, Users, Eye, Copy, LayoutDashboard, LogOut, Globe, Star, Gift, Sun, Moon, Rocket, LayoutList, Gem, Home, MessageCircle, Send, Cake, HeartHandshake, Zap, Award, Lightbulb, Smile, Camera, Infinity, Flame, Bird, Anchor, Coffee, Crown, Key, MapPin, Shield, CheckCircle, Check, CheckCheck, RefreshCw, ChevronRight, ChevronLeft, ChevronUp, ChevronDown, ListOrdered, Milestone, Edit3, Type, UploadCloud, MonitorPlay, Video as VideoIcon, AlertCircle, Loader2, FileAudio, Wifi, WifiOff, Info, Clock, Palette, Quote, Disc, Film, MailOpen, XCircle, TrendingUp, Phone, User, Activity, Gamepad2, Menu, BarChart3, Settings, BellRing, MessageSquare, PhoneCall, Move, Mic, Square, Smartphone, Laptop, Download, Dices } from 'lucide-react';

import { db } from '../config/firebase.js';
import { CLOUDINARY_CLOUD_NAME, CLOUDINARY_UPLOAD_PRESET, getOptimizedUrl, playSoftNotificationChime, playChatNotificationSound, ICON_LIBRARY } from '../utils/helpers.js';
import { DynamicBackground, AutoPlayVideo, ScrollReveal } from '../components/SharedUI.jsx';
import {
  derivePasswordMaterial,
  importAesKeyFromBase64,
  encryptJson,
  decryptJson,
  checkRateLimit,
  recordFailedAttempt,
  resetRateLimit,
  validateUploadFile,
  markMemoryUnlockedInSession,
  sanitizeMediaUrl,
} from '../utils/security.js';
import {
  getSharedAudio,
  unlockAudioOnGesture,
  preloadYouTubeApi,
  primeDirectAudioTrack,
} from '../utils/audioEngine.js';

const ChatAudioPlayer = ({ src, isMe, accentColor }) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [duration, setDuration] = useState(0);
    const audioRef = useRef(null);

    // ✅ إنشاء معرّف فريد لكل مشغل صوت حتى لا تتداخل الأحداث
    const sourceId = useMemo(() => 'voice-note-' + Math.random().toString(36).substr(2, 9), []);

    const togglePlay = () => {
        if (isPlaying) {
            audioRef.current.pause();
            // 🎵 إرسال أمر لإعادة تشغيل الموسيقى
            window.dispatchEvent(new CustomEvent('control-bg-music', { detail: { pause: false, source: sourceId } }));
        } else {
            // 🎵 إرسال أمر لإيقاف الموسيقى
            window.dispatchEvent(new CustomEvent('control-bg-music', { detail: { pause: true, source: sourceId } }));
            audioRef.current.play();
        }
        setIsPlaying(!isPlaying);
    };

    const handleTimeUpdate = () => {
        if (audioRef.current) {
            const current = audioRef.current.currentTime;
            const dur = audioRef.current.duration || 0;
            setProgress((current / dur) * 100 || 0);
        }
    };

    const handleLoadedMetadata = () => {
        if (audioRef.current) setDuration(audioRef.current.duration);
    };

    const handleEnded = () => {
        setIsPlaying(false);
        setProgress(0);
        // 🎵 إرسال أمر لإعادة تشغيل الموسيقى بعد انتهاء الرسالة الصوتية
        window.dispatchEvent(new CustomEvent('control-bg-music', { detail: { pause: false, source: sourceId } }));
    };

    // التأكد من تحرير التحكم في الموسيقى عند حذف المكون وهو يعمل
    useEffect(() => {
        return () => {
            if (isPlaying) {
                window.dispatchEvent(new CustomEvent('control-bg-music', { detail: { pause: false, source: sourceId } }));
            }
        };
    }, [isPlaying, sourceId]);

    const formatTime = (secs) => {
        if (!secs || isNaN(secs)) return "0:00";
        const m = Math.floor(secs / 60);
        const s = Math.floor(secs % 60);
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    return (
        <div className="flex items-center gap-3 w-full min-w-[180px] md:min-w-[220px]">
            <button 
                onClick={togglePlay} 
                className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center transition-transform active:scale-95 shadow-md ${isMe ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-indigo-500 text-white hover:bg-indigo-600'}`}
                style={!isMe ? { backgroundColor: accentColor } : {}}
            >
                {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-1" />}
            </button>
            
            <div className="flex-1 flex flex-col justify-center gap-1.5">
                {/* Waveform visualizer simulation */}
                <div className="flex items-end gap-0.5 h-6 w-full opacity-80 overflow-hidden">
                    {[...Array(20)].map((_, i) => {
                        const h = isPlaying ? Math.max(20, Math.random() * 100) : 20 + Math.sin(i) * 20;
                        return (
                            <div 
                                key={i} 
                                className={`w-1 rounded-full transition-all duration-150 ${isMe ? 'bg-white/60' : 'bg-gray-400'}`} 
                                style={{ height: `${h}%`, backgroundColor: (!isMe && i < (progress/5)) ? accentColor : undefined }}
                            />
                        );
                    })}
                </div>
                
                {/* Progress bar and time */}
                <div className="flex items-center gap-2">
                    <div className={`h-1 flex-1 rounded-full overflow-hidden ${isMe ? 'bg-white/20' : 'bg-gray-300'}`}>
                        <div className={`h-full transition-all duration-200 ${isMe ? 'bg-white' : ''}`} style={{ width: `${progress}%`, backgroundColor: !isMe ? accentColor : undefined }} />
                    </div>
                    <span className={`text-[10px] font-mono font-bold ${isMe ? 'text-white/80' : 'text-gray-500'}`}>
                        {formatTime(audioRef.current?.currentTime || 0)}
                    </span>
                </div>
            </div>
            
            <audio 
                ref={audioRef} 
                src={src} 
                onTimeUpdate={handleTimeUpdate} 
                onLoadedMetadata={handleLoadedMetadata}
                onEnded={handleEnded}
                className="hidden" 
            />
        </div>
    );
};

const ChatWidget = ({ memoryData, memoryId, isDarkMode, themeColors, vaultSession = null }) => {
    const isV2Vault = memoryData?.securityVersion === 2 && Boolean(vaultSession?.viewVaultId && vaultSession?.dekKey);
    const getLiveDocRef = () =>
        isV2Vault
            ? doc(db, 'memories', memoryId, 'vault', vaultSession.viewVaultId, 'live', 'state')
            : doc(db, 'memories', memoryId);

    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [unreadCount, setUnreadCount] = useState(0);
    const [chatNotification, setChatNotification] = useState(null);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    
    // --- متغيرات التسجيل الصوتي ---
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const recordingIntervalRef = useRef(null);
    const [isUploadingAudio, setIsUploadingAudio] = useState(false);
    
    // --- متغيرات الإعدادات الجديدة ---
    const [showSettings, setShowSettings] = useState(false);
    const [chatBg, setChatBg] = useState(memoryData?.chatBg || '');
    const [bgOpacity, setBgOpacity] = useState(memoryData?.chatBgOpacity !== undefined ? memoryData?.chatBgOpacity : 0.2);
    const [bgPosition, setBgPosition] = useState(memoryData?.chatBgPosition || {x: 50, y: 50});
    const [isUploadingBg, setIsUploadingBg] = useState(false);

    // --- متغيرات حالة الاتصال الجديدة ---
    const [presenceData, setPresenceData] = useState({});
    const [currentTime, setCurrentTime] = useState(Date.now());

    // --- متغيرات المكالمات الصوتية الحقيقية (WebRTC) ---
    const [callState, setCallState] = useState({ status: 'idle' }); // idle, ringing, incoming, connected
    const callStateRef = useRef(callState);
    useEffect(() => { callStateRef.current = callState; }, [callState]);
    
    const [remoteStream, setRemoteStream] = useState(null);
    const [callDuration, setCallDuration] = useState(0);
    
    const pcRef = useRef(null);
    const localStreamRef = useRef(null);
    const processedCandidatesRef = useRef(new Set());
    const callTimerRef = useRef(null);

    const rtcConfig = useMemo(() => ({
        iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:global.stun.twilio.com:3478' }
        ]
    }), []);

    const cleanupCallLocal = () => {
        if (pcRef.current) {
            pcRef.current.close();
            pcRef.current = null;
        }
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach(t => t.stop());
            localStreamRef.current = null;
        }
        setRemoteStream(null);
        setCallState({ status: 'idle' });
        processedCandidatesRef.current.clear();
        clearInterval(callTimerRef.current);
        setCallDuration(0);
    };

    const startCall = async () => {
        try {
            cleanupCallLocal(); 
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            localStreamRef.current = stream;

            pcRef.current = new RTCPeerConnection(rtcConfig);
            stream.getTracks().forEach(track => pcRef.current.addTrack(track, stream));

            pcRef.current.ontrack = (event) => {
                setRemoteStream(event.streams[0]);
            };

            pcRef.current.onicecandidate = event => {
                if (event.candidate) {
                    updateDoc(getLiveDocRef(), {
                        'rtcCall.callerCandidates': arrayUnion(event.candidate.toJSON())
                    }).catch(e => {});
                }
            };

            const offer = await pcRef.current.createOffer();
            await pcRef.current.setLocalDescription(offer);

            await updateDoc(getLiveDocRef(), {
                rtcCall: {
                    status: 'ringing',
                    callerId: deviceId,
                    callerName: userName,
                    offer: { type: offer.type, sdp: offer.sdp },
                    callerCandidates: [],
                    calleeCandidates: [],
                    timestamp: Date.now()
                }
            });

            setCallState({ status: 'ringing' });
        } catch (e) {
            console.error("Error starting call:", e);
            alert("يرجى السماح للمتصفح باستخدام الميكروفون لبدء المكالمة.");
            cleanupCallLocal();
        }
    };

    const answerCall = async () => {
        try {
            const incomingOffer = callState.offer;
            if (!incomingOffer) return;

            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            localStreamRef.current = stream;

            pcRef.current = new RTCPeerConnection(rtcConfig);
            stream.getTracks().forEach(track => pcRef.current.addTrack(track, stream));

            pcRef.current.ontrack = (event) => {
                setRemoteStream(event.streams[0]);
            };

            pcRef.current.onicecandidate = event => {
                if (event.candidate) {
                    updateDoc(getLiveDocRef(), {
                        'rtcCall.calleeCandidates': arrayUnion(event.candidate.toJSON())
                    }).catch(e => {});
                }
            };

            await pcRef.current.setRemoteDescription(new RTCSessionDescription(incomingOffer));
            const answer = await pcRef.current.createAnswer();
            await pcRef.current.setLocalDescription(answer);

            await updateDoc(getLiveDocRef(), {
                'rtcCall.status': 'connected',
                'rtcCall.answer': { type: answer.type, sdp: answer.sdp }
            });

            setCallState({ status: 'connected' });
        } catch (e) {
            console.error("Error answering:", e);
            alert("حدث خطأ أثناء الرد على المكالمة. يرجى التأكد من صلاحيات الميكروفون.");
            endCall();
        }
    };

    const endCall = async () => {
        cleanupCallLocal();
        try {
            await updateDoc(getLiveDocRef(), {
                'rtcCall.status': 'ended'
            });
        } catch(e) {}
    };

    useEffect(() => {
        if (callState.status === 'connected') {
            // 🎵 إيقاف الموسيقى لأن المكالمة بدأت
            window.dispatchEvent(new CustomEvent('control-bg-music', { detail: { pause: true, source: 'call' } }));
            
            callTimerRef.current = setInterval(() => {
                setCallDuration(prev => prev + 1);
            }, 1000);
        } else {
            // 🎵 إعادة تشغيل الموسيقى في حال كانت شغالة قبل المكالمة وتم إنهاؤها
            window.dispatchEvent(new CustomEvent('control-bg-music', { detail: { pause: false, source: 'call' } }));
            
            clearInterval(callTimerRef.current);
            if (callState.status !== 'ringing') setCallDuration(0);
        }
        return () => {
            clearInterval(callTimerRef.current);
            window.dispatchEvent(new CustomEvent('control-bg-music', { detail: { pause: false, source: 'call' } }));
        };
    }, [callState.status]);

    const formatCallTime = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    const scrollContainerRef = useRef(null);
    const inputRef = useRef(null);
    const initialLoadRef = useRef(true);
    const lastMessageCount = useRef(0);

    const EMOJIS = ['❤️', '😂', '😍', '😭', '🥺', '✨', '🔥', '🎉', '👍', '🙏'];

    const [deviceId] = useState(() => {
        try {
            let id = localStorage.getItem('secret_chat_device_id');
            if (!id) {
                id = 'dev_' + Date.now().toString(36) + Math.random().toString(36).substr(2);
                localStorage.setItem('secret_chat_device_id', id);
            }
            return id;
        } catch(e) {
            return 'dev_' + Date.now().toString(36);
        }
    });

    const [userName, setUserName] = useState(() => {
        try { return localStorage.getItem(`secret_chat_name_${memoryId}`) || ''; } 
        catch(e) { return ''; }
    });
    const [isNameSet, setIsNameSet] = useState(() => {
        try { return !!localStorage.getItem(`secret_chat_name_${memoryId}`); } 
        catch(e) { return false; }
    });

    const accentColor = themeColors?.accent || '#f472b6';
    const isOpenRef = useRef(isOpen);
    const [viewportHeight, setViewportHeight] = useState('100dvh');

    // ✅ تحديث الوقت كل دقيقة لتحديث عبارة "منذ X دقيقة"
    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(Date.now()), 60000);
        return () => clearInterval(timer);
    }, []);

    // ✅ إرسال حالة الاتصال الخاصة بالمستخدم إلى قاعدة البيانات بشكل أسرع
    useEffect(() => {
        if (!isOpen || !memoryId || !db || !deviceId) return;

        const updatePresence = async () => {
            try {
                await updateDoc(getLiveDocRef(), {
                    [`chatPresence.${deviceId}`]: Date.now()
                });
            } catch(e) { console.error("Error updating presence:", e); }
        };

        updatePresence(); // تحديث فوري عند الفتح
        // ✅ زيادة الوقت لـ 60 ثانية لتخفيف الضغط الرهيب على الشات ومنع التقطيع
        const interval = setInterval(updatePresence, 60000); 
        
        return () => clearInterval(interval);
    }, [isOpen, memoryId, deviceId]);

    // ✅ تتبع ارتفاع الشاشة الحقيقي (Visual Viewport) لمنع اختفاء الهيدر مع الكيبورد
    useEffect(() => {
        if (!isOpen || typeof window === 'undefined' || !window.visualViewport) return;
        
        const handleResize = () => {
            setViewportHeight(`${window.visualViewport.height}px`);
            setTimeout(() => {
                if (scrollContainerRef.current) {
                    scrollContainerRef.current.scrollTo({ top: scrollContainerRef.current.scrollHeight, behavior: 'smooth' });
                }
            }, 50);
        };

        window.visualViewport.addEventListener('resize', handleResize);
        handleResize(); // تعيين الارتفاع المبدئي

        return () => window.visualViewport.removeEventListener('resize', handleResize);
    }, [isOpen]);

    // ✅ تثبيت الشاشة بشكل آمن لمنع المتصفح من رفع المحادثة والإخفاء
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden'; 
            setUnreadCount(0);
            setChatNotification(null);
            setTimeout(() => {
                if (scrollContainerRef.current) scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
            }, 100);
            
            // منع المتصفح من رفع الجسم (body) خارج النطاق المرئي
            const preventScroll = () => {
                if (window.scrollY > 0) window.scrollTo(0, 0);
            };
            window.addEventListener('scroll', preventScroll);

            // منع السحب المطاطي (Rubber-banding) وتحرك الشاشة عند السحب خارج منطقة الرسائل
            const preventTouchMove = (e) => {
                // السماح بالسحب فقط داخل منطقة الرسائل والإعدادات أو حقول الإدخال
                if (e.target.closest('.chat-scrollbar') || e.target.closest('input') || e.target.closest('textarea')) {
                    return;
                }
                if (e.cancelable) {
                    e.preventDefault();
                }
            };
            document.addEventListener('touchmove', preventTouchMove, { passive: false });

            return () => {
                document.body.style.overflow = '';
                window.removeEventListener('scroll', preventScroll);
                document.removeEventListener('touchmove', preventTouchMove);
            };
        }
    }, [isOpen]);

    useEffect(() => { isOpenRef.current = isOpen; }, [isOpen]);

    // تحديث حالة قراءة الرسائل عند فتح الشات
    useEffect(() => {
        if (!isOpen || messages.length === 0 || !memoryId || !db) return;

        const unreadMsgs = messages.filter(m => m.deviceId !== deviceId && m.senderName !== userName && !m.read);
        if (unreadMsgs.length > 0) {
            const markMessagesAsRead = async () => {
                try {
                    const docRef = getLiveDocRef();
                    const docSnap = await getDoc(docRef);
                    if (docSnap.exists()) {
                        if (isV2Vault) {
                            const encMsgs = docSnap.data().encryptedChatMessages || [];
                            let changed = false;
                            const updatedEncMsgs = await Promise.all(
                                encMsgs.map(async (item) => {
                                    try {
                                        const m = await decryptJson(item.enc, vaultSession.dekKey);
                                        if (m.deviceId !== deviceId && m.senderName !== userName && !m.read) {
                                            changed = true;
                                            return { id: item.id, enc: await encryptJson({ ...m, read: true }, vaultSession.dekKey) };
                                        }
                                        return item;
                                    } catch {
                                        return item;
                                    }
                                })
                            );
                            if (changed) {
                                await updateDoc(docRef, { encryptedChatMessages: updatedEncMsgs });
                            }
                        } else {
                            const dbMsgs = docSnap.data().chatMessages || [];
                            let changed = false;
                            const updatedMsgs = dbMsgs.map(m => {
                                if (m.deviceId !== deviceId && m.senderName !== userName && !m.read) {
                                    changed = true;
                                    return { ...m, read: true };
                                }
                                return m;
                            });
                            if (changed) {
                                await updateDoc(docRef, { chatMessages: updatedMsgs });
                            }
                        }
                    }
                } catch (e) {
                    console.error("Error marking messages as read:", e);
                }
            };
            markMessagesAsRead();
        }
    }, [isOpen, messages, deviceId, userName, memoryId]);

    useEffect(() => {
        if (!memoryId || !db) return;
        
        const unsubscribe = onSnapshot(getLiveDocRef(), async (snap) => {
            if (snap.exists()) {
                const data = snap.data();
                let msgs = [];
                if (isV2Vault) {
                    const encMsgs = data.encryptedChatMessages || [];
                    const decrypted = await Promise.all(
                        encMsgs.map(async (item) => {
                            try {
                                return await decryptJson(item.enc, vaultSession.dekKey);
                            } catch {
                                return null;
                            }
                        })
                    );
                    msgs = decrypted.filter(Boolean);
                } else {
                    msgs = data.chatMessages || [];
                }
                
                // تزامن الإعدادات الجديدة (الخلفية وشفافيتها)
                if (data.chatBg !== undefined) setChatBg(data.chatBg);
                if (data.chatBgOpacity !== undefined) setBgOpacity(data.chatBgOpacity);
                if (data.chatBgPosition !== undefined) setBgPosition(data.chatBgPosition);
                
                // تحديث حالة الاتصال
                if (data.chatPresence) setPresenceData(data.chatPresence);
                
                // --- نظام المكالمات الصوتية الحية ---
                if (data.rtcCall) {
                    const call = data.rtcCall;
                    const currentCallState = callStateRef.current;
                    
                    if (call.status === 'ringing' && call.callerId !== deviceId && currentCallState.status === 'idle') {
                        if (Date.now() - call.timestamp < 60000) { 
                            setCallState({ status: 'incoming', callerName: call.callerName, offer: call.offer });
                            setIsOpen(true); // فتح الشات إجبارياً للرد
                            playChatNotificationSound();
                        }
                    }

                    if (call.status === 'connected' && call.callerId === deviceId && currentCallState.status === 'ringing') {
                        if (call.answer && pcRef.current && !pcRef.current.currentRemoteDescription) {
                            pcRef.current.setRemoteDescription(new RTCSessionDescription(call.answer)).catch(e => console.error(e));
                        }
                        setCallState({ status: 'connected' });
                    }

                    if (call.status === 'ended' && currentCallState.status !== 'idle') {
                        cleanupCallLocal();
                    }

                    if (pcRef.current && pcRef.current.remoteDescription && call.status !== 'ended') {
                        const isCaller = call.callerId === deviceId;
                        const candidates = isCaller ? call.calleeCandidates : call.callerCandidates;
                        candidates?.forEach(c => {
                            const candStr = JSON.stringify(c);
                            if (!processedCandidatesRef.current.has(candStr)) {
                                processedCandidatesRef.current.add(candStr);
                                pcRef.current.addIceCandidate(new RTCIceCandidate(c)).catch(e => {});
                            }
                        });
                    }
                }

                // دمج الرسائل السريعة
                setMessages(prev => {
                    if (msgs.length === 0 && prev.filter(p => p.isTemp).length === 0) return []; 
                    
                    const merged = [...msgs];
                    const now = Date.now();
                    prev.forEach(p => {
                        // الاحتفاظ بالرسائل المؤقتة (التي يتم رفعها) والرسائل الحديثة
                        if (p.isTemp) {
                            if(!merged.find(m => m.id === p.id)) merged.push(p);
                        } else if(!merged.find(m => m.id === p.id) && (now - p.timestamp < 10000)) {
                            merged.push(p);
                        }
                    });
                    merged.sort((a, b) => a.timestamp - b.timestamp);
                    return merged;
                });

                if (!initialLoadRef.current) {
                    if (msgs.length > lastMessageCount.current) {
                        const newMsgs = msgs.slice(lastMessageCount.current);
                        newMsgs.forEach(newMsg => {
                            if (newMsg.deviceId !== deviceId && newMsg.senderName !== userName) {
                                if (!isOpenRef.current) {
                                    playChatNotificationSound();
                                    setUnreadCount(prev => prev + 1);
                                    setChatNotification({ sender: `${newMsg.senderName || 'رسالة جديدة'} 💬`, text: newMsg.type === 'audio' ? 'رسالة صوتية 🎙️' : newMsg.text });
                                    setTimeout(() => setChatNotification(null), 8000); 
                                } else {
                                    playSoftNotificationChime();
                                }
                            }
                        });
                    }
                } else {
                    initialLoadRef.current = false;
                }
                
                lastMessageCount.current = msgs.length;

                if (isOpenRef.current) {
                    setTimeout(() => {
                        if (scrollContainerRef.current) {
                            scrollContainerRef.current.scrollTo({ top: scrollContainerRef.current.scrollHeight, behavior: 'smooth' });
                        }
                    }, 50); // Faster scroll on new message
                }
            }
        }, (err) => console.error("Chat sync error", err));
        
        return () => unsubscribe();
    }, [memoryId, deviceId, userName]);

    const handleStartChat = (e) => {
        e.preventDefault();
        if(userName.trim()) {
            try { localStorage.setItem(`secret_chat_name_${memoryId}`, userName.trim()); } catch(e){}
            setIsNameSet(true);
        }
    };

    const handleSend = async (e) => {
        if (e) e.preventDefault();
        if (!newMessage.trim() || !isNameSet) return;
        
        const newId = Date.now().toString() + Math.random().toString(36).substr(2, 5);
        const text = newMessage.trim();
        
        const newMsgObj = {
            id: newId,
            text,
            senderName: userName,
            deviceId: deviceId,
            timestamp: Date.now(),
            read: false
        };

        // Optimistic UI update for immediate feedback
        setMessages(prev => {
            if (prev.some(m => m.id === newId)) return prev;
            return [...prev, newMsgObj];
        });
        
        setNewMessage('');
        
        // ✅ الحفاظ على التركيز لمنع الكيبورد من الاختفاء وتجنب رفع الصفحة الإجباري
        if (inputRef.current) {
            inputRef.current.focus({ preventScroll: true });
        }

        setTimeout(() => {
            if (scrollContainerRef.current) {
                scrollContainerRef.current.scrollTo({ top: scrollContainerRef.current.scrollHeight, behavior: 'smooth' });
            }
        }, 10); // Ultra fast scroll
        
        try {
            if (isV2Vault) {
                const enc = await encryptJson(newMsgObj, vaultSession.dekKey);
                await updateDoc(getLiveDocRef(), {
                    encryptedChatMessages: arrayUnion({ id: newMsgObj.id, enc })
                });
            } else {
                await updateDoc(getLiveDocRef(), {
                    chatMessages: arrayUnion(newMsgObj)
                });
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleDeleteChat = async () => {
        if (!window.confirm('هل أنت متأكد من مسح المحادثة بالكامل؟ سيتم مسحها من عند الطرفين.')) return;
        
        setMessages([]); 
        
        try {
            if (isV2Vault) {
                await updateDoc(getLiveDocRef(), { encryptedChatMessages: [] });
            } else {
                await updateDoc(getLiveDocRef(), { chatMessages: [] });
            }
        } catch (err) {
            console.error("Error deleting chat:", err);
            alert("حدث خطأ أثناء حذف المحادثة.");
        }
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            
            // 🎵 إيقاف الموسيقى تلقائياً عند بدء التسجيل
            window.dispatchEvent(new CustomEvent('control-bg-music', { detail: { pause: true, source: 'recording' } }));

            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) audioChunksRef.current.push(event.data);
            };

            mediaRecorder.onstop = async () => {
                // 🎵 إعادة تشغيل الموسيقى بعد إيقاف التسجيل
                window.dispatchEvent(new CustomEvent('control-bg-music', { detail: { pause: false, source: 'recording' } }));

                if (audioChunksRef.current.length === 0) return;
                
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                
                // إنشاء مسار محلي وعرض الرسالة فوراً للمستخدم لسرعة الاستجابة
                const localUrl = URL.createObjectURL(audioBlob);
                const tempId = 'temp_' + Date.now();
                const tempMsg = {
                    id: tempId, type: 'audio', audioUrl: localUrl, senderName: userName,
                    deviceId: deviceId, timestamp: Date.now(), read: false, isTemp: true
                };
                
                setMessages(prev => [...prev, tempMsg]);
                setTimeout(() => {
                    if (scrollContainerRef.current) scrollContainerRef.current.scrollTo({ top: scrollContainerRef.current.scrollHeight, behavior: 'smooth' });
                }, 50);

                const fd = new FormData();
                fd.append('file', audioBlob);
                fd.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
                fd.append('resource_type', 'auto');

                try {
                    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/upload`, {
                        method: 'POST', body: fd
                    });
                    const data = await res.json();
                    if (data.secure_url) {
                        await sendAudioMessage(data.secure_url, tempId);
                    }
                } catch (err) {
                    console.error("Audio upload error", err);
                    alert("فشل إرسال المقطع الصوتي");
                    setMessages(prev => prev.filter(m => m.id !== tempId)); // إزالة الرسالة المؤقتة عند الفشل
                }
                
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorder.start();
            setIsRecording(true);
            setRecordingTime(0);
            recordingIntervalRef.current = setInterval(() => {
                setRecordingTime(prev => prev + 1);
            }, 1000);
        } catch (err) {
            console.error("Microphone access denied", err);
            alert("يرجى السماح بالوصول للميكروفون لتسجيل الصوت.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            clearInterval(recordingIntervalRef.current);
            // 🎵 إعادة تشغيل الموسيقى (كإجراء احترازي إضافي)
            window.dispatchEvent(new CustomEvent('control-bg-music', { detail: { pause: false, source: 'recording' } }));
        }
    };

    const cancelRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.onstop = null; // Prevent upload
            mediaRecorderRef.current.stop();
            mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
            setIsRecording(false);
            clearInterval(recordingIntervalRef.current);
            // 🎵 إعادة تشغيل الموسيقى عند الإلغاء
            window.dispatchEvent(new CustomEvent('control-bg-music', { detail: { pause: false, source: 'recording' } }));
        }
    };

    const sendAudioMessage = async (audioUrl, tempId) => {
        const newId = Date.now().toString() + Math.random().toString(36).substr(2, 5);
        const newMsgObj = {
            id: newId, type: 'audio', audioUrl, senderName: userName,
            deviceId: deviceId, timestamp: Date.now(), read: false
        };

        // استبدال الرسالة المؤقتة بالرسالة الحقيقية
        setMessages(prev => prev.map(m => m.id === tempId ? newMsgObj : m));

        try {
            if (isV2Vault) {
                const enc = await encryptJson(newMsgObj, vaultSession.dekKey);
                await updateDoc(getLiveDocRef(), { encryptedChatMessages: arrayUnion({ id: newMsgObj.id, enc }) });
            } else {
                await updateDoc(getLiveDocRef(), { chatMessages: arrayUnion(newMsgObj) });
            }
        } catch (err) { console.error(err); }
    };

    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    const toggleEmojiPicker = () => {
        setShowEmojiPicker(!showEmojiPicker);
        setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 10);
    };

    const addEmoji = (emoji) => {
        setNewMessage(prev => prev + emoji);
        setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 10);
    };

    // --- دالة رفع خلفية المحادثة ---
    const handleBgUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const validation = validateUploadFile(file, 'image');
        if (!validation.valid) return alert(validation.error);
        
        setIsUploadingBg(true);
        const fd = new FormData();
        fd.append('file', file);
        fd.append('upload_preset', CLOUDINARY_UPLOAD_PRESET); 
        try {
            const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/upload`, {
                method: 'POST',
                body: fd
            });
            const data = await res.json();
            if (data.secure_url) {
                setChatBg(data.secure_url);
            }
        } catch (err) {
            console.error(err);
            alert('فشل رفع الصورة، تأكد من الاتصال بالإنترنت.');
        }
        setIsUploadingBg(false);
    };

    // --- حساب حالة ظهور الطرف الآخر ---
    const getOtherUserPresence = () => {
        if (!presenceData) return null;
        let latestSeen = 0;
        for (const [id, time] of Object.entries(presenceData)) {
            if (id !== deviceId && time > latestSeen) {
                latestSeen = time;
            }
        }
        return latestSeen || null;
    };

    const otherLastSeen = getOtherUserPresence();
    let isOnline = false;
    let statusText = 'غير متصل';

    if (otherLastSeen) {
        const diffMin = Math.floor((currentTime - otherLastSeen) / 60000);
        if (diffMin < 2) { 
            isOnline = true;
            statusText = 'متصل الآن';
        } else if (diffMin < 60) {
            statusText = `آخر ظهور منذ ${diffMin} دقيقة`;
        } else if (diffMin < 1440) {
            statusText = `آخر ظهور منذ ${Math.floor(diffMin / 60)} ساعة`;
        } else {
            statusText = `آخر ظهور منذ ${Math.floor(diffMin / 1440)} يوم`;
        }
    }
    
    // دالة آمنة لاستخراج اسم الطرف الآخر
    const getOtherUserName = () => {
        if (!messages || messages.length === 0) return 'محادثة سرية';
        // البحث من الخلف للأمام لإيجاد أحدث اسم
        for (let i = messages.length - 1; i >= 0; i--) {
            const m = messages[i];
            if (m && m.deviceId !== deviceId && m.senderName !== userName && m.senderName) {
                return m.senderName;
            }
        }
        return 'محادثة سرية';
    };

    return (
        <>
            <style>{`
                .chat-scrollbar::-webkit-scrollbar { width: 5px; }
                .chat-scrollbar::-webkit-scrollbar-track { background: transparent; margin-block: 10px; }
                .chat-scrollbar::-webkit-scrollbar-thumb { background-color: ${accentColor}80; border-radius: 10px; }
                .chat-scrollbar::-webkit-scrollbar-thumb:hover { background-color: ${accentColor}; }
            `}</style>
            
            {/* إشعار الرسائل المطور للموبايل */}
            {chatNotification && !isOpen && (
                <div 
                    onClick={() => setIsOpen(true)}
                    className="fixed top-20 left-4 right-4 md:left-auto md:right-8 md:w-80 z-[9999] p-4 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.4)] cursor-pointer animate-modal-spring border backdrop-blur-2xl transition-all hover:scale-[1.02] flex flex-col gap-2"
                    style={{ 
                        backgroundColor: isDarkMode ? 'rgba(18, 18, 31, 0.95)' : 'rgba(255, 255, 255, 0.95)', 
                        borderBottom: `3px solid ${accentColor}`,
                        boxSizing: 'border-box' 
                    }}
                >
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 overflow-hidden flex-1">
                            <div className="p-2 rounded-full shrink-0" style={{ backgroundColor: `${accentColor}20`, color: accentColor }}>
                                <MessageSquare size={18} className="animate-bounce" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <span className="text-sm font-bold font-alexandria truncate block" style={{ color: isDarkMode ? '#fff' : '#000' }}>
                                    {chatNotification.sender}
                                </span>
                            </div>
                        </div>
                        <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-md shrink-0" style={{ backgroundColor: `${accentColor}20`, color: accentColor }}>
                            الآن
                        </span>
                    </div>
                    
                    <p className="text-xs font-medium line-clamp-2 leading-relaxed px-1 break-words" style={{ color: isDarkMode ? '#ccc' : '#555' }}>
                        {chatNotification.text}
                    </p>
                    
                    <div className="text-[10px] text-center mt-1 opacity-80 font-bold py-1 rounded-xl bg-black/5" style={{ color: accentColor }}>
                        اضغط للرد 💬
                    </div>
                </div>
            )}

            <button 
                onClick={() => setIsOpen(true)}
                className="fixed bottom-24 md:bottom-10 right-6 z-[150] w-14 h-14 rounded-full flex items-center justify-center shadow-[0_10px_30px_rgba(0,0,0,0.3)] hover:scale-110 transition-transform"
                style={{ backgroundColor: accentColor, color: '#fff' }}
                title="محادثتنا 💬"
            >
                <MessageSquare size={24} />
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-6 w-6">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-6 w-6 bg-red-50 text-white text-[10px] font-bold items-center justify-center border-2 border-white shadow-sm">
                        {unreadCount}
                      </span>
                    </span>
                )}
            </button>

            {isOpen && (
                <div 
                    dir="rtl" 
                    className="fixed z-[200] flex flex-col items-center justify-end md:justify-center p-0 md:p-4 bg-black/40 backdrop-blur-md overscroll-none" 
                    style={{ top: 0, left: 0, right: 0, height: viewportHeight }}
                >
                    <div className="absolute inset-0" onClick={() => setIsOpen(false)}></div>
                    <div 
                        className={`relative z-10 w-full md:max-w-md flex flex-col md:rounded-[2.5rem] shadow-[0_10px_50px_rgba(0,0,0,0.5)] overflow-hidden border animate-slide-up backdrop-blur-3xl ${isDarkMode ? 'bg-black/50 border-white/10' : 'bg-white/50 border-white/40'}`}
                        style={{ height: '100%', maxHeight: typeof window !== 'undefined' && window.innerWidth >= 768 ? '600px' : '100%' }}
                    >
                        
                        <div className="p-4 flex justify-between items-center shrink-0 border-b relative" style={{ borderColor: `${accentColor}30`, backgroundColor: isDarkMode ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.4)' }}>
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent pointer-events-none"></div>
                            <div className="flex items-center gap-3 relative z-10">
                                <div className="p-2 rounded-full text-white" style={{ backgroundColor: accentColor }}>
                                    <Lock size={18} />
                                </div>
                                <div className="flex flex-col">
                                    <h3 className="font-bold text-sm font-alexandria flex items-center gap-1.5" style={{ color: isDarkMode ? '#fff' : '#000' }}>
                                        {getOtherUserName()}
                                    </h3>
                                    <div className="flex items-center gap-1 mt-0.5">
                                        <div className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></div>
                                        <p className="text-[9px] opacity-60" style={{ color: isDarkMode ? '#fff' : '#000' }}>{statusText}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-1.5 md:gap-2 relative z-10">
                                {memoryData?.allowVoiceCall && (
                                    <button onClick={startCall} disabled={!isOnline || callState.status !== 'idle'} className={`p-2 transition rounded-full hover:bg-white/10 ${(!isOnline || callState.status !== 'idle') ? 'opacity-30' : 'opacity-60 hover:opacity-100 hover:text-green-400'}`} style={{ color: isDarkMode ? '#fff' : '#000' }} title={isOnline ? "مكالمة صوتية" : "الطرف الآخر غير متصل"}>
                                        <Phone size={18} />
                                    </button>
                                )}
                                <button onClick={() => setShowSettings(!showSettings)} className={`p-2 transition rounded-full hover:bg-white/10 ${showSettings ? 'opacity-100 text-blue-400' : 'opacity-60 hover:opacity-100 hover:text-blue-500'}`} style={{ color: (!showSettings && isDarkMode) ? '#fff' : (!showSettings && !isDarkMode) ? '#000' : undefined }} title="إعدادات المحادثة">
                                    <Settings size={18} className={showSettings ? 'animate-spin-slow' : ''} />
                                </button>
                                <button onClick={handleDeleteChat} className="p-2 opacity-60 hover:opacity-100 hover:text-red-500 transition rounded-full hover:bg-white/10" style={{ color: isDarkMode ? '#fff' : '#000' }} title="مسح المحادثة بالكامل">
                                    <Trash2 size={18} />
                                </button>
                                <button onClick={() => setIsOpen(false)} className="p-2 opacity-60 hover:opacity-100 transition rounded-full hover:bg-white/10" style={{ color: isDarkMode ? '#fff' : '#000' }}>
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        {/* 📞 واجهة المكالمة الصوتية */}
                        {callState.status !== 'idle' && (
                            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center p-6 backdrop-blur-2xl animate-fade-in" style={{ backgroundColor: isDarkMode ? 'rgba(5, 5, 17, 0.95)' : 'rgba(255, 255, 255, 0.95)' }}>
                                <div className="w-28 h-28 rounded-full flex items-center justify-center mb-8 relative shadow-2xl" style={{ backgroundColor: `${accentColor}20`, color: accentColor }}>
                                    <div className={`absolute inset-0 rounded-full border-2 ${callState.status === 'connected' ? 'border-green-500 animate-pulse' : 'border-current animate-ping'}`}></div>
                                    {callState.status === 'connected' ? <PhoneCall size={48} className="animate-bounce-slow" /> : <Phone size={48} className="animate-pulse" />}
                                </div>
                                
                                <h3 className="text-2xl font-bold font-alexandria mb-3 text-center drop-shadow-md" style={{ color: isDarkMode ? '#fff' : '#000' }}>
                                    {callState.status === 'ringing' && 'جاري الاتصال...'}
                                    {callState.status === 'incoming' && `${callState.callerName || 'مجهول'} يتصل بك...`}
                                    {callState.status === 'connected' && 'المكالمة متصلة'}
                                </h3>
                                
                                <p className="text-sm opacity-60 font-mono mb-16 tracking-widest font-bold">
                                    {callState.status === 'connected' ? formatCallTime(callDuration) : 'عبر اتصال مشفر وآمن 🔒'}
                                </p>

                                <div className="flex gap-8 mt-4">
                                    {callState.status === 'incoming' && (
                                        <button onClick={answerCall} className="w-16 h-16 bg-green-500 hover:bg-green-600 text-white rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(34,197,94,0.6)] transition-transform hover:scale-110 active:scale-95">
                                            <Phone size={24} />
                                        </button>
                                    )}
                                    <button onClick={endCall} className="w-16 h-16 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(239,68,68,0.6)] transition-transform hover:scale-110 active:scale-95">
                                        <div className="rotate-[135deg]"><Phone size={24} /></div>
                                    </button>
                                </div>
                            </div>
                        )}

                        {!isNameSet ? (
                            <div className="flex-1 flex flex-col items-center justify-center p-8 bg-transparent">
                                <div className="w-20 h-20 rounded-full flex items-center justify-center mb-6 shadow-lg animate-bounce-slow backdrop-blur-md" style={{ backgroundColor: `${accentColor}20`, color: accentColor, border: `1px solid ${accentColor}40` }}>
                                    <Smile size={40} />
                                </div>
                                <h3 className="text-2xl font-black font-alexandria mb-3" style={{ color: isDarkMode ? '#fff' : '#000' }}>مين معانا؟</h3>
                                <p className="text-sm opacity-60 text-center mb-8" style={{ color: isDarkMode ? '#fff' : '#000' }}>اكتب اسمك عشان الطرف التاني يعرف بيكلم مين 💬</p>
                                
                                <form onSubmit={handleStartChat} className="w-full max-w-xs space-y-4">
                                    <input 
                                        type="text" 
                                        required 
                                        value={userName} 
                                        onChange={(e) => setUserName(e.target.value)} 
                                        className={`w-full p-4 text-center text-[16px] font-bold rounded-2xl outline-none transition-colors shadow-inner backdrop-blur-md ${isDarkMode ? 'bg-black/40 border border-white/10 focus:border-white/50 text-white' : 'bg-white/60 border border-white/40 focus:border-gray-400 text-black'}`}
                                        placeholder="اكتب اسمك هنا..." 
                                        autoFocus
                                    />
                                    <button type="submit" disabled={!userName.trim()} className="w-full py-4 rounded-2xl font-bold text-white transition-all shadow-lg active:scale-95 text-lg disabled:opacity-50" style={{ backgroundColor: accentColor }}>
                                        ابدأ المحادثة
                                    </button>
                                </form>
                            </div>
                        ) : showSettings ? (
                            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 relative z-10 chat-scrollbar animate-fade-in" style={{ backgroundColor: isDarkMode ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.9)' }}>
                                <h3 className="font-bold text-xl mb-2 font-alexandria" style={{ color: isDarkMode ? '#fff' : '#000' }}>إعدادات المحادثة ⚙️</h3>

                                <div className="space-y-3">
                                    <label className="text-xs font-bold opacity-70" style={{ color: isDarkMode ? '#fff' : '#000' }}>تغيير اسمك (يظهر للطرف الآخر)</label>
                                    <input
                                        type="text"
                                        value={userName}
                                        onChange={(e) => setUserName(e.target.value)}
                                        className={`w-full p-4 text-[16px] font-bold rounded-2xl outline-none transition-colors shadow-inner ${isDarkMode ? 'bg-black/40 border border-white/10 text-white' : 'bg-white border border-gray-300 text-black'}`}
                                        placeholder="اكتب اسمك الجديد..."
                                    />
                                </div>

                                <div className="space-y-3">
                                    <label className="text-xs font-bold opacity-70" style={{ color: isDarkMode ? '#fff' : '#000' }}>خلفية المحادثة (صورة مشتركة بينكم)</label>
                                    <label className={`flex flex-col items-center justify-center w-full p-4 border-2 border-dashed rounded-2xl cursor-pointer transition-all ${isUploadingBg ? 'opacity-50' : 'hover:bg-white/5'} ${isDarkMode ? 'border-white/20 text-white' : 'border-gray-300 text-gray-800'}`}>
                                        {isUploadingBg ? <Loader2 size={24} className="animate-spin mb-2" /> : <ImageIcon size={24} className="mb-2 opacity-60" />}
                                        <span className="text-xs font-bold">{isUploadingBg ? 'جاري الرفع والأمان...' : 'اضغط لاختيار صورة من جهازك'}</span>
                                        <input type="file" className="hidden" accept="image/*" onChange={handleBgUpload} disabled={isUploadingBg} />
                                    </label>
                                    {chatBg && (
                                        <div className="relative mt-4 p-4 bg-black/10 rounded-2xl border border-white/5 shadow-inner flex flex-col items-center">
                                            <div className="w-full relative rounded-2xl overflow-hidden transition-opacity bg-black/50" style={{ opacity: bgOpacity }}>
                                                <ImagePositioner src={chatBg} pos={bgPosition} setPos={setBgPosition} type="image" />
                                            </div>
                                            <button onClick={() => {setChatBg(''); setBgPosition({x:50, y:50});}} className="mt-4 px-4 py-3 bg-red-500/20 text-red-400 rounded-xl shadow-sm hover:bg-red-500 hover:text-white transition-colors flex items-center justify-center gap-2 text-sm font-bold w-full" title="إزالة الخلفية"><Trash2 size={16}/> إزالة الخلفية</button>
                                        </div>
                                    )}
                                </div>

                                {chatBg && (
                                    <div className="space-y-3 pb-4">
                                        <label className="text-xs font-bold opacity-70 flex justify-between" style={{ color: isDarkMode ? '#fff' : '#000' }}>
                                            <span>وضوح الخلفية (الشفافية)</span>
                                            <span>{Math.round(bgOpacity * 100)}%</span>
                                        </label>
                                        <input
                                            type="range"
                                            min="0.05"
                                            max="1"
                                            step="0.05"
                                            value={bgOpacity}
                                            onChange={(e) => setBgOpacity(parseFloat(e.target.value))}
                                            className="w-full accent-indigo-500 h-2 bg-white/10 rounded-lg appearance-none cursor-pointer"
                                        />
                                    </div>
                                )}

                                <button
                                    onClick={async () => {
                                        if (userName.trim()) {
                                            localStorage.setItem(`secret_chat_name_${memoryId}`, userName.trim());
                                            setUserName(userName.trim());
                                        }
                                        try { 
                                            await updateDoc(getLiveDocRef(), { chatBg, chatBgOpacity: bgOpacity, chatBgPosition: bgPosition }); 
                                        } catch(e) {
                                            console.error("Error saving settings", e);
                                        }
                                        setShowSettings(false);
                                    }}
                                    className="w-full py-4 mt-auto rounded-2xl font-bold text-white shadow-lg active:scale-95 transition-transform text-lg flex items-center justify-center gap-2"
                                    style={{ backgroundColor: accentColor }}
                                >
                                    <CheckCircle size={20}/> حفظ ورجوع للمحادثة
                                </button>
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col relative overflow-hidden bg-transparent">
                                {/* ✅ استخدام fixed للخلفية لجعلها ثابتة بحجم نافذة المتصفح ولا تتأثر بحركة العناصر الداخلية */}
                                {sanitizeMediaUrl(chatBg) && !showSettings && (
                                    <div 
                                        className="fixed inset-0 pointer-events-none z-[-1] transition-opacity duration-300" 
                                        style={{ 
                                            backgroundImage: `url("${sanitizeMediaUrl(chatBg)}")`, 
                                            backgroundSize: 'cover', 
                                            backgroundRepeat: 'no-repeat',
                                            backgroundPosition: `${bgPosition.x}% ${bgPosition.y}%`, 
                                            opacity: bgOpacity 
                                        }}
                                    ></div>
                                )}
                                
                                <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-4 chat-scrollbar flex flex-col relative z-10 bg-transparent scroll-smooth">
                                    <div className="relative z-10 flex flex-col gap-3 mt-auto w-full shrink-0 pt-4">
                                    {messages.length === 0 ? (
                                        <div className={`flex flex-col items-center justify-center py-10 opacity-60 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                            <MessageSquare size={40} className="mb-3"/>
                                            <p className="text-sm font-bold">مفيش رسائل لسه..</p>
                                            <p className="text-[10px]">ابدأ وابعث رسالة من القلب ❤️</p>
                                        </div>
                                    ) : (
                                        messages.map((msg) => {
                                            const isMe = msg.deviceId === deviceId || (userName && msg.senderName === userName);
                                            return (
                                                <div key={msg.id} className={`flex flex-col max-w-[85%] md:max-w-[80%] animate-fade-in ${isMe ? 'self-end' : 'self-start'}`}>
                                                    <span className={`text-[9px] opacity-50 mb-1 font-bold ${isMe ? 'text-left ml-2' : 'text-right mr-2'} ${isDarkMode ? 'text-white' : 'text-gray-700'}`}>
                                                        {isMe ? 'أنت' : (msg.senderName || 'مجهول')}
                                                    </span>
                                                    {/* ✅ إزالة التأثير الزجاجي (backdrop-blur) من الرسائل لتسريع الأداء ومنع التقطيع */}
                                                    <div 
                                                        className={`p-3.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap shadow-sm border ${isMe ? 'rounded-tl-none text-white border-white/5' : `rounded-tr-none ${isDarkMode ? 'bg-[#1a1a2f] border-white/5 text-white' : 'bg-white border-gray-200 text-gray-900'}`}`}
                                                        style={isMe && msg.type !== 'audio' ? { backgroundColor: accentColor } : isMe ? { backgroundColor: `${accentColor}cc` } : {}}
                                                    >
                                                        {msg.type === 'audio' ? (
                                                            <ChatAudioPlayer src={msg.audioUrl} isMe={isMe} accentColor={accentColor} />
                                                        ) : (
                                                            msg.text
                                                        )}
                                                    </div>
                                                    <span className={`text-[8px] opacity-60 mt-1 font-bold flex items-center justify-end gap-1 ${isMe ? 'flex-row-reverse text-left ml-2' : 'text-right mr-2'} ${isDarkMode ? 'text-white' : 'text-gray-600'}`}>
                                                        <span>{msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString('ar-EG', {hour: '2-digit', minute:'2-digit'}) : 'الآن'}</span>
                                                        {msg.isTemp && <Loader2 size={10} className="animate-spin opacity-70" title="جاري الرفع..." />}
                                                        {isMe && !msg.isTemp && (
                                                            msg.read ? <CheckCheck size={14} className="text-blue-300 drop-shadow-md" /> : <Check size={12} className="opacity-50" />
                                                        )}
                                                    </span>
                                                </div>
                                            )
                                        })
                                    )}
                                    </div>
                                </div>

                                <div className="relative z-50 shrink-0 border-t backdrop-blur-xl p-3 bg-black/20" style={{ borderColor: `${accentColor}30` }}>
                                    {showEmojiPicker && (
                                        <div className={`absolute bottom-full mb-2 right-2 z-[9999] p-3 rounded-2xl border shadow-xl flex gap-2 flex-wrap max-w-[250px] animate-modal-spring backdrop-blur-3xl ${isDarkMode ? 'bg-[#1a1a2e]/90 border-white/10' : 'bg-white/90 border-white/40'}`}>
                                            {EMOJIS.map(emoji => (
                                                <button 
                                                    key={emoji} 
                                                    type="button"
                                                    onMouseDown={(e) => e.preventDefault()} // مهم لمنع إغلاق الكيبورد
                                                    onClick={(e) => { 
                                                        e.preventDefault(); 
                                                        addEmoji(emoji); 
                                                    }}
                                                    className="text-2xl hover:scale-125 transition-transform p-1"
                                                >
                                                    {emoji}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    <div className="flex gap-2 items-center w-full">
                                        {!isRecording && (
                                            <button 
                                                type="button" 
                                                onMouseDown={(e) => e.preventDefault()} // يمنع فقدان التركيز
                                                onClick={(e) => { 
                                                    e.preventDefault(); 
                                                    toggleEmojiPicker(); 
                                                }}
                                                className={`p-2.5 rounded-xl transition-colors backdrop-blur-md border border-transparent hover:border-white/10 ${isDarkMode ? 'text-gray-400 hover:bg-white/10 hover:text-white' : 'text-gray-600 hover:bg-white/50 hover:text-black'}`}
                                            >
                                                <Smile size={20} />
                                            </button>
                                        )}
                                        
                                        {isRecording ? (
                                            <div className={`flex-1 flex items-center justify-between p-3.5 rounded-xl backdrop-blur-md shadow-inner ${isDarkMode ? 'bg-red-500/20 border border-red-500/30' : 'bg-red-50 border border-red-200'}`}>
                                                <div className="flex items-center gap-3">
                                                    <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse"></div>
                                                    <span className="font-mono font-bold text-red-500">{formatTime(recordingTime)}</span>
                                                </div>
                                                <button type="button" onClick={cancelRecording} className="text-xs text-red-400 hover:text-red-600 font-bold transition-colors px-2">إلغاء</button>
                                            </div>
                                        ) : (
                                            <input 
                                                ref={inputRef}
                                                type="text" 
                                                value={newMessage} 
                                                onChange={(e) => setNewMessage(e.target.value)} 
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault();
                                                        handleSend();
                                                        setShowEmojiPicker(false);
                                                    }
                                                }}
                                                className={`flex-1 p-3.5 rounded-xl text-[16px] outline-none transition-colors backdrop-blur-md shadow-inner ${isDarkMode ? 'bg-black/40 border border-white/10 focus:border-white/40 text-white placeholder-gray-400' : 'bg-white/50 border border-white/40 focus:border-gray-400 text-black placeholder-gray-600'}`}
                                                placeholder="اكتب رسالتك..." 
                                                onFocus={() => {
                                                    setShowEmojiPicker(false);
                                                    setTimeout(() => {
                                                        if (scrollContainerRef.current) {
                                                            scrollContainerRef.current.scrollTo({ top: scrollContainerRef.current.scrollHeight, behavior: 'smooth' });
                                                        }
                                                    }, 100);
                                                }}
                                            />
                                        )}

                                        {/* ✅ زر الإرسال / التسجيل الصوتي */}
                                        {isRecording ? (
                                            <button 
                                                type="button" 
                                                onMouseDown={(e) => e.preventDefault()}
                                                onClick={(e) => { 
                                                    e.preventDefault(); 
                                                    stopRecording(); 
                                                }}
                                                className={`w-12 h-12 shrink-0 rounded-xl flex items-center justify-center text-white transition-all shadow-lg bg-red-500 hover:bg-red-600 active:scale-95 animate-pulse`} 
                                            >
                                                <Square size={18} fill="currentColor" />
                                            </button>
                                        ) : newMessage.trim() ? (
                                            <button 
                                                type="button" 
                                                onMouseDown={(e) => e.preventDefault()}
                                                onClick={(e) => { 
                                                    e.preventDefault(); 
                                                    handleSend(); 
                                                    setShowEmojiPicker(false); 
                                                }}
                                                className={`w-12 h-12 shrink-0 rounded-xl flex items-center justify-center text-white transition-all shadow-lg border border-white/10 backdrop-blur-md active:scale-95`} 
                                                style={{ backgroundColor: accentColor }}
                                            >
                                                <Send size={18} className={isDarkMode ? "mr-1" : ""} />
                                            </button>
                                        ) : (
                                            <button 
                                                type="button" 
                                                onMouseDown={(e) => e.preventDefault()}
                                                onClick={(e) => { 
                                                    e.preventDefault(); 
                                                    startRecording(); 
                                                    setShowEmojiPicker(false); 
                                                }}
                                                className={`w-12 h-12 shrink-0 rounded-xl flex items-center justify-center text-white transition-all shadow-lg border border-white/10 backdrop-blur-md active:scale-95 hover:opacity-90`} 
                                                style={{ backgroundColor: accentColor }}
                                            >
                                                <Mic size={18} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
            
            {/* عنصر تشغيل الصوت للمكالمة متاح دائمًا بالخلفية ليعمل حتى لو الشات مغلق */}
            {remoteStream && (
                <audio autoPlay ref={(audio) => { if (audio && audio.srcObject !== remoteStream) audio.srcObject = remoteStream; }} />
            )}
        </>
    );
};

const QuizGame = ({ quiz, fullQuiz, memoryId, introMessage, animationType, onComplete, onClose, isDarkMode, themeColors }) => {
    const [gamePhase, setGamePhase] = useState(introMessage ? 'intro' : 'playing');
    const [introExiting, setIntroExiting] = useState(false);
    
    const [currentIndex, setCurrentIndex] = useState(0);
    const [inputValue, setInputValue] = useState('');
    const [answers, setAnswers] = useState({});
    const [status, setStatus] = useState('idle');

    const currentQ = quiz[currentIndex];
    const accent = themeColors?.accent || '#f472b6';

    const handleStartQuiz = () => {
        setIntroExiting(true);
        setTimeout(() => setGamePhase('playing'), 800);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if(!inputValue.trim()) return;

        const newAnswers = { ...answers, [currentQ.id]: inputValue.trim() };
        setAnswers(newAnswers);
        setStatus('success'); 
        
        setTimeout(() => {
            if (currentIndex < quiz.length - 1) {
                setCurrentIndex(prev => prev + 1);
                setInputValue('');
                setStatus('idle');
            } else {
                const updatedFullQuiz = fullQuiz.map(q => {
                    if (newAnswers[q.id]) {
                        return { ...q, answer: newAnswers[q.id] };
                    }
                    return q;
                });
                onComplete(updatedFullQuiz); 
            }
        }, 1200); 
    };

    return (
        <div dir="rtl" className={`fixed inset-0 z-[200] flex items-center justify-center p-4 overflow-hidden ${isDarkMode ? 'bg-[#050511]' : 'bg-[#fff0f5]'}`}>
            <DynamicBackground isDarkMode={isDarkMode} type={animationType} customColors={themeColors} />
            
            {onClose && (
                <button onClick={onClose} className="absolute top-6 right-6 z-[210] p-3 bg-white/10 hover:bg-red-500/20 text-white rounded-full transition backdrop-blur-md">
                    <X size={24}/>
                </button>
            )}

            {gamePhase === 'intro' && (
                <div className={`relative z-10 text-center px-4 max-w-2xl transform transition-all duration-700 ease-in-out ${introExiting ? 'opacity-0 scale-110 blur-lg translate-y-10' : 'opacity-100 scale-100 translate-y-0 animate-fade-in'}`}>
                    <div className="w-24 h-24 mx-auto mb-8 flex items-center justify-center rounded-full shadow-2xl animate-bounce-slow" style={{ backgroundColor: `${accent}20`, color: accent, boxShadow: `0 0 40px ${accent}40` }}>
                        <MessageCircle size={48} />
                    </div>
                    <h2 className="text-3xl md:text-5xl font-bold font-alexandria mb-10 leading-relaxed drop-shadow-2xl" style={{ color: isDarkMode ? '#fff' : '#000' }}>
                        {introMessage}
                    </h2>
                    <button 
                        onClick={handleStartQuiz} 
                        className="px-10 py-4 rounded-full font-bold text-lg text-white shadow-2xl transition-all active:scale-95 flex items-center gap-3 mx-auto hover:-translate-y-1"
                        style={{ backgroundColor: accent, boxShadow: `0 10px 30px -10px ${accent}` }}
                    >
                        يلا نبدأ <ChevronLeft size={24} />
                    </button>
                </div>
            )}

            {gamePhase === 'playing' && (
                <div className={`relative w-full max-w-lg p-8 rounded-[2.5rem] shadow-2xl backdrop-blur-2xl transition-all duration-300 border animate-modal-spring ${isDarkMode ? 'bg-black/40 border-white/10' : 'bg-white/60 border-gray-200'} ${status === 'success' ? 'border-green-500 shadow-[0_0_40px_rgba(34,197,94,0.3)]' : ''}`}>
                    
                    <div className="flex justify-center gap-2 mb-8">
                        {quiz.map((_, idx) => (
                            <div key={idx} className={`w-2.5 h-2.5 rounded-full transition-all duration-500 ${idx === currentIndex ? 'scale-150' : idx < currentIndex ? 'bg-green-500' : 'bg-black/20'}`} style={idx === currentIndex ? { backgroundColor: accent } : {}}></div>
                        ))}
                    </div>

                    {status === 'idle' && (
                        <div className="animate-fade-in text-center">
                            <div className="w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-6 shadow-xl" style={{ backgroundColor: `${accent}20`, color: accent }}>
                                <MessageCircle size={32} />
                            </div>
                            <h2 className="text-2xl md:text-3xl font-bold font-alexandria mb-8 leading-relaxed drop-shadow-md" style={{ color: isDarkMode ? '#fff' : '#000' }}>{currentQ.question}</h2>
                            
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <textarea 
                                    value={inputValue} 
                                    onChange={(e) => setInputValue(e.target.value)} 
                                    className={`w-full p-5 text-center text-xl font-bold rounded-2xl border outline-none transition-all resize-none h-32 ${isDarkMode ? 'bg-black/50 border-white/10 focus:border-white/50 text-white' : 'bg-white/80 border-gray-200 text-black'} custom-scrollbar`} 
                                    style={{ borderColor: inputValue ? accent : '' }}
                                    placeholder="اكتب إجابتك هنا من قلبك..." 
                                    autoFocus 
                                />
                                <button type="submit" className="w-full py-4 rounded-2xl font-bold text-white transition shadow-lg active:scale-95 text-lg flex items-center justify-center gap-2 hover:opacity-90" style={{ backgroundColor: accent }}>
                                    <CheckCircle size={20}/> تأكيد 
                                </button>
                            </form>
                        </div>
                    )}

                    {status === 'success' && (
                        <div className="animate-fade-in text-center py-6">
                            <div className="w-24 h-24 mx-auto bg-green-500/20 text-green-400 rounded-full flex items-center justify-center mb-6 shadow-[0_0_40px_rgba(34,197,94,0.4)] animate-bounce-slow">
                                <CheckCircle size={48} className="text-green-400 animate-pulse" />
                            </div>
                            <h2 className="text-2xl font-bold font-alexandria text-green-400 drop-shadow-lg mb-2">تم الحفظ! ✨</h2>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

const SecretModal = ({ isOpen, onClose, message, title, isDarkMode, accentColor }) => {
    const [displayedMessage, setDisplayedMessage] = useState('');

    useEffect(() => {
        if (isOpen && message) {
            setDisplayedMessage(''); 
            let currentIndex = 0;
            const intervalId = setInterval(() => {
                if (currentIndex <= message.length) {
                    setDisplayedMessage(message.slice(0, currentIndex));
                    currentIndex++;
                } else {
                    clearInterval(intervalId); 
                }
            }, 35); 

            return () => clearInterval(intervalId);
        } else {
            setDisplayedMessage(''); 
        }
    }, [isOpen, message]);

    if (!isOpen) return null;

    return (
        <div dir="rtl" className="fixed inset-0 z-[100] flex items-center justify-center p-4 pb-28 md:pb-4">
            <div className="absolute inset-0 bg-black/90 backdrop-blur-md transition-opacity duration-300" onClick={onClose}></div>
            <div className={`relative z-10 w-full max-w-lg p-1 rounded-[2.5rem] shadow-2xl transform transition-all animate-modal-spring flex flex-col max-h-full`}>
                <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-white/10 rounded-[2.5rem] pointer-events-none"></div>
                <div className={`relative bg-[#0F0F1A] border border-white/10 rounded-[2.5rem] overflow-hidden flex flex-col max-h-full w-full`}>
                    <div className="h-32 shrink-0 bg-gradient-to-br from-indigo-900/30 to-purple-900/30 flex items-center justify-center relative overflow-hidden">
                         <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
                         <div className="w-20 h-20 rounded-full bg-black/40 border border-white/10 backdrop-blur-md flex items-center justify-center shadow-[0_0_30px_rgba(255,255,255,0.1)] z-10">
                            <MailOpen size={36} style={{ color: accentColor }} className="drop-shadow-lg" />
                         </div>
                         <button onClick={onClose} className="absolute top-4 right-4 p-2 bg-black/20 hover:bg-white/10 text-white rounded-full transition z-20"><X size={20}/></button>
                    </div>
                    <div className="p-6 md:p-8 text-center flex flex-col flex-1 overflow-hidden min-h-[200px]">
                        <h3 className="text-2xl font-bold font-alexandria mb-6 text-white drop-shadow-md shrink-0">{title || "رسالة خاصة 💌"}</h3>
                        <div className="flex-1 overflow-y-auto custom-scrollbar px-2 flex items-start justify-center text-right">
                             <p 
                                className="text-lg leading-loose font-medium whitespace-pre-line dir-rtl transition-all duration-300 w-full" 
                                style={{ 
                                    color: '#fff', 
                                    textShadow: `0 0 10px ${accentColor}, 0 0 20px ${accentColor}80, 0 0 30px ${accentColor}40` 
                                }}
                             >
                                {displayedMessage}
                                {displayedMessage.length < (message?.length || 0) && (
                                    <span className="animate-pulse opacity-70 ml-1">|</span>
                                )}
                             </p>
                        </div>
                    </div>
                    <div className="p-6 border-t border-white/5 bg-black/20 flex justify-center shrink-0">
                        <button onClick={onClose} className="px-8 py-3 rounded-xl text-sm font-bold bg-white/5 hover:bg-white/10 border border-white/10 text-white transition">إغلاق</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// 🔔 مكون إشعار الحب السري الذكي
const SecretNotificationPopup = ({ notification, isVisible, accentColor, isDarkMode }) => {
    return (
        <div dir="rtl" className={`fixed top-6 md:top-8 left-1/2 -translate-x-1/2 z-[500] transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${isVisible ? 'translate-y-0 opacity-100 scale-100' : '-translate-y-16 opacity-0 scale-90 pointer-events-none'}`}>
            <div className={`flex items-center gap-4 p-4 pr-5 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] border backdrop-blur-2xl ${isDarkMode ? 'bg-[#12121f]/90 border-white/10 text-white' : 'bg-white/90 border-gray-200 text-gray-900'}`} style={{ borderBottom: `2px solid ${accentColor}` }}>
                 <div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center shadow-inner relative overflow-hidden" style={{ backgroundColor: `${accentColor}20`, color: accentColor }}>
                    <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                    <BellRing size={18} className="relative z-10" />
                 </div>
                 <div className="flex flex-col max-w-[250px] md:max-w-[350px]">
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-50 flex items-center gap-1 mb-0.5"><Sparkles size={10} className="text-indigo-400"/> Secret Page</span>
                    <p className="text-sm font-bold leading-relaxed">{notification}</p>
                 </div>
            </div>
        </div>
    );
};

const FlipCard = ({ iconName, message, hint, accentColor }) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const Icon = ICON_LIBRARY[iconName] || Star;
  return (
    <div className="group/card w-full h-64 cursor-pointer [perspective:1000px]" onClick={() => setIsFlipped(!isFlipped)}>
      <div className={`relative w-full h-full duration-700 [transform-style:preserve-3d] transition-transform ${isFlipped ? '[transform:rotateY(180deg)]' : ''}`}>
        
        <div 
            className="absolute w-full h-full [backface-visibility:hidden] rounded-[2rem] flex flex-col items-center justify-center text-center px-4 shadow-xl border border-white/10 backdrop-blur-md bg-gradient-to-br from-white/5 to-transparent text-white"
        >
          <div className="p-5 bg-white/5 rounded-full mb-4 shadow-[0_0_15px_rgba(255,255,255,0.05)] border border-white/10">
              <Icon size={36} style={{ color: accentColor }} className="animate-pulse drop-shadow-lg" />
          </div>
          <span className="text-sm font-bold opacity-80 tracking-wide drop-shadow-md">{hint || "اضغط لفتح الرسالة"}</span>
        </div>

        <div 
            className="absolute w-full h-full [backface-visibility:hidden] [transform:rotateY(180deg)] rounded-[2rem] flex flex-col items-center justify-center text-center p-6 shadow-[0_0_30px_rgba(0,0,0,0.3)] backdrop-blur-3xl bg-black/10 overflow-hidden"
            style={{ '--accent-color': accentColor, '--accent-color-10': `${accentColor}15`, '--accent-color-30': `${accentColor}30`, '--accent-color-50': `${accentColor}60` }}
        >
          <div className="absolute inset-0 rounded-[2rem] animate-edge-glow pointer-events-none" style={{border: `1px solid ${accentColor}80`}}></div>

          <div 
            className={`relative z-10 w-full flex flex-col items-center justify-center h-full overflow-y-auto no-scrollbar transition-all duration-700 delay-100 ease-out transform ${isFlipped ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-8 scale-95'}`}
          > 
             <Icon size={28} style={{ color: accentColor }} className="mb-4 drop-shadow-[0_0_8px_currentColor] animate-bounce-slow" />
             <p className="font-bold text-lg leading-relaxed text-white drop-shadow-md px-2 custom-scrollbar whitespace-pre-line">
                 {message}
             </p>
          </div>
        </div>
      </div>
    </div>
  );
};

const CountdownTimer = ({ targetDate, isDarkMode, label, accentColor }) => {
  const [timeLeft, setTimeLeft] = useState({});
  const [isPast, setIsPast] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => {
      const target = new Date(targetDate);
      const now = new Date();
      const diff = target - now;
      const isPastDate = diff < 0;
      setIsPast(isPastDate);
      const absDiff = Math.abs(diff);
      setTimeLeft({
        years: Math.floor(absDiff / (1000 * 60 * 60 * 24 * 365)),
        months: Math.floor((absDiff % (1000 * 60 * 60 * 24 * 365)) / (1000 * 60 * 60 * 24 * 30)),
        days: Math.floor((absDiff % (1000 * 60 * 60 * 24 * 30)) / (1000 * 60 * 60 * 24)),
        hours: Math.floor((absDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((absDiff % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((absDiff % (1000 * 60)) / 1000),
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  const TimeBox = ({ val, label }) => (
    <div className={`flex flex-col items-center justify-center w-16 h-16 md:w-20 md:h-20 rounded-2xl backdrop-blur-md border shadow-lg transition-transform hover:scale-105 ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-white/60 border-white/40 text-gray-800'}`}>
      <span className="text-xl md:text-2xl font-black font-alexandria">{val || 0}</span>
      <span className="text-[9px] md:text-xs font-bold mt-1 opacity-90">{label}</span>
    </div>
  );

  return (
    <div className="relative group">
        <div className={`absolute -inset-1 rounded-3xl blur opacity-20 group-hover:opacity-40 transition duration-500 bg-gradient-to-r from-transparent via-white/20 to-transparent`}></div>
        <div className={`relative bg-white/5 border border-white/10 backdrop-blur-xl p-8 rounded-[2rem] text-center shadow-2xl`}>
            {label && <h3 className="text-lg font-bold opacity-80 mb-6 font-alexandria flex items-center justify-center gap-2"><Clock size={18} style={{color: accentColor}}/> {label}</h3>}
            {!label && <h3 className="text-lg font-bold opacity-80 mb-6 font-alexandria flex items-center justify-center gap-2"><Clock size={18} style={{color: accentColor}}/> {isPast ? 'مرّ على ذكرانا' : 'باقي على المناسبة'}</h3>}
            <div className="flex flex-wrap justify-center gap-3 md:gap-4 dir-rtl">
                {timeLeft.years > 0 && <TimeBox val={timeLeft.years} label="سنة" />}
                <TimeBox val={timeLeft.months} label="شهر" />
                <TimeBox val={timeLeft.days} label="يوم" />
                <TimeBox val={timeLeft.hours} label="ساعة" />
                <TimeBox val={timeLeft.minutes} label="دقيقة" />
                <TimeBox val={timeLeft.seconds} label="ثانية" />
            </div>
        </div>
    </div>
  );
};

const PasswordWall = ({ memoryData, onUnlock, isDarkMode }) => {
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [checking, setChecking] = useState(false);

  // Preload YouTube IFrame API while user enters password so music starts with 0ms script delay
  useEffect(() => {
    preloadYouTubeApi();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    const cleanInput = input.trim();
    if (!cleanInput || checking) return;

    // SYNCHRONOUSLY unlock browser audio inside the button click gesture BEFORE any await!
    unlockAudioOnGesture();

    const bucket = `pw_${memoryData.id}`;
    const rl = checkRateLimit(bucket, 5, 60);
    if (!rl.allowed) {
      setError(true);
      setStatusMsg(`تم إيقاف المحاولات مؤقتاً لأمان الصفحة. انتظر ${rl.remainingSeconds} ثانية.`);
      setTimeout(() => setError(false), 800);
      return;
    }

    // --- v2 Encrypted Vault Unlock (PBKDF2 + AES-256-GCM) ---
    if (memoryData?.securityVersion === 2 && memoryData?.viewSalt) {
      setChecking(true);
      try {
        // 1. Try View Password Vault + Live State IN PARALLEL (cuts network latency in half!)
        const viewMat = await derivePasswordMaterial(cleanInput, memoryData.viewSalt, memoryData.id, 'view');
        const [viewSnap, preloadedLiveSnap] = await Promise.all([
          getDoc(doc(db, 'memories', memoryData.id, 'vault', viewMat.vaultId)),
          getDoc(doc(db, 'memories', memoryData.id, 'vault', viewMat.vaultId, 'live', 'state')).catch(() => null),
        ]);
        let dekKey = null;
        let resolvedViewVaultId = null;
        let editToken = null;
        let vaultData = null;
        let editVaultMeta = null;
        let liveSnap = preloadedLiveSnap;

        if (viewSnap.exists() && viewSnap.data()?.wrappedDek) {
          const { dek } = await decryptJson(viewSnap.data().wrappedDek, viewMat.kek);
          dekKey = await importAesKeyFromBase64(dek);
          resolvedViewVaultId = viewMat.vaultId;
          vaultData = viewSnap.data();
        } else if (memoryData.hasEditPassword && memoryData.editSalt) {
          // 2. Fallback: Try Edit Password Vault
          const editMat = await derivePasswordMaterial(cleanInput, memoryData.editSalt, memoryData.id, 'edit');
          const editSnap = await getDoc(doc(db, 'memories', memoryData.id, 'edit_vault', editMat.vaultId));
          if (editSnap.exists() && editSnap.data()?.wrapped) {
            const unlockedEdit = await decryptJson(editSnap.data().wrapped, editMat.kek);
            dekKey = await importAesKeyFromBase64(unlockedEdit.dek);
            resolvedViewVaultId = unlockedEdit.viewVaultId;
            editToken = unlockedEdit.editToken;
            const [vSnap, lSnap] = await Promise.all([
              getDoc(doc(db, 'memories', memoryData.id, 'vault', resolvedViewVaultId)),
              getDoc(doc(db, 'memories', memoryData.id, 'vault', resolvedViewVaultId, 'live', 'state')).catch(() => null),
            ]);
            if (vSnap.exists()) vaultData = vSnap.data();
            liveSnap = lSnap;
            editVaultMeta = {
              dekB64: unlockedEdit.dek,
              editVaultId: editMat.vaultId,
              currentPassword: unlockedEdit.password || '',
              currentEditPassword: unlockedEdit.editPassword || cleanInput,
            };
          }
        }

        if (dekKey && vaultData?.encryptedContent) {
          const privateContent = await decryptJson(vaultData.encryptedContent, dekKey);
          if (liveSnap && liveSnap.exists() && liveSnap.data()?.encryptedQuiz) {
            try {
              privateContent.quiz = await decryptJson(liveSnap.data().encryptedQuiz, dekKey);
            } catch {}
          }

          // Start direct background music IMMEDIATELY on the blessed shared Audio element!
          const firstTrackUrl = privateContent?.playlist?.[0]?.url;
          if (firstTrackUrl) primeDirectAudioTrack(firstTrackUrl);

          resetRateLimit(bucket);
          onUnlock({
            mergedData: { ...memoryData, ...privateContent, id: memoryData.id },
            vaultSession: {
              securityVersion: 2,
              viewVaultId: resolvedViewVaultId,
              dekKey,
              editToken,
              ...(editVaultMeta || {}),
            },
          });
          setChecking(false);
          return;
        }
      } catch {
        // Decryption or lookup failed -> treat as wrong password
      }
      const after = recordFailedAttempt(bucket, 5, 60);
      setError(true);
      setStatusMsg(
        !after.allowed
          ? `محاولات خاطئة متكررة. تم القفل لمدة ${after.remainingSeconds} ثانية.`
          : 'كلمة المرور غير صحيحة.'
      );
      setTimeout(() => setError(false), 800);
      setChecking(false);
      return;
    }

    // --- Legacy v1 Unlock (Backward Compatibility) ---
    if (cleanInput === memoryData.password || (memoryData.editPassword && cleanInput === memoryData.editPassword)) {
      const firstTrackUrl = memoryData?.playlist?.[0]?.url;
      if (firstTrackUrl) primeDirectAudioTrack(firstTrackUrl);
      resetRateLimit(bucket);
      onUnlock();
    } else {
      const after = recordFailedAttempt(bucket, 5, 60);
      setError(true);
      setStatusMsg(
        !after.allowed
          ? `محاولات خاطئة متكررة. تم القفل لمدة ${after.remainingSeconds} ثانية.`
          : 'كلمة المرور غير صحيحة.'
      );
      setTimeout(() => setError(false), 800);
    }
  };

  const PageIcon = ICON_LIBRARY[memoryData.loginIcon] || Lock;
  const accent = memoryData.themeColors?.accent || '#f472b6';

  return (
    <div dir="rtl" className={`min-h-screen flex items-center justify-center p-4 relative overflow-hidden ${isDarkMode ? 'bg-[#050511] text-white' : 'bg-[#fff0f5] text-gray-900'}`}>
      <DynamicBackground isDarkMode={isDarkMode} type={memoryData.backgroundAnimation || 'classic'} customColors={memoryData.themeColors} />
      <div className="max-w-md w-full p-8 text-center relative z-10 bg-black/30 border border-white/10 backdrop-blur-2xl rounded-[2.5rem] shadow-2xl animate-fade-in">
        <div className="w-24 h-24 mx-auto rounded-full flex items-center justify-center mb-6 animate-float bg-white/5 text-white shadow-[0_0_20px_rgba(255,255,255,0.1)] border border-white/10 relative overflow-hidden">
            {sanitizeMediaUrl(memoryData.loginImage) ? <img src={sanitizeMediaUrl(memoryData.loginImage)} className="w-full h-full object-cover" /> : <PageIcon size={40} style={{color: accent}} className="drop-shadow-lg" />}
        </div>
        <h2 className="text-3xl font-bold mb-2 font-alexandria drop-shadow-md">{memoryData.loginTitle || `رسالة خاصة`}</h2>
        <p className="mb-6 text-sm opacity-70 leading-relaxed max-w-[80%] mx-auto">{memoryData.loginDescription || "المحتوى ده سري، اكتب الباسورد عشان تفتح الهدية."}</p>
        {statusMsg && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-bold">
            {statusMsg}
          </div>
        )}
        <form onSubmit={handleSubmit} autoComplete="off">
          <input type="password" value={input} onChange={(e) => setInput(e.target.value)} disabled={checking} className={`w-full p-5 text-center text-2xl font-bold tracking-[0.4em] border-2 rounded-2xl outline-none transition mb-6 bg-black/40 border-white/10 focus:border-white/50 shadow-inner text-white ${error ? 'border-red-500 animate-shake' : ''}`} placeholder={memoryData.loginPlaceholder || "****"} autoFocus />
          <button type="submit" disabled={checking} className="w-full py-4 rounded-2xl font-bold text-white bg-white/10 hover:bg-white/20 border border-white/10 transition shadow-lg backdrop-blur-md flex items-center justify-center gap-2 disabled:opacity-50">
            {checking ? <><Loader2 size={20} className="animate-spin" /> جاري فك التشفير...</> : (memoryData.loginButtonText || "فتح الرسالة ✨")}
          </button>
        </form>
      </div>
    </div>
  );
};

const MusicPlayer = ({ playlist, isDarkMode }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(true);
    const [progress, setProgress] = useState(0);
    const ytPlayerRef = useRef(null);
    const userPausedRef = useRef(false);
    const [ytLoaded, setYtLoaded] = useState(() => Boolean(typeof window !== 'undefined' && window.YT && window.YT.Player));

    // Get current song data safely
    const currentSong = playlist && playlist.length > 0 ? playlist[currentIndex] : null;
    const songUrl = currentSong?.url;
    const title = currentSong?.title;
    const image = currentSong?.image;

    const isYouTube = songUrl && (songUrl.includes('youtube.com') || songUrl.includes('youtu.be'));
    const getYouTubeId = (url) => {
        if(!url) return null;
        const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))((\w|-){11})/);
        return match ? match[1] : null;
    };
    const ytId = isYouTube ? getYouTubeId(songUrl) : null;

    const handleNext = () => {
        if (!playlist || playlist.length <= 1) return;
        userPausedRef.current = false;
        setCurrentIndex((prev) => (prev + 1) % playlist.length);
        setIsPlaying(true);
    };

    const handlePrev = () => {
        if (!playlist || playlist.length <= 1) return;
        userPausedRef.current = false;
        setCurrentIndex((prev) => (prev - 1 + playlist.length) % playlist.length);
        setIsPlaying(true);
    };

    // ✅ الاستماع لأحداث إيقاف الموسيقى (من المكالمات أو الرسائل الصوتية)
    useEffect(() => {
        const handleControlMusic = (e) => {
            const { pause } = e.detail;
            const audio = getSharedAudio();
            if (pause) {
                if (isYouTube && ytPlayerRef.current && typeof ytPlayerRef.current.pauseVideo === 'function') {
                    ytPlayerRef.current.pauseVideo();
                } else if (audio) {
                    audio.pause();
                }
                setIsPlaying(false);
            } else if (!userPausedRef.current) {
                if (isYouTube && ytPlayerRef.current && typeof ytPlayerRef.current.playVideo === 'function') {
                    ytPlayerRef.current.playVideo();
                } else if (audio && songUrl) {
                    audio.play().catch(() => {});
                }
                setIsPlaying(true);
            }
        };

        window.addEventListener('control-bg-music', handleControlMusic);
        return () => window.removeEventListener('control-bg-music', handleControlMusic);
    }, [isYouTube, songUrl]);

    // Ensure YouTube IFrame API is detected immediately if already preloaded on PasswordWall
    useEffect(() => {
        if (!isYouTube || !ytId) return;
        if (window.YT && window.YT.Player) {
            setYtLoaded(true);
            return;
        }
        preloadYouTubeApi();
        const prevReady = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
            if (typeof prevReady === 'function') prevReady();
            setYtLoaded(true);
        };
        const poll = setInterval(() => {
            if (window.YT && window.YT.Player) {
                setYtLoaded(true);
                clearInterval(poll);
            }
        }, 120);
        return () => clearInterval(poll);
    }, [isYouTube, ytId]);

    useEffect(() => {
        if (ytLoaded && isYouTube && ytId) {
            const audio = getSharedAudio();
            if (audio && !audio.paused) audio.pause();

            if (ytPlayerRef.current && typeof ytPlayerRef.current.loadVideoById === 'function') {
                ytPlayerRef.current.loadVideoById(ytId);
                ytPlayerRef.current.playVideo();
            } else if (!ytPlayerRef.current) {
                ytPlayerRef.current = new window.YT.Player('yt-player-container', {
                    height: '0',
                    width: '0',
                    videoId: ytId,
                    playerVars: { autoplay: 1, controls: 0, playsinline: 1 },
                    events: {
                        onReady: (e) => {
                            try { e.target.unMute(); } catch {}
                            e.target.playVideo();
                            setIsPlaying(true);
                        },
                        onStateChange: (e) => {
                            if (e.data === window.YT.PlayerState.PLAYING) setIsPlaying(true);
                            if (e.data === window.YT.PlayerState.PAUSED) setIsPlaying(false);
                            if (e.data === window.YT.PlayerState.ENDED) {
                                if (playlist.length > 1) {
                                    handleNext();
                                } else {
                                    e.target.playVideo();
                                }
                            }
                        }
                    }
                });
            }
        } else if (!isYouTube && ytPlayerRef.current && typeof ytPlayerRef.current.pauseVideo === 'function') {
            ytPlayerRef.current.pauseVideo();
        }
    }, [ytLoaded, isYouTube, ytId, currentIndex]);

    // Direct Audio playback on the ALREADY-UNLOCKED shared Audio element (instant start, no restart!)
    useEffect(() => {
        if (isYouTube || !songUrl) return;
        const audio = getSharedAudio();
        if (!audio) return;

        const onTimeUpdate = () => {
            if (audio.duration > 0) {
                setProgress((audio.currentTime / audio.duration) * 100);
            }
        };
        const onEnded = () => {
            if (playlist && playlist.length > 1) {
                handleNext();
            } else {
                audio.currentTime = 0;
                audio.play().catch(() => {});
            }
        };
        const onPlay = () => setIsPlaying(true);
        const onPause = () => setIsPlaying(false);

        audio.addEventListener('timeupdate', onTimeUpdate);
        audio.addEventListener('ended', onEnded);
        audio.addEventListener('play', onPlay);
        audio.addEventListener('pause', onPause);

        if (audio.src !== songUrl) {
            audio.src = songUrl;
            audio.volume = 1;
        }
        if (audio.paused && !userPausedRef.current) {
            const playPromise = audio.play();
            if (playPromise !== undefined) {
                playPromise.then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
            }
        } else if (!audio.paused) {
            setIsPlaying(true);
        }

        return () => {
            audio.removeEventListener('timeupdate', onTimeUpdate);
            audio.removeEventListener('ended', onEnded);
            audio.removeEventListener('play', onPlay);
            audio.removeEventListener('pause', onPause);
        };
    }, [songUrl, isYouTube, currentIndex, playlist?.length]);

    // Pause shared audio when MusicPlayer unmounts (e.g. entering Client Editor)
    useEffect(() => {
        return () => {
            const audio = getSharedAudio();
            if (audio && !audio.paused) audio.pause();
            if (ytPlayerRef.current && typeof ytPlayerRef.current.pauseVideo === 'function') {
                try { ytPlayerRef.current.pauseVideo(); } catch {}
            }
        };
    }, []);

    // One-time gesture fallback: if an ultra-strict mobile browser paused autoplay, resume on first touch
    useEffect(() => {
        if (isPlaying || userPausedRef.current || !songUrl) return;
        const resumeOnTouch = () => {
            if (userPausedRef.current) return;
            if (isYouTube && ytPlayerRef.current && typeof ytPlayerRef.current.playVideo === 'function') {
                try { ytPlayerRef.current.unMute(); } catch {}
                ytPlayerRef.current.playVideo();
            } else if (!isYouTube) {
                const audio = getSharedAudio();
                if (audio && audio.paused) {
                    audio.play().then(() => setIsPlaying(true)).catch(() => {});
                }
            }
        };
        window.addEventListener('pointerdown', resumeOnTouch, { once: true, passive: true });
        window.addEventListener('touchstart', resumeOnTouch, { once: true, passive: true });
        return () => {
            window.removeEventListener('pointerdown', resumeOnTouch);
            window.removeEventListener('touchstart', resumeOnTouch);
        };
    }, [isPlaying, isYouTube, songUrl]);

    const togglePlay = () => {
        const audio = getSharedAudio();
        if (isYouTube && ytPlayerRef.current) {
            if (isPlaying) {
                userPausedRef.current = true;
                ytPlayerRef.current.pauseVideo();
            } else {
                userPausedRef.current = false;
                ytPlayerRef.current.playVideo();
            }
        } else if (audio) {
            if (isPlaying) {
                userPausedRef.current = true;
                audio.pause();
            } else {
                userPausedRef.current = false;
                audio.play().catch(() => {});
            }
        }
        setIsPlaying(!isPlaying);
    };

    useEffect(() => {
        let interval;
        if (isYouTube && isPlaying && ytPlayerRef.current && ytPlayerRef.current.getCurrentTime) {
            interval = setInterval(() => {
                try {
                    const current = ytPlayerRef.current.getCurrentTime();
                    const duration = ytPlayerRef.current.getDuration();
                    if (duration > 0) setProgress((current / duration) * 100);
                } catch (e) {}
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [isYouTube, isPlaying]);

    const handleSeek = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const percent = Math.max(0, Math.min(100, (clickX / rect.width) * 100));
        const audio = getSharedAudio();

        if (isYouTube && ytPlayerRef.current && typeof ytPlayerRef.current.getDuration === 'function') {
            const duration = ytPlayerRef.current.getDuration();
            ytPlayerRef.current.seekTo((percent / 100) * duration, true);
        } else if (audio && audio.duration) {
            audio.currentTime = (percent / 100) * audio.duration;
        }
        setProgress(percent);
    };

    if (!playlist || playlist.length === 0) return null;

    return (
        <div dir="rtl" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[95%] max-w-sm rounded-[2rem] p-3 backdrop-blur-xl border border-white/10 shadow-2xl transition-all duration-500 animate-slide-up bg-black/30 overflow-hidden group hover:bg-black/50">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent opacity-0 group-hover:opacity-100 transition duration-700 animate-pulse pointer-events-none"></div>
            <div className="flex items-center gap-3 relative z-10">
                <div 
                    className="w-12 h-12 rounded-full border-2 border-white/20 overflow-hidden relative shrink-0 shadow-lg"
                    style={{ animation: 'spin 8s linear infinite', animationPlayState: isPlaying ? 'running' : 'paused' }}
                >
                    <img src={sanitizeMediaUrl(image) || "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=150&q=80"} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/20 rounded-full flex items-center justify-center"><div className="w-3 h-3 bg-black rounded-full border border-white/30"></div></div>
                </div>
                <div className="flex-1 min-w-0 pr-2">
                    <div className="flex flex-col">
                        <div className="relative overflow-hidden h-5 w-full">
                            <span className={`text-sm font-bold text-white whitespace-nowrap absolute ${isPlaying ? 'animate-marquee' : ''}`}>{title || 'موسيقى الذكرى'}</span>
                        </div>
                        <span className="text-[10px] text-gray-300 flex items-center gap-1 mt-0.5">
                            {isPlaying ? <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span> : <span className="w-1.5 h-1.5 bg-gray-500 rounded-full"></span>}
                            {isPlaying ? 'تشغيل الآن...' : 'متوقف'}
                        </span>
                    </div>
                    <div 
                        className="w-full h-1.5 bg-white/10 rounded-full mt-2 overflow-hidden cursor-pointer relative"
                        onClick={handleSeek}
                        title="انقر لتغيير وقت الموسيقى"
                    >
                        <div className="h-full bg-indigo-500 transition-all duration-200 pointer-events-none" style={{width: `${progress}%`}}></div>
                    </div>
                </div>
                
                <div className="flex items-center gap-1.5 shrink-0 dir-ltr ml-1">
                    {playlist.length > 1 && (
                        <button onClick={handlePrev} className="p-1.5 rounded-full hover:bg-white/20 text-white transition-colors" title="السابق">
                            <SkipBack size={16} fill="currentColor" />
                        </button>
                    )}
                    <button onClick={togglePlay} className="w-10 h-10 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-white transition-all active:scale-95 border border-white/10 backdrop-blur-md">
                        {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
                    </button>
                    {playlist.length > 1 && (
                        <button onClick={handleNext} className="p-1.5 rounded-full hover:bg-white/20 text-white transition-colors" title="التالي">
                            <SkipForward size={16} fill="currentColor" />
                        </button>
                    )}
                </div>
            </div>
            
            {isYouTube && <div id="yt-player-container" className="hidden"></div>}
            <style>{`@keyframes marquee { 0% { transform: translateX(100%); } 100% { transform: translateX(-100%); } } .animate-marquee { animation: marquee 10s linear infinite; }`}</style>
        </div>
    );
};

const PWAInstallerModal = ({ isOpen, onClose, isDarkMode, accentColor, memoryData, installPromptEvent }) => {
    const [appName, setAppName] = useState(memoryData?.recipientName || 'SecretPage');
    const [tempIconUrl, setTempIconUrl] = useState(null);
    const [iconPos, setIconPos] = useState({ x: 50, y: 50 });
    const [isGenerating, setIsGenerating] = useState(false);
    const [installStep, setInstallStep] = useState(1);

    // متغيرات التحكم في اقتصاص الصورة (Drag)
    const [dragging, setDragging] = useState(false);
    const [last, setLast] = useState({x:0, y:0});

    if (!isOpen) return null;

    const startDrag = (clientX, clientY) => { setDragging(true); setLast({x: clientX, y: clientY}); };
    const moveDrag = (clientX, clientY) => {
        if(!dragging) return;
        const dx = clientX - last.x;
        const dy = clientY - last.y;
        setIconPos({
            x: Math.max(0, Math.min(100, iconPos.x - dx * 0.6)),
            y: Math.max(0, Math.min(100, iconPos.y - dy * 0.6))
        });
        setLast({x: clientX, y: clientY});
    };
    const stopDrag = () => setDragging(false);

    const handleIconChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) return alert("حجم الصورة كبير جداً (الحد الأقصى 5 ميجا)");
        setTempIconUrl(URL.createObjectURL(file));
        setIconPos({ x: 50, y: 50 });
    };

    const uploadCanvasToCloudinary = async (canvas) => {
        return new Promise((resolve, reject) => {
            canvas.toBlob(async (blob) => {
                const fd = new FormData();
                fd.append('file', blob);
                fd.append('upload_preset', CLOUDINARY_UPLOAD_PRESET); 
                try {
                    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/upload`, {
                        method: 'POST',
                        body: fd
                    });
                    const data = await res.json();
                    resolve(data.secure_url);
                } catch (e) {
                    reject(e);
                }
            }, 'image/jpeg', 0.9);
        });
    };

    const handleGenerateApp = async () => {
        if (!appName) return alert("اكتب اسم التطبيق أولاً");
        
        setIsGenerating(true);
        let finalIconUrl = (memoryData?.coverImage && memoryData?.coverType !== 'video') 
            ? getOptimizedUrl(memoryData.coverImage) 
            : 'https://cdn-icons-png.flaticon.com/512/833/833472.png';

        // إذا رفع المستخدم صورة جديدة، نطبق الاقتصاص ونرفعها
        if (tempIconUrl) {
            try {
                const img = new Image();
                img.src = tempIconUrl;
                await new Promise(res => { img.onload = res; });

                const canvas = document.createElement('canvas');
                canvas.width = 512;
                canvas.height = 512;
                const ctx = canvas.getContext('2d');

                // حساب أبعاد الاقتصاص بناءً على إحداثيات السحب
                const s = Math.max(512 / img.width, 512 / img.height);
                const sWidth = 512 / s;
                const sHeight = 512 / s;
                const sx = (iconPos.x / 100) * (img.width - sWidth);
                const sy = (iconPos.y / 100) * (img.height - sHeight);

                ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, 512, 512);

                finalIconUrl = await uploadCanvasToCloudinary(canvas);
            } catch (e) {
                console.error("Icon processing error:", e);
                alert("تعذر معالجة الأيقونة، سيتم استخدام صورة الغلاف.");
            }
        }

        // ✅ إضافة timestamp ليكون ID ورابط مختلف عشان ينزل أكتر من مرة
        const uniqueId = `secretpage-${Date.now()}`;
        const startUrl = `${window.location.origin}${window.location.pathname}?id=${memoryData?.id || ''}&installId=${uniqueId}`;

        // ✅ إضافة Scope وفصل المقاسات عشان الكمبيوتر يقرأه صح
        const manifest = {
            id: uniqueId,
            name: appName,
            short_name: appName,
            start_url: startUrl,
            scope: window.location.pathname,
            display: "standalone",
            background_color: isDarkMode ? "#050511" : "#fff0f5",
            theme_color: accentColor,
            icons: [
                { src: finalIconUrl, sizes: "192x192", type: "image/png", purpose: "any maskable" },
                { src: finalIconUrl, sizes: "512x512", type: "image/png", purpose: "any maskable" }
            ]
        };

        const stringManifest = JSON.stringify(manifest);
        const blob = new Blob([stringManifest], {type: 'application/manifest+json'});
        const manifestURL = URL.createObjectURL(blob);

        let oldLink = document.querySelector('link[rel="manifest"]');
        if (oldLink) oldLink.parentNode.removeChild(oldLink);

        const link = document.createElement('link');
        link.rel = 'manifest';
        link.href = manifestURL;
        document.head.appendChild(link);

        let oldAppleIcon = document.querySelector('link[rel="apple-touch-icon"]');
        if (oldAppleIcon) oldAppleIcon.parentNode.removeChild(oldAppleIcon);
        const appleIconLink = document.createElement('link');
        appleIconLink.rel = 'apple-touch-icon';
        appleIconLink.href = finalIconUrl;
        document.head.appendChild(appleIconLink);

        // Service Worker وهمي لمتصفح الكمبيوتر
        if ('serviceWorker' in navigator) {
            try {
                const swCode = `self.addEventListener('fetch', function(e) {});`;
                const swBlob = new Blob([swCode], { type: 'application/javascript' });
                const swUrl = URL.createObjectURL(swBlob);
                navigator.serviceWorker.register(swUrl).catch(() => {});
            } catch (e) {}
        }

        setIsGenerating(false);
        setInstallStep(2);

        setTimeout(async () => {
            if (installPromptEvent) {
                try {
                    await installPromptEvent.prompt();
                    const { outcome } = await installPromptEvent.userChoice;
                    if (outcome === 'accepted') {
                        onClose(); 
                        return;
                    }
                } catch (err) {}
            }
        }, 500); 
    };

    const detectOS = () => {
        const ua = navigator.userAgent || navigator.vendor || window.opera;
        if (/android/i.test(ua)) return 'android';
        if (/iPad|iPhone|iPod/.test(ua) && !window.MSStream) return 'ios';
        return 'pc';
    };

    const os = detectOS();

    return (
        <div dir="rtl" className="fixed inset-0 z-[300] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/90 backdrop-blur-md transition-opacity"></div>
            <div className={`relative z-10 w-full max-w-md p-8 rounded-[2.5rem] shadow-2xl animate-modal-spring border ${isDarkMode ? 'bg-[#12121f] border-white/10 text-white' : 'bg-white border-gray-200 text-gray-900'}`}>
                
                {installStep === 1 ? (
                    <>
                        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-white/5">
                            <div className="w-14 h-14 rounded-full flex items-center justify-center border shrink-0" style={{ backgroundColor: `${accentColor}20`, color: accentColor, borderColor: `${accentColor}40` }}>
                                <Download size={28} className="animate-bounce"/>
                            </div>
                            <div>
                                <h3 className="text-xl font-black font-alexandria text-red-400 animate-pulse">تثبيت إجباري للتطبيق 📱</h3>
                                <p className="text-[10px] opacity-80 mt-1 leading-relaxed">لضمان عمل المحادثة والموسيقى بدون تقطيع من المتصفح، يرجى تثبيت الصفحة كتطبيق أولاً.</p>
                            </div>
                        </div>
                        
                        <div className="space-y-5">
                            <div>
                                <label className="text-[10px] font-black uppercase tracking-widest opacity-70 mb-2 block">اسم التطبيق (يمكنك تعديله)</label>
                                <input 
                                    type="text" value={appName} onChange={e=>setAppName(e.target.value)} 
                                    className="w-full bg-black/20 border border-white/10 p-4 rounded-xl text-sm font-bold outline-none focus:border-fuchsia-500 transition" 
                                    disabled={isGenerating}
                                />
                            </div>
                            
                            <div>
                                <label className="text-[10px] font-black uppercase tracking-widest opacity-70 mb-2 block">أيقونة التطبيق (مربعة بحواف دائرية)</label>
                                
                                {tempIconUrl ? (
                                    <div className="flex flex-col items-center p-4 border border-white/10 rounded-2xl bg-black/20">
                                        <p className="text-[10px] text-fuchsia-300 mb-3 font-bold flex items-center gap-1"><Move size={12}/> اسحب الصورة لضبط الأيقونة</p>
                                        <div 
                                            className="relative w-28 h-28 rounded-[1.2rem] overflow-hidden bg-black shadow-lg cursor-move touch-none border-2 border-fuchsia-500/50"
                                            onMouseDown={(e) => startDrag(e.clientX, e.clientY)}
                                            onMouseMove={(e) => moveDrag(e.clientX, e.clientY)}
                                            onMouseUp={stopDrag}
                                            onMouseLeave={stopDrag}
                                            onTouchStart={(e) => startDrag(e.touches[0].clientX, e.touches[0].clientY)}
                                            onTouchMove={(e) => moveDrag(e.touches[0].clientX, e.touches[0].clientY)}
                                            onTouchEnd={stopDrag}
                                        >
                                            <img src={tempIconUrl} className="w-full h-full object-cover pointer-events-none select-none transition-transform duration-75" style={{ objectPosition: `${iconPos.x}% ${iconPos.y}%` }} draggable={false} />
                                            <div className="absolute inset-0 shadow-[inset_0_0_20px_rgba(0,0,0,0.5)] pointer-events-none rounded-[1.2rem] border border-white/20"></div>
                                        </div>
                                        <label className="mt-4 text-[10px] bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg cursor-pointer font-bold transition">
                                            تغيير الصورة
                                            <input type="file" className="hidden" accept="image/*" onChange={handleIconChange} disabled={isGenerating} />
                                        </label>
                                    </div>
                                ) : (
                                    <label className={`flex items-center justify-center w-full p-4 border-2 border-dashed border-white/20 rounded-xl cursor-pointer transition-colors group ${isGenerating ? 'opacity-50' : 'hover:bg-white/5'}`}>
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 rounded-[1rem] bg-white/5 flex items-center justify-center text-gray-400 group-hover:text-fuchsia-400 shadow-inner border border-white/5"><ImageIcon size={20}/></div>
                                            <span className="text-sm font-bold opacity-80 group-hover:text-white">اختر صورة من جهازك</span>
                                        </div>
                                        <input type="file" className="hidden" accept="image/*" onChange={handleIconChange} disabled={isGenerating} />
                                    </label>
                                )}
                            </div>
                            
                            <button onClick={handleGenerateApp} disabled={isGenerating} className="w-full py-4 mt-2 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95 text-white disabled:opacity-50 disabled:cursor-not-allowed" style={{ backgroundColor: accentColor }}>
                                {isGenerating ? <><Loader2 size={20} className="animate-spin"/> جاري تجهيز التطبيق...</> : <><CheckCircle size={20}/> تأكيد وإنشاء التطبيق</>}
                            </button>
                            
                            <button onClick={onClose} disabled={isGenerating} className="w-full text-center text-[10px] font-bold opacity-40 hover:opacity-100 transition-opacity mt-4 block text-gray-400 disabled:opacity-20">
                                تخطي والدخول من المتصفح (قد تواجه بطء)
                            </button>
                        </div>
                    </>
                ) : (
                    <div className="text-center animate-fade-in">
                        <div className="w-20 h-20 mx-auto rounded-full flex items-center justify-center mb-6 animate-bounce-slow" style={{ backgroundColor: `${accentColor}20`, color: accentColor }}>
                            <Download size={40}/>
                        </div>
                        <h3 className="text-2xl font-black font-alexandria mb-4">التطبيق جاهز للتحميل! 🎉</h3>
                        
                        <div className="bg-black/20 p-5 rounded-2xl border border-white/5 text-sm leading-relaxed mb-6 text-right">
                            {os === 'ios' ? (
                                <>
                                    <p className="font-bold mb-2 text-fuchsia-400">لمستخدمي الآيفون (iOS):</p>
                                    <ol className="list-decimal list-inside space-y-2 opacity-90">
                                        <li>اضغط على زر المشاركة (Share) <span className="inline-block p-1 bg-white/10 rounded"><UploadCloud size={14}/></span> في متصفح سفاري أسفل الشاشة.</li>
                                        <li>انزل لتحت واختار <b>"Add to Home Screen"</b> أو <b>"إضافة للشاشة الرئيسية"</b>.</li>
                                        <li>اضغط <b>Add (إضافة)</b> فوق على اليمين.</li>
                                    </ol>
                                </>
                            ) : os === 'android' ? (
                                <>
                                    <p className="font-bold mb-2 text-fuchsia-400">لمستخدمي أندرويد (Android):</p>
                                    <ol className="list-decimal list-inside space-y-2 opacity-90">
                                        <li>اضغط على <b>الثلاث نقط</b> (القائمة) في المتصفح فوق على اليمين/الشمال.</li>
                                        <li>اختار <b>"Add to Home screen"</b> أو <b>"Install app"</b>.</li>
                                        <li>اضغط <b>تثبيت (Install)</b>.</li>
                                    </ol>
                                </>
                            ) : (
                                <>
                                    <p className="font-bold mb-2 text-fuchsia-400">لمستخدمي الكمبيوتر (PC):</p>
                                    <ol className="list-decimal list-inside space-y-2 opacity-90">
                                        <li>بص فوق في شريط العنوان (URL bar) على اليمين.</li>
                                        <li>هتلاقي أيقونة تحميل <span className="inline-block p-1 bg-white/10 rounded"><Download size={14}/></span> اضغط عليها.</li>
                                        <li>اختار <b>تثبيت (Install)</b>.</li>
                                    </ol>
                                </>
                            )}
                        </div>
                        <button onClick={onClose} className="w-full py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold transition">تم التثبيت بنجاح، إغلاق النافذة 👍</button>
                    </div>
                )}
            </div>
        </div>
    );
};

const MemoryView = ({ data, vaultSession = null, isDarkMode, onEditClick, onQuizComplete }) => {
  const [showSecret, setShowSecret] = useState(false);
  const [showEditAuth, setShowEditAuth] = useState(false);
  const [editPassInput, setEditPassInput] = useState('');
  const [editPassError, setEditPassError] = useState(false);
  const [editAuthChecking, setEditAuthChecking] = useState(false);
  const [editAuthMsg, setEditAuthMsg] = useState('');
  const [showInsideQuiz, setShowInsideQuiz] = useState(false); 
  const [showPWA, setShowPWA] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  
  // 🔔 متغيرات حالة الإشعارات
  const [activeNotification, setActiveNotification] = useState(null);
  const notificationIndexRef = useRef(0);

  // --- إضافة معرّف الجهاز للتبع (لإشعارات الدخول) ---
  const [deviceId] = useState(() => {
      try {
          let id = localStorage.getItem('secret_chat_device_id');
          if (!id) {
              id = 'dev_' + Date.now().toString(36) + Math.random().toString(36).substr(2);
              localStorage.setItem('secret_chat_device_id', id);
          }
          return id;
      } catch(e) {
          return 'dev_' + Date.now().toString(36);
      }
  });

  // ✅ التحقق إذا كان الموقع يعمل كتطبيق مثبت 
  // ❌ وتم إزالة كود توليد المانيفست من هنا لمنع ظهور الأيقونة مبكراً
  useEffect(() => {
      const isApp = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
      setIsStandalone(isApp);
      
      // كإجراء احترازي، إزالة أي مانيفست موجود مسبقاً في الصفحة عند تحميلها
      if (!isApp) {
          let oldLink = document.querySelector('link[rel="manifest"]');
          if (oldLink) oldLink.parentNode.removeChild(oldLink);
      }
  }, [data.allowAppInstall]);

  // ✅ التقاط حدث التثبيت الأصلي من المتصفح والاحتفاظ به
  const [installPromptEvent, setInstallPromptEvent] = useState(null);
  useEffect(() => {
      const handler = (e) => {
          e.preventDefault(); 
          setInstallPromptEvent(e); 
      };
      window.addEventListener('beforeinstallprompt', handler);
      return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);
  
  const accentColor = data.themeColors?.accent || '#f472b6'; 
  
  const defaultOrder = ['countdown', 'timeline', 'marquees', 'cards', 'gallery', 'quiz'];
  const renderOrder = data.sectionOrder?.length ? data.sectionOrder : defaultOrder;
  
  const finalOrder = [...renderOrder];
  if (data.quiz?.length > 0 && !finalOrder.includes('quiz')) {
      finalOrder.push('quiz');
  }

  const handleEditAuthSubmit = async (e) => {
      e.preventDefault();
      setEditAuthMsg('');
      const cleanInput = editPassInput.trim();
      if (!cleanInput || editAuthChecking) return;

      const bucket = `edit_${data.id}`;
      const rl = checkRateLimit(bucket, 5, 60);
      if (!rl.allowed) {
          setEditPassError(true);
          setEditAuthMsg(`تم إيقاف المحاولات مؤقتاً. انتظر ${rl.remainingSeconds} ثانية.`);
          setTimeout(() => setEditPassError(false), 800);
          return;
      }

      if (data.securityVersion === 2 && data.editSalt) {
          setEditAuthChecking(true);
          try {
              const editMat = await derivePasswordMaterial(cleanInput, data.editSalt, data.id, 'edit');
              const editSnap = await getDoc(doc(db, 'memories', data.id, 'edit_vault', editMat.vaultId));
              if (editSnap.exists() && editSnap.data()?.wrapped) {
                  const unlocked = await decryptJson(editSnap.data().wrapped, editMat.kek);
                  const dekKey = await importAesKeyFromBase64(unlocked.dek);
                  resetRateLimit(bucket);
                  setShowEditAuth(false);
                  setEditPassInput('');
                  setEditAuthChecking(false);
                  onEditClick({
                      securityVersion: 2,
                      viewVaultId: unlocked.viewVaultId,
                      editVaultId: editMat.vaultId,
                      dekKey,
                      dekB64: unlocked.dek,
                      editToken: unlocked.editToken,
                      currentPassword: unlocked.password || '',
                      currentEditPassword: unlocked.editPassword || cleanInput,
                  });
                  return;
              }
          } catch {}
          const after = recordFailedAttempt(bucket, 5, 60);
          setEditPassError(true);
          setEditAuthMsg(!after.allowed ? `محاولات خاطئة متكررة. انتظر ${after.remainingSeconds} ثانية.` : 'كلمة مرور التعديل غير صحيحة.');
          setTimeout(() => setEditPassError(false), 800);
          setEditAuthChecking(false);
          return;
      }

      if (cleanInput === data.editPassword) {
          resetRateLimit(bucket);
          setShowEditAuth(false);
          setEditPassInput('');
          onEditClick();
      } else {
          const after = recordFailedAttempt(bucket, 5, 60);
          setEditPassError(true);
          setEditAuthMsg(!after.allowed ? `محاولات خاطئة متكررة. انتظر ${after.remainingSeconds} ثانية.` : 'كلمة مرور التعديل غير صحيحة.');
          setTimeout(() => setEditPassError(false), 800);
      }
  };

  // 🔔 محرك الإشعارات التلقائية
  useEffect(() => {
      const notifs = data.notifications || [];
      if (notifs.length === 0) return;

      const startTimer = setTimeout(() => {
          const interval = setInterval(() => {
              if (notificationIndexRef.current < notifs.length) {
                  const msgObj = notifs[notificationIndexRef.current];
                  
                  playSoftNotificationChime();
                  
                  setActiveNotification(msgObj.text);
                  
                  setTimeout(() => {
                      setActiveNotification(null);
                  }, 5000);
                  
                  notificationIndexRef.current += 1;
              } else {
                  clearInterval(interval);
              }
          }, 20000); 

          return () => clearInterval(interval);
      }, 5000);

      return () => clearTimeout(startTimer);
  }, [data.notifications]);

  // --- 🚀 نظام إشعارات الموبايل/المتصفح (عند دخول الطرف الآخر) ---
  const knownActiveUsers = useRef({});

  useEffect(() => {
      if (!data.id || !db) return;

      // 1. طلب تصريح الإشعارات من المتصفح عند فتح الصفحة (لإرسال إشعار للنظام)
      if ("Notification" in window && Notification.permission !== "granted" && Notification.permission !== "denied") {
          Notification.requestPermission().catch(e => console.error(e));
      }

      const presenceDocRef =
          data.securityVersion === 2 && vaultSession?.viewVaultId
              ? doc(db, 'memories', data.id, 'vault', vaultSession.viewVaultId, 'live', 'state')
              : doc(db, 'memories', data.id);

      // 2. تحديث التواجد بشكل موفر لكوتا Firestore (كل 60 ثانية وفقط عندما تكون الصفحة ظاهرة)
      const updatePagePresence = async () => {
          if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
          try {
              const currentName = localStorage.getItem(`secret_chat_name_${data.id}`) || '';
              await updateDoc(presenceDocRef, {
                  [`pagePresence.${deviceId}`]: {
                      time: Date.now(),
                      name: currentName
                  }
              });
          } catch(e) { console.error("Presence update error", e); }
      };

      updatePagePresence(); // تحديث فوري
      const presenceInterval = setInterval(updatePagePresence, 60000);

      // 3. مراقبة دخول الطرف الآخر لإرسال الإشعار
      const unsubscribe = onSnapshot(presenceDocRef, (snap) => {
          if (snap.exists()) {
              const memoryData = snap.data();
              const presence = memoryData.pagePresence || {};
              
              const now = Date.now();
              const currentActive = {};
              
              for (const [id, info] of Object.entries(presence)) {
                  // إذا كان متصلاً خلال آخر 90 ثانية
                  if (now - info.time < 90000) { 
                      currentActive[id] = true;

                      // إذا كان شخص آخر، واسمه مسجل، ولم يكن متصلاً من قبل (دخول جديد للصفحة)
                      if (id !== deviceId && info.name && !knownActiveUsers.current[id]) {
                          // إرسال الإشعار لمتصفح الهاتف/الكمبيوتر
                          if ("Notification" in window && Notification.permission === "granted") {
                              new Notification("Secret Page ✨", {
                                  body: `${info.name} داخل عالمكم الخاص الآن ❤️`,
                                  icon: "https://cdn-icons-png.flaticon.com/512/833/833472.png" 
                              });
                          }
                      }
                  }
              }
              
              knownActiveUsers.current = currentActive;
          }
      });

      return () => {
          clearInterval(presenceInterval);
          unsubscribe();
      };
  }, [data.id, deviceId]);

  const renderSection = (sectionName) => {
      switch (sectionName) {
          case 'countdown':
              if (!(data.timers?.length > 0 || data.targetDate)) return null;
              return (
                  <section key="countdown" className="space-y-8">
                      {data.sectionTitles?.countdown && (
                          <ScrollReveal>
                              <h2 className={`text-center text-3xl font-bold font-alexandria mb-6 mx-auto max-w-[90%] break-words ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                  {data.sectionTitles.countdown}
                              </h2>
                          </ScrollReveal>
                      )}
                      
                      {data.timers?.length > 0 ? (
                          data.timers.map((timer, i) => (
                              <ScrollReveal key={timer.id || i} delay={i * 100}>
                                  <CountdownTimer targetDate={timer.date} isDarkMode={isDarkMode} label={timer.label} accentColor={accentColor} />
                              </ScrollReveal>
                          ))
                      ) : (
                          data.targetDate && (
                              <ScrollReveal>
                                  <CountdownTimer targetDate={data.targetDate} isDarkMode={isDarkMode} label={data.timerLabel} accentColor={accentColor} />
                              </ScrollReveal>
                          )
                      )}
                  </section>
              );
              
          case 'timeline':
              if (!(data.timeline?.length > 0)) return null;
              return (
                  <section key="timeline" className="space-y-12 relative">
                      {data.sectionTitles?.timeline && (
                          <ScrollReveal>
                              <h2 className={`text-center text-3xl font-bold font-alexandria mb-12 mx-auto max-w-[90%] break-words ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                  {data.sectionTitles.timeline}
                              </h2>
                          </ScrollReveal>
                      )}
                      
                      <div className="relative flex flex-col items-center">
                          <div className="absolute top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-white/20 to-transparent"></div>
                          
                          {data.timeline.map((item, i) => (
                              <ScrollReveal key={item.id || i} delay={i * 150} className="w-full">
                                  <div className="relative flex flex-col items-center mb-12 w-full group">
                                      <div className={`w-full max-w-sm border p-6 rounded-[2rem] backdrop-blur-xl shadow-lg text-center transform group-hover:-translate-y-2 transition-all duration-500 z-10 mb-5 ${isDarkMode ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-white/80 border-white/40 hover:bg-white'}`} style={{boxShadow: `inset 0 0 20px rgba(255,255,255,0.02)`}}>
                                          <h4 className={`font-bold text-xl md:text-2xl leading-relaxed drop-shadow-md ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{item.title}</h4>
                                      </div>

                                      <div className="z-10 relative">
                                          <div className="absolute inset-0 rounded-full blur-md opacity-50 group-hover:opacity-100 transition-opacity duration-500" style={{backgroundColor: accentColor}}></div>
                                          <div className="relative bg-[#0F0F1A] border border-white/10 px-6 py-2 rounded-full flex items-center gap-2 shadow-xl transform group-hover:scale-110 transition-all duration-500" style={{boxShadow: `0 0 20px ${accentColor}40`}}>
                                              <Calendar size={16} style={{ color: accentColor }} className="animate-pulse" /> 
                                              <span className="text-sm font-bold text-white tracking-wide">{item.date}</span>
                                          </div>
                                      </div>
                                  </div>
                              </ScrollReveal>
                          ))}
                      </div>
                  </section>
              );

          case 'marquees':
              if (!(data.marquees?.length > 0)) return null;
              return (
                  <ScrollReveal key="marquees">
                      <section className="relative -mx-4 space-y-4 px-4">
                          {data.sectionTitles?.marquees && <h3 className={`text-center text-xl font-bold font-alexandria mb-6 opacity-80 mx-auto max-w-[90%] break-words ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{data.sectionTitles.marquees}</h3>}
                          {data.marquees.map((m, i) => {
                              const Icon = ICON_LIBRARY[m.icon] || Heart;
                              return (
                                  <div key={i} className={`py-5 rounded-2xl backdrop-blur-md border shadow-lg flex justify-center items-center ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/60 border-white/40'}`}>
                                      <div className={`animate-soft-pulse flex items-center gap-3 font-bold text-xl md:text-2xl drop-shadow-[0_0_10px_rgba(255,255,255,0.6)] ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                                          <Icon size={28} style={{color: accentColor}} className="drop-shadow-lg" /><span className="tracking-wide text-center">{m.text}</span><Icon size={28} style={{color: accentColor}} className="drop-shadow-lg" />
                                      </div>
                                  </div>
                              );
                          })}
                      </section>
                  </ScrollReveal>
              );

          case 'cards':
              if (!(data.flipCards?.length > 0)) return null;
              return (
                  <section key="cards">
                      <ScrollReveal><h2 className={`text-center text-3xl font-bold font-alexandria mb-10 mx-auto max-w-[90%] break-words ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{data.sectionTitles?.cards || 'رسائل ليكِ ❤️'}</h2></ScrollReveal>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          {data.flipCards.map((card, i) => (
                              <ScrollReveal key={i} delay={i * 100}>
                                  <FlipCard iconName={card.icon} message={card.message} hint={card.hint} accentColor={accentColor} />
                              </ScrollReveal>
                          ))}
                      </div>
                  </section>
              );

          case 'gallery':
              if (!(data.photos?.length > 0)) return null;
              return (
                  <section key="gallery">
                      <ScrollReveal><h2 className={`text-center text-3xl font-bold font-alexandria mb-10 mx-auto max-w-[90%] break-words ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{data.sectionTitles?.gallery || 'أجمل الذكريات 📸'}</h2></ScrollReveal>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {data.photos.map((photo, i) => (
                              <ScrollReveal key={i} delay={i * 150}>
                                  <div className={`border p-4 rounded-3xl group hover:-translate-y-2 transition duration-500 ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/60 border-white/40'}`}>
                                      <div className="aspect-[4/5] rounded-2xl overflow-hidden mb-4 relative">
                                          {photo.type === 'video' ? <AutoPlayVideo src={photo.img} className="w-full h-full object-cover" /> : <img src={getOptimizedUrl(photo.img)} className="w-full h-full object-cover transition duration-700 group-hover:scale-110" style={{ objectPosition: photo.pos ? `${photo.pos.x}% ${photo.pos.y}%` : 'center' }} loading="lazy" />}
                                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition duration-300 flex items-end p-4">
                                              <p className="text-white text-sm">{photo.title}</p>
                                          </div>
                                      </div>
                                      <div className="text-center">
                                          <h3 className={`font-bold text-lg mb-1 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{photo.title}</h3>
                                          <p className={`text-sm opacity-60 leading-relaxed ${isDarkMode ? 'text-white' : 'text-gray-700'}`}>{photo.desc}</p>
                                      </div>
                                  </div>
                              </ScrollReveal>
                          ))}
                      </div>
                  </section>
              );
              
          case 'quiz':
              if (!(data.quiz?.length > 0)) return null;
              
              const hasAnswers = data.quiz.some(q => q.answer && q.answer.trim() !== '');
              const isInsidePageMode = data.quizMode === 'inside_page';
              
              return (
                  <section key="quiz" id="quiz-section" className="space-y-8 relative z-20">
                      <ScrollReveal>
                          <h2 className={`text-center text-3xl font-bold font-alexandria mb-4 mx-auto max-w-[90%] break-words ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                              {data.sectionTitles?.quiz || 'من القلب للقلب 💬'}
                          </h2>
                          {isInsidePageMode && (
                              <p className={`text-center text-sm opacity-80 max-w-lg mx-auto mb-8 leading-relaxed ${isDarkMode ? 'text-white' : 'text-gray-700'}`}>
                                  {data.quizSectionText || 'عندنا شوية أسئلة محتاجين إجابتها من قلبك.. جاهز؟'}
                              </p>
                          )}
                      </ScrollReveal>
                      
                      {(isInsidePageMode || hasAnswers) && (
                          <div className="text-center mb-10">
                              <button onClick={() => setShowInsideQuiz(true)} className="px-8 py-4 rounded-full font-bold text-white shadow-xl transition-all active:scale-95 flex items-center gap-3 mx-auto hover:-translate-y-1 animate-bounce-slow" style={{ backgroundColor: accentColor, boxShadow: `0 10px 30px -10px ${accentColor}` }}>
                                  <Gamepad2 size={24} /> {hasAnswers ? 'إعادة الإجابة على الأسئلة ✏️' : (data.quizButtonText || 'ابدأ اللعبة 🎮')}
                              </button>
                          </div>
                      )}

                      {hasAnswers && (
                          <div className="max-w-2xl mx-auto space-y-5">
                              {data.quiz.filter(q => q.answer && q.answer.trim() !== '').map((q, i) => (
                                  <div key={q.id || i} className={`animate-fade-in p-6 rounded-[2rem] border backdrop-blur-md shadow-lg transition-transform hover:scale-[1.02] ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/60 border-gray-200'}`} style={{animationDelay: `${i * 100}ms`}}>
                                      <h4 className="text-lg font-bold mb-4 flex items-start gap-3" style={{ color: accentColor }}>
                                          <MessageCircle className="shrink-0 mt-1" size={22} />
                                          {q.question}
                                      </h4>
                                      <div className={`p-4 rounded-xl text-sm font-medium leading-relaxed whitespace-pre-line ${isDarkMode ? 'bg-black/30 text-gray-200 border border-white/5' : 'bg-gray-100 text-gray-800'}`}>
                                          {q.answer}
                                      </div>
                                  </div>
                              ))}
                          </div>
                      )}
                  </section>
              );

          default:
              return null;
      }
  };

  return (
    <div dir="rtl" className={`min-h-screen relative overflow-x-hidden pb-10 transition-colors duration-500 font-[Cairo] ${isDarkMode ? 'bg-[#050511] text-white' : 'bg-[#fff5f7] text-gray-800'}`}>
      <DynamicBackground isDarkMode={isDarkMode} type={data.backgroundAnimation || 'classic'} customColors={data.themeColors} />
      
      {/* 🔔 استدعاء الإشعار السري */}
      <SecretNotificationPopup 
          notification={activeNotification} 
          isVisible={!!activeNotification} 
          accentColor={accentColor} 
          isDarkMode={isDarkMode} 
      />

      {/* 💬 استدعاء الشات السري (إذا كان مفعلاً من الإدمن) */}
      {data.allowChat && (
          <ChatWidget 
              memoryData={data} 
              memoryId={data.id} 
              vaultSession={vaultSession}
              isDarkMode={isDarkMode} 
              themeColors={data.themeColors} 
          />
      )}

      {/* MusicPlayer is mounted persistently in App.jsx so audio starts immediately on unlock without restarting */}

      {/* 🎮 زر الدخول لصالة الألعاب (يظهر فقط إذا كانت الميزة مفعلة للعميل) */}
      {data.allowGames && (
          <button 
              onClick={() => {
                  markMemoryUnlockedInSession(data.id);
                  window.open(`games.html?id=${encodeURIComponent(data.id)}`, '_blank', 'noopener,noreferrer');
              }}
              className="fixed top-24 left-6 z-[90] w-12 h-12 bg-black/40 hover:bg-yellow-500 text-yellow-400 hover:text-white backdrop-blur-md border border-white/10 rounded-full shadow-[0_4px_15px_rgba(0,0,0,0.3)] hover:scale-105 transition-all flex items-center justify-center group animate-bounce-slow"
              title="صالة الألعاب التفاعلية 🎮"
          >
              <Dices size={22} className="group-hover:animate-spin" />
              <span className="absolute top-0 right-0 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-yellow-500"></span>
              </span>
          </button>
      )}

      {/* ✅ زر التثبيت كأيقونة عائمة شيك (يختفي لو التطبيق متثبت بالفعل) */}
      {data.allowAppInstall && !isStandalone && (
          <button 
              onClick={() => setShowPWA(true)}
              className="fixed bottom-24 md:bottom-10 left-6 z-[90] w-14 h-14 bg-black/40 hover:bg-black/60 text-white backdrop-blur-md border border-white/10 rounded-full shadow-[0_4px_15px_rgba(0,0,0,0.3)] hover:scale-105 transition-all flex items-center justify-center group"
              title="تثبيت التطبيق 📱"
          >
              <Download size={22} style={{ color: accentColor }} className="group-hover:-translate-y-1 transition-transform" />
              <span className="absolute top-0 right-0 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ backgroundColor: accentColor }}></span>
                  <span className="relative inline-flex rounded-full h-3 w-3" style={{ backgroundColor: accentColor }}></span>
              </span>
          </button>
      )}
      
      {(data.securityVersion === 2 ? data.hasEditPassword : data.editPassword) && (
          <button 
              onClick={() => { setEditAuthMsg(''); setShowEditAuth(true); }}
              className="fixed top-6 left-6 z-[90] w-12 h-12 bg-black/40 hover:bg-black/60 text-white backdrop-blur-md border border-white/10 rounded-full shadow-[0_4px_15px_rgba(0,0,0,0.3)] hover:scale-105 transition-all flex items-center justify-center"
              title="تعديل صفحتي"
          >
              <Edit3 size={20} className="text-indigo-400" />
          </button>
      )}

      {showEditAuth && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
              <div className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity" onClick={() => setShowEditAuth(false)}></div>
              <div className={`relative z-10 w-full max-w-sm p-8 rounded-[2.5rem] shadow-2xl animate-modal-spring border border-white/10 bg-[#0F0F1A] text-center`}>
                  <button onClick={() => setShowEditAuth(false)} className="absolute top-6 right-6 p-2 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-full transition"><X size={20}/></button>
                  
                  <div className="w-16 h-16 mx-auto bg-indigo-500/20 text-indigo-400 rounded-full flex items-center justify-center mb-4 shadow-[0_0_20px_rgba(99,102,241,0.2)]">
                      <Lock size={28} />
                  </div>
                  <h3 className="text-xl font-bold font-alexandria mb-2 text-white">صلاحية التعديل</h3>
                  <p className="text-xs opacity-60 mb-4 text-gray-300">أدخل الرمز السري الخاص بك لتتمكن من تعديل محتوى الصفحة.</p>
                  {editAuthMsg && (
                      <div className="mb-4 p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-bold">
                          {editAuthMsg}
                      </div>
                  )}
                  <form onSubmit={handleEditAuthSubmit} autoComplete="off">
                      <input 
                          type="password" 
                          value={editPassInput} 
                          onChange={(e) => setEditPassInput(e.target.value)} 
                          disabled={editAuthChecking}
                          className={`w-full p-4 text-center text-xl font-bold tracking-[0.5em] rounded-xl border outline-none transition-all mb-4 bg-black/40 text-white ${editPassError ? 'border-red-500 animate-shake' : 'border-white/10 focus:border-indigo-500'}`} 
                          placeholder="****" 
                          autoFocus
                      />
                      <button type="submit" disabled={editAuthChecking} className="w-full py-4 mt-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-900/20 transition-all active:scale-95 disabled:opacity-50">
                          {editAuthChecking ? <><Loader2 size={18} className="animate-spin"/> جاري التحقق...</> : 'تأكيد الدخول'}
                      </button>
                  </form>
              </div>
          </div>
      )}

      <header className="relative h-[80vh] flex items-center justify-center overflow-hidden">
        {sanitizeMediaUrl(data.coverImage) ? (data.coverType === 'video' ? <><div className={`absolute inset-0 bg-gradient-to-b z-10 ${isDarkMode ? 'from-black/30 via-[#050511]/60 to-[#050511]' : 'from-white/10 via-[#fff5f7]/60 to-[#fff5f7]'}`}></div><video src={sanitizeMediaUrl(data.coverImage)} className="absolute inset-0 w-full h-full object-cover opacity-80" autoPlay muted loop playsInline /></> : <><div className={`absolute inset-0 bg-gradient-to-b z-10 ${isDarkMode ? 'from-black/30 via-[#050511]/60 to-[#050511]' : 'from-white/10 via-[#fff5f7]/60 to-[#fff5f7]'}`}></div><img src={sanitizeMediaUrl(data.coverImage)} className="absolute inset-0 w-full h-full object-cover opacity-80" alt="Cover" /></>) : <div className={`absolute inset-0 bg-gradient-to-br ${isDarkMode ? 'from-indigo-900 to-purple-900' : 'from-indigo-200 to-purple-300'}`}></div>}
        <div className={`absolute inset-0 bg-gradient-to-t via-transparent to-transparent z-10 ${isDarkMode ? 'from-[#050511]' : 'from-[#fff5f7]'}`}></div>
        <div className="relative z-20 text-center px-4 max-w-2xl mt-20">
           {data.eventTitle && <div className={`inline-block px-4 py-2 rounded-full backdrop-blur-md mb-6 border font-bold animate-fade-in shadow-lg ${isDarkMode ? 'text-white/90 border-white/20' : 'text-gray-900 bg-white/50 border-white/40'}`}>✨ {data.eventTitle}</div>}
           <h1 className={`text-5xl md:text-7xl font-black mb-6 font-alexandria drop-shadow-lg animate-slide-up tracking-wide ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{data.recipientName}</h1>
           <p className={`text-xl md:text-2xl font-medium mb-8 animate-slide-up drop-shadow-md leading-relaxed ${isDarkMode ? 'text-white/90' : 'text-gray-800'}`} style={{animationDelay: '100ms'}}>{data.mainMessage}</p>
        </div>
      </header>
      
      <main className="container mx-auto px-4 relative z-20 space-y-24 -mt-10">
        
        {finalOrder.map(section => renderSection(section))}

        <footer className="pt-20 pb-32 text-center relative">
            {/* ✅ إخفاء زر التحميل اللي في الفوتر لو إحنا جوا التطبيق المثبت */}
            {data.allowAppInstall && !isStandalone && (
                <ScrollReveal>
                    <div className="mb-6 text-center relative z-20">
                        <button 
                            onClick={() => setShowPWA(true)}
                            className={`group relative inline-flex items-center gap-3 px-8 py-3 rounded-full border shadow-lg hover:scale-105 transition-all duration-300 ${isDarkMode ? 'bg-fuchsia-600/20 border-fuchsia-500/30 text-fuchsia-400 hover:bg-fuchsia-600 hover:text-white' : 'bg-fuchsia-100 border-fuchsia-300 text-fuchsia-600 hover:bg-fuchsia-500 hover:text-white'}`}
                        >
                            <span className="relative z-10 flex items-center gap-2 font-bold tracking-wide">
                                <MonitorPlay size={20} className="transition-colors" /> 
                                تحميل كتطبيق للموبايل 📱
                            </span>
                            <div className="absolute inset-0 rounded-full bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500 animate-pulse pointer-events-none"></div>
                        </button>
                    </div>
                </ScrollReveal>
            )}

            {data.secretMessage && (
                <>
                    <ScrollReveal>
                        <div className="mb-10 text-center relative z-20">
                             <button 
                                onClick={() => setShowSecret(true)}
                                className={`group relative inline-flex items-center gap-3 px-8 py-4 rounded-full border backdrop-blur-xl shadow-lg hover:scale-105 transition-all duration-300 animate-bounce-slow ${isDarkMode ? 'bg-white/5 border-white/20 text-white hover:shadow-[0_0_30px_rgba(255,255,255,0.2)]' : 'bg-white/60 border-white/40 text-gray-900 hover:shadow-[0_0_30px_rgba(0,0,0,0.1)]'}`}
                            >
                                <span className="relative z-10 flex items-center gap-2 font-bold tracking-wide">
                                    <Lock size={20} style={{ color: accentColor }} className="transition-colors" /> 
                                    {data.secretButtonLabel || "رسالة سرية 🔒"}
                                </span>
                                <div className="absolute inset-0 rounded-full bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition duration-500"></div>
                             </button>
                        </div>
                    </ScrollReveal>
                    <SecretModal isOpen={showSecret} onClose={() => setShowSecret(false)} message={data.secretMessage} title={data.secretModalTitle} isDarkMode={isDarkMode} accentColor={accentColor} />
                </>
            )}
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-[10px] font-black opacity-40 uppercase tracking-widest font-mono ${isDarkMode ? 'text-white' : 'text-gray-900'}`}><Heart size={12} className="text-red-500 fill-current" /> Designed with love by {data.senderName}</div>
        </footer>
      </main>

      {/* ✅ إظهار لعبة الأسئلة كنافذة منبثقة من داخل الصفحة */}
      {showInsideQuiz && (
          <QuizGame 
              quiz={data.quiz} 
              fullQuiz={data.quiz}
              memoryId={data.id}
              introMessage={data.quizIntroMessage}
              animationType={data.backgroundAnimation}
              onComplete={async (updatedFullQuiz) => {
                  // تحديث الحالة محلياً فوراً لعدم إظهار شاشة تحميل وتجربة سلسة
                  setShowInsideQuiz(false);
                  if(onQuizComplete) onQuizComplete(updatedFullQuiz);
                  setTimeout(() => document.getElementById('quiz-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
              }} 
              onClose={() => setShowInsideQuiz(false)}
              isDarkMode={isDarkMode} 
              themeColors={data.themeColors} 
          />
      )}

      {showPWA && (
          <PWAInstallerModal isOpen={showPWA} onClose={()=>setShowPWA(false)} isDarkMode={isDarkMode} accentColor={accentColor} memoryData={data} installPromptEvent={installPromptEvent} />
      )}
    </div>
  );
};

export { PasswordWall, QuizGame, MusicPlayer };
export default MemoryView;
