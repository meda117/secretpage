import React, { useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'; 
import { db } from '../config/firebase.js';
import { X, MessageCircle, User, CheckCircle2, Loader2, ArrowRight } from 'lucide-react';

const LeadFormModal = ({ isOpen, onClose, isDarkMode, siteSettings }) => {
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({ name: '', nickname: '', phone: '' });
    const [submitting, setSubmitting] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        const cleanName = formData.name.trim();
        const cleanNickname = formData.nickname.trim();
        const cleanPhone = formData.phone.trim();

        if (cleanName.length < 2 || cleanName.length > 80) {
            return alert('يرجى إدخال اسم صحيح (بين حرفين و 80 حرفاً).');
        }
        if (cleanNickname.length > 50) {
            return alert('اسم الدلع يجب ألا يتجاوز 50 حرفاً.');
        }
        if (!/^[\d+\-\s()]{8,20}$/.test(cleanPhone)) {
            return alert('يرجى إدخال رقم هاتف صحيح (من 8 إلى 20 رقماً).');
        }
        if (!db) return alert('حصلت مشكلة في الاتصال، جرب تاني');

        // Anti-spam cooldown (60 seconds per browser session)
        try {
            const lastSubmit = Number(sessionStorage.getItem('sp_last_lead_ts') || '0');
            if (Date.now() - lastSubmit < 60000) {
                return alert('تم إرسال طلبك بالفعل! يرجى الانتظار دقيقة قبل إرسال طلب جديد.');
            }
        } catch {}

        setSubmitting(true);
        try {
            await addDoc(collection(db, "leads"), {
                name: cleanName,
                nickname: cleanNickname,
                phone: cleanPhone,
                status: 'pending',
                isArchived: false,
                createdAt: serverTimestamp()
            });

            try { sessionStorage.setItem('sp_last_lead_ts', String(Date.now())); } catch {}

            let rawText = `أهلًا SecretPage 👋\nأنا حابب أعمل SecretPage لـ ${cleanName}`;
            if (cleanNickname) {
                rawText += `\nواسم الدلع: ${cleanNickname}`;
            }
            rawText += `\nوده رقم التواصل: ${cleanPhone}\n\nحابب أعرف التفاصيل وأبدأ إنشاء الصفحة ❤️`;

            const whatsappNumber = String(siteSettings?.whatsapp || import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/[^\d]/g, '');
            window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(rawText)}`, '_blank', 'noopener,noreferrer');
            onClose();
            
            setTimeout(() => {
                setStep(1);
                setFormData({ name: '', nickname: '', phone: '' });
            }, 500);
        } catch (error) {
            console.error("Error submitting lead: ", error);
            alert('حصلت مشكلة وإحنا بنبعت الطلب، جرب تاني بعد شوية.');
        }
        setSubmitting(false);
    };

    const handleBack = () => { if (step > 1) setStep(step - 1); };

    return (
        <div dir="rtl" className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center sm:p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-md transition-opacity" onClick={onClose}></div>
            
            <div className={`relative z-10 w-full sm:w-[480px] max-h-[90vh] overflow-y-auto rounded-t-[2rem] sm:rounded-[2rem] shadow-2xl transition-all duration-500 transform animate-slide-up-modal ${isDarkMode ? 'bg-[#0f0f13] text-white' : 'bg-white text-gray-900'}`}>
                
                <div className="flex items-center justify-between p-6 pb-2 sticky top-0 bg-inherit z-20">
                    <button onClick={handleBack} className={`p-2 rounded-full transition-colors ${step === 1 ? 'opacity-0 pointer-events-none' : 'opacity-100'} ${isDarkMode ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}>
                        <ArrowRight size={24} />
                    </button>
                    <div className="flex gap-1.5">
                        {[1, 2].map(i => (
                            <div key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === step ? 'w-8 bg-rose-500' : (i < step ? 'w-3 bg-rose-500/40' : (isDarkMode ? 'w-3 bg-white/10' : 'w-3 bg-black/10'))}`}></div>
                        ))}
                    </div>
                    <button onClick={onClose} className={`p-2 rounded-full transition-colors ${isDarkMode ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}>
                        <X size={24} />
                    </button>
                </div>

                <div className="p-8 pt-4 min-h-[360px] flex flex-col justify-center">
                    {step === 1 && (
                        <div className="animate-fade-in text-center">
                            <div className="w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-6 bg-rose-500/10 text-rose-500">
                                <User size={32} strokeWidth={1.5} />
                            </div>
                            <h2 className="text-3xl font-black font-alexandria mb-3 leading-tight">مين الشخص المحظوظ؟</h2>
                            <p className={`text-base mb-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>اكتب اسم الشخص اللي عايز تعمله المفاجأة.</p>
                            
                            <div className="text-right space-y-4">
                                <div>
                                    <label className={`block text-sm font-bold mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>اسم الشخص (مطلوب)</label>
                                    <input 
                                        autoFocus type="text" value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        onKeyDown={(e) => e.key === 'Enter' && formData.name.trim() && setStep(2)}
                                        placeholder="الاسم هنا..." 
                                        className={`w-full text-lg p-4 rounded-2xl outline-none transition-all ${isDarkMode ? 'bg-white/5 border border-white/10 focus:border-rose-500 text-white placeholder-gray-600' : 'bg-gray-50 border border-gray-200 focus:border-rose-500 text-gray-900 placeholder-gray-400'}`}
                                    />
                                </div>
                                <div>
                                    <label className={`block text-sm font-bold mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>اسم الدلع <span className="opacity-50 font-normal">(اختياري)</span></label>
                                    <input 
                                        type="text" value={formData.nickname}
                                        onChange={(e) => setFormData({ ...formData, nickname: e.target.value })}
                                        onKeyDown={(e) => e.key === 'Enter' && formData.name.trim() && setStep(2)}
                                        placeholder="يا..." 
                                        className={`w-full text-lg p-4 rounded-2xl outline-none transition-all ${isDarkMode ? 'bg-white/5 border border-white/10 focus:border-rose-500 text-white placeholder-gray-600' : 'bg-gray-50 border border-gray-200 focus:border-rose-500 text-gray-900 placeholder-gray-400'}`}
                                    />
                                </div>
                            </div>
                            <button 
                                onClick={() => setStep(2)}
                                disabled={!formData.name.trim()}
                                className="w-full mt-8 py-5 bg-gradient-to-r from-rose-500 to-pink-600 text-white rounded-2xl font-bold text-lg disabled:opacity-30 transition-all hover:scale-[1.02] active:scale-95 shadow-xl shadow-rose-500/20"
                            >
                                كمل الخطوة اللي بعدها
                            </button>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="animate-fade-in text-center">
                            <div className="w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-6 bg-emerald-500/10 text-emerald-500">
                                <MessageCircle size={32} strokeWidth={1.5} />
                            </div>
                            <h2 className="text-3xl font-black font-alexandria mb-3 leading-tight">آخر خطوة..</h2>
                            <p className={`text-base mb-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>اكتب رقم الواتساب بتاعك عشان نكلمك ونبدأ شغل على الصفحة.</p>
                            
                            <form onSubmit={handleSubmit} className="text-right">
                                <label className={`block text-sm font-bold mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>رقم الهاتف (مطلوب)</label>
                                <input 
                                    autoFocus type="tel" dir="ltr" value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    placeholder="01X XXXX XXXX" 
                                    className={`w-full text-left text-lg p-4 rounded-2xl outline-none transition-all tracking-widest ${isDarkMode ? 'bg-white/5 border border-white/10 focus:border-emerald-500 text-white placeholder-gray-600' : 'bg-gray-50 border border-gray-200 focus:border-emerald-500 text-gray-900 placeholder-gray-400'}`}
                                />
                                
                                <button 
                                    type="submit"
                                    disabled={!formData.phone.trim() || submitting}
                                    className="w-full mt-8 py-5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-bold text-lg disabled:opacity-50 transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/20"
                                >
                                    {submitting ? <Loader2 className="animate-spin" size={24}/> : <><CheckCircle2 size={24}/> تأكيد الطلب</>}
                                </button>
                            </form>
                            <p className="text-xs opacity-50 mt-4 text-center">أرقامك وبياناتك في أمان تام ومحدش بيشوفها غيرنا.</p>
                        </div>
                    )}
                </div>
            </div>
            
            <style>{`
                @keyframes slide-up-modal { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                .animate-slide-up-modal { animation: slide-up-modal 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                @keyframes fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
                .animate-fade-in { animation: fade-in 0.3s ease-out forwards; }
            `}</style>
        </div>
    );
};

export default LeadFormModal;
