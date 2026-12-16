import React, { useState, useEffect } from 'react';
import { collection, addDoc, serverTimestamp, getDoc, doc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { db, auth } from '../config/firebase.js';
import { sanitizeExternalUrl } from '../utils/security.js';
import { Sparkles, Palette, Sun, Moon, Star, Shield, Home, LayoutList, Gem, Rocket, Send, ChevronLeft, Heart, Calendar, Cake, HeartHandshake, Globe, Loader2, MessageCircle, UploadCloud, Gift, Phone, Lock, Music, Smile, ArrowLeft, CheckCircle, Info, Facebook, Instagram, Youtube, RefreshCw, Smartphone, Play, Key, Edit3, Settings, Image as ImageIcon } from 'lucide-react';
import { AnimatedCounter, DynamicBackground, ScrollReveal } from '../components/SharedUI.jsx';
import LeadFormModal from '../components/LeadFormModal.jsx';

const ALLOWED_SOURCES = new Set(['Facebook', 'Instagram', 'TikTok', 'Google', 'WhatsApp', 'Direct', 'Other']);

const PortfolioLanding = ({ isDarkMode, toggleTheme }) => {
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [siteSettings, setSiteSettings] = useState({
      name: "SecretPage",
      desc: "التجربة الرقمية الأرقى للذكريات والمفاجآت",
      whatsapp: import.meta.env.VITE_WHATSAPP_NUMBER || "",
      facebook: "", instagram: "", tiktok: "", youtube: "",
      logoUrl: null
  });

  const [bgType] = useState('portfolio-mixed');

  useEffect(() => {
    let unsubscribeAuth;

    const fetchSettings = async () => {
        if (!db) return;
        try {
            const snap = await getDoc(doc(db, "settings", "website"));
            if (snap.exists()) setSiteSettings(prev => ({ ...prev, ...snap.data() }));
        } catch (error) { console.error("Error fetching settings", error); }
    };
    fetchSettings();

    if (auth) {
        unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
            if (user) {
                if (!sessionStorage.getItem('visited_main') && db) {
                    sessionStorage.setItem('visited_main', 'true');
                    const params = new URLSearchParams(window.location.search);
                    let rawSource = params.get('source') || params.get('utm_source') || 'Direct';
                    let source = 'Direct';
                    const lowerRaw = rawSource.toLowerCase();
                    if (lowerRaw.includes('facebook') || lowerRaw === 'fb') source = 'Facebook';
                    else if (lowerRaw.includes('instagram') || lowerRaw === 'ig') source = 'Instagram';
                    else if (lowerRaw.includes('tiktok')) source = 'TikTok';
                    else if (lowerRaw.includes('google')) source = 'Google';
                    else if (lowerRaw.includes('whatsapp') || lowerRaw === 'wa') source = 'WhatsApp';
                    else if (rawSource !== 'Direct') source = 'Other';

                    const referrer = document.referrer.toLowerCase();
                    if (source === 'Direct' && referrer) {
                        if (referrer.includes('facebook.com')) source = 'Facebook';
                        else if (referrer.includes('instagram.com')) source = 'Instagram';
                        else if (referrer.includes('tiktok.com')) source = 'TikTok';
                        else if (referrer.includes('google.com')) source = 'Google';
                        else source = 'Other';
                    }

                    if (!ALLOWED_SOURCES.has(source)) source = 'Other';

                    try {
                        await addDoc(collection(db, 'visits'), {
                            date: new Date().toISOString().split('T')[0],
                            month: new Date().toISOString().slice(0, 7),
                            timestamp: serverTimestamp(),
                            isArchived: false,
                            source: source
                        });
                    } catch (e) { console.error('Visit tracking error', e); }
                }
            }
        });
    }
    return () => { if (unsubscribeAuth) unsubscribeAuth(); };
  }, []);

  const scrollToSection = (id) => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div dir="rtl" className={`min-h-screen flex flex-col relative overflow-hidden transition-colors duration-500 ${isDarkMode ? 'bg-[#050508] text-white' : 'bg-[#fcfcfd] text-gray-900'}`}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Alexandria:wght@300;400;500;700;900&family=Cairo:wght@300;400;500;600;700;800&display=swap');
        body { font-family: 'Cairo', sans-serif; -webkit-tap-highlight-color: transparent; scroll-behavior: smooth; }
        .font-alexandria { font-family: 'Alexandria', sans-serif; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .glass-header { background: ${isDarkMode ? 'rgba(5,5,8,0.7)' : 'rgba(252,252,253,0.8)'}; backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-bottom: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)'}; }
        .hero-title-gradient { background: linear-gradient(135deg, ${isDarkMode ? '#fff, #fda4af' : '#111827, #e11d48'}); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .feature-card { background: ${isDarkMode ? 'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.01) 100%)' : 'linear-gradient(180deg, #ffffff 0%, #fafafa 100%)'}; border: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}; }
        .nav-pill { white-space: nowrap; transition: all 0.2s ease; }
        .nav-pill:hover { transform: translateY(-2px); }
        .nav-container { -ms-overflow-style: none; scrollbar-width: none; }
        .nav-container::-webkit-scrollbar { display: none; }
      `}</style>
      
      <DynamicBackground isDarkMode={isDarkMode} type={bgType} />
        
      <header className="glass-header sticky top-0 z-40 w-full px-4 md:px-12 py-3 flex justify-between items-center transition-colors">
        <div className="flex items-center gap-3 font-black text-xl md:text-2xl font-alexandria tracking-tight cursor-pointer" onClick={() => window.scrollTo(0,0)}>
            {siteSettings.logoUrl ? (
                <img src={siteSettings.logoUrl} alt="Logo" className="h-12 md:h-16 max-w-[160px] md:max-w-[200px] object-contain drop-shadow-md" />
            ) : (
                <div className="w-8 h-8 md:w-10 md:h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center text-white shadow-lg shadow-rose-500/30 shrink-0">
                    <Heart size={20} strokeWidth={3} fill="currentColor" />
                </div>
            )}
            <span className="hidden sm:block text-lg md:text-xl truncate">{siteSettings.name}</span>
        </div>
        <div className="flex items-center gap-3">
            <button onClick={toggleTheme} className={`w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center transition-colors ${isDarkMode ? 'bg-white/10 hover:bg-white/20 text-yellow-400' : 'bg-gray-100 hover:bg-gray-200 text-slate-600'}`} aria-label="تبديل المظهر">
                {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button onClick={() => setShowLeadForm(true)} className="px-5 py-2 md:px-6 md:py-2.5 rounded-full bg-gray-900 text-white dark:bg-white dark:text-gray-900 font-bold text-sm md:text-base transition-transform hover:scale-105 active:scale-95 shadow-lg whitespace-nowrap">
                صمم هديتك
            </button>
        </div>
      </header>

      <main className="flex-1 z-10 overflow-x-hidden relative">
         
         {/* 1. Hero Section - Emotional Storytelling */}
         <section className="relative pt-12 md:pt-20 pb-16 md:pb-28 px-4 sm:px-6">
            <div className="max-w-6xl mx-auto flex flex-col items-center text-center">
                <ScrollReveal>
                    <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold mb-6 border backdrop-blur-md ${isDarkMode ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-rose-50 border-rose-100 text-rose-600'}`}>
                        <Sparkles size={14} /> فكرة جديدة ومختلفة للذكريات
                    </div>
                </ScrollReveal>

                <ScrollReveal delay={100}>
                    <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black mb-6 leading-[1.3] md:leading-[1.2] font-alexandria hero-title-gradient max-w-4xl mx-auto">
                        مش مجرد صفحة.. دي حكاية بتتفتح وقت ما توحشوا بعض.
                    </h1>
                </ScrollReveal>
                
                <ScrollReveal delay={200}>
                    <p className={`text-base md:text-xl mb-10 max-w-2xl mx-auto leading-relaxed px-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                        عايز تعمل مفاجأة محدش هينساها؟ صمم صفحة ويب خاصة مقفولة بباسورد ليك وللشخص اللي بتحبه. ضيفوا صوركم، أغانيكو، ورسايلكم، وخلوا ذكرياتكم دايماً معاكم.
                    </p>
                </ScrollReveal>
                
                <ScrollReveal delay={300}>
                    <div className="flex flex-col items-center gap-8 justify-center w-full max-w-sm mx-auto">
                        <button onClick={() => setShowLeadForm(true)} className="group relative inline-flex items-center justify-center gap-3 px-8 py-4 w-full rounded-full bg-gradient-to-r from-rose-500 to-pink-600 text-white font-bold text-lg transition-all hover:scale-[1.02] active:scale-95 shadow-xl shadow-rose-500/25">
                            ابدأ صمم صفحتك <ArrowLeft className="group-hover:-translate-x-1 transition-transform" size={20}/>
                        </button>
                    </div>
                </ScrollReveal>

                {/* Quick Navigation Pills */}
                <ScrollReveal delay={400} className="w-full mt-12 mb-8">
                    <div className="flex flex-wrap justify-center gap-2 md:gap-3 py-2 px-2 md:px-4 max-w-3xl mx-auto">
                        {[
                            { id: 'what-is-it', label: 'عن SecretPage', icon: Sparkles },
                            { id: 'features', label: 'المميزات', icon: Star },
                            { id: 'use-cases', label: 'الاستخدامات', icon: Heart },
                            { id: 'how-it-works', label: 'طريقة العمل', icon: Settings },
                            { id: 'privacy', label: 'الخصوصية', icon: Shield }
                        ].map((navItem, idx) => (
                            <button 
                                key={idx} 
                                onClick={(e) => {
                                    e.preventDefault();
                                    const el = document.getElementById(navItem.id);
                                    if (el) {
                                        const headerOffset = 80;
                                        const elementPosition = el.getBoundingClientRect().top;
                                        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
                                        window.scrollTo({
                                             top: offsetPosition,
                                             behavior: "smooth"
                                        });
                                    }
                                }}
                                className={`flex items-center gap-1.5 md:gap-2 px-3 py-2 md:px-5 md:py-2.5 rounded-full text-xs md:text-sm font-bold border transition-all duration-300 ${isDarkMode ? 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10 hover:text-white hover:border-white/20' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100 hover:text-gray-900 hover:border-gray-300'} shadow-sm`}
                            >
                                <navItem.icon size={14} className={isDarkMode ? 'text-gray-400' : 'text-gray-500'} strokeWidth={2} />
                                {navItem.label}
                            </button>
                        ))}
                    </div>
                </ScrollReveal>

                {/* Hero Visual Composition */}
                <ScrollReveal delay={500}>
                    <div className="mt-8 md:mt-12 relative w-full max-w-5xl mx-auto px-2">
                        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-current opacity-10 pointer-events-none"></div>
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4 relative z-10 items-center justify-center">
                            <div className="col-span-1 md:col-span-1 transform -rotate-6 translate-y-4 shadow-xl rounded-2xl overflow-hidden border-4 border-white dark:border-gray-800 transition-transform hover:scale-105 hover:z-20">
                                <img src="https://images.unsplash.com/photo-1511895426328-dc8714191300?q=80&w=600&auto=format&fit=crop" className="w-full aspect-[3/4] object-cover bg-gray-200 dark:bg-gray-800" alt="Memory" loading="lazy"/>
                            </div>
                            <div className="col-span-1 md:col-span-1 transform rotate-3 -translate-y-2 shadow-xl rounded-2xl overflow-hidden border-4 border-white dark:border-gray-800 transition-transform hover:scale-105 hover:z-20 hidden sm:block">
                                <img src="https://images.unsplash.com/photo-1522673607200-164d1b6ce486?q=80&w=600&auto=format&fit=crop" className="w-full aspect-square object-cover bg-gray-200 dark:bg-gray-800" alt="Memory" loading="lazy"/>
                            </div>
                            <div className="col-span-1 sm:col-span-2 md:col-span-1 transform -translate-y-4 md:-translate-y-8 z-20 mx-auto text-center order-first md:order-none mb-6 md:mb-0 w-full flex flex-col items-center">
                                <div className={`w-20 h-20 md:w-32 md:h-32 rounded-full border-8 shadow-2xl flex items-center justify-center mb-4 ${isDarkMode ? 'border-[#0a0a0f] bg-[#15151a]' : 'border-[#fffafaf0] bg-white'}`}>
                                    <Lock size={36} className="text-rose-500" strokeWidth={1.5} />
                                </div>
                                <div className={`px-4 py-2 rounded-full text-xs font-bold shadow-lg backdrop-blur-md inline-block ${isDarkMode ? 'bg-white/10 text-white' : 'bg-white/80 text-gray-900'}`}>
                                    Enter Password
                                </div>
                            </div>
                            <div className="col-span-1 md:col-span-1 transform -rotate-3 -translate-y-2 shadow-xl rounded-2xl overflow-hidden border-4 border-white dark:border-gray-800 transition-transform hover:scale-105 hover:z-20 hidden md:block">
                                <img src="https://images.unsplash.com/photo-1518621736915-f3b1c41bfd00?q=80&w=600&auto=format&fit=crop" className="w-full aspect-square object-cover bg-gray-200 dark:bg-gray-800" alt="Memory" loading="lazy"/>
                            </div>
                            <div className="col-span-1 md:col-span-1 transform rotate-6 translate-y-4 shadow-xl rounded-2xl overflow-hidden border-4 border-white dark:border-gray-800 transition-transform hover:scale-105 hover:z-20 hidden md:block">
                                <img src="https://images.unsplash.com/photo-1478146896981-b80fe463b330?q=80&w=600&auto=format&fit=crop" className="w-full aspect-[3/4] object-cover bg-gray-200 dark:bg-gray-800" alt="Memory" loading="lazy"/>
                            </div>
                        </div>
                    </div>
                </ScrollReveal>
            </div>
         </section>

         {/* 2. What is SecretPage? */}
         <section id="what-is-it" className={`py-16 md:py-24 ${isDarkMode ? 'bg-[#0a0a0f]' : 'bg-white'}`}>
             <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center gap-10 md:gap-12">
                 <div className="w-full md:w-1/2 space-y-6 text-center md:text-right">
                    <ScrollReveal>
                        <h2 className="text-3xl md:text-4xl font-black font-alexandria leading-tight">إيه هي SecretPage؟</h2>
                    </ScrollReveal>
                    <ScrollReveal delay={100}>
                        <p className={`text-base md:text-lg leading-relaxed ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                            ببساطة، إحنا بنديك أداة تعمل بيها صفحة ويب شكلها شيك جداً، مقفولة برقم سري مفيش حد يعرفه غيرك إنت والشخص اللي بتهديله الصفحة.
                        </p>
                    </ScrollReveal>
                    <ScrollReveal delay={200}>
                        <p className={`text-base md:text-lg leading-relaxed ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                            بتحط فيها صوركم اللي بتحبوها، الذكريات اللي عشتوها، وتكتبله رسايل حلوة وتضيف أغنيتكم المفضلة تشتغل أول ما يفتح الرابط. الهدية دي بتعيش معاكم طول العمر وتقدر تعدل عليها وتزود ذكريات جديدة من موبايلك في أي وقت.
                        </p>
                    </ScrollReveal>
                 </div>
                 <div className="w-full md:w-1/2">
                    <ScrollReveal delay={300}>
                        <div className="relative max-w-md mx-auto">
                            <div className="absolute inset-0 bg-gradient-to-r from-rose-500 to-pink-500 rounded-3xl blur-3xl opacity-20 transform rotate-6"></div>
                            <div className={`relative rounded-3xl overflow-hidden border ${isDarkMode ? 'border-white/10 bg-[#15151a]' : 'border-gray-200 bg-gray-50'} shadow-2xl p-2`}>
                                <img src="https://images.unsplash.com/photo-1513151233558-d860c5398176?q=80&w=1200&auto=format&fit=crop" className="w-full rounded-2xl object-cover h-[250px] md:h-[300px] opacity-90 bg-gray-200 dark:bg-gray-800" alt="Joy" loading="lazy" />
                                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-black/40 rounded-3xl">
                                    <Heart size={40} className="text-white mb-3 md:mb-4 animate-pulse" fill="currentColor" />
                                    <h3 className="text-white text-xl md:text-2xl font-black font-alexandria text-shadow-lg">هدية مابتخلصش أبدًا</h3>
                                </div>
                            </div>
                        </div>
                    </ScrollReveal>
                 </div>
             </div>
         </section>

         {/* 3. Capabilities - Features */}
         <section id="features" className={`py-16 md:py-24 ${isDarkMode ? 'bg-[#0a0a0f]' : 'bg-gray-50'}`}>
             <div className="max-w-6xl mx-auto px-4 sm:px-6">
                 <ScrollReveal>
                    <div className="text-center mb-12 md:mb-16">
                        <h2 className="text-3xl md:text-4xl font-black font-alexandria mb-4">المميزات</h2>
                        <p className={`max-w-2xl mx-auto text-base md:text-lg ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>كل الأدوات اللي تحتاجها عشان تصنع ذكرى متتنسيش.</p>
                    </div>
                 </ScrollReveal>

                 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                     {[
                         { t: "ارفع صور وفيديوهات براحتك", d: "تقدر تضيف ذكرياتك بكل سهولة، الصور والفيديوهات بتترتب بشكل جمالي يشد العين.", i: ImageIcon },
                         { t: "اختار الأغاني اللي تحبها", d: "ضيف رابط لأغنيتكم المفضلة، وتشتغل كخلفية موسيقية هادية وقت التصفح.", i: Music },
                         { t: "الشات مابينكم", d: "خلي الكلام اللي بينكم جزء من الصفحة، رسايلكم وتفاصيلكم الحلوة هتعيش معاكم علطول.", i: MessageCircle },
                         { t: "رسايل سرية وألعاب", d: "تقدر تخفي رسايل متظهرش غير لو جاوبوا على أسئلة معينة تخصكم إنتو بس.", i: Shield },
                         { t: "تعديل في أي وقت", d: "الهدية مش بتنتهي. تقدر تفتح لوحة تحكمك، تضيف صور جديدة، تغير الباسورد، أو تغير التصميم.", i: Edit3 },
                         { t: "آمنة ومقفولة", d: "مفيش حد يقدر يفتح الصفحة ويشوف اللي فيها إلا لو معاه الباسوورد الخاص بيها.", i: Lock }
                     ].map((cap, i) => (
                         <ScrollReveal key={i} delay={i * 100}>
                             <div className={`p-6 md:p-8 rounded-[2rem] flex flex-col items-start feature-card h-full`}>
                                 <div className="w-12 h-12 md:w-14 md:h-14 shrink-0 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mb-5">
                                     <cap.i size={24} strokeWidth={1.5} />
                                 </div>
                                 <div>
                                     <h3 className="text-lg md:text-xl font-black font-alexandria mb-3">{cap.t}</h3>
                                     <p className={`text-sm md:text-base leading-relaxed ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{cap.d}</p>
                                 </div>
                             </div>
                         </ScrollReveal>
                     ))}
                 </div>
             </div>
         </section>

         {/* 4. Use Cases - Editorial Layout */}
         <section id="use-cases" className="py-16 md:py-24">
             <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
                 <ScrollReveal>
                    <p className="text-rose-500 font-bold tracking-widest text-xs md:text-sm mb-3 uppercase">مناسبة لكل أوقاتك</p>
                    <h2 className="text-3xl md:text-4xl font-black font-alexandria mb-12 md:mb-16">تقدر تستخدمها في إيه؟</h2>
                 </ScrollReveal>

                 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                     {[
                         { title: "عيد ميلاد", desc: "فاجئهم بصفحة كلها صورهم وتفاصيلهم الحلوة يوم عيد ميلادهم.", img: "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?q=80&w=600&auto=format&fit=crop", icon: Cake, color: "text-purple-500" },
                         { title: "ذكرى ارتباط", desc: "وثّق أيامكم مع بعض بعدّاد بيحسب أجمل أيامكم سوا.", img: "https://images.unsplash.com/photo-1474552226712-ac0f0961a954?q=80&w=600&auto=format&fit=crop", icon: Calendar, color: "text-rose-500" },
                         { title: "خطوبة أو فرح", desc: "اجمعوا صور الخطوبة ورسايل أصحابكم في مكان واحد.", img: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=600&auto=format&fit=crop", icon: Gem, color: "text-amber-500" },
                         { title: "رسالة اعتذار", desc: "مرات الرسالة المكتوبة وسط صوركم بتأثر أكتر من أي كلام.", img: "https://images.unsplash.com/photo-1494774157365-9e04c6720e47?q=80&w=600&auto=format&fit=crop", icon: MessageCircle, color: "text-blue-500" },
                         { title: "مفاجأة بدون مناسبة", desc: "لأن أحلى الهدايا هي اللي بتيجي من غير ميعاد ولا مناسبة.", img: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?q=80&w=600&auto=format&fit=crop", icon: Gift, color: "text-emerald-500" },
                         { title: "تخليد ذكرى مع أصحابك", desc: "صفحة تجمع ذكريات شلتكم وصور السفر والضحك المستمر.", img: "https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?q=80&w=600&auto=format&fit=crop", icon: Smile, color: "text-orange-500" }
                     ].map((item, idx) => (
                         <ScrollReveal key={idx} delay={idx * 100}>
                             <div className={`feature-card rounded-3xl overflow-hidden group h-full flex flex-col transition-all duration-500 hover:-translate-y-1 md:hover:-translate-y-2 hover:shadow-2xl`}>
                                 <div className="h-40 md:h-48 overflow-hidden relative bg-gray-200 dark:bg-gray-800">
                                     <img src={item.img} alt={item.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 opacity-90 group-hover:opacity-100" loading="lazy" />
                                     <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
                                     <div className={`absolute bottom-4 right-4 w-10 h-10 rounded-full bg-white dark:bg-black/50 backdrop-blur-md flex items-center justify-center ${item.color}`}>
                                         <item.icon size={20} strokeWidth={2.5}/>
                                     </div>
                                 </div>
                                 <div className="p-5 md:p-6 flex-1 flex flex-col text-right">
                                     <h3 className="font-black text-lg md:text-xl font-alexandria mb-2 md:mb-3">{item.title}</h3>
                                     <p className={`text-sm font-medium leading-relaxed ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{item.desc}</p>
                                 </div>
                             </div>
                         </ScrollReveal>
                     ))}
                 </div>
             </div>
         </section>

         {/* 5. The Journey / Process */}
         <section id="how-it-works" className={`py-16 md:py-24 ${isDarkMode ? 'bg-[#0a0a0f]' : 'bg-gray-50'}`}>
             <div className="max-w-5xl mx-auto px-4 sm:px-6">
                 <ScrollReveal>
                    <div className="text-center mb-12 md:mb-20">
                        <h2 className="text-3xl md:text-4xl font-black font-alexandria mb-4">إزاي بتشتغل؟</h2>
                        <p className={`max-w-xl mx-auto text-base md:text-lg ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>خطوات بسيطة جداً تفصلك عن تجهيز أحلى مفاجأة.</p>
                    </div>
                 </ScrollReveal>
                 
                 <div className="relative">
                     {/* Connecting Line */}
                     <div className="hidden md:block absolute top-[40px] left-0 right-0 h-1 bg-gradient-to-r from-transparent via-rose-500/20 to-transparent"></div>
                     
                     <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-10 md:gap-6 relative z-10">
                         {[
                             { step: 1, title: "اطلب", desc: "بتدخل بياناتك ورقمك، وبنكلمك فوراً نسلمك الصفحة الفاضية.", icon: Send },
                             { step: 2, title: "صمم", desc: "بتفتح لوحة التحكم من الموبايل وترفع صورك ورسايلك.", icon: Palette },
                             { step: 3, title: "اقفل", desc: "بتعمل باسوورد للصفحة عشان محدش غيركم يقدر يفتحها.", icon: Key },
                             { step: 4, title: "فاجئ", desc: "بتبعت الرابط ليهم وتقولهم يفتحوه في الوقت المناسب.", icon: Sparkles }
                         ].map((s, i) => (
                             <ScrollReveal key={i} delay={i * 150} className="text-center relative">
                                 <div className={`w-16 h-16 md:w-20 md:h-20 mx-auto rounded-full border-4 flex items-center justify-center mb-5 md:mb-6 shadow-xl ${isDarkMode ? 'bg-[#15151a] border-[#2a2a35] text-rose-400' : 'bg-white border-gray-100 text-rose-500'}`}>
                                     <s.icon size={28} strokeWidth={1.5} />
                                 </div>
                                 <h3 className="text-lg md:text-xl font-black font-alexandria mb-2 text-gray-900 dark:text-white">الخطوة {s.step}: {s.title}</h3>
                                 <p className={`text-sm font-medium leading-relaxed px-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{s.desc}</p>
                             </ScrollReveal>
                         ))}
                     </div>
                 </div>
             </div>
         </section>

         {/* 6. Privacy Section */}
         <section id="privacy" className={`py-16 md:py-20 border-y ${isDarkMode ? 'bg-emerald-950/20 border-emerald-900/30' : 'bg-emerald-50/50 border-emerald-100'}`}>
             <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
                 <ScrollReveal>
                    <div className="w-16 h-16 md:w-20 md:h-20 mx-auto bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/30 mb-6 md:mb-8">
                        <Shield size={32} className="md:w-10 md:h-10" />
                    </div>
                    <h2 className="text-2xl md:text-4xl font-black font-alexandria mb-6 text-emerald-600 dark:text-emerald-400 leading-tight">إنت اللي بتبني صفحتك!</h2>
                    <p className={`text-base md:text-lg leading-relaxed mb-4 md:mb-6 font-medium ${isDarkMode ? 'text-emerald-100/80' : 'text-emerald-900/80'}`}>
                        عشان الخصوصية أهم حاجة في الذكريات، <strong>إحنا مش بناخد صورك ولا بياناتك الخاصة</strong>. إحنا بنجهزلك السيستم، و<strong>إنت اللي بتدخل ترفع الصور وتكتب الرسايل بنفسك</strong>.
                    </p>
                    <p className={`text-base md:text-lg leading-relaxed font-medium ${isDarkMode ? 'text-emerald-100/80' : 'text-emerald-900/80'}`}>
                        ومجرد ما بتحط باسوورد للصفحة، النظام بيقفلها أوتوماتيك ومحدش بيقدر يوصل للمحتوى غير اللي معاه اللينك والباسوورد.
                    </p>
                 </ScrollReveal>
             </div>
         </section>

         {/* 7. Final CTA */}
         <section className="py-24 md:py-32 px-4 sm:px-6 relative overflow-hidden">
             <div className="absolute inset-0 bg-gradient-to-b from-transparent to-rose-500/5 pointer-events-none"></div>
             <div className="max-w-2xl mx-auto text-center relative z-10">
                 <ScrollReveal>
                    <h2 className="text-3xl md:text-5xl font-black font-alexandria mb-6 md:mb-8 leading-tight">هديتك مستنية تتجهز</h2>
                    <p className={`text-lg md:text-xl mb-10 md:mb-12 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>مش هتاخد منك أكتر من 5 دقايق عشان تجهز أحلى مفاجأة.</p>
                    <button onClick={() => setShowLeadForm(true)} className="w-full sm:w-auto px-8 md:px-12 py-4 md:py-5 bg-gray-900 text-white dark:bg-white dark:text-gray-900 rounded-full font-black text-lg md:text-xl transition-transform hover:scale-[1.02] active:scale-95 shadow-2xl">
                        ابدأ صمم مفاجأتك دلوقتي
                    </button>
                 </ScrollReveal>
             </div>
         </section>
         
         {/* Footer */}
         <footer className={`pt-16 pb-8 border-t ${isDarkMode ? 'border-white/5 bg-[#08080c]' : 'border-gray-200 bg-gray-50'}`}>
             <div className="max-w-6xl mx-auto px-4 sm:px-6">
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 md:gap-12 mb-12">
                     <div className="lg:col-span-2">
                         <div className="flex items-center gap-3 font-black text-xl md:text-2xl font-alexandria mb-6">
                            {siteSettings.logoUrl ? (
                                <img src={siteSettings.logoUrl} alt="Logo" className="h-16 md:h-20 max-w-[200px] md:max-w-[250px] object-contain drop-shadow-md mb-2" />
                            ) : (
                                <div className="w-8 h-8 md:w-10 md:h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center text-white shrink-0">
                                    <Heart size={20} strokeWidth={3} fill="currentColor" />
                                </div>
                            )}
                            <span className="truncate">{siteSettings.name}</span>
                        </div>
                        <p className={`text-sm md:text-base leading-relaxed mb-6 md:mb-8 max-w-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{siteSettings.desc}</p>
                        
                        <div className="flex flex-wrap gap-3">
                            {siteSettings.whatsapp && (
                                <a href={`https://wa.me/${String(siteSettings.whatsapp).replace(/[^\d]/g, '')}`} target="_blank" rel="noopener noreferrer" className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center transition-all hover:-translate-y-1 ${isDarkMode ? 'bg-white/5 hover:bg-emerald-500 hover:text-white text-gray-400' : 'bg-white shadow-sm border border-gray-200 hover:bg-emerald-500 hover:text-white text-gray-600 hover:border-emerald-500'}`} aria-label="WhatsApp">
                                    <Phone size={18} className="md:w-5 md:h-5" />
                                </a>
                            )}
                            {sanitizeExternalUrl(siteSettings.facebook) && (
                                <a href={sanitizeExternalUrl(siteSettings.facebook)} target="_blank" rel="noopener noreferrer" className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center transition-all hover:-translate-y-1 ${isDarkMode ? 'bg-white/5 hover:bg-blue-600 hover:text-white text-gray-400' : 'bg-white shadow-sm border border-gray-200 hover:bg-blue-600 hover:text-white text-gray-600 hover:border-blue-600'}`} aria-label="Facebook">
                                    <Facebook size={18} className="md:w-5 md:h-5" />
                                </a>
                            )}
                            {sanitizeExternalUrl(siteSettings.instagram) && (
                                <a href={sanitizeExternalUrl(siteSettings.instagram)} target="_blank" rel="noopener noreferrer" className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center transition-all hover:-translate-y-1 ${isDarkMode ? 'bg-white/5 hover:bg-pink-600 hover:text-white text-gray-400' : 'bg-white shadow-sm border border-gray-200 hover:bg-pink-600 hover:text-white text-gray-600 hover:border-pink-600'}`} aria-label="Instagram">
                                    <Instagram size={18} className="md:w-5 md:h-5" />
                                </a>
                            )}
                            {sanitizeExternalUrl(siteSettings.tiktok) && (
                                <a href={sanitizeExternalUrl(siteSettings.tiktok)} target="_blank" rel="noopener noreferrer" className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center transition-all hover:-translate-y-1 ${isDarkMode ? 'bg-white/5 hover:bg-black hover:text-white text-gray-400' : 'bg-white shadow-sm border border-gray-200 hover:bg-black hover:text-white text-gray-600 hover:border-black'}`} aria-label="TikTok">
                                    <svg className="w-4 h-4 md:w-5 md:h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>
                                </a>
                            )}
                        </div>
                     </div>
                     <div>
                         <h4 className="font-black mb-4 md:mb-6 text-base md:text-lg font-alexandria">روابط سريعة</h4>
                         <ul className={`space-y-3 md:space-y-4 font-bold text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                             <li><button onClick={() => window.scrollTo(0,0)} className="hover:text-rose-500 transition-colors">الرئيسية</button></li>
                             <li><button onClick={() => setShowLeadForm(true)} className="hover:text-rose-500 transition-colors">اطلب صفحتك</button></li>
                             <li><button onClick={() => toggleTheme()} className="hover:text-rose-500 transition-colors">تغيير المظهر (داكن/فاتح)</button></li>
                         </ul>
                     </div>
                     <div>
                         <h4 className="font-black mb-4 md:mb-6 text-base md:text-lg font-alexandria">معلومات التواصل</h4>
                         <ul className={`space-y-3 md:space-y-4 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                             {siteSettings.whatsapp && <li className="flex items-center gap-2"><Phone size={16}/> <span dir="ltr">+{String(siteSettings.whatsapp).replace(/[^\d]/g, '')}</span></li>}
                             <li className="flex items-center gap-2"><Globe size={16}/> Egypt</li>
                         </ul>
                     </div>
                 </div>
                 
                 <div className={`pt-6 md:pt-8 border-t flex flex-col md:flex-row justify-between items-center gap-3 text-[11px] md:text-xs font-bold tracking-wider text-center md:text-right ${isDarkMode ? 'border-white/5 text-gray-600' : 'border-gray-200 text-gray-400'}`}>
                     <p>صُنع بحب في مصر ❤️ &copy; {new Date().getFullYear()} {siteSettings.name}.</p>
                     <p>جميع الحقوق محفوظة.</p>
                 </div>
             </div>
         </footer>
      </main>

      <LeadFormModal isOpen={showLeadForm} onClose={() => setShowLeadForm(false)} isDarkMode={isDarkMode} siteSettings={siteSettings} />
    </div>
  );
};

export default PortfolioLanding;