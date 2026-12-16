import"./modulepreload-polyfill-wMinxHhO.js";import{T as e,_ as t,b as n,c as r,d as i,h as a,n as o,t as s,u as c,x as l}from"./firebase-BGZzn1oi.js";console.log=()=>{},console.debug=()=>{},console.info=()=>{},console.warn=()=>{};function u(e){return String(e??``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}var d=localStorage.getItem(`secret_games_device_id`);if(!d){let e=new Uint8Array(8);crypto.getRandomValues(e),d=`dev_`+Array.from(e,e=>e.toString(16).padStart(2,`0`)).join(``);try{localStorage.setItem(`secret_games_device_id`,d)}catch{}}var f=null,p=new URLSearchParams(window.location.search).get(`id`),m=null;function h(){try{let e=Date.now();for(let t=localStorage.length-1;t>=0;t--){let n=localStorage.key(t);if(n&&n.startsWith(`sp_unlocked_`))try{let t=JSON.parse(localStorage.getItem(n)||`{}`);(!t.ts||e-t.ts>=14400*1e3)&&localStorage.removeItem(n)}catch{localStorage.removeItem(n)}}}catch{}}function g(e){try{let t=sessionStorage.getItem(`sp_unlocked_${e}`)||localStorage.getItem(`sp_unlocked_${e}`);if(!t)return!1;let n=JSON.parse(t);return n&&typeof n.ts==`number`&&Date.now()-n.ts<14400*1e3}catch{return!1}}function _(e){document.getElementById(`loading-screen`)?.classList.add(`hidden`),document.getElementById(`error-screen`)?.classList.remove(`hidden`);let t=document.getElementById(`error-message`);t&&(t.innerText=e)}function v(e){document.getElementById(`loading-screen`)?.classList.add(`hidden`),document.getElementById(`main-content`)?.classList.remove(`hidden`);let t=e.themeColors?.accent||`#eab308`;document.documentElement.style.setProperty(`--accent-color`,t)}function y(){window.lucide&&typeof window.lucide.createIcons==`function`&&window.lucide.createIcons()}async function b(){if(h(),!p||!/^[A-Za-z0-9_-]{6,64}$/.test(p)){_(`عفواً، لم يتم العثور على رابط صالح.`);return}if(!g(p)){_(`يرجى فتح صفحة الذكرى أولاً وإدخال كلمة المرور ثم الدخول لصالة الألعاب من داخلها 🔒`);return}try{await c(s,r),await i(s);let t=await a(e(o,`memories`,p));if(t.exists()){let e=t.data();e.allowGames&&!e.isArchived?(f=e,v(e)):_(`عفواً، صالة الألعاب غير مفعلة لهذه الصفحة.`)}else _(`عفواً، هذه الصفحة غير موجودة.`)}catch{_(`حدث خطأ أثناء الاتصال بالسيرفر. يرجى التأكد من اتصالك بالإنترنت وتحديث الصفحة.`)}}function x(e){let t=document.getElementById(`bg-emojis`);if(!(!t||!e)){t.innerHTML=``;for(let n=0;n<6;n++){let n=document.createElement(`div`);n.innerText=e[Math.floor(Math.random()*e.length)],n.className=`absolute animate-float opacity-30 text-5xl`,n.style.left=`${10+Math.random()*80}%`,n.style.top=`${10+Math.random()*80}%`,n.style.animationDelay=`${Math.random()*2}s`,n.style.animationDuration=`${4+Math.random()*4}s`,t.appendChild(n)}}}function S(e){document.getElementById(`main-content`)?.classList.add(`hidden`);let t=document.getElementById(`game-container`);t?.classList.remove(`hidden`),t?.classList.add(`flex`);let n=document.getElementById(`current-game-title`),r=document.getElementById(`game-area`);e===`game-ajnek`&&n&&r&&(n.innerHTML=`<i data-lucide="users" class="w-5 h-5 text-yellow-500"></i> عاجنك وخابزك`,w(r)),y()}async function C(){if(confirm(`هل أنت متأكد أنك تريد الخروج؟ إذا كنت في منتصف اللعبة سيتم إنهائها للطرف الآخر أيضاً.`)){if(m&&=(m(),null),o&&p)try{await l(e(o,`game_rooms`,`${p}_ajnek`),{status:`closed`})}catch{}document.getElementById(`game-container`)?.classList.add(`hidden`),document.getElementById(`game-container`)?.classList.remove(`flex`),document.getElementById(`main-content`)?.classList.remove(`hidden`);let t=document.getElementById(`game-area`);t&&(t.innerHTML=``);let n=document.getElementById(`bg-emojis`);n&&(n.innerHTML=``)}}function w(r){let i=d,s=e(o,`game_rooms`,`${p}_ajnek`),c=[{id:1,selfQ:`إيه هو لونك المفضل؟ 🎨`,guessQ:`إيه هو لون [name] المفضل؟ 🎨`,emoji:`🎨`},{id:2,selfQ:`أكتر أكلة بتحبها جداً؟ 🍕`,guessQ:`إيه هي أكتر أكلة [name] [v_love_ha] جداً؟ 🍕`,emoji:`🍔`},{id:3,selfQ:`تاريخ ميلادك إمتى؟ (يوم وشهر) 🎂`,guessQ:`تاريخ ميلاد [name] إمتى؟ 🎂`,emoji:`🎉`},{id:4,selfQ:`إيه أكتر حاجة بتعصبك؟ 😤`,guessQ:`إيه أكتر حاجة بتعصب [name]؟ 😤`,emoji:`😠`},{id:5,selfQ:`أكتر اسم دلع بتحب تتنادى بيه؟ 🥰`,guessQ:`أكتر اسم دلع [name] [v_love_ho]؟ 🥰`,emoji:`💖`},{id:6,selfQ:`لو هتسافر مكان واحد في العالم، تختار فين؟ ✈️`,guessQ:`لو [name] [v_travel] مكان واحد في العالم، [v_choose] فين؟ ✈️`,emoji:`🌍`},{id:7,selfQ:`إيه هو مشروبك المفضل؟ ☕`,guessQ:`إيه هو مشروب [name] المفضل؟ ☕`,emoji:`🧋`},{id:8,selfQ:`أكتر فيلم أو مسلسل بتحبه؟ 🎬`,guessQ:`أكتر فيلم أو مسلسل [name] [v_love_ho]؟ 🎬`,emoji:`🍿`},{id:9,selfQ:`مقاس حذائك (كوتشي) كام؟ 👟`,guessQ:`مقاس حذاء [name] كام؟ 👟`,emoji:`👞`},{id:10,selfQ:`إيه هي أكبر مخاوفك (فوبيا)؟ 👻`,guessQ:`إيه هي أكبر فوبيا/خوف عند [name]؟ 👻`,emoji:`🕷️`}],h=null,g=null;function _(){x([`👨‍🍳`,`👩‍🍳`,`🥖`,`🥨`,`🥐`,`🧠`,`🤔`,`✨`]),r.innerHTML=`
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
    `,y(),document.getElementById(`yalla-bina-btn`).onclick=()=>{r.innerHTML=`
        <div class="flex flex-col items-center justify-center h-full p-6 text-center animate-fade-in flex-1">
          <i data-lucide="loader-2" class="w-16 h-16 text-yellow-500 animate-spin mb-4 drop-shadow-[0_0_15px_rgba(234,179,8,0.5)]"></i>
          <h3 class="text-2xl font-bold font-alexandria text-white tracking-wider">جاري إنشاء الغرفة السحرية... ✨</h3>
        </div>
      `,y(),v()}}async function v(){try{let e=await a(s);if(!e.exists()||e.data().status===`closed`)h=1,await n(s,{status:`waiting`,p1:{id:i,name:f?.recipientName||``,gender:``,ready:!1,answers:{},guesses:{},score:0},p2:{id:null,name:f?.senderName||``,gender:``,ready:!1,answers:{},guesses:{},score:0},currentQ:0,lastAction:Date.now()});else{let t=e.data();if(t.p1.id===i)h=1;else if(t.p2.id===i)h=2;else if(!t.p2.id)h=2,await l(s,{"p2.id":i,status:`waiting`});else{alert(`الغرفة ممتلئة حالياً.`),C();return}}b()}catch{alert(`حدث خطأ أثناء الاتصال بغرفة اللعب.`),C()}}function b(){m=t(s,e=>{if(e.exists()){if(g=e.data(),g.status===`closed`){alert(`تم إغلاق اللعبة من الطرف الآخر.`),C();return}E()}})}function S(e,t,n){let r=u(t),i=e.replace(/\[name\]/g,`<span class="text-[var(--guess-theme)] underline decoration-wavy decoration-[var(--guess-theme)] underline-offset-4">${r}</span>`);return i=n===`boy`?i.replace(/\[v_love_ha\]/g,`بيحبها`).replace(/\[v_love_ho\]/g,`بيحبه`).replace(/\[v_travel\]/g,`هيسافر`).replace(/\[v_choose\]/g,`هيختار`):i.replace(/\[v_love_ha\]/g,`بتحبها`).replace(/\[v_love_ho\]/g,`بتحبه`).replace(/\[v_travel\]/g,`هتسافر`).replace(/\[v_choose\]/g,`هتختار`),i}function w(e){return e?e.trim().toLowerCase().replace(/[أإآ]/g,`ا`).replace(/ة/g,`ه`).replace(/ى/g,`ي`).replace(/[^ا-ي0-9a-z]/g,``):``}function T(e,t){let n=w(e),r=w(t);return!!(n===r||n.length>2&&r.length>2&&(n.includes(r)||r.includes(n)))}function E(){if(!g)return;let e=h===1?g.p1:g.p2,t=h===1?g.p2:g.p1;if(r.innerHTML=``,g.status===`waiting`){x([`👋`,`👀`,`🎮`,`✨`,`⏳`]),r.innerHTML=`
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
              <input id="my-name" type="text" maxlength="40" value="${u(e.name)}" class="w-full bg-black/50 border border-white/10 p-4 rounded-xl text-center font-bold text-white outline-none focus:border-yellow-500 transition shadow-inner text-lg" placeholder="اكتب اسمك..." ${e.ready?`disabled`:``} />
            </div>

            <div class="flex gap-4 mb-6 relative z-10">
              <label class="flex-1 cursor-pointer relative text-blue-400 group">
                <input type="radio" name="my_gender" value="boy" class="peer hidden gender-radio" ${e.gender===`boy`?`checked`:``} ${e.ready?`disabled`:``}>
                <div class="p-4 text-center border-2 border-white/10 rounded-2xl transition-all peer-hover:border-blue-400/50 flex flex-col items-center gap-2 bg-black/20 group-active:scale-95">
                  <span class="text-4xl group-hover:animate-bounce">👦🏻</span>
                  <span class="text-sm font-bold">ولد</span>
                </div>
              </label>
              <label class="flex-1 cursor-pointer relative text-pink-400 group">
                <input type="radio" name="my_gender" value="girl" class="peer hidden gender-radio" ${e.gender===`girl`?`checked`:``} ${e.ready?`disabled`:``}>
                <div class="p-4 text-center border-2 border-white/10 rounded-2xl transition-all peer-hover:border-pink-400/50 flex flex-col items-center gap-2 bg-black/20 group-active:scale-95">
                  <span class="text-4xl group-hover:animate-bounce">👩🏻</span>
                  <span class="text-sm font-bold">بنت</span>
                </div>
              </label>
            </div>

            ${e.ready?`<div class="w-full py-4 bg-green-500/20 border border-green-500/50 text-green-400 rounded-2xl font-bold flex justify-center items-center gap-2 shadow-[inset_0_0_20px_rgba(34,197,94,0.2)] animate-pulse"><i data-lucide="check-circle" class="w-6 h-6"></i> جاهز وفي انتظار ${t.id?`الطرف التاني...`:`دخول الطرف التاني...`}</div>`:`<button id="ready-btn" class="w-full py-4 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-black rounded-2xl font-black text-xl transition-transform active:scale-95 shadow-[0_10px_30px_rgba(245,158,11,0.4)] flex justify-center items-center gap-2"><i data-lucide="zap" class="w-6 h-6"></i> أنا جاهز!</button>`}
          </div>

          <div class="w-full glass-card p-4 rounded-2xl flex items-center justify-between shadow-lg">
            <div class="flex items-center gap-4">
              <div class="w-12 h-12 rounded-full bg-black/50 flex items-center justify-center border border-white/10 text-2xl shadow-inner">
                ${t.id?t.gender===`boy`?`👦🏻`:t.gender===`girl`?`👩🏻`:`👤`:`⏳`}
              </div>
              <div>
                <p class="font-bold text-white text-base">${t.id?u(t.name)||`مجهول`:`الطرف التاني`}</p>
                <p class="text-xs ${t.ready?`text-green-400 font-bold`:`text-gray-400`}">${t.id?t.ready?`جاهز للعب!`:`بيجهز نفسه...`:`لسه مدخلش الغرفة...`}</p>
              </div>
            </div>
            <div class="bg-black/40 p-2 rounded-full">
              ${t.ready?`<i data-lucide="check-circle" class="text-green-400 w-6 h-6"></i>`:`<i data-lucide="loader-2" class="text-gray-500 w-6 h-6 animate-spin"></i>`}
            </div>
          </div>
        </div>
      `;let n=e.gender;r.querySelectorAll(`input[name="my_gender"]`).forEach(e=>{e.addEventListener(`change`,e=>{n=e.target.value})}),e.ready||(document.getElementById(`ready-btn`).onclick=async()=>{let e=document.getElementById(`my-name`).value.trim().slice(0,40);if(!e||!n)return alert(`لازم تكتب اسمك وتختار نوعك!`);let r={[`p${h}.name`]:e,[`p${h}.gender`]:n,[`p${h}.ready`]:!0};t.ready&&(r.status=`playing_self`);try{await l(s,r)}catch{alert(`حدث خطأ أثناء إرسال البيانات.`)}})}else if(g.status===`playing_self`){let n=g.currentQ,i=c[n],a=n/c.length*100;x([`🤫`,`✍️`,`💭`,`📝`,i.emoji]);let o=e.answers[i.id],d=t.answers[i.id];o?(x([`⏳`,`☕`,`👀`,`📱`]),r.innerHTML=`
          <div class="flex flex-col items-center justify-center min-h-[80vh] p-6 text-center animate-fade-in">
            <div class="w-24 h-24 bg-green-500/20 text-green-400 rounded-full flex items-center justify-center mb-8 border border-green-500/30 shadow-[0_0_40px_rgba(34,197,94,0.3)] relative">
              <div class="absolute inset-0 bg-green-500/10 rounded-full animate-ping"></div>
              <i data-lucide="check" class="w-12 h-12 relative z-10"></i>
            </div>
            <h3 class="text-3xl font-black font-alexandria text-white mb-4 drop-shadow-md">إجابتك في الحفظ والصون 🔒</h3>
            <div class="bg-black/30 p-4 rounded-xl border border-white/10 flex items-center gap-3">
              <i data-lucide="loader-2" class="w-5 h-5 text-yellow-500 animate-spin"></i>
              <p class="text-gray-300 font-bold">مستنيين <span class="text-yellow-400">${u(t.name)}</span> يخلص...</p>
            </div>
          </div>
        `):(document.documentElement.style.setProperty(`--focus-color`,`rgba(59,130,246,0.4)`),r.innerHTML=`
          <div class="max-w-lg mx-auto p-4 md:p-6 pt-8 w-full animate-pop flex-1 flex flex-col">
            <div class="mb-8 shrink-0 bg-black/40 p-4 rounded-2xl border border-white/5 backdrop-blur-md">
              <div class="flex justify-between items-center text-sm font-bold mb-3 text-gray-300">
                <span class="flex items-center gap-2"><span class="text-2xl animate-bounce-rotate">🤫</span> <span class="text-blue-400">إجاباتك السرية</span></span>
                <span class="bg-white/10 px-4 py-1.5 rounded-full font-mono text-white shadow-inner">${n+1} / 10</span>
              </div>
              <div class="w-full bg-black/60 rounded-full h-2.5 overflow-hidden border border-white/5 shadow-inner">
                <div class="bg-gradient-to-r from-blue-600 to-blue-400 h-full rounded-full transition-all duration-500 shadow-[0_0_15px_rgba(59,130,246,0.8)] relative" style="width: ${a}%">
                  <div class="absolute inset-0 bg-white/20 w-full h-full" style="animation: shimmer 2s infinite linear;"></div>
                </div>
              </div>
            </div>

            <div class="question-card p-8 md:p-10 rounded-[2.5rem] text-center mb-8 relative flex-1 flex flex-col justify-center items-center">
              <div class="absolute -top-10 left-1/2 -translate-x-1/2 text-6xl drop-shadow-2xl animate-float">${i.emoji}</div>
              <h2 class="text-2xl md:text-3xl font-black font-alexandria text-white leading-relaxed mb-10 drop-shadow-md mt-4">${i.selfQ}</h2>
              <div class="w-full relative">
                <input type="text" id="ans-input" maxlength="150" class="input-glow w-full bg-black/60 border-2 border-white/10 focus:border-blue-500 p-5 md:p-6 rounded-2xl text-center font-bold text-xl text-white outline-none transition shadow-inner" placeholder="إجابتك بصراحة..." autocomplete="off" />
              </div>
            </div>

            <button id="submit-ans" class="w-full py-5 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white rounded-2xl font-black text-xl transition-all active:scale-95 shadow-[0_15px_40px_rgba(59,130,246,0.4)] shrink-0 flex justify-center items-center gap-2 hover:-translate-y-1">
              تأكيد وإرسال سراً <i data-lucide="lock" class="w-6 h-6"></i>
            </button>
          </div>
        `,setTimeout(()=>document.getElementById(`ans-input`)?.focus(),300),document.getElementById(`submit-ans`).onclick=async()=>{let e=document.getElementById(`ans-input`).value.trim().slice(0,150);if(!e)return;let t={[`p${h}.answers.${i.id}`]:e};d&&(n<c.length-1?t.currentQ=n+1:(t.status=`playing_guess`,t.currentQ=0));try{await l(s,t)}catch{}},document.getElementById(`ans-input`).addEventListener(`keypress`,e=>{e.key===`Enter`&&document.getElementById(`submit-ans`).click()}))}else if(g.status===`playing_guess`){let n=g.currentQ,i=c[n],a=n/c.length*100;x([`🤔`,`🧠`,`🎯`,`👀`,i.emoji]);let o=e.guesses[i.id],d=t.guesses[i.id];if(o)x([`⏳`,`😬`,`👀`,`⁉️`]),r.innerHTML=`
          <div class="flex flex-col items-center justify-center min-h-[80vh] p-6 text-center animate-fade-in">
            <div class="w-24 h-24 bg-purple-500/20 text-purple-400 rounded-full flex items-center justify-center mb-8 border border-purple-500/30 shadow-[0_0_40px_rgba(168,85,247,0.3)] relative">
              <div class="absolute inset-0 bg-purple-500/10 rounded-full animate-ping"></div>
              <i data-lucide="eye" class="w-12 h-12 relative z-10 animate-pulse"></i>
            </div>
            <h3 class="text-3xl font-black font-alexandria text-white mb-4 drop-shadow-md">في انتظار ${u(t.name)}...</h3>
            <div class="bg-black/30 p-4 rounded-xl border border-white/10 flex items-center justify-center gap-3 w-full max-w-xs mx-auto">
              <i data-lucide="loader-2" class="w-5 h-5 text-yellow-500 animate-spin"></i>
              <p class="text-gray-300 font-bold">بيفكر في إجابته...</p>
            </div>
          </div>
        `;else{let o=S(i.guessQ,t.name,t.gender);document.documentElement.style.setProperty(`--guess-theme`,`#a855f7`),document.documentElement.style.setProperty(`--focus-color`,`rgba(168,85,247,0.4)`),r.innerHTML=`
          <div class="max-w-lg mx-auto p-4 md:p-6 pt-8 w-full animate-pop flex-1 flex flex-col">
            <div class="mb-8 shrink-0 bg-black/40 p-4 rounded-2xl border border-white/5 backdrop-blur-md">
              <div class="flex justify-between items-center text-sm font-bold mb-3 text-gray-300">
                <span class="flex items-center gap-2"><span class="text-2xl animate-pulse">🤔</span> <span class="text-purple-400">وقت التخمين!</span></span>
                <span class="bg-white/10 px-4 py-1.5 rounded-full font-mono text-white shadow-inner">${n+1} / 10</span>
              </div>
              <div class="w-full bg-black/60 rounded-full h-2.5 overflow-hidden border border-white/5 shadow-inner">
                <div class="bg-gradient-to-r from-purple-600 to-purple-400 h-full rounded-full transition-all duration-500 shadow-[0_0_15px_rgba(168,85,247,0.8)] relative" style="width: ${a}%">
                  <div class="absolute inset-0 bg-white/20 w-full h-full" style="animation: shimmer 2s infinite linear;"></div>
                </div>
              </div>
            </div>

            <div class="question-card p-8 md:p-10 rounded-[2.5rem] border-t border-l border-purple-500/30 text-center shadow-[0_25px_50px_rgba(0,0,0,0.6)] mb-8 relative flex-1 flex flex-col justify-center items-center">
              <div class="absolute -top-10 left-1/2 -translate-x-1/2 w-20 h-20 bg-[#1a1a2e] rounded-full border-4 border-purple-500 flex items-center justify-center shadow-[0_0_30px_rgba(168,85,247,0.5)]">
                <i data-lucide="brain" class="w-10 h-10 text-purple-400 animate-pulse"></i>
              </div>
              <h2 class="text-2xl md:text-3xl font-black font-alexandria leading-relaxed mb-10 drop-shadow-md text-white mt-6">${o}</h2>
              <div class="w-full relative">
                <input type="text" id="guess-input" maxlength="150" class="input-glow w-full bg-black/60 border-2 border-white/10 focus:border-white p-5 md:p-6 rounded-2xl text-center font-bold text-xl text-white outline-none transition shadow-inner" placeholder="يا ترى هيجاوب يقول إيه؟..." autocomplete="off" />
              </div>
            </div>

            <button id="submit-guess" class="w-full py-5 bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white rounded-2xl font-black text-xl transition-transform active:scale-95 shadow-[0_15px_40px_rgba(168,85,247,0.4)] shrink-0 flex justify-center items-center gap-3 hover:-translate-y-1">
              <i data-lucide="scan-eye" class="w-6 h-6"></i> اكشف النتيجة!
            </button>
          </div>
        `,setTimeout(()=>document.getElementById(`guess-input`)?.focus(),300),document.getElementById(`submit-guess`).onclick=async()=>{let r=document.getElementById(`guess-input`).value.trim().slice(0,150);if(!r)return;let a=t.answers[i.id],o=T(r,a),u=e.score+(o?1:0),f={[`p${h}.guesses.${i.id}`]:r,[`p${h}.score`]:u};d&&(n<c.length-1?f.currentQ=n+1:f.status=`finished`);try{await l(s,f),D(o,r,a,t.name,()=>{})}catch{}},document.getElementById(`guess-input`).addEventListener(`keypress`,e=>{e.key===`Enter`&&document.getElementById(`submit-guess`).click()})}}else if(g.status===`finished`){x([`🏆`,`🎉`,`🎊`,`✨`,`❤️`,`🔥`]);let e=Math.round(g.p1.score/c.length*100),t=Math.round(g.p2.score/c.length*100),n=u(g.p1.name),i=u(g.p2.name),a=``,o=``,d=``;e>t?(a=`🏆 ${n} الفائز!`,o=`<span class="text-blue-400 font-bold">${n}</span> طلع عاجن <span class="text-purple-400 font-bold">${i}</span> وخابزه أكتر! 🎉`,d=`from-blue-600 to-blue-400`):t>e?(a=`🏆 ${i} الفائز!`,o=`<span class="text-purple-400 font-bold">${i}</span> طلعت عاجنة <span class="text-blue-400 font-bold">${n}</span> وخابزاه أكتر! 🎉`,d=`from-purple-600 to-pink-500`):(a=`🤝 تعادل أسطوري!`,o=`انتو الاتنين فاهمين بعض صح وحافظين بعض! ❤️`,d=`from-yellow-500 to-orange-500`);let f=`<div class="space-y-6 mt-12 w-full">`;c.forEach(e=>{let t=g.p1.answers[e.id]||`-`,r=g.p2.answers[e.id]||`-`,a=g.p1.guesses[e.id]||`-`,o=g.p2.guesses[e.id]||`-`,s=T(a,r),c=T(o,t);f+=`
          <div class="question-card rounded-[2rem] p-6 text-right relative overflow-hidden hover:-translate-y-1 transition-transform">
            <div class="absolute top-0 right-0 w-16 h-16 bg-white/5 rounded-full blur-xl"></div>
            <h5 class="text-base md:text-lg font-bold text-white mb-5 border-b border-white/10 pb-3 pl-2 flex items-center gap-2">
              <span class="text-2xl">${e.emoji}</span> ${e.selfQ}
            </h5>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
              <div class="bg-black/50 p-5 rounded-2xl border-l-4 ${s?`border-l-green-500 shadow-[inset_0_0_20px_rgba(34,197,94,0.05)]`:`border-l-red-500 shadow-[inset_0_0_20px_rgba(239,68,68,0.05)]`} relative">
                <div class="absolute top-3 left-3 text-2xl">${s?`✅`:`❌`}</div>
                <div class="text-gray-400 mb-3 text-xs font-bold"><span class="text-blue-400">${n}</span> خمن:</div>
                <div class="font-bold text-white text-lg mb-2">"${u(a)}"</div>
                <div class="opacity-70 text-xs bg-white/5 p-2.5 rounded-xl mt-3 flex items-center gap-2">
                  <i data-lucide="info" class="w-4 h-4"></i> الحقيقة: <span class="font-bold text-white">"${u(r)}"</span>
                </div>
              </div>
              <div class="bg-black/50 p-5 rounded-2xl border-l-4 ${c?`border-l-green-500 shadow-[inset_0_0_20px_rgba(34,197,94,0.05)]`:`border-l-red-500 shadow-[inset_0_0_20px_rgba(239,68,68,0.05)]`} relative">
                <div class="absolute top-3 left-3 text-2xl">${c?`✅`:`❌`}</div>
                <div class="text-gray-400 mb-3 text-xs font-bold"><span class="text-purple-400">${i}</span> خمن:</div>
                <div class="font-bold text-white text-lg mb-2">"${u(o)}"</div>
                <div class="opacity-70 text-xs bg-white/5 p-2.5 rounded-xl mt-3 flex items-center gap-2">
                  <i data-lucide="info" class="w-4 h-4"></i> الحقيقة: <span class="font-bold text-white">"${u(t)}"</span>
                </div>
              </div>
            </div>
          </div>
        `}),f+=`</div>`,r.innerHTML=`
        <div class="max-w-4xl mx-auto p-4 md:p-8 animate-slide-up pb-24 w-full flex flex-col items-center">
          <div class="w-full text-center mb-6 bg-gradient-to-b from-[#1a1a2e] to-black/60 p-8 md:p-12 rounded-[3rem] border border-white/10 shadow-[0_30px_60px_rgba(0,0,0,0.7)] relative overflow-hidden">
            <div class="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5 mix-blend-overlay"></div>
            <div class="absolute top-0 left-0 w-full h-2 bg-gradient-to-r ${d}"></div>
            <div class="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br ${d} rounded-full mb-6 shadow-xl animate-bounce-slow">
              <i data-lucide="trophy" class="w-10 h-10 text-white"></i>
            </div>
            <h2 class="text-4xl md:text-6xl font-black font-alexandria text-white mb-4 drop-shadow-2xl">${a}</h2>
            <p class="text-gray-300 text-lg md:text-xl mb-10 max-w-md mx-auto leading-relaxed">${o}</p>
            <div class="flex justify-center items-end gap-4 md:gap-12 mt-6 relative z-10">
              <div class="text-center flex flex-col items-center">
                <div class="w-24 h-24 md:w-32 md:h-32 rounded-full border-8 ${e>t?`border-yellow-400 shadow-[0_0_40px_rgba(250,204,21,0.6)] scale-110 z-20`:`border-blue-500/30`} flex items-center justify-center text-3xl md:text-4xl font-black text-white bg-black/90 mb-4 transition-transform backdrop-blur-sm">
                  ${e}%
                </div>
                <span class="font-black text-xl text-blue-400 bg-blue-500/10 px-4 py-1 rounded-full border border-blue-500/20">${n}</span>
              </div>
              <div class="text-5xl opacity-20 font-black italic pb-12">VS</div>
              <div class="text-center flex flex-col items-center">
                <div class="w-24 h-24 md:w-32 md:h-32 rounded-full border-8 ${t>e?`border-yellow-400 shadow-[0_0_40px_rgba(250,204,21,0.6)] scale-110 z-20`:`border-purple-500/30`} flex items-center justify-center text-3xl md:text-4xl font-black text-white bg-black/90 mb-4 transition-transform backdrop-blur-sm">
                  ${t}%
                </div>
                <span class="font-black text-xl text-purple-400 bg-purple-500/10 px-4 py-1 rounded-full border border-purple-500/20">${i}</span>
              </div>
            </div>
          </div>

          <div class="w-full flex items-center gap-4 mb-2 mt-8">
            <div class="h-px bg-white/10 flex-1"></div>
            <h3 class="text-2xl font-black font-alexandria text-white flex items-center gap-3"><i data-lucide="file-search" class="text-yellow-500 w-6 h-6"></i> المراجعة النهائية</h3>
            <div class="h-px bg-white/10 flex-1"></div>
          </div>

          ${f}

          <div class="mt-16 w-full max-w-md flex flex-col gap-4">
            <button id="restart-btn" class="w-full py-5 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-black rounded-2xl font-black text-xl transition-transform active:scale-95 shadow-[0_15px_40px_rgba(245,158,11,0.4)] flex items-center justify-center gap-3 hover:-translate-y-1">
              <i data-lucide="rotate-ccw" class="w-6 h-6"></i> نلعب جولة تانية؟
            </button>
            <button id="exit-game-final-btn" class="w-full py-5 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-bold text-lg transition-colors border border-white/10 flex items-center justify-center gap-3">
              <i data-lucide="log-out" class="w-5 h-5 opacity-70"></i> خروج لصالة الألعاب
            </button>
          </div>
        </div>
      `,document.getElementById(`exit-game-final-btn`).onclick=()=>C(),document.getElementById(`restart-btn`).onclick=async()=>{try{await l(s,{status:`waiting`,"p1.ready":!1,"p2.ready":!1,"p1.answers":{},"p1.guesses":{},"p1.score":0,"p2.answers":{},"p2.guesses":{},"p2.score":0,currentQ:0})}catch{}}}y()}function D(e,t,n,r,i){let a=document.createElement(`div`);a.className=`fixed inset-0 z-[300] flex items-center justify-center p-4 backdrop-blur-2xl transition-all duration-300 bg-black/90`;let o=e?`bg-gradient-to-br from-green-400 to-green-600`:`bg-gradient-to-br from-red-500 to-rose-600`;if(a.innerHTML=`
      <div class="w-full max-w-sm bg-[#0a0a14] border-2 ${e?`border-green-500/50`:`border-red-500/50`} rounded-[2.5rem] p-8 text-center shadow-[0_20px_50px_rgba(0,0,0,0.8)] animate-pop transform scale-100 relative overflow-hidden">
        <div class="absolute inset-0 ${o} opacity-10 pointer-events-none"></div>
        <div class="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl"></div>
        <div class="w-28 h-28 mx-auto rounded-full ${o} text-white flex items-center justify-center mb-8 shadow-[0_0_50px_${e?`rgba(34,197,94,0.6)`:`rgba(239,68,68,0.6)`}] relative z-10 border-4 border-[#0a0a14]">
          <i data-lucide="${e?`check-circle`:`x-octagon`}" class="w-14 h-14"></i>
        </div>
        <h3 class="text-3xl font-black font-alexandria text-white mb-8 relative z-10 drop-shadow-md">${e?`عاش! إجابة صحيحة 🎯`:`غلط للأسف 💔`}</h3>
        <div class="space-y-4 text-sm text-right bg-black/60 p-6 rounded-3xl border border-white/10 mb-10 relative z-10 shadow-inner">
          <div>
            <span class="opacity-50 block text-[10px] uppercase tracking-widest mb-2 font-bold">إجابتك (تخمينك):</span>
            <span class="font-black text-white text-xl block bg-white/5 p-3 rounded-xl border border-white/5 line-through decoration-red-500/50 decoration-2">${u(t)}</span>
          </div>
          <div class="pt-2">
            <span class="opacity-50 block text-[10px] uppercase tracking-widest mb-2 font-bold">إجابة <span class="text-purple-400">${u(r)}</span> الحقيقية:</span>
            <span class="font-black ${e?`text-green-400`:`text-red-400`} text-xl block bg-${e?`green`:`red`}-500/10 p-3 rounded-xl border border-${e?`green`:`red`}-500/20">${u(n)}</span>
          </div>
        </div>
        <button id="close-feedback" class="w-full py-5 bg-white hover:bg-gray-200 text-black rounded-2xl font-black text-xl transition-transform active:scale-95 shadow-xl relative z-10 flex items-center justify-center gap-2">
          كمل اللعب <i data-lucide="arrow-left" class="w-5 h-5"></i>
        </button>
      </div>
    `,e){let e=a.querySelector(`span.line-through`);e&&e.classList.remove(`line-through`,`decoration-red-500/50`)}document.body.appendChild(a),y();try{let t=window.AudioContext||window.webkitAudioContext;if(t){let n=new t,r=n.createOscillator(),i=n.createGain();r.connect(i),i.connect(n.destination),e?(r.type=`sine`,r.frequency.setValueAtTime(523.25,n.currentTime),r.frequency.setValueAtTime(659.25,n.currentTime+.1),r.frequency.setValueAtTime(783.99,n.currentTime+.2),i.gain.setValueAtTime(.1,n.currentTime),i.gain.exponentialRampToValueAtTime(.01,n.currentTime+.5),r.start(n.currentTime),r.stop(n.currentTime+.5)):(r.type=`sawtooth`,r.frequency.setValueAtTime(300,n.currentTime),r.frequency.linearRampToValueAtTime(150,n.currentTime+.3),i.gain.setValueAtTime(.1,n.currentTime),i.gain.linearRampToValueAtTime(.01,n.currentTime+.3),r.start(n.currentTime),r.stop(n.currentTime+.3))}}catch{}document.getElementById(`close-feedback`).onclick=()=>{a.classList.add(`opacity-0`),a.querySelector(`div`).classList.add(`scale-90`),setTimeout(()=>{a.remove(),i()},300)}}_()}window.addEventListener(`DOMContentLoaded`,()=>{y(),document.getElementById(`btn-open-ajnek`)?.addEventListener(`click`,()=>S(`game-ajnek`)),document.getElementById(`btn-close-game`)?.addEventListener(`click`,()=>C()),document.querySelectorAll(`[data-close-window]`).forEach(e=>{e.addEventListener(`click`,()=>window.close())}),b()});