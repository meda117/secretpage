import React, { useState, useEffect, useMemo } from 'react';
import {
  collection,
  getDocs,
  updateDoc,
  doc,
  setDoc,
  getDoc,
  query,
  orderBy,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { db, auth } from '../config/firebase.js';
import { CLOUDINARY_CLOUD_NAME, CLOUDINARY_UPLOAD_PRESET } from '../utils/helpers.js';
import {
  buildEncryptedMemoryBundle,
  importAesKeyFromBase64,
  decryptJson,
  validateUploadFile,
  sanitizeExternalUrl,
} from '../utils/security.js';
import {
  LayoutDashboard,
  Users,
  Crown,
  BarChart3,
  Plus,
  LogOut,
  Eye,
  Edit3,
  Trash2,
  Link as LinkIcon,
  MessageCircle,
  Phone,
  Clock,
  CheckCircle,
  RefreshCw,
  X,
  Calendar,
  Activity,
  Menu,
  Settings,
  Save,
  Facebook,
  Instagram,
  PieChart,
  UploadCloud,
  Loader2,
  Shield,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';

const TikTokIcon = ({ size = 24, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.04.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 2.78-1.15 5.54-3.33 7.39-2.23 1.89-5.36 2.5-8.15 1.76-2.83-.75-5.22-2.73-6.22-5.46-.99-2.72-.6-5.83 1.05-8.21 1.66-2.39 4.39-3.79 7.23-3.83v4.06c-1.34.01-2.72.63-3.48 1.76-.78 1.17-.89 2.72-.25 3.96.65 1.25 1.94 2.11 3.32 2.27 1.4.16 2.87-.27 3.86-1.16 1.01-.9 1.46-2.3 1.46-3.66 0-5.2 0-10.4.01-15.59z" />
  </svg>
);

const AdminDashboard = ({ onLogOut, onCreateNew, onEdit, isDarkMode }) => {
  const [memories, setMemories] = useState([]);
  const [visits, setVisits] = useState([]);
  const [leads, setLeads] = useState([]);
  const [activeTab, setActiveTab] = useState('memories');
  const [selectedLead, setSelectedLead] = useState(null);
  const [showArchivedMemories, setShowArchivedMemories] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [siteSettings, setSiteSettings] = useState({
    name: 'SecretPage',
    desc: '',
    whatsapp: '',
    facebook: '',
    instagram: '',
    tiktok: '',
    logoUrl: '',
  });
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isMigrating, setIsMigrating] = useState(false);
  const [loadingEditId, setLoadingEditId] = useState(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  const loadAllAdminData = async () => {
    if (!db) return;

    // Fetch public shells + legacy v1 docs
    const snapMemories = await getDocs(query(collection(db, 'memories'), orderBy('createdAt', 'desc')));
    const publicMap = new Map();
    snapMemories.docs.forEach((d) => {
      publicMap.set(d.id, { id: d.id, ...d.data() });
    });

    // Fetch admin-only encrypted index records (v2)
    const adminMap = new Map();
    try {
      const snapAdminMemories = await getDocs(collection(db, 'admin_memories'));
      snapAdminMemories.docs.forEach((d) => {
        adminMap.set(d.id, { id: d.id, ...d.data() });
      });
    } catch (e) {
      console.error('Error reading admin_memories:', e);
    }

    // Merge: admin_memories provides private metadata (titles, names, passwords, vault keys) for v2 docs
    const merged = [];
    publicMap.forEach((pubData, id) => {
      const adminRec = adminMap.get(id);
      if (adminRec) {
        merged.push({
          ...pubData,
          ...adminRec,
          id,
          securityVersion: 2,
          _adminRecord: adminRec,
        });
      } else {
        merged.push({
          ...pubData,
          id,
          securityVersion: pubData.securityVersion || 1,
        });
      }
    });

    setMemories(merged);

    const snapLeads = await getDocs(query(collection(db, 'leads'), orderBy('createdAt', 'desc')));
    setLeads(snapLeads.docs.map((d) => ({ id: d.id, ...d.data() })));

    const snapVisits = await getDocs(query(collection(db, 'visits')));
    setVisits(snapVisits.docs.map((d) => ({ id: d.id, ...d.data() })));

    const snapSettings = await getDoc(doc(db, 'settings', 'website'));
    if (snapSettings.exists()) {
      setSiteSettings((prev) => ({ ...prev, ...snapSettings.data() }));
    }
  };

  useEffect(() => {
    let unsubscribe;
    if (!db || !auth) return;
    unsubscribe = onAuthStateChanged(auth, async (user) => {
      // Strictly reject anonymous or unverified sessions
      if (!user || user.isAnonymous) {
        onLogOut();
        return;
      }
      try {
        const adminSnap = await getDoc(doc(db, 'admins', user.uid));
        if (!adminSnap.exists() || adminSnap.data()?.role !== 'admin' || !adminSnap.data()?.active) {
          onLogOut();
          return;
        }
        await loadAllAdminData();
      } catch (err) {
        console.error('Admin verification/load error:', err);
      }
    });
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [onLogOut]);

  const statsInfo = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const thisMonth = new Date().toISOString().slice(0, 7);
    const dailyVisits = visits.filter((v) => v.date === today && !v.isArchived).length;
    const monthlyVisits = visits.filter((v) => v.month === thisMonth && !v.isArchived).length;
    const totalVisits = visits.filter((v) => !v.isArchived).length;
    const totalLeads = leads.filter((l) => !l.isArchived).length;

    const sources = {
      Facebook: 0,
      Instagram: 0,
      TikTok: 0,
      Google: 0,
      WhatsApp: 0,
      Direct: 0,
      Other: 0,
    };
    visits
      .filter((v) => !v.isArchived)
      .forEach((v) => {
        if (v.source && sources[v.source] !== undefined) sources[v.source]++;
        else if (v.source) sources.Other++;
        else sources.Direct++;
      });

    return { dailyVisits, monthlyVisits, totalVisits, totalLeads, sources };
  }, [visits, leads]);

  // Open a memory in MemoryEditor (decrypts v2 vault automatically for Admin)
  const handleEditMemory = async (mem) => {
    if (mem.securityVersion !== 2) {
      onEdit(mem);
      return;
    }

    setLoadingEditId(mem.id);
    try {
      const adminRec = mem._adminRecord || mem;
      const pubSnap = await getDoc(doc(db, 'memories', mem.id));
      const pubData = pubSnap.exists() ? pubSnap.data() : {};

      let decryptedContent = {};
      if (adminRec.viewVaultId && adminRec.dekB64) {
        const vaultSnap = await getDoc(doc(db, 'memories', mem.id, 'vault', adminRec.viewVaultId));
        if (vaultSnap.exists() && vaultSnap.data()?.encryptedContent) {
          const dekKey = await importAesKeyFromBase64(adminRec.dekB64);
          decryptedContent = await decryptJson(vaultSnap.data().encryptedContent, dekKey);
        }
      }

      onEdit({
        ...pubData,
        ...decryptedContent,
        id: mem.id,
        password: adminRec.password || '',
        editPassword: adminRec.editPassword || '',
        showInPortfolio: Boolean(adminRec.showInPortfolio),
        portfolioTitle: adminRec.portfolioTitle || '',
        isArchived: Boolean(adminRec.isArchived),
        allowChat: Boolean(pubData.allowChat ?? adminRec.allowChat),
        allowVoiceCall: Boolean(pubData.allowVoiceCall ?? adminRec.allowVoiceCall),
        allowAppInstall: Boolean(pubData.allowAppInstall ?? adminRec.allowAppInstall),
        allowGames: Boolean(pubData.allowGames ?? adminRec.allowGames),
        securityVersion: 2,
        _adminRecord: adminRec,
      });
    } catch (err) {
      console.error('Error decrypting memory for admin edit:', err);
      alert('تعذر فك تشفير الذكرى للتعديل.');
    }
    setLoadingEditId(null);
  };

  // Migrate a single legacy v1 memory -> v2 Encrypted Vault (Zero downtime, same ID / QR code!)
  const migrateMemoryToV2 = async (mem) => {
    const rawSnap = await getDoc(doc(db, 'memories', mem.id));
    if (!rawSnap.exists()) return false;
    const rawData = rawSnap.data();
    if (rawData.securityVersion === 2) return true;

    const bundle = await buildEncryptedMemoryBundle({
      memoryId: mem.id,
      fullData: rawData,
      viewPassword: rawData.password || '0000',
      editPassword: rawData.editPassword || '',
    });

    const batch = writeBatch(db);
    // 1. Write encrypted vault
    batch.set(doc(db, 'memories', mem.id, 'vault', bundle.viewVaultId), {
      ...bundle.viewVaultDoc,
      updatedAt: serverTimestamp(),
    });
    // 2. Write encrypted live state (with encrypted existing chat history)
    batch.set(doc(db, 'memories', mem.id, 'vault', bundle.viewVaultId, 'live', 'state'), {
      ...bundle.liveStateDoc,
      updatedAt: serverTimestamp(),
    });
    // 3. Write edit vault if editPassword exists
    if (bundle.editVaultId && bundle.editVaultDoc) {
      batch.set(doc(db, 'memories', mem.id, 'edit_vault', bundle.editVaultId), {
        ...bundle.editVaultDoc,
        updatedAt: serverTimestamp(),
      });
    }
    // 4. Write private rules-only security metadata
    batch.set(doc(db, 'memories', mem.id, '_meta', 'security'), {
      ...bundle.metaSecurityDoc,
      updatedAt: serverTimestamp(),
    });
    // 5. Write admin-only index record
    batch.set(doc(db, 'admin_memories', mem.id), {
      ...bundle.adminRecordDoc,
      createdAt: rawData.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    // 6. Overwrite public memories/{id} with ONLY safe public shell (strips passwords, photos, messages, chats!)
    batch.set(doc(db, 'memories', mem.id), {
      ...bundle.publicDoc,
      createdAt: rawData.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return true;
  };

  const handleMigrateAllLegacy = async () => {
    const legacyList = memories.filter((m) => m.securityVersion !== 2);
    if (legacyList.length === 0) return;
    if (
      !window.confirm(
        `سيتم تشفير ${legacyList.length} ذكرى قديمة وترقيتها لنظام الخزنة المشفرة (v2 Vault).\n\nكل الروابط ورموز الـ QR الحالية وكلمات المرور ستظل تعمل بنفس الشكل تماماً بدون أي تغيير. هل تريد المتابعة؟`
      )
    ) {
      return;
    }

    setIsMigrating(true);
    let successCount = 0;
    try {
      for (const mem of legacyList) {
        await migrateMemoryToV2(mem);
        successCount++;
      }
      await loadAllAdminData();
      alert(`تم تشفير وترقية ${successCount} ذكرى بنجاح! 🛡️`);
    } catch (err) {
      console.error('Migration error:', err);
      alert(`تمت ترقية ${successCount} ذكرى، وحدث خطأ في إحدى الصفحات: ${err.message}`);
    }
    setIsMigrating(false);
  };

  const handleMigrateSingle = async (mem) => {
    if (
      !window.confirm(
        `ترقية "${mem.memoryTitle || mem.recipientName}" للتشفير الكامل (v2 Vault)؟\nالرابط والـ QR وكلمة المرور لن تتغير.`
      )
    ) {
      return;
    }
    setIsMigrating(true);
    try {
      await migrateMemoryToV2(mem);
      await loadAllAdminData();
      alert('تمت الترقية والتشفير بنجاح! 🛡️');
    } catch (err) {
      console.error('Single migration error:', err);
      alert('فشلت الترقية: ' + err.message);
    }
    setIsMigrating(false);
  };

  const handleAction = async (action, id, data = null) => {
    try {
      const targetMem = memories.find((m) => m.id === id);
      const isV2 = targetMem?.securityVersion === 2;

      if (action === 'archiveMemory') {
        if (!window.confirm('تأكيد أرشفة الذكرى؟')) return;
        await updateDoc(doc(db, 'memories', id), { isArchived: true });
        if (isV2) await updateDoc(doc(db, 'admin_memories', id), { isArchived: true });
        setMemories((m) => m.map((x) => (x.id === id ? { ...x, isArchived: true } : x)));
      } else if (action === 'restoreMemory') {
        await updateDoc(doc(db, 'memories', id), { isArchived: false });
        if (isV2) await updateDoc(doc(db, 'admin_memories', id), { isArchived: false });
        setMemories((m) => m.map((x) => (x.id === id ? { ...x, isArchived: false } : x)));
      } else if (action === 'toggleFeature') {
        const { feature, value } = data;
        await updateDoc(doc(db, 'memories', id), { [feature]: value });
        if (isV2) await updateDoc(doc(db, 'admin_memories', id), { [feature]: value });
        setMemories((m) => m.map((x) => (x.id === id ? { ...x, [feature]: value } : x)));
      } else if (action === 'archiveLead') {
        if (!window.confirm('تأكيد أرشفة الطلب؟')) return;
        await updateDoc(doc(db, 'leads', id), { isArchived: true });
        setLeads((l) => l.map((x) => (x.id === id ? { ...x, isArchived: true } : x)));
        if (selectedLead?.id === id) setSelectedLead(null);
      } else if (action === 'toggleLeadStatus') {
        const newStatus = data === 'completed' ? 'pending' : 'completed';
        await updateDoc(doc(db, 'leads', id), { status: newStatus });
        setLeads((l) => l.map((x) => (x.id === id ? { ...x, status: newStatus } : x)));
        if (selectedLead?.id === id) setSelectedLead((prev) => ({ ...prev, status: newStatus }));
      }
    } catch (error) {
      console.error('Action error:', error);
      alert('حدث خطأ أثناء تنفيذ الإجراء.');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      const cleanSettings = Object.fromEntries(
        Object.entries(siteSettings).filter(([_, v]) => v !== undefined)
      );

      if (cleanSettings.whatsapp) {
        let wa = cleanSettings.whatsapp;
        if (wa.includes('wa.me/')) wa = wa.split('wa.me/')[1];
        if (wa.includes('whatsapp.com/send')) {
          try {
            wa = new URL(wa).searchParams.get('phone') || wa;
          } catch {}
        }
        wa = wa.replace(/[^\d]/g, '');
        cleanSettings.whatsapp = wa;
      }

      ['facebook', 'instagram', 'tiktok'].forEach((platform) => {
        if (cleanSettings[platform]) {
          cleanSettings[platform] = sanitizeExternalUrl(cleanSettings[platform]);
        }
      });

      if (cleanSettings.logoUrl) {
        cleanSettings.logoUrl = sanitizeExternalUrl(cleanSettings.logoUrl);
      }

      await setDoc(doc(db, 'settings', 'website'), cleanSettings, { merge: true });
      setSiteSettings(cleanSettings);
      alert('تم حفظ إعدادات الموقع بنجاح!');
    } catch (error) {
      console.error('Save settings error:', error);
      alert('حدث خطأ أثناء الحفظ. تأكد من صلاحيات الأدمن في Firestore.');
    }
    setIsSavingSettings(false);
  };

  const copyLink = (id) => {
    const url = `${window.location.origin}${window.location.pathname}?id=${id}`;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard
        .writeText(url)
        .then(() => alert(`تم النسخ:\n${url}`))
        .catch(() => alert(`انسخ يدوياً:\n${url}`));
    } else {
      alert(`انسخ يدوياً:\n${url}`);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const check = validateUploadFile(file, 'image');
    if (!check.valid) {
      alert(check.error);
      return;
    }
    setIsUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
      const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/upload`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (data.secure_url) {
        setSiteSettings({ ...siteSettings, logoUrl: data.secure_url });
      }
    } catch (err) {
      console.error('Logo upload error', err);
      alert('فشل رفع اللوجو، يرجى المحاولة مرة أخرى.');
    }
    setIsUploadingLogo(false);
  };

  const tabs = [
    { id: 'memories', label: 'الذكريات', icon: LayoutDashboard },
    {
      id: 'leads',
      label: 'الطلبات',
      icon: Users,
      count: leads.filter((l) => !l.isArchived && l.status === 'pending').length,
    },
    { id: 'features', label: 'إعدادات المميزات', icon: Crown },
    { id: 'stats', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'إعدادات الموقع', icon: Settings },
  ];

  const activeMemories = memories.filter((m) =>
    showArchivedMemories ? m.isArchived : !m.isArchived
  );
  const legacyCount = memories.filter((m) => m.securityVersion !== 2).length;
  const encryptedCount = memories.filter((m) => m.securityVersion === 2).length;

  return (
    <div
      dir="rtl"
      className={`min-h-screen font-[Cairo] ${
        isDarkMode ? 'bg-[#0a0a0f] text-gray-200' : 'bg-gray-50 text-gray-800'
      }`}
    >
      <style>{`
        .admin-card { background: ${isDarkMode ? '#15151a' : '#ffffff'}; border: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); }
        .admin-header { background: ${isDarkMode ? 'rgba(10,10,15,0.8)' : 'rgba(255,255,255,0.8)'}; backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); border-bottom: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}; }
        body { -webkit-tap-highlight-color: transparent; }
      `}</style>

      <header className="admin-header sticky top-0 z-40 w-full px-4 sm:px-8 py-4 flex justify-between items-center transition-colors">
        <div className="flex items-center gap-2 font-black text-xl font-alexandria tracking-tight">
          <div className="w-8 h-8 rounded-lg bg-gray-900 dark:bg-white flex items-center justify-center text-white dark:text-gray-900 shadow-md">
            <Crown size={16} strokeWidth={3} />
          </div>
          <span>
            Secret<span className="text-gray-400">Admin</span>
          </span>
        </div>

        <div className="hidden md:flex items-center gap-1 bg-gray-100 dark:bg-white/5 p-1 rounded-xl">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-[#25252d] text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <tab.icon size={16} /> {tab.label}
              {tab.count > 0 && (
                <span className="bg-rose-500 text-white text-[10px] px-1.5 py-0.5 rounded-md ml-1">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => loadAllAdminData()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-bold text-gray-500 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-colors"
            title="تحديث البيانات"
          >
            <RefreshCw size={16} /> <span className="hidden md:inline">تحديث</span>
          </button>
          <button
            onClick={onLogOut}
            className="hidden md:flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold text-gray-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
          >
            <LogOut size={16} /> خروج آمن
          </button>
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg"
          >
            <Menu size={24} />
          </button>
        </div>
      </header>

      {isMobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <div
            className={`absolute top-16 left-4 right-4 p-2 rounded-2xl shadow-xl animate-fade-in ${
              isDarkMode
                ? 'bg-[#15151a] border border-white/10'
                : 'bg-white border border-gray-100'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between p-4 rounded-xl text-sm font-bold mb-1 transition-colors ${
                  activeTab === tab.id
                    ? isDarkMode
                      ? 'bg-[#25252d] text-white'
                      : 'bg-gray-100 text-gray-900'
                    : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  <tab.icon size={18} /> {tab.label}
                </div>
                {tab.count > 0 && (
                  <span className="bg-rose-500 text-white text-[10px] px-2 py-1 rounded-md">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
            <div className="h-px bg-gray-100 dark:bg-white/5 my-2"></div>
            <button
              onClick={onLogOut}
              className="w-full flex items-center gap-3 p-4 rounded-xl text-sm font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
            >
              <LogOut size={18} /> تسجيل الخروج الآمن
            </button>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto p-4 sm:p-8 animate-fade-in pb-24">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black font-alexandria mb-1 text-gray-900 dark:text-white">
              {tabs.find((t) => t.id === activeTab)?.label}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {activeTab === 'memories' && 'إدارة صفحات العملاء والذكريات النشطة والمشفرة.'}
              {activeTab === 'leads' && 'متابعة طلبات العملاء الجدد.'}
              {activeTab === 'features' && 'التحكم في تفعيل وإلغاء مميزات الذكريات.'}
              {activeTab === 'stats' && 'تحليل الأداء ومصادر الزيارات.'}
              {activeTab === 'settings' && 'تخصيص هوية الموقع والروابط العامة.'}
            </p>
          </div>
          {activeTab === 'memories' && (
            <button
              onClick={onCreateNew}
              className="w-full sm:w-auto bg-gray-900 text-white dark:bg-white dark:text-gray-900 px-6 py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg transition-transform hover:scale-[1.02] active:scale-95"
            >
              <Plus size={18} /> إنشاء ذكرى مشفرة جديدة
            </button>
          )}
        </div>

        {activeTab === 'memories' && (
          <div className="space-y-6">
            {/* Encryption Security Status & 1-Click Migration Banner */}
            {legacyCount > 0 ? (
              <div className="p-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <ShieldAlert size={24} className="text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-bold text-amber-400 text-sm md:text-base">
                      توجد {legacyCount} ذكرى قديمة غير مشفرة (v1) — مقابل {encryptedCount} مشفرة (v2 Vault)
                    </h3>
                    <p className="text-xs text-gray-400 mt-1">
                      اضغط ترقية لتشفير بيانات وصور وكلمات مرور هذه الذكريات بـ AES-256-GCM مع الحفاظ على نفس الروابط ورموز الـ QR تماماً.
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleMigrateAllLegacy}
                  disabled={isMigrating}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs md:text-sm flex items-center gap-2 shrink-0 disabled:opacity-50"
                >
                  {isMigrating ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Shield size={16} />
                  )}
                  {isMigrating ? 'جاري التشفير...' : `ترقية الكل للتشفير (${legacyCount})`}
                </button>
              </div>
            ) : (
              memories.length > 0 && (
                <div className="p-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 flex items-center gap-3">
                  <ShieldCheck size={20} className="text-emerald-400 shrink-0" />
                  <p className="text-xs md:text-sm font-bold text-emerald-400">
                    جميع الذكريات ({encryptedCount}) محمية ومشفرة بالكامل بنظام الخزنة المشفرة (AES-256-GCM v2 Vault).
                  </p>
                </div>
              )
            )}

            <div className="flex bg-gray-200/50 dark:bg-white/5 p-1 rounded-lg w-fit">
              <button
                onClick={() => setShowArchivedMemories(false)}
                className={`px-5 py-2 rounded-md text-sm font-bold transition-all ${
                  !showArchivedMemories
                    ? isDarkMode
                      ? 'bg-[#25252d] text-white shadow'
                      : 'bg-white text-gray-900 shadow'
                    : 'text-gray-500'
                }`}
              >
                النشطة
              </button>
              <button
                onClick={() => setShowArchivedMemories(true)}
                className={`px-5 py-2 rounded-md text-sm font-bold transition-all ${
                  showArchivedMemories
                    ? isDarkMode
                      ? 'bg-[#25252d] text-white shadow'
                      : 'bg-white text-gray-900 shadow'
                    : 'text-gray-500'
                }`}
              >
                الأرشيف
              </button>
            </div>

            {activeMemories.length === 0 ? (
              <div className="admin-card rounded-2xl p-16 text-center text-gray-400">
                <LayoutDashboard size={48} className="mx-auto mb-4 opacity-20" />
                <p className="font-bold">لا يوجد ذكريات لعرضها.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {activeMemories.map((mem) => (
                  <div
                    key={mem.id}
                    className={`admin-card p-6 rounded-2xl flex flex-col relative transition-transform hover:-translate-y-1 ${
                      showArchivedMemories ? 'opacity-70 grayscale-[50%]' : ''
                    }`}
                  >
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-gray-100 dark:bg-white/5 flex items-center justify-center text-lg font-black text-gray-600 dark:text-gray-300">
                          {mem.recipientName?.[0] || '?'}
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-900 dark:text-white truncate max-w-[140px]">
                            {mem.memoryTitle || mem.recipientName || 'ذكرى'}
                          </h3>
                          <p className="text-xs text-gray-500 mt-0.5">{mem.senderName}</p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        {mem.securityVersion === 2 ? (
                          <span className="bg-emerald-500/15 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                            <ShieldCheck size={12} /> مشفرة v2
                          </span>
                        ) : (
                          <button
                            onClick={() => handleMigrateSingle(mem)}
                            disabled={isMigrating}
                            className="bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 transition"
                            title="اضغط لترقية التشفير"
                          >
                            <ShieldAlert size={12} /> ترقية للتشفير
                          </button>
                        )}
                        {mem.showInPortfolio && !showArchivedMemories && (
                          <span className="bg-blue-500/10 text-blue-400 text-[10px] font-bold px-2 py-0.5 rounded-md">
                            معروض بالموقع
                          </span>
                        )}
                      </div>
                    </div>

                    {!showArchivedMemories && (
                      <div className="flex bg-gray-50 dark:bg-[#1a1a21] rounded-xl p-4 mb-6">
                        <div className="flex-1 border-l border-gray-200 dark:border-white/10 last:border-0 pl-4">
                          <p className="text-[10px] text-gray-500 mb-1">المشاهدة</p>
                          <p className="font-mono text-sm font-bold">{mem.password || '—'}</p>
                        </div>
                        {mem.editPassword && (
                          <div className="flex-1 pr-4">
                            <p className="text-[10px] text-gray-500 mb-1">التعديل</p>
                            <p className="font-mono text-sm font-bold text-gray-900 dark:text-white">
                              {mem.editPassword}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="mt-auto pt-4 border-t border-gray-100 dark:border-white/5 flex justify-between items-center">
                      {showArchivedMemories ? (
                        <button
                          onClick={() => handleAction('restoreMemory', mem.id)}
                          className="text-emerald-600 font-bold text-sm flex items-center gap-1.5"
                        >
                          <RefreshCw size={14} /> استرجاع
                        </button>
                      ) : (
                        <>
                          <div className="flex gap-2">
                            <button
                              onClick={() => copyLink(mem.id)}
                              className="p-2 text-gray-500 hover:text-gray-900 dark:hover:text-white bg-gray-100 dark:bg-white/5 rounded-lg transition-colors"
                              title="نسخ الرابط"
                            >
                              <LinkIcon size={16} />
                            </button>
                            <button
                              onClick={() =>
                                window.open(`?id=${mem.id}`, '_blank', 'noopener,noreferrer')
                              }
                              className="p-2 text-gray-500 hover:text-gray-900 dark:hover:text-white bg-gray-100 dark:bg-white/5 rounded-lg transition-colors"
                              title="عرض"
                            >
                              <Eye size={16} />
                            </button>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleEditMemory(mem)}
                              disabled={loadingEditId === mem.id}
                              className="p-2 text-blue-600 bg-blue-50 dark:bg-blue-500/10 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-500/20 transition-colors"
                              title="تعديل"
                            >
                              {loadingEditId === mem.id ? (
                                <Loader2 size={16} className="animate-spin" />
                              ) : (
                                <Edit3 size={16} />
                              )}
                            </button>
                            <button
                              onClick={() => handleAction('archiveMemory', mem.id)}
                              className="p-2 text-red-600 bg-red-50 dark:bg-red-500/10 rounded-lg hover:bg-red-100 dark:hover:bg-red-500/20 transition-colors"
                              title="أرشفة"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'leads' && (
          <div className="admin-card rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-gray-100 dark:border-white/5 flex justify-between items-center bg-gray-50/50 dark:bg-[#1a1a21]">
              <div>
                <h2 className="font-bold text-lg text-gray-900 dark:text-white">
                  طلبات العملاء ({leads.filter((l) => !l.isArchived).length})
                </h2>
              </div>
            </div>
            {leads.filter((l) => !l.isArchived).length === 0 ? (
              <div className="p-16 text-center text-gray-400">
                <Users size={48} className="mx-auto mb-4 opacity-20" />
                <p className="font-bold">لا يوجد طلبات حالياً.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right whitespace-nowrap">
                  <thead className="text-xs uppercase text-gray-500 bg-gray-50 dark:bg-[#1a1a21] border-b border-gray-100 dark:border-white/5">
                    <tr>
                      <th className="p-4 px-6 font-bold">الاسم</th>
                      <th className="p-4 font-bold">رقم الهاتف</th>
                      <th className="p-4 font-bold">الحالة</th>
                      <th className="p-4 font-bold">التاريخ</th>
                      <th className="p-4"></th>
                    </tr>
                  </thead>
                  <tbody className="text-sm divide-y divide-gray-100 dark:divide-white/5">
                    {leads
                      .filter((l) => !l.isArchived)
                      .map((lead) => (
                        <tr
                          key={lead.id}
                          onClick={() => setSelectedLead(lead)}
                          className="hover:bg-gray-50 dark:hover:bg-[#1a1a21] cursor-pointer transition-colors group"
                        >
                          <td className="p-4 px-6 font-bold text-gray-900 dark:text-white">
                            {lead.name}{' '}
                            {lead.nickname ? (
                              <span className="text-gray-400 text-xs">(يا {lead.nickname})</span>
                            ) : (
                              ''
                            )}
                          </td>
                          <td className="p-4 font-mono text-gray-600 dark:text-gray-300" dir="ltr">
                            {lead.phone}
                          </td>
                          <td className="p-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase ${
                                lead.status === 'completed'
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                                  : 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
                              }`}
                            >
                              {lead.status === 'completed' ? (
                                <CheckCircle size={12} />
                              ) : (
                                <Clock size={12} />
                              )}
                              {lead.status === 'completed' ? 'مكتمل' : 'جديد'}
                            </span>
                          </td>
                          <td className="p-4 text-gray-500 text-xs font-mono">
                            {lead.createdAt
                              ? new Date(lead.createdAt.seconds * 1000).toLocaleDateString('en-GB')
                              : '-'}
                          </td>
                          <td className="p-4 text-left">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAction('archiveLead', lead.id);
                              }}
                              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'features' && (
          <div className="admin-card rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-gray-100 dark:border-white/5 bg-gray-50/50 dark:bg-[#1a1a21]">
              <h2 className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2">
                <Crown size={20} className="text-yellow-500" /> إعدادات مميزات العملاء
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                تفعيل أو تعطيل الخصائص المتقدمة لكل ذكرى.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right whitespace-nowrap">
                <thead className="text-xs uppercase text-gray-500 bg-gray-50 dark:bg-[#1a1a21] border-b border-gray-100 dark:border-white/5">
                  <tr>
                    <th className="p-4 px-6 font-bold">الذكرى</th>
                    <th className="p-4 text-center font-bold">دردشة</th>
                    <th className="p-4 text-center font-bold">مكالمات</th>
                    <th className="p-4 text-center font-bold">تطبيق</th>
                    <th className="p-4 text-center font-bold">ألعاب</th>
                  </tr>
                </thead>
                <tbody className="text-sm divide-y divide-gray-100 dark:divide-white/5">
                  {memories
                    .filter((m) => !m.isArchived)
                    .map((mem) => (
                      <tr
                        key={mem.id}
                        className="hover:bg-gray-50 dark:hover:bg-[#1a1a21] transition-colors"
                      >
                        <td className="p-4 px-6 font-bold text-gray-900 dark:text-white">
                          {mem.memoryTitle || mem.recipientName}
                        </td>
                        {['allowChat', 'allowVoiceCall', 'allowAppInstall', 'allowGames'].map(
                          (feature) => (
                            <td key={feature} className="p-4 text-center">
                              <input
                                type="checkbox"
                                checked={mem[feature] || false}
                                onChange={(e) =>
                                  handleAction('toggleFeature', mem.id, {
                                    feature,
                                    value: e.target.checked,
                                  })
                                }
                                className="w-4 h-4 accent-gray-900 dark:accent-white cursor-pointer"
                              />
                            </td>
                          )
                        )}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  label: 'زيارات اليوم',
                  value: statsInfo.dailyVisits,
                  icon: Activity,
                  color: 'text-blue-500',
                },
                {
                  label: 'زيارات الشهر',
                  value: statsInfo.monthlyVisits,
                  icon: Calendar,
                  color: 'text-purple-500',
                },
                {
                  label: 'إجمالي الزيارات',
                  value: statsInfo.totalVisits,
                  icon: Eye,
                  color: 'text-rose-500',
                },
                {
                  label: 'إجمالي الطلبات',
                  value: statsInfo.totalLeads,
                  icon: MessageCircle,
                  color: 'text-emerald-500',
                },
              ].map((stat, i) => (
                <div
                  key={i}
                  className="admin-card p-6 rounded-2xl flex flex-col justify-between h-32"
                >
                  <div className="flex justify-between items-start text-gray-500">
                    <span className="text-sm font-bold">{stat.label}</span>
                    <stat.icon size={20} className={stat.color} />
                  </div>
                  <h3 className="text-4xl font-black font-mono text-gray-900 dark:text-white">
                    {stat.value}
                  </h3>
                </div>
              ))}
            </div>

            <div className="admin-card rounded-2xl p-6 md:p-8">
              <h3 className="text-xl font-black font-alexandria mb-6 text-gray-900 dark:text-white flex items-center gap-2">
                <PieChart className="text-rose-500" size={24} /> مصادر الزيارات (Traffic Sources)
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {Object.entries(statsInfo.sources)
                  .sort((a, b) => b[1] - a[1])
                  .map(([source, count], idx) => (
                    <div
                      key={idx}
                      className="bg-gray-50 dark:bg-[#1a1a21] p-4 rounded-xl border border-gray-100 dark:border-white/5 flex flex-col justify-center items-center text-center"
                    >
                      <span className="text-sm font-bold text-gray-500 mb-2">{source}</span>
                      <span className="text-2xl font-black font-mono text-gray-900 dark:text-white">
                        {count}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="admin-card rounded-2xl p-6 md:p-8">
            <form onSubmit={handleSaveSettings} className="space-y-6 max-w-3xl">
              <div>
                <h3 className="text-lg font-black font-alexandria mb-1 text-gray-900 dark:text-white">
                  إعدادات الموقع الأساسية
                </h3>
                <p className="text-sm text-gray-500 mb-6">
                  تحكم في اللوجو، اسم الموقع، وروابط التواصل في الهيدر والفوتر.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                    اسم الموقع
                  </label>
                  <input
                    type="text"
                    value={siteSettings.name}
                    onChange={(e) => setSiteSettings({ ...siteSettings, name: e.target.value })}
                    className={`w-full p-3 text-sm rounded-xl outline-none transition-all ${
                      isDarkMode
                        ? 'bg-white/5 border border-white/10 focus:border-rose-500'
                        : 'bg-gray-50 border border-gray-200 focus:border-rose-500'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                    اللوجو
                  </label>
                  <div className="flex items-center gap-3">
                    {siteSettings.logoUrl && (
                      <div className="relative group w-12 h-12 rounded-xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                        <img
                          src={siteSettings.logoUrl}
                          alt="Logo Preview"
                          className="max-w-[80%] max-h-[80%] object-contain"
                        />
                        <button
                          type="button"
                          onClick={() => setSiteSettings({ ...siteSettings, logoUrl: '' })}
                          className="absolute inset-0 bg-red-500/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                    <div className="flex-1 relative">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handleLogoUpload}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                        disabled={isUploadingLogo}
                      />
                      <div
                        className={`w-full p-3 text-sm rounded-xl border border-dashed flex items-center justify-center gap-2 transition-all ${
                          isDarkMode
                            ? 'border-white/20 bg-white/5 text-gray-300'
                            : 'border-gray-300 bg-gray-50 text-gray-600'
                        }`}
                      >
                        {isUploadingLogo ? (
                          <Loader2 size={18} className="animate-spin text-rose-500" />
                        ) : (
                          <UploadCloud size={18} />
                        )}
                        {isUploadingLogo
                          ? 'جاري الرفع...'
                          : siteSettings.logoUrl
                          ? 'تغيير اللوجو'
                          : 'رفع اللوجو'}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                    وصف الموقع (يظهر في الفوتر)
                  </label>
                  <textarea
                    rows="2"
                    value={siteSettings.desc}
                    onChange={(e) => setSiteSettings({ ...siteSettings, desc: e.target.value })}
                    className={`w-full p-3 text-sm rounded-xl outline-none transition-all ${
                      isDarkMode
                        ? 'bg-white/5 border border-white/10 focus:border-rose-500'
                        : 'bg-gray-50 border border-gray-200 focus:border-rose-500'
                    }`}
                  />
                </div>
              </div>

              <div className="pt-6 border-t border-gray-100 dark:border-white/5">
                <h3 className="text-lg font-black font-alexandria mb-6 text-gray-900 dark:text-white">
                  روابط السوشيال ميديا
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div
                    className={`p-4 rounded-2xl border ${
                      isDarkMode ? 'bg-[#15151a] border-white/10' : 'bg-white border-gray-200'
                    }`}
                  >
                    <label className="flex items-center gap-2 text-sm font-bold mb-3 text-emerald-500">
                      <Phone size={18} /> رقم الواتساب
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="مثال: 201XXXXXXXXX"
                      value={siteSettings.whatsapp || ''}
                      onChange={(e) =>
                        setSiteSettings({ ...siteSettings, whatsapp: e.target.value })
                      }
                      className={`w-full p-3 text-sm rounded-xl outline-none transition-all ${
                        isDarkMode
                          ? 'bg-black/50 border border-white/10 focus:border-emerald-500 text-white'
                          : 'bg-gray-50 border border-gray-200 focus:border-emerald-500 text-gray-900'
                      }`}
                    />
                    <p className="text-xs text-gray-500 mt-2">
                      أدخل الرقم متضمناً كود الدولة بدون (+)
                    </p>
                  </div>
                  <div
                    className={`p-4 rounded-2xl border ${
                      isDarkMode ? 'bg-[#15151a] border-white/10' : 'bg-white border-gray-200'
                    }`}
                  >
                    <label className="flex items-center gap-2 text-sm font-bold mb-3 text-blue-500">
                      <Facebook size={18} /> رابط Facebook
                    </label>
                    <input
                      type="url"
                      dir="ltr"
                      placeholder="https://facebook.com/..."
                      value={siteSettings.facebook || ''}
                      onChange={(e) =>
                        setSiteSettings({ ...siteSettings, facebook: e.target.value })
                      }
                      className={`w-full p-3 text-sm rounded-xl outline-none transition-all ${
                        isDarkMode
                          ? 'bg-black/50 border border-white/10 focus:border-blue-500 text-white'
                          : 'bg-gray-50 border border-gray-200 focus:border-blue-500 text-gray-900'
                      }`}
                    />
                  </div>
                  <div
                    className={`p-4 rounded-2xl border ${
                      isDarkMode ? 'bg-[#15151a] border-white/10' : 'bg-white border-gray-200'
                    }`}
                  >
                    <label className="flex items-center gap-2 text-sm font-bold mb-3 text-pink-500">
                      <Instagram size={18} /> رابط Instagram
                    </label>
                    <input
                      type="url"
                      dir="ltr"
                      placeholder="https://instagram.com/..."
                      value={siteSettings.instagram || ''}
                      onChange={(e) =>
                        setSiteSettings({ ...siteSettings, instagram: e.target.value })
                      }
                      className={`w-full p-3 text-sm rounded-xl outline-none transition-all ${
                        isDarkMode
                          ? 'bg-black/50 border border-white/10 focus:border-pink-500 text-white'
                          : 'bg-gray-50 border border-gray-200 focus:border-pink-500 text-gray-900'
                      }`}
                    />
                  </div>
                  <div
                    className={`p-4 rounded-2xl border ${
                      isDarkMode ? 'bg-[#15151a] border-white/10' : 'bg-white border-gray-200'
                    }`}
                  >
                    <label className="flex items-center gap-2 text-sm font-bold mb-3 text-gray-900 dark:text-gray-100">
                      <TikTokIcon size={18} /> رابط TikTok
                    </label>
                    <input
                      type="url"
                      dir="ltr"
                      placeholder="https://tiktok.com/@..."
                      value={siteSettings.tiktok || ''}
                      onChange={(e) =>
                        setSiteSettings({ ...siteSettings, tiktok: e.target.value })
                      }
                      className={`w-full p-3 text-sm rounded-xl outline-none transition-all ${
                        isDarkMode
                          ? 'bg-black/50 border border-white/10 focus:border-gray-300 text-white'
                          : 'bg-gray-50 border border-gray-200 focus:border-gray-600 text-gray-900'
                      }`}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-gray-100 dark:border-white/5 flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingSettings}
                  className="bg-gray-900 text-white dark:bg-white dark:text-gray-900 px-8 py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-transform disabled:opacity-50"
                >
                  <Save size={18} /> {isSavingSettings ? 'جاري الحفظ...' : 'حفظ التغييرات'}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      {selectedLead && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSelectedLead(null)}
          ></div>
          <div
            className={`relative z-10 w-full sm:w-[400px] max-h-[90vh] rounded-t-[2rem] sm:rounded-2xl p-6 sm:p-8 animate-slide-up-modal ${
              isDarkMode ? 'bg-[#15151a]' : 'bg-white'
            }`}
          >
            <button
              onClick={() => setSelectedLead(null)}
              className="absolute top-4 right-4 p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full"
            >
              <X size={20} />
            </button>

            <div className="mb-6 pt-2 text-center">
              <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-[#25252d] flex items-center justify-center mx-auto mb-4 text-gray-500">
                <Users size={32} />
              </div>
              <h3 className="text-2xl font-black font-alexandria text-gray-900 dark:text-white">
                {selectedLead.name}{' '}
                {selectedLead.nickname && (
                  <span className="text-gray-500 block text-base mt-1 font-cairo">
                    يا {selectedLead.nickname}
                  </span>
                )}
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                {selectedLead.createdAt
                  ? new Date(selectedLead.createdAt.seconds * 1000).toLocaleString('ar-EG')
                  : ''}
              </p>
            </div>

            <div className="space-y-4 mb-8">
              <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-[#1a1a21] rounded-xl">
                <span className="text-xs text-gray-500 font-bold">الهاتف</span>
                <span className="font-bold font-mono text-gray-900 dark:text-white" dir="ltr">
                  {selectedLead.phone}
                </span>
              </div>
              <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-[#1a1a21] rounded-xl">
                <span className="text-xs text-gray-500 font-bold">الحالة</span>
                <button
                  onClick={() =>
                    handleAction('toggleLeadStatus', selectedLead.id, selectedLead.status)
                  }
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-transform active:scale-95 ${
                    selectedLead.status === 'completed'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400'
                  }`}
                >
                  {selectedLead.status === 'completed' ? 'مكتمل' : 'جديد (اضغط للتغيير)'}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                onClick={() => {
                  const cleanPhone = String(selectedLead.phone || '').replace(/[^\d]/g, '').replace(/^0+/, '');
                  window.open(`https://wa.me/20${cleanPhone}`, '_blank', 'noopener,noreferrer');
                }}
                className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all"
              >
                <MessageCircle size={18} /> تواصل واتساب
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
