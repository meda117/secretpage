import React, { useState, useEffect, useMemo, useRef, Suspense, lazy } from 'react';
import { collection, getDoc, doc, serverTimestamp, updateDoc, setDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { Heart, Music, Image as ImageIcon, Calendar, Lock, X, Play, Pause, SkipForward, SkipBack, ListMusic, Sparkles, Link as LinkIcon, Trash2, Plus, Users, Eye, Copy, LayoutDashboard, LogOut, Globe, Star, Gift, Sun, Moon, Rocket, LayoutList, Gem, Home, MessageCircle, Send, Cake, HeartHandshake, Zap, Award, Lightbulb, Smile, Camera, Infinity, Flame, Bird, Anchor, Coffee, Crown, Key, MapPin, Shield, CheckCircle, Check, CheckCheck, RefreshCw, ChevronRight, ChevronLeft, ChevronUp, ChevronDown, ListOrdered, Milestone, Edit3, Type, UploadCloud, MonitorPlay, Video as VideoIcon, AlertCircle, Loader2, FileAudio, Wifi, WifiOff, Info, Clock, Palette, Quote, Disc, Film, MailOpen, XCircle, TrendingUp, Phone, User, Activity, Gamepad2, Menu, BarChart3, Settings, BellRing, MessageSquare, PhoneCall, Move, Mic, Square, Smartphone, Laptop, Download, Dices } from 'lucide-react';

import { db, auth } from '../config/firebase.js';
import { CLOUDINARY_CLOUD_NAME, CLOUDINARY_UPLOAD_PRESET, getOptimizedUrl, ICON_LIBRARY, ANIMATION_TYPES, PREDEFINED_THEMES } from '../utils/helpers.js';
import { AnimatedCounter, DynamicBackground, LoadingScreen, AutoPlayVideo, ScrollReveal, CustomFileUpload } from '../components/SharedUI.jsx';
import {
  buildEncryptedMemoryBundle,
  splitMemoryPayload,
  encryptJson,
  generateStrongPassword,
  validateUploadFile,
  derivePasswordMaterial,
  generateRandomHex,
  sha256Hex,
} from '../utils/security.js';

// Component for adjusting image visible part natively
const ImagePositioner = ({ src, pos, setPos, type }) => {
    const [dragging, setDragging] = useState(false);
    const [last, setLast] = useState({x:0, y:0});

    const startDrag = (clientX, clientY) => {
        setDragging(true);
        setLast({x: clientX, y: clientY});
    };
    const moveDrag = (clientX, clientY) => {
        if(!dragging) return;
        const dx = clientX - last.x;
        const dy = clientY - last.y;
        setPos({
            x: Math.max(0, Math.min(100, pos.x - dx * 0.6)),
            y: Math.max(0, Math.min(100, pos.y - dy * 0.6))
        });
        setLast({x: clientX, y: clientY});
    };
    const stopDrag = () => setDragging(false);

    if (type === 'video') {
        return (
            <div className="relative w-40 md:w-64 aspect-[4/5] rounded-xl overflow-hidden bg-black shadow-lg mx-auto border-2 border-blue-500/30">
                <video src={src} className="w-full h-full object-cover" muted autoPlay loop playsInline />
            </div>
        );
    }

    return (
        <div className="text-center w-full flex flex-col items-center">
            <p className="text-xs text-blue-300 mb-3 font-bold flex items-center gap-2 bg-blue-500/10 px-4 py-2 rounded-full border border-blue-500/20">
                <Move size={14}/> اسحب الصورة لتحديد الجزء الظاهر (تعمل باللمس)
            </p>
            <div 
                className="relative w-full max-w-[280px] md:max-w-xs aspect-[4/5] rounded-2xl overflow-hidden bg-black shadow-[0_10px_30px_rgba(0,0,0,0.5)] border-2 border-blue-500/50 cursor-move touch-none group mx-auto"
                onMouseDown={(e) => startDrag(e.clientX, e.clientY)}
                onMouseMove={(e) => moveDrag(e.clientX, e.clientY)}
                onMouseUp={stopDrag}
                onMouseLeave={stopDrag}
                onTouchStart={(e) => startDrag(e.touches[0].clientX, e.touches[0].clientY)}
                onTouchMove={(e) => moveDrag(e.touches[0].clientX, e.touches[0].clientY)}
                onTouchEnd={stopDrag}
            >
                <img src={getOptimizedUrl(src)} className="w-full h-full object-cover pointer-events-none select-none transition-transform duration-75" style={{ objectPosition: `${pos?.x || 50}% ${pos?.y || 50}%` }} draggable={false} />
                <div className="absolute inset-0 shadow-[inset_0_0_30px_rgba(0,0,0,0.4)] pointer-events-none"></div>
                
                {/* Visual Grid for Cropping Guide */}
                <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-30 group-hover:opacity-50 transition-opacity">
                    <div className="border-b border-r border-white"></div>
                    <div className="border-b border-r border-white"></div>
                    <div className="border-b border-white"></div>
                    <div className="border-b border-r border-white"></div>
                    <div className="border-b border-r border-white"></div>
                    <div className="border-b border-white"></div>
                    <div className="border-r border-white"></div>
                    <div className="border-r border-white"></div>
                    <div></div>
                </div>
            </div>
        </div>
    );
};

const MemoryEditor = ({ onCancel, onSave, isDarkMode, initialData, isClientMode = false, existingMemoryId, vaultSession = null }) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({ 
      recipientName: '', senderName: '', memoryTitle: '', eventTitle: '', password: '', editPassword: '', 
      timers: [], 
      timeline: [], 
      quiz: [], 
      notifications: [],
      quizMode: 'before_page', 
      allowChat: false,
      allowVoiceCall: false,
      allowAppInstall: false,
      allowGames: false,
      quizIntroMessage: '', 
      quizSectionText: '',
      quizButtonText: '',
      sectionOrder: ['countdown', 'timeline', 'marquees', 'cards', 'gallery', 'quiz'],
      targetDate: '', timerLabel: '', mainMessage: '', 
      loadingText: 'جاري التحميل ✨', 
      sectionTitles: { countdown: '', timeline: '', gallery: '', cards: '', marquees: '', quiz: '' }, 
      themeColors: { start: '', end: '', accent: '#f472b6' },
      playlist: [], // Playlist array instead of single song
      coverImage: '', coverType: 'image', 
      backgroundAnimation: 'classic',
      showInPortfolio: false, 
      portfolioTitle: '', 
      secretMessage: '', secretButtonLabel: '', secretModalTitle: '',
      photos: [], marquees: [], flipCards: [],
      loginTitle: '', loginPlaceholder: '', loginButtonText: '',
      loginDescription: '', loginIcon: 'Lock', loginImage: '',
      isArchived: false 
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadState, setUploadState] = useState({ type: null, progress: 0 }); 
  const [tempPhoto, setTempPhoto] = useState({ id: null, img: '', title: '', desc: '', type: 'image', pos: { x: 50, y: 50 } });
  const [tempMarquee, setTempMarquee] = useState({ text: '', icon: 'Heart' });
  const [tempFlip, setTempFlip] = useState({ message: '', icon: 'Star', hint: '' }); 
  const [tempTimer, setTempTimer] = useState({ label: '', date: '' }); 
  const [tempTimeline, setTempTimeline] = useState({ title: '', date: '' });
  const [tempQuiz, setTempQuiz] = useState({ question: '', answer: '' });
  const [tempNotification, setTempNotification] = useState('');
  const [tempSong, setTempSong] = useState({ id: null, url: '', title: '', image: '', type: 'link' });
  const [authState, setAuthState] = useState({ connected: false, user: null });

  const SECTION_NAMES = { countdown: 'العدادات الزمنية', timeline: 'التواريخ المهمة', marquees: 'الشريط المتحرك', cards: 'الكروت القلابة', gallery: 'معرض الصور', quiz: 'الأسئلة والإجابات' };

  useEffect(() => {
    if (initialData) {
        let loadedTimers = initialData.timers || [];
        if (initialData.targetDate && loadedTimers.length === 0) {
            loadedTimers = [{ id: Date.now(), label: initialData.timerLabel || '', date: initialData.targetDate }];
        }

        let loadedOrder = initialData.sectionOrder?.length ? initialData.sectionOrder : ['countdown', 'timeline', 'marquees', 'cards', 'gallery', 'quiz'];
        if (initialData.quiz?.length > 0 && !loadedOrder.includes('quiz')) {
            loadedOrder.push('quiz');
        }

        let loadedPlaylist = initialData.playlist || [];
        if (loadedPlaylist.length === 0 && initialData.songUrl) {
            loadedPlaylist = [{
                id: Date.now(),
                url: initialData.songUrl,
                title: initialData.songTitle || 'أغنية الذكرى',
                image: initialData.songImage || '',
                type: initialData.songType || 'link'
            }];
        }

        setFormData({ 
            ...formData, 
            ...initialData,
            timers: loadedTimers,
            timeline: initialData.timeline || [],
            quiz: initialData.quiz || [], 
            notifications: initialData.notifications || [],
            quizMode: initialData.quizMode || 'before_page', 
            allowChat: initialData.allowChat || false,
            allowVoiceCall: initialData.allowVoiceCall || false,
            allowAppInstall: initialData.allowAppInstall || false,
            allowGames: initialData.allowGames || false,
            quizIntroMessage: initialData.quizIntroMessage || '',
            quizSectionText: initialData.quizSectionText || '',
            quizButtonText: initialData.quizButtonText || '',
            sectionOrder: loadedOrder,
            playlist: loadedPlaylist,
            targetDate: '', 
            timerLabel: '', 
            sectionTitles: initialData.sectionTitles || { countdown: '', timeline: '', gallery: '', cards: '', marquees: '', quiz: '' },
            themeColors: { ...formData.themeColors, ...initialData.themeColors },
            secretButtonLabel: initialData.secretButtonLabel || '',
            secretModalTitle: initialData.secretModalTitle || '',
            loadingText: initialData.loadingText || 'جاري التحميل ✨',
            portfolioTitle: initialData.portfolioTitle || '',
            password: initialData.password || vaultSession?.currentPassword || '',
            editPassword: initialData.editPassword || vaultSession?.currentEditPassword || ''
        });
    }
    if(auth) {
        return onAuthStateChanged(auth, (user) => {
            setAuthState({ connected: true, user });
        });
    }
  }, [initialData, vaultSession]);

  const uploadToCloudinary = async (file, field, onProgress) => {
      if (!file) return;
      const uploadKind = field === 'audio' ? 'audio' : (field === 'loginImage' || field === 'songImage') ? 'image' : 'media';
      const validation = validateUploadFile(file, uploadKind);
      if (!validation.valid) {
          alert(validation.error);
          return;
      }
      setUploading(true);
      setUploadState({ type: field, progress: 0 });

      const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/upload`;
      const fd = new FormData();
      fd.append('file', file);
      fd.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
      fd.append('resource_type', 'auto'); 

      try {
          const xhr = new XMLHttpRequest();
          const promise = new Promise((resolve, reject) => {
              xhr.upload.addEventListener("progress", (event) => {
                  if (event.lengthComputable) {
                      const progress = Math.round((event.loaded * 100) / event.total);
                      setUploadState({ type: field, progress });
                      if(onProgress) onProgress(progress);
                  }
              });
              xhr.addEventListener("load", () => {
                  if (xhr.status >= 200 && xhr.status < 300) {
                      const response = JSON.parse(xhr.responseText);
                      resolve(response.secure_url);
                  } else {
                      reject(new Error("Upload Failed"));
                  }
              });
              xhr.addEventListener("error", () => reject(new Error("Network Error")));
          });
          xhr.open("POST", url);
          xhr.send(fd);
          const secureUrl = await promise;
          return secureUrl;
      } catch (error) {
          console.error("Cloudinary Error:", error);
          alert(error.message);
          return null;
      } finally {
          setUploading(false);
          setUploadState({ type: null, progress: 0 });
      }
  };

  const handleImageUpload = async (e, field) => {
    const file = e.target.files[0];
    if (file) {
        const mediaType = file.type.startsWith('video/') ? 'video' : 'image';
        const url = await uploadToCloudinary(file, field);
        if (url) {
            if(field === 'cover') setFormData({ ...formData, coverImage: url, coverType: mediaType });
            if(field === 'photo') setTempPhoto({ ...tempPhoto, img: url, type: mediaType }); 
            if(field === 'loginImage') setFormData({...formData, loginImage: url}); 
            if(field === 'songImage') setTempSong({...tempSong, image: url}); 
        }
    }
  };

  const handleAudioUpload = async (e) => {
      const file = e.target.files[0];
      if (file) {
          setTempSong(prev => ({ ...prev, url: '', title: file.name.replace(/\.[^/.]+$/, "") })); 
          const url = await uploadToCloudinary(file, 'audio');
          if (url) {
            setTempSong(prev => ({ ...prev, url: url, type: 'file' }));
          }
      }
      e.target.value = null;
  };

  const generatePasswords = () => {
      const pass = generateStrongPassword(8);
      const editPass = generateStrongPassword(8);
      setFormData({ ...formData, password: pass, editPassword: editPass });
  };

  const handleThemeSelect = (theme) => {
      setFormData({
          ...formData,
          backgroundAnimation: theme.animation,
          themeColors: theme.colors
      });
  };

  const updateItem = (list, id, field, value) => {
      setFormData(prev => ({
          ...prev,
          [list]: prev[list].map(item => item.id === id ? { ...item, [field]: value } : item)
      }));
  };

  const moveItemIndex = (list, index, direction) => {
      const newList = [...formData[list]];
      if (direction === -1 && index > 0) {
          [newList[index], newList[index - 1]] = [newList[index - 1], newList[index]];
      } else if (direction === 1 && index < newList.length - 1) {
          [newList[index], newList[index + 1]] = [newList[index + 1], newList[index]];
      }
      setFormData({ ...formData, [list]: newList });
  };

  const addItem = (list, item, reset) => { if(item) { setFormData({...formData, [list]: [...formData[list], {...item, id: Date.now()}]}); reset(); }};
  const removeItem = (list, id) => setFormData({...formData, [list]: formData[list].filter(x=>x.id!==id)});
   
  const moveSection = (index, direction) => {
      const newOrder = [...formData.sectionOrder];
      if (direction === -1 && index > 0) {
          [newOrder[index], newOrder[index - 1]] = [newOrder[index - 1], newOrder[index]];
      } else if (direction === 1 && index < newOrder.length - 1) {
          [newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]];
      }
      setFormData({...formData, sectionOrder: newOrder});
  };

  const handleSave = async () => {
    if (!isClientMode && (!formData.password || !formData.recipientName)) return alert("الاسم وباسورد المشاهدة مطلوبين!");
    if (!db) return alert("عذراً، لا يوجد اتصال بقاعدة البيانات");

    setSaving(true);
    try {
        const targetId = existingMemoryId || initialData?.id || formData?.id;
        
        let payload = { ...formData };
        delete payload.id; 
        
        delete payload.songUrl;
        delete payload.songTitle;
        delete payload.songImage;
        delete payload.songType;

        // حماية البيانات الحية للمحادثات والإشعارات والمكالمات من التلف أو تجاوز الصلاحيات
        delete payload.chatMessages;
        delete payload.chatPresence;
        delete payload.pagePresence;
        delete payload.rtcCall;
        delete payload.createdAt;
        delete payload._adminRecord;

        // تنظيف متقدم للحقول التي تحتوي على undefined
        const cleanUndefined = (obj) => {
            if (Array.isArray(obj)) return obj.map(cleanUndefined);
            if (obj !== null && typeof obj === 'object') {
                if (typeof obj.toDate === 'function' || (obj.seconds !== undefined && obj.nanoseconds !== undefined)) return obj;
                const newObj = {};
                Object.keys(obj).forEach(key => {
                    if (obj[key] !== undefined) newObj[key] = cleanUndefined(obj[key]);
                });
                return newObj;
            }
            return obj;
        };

        payload = cleanUndefined(payload);

        if (isClientMode) {
            if (!targetId) {
                alert("حدث خطأ تقني: تعذر العثور على معرف الصفحة. يرجى تحديث المتصفح والمحاولة.");
                setSaving(false);
                return;
            }

            // --- v2 Encrypted Vault Client Edit (Server-Verified Atomic Batch + Password Rotation + Admin Sync) ---
            if (initialData?.securityVersion === 2) {
                if (!vaultSession?.dekKey || !vaultSession?.dekB64 || !vaultSession?.editToken || !vaultSession?.viewVaultId || !auth?.currentUser) {
                    alert("⚠️ انتهت صلاحية جلسة التعديل الآمنة. يرجى إدخال كلمة مرور التعديل مرة أخرى.");
                    setSaving(false);
                    return;
                }
                try {
                    const { privateContent } = splitMemoryPayload(payload);
                    const encryptedContent = await encryptJson(privateContent, vaultSession.dekKey);

                    const oldViewVaultId = vaultSession.viewVaultId;
                    const oldEditVaultId = vaultSession.editVaultId;
                    const currentEditToken = vaultSession.editToken;
                    const prevPassword = String(vaultSession.currentPassword || '').trim();
                    const prevEditPassword = String(vaultSession.currentEditPassword || '').trim();

                    const enteredPassword = String(payload.password || '').trim();
                    const enteredEditPassword = String(payload.editPassword || '').trim();

                    const isChangingViewPass = Boolean(enteredPassword) && enteredPassword !== prevPassword;
                    const isChangingEditPass = Boolean(enteredEditPassword) && enteredEditPassword !== prevEditPassword;

                    let finalViewVaultId = oldViewVaultId;
                    let newViewVaultDoc = null;
                    let preservedLiveState = null;

                    if (isChangingViewPass) {
                        if (!initialData.viewSalt) {
                            throw new Error("بيانات التشفير غير مكتملة لتغيير كلمة مرور المشاهدة.");
                        }
                        const newViewMat = await derivePasswordMaterial(enteredPassword, initialData.viewSalt, targetId, 'view');
                        finalViewVaultId = newViewMat.vaultId;
                        const wrappedDekForView = await encryptJson({ dek: vaultSession.dekB64 }, newViewMat.kek);
                        newViewVaultDoc = {
                            v: 2,
                            wrappedDek: wrappedDekForView,
                            encryptedContent,
                            hasEditPassword: true,
                            updatedAt: serverTimestamp(),
                        };

                        // Preserve existing encrypted chat, quiz, presence, and chatBg when moving vault
                        try {
                            const oldLiveSnap = await getDoc(doc(db, "memories", targetId, "vault", oldViewVaultId, "live", "state"));
                            if (oldLiveSnap.exists()) {
                                preservedLiveState = oldLiveSnap.data();
                            }
                        } catch {}
                    }

                    let finalEditVaultId = oldEditVaultId;
                    let finalEditToken = currentEditToken;
                    let newEditVaultDoc = null;
                    const finalPasswordForRecord = enteredPassword || prevPassword;
                    const finalEditPasswordForRecord = enteredEditPassword || prevEditPassword;
                    const needsEditVaultUpdate = isChangingEditPass || finalViewVaultId !== oldViewVaultId;

                    if (needsEditVaultUpdate) {
                        if (!initialData.editSalt || !finalEditPasswordForRecord) {
                            throw new Error("بيانات التشفير غير مكتملة لتحديث كلمة مرور التعديل.");
                        }
                        if (isChangingEditPass) {
                            finalEditToken = generateRandomHex(32);
                        }
                        const newEditMat = await derivePasswordMaterial(finalEditPasswordForRecord, initialData.editSalt, targetId, 'edit');
                        finalEditVaultId = newEditMat.vaultId;
                        const wrappedEditBundle = await encryptJson(
                            {
                                dek: vaultSession.dekB64,
                                viewVaultId: finalViewVaultId,
                                editToken: finalEditToken,
                                password: finalPasswordForRecord,
                                editPassword: finalEditPasswordForRecord,
                            },
                            newEditMat.kek
                        );
                        newEditVaultDoc = {
                            v: 2,
                            wrapped: wrappedEditBundle,
                            updatedAt: serverTimestamp(),
                        };
                    }

                    const batch = writeBatch(db);

                    // Step 1: Write proof to write-only _edit_sessions/{uid} verified against pre-batch _meta/security
                    batch.set(doc(db, "memories", targetId, "_edit_sessions", auth.currentUser.uid), {
                        editToken: currentEditToken,
                        updatedAt: serverTimestamp(),
                    });

                    // Step 2: Update or rotate the encrypted view vault (+ live state migration if viewPassword changed)
                    if (finalViewVaultId !== oldViewVaultId && newViewVaultDoc) {
                        batch.set(doc(db, "memories", targetId, "vault", finalViewVaultId), newViewVaultDoc);
                        batch.set(
                            doc(db, "memories", targetId, "vault", finalViewVaultId, "live", "state"),
                            {
                                ...(preservedLiveState || { v: 2, encryptedChatMessages: [], chatBg: '', chatBgOpacity: 0.2, chatBgPosition: { x: 50, y: 50 }, chatPresence: {}, pagePresence: {}, rtcCall: null }),
                                updatedAt: serverTimestamp(),
                            }
                        );
                        batch.delete(doc(db, "memories", targetId, "vault", oldViewVaultId, "live", "state"));
                        batch.delete(doc(db, "memories", targetId, "vault", oldViewVaultId));
                    } else {
                        batch.update(doc(db, "memories", targetId, "vault", oldViewVaultId), {
                            encryptedContent,
                            updatedAt: serverTimestamp(),
                        });
                    }

                    // Step 3: Update or rotate edit_vault & _meta/security if either password changed
                    if (needsEditVaultUpdate && newEditVaultDoc && finalEditVaultId) {
                        batch.set(doc(db, "memories", targetId, "edit_vault", finalEditVaultId), newEditVaultDoc);
                        if (oldEditVaultId && oldEditVaultId !== finalEditVaultId) {
                            batch.delete(doc(db, "memories", targetId, "edit_vault", oldEditVaultId));
                        }
                        const finalEditTokenHash = await sha256Hex(finalEditToken);
                        batch.update(doc(db, "memories", targetId, "_meta", "security"), {
                            viewVaultId: finalViewVaultId,
                            editVaultId: finalEditVaultId,
                            editTokenHash: finalEditTokenHash,
                            updatedAt: serverTimestamp(),
                        });
                    }

                    // Step 4: Sync visual theme to public shell so login/loading screens match immediately
                    const tc = privateContent.themeColors || {};
                    batch.update(doc(db, "memories", targetId), {
                        backgroundAnimation: String(privateContent.backgroundAnimation || 'classic').slice(0, 40),
                        themeColors: {
                            start: String(tc.start || '').slice(0, 32),
                            end: String(tc.end || '').slice(0, 32),
                            accent: String(tc.accent || '#f43f5e').slice(0, 32),
                        },
                        updatedAt: serverTimestamp(),
                    });

                    // Step 5: Write-only sync to admin_memories so Admin Dashboard stays 100% up-to-date
                    const adminSyncPayload = {
                        recipientName: privateContent.recipientName || '',
                        senderName: privateContent.senderName || '',
                        viewVaultId: finalViewVaultId,
                        editVaultId: finalEditVaultId || '',
                        editToken: finalEditToken,
                        updatedAt: serverTimestamp(),
                    };
                    if (finalPasswordForRecord) adminSyncPayload.password = finalPasswordForRecord;
                    if (finalEditPasswordForRecord) adminSyncPayload.editPassword = finalEditPasswordForRecord;
                    batch.update(doc(db, "admin_memories", targetId), adminSyncPayload);

                    await batch.commit();

                    const updatedVaultSession = {
                        ...vaultSession,
                        viewVaultId: finalViewVaultId,
                        editVaultId: finalEditVaultId,
                        editToken: finalEditToken,
                        currentPassword: finalPasswordForRecord,
                        currentEditPassword: finalEditPasswordForRecord,
                    };

                    const passwordChangedMsg = (isChangingViewPass || isChangingEditPass)
                        ? "تم حفظ التعديلات وتحديث كلمات المرور المشفرة بنجاح! ✨🔐\nالرابط الخاص بك (والـ QR Code) سيظل كما هو ولن يتغير أبداً."
                        : "تم حفظ التعديلات المشفرة بنجاح! ✨🛡️\nالرابط الخاص بك (والـ QR Code) سيظل كما هو ولن يتغير أبداً.";
                    alert(passwordChangedMsg);
                    onSave({ ...initialData, ...privateContent, id: targetId }, updatedVaultSession);
                    return;
                } catch (err) {
                    console.error("Client v2 Save Error:", err);
                    if (err?.code?.includes('permission-denied') || err?.message?.toLowerCase().includes('permission')) {
                        alert("⚠️ تم رفض الحفظ من سيرفر الحماية (Firebase). يرجى التأكد من نشر آخر نسخة من قواعد firestore.rules.");
                    } else {
                        alert("خطأ في الحفظ: " + err.message);
                    }
                    setSaving(false);
                    return;
                }
            }

            // --- Legacy v1 Client Edit (Backward Compatibility) ---
            delete payload.isArchived;
            delete payload.showInPortfolio;
            delete payload.portfolioTitle;
            delete payload.allowChat;
            delete payload.allowVoiceCall;
            delete payload.allowAppInstall;
            delete payload.allowGames;
            delete payload.loginTitle;
            delete payload.loginButtonText;
            delete payload.loginPlaceholder;
            delete payload.loginDescription;
            delete payload.loginIcon;
            delete payload.loginImage;
            delete payload.memoryTitle;
            delete payload.loadingText;

            try {
                await updateDoc(doc(db, "memories", targetId), { ...payload, updatedAt: serverTimestamp() });
                alert("تم حفظ التعديلات بنجاح! ✨\nالرابط الخاص بك (والـ QR Code) سيظل كما هو ولن يتغير أبداً.");
                onSave();
            } catch (err) {
                if (err?.code?.includes('permission-denied') || err?.message?.toLowerCase().includes('permission')) {
                    alert("⚠️ تم رفض الحفظ من سيرفر الحماية (Firebase).\n\nالسبب: إما أن هذه الذكرى القديمة لا تحتوي على 'باسورد تعديل' في القاعدة، أو أن الـ Rules لم تُحدث بنجاح في Firebase.");
                } else {
                    alert("خطأ في الحفظ: " + err.message);
                }
            }
        } else {
            // --- Admin Mode: Always Persist as v2 Encrypted Vault (AES-256-GCM) ---
            const memDocRef = targetId ? doc(db, "memories", targetId) : doc(collection(db, "memories"));
            const memId = memDocRef.id;
            const prevAdminRec = initialData?._adminRecord || null;

            const bundle = await buildEncryptedMemoryBundle({
                memoryId: memId,
                fullData: payload,
                viewPassword: payload.password,
                editPassword: payload.editPassword || '',
                existingDekB64: prevAdminRec?.dekB64 || null,
                existingViewSalt: prevAdminRec?.viewSalt || null,
                existingEditSalt: prevAdminRec?.editSalt || null,
                existingEditToken: prevAdminRec?.editToken || null,
            });

            // If updating an existing v2 memory and view password changed, migrate live state to the new vault ID
            let preservedLiveState = bundle.liveStateDoc;
            const viewVaultChanged = prevAdminRec?.viewVaultId && prevAdminRec.viewVaultId !== bundle.viewVaultId;
            if (prevAdminRec?.viewVaultId) {
                try {
                    const oldLiveSnap = await getDoc(doc(db, "memories", memId, "vault", prevAdminRec.viewVaultId, "live", "state"));
                    if (oldLiveSnap.exists()) {
                        preservedLiveState = oldLiveSnap.data();
                    }
                } catch {}
            }

            const batch = writeBatch(db);
            // 1. Write encrypted vault
            batch.set(doc(db, "memories", memId, "vault", bundle.viewVaultId), {
                ...bundle.viewVaultDoc,
                updatedAt: serverTimestamp(),
            });
            // 2. Ensure live state exists under the active vault ID
            if (!targetId || viewVaultChanged || !prevAdminRec) {
                batch.set(doc(db, "memories", memId, "vault", bundle.viewVaultId, "live", "state"), {
                    ...preservedLiveState,
                    updatedAt: serverTimestamp(),
                }, { merge: true });
            }
            // 3. Write edit vault if editPassword exists
            if (bundle.editVaultId && bundle.editVaultDoc) {
                batch.set(doc(db, "memories", memId, "edit_vault", bundle.editVaultId), {
                    ...bundle.editVaultDoc,
                    updatedAt: serverTimestamp(),
                });
            }
            // 4. Write rules-only security metadata
            batch.set(doc(db, "memories", memId, "_meta", "security"), {
                ...bundle.metaSecurityDoc,
                updatedAt: serverTimestamp(),
            });
            // 5. Write admin-only index record
            batch.set(doc(db, "admin_memories", memId), {
                ...bundle.adminRecordDoc,
                createdAt: initialData?.createdAt || serverTimestamp(),
                updatedAt: serverTimestamp(),
            });
            // 6. Write public shell ONLY (zero sensitive data!)
            batch.set(memDocRef, {
                ...bundle.publicDoc,
                createdAt: initialData?.createdAt || serverTimestamp(),
                updatedAt: serverTimestamp(),
            });

            // Clean up obsolete vaults if passwords changed so old passwords immediately stop working
            if (viewVaultChanged) {
                batch.delete(doc(db, "memories", memId, "vault", prevAdminRec.viewVaultId));
                batch.delete(doc(db, "memories", memId, "vault", prevAdminRec.viewVaultId, "live", "state"));
            }
            if (prevAdminRec?.editVaultId && prevAdminRec.editVaultId !== bundle.editVaultId) {
                batch.delete(doc(db, "memories", memId, "edit_vault", prevAdminRec.editVaultId));
            }

            await batch.commit();
            alert(targetId ? "تم التعديل وحفظ البيانات مشفرة بنجاح! 🛡️ الرابط القديم (QR Code) كما هو ولن يتغير." : "تم إنشاء الذكرى المشفرة بنجاح! 🛡️");
            onSave();
        }
        
    } catch (e) {
        console.error("Save Error:", e);
        if (e?.code?.includes('permission-denied') || e?.message?.toLowerCase().includes('permission')) {
            alert("⚠️ خطأ في الصلاحيات. يرجى التأكد من تحديث Rules في Firebase.");
        } else {
            alert("خطأ غير متوقع: " + e.message);
        }
    } finally {
        setSaving(false);
    }
  };

  const IconGrid = ({ onSelect, selected }) => (
      <div className="grid grid-cols-6 gap-2 mt-2 max-h-32 overflow-y-auto no-scrollbar bg-black/10 p-2 rounded-xl border border-white/5">
          {Object.keys(ICON_LIBRARY).map(key => {
              const Icon = ICON_LIBRARY[key];
              return (
                  <button key={key} onClick={(e) => { e.preventDefault(); onSelect(key); }} className={`p-2 rounded-lg flex items-center justify-center transition-all ${selected === key ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white/5 text-gray-400 hover:bg-white/10'}`}>
                      <Icon size={18} />
                  </button>
              );
          })}
      </div>
  );

  return (
    <div dir="rtl" className={`min-h-screen p-4 flex items-center justify-center ${isDarkMode ? 'bg-[#050511] text-white' : 'bg-[#fff0f5] text-gray-900'}`}>
      <div className={`w-full max-w-5xl rounded-[2.5rem] relative h-[90vh] flex flex-col overflow-hidden border shadow-2xl ${isDarkMode ? 'bg-[#12121f]/90 backdrop-blur-2xl border-white/10' : 'bg-white/90 backdrop-blur-2xl border-gray-100'}`}>
        
        <div className="flex justify-between items-center p-6 md:p-8 border-b border-white/5 bg-black/20">
            <div>
                <h2 className="text-xl md:text-2xl font-black font-alexandria mb-1 text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-pink-500 flex items-center gap-2">
                    {isClientMode ? 'تعديل صفحتي ✨' : (initialData ? 'تعديل الذكرى' : 'تصميم ذكرى جديدة')}
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-gray-300">v2.2</span>
                </h2>
                <p className="text-xs opacity-50 font-bold tracking-widest">خطوة {step} من 4</p>
            </div>
            <div className="flex gap-4 items-center">
                <div className={`hidden md:flex items-center gap-1.5 text-[10px] px-3 py-1.5 rounded-full font-bold border ${authState.user ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                    {authState.user ? <Wifi size={12}/> : <WifiOff size={12}/>}
                    {authState.user ? 'متصل بالسيرفر' : 'غير متصل'}
                </div>
                <div className="flex gap-1.5">
                    {[1,2,3,4].map(s => <div key={s} onClick={()=>setStep(s)} className={`w-2.5 h-2.5 rounded-full cursor-pointer transition-all duration-300 ${step===s ? 'bg-indigo-500 scale-150 shadow-[0_0_10px_rgba(99,102,241,0.5)]' : 'bg-white/20 hover:bg-white/40'}`}></div>)}
                </div>
                <button onClick={onCancel} className="mr-2 p-2.5 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white rounded-xl transition-all border border-red-500/20"><X size={18} strokeWidth={3}/></button>
            </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
          
          {step === 1 && (
            <div className="animate-fade-in space-y-6 max-w-2xl mx-auto">
                {!isClientMode && (
                    <div className="space-y-2 mb-4 p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
                        <label className="text-xs font-black uppercase tracking-widest flex items-center gap-2 text-indigo-300"><LayoutDashboard size={14}/> عنوان الملف (للوحة التحكم)</label>
                        <input value={formData.memoryTitle} onChange={e=>setFormData({...formData, memoryTitle: e.target.value})} className="w-full bg-black/40 border border-white/10 p-4 rounded-xl text-sm font-bold focus:border-indigo-500 outline-none transition text-white" placeholder="مثال: عيد ميلاد سارة 2026" />
                    </div>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2"><label className="text-[10px] font-black uppercase tracking-widest opacity-60 ml-1">اسم المستلم</label><input value={formData.recipientName} onChange={e=>setFormData({...formData, recipientName: e.target.value})} className="w-full bg-white/5 border border-white/10 p-4 rounded-xl text-sm focus:border-indigo-500 outline-none transition font-bold" placeholder="مثال: سارة" /></div>
                    <div className="space-y-2"><label className="text-[10px] font-black uppercase tracking-widest opacity-60 ml-1">اسم الراسل</label><input value={formData.senderName} onChange={e=>setFormData({...formData, senderName: e.target.value})} className="w-full bg-white/5 border border-white/10 p-4 rounded-xl text-sm focus:border-indigo-500 outline-none transition font-bold" placeholder="مثال: أحمد" /></div>
                </div>
                
                <div className="space-y-2"><label className="text-[10px] font-black uppercase tracking-widest opacity-60 ml-1">عنوان المناسبة (تظهر فوق الاسم)</label><input value={formData.eventTitle} onChange={e=>setFormData({...formData, eventTitle: e.target.value})} className="w-full bg-white/5 border border-white/10 p-4 rounded-xl text-sm focus:border-indigo-500 outline-none transition font-bold" placeholder="مثال: عيد ميلاد سعيد" /></div>
                
                <div className="p-6 rounded-3xl bg-black/30 border border-white/10 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-purple-500"></div>
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                        <h4 className="text-sm font-black text-white flex items-center gap-2"><Key size={18} className="text-indigo-400"/> إعدادات كلمات المرور</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-2 block">للمشاهدة (تُرسل للحبيب)</label>
                            <input value={formData.password} onChange={e=>setFormData({...formData, password: e.target.value})} className="w-full bg-white/5 border border-white/10 p-4 rounded-xl text-center text-xl font-mono tracking-widest font-black focus:border-indigo-500 outline-none transition" placeholder={isClientMode && initialData?.securityVersion === 2 && !vaultSession?.currentPassword ? "اكتب باسورد جديد للتغيير" : "****"} />
                        </div>
                        <div>
                            <label className="text-[10px] font-black uppercase tracking-widest text-indigo-400 opacity-80 mb-2 block">للتعديل (خاصة بالراسل)</label>
                            <input value={formData.editPassword || ''} onChange={e=>setFormData({...formData, editPassword: e.target.value})} className="w-full bg-indigo-500/10 border border-indigo-500/30 p-4 rounded-xl text-center text-xl font-mono tracking-widest font-black text-indigo-300 focus:border-indigo-500 outline-none transition" placeholder="****" />
                        </div>
                    </div>
                    {!isClientMode && (
                        <button onClick={(e) => { e.preventDefault(); generatePasswords(); }} className="w-full mt-6 py-3.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white font-bold transition-all flex items-center justify-center gap-2 text-sm active:scale-95"><RefreshCw size={16}/> إنشاء أرقام عشوائية</button>
                    )}
                </div>
                
                {!isClientMode && (
                     <div className="p-6 rounded-3xl bg-black/30 border border-white/10 mt-6 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-full h-1 bg-gradient-to-r from-pink-500 to-rose-500"></div>
                        <label className="text-sm font-black mb-6 flex items-center gap-2 text-white"><Type size={18} className="text-pink-400"/> تخصيص واجهة الدخول</label>
                        <div className="space-y-5">
                            <div>
                                <label className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-1 block">نص شاشة التحميل الأولية</label>
                                <input value={formData.loadingText} onChange={e=>setFormData({...formData, loadingText: e.target.value})} className="w-full bg-white/5 border border-white/10 p-3.5 rounded-xl text-sm font-bold text-pink-300 outline-none focus:border-pink-500 transition" placeholder="مثال: جاري تجهيز الذكريات..." />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div><label className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-1 block">العنوان الرئيسي</label><input value={formData.loginTitle} onChange={e=>setFormData({...formData, loginTitle: e.target.value})} className="w-full bg-white/5 border border-white/10 p-3.5 rounded-xl text-sm outline-none focus:border-pink-500 transition" placeholder="رسالة خاصة..." /></div>
                                <div><label className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-1 block">نص زر الدخول</label><input value={formData.loginButtonText || ''} onChange={e=>setFormData({...formData, loginButtonText: e.target.value})} className="w-full bg-white/5 border border-white/10 p-3.5 rounded-xl text-sm outline-none focus:border-pink-500 transition" placeholder="مثال: فتح الرسالة ✨" /></div>
                                <div className="md:col-span-2"><label className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-1 block">النص المخفي داخل خانة إدخال الباسورد</label><input value={formData.loginPlaceholder || ''} onChange={e=>setFormData({...formData, loginPlaceholder: e.target.value})} className="w-full bg-white/5 border border-white/10 p-3.5 rounded-xl text-sm outline-none focus:border-pink-500 transition" placeholder="مثال: **** أو اكتب كلمة السر هنا..." /></div>
                                <div className="md:col-span-2"><label className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-1 block">الوصف</label><input value={formData.loginDescription} onChange={e=>setFormData({...formData, loginDescription: e.target.value})} className="w-full bg-white/5 border border-white/10 p-3.5 rounded-xl text-sm outline-none focus:border-pink-500 transition h-16 resize-none" placeholder="المحتوى ده سري..." /></div>
                            </div>
                            <div className="pt-5 border-t border-white/5">
                                <label className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-3 block">شعار الدخول (أيقونة أو صورة)</label>
                                <div className="flex flex-col md:flex-row gap-6 items-start">
                                    <div className="flex-1 w-full"><IconGrid selected={formData.loginIcon || 'Lock'} onSelect={icon => setFormData({...formData, loginIcon: icon})} /></div>
                                    <div className="w-full md:w-1/3 shrink-0">
                                        <CustomFileUpload label="صورة مخصصة" uploading={uploading && uploadState.type === 'loginImage'} progress={uploadState.progress} accept="image/*" onChange={e => handleImageUpload(e, 'loginImage')} icon={ImageIcon}/>
                                        {formData.loginImage && <div className="mt-3 relative inline-block"><img src={formData.loginImage} className="h-16 w-16 object-cover rounded-2xl border-2 border-white/20 shadow-lg" /><button onClick={(e)=>{e.preventDefault(); setFormData({...formData, loginImage:''})}} className="absolute -top-2 -right-2 bg-red-500 rounded-full p-1 shadow"><X size={12}/></button></div>}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest opacity-60 ml-1">رسالة الإهداء الرئيسية (تظهر تحت الاسم)</label>
                    <textarea value={formData.mainMessage} onChange={e=>setFormData({...formData, mainMessage: e.target.value})} className="w-full bg-white/5 border border-white/10 p-5 rounded-2xl text-base outline-none focus:border-indigo-500 transition h-32 resize-none font-medium leading-relaxed" placeholder="اكتب رسالة من القلب..." />
                </div>
            </div>
          )}
          {step === 2 && (
             <div className="animate-fade-in space-y-8 max-w-3xl mx-auto">
                 <div className="glass-panel p-6 rounded-3xl">
                    <h3 className="font-bold flex items-center gap-2 mb-4 text-white"><ImageIcon size={18} className="text-indigo-400"/> صورة أو فيديو الغلاف</h3>
                    <CustomFileUpload label={formData.coverImage ? "تغيير الغلاف الحالي" : "اختر ملف الغلاف"} uploading={uploading && uploadState.type === 'cover'} progress={uploadState.progress} accept="image/*,video/*" onChange={e => handleImageUpload(e, 'cover')} icon={formData.coverType === 'video' ? VideoIcon : ImageIcon}/>
                    {formData.coverImage && (
                        <div className="relative mt-4 group w-full md:w-1/2 h-48 rounded-2xl overflow-hidden shadow-[0_10px_30px_rgba(0,0,0,0.5)] border border-white/10 mx-auto">
                            {formData.coverType === 'video' ? <video src={formData.coverImage} className="h-full w-full object-cover" muted autoPlay loop playsInline /> : <img src={formData.coverImage} className="h-full w-full object-cover" alt="Cover"/>}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
                            <div className="absolute top-3 right-3 bg-emerald-500/90 backdrop-blur px-2 py-1 rounded-lg text-[10px] font-bold text-white flex items-center gap-1"><CheckCircle size={12}/> تم الرفع</div>
                            <button onClick={(e)=>{e.preventDefault(); setFormData({...formData, coverImage:''})}} className="absolute bottom-3 right-3 p-2 bg-red-500/80 hover:bg-red-500 rounded-xl text-white transition backdrop-blur"><Trash2 size={16}/></button>
                        </div>
                    )}
                </div>

                <div className="glass-panel p-6 rounded-3xl relative">
                    <h3 className="font-bold mb-6 flex items-center gap-2 text-white"><ListMusic size={18} className="text-purple-400"/> قائمة الأغاني (Playlist)</h3>
                    
                    <div className="bg-purple-500/5 p-4 rounded-2xl border border-purple-500/20 mb-8">
                        <h4 className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-3 block">إضافة أغنية جديدة</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div><label className="text-[10px] font-black uppercase tracking-widest opacity-50 block mb-2">اسم الأغنية</label><input value={tempSong.title} onChange={e=>setTempSong({...tempSong, title: e.target.value})} className="w-full bg-black/40 border border-white/10 p-3 rounded-xl text-sm outline-none focus:border-purple-500 transition text-white" placeholder="مثال: بحبك - عمرو دياب" /></div>
                            <div><label className="text-[10px] font-black uppercase tracking-widest opacity-50 block mb-2">صورة الألبوم (اختياري)</label>
                                <div className="flex gap-3 items-center h-12">
                                    <div className="flex-1"><CustomFileUpload label={tempSong.image ? 'تغيير' : 'رفع صورة'} uploading={uploading && uploadState.type === 'songImage'} accept="image/*" onChange={e => handleImageUpload(e, 'songImage')} icon={Disc}/></div>
                                    {tempSong.image && <img src={tempSong.image} className="w-10 h-10 rounded-full object-cover border-2 border-white/20 shadow-lg shrink-0"/>}
                                </div>
                            </div>
                        </div>
                        
                        <div className="flex gap-2 mb-4 bg-black/40 p-1.5 rounded-2xl border border-white/5">
                            <button onClick={(e)=>{e.preventDefault(); setTempSong({...tempSong, type:'link', url:''})}} className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${tempSong.type==='link' ? 'bg-purple-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}>رابط مباشر (يوتيوب أو MP3)</button>
                            <button onClick={(e)=>{e.preventDefault(); setTempSong({...tempSong, type:'file', url:''})}} className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${tempSong.type==='file' ? 'bg-purple-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}>رفع ملف صوتي</button>
                        </div>

                        {tempSong.type === 'link' ? (
                            <div className="flex items-center bg-black/40 border border-white/10 rounded-xl px-4 transition-colors focus-within:border-purple-500 shadow-inner mb-4">
                                <LinkIcon size={18} className="text-purple-400"/>
                                <input value={tempSong.url} onChange={e=>setTempSong({...tempSong, url: e.target.value})} className="bg-transparent border-none p-4 w-full outline-none text-sm dir-ltr text-left text-white" placeholder="https://youtube.com/watch?v=..." />
                            </div>
                        ) : (
                            <div className="mb-4">
                                <CustomFileUpload label={tempSong.url ? "تم رفع الملف بنجاح (يمكنك التغيير)" : "اختر ملف MP3/WAV"} uploading={uploading && uploadState.type === 'audio'} progress={uploadState.progress} accept="audio/*" onChange={handleAudioUpload} icon={FileAudio}/>
                            </div>
                        )}
                        
                        <button 
                            onClick={(e) => { 
                                e.preventDefault(); 
                                if(tempSong.url) {
                                    const finalTitle = tempSong.title.trim() || 'أغنية جديدة';
                                    const songToAdd = { ...tempSong, title: finalTitle };
                                    addItem('playlist', songToAdd, () => {
                                        setTempSong({ id: null, url: '', title: '', image: '', type: tempSong.type });
                                    });
                                }
                            }} 
                            disabled={!tempSong.url || (uploading && uploadState.type === 'audio')} 
                            className="w-full py-3.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-30 disabled:bg-white/5 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-lg active:scale-95 text-white"
                        >
                            <Plus size={18}/> إضافة الأغنية للقائمة
                        </button>
                    </div>

                    {formData.playlist && formData.playlist.length > 0 && (
                        <div>
                            <h4 className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-3 block">الأغاني المضافة ({formData.playlist.length})</h4>
                            <div className="space-y-3">
                                {formData.playlist.map((song, idx) => (
                                    <div key={song.id} className="bg-black/40 p-3 rounded-2xl border border-white/5 flex items-center gap-4 group hover:border-purple-500/30 transition-colors">
                                        <div className="flex flex-col gap-1 shrink-0">
                                            <button onClick={(e) => { e.preventDefault(); moveItemIndex('playlist', idx, -1); }} disabled={idx === 0} className="p-1 hover:bg-white/10 rounded-lg disabled:opacity-30 text-white"><ChevronUp size={14}/></button>
                                            <button onClick={(e) => { e.preventDefault(); moveItemIndex('playlist', idx, 1); }} disabled={idx === formData.playlist.length - 1} className="p-1 hover:bg-white/10 rounded-lg disabled:opacity-30 text-white"><ChevronDown size={14}/></button>
                                        </div>
                                        <img src={song.image || "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=150&q=80"} className="w-12 h-12 rounded-full object-cover border border-white/10" />
                                        <div className="flex-1 min-w-0">
                                            <input value={song.title} onChange={e=>updateItem('playlist', song.id, 'title', e.target.value)} className="w-full bg-transparent border-none text-sm font-bold text-white outline-none focus:border-b focus:border-purple-400" />
                                            <p className="text-[10px] opacity-50 truncate flex items-center gap-1 mt-1">{song.type === 'link' && song.url.includes('youtu') ? <Film size={10}/> : <Music size={10}/>} {song.type === 'link' ? 'رابط' : 'ملف صوتي'}</p>
                                        </div>
                                        <button onClick={(e)=>{e.preventDefault(); removeItem('playlist', song.id)}} className="text-red-400 hover:bg-red-500 hover:text-white p-2 rounded-lg shrink-0 transition-colors"><Trash2 size={16}/></button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="glass-panel p-6 rounded-3xl relative">
                    <h3 className="font-bold mb-6 flex items-center gap-2 text-white"><Camera size={18} className="text-blue-400"/> معرض الذكريات السعيدة</h3>
                    
                    <div className="mb-6">
                        <label className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-2 block">عنوان قسم الصور في الصفحة</label>
                        <input value={formData.sectionTitles?.gallery || ''} onChange={e=>setFormData({...formData, sectionTitles: {...formData.sectionTitles, gallery: e.target.value}})} className="w-full bg-black/40 border border-white/10 p-3.5 rounded-xl text-sm outline-none focus:border-blue-500 transition text-white" placeholder="مثال: أجمل الذكريات 📸" />
                    </div>

                    <div className="bg-black/30 border border-white/5 p-4 rounded-2xl mb-8">
                        <h4 className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-3 block">إضافة عنصر جديد للمعرض</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
                             <div className="h-full"><CustomFileUpload label="رفع صورة أو فيديو قصير" uploading={uploading && uploadState.type === 'photo'} progress={uploadState.progress} accept="image/*,video/*" onChange={e => handleImageUpload(e, 'photo')} icon={Plus}/></div>
                             <div className="space-y-3 flex flex-col h-full">
                                <input value={tempPhoto.title} onChange={e=>setTempPhoto({...tempPhoto, title: e.target.value})} className="w-full bg-white/5 border border-white/10 p-3 rounded-xl text-sm focus:border-blue-400 outline-none transition" placeholder="عنوان الصورة (اختياري)"/>
                                <textarea value={tempPhoto.desc} onChange={e=>setTempPhoto({...tempPhoto, desc: e.target.value})} className="w-full bg-white/5 border border-white/10 p-3 rounded-xl text-sm flex-1 resize-none focus:border-blue-400 outline-none transition min-h-[80px]" placeholder="اكتب وصفاً أو ذكرى عن هذه اللقطة..."/>
                                <button 
                                    onClick={(e) => { 
                                        e.preventDefault(); 
                                        if (tempPhoto.id) {
                                            setFormData(prev => ({ ...prev, photos: prev.photos.map(x => x.id === tempPhoto.id ? { ...tempPhoto } : x) }));
                                            setTempPhoto({id: null, img:'',title:'',desc:'', type:'image', pos: {x:50, y:50}});
                                        } else {
                                            addItem('photos', tempPhoto.img?tempPhoto:null, ()=>setTempPhoto({id: null, img:'',title:'',desc:'', type:'image', pos: {x:50, y:50}})); 
                                        }
                                    }} 
                                    disabled={!tempPhoto.img} 
                                    className="w-full py-3.5 bg-blue-600 disabled:opacity-30 disabled:bg-white/5 hover:bg-blue-500 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-lg active:scale-95"
                                >
                                    {tempPhoto.id ? <><Edit3 size={18}/> حفظ التعديلات</> : <><Plus size={18}/> حفظ وإضافة للمعرض</>}
                                </button>
                             </div>
                        </div>
                        {tempPhoto.img && (
                            <div id="cropper-section" className="col-span-1 md:col-span-2 mt-4 p-5 bg-blue-500/10 border border-blue-500/30 rounded-2xl flex flex-col items-center justify-center gap-4 relative overflow-hidden">
                                <ImagePositioner src={tempPhoto.img} pos={tempPhoto.pos || {x:50,y:50}} setPos={(newPos) => setTempPhoto({...tempPhoto, pos: newPos})} type={tempPhoto.type} />
                                <div className="text-center w-full mt-2">
                                    <span className="text-xs font-bold text-blue-300">
                                        {tempPhoto.id ? 'قم بتعديل المقاس ثم اضغط (حفظ التعديلات).' : 'تم الرفع بنجاح! ظبط المقاس واضغط (حفظ وإضافة للمعرض) لتأكيد الصورة.'}
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>

                    {formData.photos.length > 0 && (
                        <div>
                            <h4 className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-3 block">العناصر المضافة ({formData.photos.length})</h4>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                {formData.photos.map((p, idx) => (
                                    <div key={p.id} className="relative bg-black/40 p-3 rounded-2xl border border-white/5 flex flex-col gap-2 group hover:border-white/20 transition-colors">
                                        <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#050511] shadow-inner">
                                            {p.type === 'video' ? <video src={p.img} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" muted /> : <img src={getOptimizedUrl(p.img)} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" style={{ objectPosition: p.pos ? `${p.pos.x}% ${p.pos.y}%` : 'center' }}/>}
                                            
                                            {/* أزرار التعديل والحذف */}
                                            <div className="absolute top-2 left-2 flex gap-1.5 z-10 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                                                <button onClick={(e) => { e.preventDefault(); setTempPhoto(p); setTimeout(() => document.getElementById('cropper-section')?.scrollIntoView({behavior: 'smooth', block: 'center'}), 100); }} className="bg-blue-500/90 backdrop-blur p-2 rounded-lg text-white hover:bg-blue-500 transition-colors shadow-lg flex items-center justify-center" title="تعديل القص أو الوصف"><Edit3 size={16}/></button>
                                                <button onClick={(e) => { e.preventDefault(); removeItem('photos', p.id); }} className="bg-red-500/90 backdrop-blur p-2 rounded-lg text-white hover:bg-red-500 transition-colors shadow-lg flex items-center justify-center"><Trash2 size={16}/></button>
                                            </div>
                                            
                                            {/* أزرار الترتيب */}
                                            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1 z-10 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity bg-black/70 p-1 rounded-xl backdrop-blur-md border border-white/10 shadow-lg">
                                                <button onClick={(e) => { e.preventDefault(); moveItemIndex('photos', idx, -1); }} disabled={idx === 0} className="p-1.5 text-white rounded-lg hover:bg-blue-500 disabled:opacity-30 transition-colors"><ChevronRight size={16}/></button>
                                                <button onClick={(e) => { e.preventDefault(); moveItemIndex('photos', idx, 1); }} disabled={idx === formData.photos.length - 1} className="p-1.5 text-white rounded-lg hover:bg-blue-500 disabled:opacity-30 transition-colors"><ChevronLeft size={16}/></button>
                                            </div>
                                            
                                            {p.type === 'video' && <div className="absolute top-2 right-2 bg-black/60 backdrop-blur px-2 py-1 rounded-md text-white z-10 flex items-center gap-1 text-[9px] font-bold"><Film size={10}/> فيديو</div>}
                                        </div>
                                        <div className="space-y-2 mt-1">
                                            <input value={p.title || ''} onChange={e=>updateItem('photos', p.id, 'title', e.target.value)} className="w-full bg-transparent border-b border-white/10 px-1 py-1.5 text-xs font-bold outline-none focus:border-blue-400 text-white placeholder-gray-500 transition-colors" placeholder="عنوان الصورة (بدون عنوان)"/>
                                            <textarea value={p.desc || ''} onChange={e=>updateItem('photos', p.id, 'desc', e.target.value)} className="w-full bg-transparent border-b border-white/10 px-1 py-1.5 text-[11px] outline-none focus:border-blue-400 h-12 resize-none text-gray-300 placeholder-gray-600 transition-colors custom-scrollbar" placeholder="وصف الصورة..."/>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
             </div>
          )}

          {step === 3 && (
             <div className="animate-fade-in grid grid-cols-1 gap-8 max-w-4xl mx-auto">
                
                <div className="glass-panel p-6 md:p-8 rounded-[2.5rem]">
                    <h3 className="font-black text-xl mb-2 flex items-center gap-3 text-white">
                        <span className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl shadow-lg"><Palette size={20}/></span> مكتبة الثيمات الجاهزة
                    </h3>
                    <p className="text-xs opacity-60 mb-8 font-medium leading-relaxed">اختر القالب المناسب للذكرى، كل قالب يطبق ألوان متناسقة ومؤثرات بصرية بضغطة واحدة.</p>

                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {PREDEFINED_THEMES.map(theme => {
                            const animData = ANIMATION_TYPES.find(a => a.id === theme.animation);
                            const isSelected = formData.backgroundAnimation === theme.animation && formData.themeColors?.start === theme.colors.start;
                            
                            return (
                                <button 
                                    key={theme.id} 
                                    onClick={(e) => { e.preventDefault(); handleThemeSelect(theme); }} 
                                    className={`relative overflow-hidden rounded-2xl border-2 transition-all duration-300 group hover:-translate-y-1 hover:shadow-xl ${isSelected ? 'border-white shadow-[0_0_20px_rgba(255,255,255,0.3)] scale-105' : 'border-white/10 opacity-70 hover:opacity-100'}`}
                                    style={{ background: `linear-gradient(135deg, ${theme.colors.start}, ${theme.colors.end})` }}
                                >
                                    <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors"></div>
                                    <div className="relative p-5 flex flex-col items-center justify-center gap-3 min-h-[120px]">
                                        <span className="text-4xl drop-shadow-lg group-hover:scale-110 transition-transform">{animData?.icon}</span>
                                        <span className="text-[11px] font-bold tracking-wide bg-black/60 px-3 py-1.5 rounded-xl backdrop-blur-md border border-white/10 w-full text-center truncate" style={{ color: theme.colors.accent }}>{theme.name}</span>
                                    </div>
                                    {isSelected && (
                                        <div className="absolute top-2 right-2 bg-emerald-500 text-white p-1 rounded-full shadow-lg animate-fade-in">
                                            <CheckCircle size={14} strokeWidth={3}/>
                                        </div>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* 🔔 قسم إشعارات الحب التلقائية - متاح للإدمن فقط */}
                {!isClientMode && (
                    <div className="glass-panel p-6 md:p-8 rounded-[2.5rem] border border-cyan-500/20 relative overflow-hidden mt-6">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-400 to-blue-500"></div>
                        <div className="flex items-center justify-between mb-6 border-b border-white/5 pb-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-400"><BellRing size={24}/></div>
                                <div>
                                    <h3 className="font-black text-xl text-white">إشعارات الحب السرية</h3>
                                    <p className="text-[10px] opacity-60 mt-1 uppercase tracking-widest">رسائل تظهر فجأة كل 20 ثانية</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-cyan-500/10 p-5 rounded-2xl border border-cyan-500/20">
                            <h4 className="text-xs font-black uppercase tracking-widest text-cyan-400 mb-4 block">إضافة إشعار جديد</h4>
                            <div className="flex flex-col md:flex-row gap-3">
                                <input 
                                    value={tempNotification} 
                                    onChange={e=>setTempNotification(e.target.value)} 
                                    className="flex-1 bg-black/40 border border-white/10 p-3.5 rounded-xl text-sm focus:border-cyan-500 outline-none transition font-bold text-white" 
                                    placeholder="اكتب الجملة هنا (مثال: محظوظ جداً بوجودك في حياتي ❤️)"
                                />
                                <button 
                                    onClick={(e) => { 
                                        e.preventDefault(); 
                                        if(tempNotification.trim()) { 
                                            addItem('notifications', { text: tempNotification.trim() }, () => setTempNotification('')); 
                                        } 
                                    }} 
                                    disabled={!tempNotification.trim()} 
                                    className="md:w-auto w-full px-6 py-3.5 bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 text-white rounded-xl text-sm font-bold transition-all shadow-[0_5px_15px_rgba(6,182,212,0.3)] active:scale-95 flex items-center justify-center gap-2"
                                >
                                    <Plus size={18}/> إضافة
                                </button>
                            </div>
                        </div>

                        {formData.notifications && formData.notifications.length > 0 && (
                            <div className="space-y-3 mt-6">
                                <label className="text-[10px] font-black uppercase tracking-widest opacity-50 block border-b border-white/5 pb-2">الإشعارات المضافة ({formData.notifications.length})</label>
                                {formData.notifications.map((notif, idx) => (
                                    <div key={notif.id} className="bg-black/30 p-3 rounded-xl border border-white/10 flex items-center gap-3 relative group hover:border-cyan-500/30 transition-colors">
                                        <div className="flex flex-col gap-1">
                                            <button onClick={(e) => { e.preventDefault(); moveItemIndex('notifications', idx, -1); }} disabled={idx === 0} className="p-1 hover:bg-white/10 rounded-lg disabled:opacity-30 text-white"><ChevronUp size={14}/></button>
                                            <button onClick={(e) => { e.preventDefault(); moveItemIndex('notifications', idx, 1); }} disabled={idx === formData.notifications.length - 1} className="p-1 hover:bg-white/10 rounded-lg disabled:opacity-30 text-white"><ChevronDown size={14}/></button>
                                        </div>
                                        <div className="p-2 bg-cyan-500/20 text-cyan-400 rounded-lg shrink-0"><MessageCircle size={16}/></div>
                                        <input 
                                            value={notif.text || ''} 
                                            onChange={e=>updateItem('notifications', notif.id, 'text', e.target.value)} 
                                            className="w-full bg-transparent border-b border-transparent hover:border-white/10 px-2 py-1 text-sm font-bold outline-none focus:border-cyan-500 text-white transition-colors"
                                        />
                                        <button onClick={(e)=>{e.preventDefault(); removeItem('notifications', notif.id)}} className="text-red-400 hover:bg-red-500 hover:text-white p-2 rounded-lg shrink-0 transition-colors"><Trash2 size={16}/></button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                <div className="glass-panel p-6 md:p-8 rounded-[2.5rem] relative overflow-hidden border border-rose-500/20">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-rose-400 to-pink-500"></div>
                    
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 border-b border-white/5 pb-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400"><Gamepad2 size={24}/></div>
                            <div>
                                <h3 className="font-black text-xl text-white">الأسئلة والإجابات</h3>
                                <p className="text-[10px] opacity-60 mt-1 uppercase tracking-widest">تفاعل مباشر من القلب للقلب</p>
                            </div>
                        </div>
                    </div>

                    <div className="animate-fade-in space-y-8">
                        <div>
                            <label className="text-xs font-bold opacity-70 block mb-2">عنوان القسم في الصفحة</label>
                            <input value={formData.sectionTitles?.quiz || ''} onChange={e=>setFormData({...formData, sectionTitles: {...formData.sectionTitles, quiz: e.target.value}})} className="w-full bg-black/40 border border-white/10 p-4 rounded-xl text-sm font-bold focus:border-rose-500 outline-none transition text-white" placeholder="مثال: إجابات من القلب 💬" />
                        </div>
                        
                        <div className="bg-white/5 rounded-2xl border border-white/5 overflow-hidden">
                            <div className="p-5 border-b border-white/5 bg-black/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div>
                                    <label className="text-xs font-bold block text-white">متى يظهر اختبار الأسئلة للعميل؟</label>
                                    <p className="text-[10px] opacity-50 mt-1">حدد طريقة تفاعل الحبيب مع الأسئلة.</p>
                                </div>
                                <div className="flex bg-black/40 p-1 rounded-xl border border-white/10 w-full md:w-auto">
                                    <button onClick={(e) => { e.preventDefault(); setFormData({...formData, quizMode: 'before_page'}); }} className={`flex-1 md:w-32 py-2.5 rounded-lg text-[10px] font-bold transition shadow-md ${formData.quizMode !== 'inside_page' ? 'bg-rose-500 text-white' : 'text-gray-400 hover:text-white'}`}>إجباري (قبل الدخول)</button>
                                    <button onClick={(e) => { e.preventDefault(); setFormData({...formData, quizMode: 'inside_page'}); }} className={`flex-1 md:w-32 py-2.5 rounded-lg text-[10px] font-bold transition shadow-md ${formData.quizMode === 'inside_page' ? 'bg-rose-500 text-white' : 'text-gray-400 hover:text-white'}`}>اختياري (زر داخلي)</button>
                                </div>
                            </div>

                            {formData.quizMode === 'inside_page' && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in p-5 bg-rose-500/5">
                                    <div>
                                        <label className="text-[10px] font-bold opacity-70 block mb-2 text-rose-300">النص التوضيحي (فوق الزر)</label>
                                        <input value={formData.quizSectionText || ''} onChange={e=>setFormData({...formData, quizSectionText: e.target.value})} className="w-full bg-black/40 border border-white/10 p-3 rounded-xl text-sm focus:border-rose-400 outline-none transition text-white" placeholder="مثال: مستعد تجاوب من قلبك؟" />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold opacity-70 block mb-2 text-rose-300">نص الزر</label>
                                        <input value={formData.quizButtonText || ''} onChange={e=>setFormData({...formData, quizButtonText: e.target.value})} className="w-full bg-black/40 border border-white/10 p-3 rounded-xl text-sm focus:border-rose-400 outline-none transition text-white" placeholder="مثال: ابدأ اللعبة 🎮" />
                                    </div>
                                </div>
                            )}
                        </div>

                        <div>
                            <label className="text-xs font-bold opacity-70 block mb-2">رسالة مقدمة الأسئلة (بتظهر قبل ما يجاوب)</label>
                            <textarea value={formData.quizIntroMessage || ''} onChange={e=>setFormData({...formData, quizIntroMessage: e.target.value})} className="w-full bg-black/40 border border-white/10 p-4 rounded-xl text-sm h-20 resize-none focus:border-rose-500 outline-none transition leading-relaxed text-white" placeholder="مثال: جاوب على الأسئلة دي من قلبك الأول عشان تفتح الهدية! 💌" />
                        </div>

                        <div className="bg-rose-500/10 p-5 rounded-2xl border border-rose-500/20">
                            <h4 className="text-xs font-black uppercase tracking-widest text-rose-400 mb-4 block">إضافة سؤال جديد</h4>
                            <div className="flex flex-col md:flex-row gap-3">
                                <input value={tempQuiz.question} onChange={e=>setTempQuiz({...tempQuiz, question: e.target.value})} className="flex-1 bg-black/40 border border-white/10 p-3.5 rounded-xl text-sm focus:border-rose-500 outline-none transition font-bold text-white" placeholder="اكتب السؤال هنا (مثال: أكتر لحظة حبيتها بينا؟)"/>
                                <button onClick={(e) => { e.preventDefault(); if(tempQuiz.question) { addItem('quiz', tempQuiz, ()=>setTempQuiz({question:'', answer:''})); } }} disabled={!tempQuiz.question} className="md:w-auto w-full px-6 py-3.5 bg-rose-500 hover:bg-rose-600 disabled:opacity-50 text-white rounded-xl text-sm font-bold transition-all shadow-[0_5px_15px_rgba(244,63,94,0.3)] active:scale-95 flex items-center justify-center gap-2"><Plus size={18}/> إضافة</button>
                            </div>
                        </div>

                        {formData.quiz.length > 0 && (
                            <div className="space-y-4">
                                <label className="text-[10px] font-black uppercase tracking-widest opacity-50 block mt-6 border-b border-white/5 pb-2">الأسئلة المضافة ({formData.quiz.length})</label>
                                {formData.quiz.map((q, idx) => (
                                    <div key={q.id} className="bg-black/30 p-5 rounded-2xl border border-white/10 flex flex-col gap-4 relative group hover:border-rose-500/30 transition-colors shadow-inner">
                                        <div className="flex gap-1.5 justify-end">
                                            <button onClick={(e) => { e.preventDefault(); moveItemIndex('quiz', idx, -1); }} disabled={idx === 0} className="p-1.5 hover:bg-white/10 rounded-lg disabled:opacity-30 transition-colors text-white"><ChevronUp size={16}/></button>
                                            <button onClick={(e) => { e.preventDefault(); moveItemIndex('quiz', idx, 1); }} disabled={idx === formData.quiz.length - 1} className="p-1.5 hover:bg-white/10 rounded-lg disabled:opacity-30 transition-colors text-white"><ChevronDown size={16}/></button>
                                            <div className="w-px bg-white/10 mx-1 my-1"></div>
                                            <button onClick={(e) => { e.preventDefault(); removeItem('quiz', q.id); }} className="p-1.5 text-red-400 hover:bg-red-500 hover:text-white rounded-lg transition-colors"><Trash2 size={16}/></button>
                                        </div>
                                        <div>
                                            <label className="text-[9px] uppercase tracking-widest opacity-40 mb-1 block text-white">نص السؤال</label>
                                            <input 
                                                value={q.question || ''} 
                                                onChange={e => updateItem('quiz', q.id, 'question', e.target.value)} 
                                                className="w-full bg-transparent border-b-2 border-white/10 px-2 py-2 text-base font-bold text-rose-300 focus:border-rose-500 outline-none transition-colors" 
                                                placeholder="السؤال..."
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[9px] uppercase tracking-widest opacity-40 mb-1 block text-white">الإجابة المسبقة (اختياري)</label>
                                            <textarea 
                                                value={q.answer || ''} 
                                                onChange={e => updateItem('quiz', q.id, 'answer', e.target.value)} 
                                                className="w-full bg-black/40 border border-white/10 p-3 rounded-xl text-sm focus:border-rose-500 outline-none transition-colors resize-none h-20 text-gray-300" 
                                                placeholder="اتركها فارغة ليقوم الحبيب بالإجابة عليها بنفسه عند فتح الرابط."
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
                
                <div className="glass-panel p-6 md:p-8 rounded-[2.5rem] border border-indigo-500/20">
                    <div className="flex items-center gap-3 mb-6 border-b border-white/5 pb-4">
                        <div className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-400"><Calendar size={20}/></div>
                        <h3 className="font-black text-xl text-white">العدادات الزمنية</h3>
                    </div>
                    
                    <div className="space-y-6">
                        <div>
                            <label className="text-xs font-bold opacity-70 block mb-2">عنوان القسم</label>
                            <input value={formData.sectionTitles?.countdown || ''} onChange={e=>setFormData({...formData, sectionTitles: {...formData.sectionTitles, countdown: e.target.value}})} className="w-full bg-black/20 border border-white/10 p-3.5 rounded-xl text-sm font-bold focus:border-indigo-500 outline-none transition text-white" placeholder="مثال: باقي على الفرح (اختياري)" />
                        </div>
                        
                        <div className="bg-indigo-500/10 p-5 rounded-2xl border border-indigo-500/20">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-indigo-400 mb-3 block">إضافة عداد جديد</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                                <input value={tempTimer.label} onChange={e=>setTempTimer({...tempTimer, label: e.target.value})} className="bg-black/40 border border-white/10 p-3 rounded-xl text-sm focus:border-indigo-500 outline-none transition text-white" placeholder="وصف العداد (باقي على عيد ميلادك)"/>
                                <input type="datetime-local" value={tempTimer.date} onChange={e=>setTempTimer({...tempTimer, date: e.target.value})} className="bg-black/40 border border-white/10 p-3 rounded-xl text-sm focus:border-indigo-500 outline-none transition text-left dir-ltr text-white"/>
                            </div>
                            <button onClick={(e) => { e.preventDefault(); addItem('timers', (tempTimer.label && tempTimer.date) ? tempTimer : null, ()=>setTempTimer({label:'', date:''})); }} disabled={!tempTimer.label || !tempTimer.date} className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 disabled:bg-white/5 text-white rounded-xl text-sm font-bold transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"><Plus size={16}/> إضافة عداد</button>
                        </div>
                        
                        {formData.timers.length > 0 && (
                            <div className="space-y-3 mt-4">
                                {formData.timers.map((t, idx) => (
                                    <div key={t.id} className="bg-black/30 p-4 rounded-xl border border-white/10 flex flex-col md:flex-row md:items-center gap-4 relative group hover:border-indigo-500/30 transition-colors">
                                        <div className="flex md:flex-col gap-1 order-last md:order-first">
                                            <button onClick={(e) => { e.preventDefault(); moveItemIndex('timers', idx, -1); }} disabled={idx === 0} className="p-1.5 hover:bg-white/10 rounded-lg disabled:opacity-30 text-white"><ChevronUp size={14}/></button>
                                            <button onClick={(e) => { e.preventDefault(); moveItemIndex('timers', idx, 1); }} disabled={idx === formData.timers.length - 1} className="p-1.5 hover:bg-white/10 rounded-lg disabled:opacity-30 text-white"><ChevronDown size={14}/></button>
                                        </div>
                                        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                                            <div>
                                                <label className="text-[9px] opacity-40 uppercase block mb-1">الوصف</label>
                                                <input value={t.label || ''} onChange={e=>updateItem('timers', t.id, 'label', e.target.value)} className="w-full bg-transparent border-b border-white/10 px-1 py-1.5 text-sm font-bold outline-none focus:border-indigo-500 text-white transition-colors"/>
                                            </div>
                                            <div>
                                                <label className="text-[9px] opacity-40 uppercase block mb-1">التاريخ</label>
                                                <input type="datetime-local" value={t.date || ''} onChange={e=>updateItem('timers', t.id, 'date', e.target.value)} className="w-full bg-transparent border-b border-white/10 px-1 py-1.5 text-sm font-mono outline-none focus:border-indigo-500 text-indigo-300 dir-ltr text-left transition-colors"/>
                                            </div>
                                        </div>
                                        <button onClick={(e)=>{e.preventDefault(); removeItem('timers', t.id)}} className="absolute top-2 right-2 md:relative md:top-auto md:right-auto text-red-400 hover:bg-red-500 hover:text-white p-2 rounded-lg transition-colors"><Trash2 size={16}/></button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="glass-panel p-6 md:p-8 rounded-[2.5rem] border border-green-500/20">
                    <div className="flex items-center gap-3 mb-6 border-b border-white/5 pb-4">
                        <div className="p-2.5 rounded-xl bg-green-500/20 text-green-400"><Milestone size={20}/></div>
                        <h3 className="font-black text-xl text-white">التواريخ المهمة (Timeline)</h3>
                    </div>
                    
                    <div className="space-y-6">
                        <div>
                            <label className="text-xs font-bold opacity-70 block mb-2">عنوان القسم</label>
                            <input value={formData.sectionTitles?.timeline || ''} onChange={e=>setFormData({...formData, sectionTitles: {...formData.sectionTitles, timeline: e.target.value}})} className="w-full bg-black/20 border border-white/10 p-3.5 rounded-xl text-sm font-bold focus:border-green-500 outline-none transition text-white" placeholder="مثال: رحلتنا سوا 🚀" />
                        </div>
                        
                        <div className="bg-green-500/10 p-5 rounded-2xl border border-green-500/20">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-green-400 mb-3 block">إضافة تاريخ جديد</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                                <input type="date" value={tempTimeline.date} onChange={e=>setTempTimeline({...tempTimeline, date: e.target.value})} className="bg-black/40 border border-white/10 p-3 rounded-xl text-sm focus:border-green-500 outline-none transition text-left dir-ltr text-white"/>
                                <input value={tempTimeline.title} onChange={e=>setTempTimeline({...tempTimeline, title: e.target.value})} className="bg-black/40 border border-white/10 p-3 rounded-xl text-sm focus:border-green-500 outline-none transition text-white" placeholder="الذكرى (مثال: أول مرة نتقابل)"/>
                            </div>
                            <button onClick={(e) => { e.preventDefault(); addItem('timeline', (tempTimeline.title && tempTimeline.date) ? tempTimeline : null, ()=>setTempTimeline({date:'', title:''})); }} disabled={!tempTimeline.title || !tempTimeline.date} className="w-full py-3 bg-green-600 hover:bg-green-500 disabled:opacity-30 disabled:bg-white/5 text-white rounded-xl text-sm font-bold transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"><Plus size={16}/> إضافة للرحلة</button>
                        </div>
                        
                        {formData.timeline.length > 0 && (
                            <div className="space-y-3 mt-4 relative border-r-2 border-white/10 pr-4 mr-2">
                                {formData.timeline.map((t, idx) => (
                                    <div key={t.id} className="bg-black/30 p-4 rounded-xl border border-white/10 flex flex-col md:flex-row md:items-center gap-4 relative group hover:border-green-500/30 transition-colors ml-4 before:absolute before:w-4 before:h-px before:bg-white/20 before:right-[-20px] before:top-1/2">
                                        <div className="flex md:flex-col gap-1 order-last md:order-first">
                                            <button onClick={(e) => { e.preventDefault(); moveItemIndex('timeline', idx, -1); }} disabled={idx === 0} className="p-1.5 hover:bg-white/10 rounded-lg disabled:opacity-30 text-white"><ChevronUp size={14}/></button>
                                            <button onClick={(e) => { e.preventDefault(); moveItemIndex('timeline', idx, 1); }} disabled={idx === formData.timeline.length - 1} className="p-1.5 hover:bg-white/10 rounded-lg disabled:opacity-30 text-white"><ChevronDown size={14}/></button>
                                        </div>
                                        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                                            <div>
                                                <label className="text-[9px] opacity-40 uppercase block mb-1">الحدث / الذكرى</label>
                                                <input value={t.title || ''} onChange={e=>updateItem('timeline', t.id, 'title', e.target.value)} className="w-full bg-transparent border-b border-white/10 px-1 py-1.5 text-sm font-bold outline-none focus:border-green-500 text-white transition-colors"/>
                                            </div>
                                            <div>
                                                <label className="text-[9px] opacity-40 uppercase block mb-1">التاريخ</label>
                                                <input type="date" value={t.date || ''} onChange={e=>updateItem('timeline', t.id, 'date', e.target.value)} className="w-full bg-transparent border-b border-white/10 px-1 py-1.5 text-sm font-mono outline-none focus:border-green-500 text-green-300 dir-ltr text-left transition-colors"/>
                                            </div>
                                        </div>
                                        <button onClick={(e)=>{e.preventDefault(); removeItem('timeline', t.id)}} className="absolute top-2 left-2 md:relative md:top-auto md:left-auto text-red-400 hover:bg-red-500 hover:text-white p-2 rounded-lg transition-colors"><Trash2 size={16}/></button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="glass-panel p-6 md:p-8 rounded-[2.5rem] border border-pink-500/20">
                        <div className="flex items-center gap-3 mb-6 border-b border-white/5 pb-4">
                            <div className="p-2 rounded-xl bg-pink-500/20 text-pink-400"><Infinity size={18}/></div>
                            <h3 className="font-black text-lg text-white">الشريط المتحرك</h3>
                        </div>
                        <input value={formData.sectionTitles?.marquees || ''} onChange={e=>setFormData({...formData, sectionTitles: {...formData.sectionTitles, marquees: e.target.value}})} className="w-full bg-black/20 border border-white/10 p-3.5 rounded-xl mb-4 text-sm font-bold text-pink-300 outline-none focus:border-pink-500" placeholder="عنوان القسم" />
                        
                        <div className="bg-pink-500/5 p-4 rounded-2xl border border-pink-500/10 mb-4">
                            <input value={tempMarquee.text} onChange={e=>setTempMarquee({...tempMarquee, text: e.target.value})} className="w-full bg-black/40 border border-white/10 p-3 rounded-xl text-sm mb-3 outline-none focus:border-pink-500 text-white" placeholder="اكتب جملة لتتحرك..."/>
                            <IconGrid selected={tempMarquee.icon} onSelect={icon => setTempMarquee({...tempMarquee, icon})} />
                            <button onClick={(e) => { e.preventDefault(); addItem('marquees', tempMarquee.text?tempMarquee:null, ()=>setTempMarquee({...tempMarquee, text:''})); }} disabled={!tempMarquee.text} className="w-full py-2.5 mt-4 bg-pink-600 hover:bg-pink-500 disabled:opacity-30 disabled:bg-white/5 text-white rounded-xl text-sm font-bold flex justify-center items-center gap-2 transition-all active:scale-95"><Plus size={16}/> إضافة</button>
                        </div>
                        
                        <div className="space-y-2 mt-4 max-h-[300px] overflow-y-auto custom-scrollbar pr-2">
                            {formData.marquees.map((m, idx) => {
                                const DynamicIcon = ICON_LIBRARY[m.icon] || Heart;
                                return (
                                <div key={m.id} className="bg-black/30 p-2.5 rounded-xl border border-white/10 flex items-center gap-3 relative group focus-within:border-pink-500/50 transition-colors">
                                    <div className="flex flex-col gap-0.5 shrink-0">
                                       <button onClick={(e) => { e.preventDefault(); moveItemIndex('marquees', idx, -1); }} disabled={idx === 0} className="p-1 bg-black/40 text-white rounded hover:bg-pink-500 disabled:opacity-30 transition"><ChevronUp size={12}/></button>
                                       <button onClick={(e) => { e.preventDefault(); moveItemIndex('marquees', idx, 1); }} disabled={idx === formData.marquees.length - 1} className="p-1 bg-black/40 text-white rounded hover:bg-pink-500 disabled:opacity-30 transition"><ChevronDown size={12}/></button>
                                    </div>
                                    <div className="p-2 bg-pink-500/10 rounded-lg text-pink-400 shrink-0"><DynamicIcon size={14}/></div>
                                    <input value={m.text || ''} onChange={e=>updateItem('marquees', m.id, 'text', e.target.value)} className="w-full bg-transparent border-none p-1 text-sm outline-none text-white font-medium placeholder-gray-600" placeholder="الجملة..."/>
                                    <button onClick={(e)=>{e.preventDefault(); removeItem('marquees', m.id)}} className="text-red-400 hover:bg-red-500 hover:text-white p-2 rounded-lg shrink-0 transition-colors"><Trash2 size={14}/></button>
                                </div>
                            )})}
                        </div>
                    </div>

                    <div className="glass-panel p-6 md:p-8 rounded-[2.5rem] border border-yellow-500/20">
                        <div className="flex items-center gap-3 mb-6 border-b border-white/5 pb-4">
                            <div className="p-2 rounded-xl bg-yellow-500/20 text-yellow-400"><Smile size={18}/></div>
                            <h3 className="font-black text-lg text-white">الكروت القلابة</h3>
                        </div>
                        <input value={formData.sectionTitles?.cards || ''} onChange={e=>setFormData({...formData, sectionTitles: {...formData.sectionTitles, cards: e.target.value}})} className="w-full bg-black/20 border border-white/10 p-3.5 rounded-xl mb-4 text-sm font-bold text-yellow-300 outline-none focus:border-yellow-500" placeholder="عنوان القسم" />
                        
                        <div className="bg-yellow-500/5 p-4 rounded-2xl border border-yellow-500/10 mb-4">
                            <IconGrid selected={tempFlip.icon} onSelect={icon => setTempFlip({...tempFlip, icon})} />
                            <input value={tempFlip.hint} onChange={e=>setTempFlip({...tempFlip, hint: e.target.value})} className="w-full bg-black/40 border border-white/10 p-3 rounded-xl text-sm mt-4 mb-3 outline-none focus:border-yellow-500 text-white" placeholder="النص الظاهر من الخارج..."/>
                            <textarea value={tempFlip.message} onChange={e=>setTempFlip({...tempFlip, message: e.target.value})} className="w-full bg-black/40 border border-white/10 p-3 rounded-xl text-sm h-16 resize-none outline-none focus:border-yellow-500 text-white" placeholder="الرسالة المخفية بالداخل..."/>
                            <button onClick={(e) => { e.preventDefault(); addItem('flipCards', tempFlip.message?tempFlip:null, ()=>setTempFlip({...tempFlip, message:'', hint:''})); }} disabled={!tempFlip.message} className="w-full py-2.5 mt-3 bg-yellow-600 hover:bg-yellow-500 disabled:opacity-30 disabled:bg-white/5 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-95"><Plus size={16}/> إضافة كارت</button>
                        </div>
                    </div>
                </div>
                
                {formData.flipCards.length > 0 && (
                    <div className="glass-panel p-6 rounded-[2rem] border border-white/5 mt-[-1.5rem]">
                        <h4 className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-4 block">الكروت المضافة ({formData.flipCards.length})</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {formData.flipCards.map((c, idx) => {
                                const DynIcon = ICON_LIBRARY[c.icon] || Star;
                                return (
                                <div key={c.id} className="bg-black/30 p-4 rounded-2xl border border-white/10 flex flex-col gap-3 relative group hover:border-yellow-500/30 transition-colors">
                                    <div className="absolute top-3 left-3 flex gap-1.5 z-10">
                                        <div className="flex bg-black/60 rounded-lg overflow-hidden border border-white/10">
                                            <button onClick={(e) => { e.preventDefault(); moveItemIndex('flipCards', idx, -1); }} disabled={idx === 0} className="p-1.5 text-white hover:bg-yellow-500 disabled:opacity-30 transition-colors"><ChevronRight size={12}/></button>
                                            <button onClick={(e) => { e.preventDefault(); moveItemIndex('flipCards', idx, 1); }} disabled={idx === formData.flipCards.length - 1} className="p-1.5 text-white hover:bg-yellow-500 disabled:opacity-30 border-r border-white/10 transition-colors"><ChevronLeft size={12}/></button>
                                        </div>
                                        <button onClick={(e)=>{e.preventDefault(); removeItem('flipCards', c.id)}} className="text-red-400 hover:bg-red-500 hover:text-white p-1.5 bg-black/60 border border-white/10 rounded-lg transition-colors"><Trash2 size={12}/></button>
                                    </div>
                                    
                                    <div className="flex items-center gap-2 text-yellow-400 mb-1"><DynIcon size={16}/> <span className="text-[9px] uppercase tracking-widest font-black opacity-50 text-white">تعديل الكارت</span></div>
                                    
                                    <div>
                                        <label className="text-[9px] opacity-40 block mb-1">النص الظاهر</label>
                                        <input value={c.hint || ''} onChange={e=>updateItem('flipCards', c.id, 'hint', e.target.value)} className="w-full bg-transparent border-b border-white/10 px-1 py-1.5 text-sm font-bold outline-none focus:border-yellow-500 text-white transition-colors" placeholder="النص الظاهر..."/>
                                    </div>
                                    <div>
                                        <label className="text-[9px] opacity-40 block mb-1 mt-1">الرسالة المخفية</label>
                                        <textarea value={c.message || ''} onChange={e=>updateItem('flipCards', c.id, 'message', e.target.value)} className="w-full bg-black/40 border border-white/10 p-2 rounded-xl text-sm outline-none focus:border-yellow-500 h-20 resize-none text-gray-300 transition-colors custom-scrollbar" placeholder="الرسالة..."/>
                                    </div>
                                </div>
                            )})}
                        </div>
                    </div>
                )}
             </div>
          )}

          {step === 4 && (
            <div className="animate-fade-in space-y-8 max-w-2xl mx-auto text-center">
                
               <div className="glass-panel p-6 md:p-8 rounded-[2.5rem] text-right mb-6">
                    <label className="text-lg font-black mb-6 flex items-center gap-3 text-white"><ListOrdered size={20} className="text-indigo-400"/> ترتيب أقسام الصفحة</label>
                    <p className="text-xs opacity-60 mb-6 font-medium leading-relaxed">حدد الترتيب الذي سيظهر به المحتوى للعميل (الأعلى يظهر أولاً).</p>
                    <div className="space-y-3">
                        {formData.sectionOrder.map((sec, idx) => (
                            <div key={sec} className="flex items-center justify-between bg-black/40 p-4 rounded-2xl border border-white/5 transition-all hover:bg-black/60 hover:border-white/20 group">
                                <span className="text-sm font-bold text-white flex items-center gap-2"><div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-[10px] text-gray-400 font-mono">{idx + 1}</div> {SECTION_NAMES[sec]}</span>
                                <div className="flex gap-2">
                                    <button onClick={(e) => { e.preventDefault(); moveSection(idx, -1); }} disabled={idx === 0} className="p-2 disabled:opacity-20 hover:bg-white/10 rounded-lg text-white transition bg-white/5"><ChevronUp size={16}/></button>
                                    <button onClick={(e) => { e.preventDefault(); moveSection(idx, 1); }} disabled={idx === formData.sectionOrder.length - 1} className="p-2 disabled:opacity-20 hover:bg-white/10 rounded-lg text-white transition bg-white/5"><ChevronDown size={16}/></button>
                                </div>
                            </div>
                        ))}
                    </div>
               </div>

               <div className="glass-panel p-6 md:p-8 rounded-[2.5rem] text-right space-y-6">
                   <div className="flex items-center gap-3 mb-6 border-b border-white/5 pb-4">
                       <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400"><Lock size={20}/></div>
                       <h3 className="font-black text-xl text-white">الرسالة السرية النهائية</h3>
                   </div>
                   
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                       <div>
                            <label className="text-[10px] font-black uppercase tracking-widest opacity-50 block mb-2 text-purple-300">النص على الزر أسفل الصفحة</label>
                            <input value={formData.secretButtonLabel} onChange={e=>setFormData({...formData, secretButtonLabel: e.target.value})} className="w-full bg-black/40 border border-white/10 p-3.5 rounded-xl text-sm font-bold outline-none focus:border-purple-500 transition text-white" placeholder="مثال: لدي رسالة سرية لك 🔒" />
                       </div>
                       <div>
                            <label className="text-[10px] font-black uppercase tracking-widest opacity-50 block mb-2 text-purple-300">عنوان نافذة الرسالة</label>
                            <input value={formData.secretModalTitle} onChange={e=>setFormData({...formData, secretModalTitle: e.target.value})} className="w-full bg-black/40 border border-white/10 p-3.5 rounded-xl text-sm font-bold outline-none focus:border-purple-500 transition text-white" placeholder="مثال: رسالة خاصة 💌" />
                       </div>
                   </div>

                   <div>
                       <label className="text-[10px] font-black uppercase tracking-widest opacity-50 block mb-2 text-purple-300">محتوى الرسالة (يدعم الأسطر المتعددة والإيموجي)</label>
                       <textarea value={formData.secretMessage} onChange={e=>setFormData({...formData, secretMessage: e.target.value})} className="w-full bg-black/40 border border-white/10 p-5 rounded-2xl text-sm outline-none focus:border-purple-500 transition h-32 resize-none custom-scrollbar leading-relaxed text-white" placeholder="اكتب الرسالة السرية هنا..." />
                   </div>
                   
                   {!isClientMode && (
                       <div className="mt-8 pt-6 border-t border-white/10">
                            <label className="flex items-center justify-between cursor-pointer group bg-black/20 p-4 rounded-xl border border-white/5 hover:bg-white/5 transition-colors">
                                <div>
                                    <div className="text-sm font-bold flex items-center gap-2 text-white group-hover:text-yellow-400 transition-colors"><Globe size={16}/> نشر في معرض الأعمال</div>
                                    <p className="text-[10px] opacity-50 mt-1">عرض كنموذج في صفحة الموقع الرئيسية لجذب عملاء.</p>
                                </div>
                                <input type="checkbox" checked={formData.showInPortfolio} onChange={e=>setFormData({...formData, showInPortfolio: e.target.checked})} className="w-5 h-5 accent-yellow-500"/>
                            </label>
                            
                            {formData.showInPortfolio && (
                                <div className="mt-4 animate-fade-in pl-4 border-r-2 border-yellow-500/50">
                                    <label className="text-[10px] font-black uppercase tracking-widest block mb-2 text-yellow-400">الاسم الظاهر في المعرض (للحفاظ على الخصوصية)</label>
                                    <input value={formData.portfolioTitle} onChange={e=>setFormData({...formData, portfolioTitle: e.target.value})} className="w-full bg-yellow-500/10 border border-yellow-500/20 p-3.5 rounded-xl text-sm font-bold outline-none focus:border-yellow-500 text-yellow-100 placeholder-yellow-700/50 transition" placeholder="مثال: هدية عيد ميلاد (يظهر بدون أسماء حقيقية)" />
                                </div>
                            )}
                       </div>
                   )}
               </div>
               
               <div className="pt-4">
                   <div className="w-20 h-20 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_0_30px_rgba(34,197,94,0.3)] animate-bounce-slow"><CheckCircle size={40}/></div>
                   <h3 className="text-3xl font-black font-alexandria mb-8 text-white drop-shadow-md">كل حاجة جاهزة! ✨</h3>
                   <button onClick={handleSave} disabled={saving} className="w-full max-w-sm mx-auto py-5 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 rounded-[1.5rem] font-bold text-white shadow-[0_10px_40px_rgba(16,185,129,0.4)] hover:shadow-[0_15px_50px_rgba(16,185,129,0.6)] hover:-translate-y-1 transition-all active:scale-95 text-lg flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed">
                       {saving ? <><Loader2 size={24} className="animate-spin" /> جاري الحفظ والتأمين...</> : (isClientMode ? 'حفظ التعديلات بأمان' : 'حفظ وتأكيد البيانات 🔗')}
                   </button>
                   {!isClientMode && <p className="text-xs opacity-40 mt-4 font-bold text-green-400">ملاحظة: سيتم الحفاظ على الرابط الأصلي والـ QR Code الخاص بالعميل كما هو.</p>}
               </div>
            </div>
          )}

        </div>
        
        {step < 4 && (
            <div className="p-6 border-t border-white/5 bg-black/20 flex justify-between items-center">
                <button onClick={(e) => { e.preventDefault(); setStep(s=>Math.max(1, s-1)); }} className={`px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-colors ${step === 1 ? 'opacity-0 pointer-events-none' : 'bg-white/5 text-white hover:bg-white/10'}`}><ChevronRight size={18}/> السابق</button>
                
                <div className="flex gap-1.5 md:hidden">
                    {[1,2,3,4].map(s => <div key={s} className={`w-2 h-2 rounded-full transition-all duration-300 ${step===s ? 'bg-indigo-500 scale-150' : 'bg-white/20'}`}></div>)}
                </div>

                <button onClick={(e) => { e.preventDefault(); setStep(s=>Math.min(4, s+1)); }} className="px-8 py-3 bg-white text-black rounded-xl font-bold flex items-center gap-2 hover:bg-gray-200 transition-transform active:scale-95 shadow-lg">التالي <ChevronLeft size={18}/></button>
            </div>
        )}
      </div>
    </div>
  );
};

export default MemoryEditor;
