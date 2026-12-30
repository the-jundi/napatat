(()=>{'use strict';
const SP=D.sp,BY=Object.fromEntries(SP.map(p=>[p.id,p])),TOUR=Object.fromEntries(D.tours.map(t=>[t.n,t])),app=document.getElementById('app');
const $=(s,r=app)=>r.querySelector(s),$$=(s,r=app)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* Latin words and numbers keep their own direction inside Arabic lines */
const tx=s=>esc(s).replace(/[A-Za-z][A-Za-z.'×-]*(?:\s+[A-Za-z][A-Za-z.'×-]*)*/g,m=>`<span class="la">${m}</span>`).replace(/\d+(?:[.,]\d+)?(?:\s?[–-]\s?\d+(?:[.,]\d+)?)?%?/g,m=>`<span class="num">${m}</span>`);
const la=s=>`<span class="la">${esc(s)}</span>`,img=(p,i,s)=>`img/${p.im[i][0]}${s?'_s':''}.webp`;
const rnd=n=>Math.floor(Math.random()*n),shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const cnt=(n,one,two,few,many)=>n===1?one:n===2?two:n%100>=3&&n%100<=10?`<span class="num">${n}</span> ${few}`:`<span class="num">${n}</span> ${many}`;
const kinds=n=>n===0?'لا شيء':cnt(n,'نوع واحد','نوعان','أنواع','نوعًا'),qs=n=>cnt(n,'سؤال واحد','سؤالان','أسئلة','سؤالًا');

/* ---- saved progress (this browser only) ---- */
const KEY='napatat-exam-2',day=(o=0)=>{const d=new Date();d.setDate(d.getDate()+o);return d.toLocaleDateString('en-CA')};
const EXAM='2026-12-31',EXAMTX='الخميس 31 ديسمبر';let S={sp:{},wrong:{},es:{},mode:'write',per:9,tours:[]};try{S=Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}delete S.exam;
let raw=localStorageGet(),kept=true;function localStorageGet(){try{return localStorage.getItem(KEY)||''}catch(e){return''}}
const save=()=>{try{raw=JSON.stringify(S);localStorage.setItem(KEY,raw);kept=true}catch(e){kept=false}};try{localStorage.setItem(KEY+'-t','1');localStorage.removeItem(KEY+'-t')}catch(e){kept=false}
/* another tab, or a page brought back from the cache: take the newest progress, never write an old one over it */
function sync(){const n=localStorageGet();if(n&&n!==raw){raw=n;try{S=Object.assign({sp:{},wrong:{},es:{},mode:'write',per:9,tours:[]},JSON.parse(n))}catch(e){}}if(/^(#\/?)?$/.test(location.hash)&&!app.contains(document.activeElement)){const y=scrollY;home();window.scrollTo({top:y,behavior:'instant'})}}
window.addEventListener('storage',e=>{if(e.key===KEY)sync()});window.addEventListener('pageshow',e=>{if(e.persisted)sync()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});setInterval(()=>{if(!document.hidden)sync()},6e4);
/* hours until the next recall: short gaps when the exam is within a week, days otherwise */
const left=()=>Math.round((new Date(EXAM)-new Date(day()))/864e5),cram=()=>left()>=0&&left()<=7,GAP=()=>cram()?[3,10,20,24,24]:[48,48,168,336,720],lvl=id=>S.sp[id]?S.sp[id].n:0;
function pass(id){const s=S.sp[id]||{n:0,due:0},t=Date.now();if(s.due<=t){s.n++;s.last=day();s.due=t+GAP()[Math.min(s.n-1,4)]*36e5}S.sp[id]=s;save()}
const due=()=>SP.filter(p=>S.sp[p.id]&&S.sp[p.id].due<=Date.now()).map(p=>p.id);
const fresh=()=>SP.filter(p=>!S.sp[p.id]&&(!S.tours.length||S.tours.includes(p.t))).map(p=>p.id);

/* ---- answer checking ---- */
const nar=s=>s.replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[^\u0621-\u064A ]/g,' ').split(/\s+/).filter(Boolean).map(w=>w.replace(/^(ال)(?=..)/,'')).filter(w=>w!=='شجره').join(' ');
const nla=s=>s.toLowerCase().replace(/'[^']*'/g,'').replace(/[^a-z\- ]/g,' ').trim().split(/\s+/).filter(Boolean);
function lev(a,b){let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]}
function chkAr(v,p){const a=nar(v);if(!a)return'no';let r='no';const other=SP.some(x=>x!==p&&nar(x.ar)===a);for(const n of[p.ar,...p.alt]){const b=nar(n)||n,d=lev(a.replace(/ /g,''),b.replace(/ /g,''));if(d===0)return'ok';if(d<=(b.length>6?2:b.length>3?1:0))r=other?r:'near'}return r}
function chkSci(v,p){const a=nla(v);if(a.length<2)return'no';let r='no';for(const n of[p.sci,p.syn].filter(Boolean)){const b=nla(n),d1=lev(a[0],b[0]),d2=lev(a.slice(1).join(''),b.slice(1,2).join(''));if(!d1&&!d2)return'ok';if(d1<=2&&d2<=2&&d1+d2<=3)r='near'}return r}

/* ---- pronunciation ---- */
let au;function say(id){if(!au)au=new Audio();au.src=`say/${id}.mp3`;au.play().catch(()=>toast('تعذّر تشغيل الصوت'))}
const sayBtn=p=>`<button class="btn s" data-say="${p.id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/></svg>اسمع النطق</button>`;
document.addEventListener('click',e=>{const b=e.target.closest('[data-say]');if(b)say(b.dataset.say)});
let tt;function toast(m){const t=document.getElementById('toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2200)}
const hook=p=>`<div class="hook"><p class="k">${tx(p.hk[1])}</p><p>${tx(p.hk[2])}</p></div>`;
const specs=p=>`<dl class="spec">${p.q.map(([a,b,v])=>`<div><dt>${a}</dt><dd>${esc(b)}</dd>${v?`<i aria-hidden="true" style="--v:${v}"></i>`:''}</div>`).join('')}</dl>`;
const asked=p=>`<dl class="spec six">${[['المجموعة',p.x.g.join('، أو ')],['لون الزهرة',p.x.fc&&p.x.fc[0]],['لون الورقة',p.x.lc],['نوع الورقة',p.x.lt],['الأصل',p.x.w==null?'':WILD[p.x.w]]].filter(y=>y[1]).map(([a,b])=>`<div><dt>${a}</dt><dd>${tx(b)}</dd></div>`).join('')}</dl>`;
let keys=null;document.addEventListener('keydown',e=>{if(keys&&!e.ctrlKey&&!e.metaKey&&!e.altKey)keys(e)});
function view(h,{acc,focus}={}){keys=null;app.innerHTML=h;app.style.setProperty('--ac',acc||'var(--forest)');window.scrollTo(0,0);if(focus!==false)app.focus({preventScroll:true})}

/* ---- pictures: a failed one is retried, then replaced by its small copy, then waits for a tap or for the network ---- */
const failed=new Set(),again1=m=>{failed.delete(m);m.dataset.r=0;m.src=m.src.split('?')[0].replace('_s.webp',m.dataset.s?'.webp':'_s.webp')+'?r='+Date.now()};
document.addEventListener('error',e=>{const m=e.target;if(!m||m.tagName!=='IMG')return;const n=+(m.dataset.r||0)+1,u=m.src.split('?')[0];m.dataset.r=n;
 if(n<4)setTimeout(()=>{if(m.isConnected)m.src=u+'?r='+n},n*800);else if(n===4&&/img\/.+\.webp$/.test(u)&&!/_s\.webp$/.test(u)){m.dataset.s=1;m.src=u.replace('.webp','_s.webp')}
 else{failed.add(m);if(!m.closest('button,a')){m.onclick=()=>again1(m);toast('ما حملت الصورة، اضغط مكانها لإعادة المحاولة')}}},true);
window.addEventListener('online',()=>[...failed].forEach(m=>m.isConnected?again1(m):failed.delete(m)));
const seen=new Map(),early=L=>L.forEach(u=>{if(u&&!seen.has(u)){const m=new Image();m.src=u;seen.set(u,m);if(seen.size>40)seen.delete(seen.keys().next().value)}});
const HALF=432e5,live=(s,ids)=>s&&Date.now()-s.at<HALF&&ids.every(i=>BY[i]);

/* ================= اليوم ================= */
/* before a near exam every day up to the exam takes new names; before a far one the last four days are for recall only */
function plan(n){const d=left();if(d<0)return'';if(!d)return'<p class="plan">الاختبار اليوم. راجع أخطاءك السابقة من صفحة الاختبار.</p>';if(!n)return`<p class="plan">الاختبار <b>${EXAMTX}</b>، باقي ${cnt(d,'يوم واحد','يومان','أيام','يومًا')}. بدأت حفظ كل الأنواع، فراجع المستحق واختبر نفسك.</p>`;
 const k=Math.min(n,Math.ceil(n/(d>7?d-4:d))),c=Math.ceil(k/S.per);
 return`<p class="plan">الاختبار <b>${EXAMTX}</b>، باقي ${cnt(d,'يوم واحد','يومان','أيام','يومًا')}. احفظ <b>${kinds(k)}</b> ${d>1?'كل يوم':'اليوم'}، أي ${cnt(c,'جلسة واحدة','جلستين','جلسات','جلسة')}.</p>`}
const nextAt=t=>{const h=Math.max(1,Math.round((t-Date.now())/36e5)),n=Math.round((new Date(new Date(t).toLocaleDateString('en-CA'))-new Date(day()))/864e5);return h<12?`بعد ${cnt(h,'ساعة','ساعتين','ساعات','ساعة')}`:n<=1?'بكرة':n===2?'بعد يومين':`بعد ${cnt(n,'','','أيام','يومًا')}`};
const clock=t=>{const d=Math.round((new Date(new Date(t).toLocaleDateString('en-CA'))-new Date(day()))/864e5),h=`<span class="num">${new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}).replace(/\s?[AP]M/,'')}</span>`+(new Date(t).getHours()<12?' ص':' م');return d<=0?`اليوم ${h}`:d===1?`بكرة ${h}`:nextAt(t)};
const pct=(a,b)=>`<i class="pb" aria-hidden="true" style="--v:${a/b*100}%"></i>`;
/* the whole way to the exam: learn, recall twice more, sit a mock, then the exam */
function trip(st){const N=SP.length,at=n=>SP.filter(p=>lvl(p.id)>=n).length,rv=n=>{const L=SP.filter(p=>lvl(p.id)===n).map(p=>S.sp[p.id].due),now=L.filter(t=>t<=Date.now()).length;return!L.length?'':now?`حان موعد ${kinds(now)}`:`موعدها ${clock(Math.min(...L))}`},ex=S.ex||[],d=left(),ss=Math.ceil((N-st)/S.per);
 const L=[['الحفظ',st,st===N?'حفظتها كلها':`باقي ${kinds(N-st)} في ${cnt(ss,'جلسة واحدة','جلستين','جلسات','جلسة')}`],
  ['المراجعة الأولى',at(2),rv(1)||(st?'':cram()?'بعد الحفظ بـ<span class="num">3</span> ساعات':'بعد الحفظ بيومين')],
  ['المراجعة الثانية',at(3),rv(2)||(at(3)?'':cram()?'بعد الأولى بـ<span class="num">10</span> ساعات':'بعد الأولى بيومين')]].map(([t,n,x])=>({t,n,x,ok:n===N}));
 const K=[...L.map(s=>({...s,v:`<b class="num">${s.n}</b> من <span class="num">${N}</span>`,p:s.n/N})),{t:'محاكاة الاختبار',v:ex.length?`<b class="num">${ex[ex.length-1]}%</b> آخر نتيجة`:'<b>لم تبدأ</b>',x:ex.length>1?`أفضل نتيجة ${tx(Math.max(...ex)+'%')} من ${cnt(ex.length,'','محاولتين','محاولات','محاولة')}`:ex.length?'أعدها لترفع نتيجتك':'<a href="#/exam">جرّبها الآن</a>',p:ex.length?ex[ex.length-1]/100:0,ok:ex.length>0}];
 if(d>=0)K.push({t:'الاختبار',v:`<b>${d?cnt(d,'بكرة','بعد يومين','أيام','يومًا'):'اليوم'}</b>`,x:tx(EXAMTX),end:1});
 const w=K.findIndex(s=>!s.ok);return`<section><h2>رحلتك إلى الاختبار</h2><ol class="trip">${K.map((s,i)=>`<li class="${s.ok?'ok':i===w?'now':''}"${i===w?' aria-current="step"':''}><h3>${s.t}</h3><p class="v">${s.v}</p>${s.end?'':pct(s.p,1)}<p class="x">${s.x}</p></li>`).join('')}</ol></section>`}
function home(){
 const du=due().slice(0,cram()?12:30),fr=fresh().slice(0,S.per),n=du.length+fr.length,done=SP.filter(p=>lvl(p.id)>=3).length,st=SP.filter(p=>lvl(p.id)).length;
 const pic=[...fr,...du,...shuf(SP.map(p=>p.id))].slice(0,5).map(i=>BY[i]);
 const did=Object.values(S.sp).some(s=>s.last===day())&&!du.length;
 const first=!st,lead=did&&fr.length?`ثبّت ما حفظته اليوم بالراحة، أو زد ${kinds(fr.length)} في جلسة إضافية.`:n?`${fr.length?kinds(fr.length)+' للحفظ':''}${fr.length&&du.length?'، و':''}${du.length?kinds(du.length)+' حان موعد مراجعتها':''}. تنتهي الجلسة عندما تجيب اسم كل نوع من ذاكرتك مرة صحيحة.`:'لا شيء مستحق الآن. اختبر نفسك في كل القائمة.';
 const soon=SP.map(p=>S.sp[p.id]).filter(Boolean).map(s=>s.due).sort((a,b)=>a-b)[0],go=pend()?'عندك جلسة ناقصة، كمّلها من نفس المكان.':du.length?`حان موعد مراجعة ${kinds(du.length)}${fr.length?`، ومعها ${kinds(fr.length)} للحفظ`:''}.`:fr.length?`باقي ${kinds(SP.length-st)}. الجلسة الجاية فيها ${kinds(fr.length)}.`:`حفظتها كلها. موعد المراجعة ${clock(soon)}.`;
 view(`${kept?'':'<p class="warn">هذا المتصفح لا يحفظ تقدمك. افتح الرابط في سفاري أو كروم، بدون وضع التصفح الخاص.</p>'}<div class="today"><div><h1>${first?'احفظ نباتات الجولات من شكلها':`حفظت ${tx(String(st))} من ${tx(String(SP.length))}`}</h1>${first?'':pct(st,SP.length)}<p class="lead">${first?lead:go}</p>
 <div class="row">${n||pend()?`<a class="btn p" href="#/session">${pend()?`<span>أكمل جلستك، بقي ${kinds(pend().all.length-pend().ok.length)}</span>`:first?'ابدأ الجلسة':'ابدأ الجلسة الجاية'}</a>`:'<a class="btn p" href="#/quiz">اختبر نفسك</a>'}<a class="btn" href="#/exam"><span>محاكاة الاختبار، ${tx('25')} سؤالًا</span></a></div>
 <div class="opt"><label>أنواع جديدة في الجلسة<select id="per">${[3,6,9,12,18].map(x=>`<option${x===S.per?' selected':''}>${x}</option>`).join('')}</select></label><label>طريقة الجواب<select id="mode"><option value="write"${S.mode==='write'?' selected':''}>كتابة</option><option value="say"${S.mode==='say'?' selected':''}>نطق بصوت عالٍ</option></select></label></div>${first?plan(SP.length):''}</div>
 ${first?`<div class="fan" aria-hidden="true">${pic.map(p=>`<img src="${img(p,0)}" alt="">`).join('')}</div>`:`<div class="mos" aria-hidden="true">${SP.map(p=>`<a tabindex="-1" class="d${Math.min(3,lvl(p.id))}" href="#/s/${p.id}" title="${esc(p.ar)}"><img src="${img(p,0,1)}" alt=""></a>`).join('')}</div>`}</div>
 ${trip(st)}
 <section><h2>حديقتك</h2><p>النبتة تتلوّن أول ما تجيب اسمها في جلسة. وإذا جبتها 3 مرات في مواعيد مراجعتها يظهر حولها إطار.</p>
 <div class="legend"><span><b class="num">${st}</b> حفظتها</span><span><b class="num">${done}</b> منها جبتها 3 مرات</span><span><b class="num">${SP.length-st}</b> باقية</span></div>
 ${D.tours.map(t=>{const L=SP.filter(p=>p.t===t.n);return`<div class="tourrow" style="--tc:${t.c}"><header><h3>الجولة ${t.name}</h3><span class="mut"><span class="num">${L.filter(p=>lvl(p.id)).length}</span> من <span class="num">${L.length}</span></span></header>${pct(L.filter(p=>lvl(p.id)).length,L.length)}<div class="garden">${L.map(p=>`<a class="d${Math.min(3,lvl(p.id))}" href="#/s/${p.id}" title="${esc(p.ar)}"><img loading="lazy" src="${img(p,0,1)}" alt="${esc(p.ar)}"></a>`).join('')}</div></div>`}).join('')}</section>
 <footer class="ft"><details><summary>لماذا هذه الطريقة؟</summary><ul><li>التخمين قبل رؤية الاسم حسّن التذكر نحو ${tx('10%')} (${la('Richland, Kornell & Kao 2009')}).</li><li>ربط الاسم بصفة في النبات أعطى أعلى تذكّر في تجربتين على بالغين يتعلمون تمييز النباتات (${la('Stagg & Donkin 2016')}).</li><li>من واصل اختبار نفسه تذكّر ${tx('80%')} بعد أسبوع، ومن توقف عنه تذكّر ${tx('36%')} (${la('Karpicke & Roediger 2008')}).</li></ul></details><p>تقدمك محفوظ في هذا المتصفح فقط. <button class="btn s" id="wipe">ابدأ من جديد</button></p></footer>`,{focus:false});
 $('#per').onchange=e=>{delete S.run;S.per=+e.target.value;save();home()};$('#mode').onchange=e=>{S.mode=e.target.value;save()};
 $('#wipe').onclick=e=>{if(e.target.dataset.s){S={sp:{},wrong:{},es:{},mode:S.mode,per:S.per,tours:[]};save();home();toast('مُسح التقدم')}else{e.target.dataset.s=1;e.target.textContent='اضغط مرة ثانية لمسح تقدمك'}};
}

/* ================= الجلسة ================= */
const pend=()=>live(S.run,S.run?S.run.all:[])&&S.run.Q.length?S.run:null;
function session(only){
 let nw=only?only.filter(i=>!S.sp[i]):fresh().slice(0,S.per),old=only?only.filter(i=>S.sp[i]):shuf(due()).slice(0,cram()?12:30);
 const sv=!only&&pend();if(sv)nw=old=[];
 const all=sv?sv.all:[...nw,...old],total=all.length,ok=new Set(sv?sv.ok:[]),slip=new Set(sv?sv.slip:[]);if(!total)return location.hash='#/';
 const Q=sv?[...sv.Q]:[];nw=[...nw];old=[...old];while(nw.length||old.length){const a=nw.splice(0,3),b=old.splice(0,a.length?2:5);a.forEach(i=>Q.push({k:'learn',id:i}));shuf([...a,...b]).forEach(i=>Q.push({k:'recall',id:i}))}
 const bar=()=>`<div class="bar"><button class="x" id="quit">إنهاء</button><div class="tr" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${ok.size}"><i style="width:${ok.size/total*100}%"></i></div><span class="mut"><span class="num">${ok.size}</span> من <span class="num">${total}</span></span></div>`;
 const put=h=>{view(`<div class="run">${bar()}${h}</div>`,{acc:BY[cur.id].ac});$('#quit').onclick=()=>{if(!only){delete S.run;save()}location.hash='#/'}};let cur;
 function next(){cur=Q.shift();const L=[cur,...Q].filter(Boolean);L.slice(0,4).forEach(x=>{if(x.k==='recall'&&x.i==null)x.i=telling(BY[x.id])});if(!only){if(cur)S.run={all,ok:[...ok],slip:[...slip],Q:L,at:Date.now()};else delete S.run;save()}if(!cur)return finish();
  early(L.slice(1,4).map(x=>img(BY[x.id],x.i||0)));cur.k==='learn'?learn():recall()}
 function learn(){const p=BY[cur.id];put(`<div class="q"><img class="pic" src="${img(p,0)}" alt="صورة النبات"><div><h2>وش اسمها؟</h2><p class="mut">خمّن قبل أن ترى الجواب. التخمين الخاطئ يساعد أيضًا.</p><div class="row" style="margin-top:24px"><button class="btn p" id="go">خمّنت، أظهر الاسم</button></div></div></div>`);
  const go=()=>{put(`<div class="q"><div>${p.v?`<video controls playsinline preload="metadata" poster="${p.v}.jpg" src="${p.v}.mp4"></video>`:`<img class="pic" src="${img(p,Math.min(1,p.im.length-1))}" alt="${esc(p.im[Math.min(1,p.im.length-1)][1])}">`}<div class="th">${p.im.map((m,i)=>`<button data-i="${i}" aria-label="${esc(m[1])}"><img src="${img(p,i,1)}" alt=""></button>`).join('')}</div></div><div><div class="name">${esc(p.ar)}</div><span class="sci la">${esc(p.sci)}</span>${hook(p)}<p style="margin-top:16px">${tx(p.mk)}</p>${asked(p)}${specs(p)}<div class="row" style="margin-top:20px"><button class="btn p" id="go">قلته بصوت عالٍ</button>${sayBtn(p)}</div></div></div>`);
   $$('.th button').forEach(b=>b.onclick=()=>{const m=$('.pic');if(m)m.src=img(p,+b.dataset.i);else{const v=$('video');v.pause();v.outerHTML=`<img class="pic" src="${img(p,+b.dataset.i)}" alt="">`}});$('#go').onclick=next;keys=e=>{if(e.key==='Enter'&&e.target.tagName!=='BUTTON')next()}};
  $('#go').onclick=go;keys=e=>{if(e.key==='Enter'&&e.target.tagName!=='BUTTON')go()}}
 function recall(){const p=BY[cur.id],i=cur.i;
  if(S.mode==='say'){put(`<div class="q"><img class="pic" src="${img(p,i)}" alt="صورة النبات"><div><h2>قل اسمها بصوت عالٍ</h2><p class="mut">الاسم العربي، ثم العلمي.</p><div class="row" style="margin-top:24px"><button class="btn p" id="go">أظهر الجواب</button></div></div></div>`);
   $('#go').onclick=()=>{put(`<div class="q"><img class="pic" src="${img(p,i)}" alt="${esc(p.im[i][1])}"><div><div class="name">${esc(p.ar)}</div><span class="sci la">${esc(p.sci)}</span>${hook(p)}<div class="row" style="margin-top:22px"><button class="btn p" id="y">عرفت الاسمين</button><button class="btn" id="n">أخطأت، أعدها عليّ</button>${sayBtn(p)}</div></div></div>`);$('#y').onclick=()=>good(p);$('#n').onclick=()=>bad(p)};return}
  put(`<div class="q"><img class="pic" src="${img(p,i)}" alt="صورة النبات"><form autocomplete="off"><h2>اكتب اسمها من ذاكرتك</h2><div class="fld"><label for="a">الاسم العربي</label><input type="text" id="a" lang="ar" autocorrect="off" spellcheck="false"></div><div class="fld"><label for="b">الاسم العلمي</label><input type="text" id="b" class="la" dir="ltr" lang="la" autocapitalize="off" autocorrect="off" spellcheck="false"></div><div class="row" style="margin-top:20px"><button class="btn p">تحقّق</button><button type="button" class="btn" id="idk">نسيته</button></div><div id="fb"></div></form></div>`);
  const f=$('form'),a=$('#a'),b=$('#b');a.focus({preventScroll:true});
  const show=()=>{const x=chkAr(a.value,p),y=chkSci(b.value,p),win=x!=='no'&&y!=='no',near=win&&(y==='near');a.className=x==='no'?'b':'g';b.className='la '+(y==='no'?'b':'g');a.readOnly=b.readOnly=true;
   $('.row',f).remove();$('#fb').innerHTML=`<div class="fb ${win?near?'near':'ok':'no'}"><strong>${win?near?'صحيح، وراجع الإملاء':'صحيح':'الجواب'}</strong>${esc(p.ar)}<br>${la(p.sci)}${win?'':`<br>${tx(p.hk[1])}. ${tx(p.hk[2])}`}</div><div class="row"><button type="button" class="btn p" id="nx">${win?'التالي':'فهمتها، أعدها عليّ بعد قليل'}</button>${sayBtn(p)}</div>`;
   const nx=()=>win?good(p):bad(p);$('#nx').onclick=nx;$('#nx').focus({preventScroll:true});$('#fb').scrollIntoView({block:'nearest'})};
  f.onsubmit=e=>{e.preventDefault();if(!a.readOnly)show()};$('#idk').onclick=show}
 function good(p){ok.add(p.id);pass(p.id);next()}
 function bad(p){slip.add(p.id);S.wrong[p.id]=(S.wrong[p.id]||0)+1;save();Q.splice(Math.min(3,Q.length),0,{k:'recall',id:p.id});next()}
 function finish(){const t=Math.min(...all.map(i=>S.sp[i].due)),more=fresh().length;
  view(`<div class="end"><h1>جبتها كلها من ذاكرتك</h1>${(n=>`<p class="sofar">حفظت ${tx(String(n))} من ${tx(String(SP.length))}</p>${pct(n,SP.length)}`)(SP.filter(p=>lvl(p.id)).length)}<p class="mut" style="font-size:20px;margin-top:14px">${kinds(total)} في هذه الجلسة${slip.size?`، ولم يثبت من أول مرة: ${kinds(slip.size)}`:''}. راجعها ${nextAt(t)}.</p>${missList([...slip])}<div class="row" style="justify-content:center;margin-top:30px">${more?'<button class="btn p" id="mr">جلسة جديدة</button>':''}<a class="btn${more?'':' p'}" href="#/">شاهد رحلتك</a><a class="btn" href="#/quiz">اختبار شامل</a></div></div>`);const m=$('#mr');if(m)m.onclick=()=>session()}
 next();if(sv&&(sv.ok.length||sv.slip.length))toast('كمّلنا من نفس المكان');
}
const missList=ids=>ids.length?`<ul class="miss">${ids.map(i=>BY[i]).map(p=>`<li><img src="${img(p,0,1)}" alt=""><div><b>${esc(p.ar)}</b>${la(p.sci)}</div><a href="#/s/${p.id}">راجعها</a></li>`).join('')}</ul>`:'';

/* ================= الأنواع ================= */
let flt={t:0,q:'',by:''};
const hues=p=>p.x.fc?Object.keys(HUE).filter(h=>p.x.fc[0].split(/ بمركز| معرّق|، وال/)[0].includes(h)):[],BYS={'':'بدون ترتيب',g:'المجموعة',f:'لون الزهرة',l:'نوع الورقة',c:'لون الورقة',a:'الفصيلة',w:'محلي أو مدخل',d:'تحمّل الجفاف',s:'تحمّل الملوحة'};
const KEYS={g:p=>[p.x.g[0]],f:hues,l:p=>[p.x.lt],c:p=>p.x.lc?[p.x.lc]:[],a:p=>[FA(p).join(' ')],w:p=>p.x.w==null?[]:[WILD[p.x.w]],d:p=>[LV[val(p,'الجفاف')]],s:p=>[LV[val(p,'الملوحة')]]};
function species(){
 view(`<section style="margin-top:34px"><h1>الأنواع</h1><div class="tools"><input type="search" id="q" placeholder="ابحث بالعربي أو العلمي" aria-label="بحث" value="${esc(flt.q)}"><div class="chips" role="group" aria-label="الجولة">${[{n:0,name:'الكل'},...D.tours].map(t=>`<button class="chip" data-t="${t.n}" aria-pressed="${flt.t===t.n}">${t.n?'الجولة ':''}${t.name}</button>`).join('')}</div><label class="by">رتّبها حسب<select id="by">${Object.entries(BYS).map(([k,v])=>`<option value="${k}"${flt.by===k?' selected':''}>${v}</option>`).join('')}</select></label></div><div class="list"></div></section>`,{focus:false});
 const draw=()=>{const a=nar(flt.q),b=flt.q.trim().toLowerCase(),L=SP.filter(p=>(!flt.t||p.t===flt.t)&&(!b||(a&&[p.ar,...p.alt].some(n=>nar(n).includes(a)))||(/[a-z]/.test(b)&&(p.sci+' '+p.syn).toLowerCase().includes(b))||String(p.no)===b));
  const card=p=>`<a href="#/s/${p.id}" style="--tc:${TOUR[p.t].c}"><img loading="lazy" src="${img(p,0,1)}" alt=""><b>${esc(p.ar)}</b>${la(p.sci)}</a>`,M=new Map();
  if(flt.by)L.forEach(p=>KEYS[flt.by](p).forEach(k=>M.set(k,[...(M.get(k)||[]),p])));const ord=/[ds]/.test(flt.by)?[...M].sort((a,b)=>LV.indexOf(b[0])-LV.indexOf(a[0])):[...M].sort((a,b)=>b[1].length-a[1].length);
  $('.list').innerHTML=!L.length?'<p class="mut">لا نتيجة. جرّب جزءًا من الاسم.</p>':flt.by?ord.map(([k,v])=>`<div class="grp"><h2>${tx(k)} <small class="mut">${kinds(v.length)}</small></h2><div class="cards sm">${v.map(card).join('')}</div></div>`).join(''):`<div class="cards">${L.map(card).join('')}</div>`};$('#by').onchange=e=>{flt.by=e.target.value;draw()};
 $('#q').oninput=e=>{flt.q=e.target.value;draw()};$$('.chip').forEach(c=>c.onclick=()=>{flt.t=+c.dataset.t;$$('.chip').forEach(x=>x.setAttribute('aria-pressed',x===c));draw()});draw()}
const ECO={water:'الاحتياج للماء',heat:'تحمّل الحرارة',cold:'تحمّل البرودة',drought:'تحمّل الجفاف',salinity:'تحمّل الملوحة',wind:'تحمّل الرياح',shade:'تحمّل الظل'};
function one(id){const p=BY[id];if(!p)return location.hash='#/species';const k=SP.indexOf(p),pv=SP[(k+SP.length-1)%SP.length],nx=SP[(k+1)%SP.length];
 view(`<article class="sp" style="--sc:${p.ac}"><div class="gal"><figure><img class="big" src="${img(p,0)}" alt="${esc(p.im[0][1])}"><figcaption>${esc(p.im[0][1])}</figcaption></figure><div class="th">${p.im.map((m,i)=>`<button data-i="${i}" aria-pressed="${!i}" aria-label="${esc(m[1])}"><img src="${img(p,i,1)}" alt=""></button>`).join('')}</div></div>
 <div><p class="mut">الجولة ${TOUR[p.t].name}، رقم <span class="num">${p.no}</span> في القائمة</p><h1>${esc(p.ar)}</h1><span class="sci la">${esc(p.sci)}</span><p class="mut">الفصيلة ${esc(FA(p)[0])} ${la(FA(p)[1])}${p.x.lf?`<br>في المراجع الحديثة: ${esc(p.fa)} ${la(p.fl.replace(/ \(.*/,''))}`:''}${p.syn?`<br>اسم آخر: ${la(p.syn)}`:''}</p>
 <div class="row" style="margin-top:14px">${sayBtn(p)}<button class="btn s" id="me">اختبرني فيها</button></div>${hook(p)}${p.v?`<video style="margin-top:20px" controls playsinline preload="metadata" poster="${p.v}.jpg" src="${p.v}.mp4"></video>`:''}
 <h3 style="margin-top:30px">ما يُسأل عنه</h3>${asked(p)}
 <h3 style="margin-top:30px">البيئة والتحمّل</h3>${specs(p)}
 <dl class="kv" style="margin-top:26px">${[['العلامة الفارقة',p.mk],['الموطن في المراجع',p.or_],...p.bot].map(([a,b])=>`<dt>${esc(a)}</dt><dd>${tx(b)}</dd>`).join('')}</dl>
 <dl class="kv">${[...p.sv,['الإكثار',p.pr],['في التصميم',p.ds],...(p.al?[['انتبه',p.al]]:[]),...(p.ex?[['معلومة',p.ex]]:[])].map(([a,b])=>`<dt>${esc(a)}</dt><dd>${tx(b)}</dd>`).join('')}</dl></div></article>
 <div class="nextprev"><a class="btn" href="#/s/${pv.id}">السابق: ${esc(pv.ar)}</a><a class="btn" href="#/s/${nx.id}">التالي: ${esc(nx.ar)}</a></div>`,{acc:p.ac});
 $$('.th button').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;$('.big').src=img(p,i);$('.big').alt=$('figcaption').textContent=p.im[i][1];$$('.th button').forEach(x=>x.setAttribute('aria-pressed',x===b))});
 $('#me').onclick=()=>quizRun(shuf(['pic','name','trait','sci','write','grp','fcol','ltyp','tol','wild']).slice(0,7).map(t=>make(t,p,SP)).filter(Boolean),'now')}

/* ================= الاختبار ================= */
const TYPES={pic:'صورة، والمطلوب الاسم',name:'اسم، والمطلوب الصورة',trait:'الصفة الفارقة',sci:'العربي والعلمي',write:'كتابة الاسم العلمي',spn:'عينة، والمطلوب كتابة اسمها',two:'اذكر نباتين',grp:'المجموعة النباتية',fcol:'لون الزهرة',lcol:'لون الورقة',ltyp:'نوع الورقة',tol:'الجفاف والملوحة',wild:'محلي أو مدخل',eco:'الري والتربة',fam:'الفصيلة'};
const GR={};D.groups.forEach(g=>g.forEach(i=>(GR[i]=GR[i]||[]).push(...g.filter(x=>x!==i))));
function others(p,n,pool,no=[]){const bad=new Set([p.id,...no]),near=shuf([...new Set(GR[p.id]||[])]).filter(i=>!bad.has(i)).slice(0,2),rest=shuf(pool.length>6?pool:SP).map(x=>x.id).filter(i=>!bad.has(i)&&!near.includes(i));return[...near,...rest].slice(0,n).map(i=>BY[i])}
/* species of one genus look alike: their leaves or bark alone cannot decide a photo question */
const sib=p=>SP.filter(x=>x!==p&&x.sci.split(' ')[0]===p.sci.split(' ')[0]).map(x=>x.id),TELL=/زهر|زهور|نور|باق|قناب/;
const alike=(p,i)=>/^(Ixora|Bougainvillea)/.test(p.sci)&&(p.sci[0]==='B'||!TELL.test(p.im[i][1]))||!/زهر|زهور|نور|باق|كامل|نخل|جذع|ساق|تاج|ثمر|قرن|قرون/.test(p.im[i][1])?sib(p):[];
const telling=p=>{const a=p.im.map((m,i)=>i).filter(i=>!sib(p).length||TELL.test(p.im[i][1])||(i===0&&!/^(Ixora|Boug)/.test(p.sci)));return a.length?a[rnd(a.length)]:0};
const EQ=[['salinity',3,1,'أيّها يتحمل الملوحة أكثر؟'],['drought',3,1,'أيّها يتحمل الجفاف أكثر؟'],['wind',3,1,'أيّها يتحمل الرياح أكثر؟'],['shade',3,1,'أيّها ينمو في الظل؟'],['water',1,3,'أيّها أقل احتياجًا للماء؟'],['water',3,1,'أيّها أكثر احتياجًا للماء؟']];
/* watering scale and soil side (rich / poor) used to keep wrong answers clearly wrong */
const WL=[[0,'شبه معدوم بعد التأسيس'],[1,'قليل'],[1.5,'قليل إلى متوسط'],[2,'متوسط'],[2.5,'متوسط إلى عالٍ'],[3,'عالٍ ومنتظم']],WAT={'شبه معدوم':0,'قليل':1,'قليل إلى متوسط':1.5,'متوسط إلى عالٍ':2.5},soil=p=>/^خصبة(?! إلى)/.test(p.q[1][1])?1:/^(فقيرة|رملية|أي|كل)/.test(p.q[1][1])?-1:0;
function make(t,p,pool,st,sp){if(t==='two')return pair(p,st);if(AT[t]||['spn','tol','wild'].includes(t))return ask(t,p,pool,st,sp);const two=x=>`<span>${esc(x.ar)}<br>${la(x.sci)}</span>`,why=`${tx(p.hk[1])}. ${tx(p.hk[2])}.`,o=(L,h)=>shuf([p,...L]).map(x=>({h:h(x),ok:x===p}));
 if(t==='pic'){const i=rnd(p.im.length);return{t,id:p.id,img:img(p,i),q:'ما اسم هذا النبات؟',o:o(others(p,3,pool,alike(p,i)),two),why}}
 if(t==='name')return{t,id:p.id,pics:1,q:`أي صورة هي ${esc(p.ar)}؟<br><span class="sci la">${esc(p.sci)}</span>`,o:o(others(p,3,pool,/^(Ixora|Boug)/.test(p.sci)?sib(p):[]),x=>`<img src="${img(x,Math.min(rnd(2),x.im.length-1))}" alt="صورة نبات"><span hidden>${esc(x.ar)}</span>`),why};
 if(t==='trait')return p.tr&&{t,id:p.id,q:tx(p.tr),sub:'أي نوع تصفه هذه العلامة؟',o:o(others(p,3,pool,p.nw),two),why};
 if(t==='sci'){const f=rnd(2);return{t,id:p.id,q:f?la(p.sci):esc(p.ar),sub:f?'ما اسمه العربي؟':'ما اسمه العلمي؟',o:o(others(p,3,pool),x=>`<span>${f?esc(x.ar):la(x.sci)}</span>`),why}}
 if(t==='write')return{t,id:p.id,img:img(p,telling(p)),q:esc(p.ar),sub:'اكتب الاسم العلمي',why};
 if(t==='eco'){const w=rnd(3),sc=soil(p);
  if(w===0){const x=WAT[p.eco.water[1]]??p.eco.water[0],L=shuf(WL.filter(([v])=>Math.abs(v-x)>=1)).slice(0,3),me=WL.find(([v])=>v===x);return{t,id:p.id,img:img(p,0),q:`كيف ريّ ${esc(p.ar)}؟`,o:shuf([me,...L]).map(y=>({h:`<span>${y[1]}</span>`,ok:y===me})),why:`${esc(p.ar)}، الري: ${esc(p.q[0][1])}.`}}
  if(w===1&&sc){const L=shuf(SP.filter(x=>soil(x)===-sc)).slice(0,3);return{t,id:p.id,q:`تربتها ${esc(p.q[1][1])}`,sub:'أي نبات من هذه تناسبه؟',o:o(L,two),why:`${esc(p.ar)}، التربة: ${esc(p.q[1][1])}.`}}
  const c=shuf(EQ).find(([k,a])=>p.eco[k]&&p.eco[k][0]===a);if(!c)return null;const L=shuf(SP.filter(x=>x.eco[c[0]]&&x.eco[c[0]][0]===c[2])).slice(0,3);return L.length===3&&{t,id:p.id,q:c[3],o:o(L,two),why:`${esc(p.ar)}، ${ECO[c[0]]}: ${esc(p.eco[c[0]][1])}.`}}}

/* ---- what the exam asks about: group, flower colour, leaf colour and type, tolerance, local or introduced, two examples of a trait ---- */
/* the course list decides the family; where references differ, the answer says so */
const LAT={Arecaceae:'Palmaceae',Poaceae:'Graminaceae',Asteraceae:'Compositae'},FA=p=>{if(p.x.lf)return p.x.lf;const l=p.fl.replace(/ \(.*/,'');return[p.fa,LAT[l]||l]};
const nz=s=>s.replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').toLowerCase();
const val=(p,k)=>{const y=p.q.find(z=>z[0]===k);return y?y[2]:0},LV=['','ضعيف','متوسط','عالٍ أو جيد'],WILD=['مدخل من خارج المنطقة','محلي أو بري في منطقتنا'];
const LTY=['بسيطة','مركبة ريشية','مركبة ريشية مضاعفة','مركبة راحية','راحية مروحية','شريطية','حرشفية','سيفية عصارية'],LTC=[[0,5],[0,6],[0,7],[5,7],[3,4]];
const LCO=['فضي','أخضر رمادي','أخضر داكن','أخضر زاهٍ','أخضر مصفر','مبرقش بالأحمر والنحاسي','نحاسي في الحديثة ثم أخضر','مخطط عرضيًا بالأخضر الداكن'],LCC=[[0,1],[2,3],[2,4],[3,4],[2,6],[3,6],[4,6],[5,6],[2,7],[3,7],[4,7]];
const clash=(L,C,a,b)=>a===b||C.some(([i,j])=>(L[i]===a&&L[j]===b)||(L[i]===b&&L[j]===a)),meet=(a,b)=>[...a].some(z=>b.includes(z));
const HUE={'أبيض':/بيض/,'أصفر':/صفر|ذهب/,'برتقالي':/برتقال/,'أحمر':/حمر|قرمز/,'وردي':/ورد|زهري/,'بنفسجي':/بنفسج|موف|ارجوان/,'أخضر':/خضر/,'كريمي':/كريم/,'مخفية':/مخفي|تظهر|تبان|تين/,'مخروط':/مخروط/};
const GRX={'نخيل':v=>/نخ/.test(v)&&!/شب/.test(v),'أشباه نخيل':v=>/شب/.test(v)&&/نخ/.test(v),'أشجار':v=>/شجر|اشجار/.test(v),'شجيرات':v=>/شجير/.test(v),'متسلقات':v=>/تسلق/.test(v),'تغطية أرضية':v=>/غطا|غطي|عصار|معمر|زاحف/.test(v),'مسطحات خضراء':v=>/مسطح|نجيل/.test(v)};
const LRX={'بسيطة':/بسيط/,'مركبة ريشية':/ريش/,'مركبة ريشية مضاعفة':/مضاعف|مزدوج/,'مركبة راحية':/راحي|كف/,'راحية مروحية':/مروح/,'شريطية':/شريط/,'حرشفية':/حرشف|حراشف/,'سيفية عصارية':/سيف|عصار/};
const near2=(a,L)=>L.some(b=>{b=nz(b).replace(/^ال/,'').replace(/ /g,'');return lev(a,b)<=(b.length>6?2:1)});
function chkFam(v,p){const a=nz(v).replace(/ال?فصيله\s*/g,'').trim().replace(/^ال/,'').replace(/ /g,'');if(a.length<3)return'no';const mine=[...FA(p),p.fa,...p.fl.replace(/[()]/g,'').split(' ')],bare=b=>nz(b).replace(/^ال/,'').replace(/ /g,'');if(mine.some(b=>bare(b)===a))return'ok';if(SP.some(x=>FA(x).some(b=>!mine.includes(b)&&bare(b)===a)))return'no';return near2(a,mine)?'near':'no'}
const chkGrp=(v,p)=>{const a=nz(v),hit=Object.keys(GRX).filter(g=>GRX[g](a));return hit.length&&hit.every(g=>p.x.g.includes(g))?'ok':'no'};
const chkLt=(v,p)=>{const a=nz(v),hit=LTY.filter(t=>LRX[t].test(a)&&!(t==='مركبة ريشية'&&/مضاعف|مزدوج/.test(a))&&!(t==='مركبة راحية'&&/مروح/.test(a)));return hit.length===1&&hit[0]===p.x.lt?'ok':'no'};
const chkHue=(v,p)=>{const a=nz(v),hit=Object.keys(HUE).filter(h=>HUE[h].test(a));return hit.length&&hit.every(h=>p.x.fc[1].includes(h))?'ok':'no'};
const chkAny=(v,p)=>{const a=chkAr(v,p);return a!=='no'?a:chkSci(v,p)};
const LEAFY=/ورق|وراق|سعف|وريق/,leafPic=p=>p.im.findIndex(m=>LEAFY.test(m[1])&&!/زهر|ثمر|قرن/.test(m[1])),noBloom=p=>{const L=p.im.map((m,i)=>i).filter(i=>!/زهر|زهور|نور|باق|قناب|مزهر/.test(p.im[i][1]));return L.length?L[rnd(L.length)]:-1};
const famWhy=p=>`${esc(p.ar)} من الفصيلة ${esc(FA(p)[0])} ${la(FA(p)[1])}.${p.x.lf?` هكذا في قائمة المقرر، وفي المراجع الحديثة: ${esc(p.fa)} ${la(p.fl.replace(/ \(.*/,''))}.`:''}`;
const wildWhy=p=>`${esc(p.ar)}: ${WILD[p.x.w]}.`;
/* v: right answer text · bad(p,x): x would also be right, or too close to call · h/n/m: question for a specimen, a name, several specimens */
const AT={
 grp:{v:p=>p.x.g[0],bad:(p,x)=>meet(p.x.g,x.x.g),h:'إلى أي مجموعة نباتية تنتمي هذه العينة؟',n:a=>`ما مجموعة ${a}؟`,m:p=>p.x.g[0]==='تغطية أرضية'?'أي عينة من نباتات التغطية الأرضية؟':`أي عينة من مجموعة ${/^أشباه|^مسطحات/.test(p.x.g[0])?p.x.g[0]:'ال'+p.x.g[0]}؟`,chk:chkGrp,pic:()=>0,why:p=>`${esc(p.ar)}: ${esc(p.x.g.join('، وقد يُصنّف ضمن '))}.`},
 fcol:{v:p=>p.x.fc&&p.x.fc[0],bad:(p,x)=>meet(p.x.fc[1],x.x.fc[1]),h:'ما لون أزهار هذه العينة؟',n:a=>`ما لون أزهار ${a}؟`,m:p=>`أي عينة لون أزهارها: ${esc(p.x.fc[0])}؟`,mOk:p=>!/مخفية|مخروط|قنابات/.test(p.x.fc[0]),chk:chkHue,pic:noBloom,why:p=>`${esc(p.ar)}، لون الزهرة: ${esc(p.x.fc[0])}.`},
 lcol:{v:p=>p.x.lc,bad:(p,x)=>clash(LCO,LCC,p.x.lc,x.x.lc),h:'ما لون ورقة هذه العينة؟',n:a=>`ما لون ورقة ${a}؟`,m:p=>`أي عينة لون ورقتها: ${esc(p.x.lc)}؟`,pic:p=>-1,mp:leafPic,why:p=>`${esc(p.ar)}، لون الورقة: ${esc(p.x.lc)}.`},
 ltyp:{v:p=>p.x.lt,bad:(p,x)=>clash(LTY,LTC,p.x.lt,x.x.lt),h:'ما نوع ورقة هذه العينة؟',n:a=>`ما نوع ورقة ${a}؟`,m:p=>`أي عينة ورقتها ${esc(p.x.lt)}؟`,chk:chkLt,pic:leafPic,mp:leafPic,why:p=>`${esc(p.ar)}، نوع الورقة: ${esc(p.x.lt)}.`},
 fam:{v:p=>FA(p).join(' '),bad:(p,x)=>meet([FA(p)[0],p.fa],[FA(x)[0],x.fa]),h:'إلى أي فصيلة تنتمي هذه العينة؟',n:a=>`ما فصيلة ${a}؟`,m:p=>`أي عينة من الفصيلة ${esc(FA(p)[0])}؟<br>${la(FA(p)[1])}`,chk:chkFam,pic:p=>telling(p),why:famWhy}};
const ASK={grp:'المجموعة النباتية',fcol:'لون الزهرة',ltyp:'نوع الورقة',fam:'الفصيلة'};
/* st: c choices, w written answer, m several specimens, d two specimens; sp: show the specimen without its name */
function ask(t,p,pool,st,sp){
 const named=esc(p.ar);if(st==='d'&&t!=='fam')st='c';st=st||['c','c','m','w'][rnd(4)];if(sp==null)sp=rnd(3)>0;
 const pics=L=>shuf([p,...L]).map(x=>({h:`<img src="${img(x,Math.max(0,AT[t]&&AT[t].mp?AT[t].mp(x):0))}" alt="عينة"><span hidden>${esc(x.ar)}</span>`,ok:x===p}));
 if(t==='spn'){return{t,st,id:p.id,img:img(p,telling(p)),q:'ما اسم هذه العينة؟',sub:'اكتب الاسم العربي أو العلمي',lab:'اسم العينة',chk:chkAny,a:`${p.ar} ${p.sci}`,why:`${tx(p.hk[1])}. ${tx(p.hk[2])}.`}}
 if(t==='wild'){if(p.x.w==null)return null;const why=wildWhy(p);if(st==='m'){if(!p.x.w)return null;return{t,st,id:p.id,pics:1,q:'أي عينة محلية أو برية في منطقتنا؟',o:pics(shuf(SP.filter(x=>x.x.w===0)).slice(0,3)),why}}
  return{t,st:'c',id:p.id,...(sp?{img:img(p,telling(p))}:{}),q:sp?'هذه العينة محلية أم مدخلة؟':`${named}: محلي أم مدخل؟`,o:[1,0].map(i=>({h:`<span>${WILD[i]}</span>`,ok:p.x.w===i})),why}}
 if(t==='tol'){const k=rnd(2)?'الجفاف':'الملوحة',v=val(p,k),why=`${esc(p.ar)}، تحمّل ${k}: ${esc(p.q.find(z=>z[0]===k)[1])}.`;
  if(st==='m'&&v===3){const L=shuf(SP.filter(x=>val(x,k)===1)).slice(0,3);return{t,st,id:p.id,pics:1,q:`أي عينة تتحمل ${k} أكثر؟`,o:pics(L),why}}
  if(/إلى/.test(p.q.find(z=>z[0]===k)[1]))return null;
  return{t,st:'c',id:p.id,...(sp?{img:img(p,telling(p))}:{}),q:sp?`ما مدى تحمّل هذه العينة لل${k.slice(2)}؟`:`ما مدى تحمّل ${named} ${'لل'+k.slice(2)}؟`,o:[3,2,1].map(i=>({h:`<span>${LV[i]}</span>`,ok:i===v})),why}}
 const A=AT[t],v=A.v(p);if(!v)return null;const why=A.why(p),ok=SP.filter(x=>x!==p&&A.v(x)&&!A.bad(p,x));
 if(st==='d'){const y=shuf(SP.filter(x=>x!==p&&FA(x)[0]===FA(p)[0]&&x.sci.split(' ')[0]!==p.sci.split(' ')[0]))[0];if(!y)st='c';else{const q=ask(t,p,pool,'c',false);return{...q,st:'d',imgs:[img(p,telling(p)),img(y,telling(y))],q:'العينتان من فصيلة واحدة، ما هي؟',why:`${esc(p.ar)} و${esc(y.ar)} من الفصيلة ${esc(FA(p)[0])} ${la(FA(p)[1])}.`}}}
 if(st==='m'&&(!A.mOk||A.mOk(p))){const near=ok.filter(x=>(GR[p.id]||[]).includes(x.id)),L=[...new Set([...shuf(near).slice(0,1),...shuf(ok)])].slice(0,3);if(L.length===3)return{t,st,id:p.id,pics:1,q:A.m(p),o:pics(L),why}}
 const i=sp?A.pic(p):-1,base={t,id:p.id,...(i>=0?{img:img(p,i)}:{}),q:i>=0?A.h:A.n(named),why,a:v};
 if(st==='w'&&A.chk)return{...base,st,sub:'سؤال مباشر، اكتب الجواب',lab:ASK[t],chk:A.chk};
 const L=[...new Set(shuf(ok).map(A.v))].filter(z=>z!==v).slice(0,3);if(t==='lcol'&&L.length<3)L.push(...LCO.filter(z=>z!==v&&!L.includes(z)&&!clash(LCO,LCC,v,z)).slice(0,3-L.length));if(L.length<2)return null;
 return{...base,st:'c',o:shuf([v,...L]).map(z=>({h:`<span>${tx(z)}</span>`,ok:z===v}))}}
/* "name two plants that ...": ok = listed under the trait, al = still accepted, say = the listed fact shown after the answer */
const RULES={};{const rule=(k,q,ok,say,al)=>{if(SP.filter(ok).length>1)RULES[k]={k,q,ok,say,al:al||(()=>false)}};
 const F={'أصفر':'صفراء','أبيض':'بيضاء','أحمر':'حمراء','وردي':'وردية','برتقالي':'برتقالية','بنفسجي':'بنفسجية'},fs=p=>p.x.fc?`لون الزهرة ${p.x.fc[0]}`:'لون الزهرة غير محدد في القائمة',gs=p=>p.x.g.join(' أو '),ls=p=>`الورقة ${p.x.lt}`,ts=k=>p=>`تحمّل ${k} ${p.q.find(z=>z[0]===k)[1]}`,tone=(p,h)=>!!p.x.fc&&p.x.fc[1].includes(h);
 const G={'أشجار':['الأشجار','شجرتين'],'شجيرات':['الشجيرات','شجيرتين'],'نخيل':['النخيل'],'أشباه نخيل':['أشباه النخيل'],'متسلقات':['المتسلقات'],'تغطية أرضية':['نباتات التغطية الأرضية'],'مسطحات خضراء':['المسطحات الخضراء']};
 for(const h in F)rule('f:'+h,`اذكر نباتين أزهارهما ${F[h]}`,p=>hues(p).includes(h),fs,p=>tone(p,h));
 for(const g in G){const inn=p=>p.x.g.includes(g),[pl,du]=G[g];rule('g:'+g,`اذكر نوعين من ${pl}`,inn,gs);if(!du)continue;
  for(const h in F)rule(`m:${g}:${h}`,`اذكر ${du} أزهارهما ${F[h]}`,p=>inn(p)&&hues(p).includes(h),p=>`${gs(p)}، و${fs(p)}`,p=>inn(p)&&tone(p,h));
  rule(`m:${g}:dry`,`اذكر ${du} تتحملان الجفاف الشديد`,p=>inn(p)&&val(p,'الجفاف')===3,p=>`${gs(p)}، و${ts('الجفاف')(p)}`);rule(`m:${g}:salt`,`اذكر ${du} تتحملان الملوحة العالية`,p=>inn(p)&&val(p,'الملوحة')===3,p=>`${gs(p)}، و${ts('الملوحة')(p)}`)}
 for(const l of ['بسيطة','مركبة ريشية','مركبة ريشية مضاعفة','مركبة راحية','شريطية'])rule('l:'+l,`اذكر نباتين أوراقهما ${l}`,p=>p.x.lt===l,ls,p=>l==='مركبة ريشية'&&p.x.lt==='مركبة ريشية مضاعفة');
 rule('l:silver','اذكر نباتين أوراقهما فضية',p=>p.x.lc==='فضي',p=>p.x.lc?`لون الورقة ${p.x.lc}`:'الورقة خضراء',p=>p.x.lc==='أخضر رمادي');
 rule('e:dry','اذكر نباتين يتحملان الجفاف الشديد',p=>val(p,'الجفاف')===3,ts('الجفاف'));rule('e:salt','اذكر نباتين يتحملان الملوحة العالية',p=>val(p,'الملوحة')===3,ts('الملوحة'));
 rule('e:nosalt','اذكر نباتين تحمّلهما للملوحة ضعيف',p=>val(p,'الملوحة')===1,ts('الملوحة'));rule('e:wild','اذكر نباتين محليين أو بريين في منطقتنا',p=>p.x.w===1,p=>p.x.w==null?'تختلف المصادر في كونه محليًا':WILD[p.x.w],p=>p.x.w==null)}
function pair(p,c,no=new Set()){const L=shuf(Object.values(RULES).filter(r=>(!p||r.ok(p))&&(!c||r.k[0]===c||(c==='m'&&r.k[0]==='l'))));for(const r of L){const y=p||shuf(SP.filter(x=>r.ok(x)&&!no.has(x.id)))[0];if(y)return{t:'two',st:c,id:y.id,r:r.k,q:r.q,a:best(r).slice(0,4).map(x=>x.ar).join('، '),why:''}}return null}
/* clear-cut examples first (one colour, one group), then those the learner already knows */
const best=r=>{const n=p=>/^[fm]/.test(r.k)&&hues(p).length>1||/^[gm]/.test(r.k)&&p.x.g.length>1||/dry|salt/.test(r.k)&&/متوسط/.test(r.say(p))?1:0;return SP.filter(r.ok).sort((a,b)=>n(a)-n(b)||lvl(b.id)-lvl(a.id)||a.no-b.no)};
/* the plants a written name can mean: exact name, a genus or one word of a name, then near spelling; a bare group word names nothing */
function who(v){const a=nar(v),l=nla(v)[0]||'',ex=SP.filter(p=>chkAny(v,p)==='ok'),gen=/^(نخيل|نخله|زهره|شجيره|نبات|نباتات|اشجار|متسلق|نجيل|هندي|صيني|احمر|حمراء|بيضاء|ابيض|اصفر|صفراء|ذهبي|فضي|زينه)$/;
 if(gen.test(a)&&!ex.length)return[];const part=l.length>3?SP.filter(p=>nla(p.sci)[0]===l||nla(p.syn||'')[0]===l):a.length>3?SP.filter(p=>[p.ar,...p.alt].some(n=>(' '+nar(n)+' ').includes(' '+a+' '))):[];
 if(ex.length)return nla(v).length>1?ex:[...new Set([...ex,...part])];const nr=SP.filter(p=>chkAny(v,p)==='near');return!part.length?nr:a.length>6?[...new Set([...part,...nr])]:part}
function grade(q,V){const r=RULES[q.r],I=V.map(v=>({v:v.trim()})).filter(x=>x.v),used=new Set();for(const x of I){x.m=who(x.v);x.hit=[...x.m.filter(r.ok),...x.m.filter(p=>!r.ok(p)&&r.al(p))]}
 for(const x of [...I].sort((a,b)=>a.hit.length-b.hit.length)){x.p=x.hit.find(p=>!used.has(p.id));if(x.p)used.add(x.p.id)}
 return{n:Math.min(2,used.size),ids:[...used],h:I.length?`<ul class="got">${I.map(x=>x.p?`<li class="y"><b>${esc(x.p.ar)}</b> ${r.ok(x.p)?`صحيح، ${tx(r.say(x.p))}`:`مقبول، لكن المسجّل في القائمة: ${tx(r.say(x.p))}. اختر الأوضح منه في الاختبار`}</li>`:x.hit.length?`<li><b>${esc(x.v)}</b> مكرر، والمطلوب نباتان مختلفان</li>`:x.m.length?`<li><b>${esc(x.m[0].ar)}</b> لا ينطبق، ${tx(r.say(x.m[0]))}</li>`:`<li><b>${esc(x.v)}</b> لم أجد هذا الاسم في القائمة</li>`).join('')}</ul>`:''}}
const eg=(q,no)=>{const L=best(RULES[q.r]).filter(p=>!no.includes(p.id));return!L.length?'':`<h3 class="eh">${no.length?'ومن الإجابات الصحيحة أيضًا':'إجابات صحيحة'}</h3><div class="eg">${L.slice(0,8).map(p=>`<figure><img src="${img(p,/^[fm]/.test(q.r)?Math.max(0,p.im.findIndex(m=>TELL.test(m[1]))):0,1)}" alt=""><figcaption>${esc(p.ar)}</figcaption></figure>`).join('')}</div>${L.length>8?`<p class="mut">وفي القائمة ${cnt(L.length-8,'نوع آخر','نوعان آخران','أنواع أخرى','نوعًا آخر')}.</p>`:''}`};
/* 25 stations in the proportions the instructor described */
const PAPER=[['pic'],['pic'],['name'],['spn','w'],['spn','w'],['spn','w'],['grp','c',1],['grp','m'],['grp','w',0],['fcol','c',1],['fcol','m'],['fcol','w',0],['lcol','c'],['lcol','m'],['ltyp','c',1],['ltyp','m'],['ltyp','w',0],['tol','c',1],['tol','c',0],['tol','m'],['two','f'],['two','g'],['two','m'],['two','e'],['wild','m']];
function paper(n=0){const Q=[],used=new Set();for(const[t,st,sp]of PAPER){let q=t==='two'?pair(null,st,used):null;if(!q)for(const p of shuf(SP.filter(x=>!used.has(x.id)))){q=make(t,p,SP,st,sp==null?undefined:!!sp);if(q&&(!st||q.st===st)&&!(sp===1&&!q.img))break;q=null}if(q){used.add(q.id);Q.push(q)}}return Q.length<PAPER.length&&n<20?paper(n+1):shuf(Q)}
const exam=()=>quizRun(paper(),'end','#/exam');
let cfg={t:[],ty:Object.keys(TYPES).filter(k=>k!=='fam'),n:20,fb:'now',w:false};
function quiz(){const W=Object.keys(S.wrong).filter(i=>BY[i]);if(!W.length)cfg.w=false;
 const pool=()=>cfg.w?W.map(i=>BY[i]):SP.filter(p=>!cfg.t.length||cfg.t.includes(p.t));
 view(`<div class="setup"><section style="margin-top:34px"><h1>اختبر نفسك</h1>${open('#/quiz')?`<div class="row" style="margin:18px 0 22px"><button class="btn p" id="cont"><span>أكمل اختبارك، بقي ${qs(S.quiz.Q.length-S.quiz.R.length)}</span></button></div>`:''}</section>
 <a class="mock" href="#/exam"><img src="${img(BY[shuf(['delonix','phoenix','cycas','leucophyllum','ravenala'])[0]],0)}" alt=""><span><b>محاكاة الاختبار</b><span>${tx('25')} سؤالًا، بعضها اختيارات وبعضها جوابه مباشر، بعينة أو أكثر أو بدون عينة. التصحيح في النهاية.</span></span></a>
 <h2 style="margin-top:44px">أو ركّب اختبارك</h2>
 <fieldset><legend>من أين الأسئلة؟</legend><div class="chips" id="sc"><button class="chip" data-t="0">كل الجولات</button>${D.tours.map(t=>`<button class="chip" data-t="${t.n}">الجولة ${t.name}<small class="num">${SP.filter(p=>p.t===t.n).length}</small></button>`).join('')}${W.length?`<button class="chip" data-t="w">أخطائي السابقة<small class="num">${W.length}</small></button>`:''}</div></fieldset>
 <fieldset><legend>نوع الأسئلة</legend><div class="chips" id="ty">${Object.entries(TYPES).map(([k,v])=>`<button class="chip" data-k="${k}">${v}</button>`).join('')}</div></fieldset>
 <fieldset><legend>كم سؤالًا؟</legend><div class="chips" id="n">${[10,20,30,50,65].map(n=>`<button class="chip" data-n="${n}"><span class="num">${n}</span></button>`).join('')}</div></fieldset>
 <fieldset><legend>متى يظهر التصحيح؟</legend><div class="chips" id="fbk"><button class="chip" data-f="now">بعد كل سؤال</button><button class="chip" data-f="end">في النهاية</button></div></fieldset>
 <div class="row" style="margin-top:36px"><button class="btn p" id="go">ابدأ الاختبار</button></div></div>`,{focus:false});
 if($('#cont'))$('#cont').onclick=()=>resume('#/quiz');
 const pr=(b,v)=>b.setAttribute('aria-pressed',!!v),draw=()=>{$$('#sc .chip').forEach(b=>{const t=b.dataset.t;pr(b,t==='w'?cfg.w:cfg.w?false:t==='0'?!cfg.t.length:cfg.t.includes(+t))});$$('#ty .chip').forEach(b=>pr(b,cfg.ty.includes(b.dataset.k)));$$('#n .chip').forEach(b=>pr(b,cfg.n===+b.dataset.n));$$('#fbk .chip').forEach(b=>pr(b,cfg.fb===b.dataset.f));$('#go').innerHTML=`<span>ابدأ، ${qs(cfg.n)}</span>`;$('#go').disabled=!cfg.ty.length};
 const tg=(a,x)=>a.includes(x)?a.filter(y=>y!==x):[...a,x];
 $$('#sc .chip').forEach(b=>b.onclick=()=>{const t=b.dataset.t;if(t==='w')cfg.w=!cfg.w;else{cfg.w=false;cfg.t=t==='0'?[]:tg(cfg.t,+t);if(cfg.t.length===6)cfg.t=[]}draw()});
 $$('#ty .chip').forEach(b=>b.onclick=()=>{cfg.ty=tg(cfg.ty,b.dataset.k);draw()});$$('#n .chip').forEach(b=>b.onclick=()=>{cfg.n=+b.dataset.n;draw()});$$('#fbk .chip').forEach(b=>b.onclick=()=>{cfg.fb=b.dataset.f;draw()});
 $('#go').onclick=()=>{const P=pool(),Q=[];let bag=[],i=0,g=0;while(Q.length<cfg.n&&g++<2000){if(!bag.length)bag=shuf(P);const p=bag.pop(),t=cfg.ty[i%cfg.ty.length],q=make(t,p,P);if(q&&!Q.some(x=>x.t===q.t&&x.id===q.id&&P.length*cfg.ty.length>cfg.n&&t!=='eco'&&t!=='two')&&!(t==='two'&&g<900&&Q.some(x=>x.q===q.q))){Q.push(q);i++}else if(!q&&g%7===0)i++}quizRun(shuf(Q),cfg.fb)};draw()}
/* an unfinished quiz survives a refresh; a finished one shows its result again */
const open=(h,load)=>{const s=S.quiz;return s&&s.h===h&&live(s,s.Q.map(q=>q.id))&&(load||(!s.end&&s.R.length<s.Q.length))?s:null};
function resume(h,load){const s=open(h,load);if(!s)return false;if(!s.v)s.Q=s.Q.map((q,i)=>i>=s.R.length&&/^(fam|org)$/.test(q.t)?pair(null):q);s.Q.forEach(q=>{if(q.wr)q.chk=q.t==='spn'?chkAny:AT[q.t].chk});quizRun(s.Q,s.fb,s.again,s);if(!s.end&&s.R.length)toast('كمّلنا من نفس السؤال');return true}
function quizRun(Q,fb,again,sv){const plain=h=>h.replace(/<br>/g,' ').replace(/<kbd>.*?<\/kbd>|<[^>]+>/g,'').trim();let k=sv?sv.R.length:0,end=sv?sv.end:0;const R=sv?sv.R.map((r,j)=>({...r,q:Q[j]})):[],H=sv?sv.h:location.hash;
 const keep=()=>{if(H!=='#/exam'&&H!=='#/quiz')return;S.quiz={Q:Q.map(q=>q.chk?{...q,wr:1}:q),R:R.map(({good,txt})=>({good,txt})),fb,again,h:H,v:2,end,at:Date.now()};save()};
 function show(){const q=Q[k],p=BY[q.id];keep();early(Q.slice(k+1,k+3).flatMap(x=>[x.img,...(x.imgs||[]),...(x.o||[]).map(o=>(o.h.match(/src="([^"]+)/)||[])[1])]));let sel=null,locked=false;
  view(`<div class="run"><div class="bar"><button class="x" id="quit">إنهاء</button><div class="tr"><i style="width:${k/Q.length*100}%"></i></div><span class="mut"><span class="num">${k+1}</span> من <span class="num">${Q.length}</span></span></div>
  <div class="q ${q.img||q.imgs?'':q.pics?'one wide':'one'}" ${q.pics?'style="max-width:none"':''}>${q.imgs?`<div class="duo">${q.imgs.map(u=>`<img src="${u}" alt="عينة">`).join('')}</div>`:q.img?`<img class="pic" src="${q.img}" alt="عينة">`:''}<div>${q.sub?`<p class="mut">${q.sub}</p>`:''}<h2>${q.q}</h2>${q.o?`<div class="ans ${q.pics?'pics':''}">${q.o.map((o,i)=>`<button data-i="${i}"><kbd>${i+1}</kbd>${o.h}</button>`).join('')}</div>`:q.r?`<form class="fld two">${['الأول','الثاني'].map((l,i)=>`<label for="w${i}">النبات ${l}</label><input type="text" id="w${i}" dir="auto" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false">`).join('')}<div class="row" style="margin-top:20px"><button class="btn p">تحقّق</button><button type="button" class="btn" id="idk">نسيتها</button></div></form>`:`<form class="fld"><input type="text" id="w" ${q.chk?`dir="auto" aria-label="${q.lab}"`:'class="la" dir="ltr" lang="la" aria-label="الاسم العلمي"'} autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false"><div class="row" style="margin-top:16px"><button class="btn p">تحقّق</button><button type="button" class="btn" id="idk">نسيته</button></div></form>`}<div id="fb" aria-live="polite"></div></div></div></div>`,{acc:p.ac});
  $('#quit').onclick=()=>{if(R.length)return done();delete S.quiz;save();if(location.hash==='#/quiz')quiz();else location.hash='#/quiz'};
  const nx=()=>{k++;k<Q.length?show():done()};
  const res=(good,near,txt)=>{if(locked)return;locked=true;R.push({q,good,txt});if(q.r);else if(good){if(S.wrong[q.id]&&--S.wrong[q.id]<=0)delete S.wrong[q.id]}else S.wrong[q.id]=(S.wrong[q.id]||0)+1;keep();save();
   if(fb==='end')return nx();
   if(q.r){const e=grade(q,(txt||'').split('، '));$('#fb').innerHTML=`<div class="fb ${good?'ok':'no'}"><strong>${good?'صحيح':e.n?'واحد صحيح من اثنين':'ما اكتملت الإجابة'}</strong>${e.h}</div>${eg(q,e.ids)}<div class="row" style="margin-top:18px">${!good&&txt?'<button class="btn" id="mine">جوابي صحيح بصياغة أخرى</button>':''}<button class="btn p" id="nx">${k+1<Q.length?'التالي':'النتيجة'}</button></div>`}
   else $('#fb').innerHTML=`<div class="fb ${good?near?'near':'ok':'no'}"><strong>${good?near?'صحيح، وراجع الإملاء':'صحيح':'الجواب: '+(q.a?tx(q.a):esc(p.ar))}</strong>${q.t==='write'||(!good&&!q.a)?la(p.sci)+'<br>':''}${q.why}</div><div class="row">${!good&&q.chk&&txt?'<button class="btn" id="mine">جوابي صحيح بصياغة أخرى</button>':''}<button class="btn p" id="nx">${k+1<Q.length?'التالي':'النتيجة'}</button>${sayBtn(p)}</div>`;const mi=$('#mine');if(mi)mi.onclick=()=>{fix(R[R.length-1]);nx()};$('#nx').onclick=nx;$('#nx').focus({preventScroll:true});$('#nx').scrollIntoView({block:'nearest'})};
  if(q.o){const B=$$('.ans button'),pick=i=>{if(locked||!B[i])return;const good=q.o[i].ok;if(fb==='now'){B.forEach((b,j)=>{b.disabled=true;if(q.o[j].ok)b.classList.add('ok');const s=b.querySelector('[hidden]');if(s)s.hidden=false});if(!good)B[i].classList.add('no')}res(good,false,plain(q.o[i].h))};B.forEach((b,i)=>b.onclick=()=>pick(i));keys=e=>{if(/^[1-4]$/.test(e.key))pick(+e.key-1)}}
  else if(q.r){const W=[$('#w0'),$('#w1')];W[0].focus({preventScroll:true});W[0].onkeydown=e=>{if(e.key==='Enter'&&!W[1].value.trim()){e.preventDefault();W[1].focus()}};
   const go=()=>{let V=W.map(w=>w.value.trim()).filter(Boolean);if(V.length===1&&!who(V[0]).length){const z=V[0].split(/[،,\n]| و(?=\S{2})/).map(x=>x.trim()).filter(Boolean);if(z.length===2)V=z}V=V.map(v=>v.replace(/،/g,' '));W.forEach(w=>w.readOnly=true);if(fb==='now')$('form .row').remove();res(grade(q,V).n===2,false,V.join('، '))};$('form').onsubmit=e=>{e.preventDefault();if(!W[0].readOnly)go()};$('#idk').onclick=go}
  else{const w=$('#w');w.focus({preventScroll:true});const go=()=>{const c=(q.chk||chkSci)(w.value,p);w.readOnly=true;w.classList.add(c==='no'?'b':'g');if(fb==='now')$('form .row').remove();res(c!=='no',c==='near',w.value)};$('form').onsubmit=e=>{e.preventDefault();if(!w.readOnly)go()};$('#idk').onclick=go}}
 const fix=r=>{r.good=true;if(!r.q.r&&S.wrong[r.q.id]&&--S.wrong[r.q.id]<=0)delete S.wrong[r.q.id];save()};
 function done(){const was=end;end=1;keep();const g=R.filter(r=>r.good).length,bad=[...new Set(R.filter(r=>!r.good).map(r=>r.q.id))],pc=Math.round(g/R.length*100),_=again==='#/exam'&&R.length===Q.length&&(S.ex=[...(was?(S.ex||[]).slice(0,-1):S.ex||[]),pc],save()),T=D.tours.map(t=>[t,R.filter(r=>BY[r.q.id].t===t.n)]).filter(x=>x[1].length);
  view(`<div class="end"><h1>النتيجة</h1><div class="big num">${pc}%</div><p class="mut" style="font-size:20px"><span class="num">${g}</span> صحيحة من <span class="num">${R.length}</span></p>${T.length>1?`<div class="eco" style="margin-top:26px;text-align:right">${T.map(([t,r])=>{const x=r.filter(y=>y.good).length;return`<div style="--ac:${t.c}">الجولة ${t.name}: <b class="num">${x}/${r.length}</b><i style="--v:${x/r.length*3}"></i></div>`}).join('')}</div>`:''}
  ${bad.length?`<h2 style="margin-top:38px;text-align:right">راجع أخطاءك</h2><ul class="miss rev">${R.map((r,i)=>[r,i]).filter(([r])=>!r.good).map(([r,i])=>{const p=BY[r.q.id],c=r.q.o&&r.q.o.find(o=>o.ok);return`<li><img src="${r.q.img||img(p,0,1)}" alt=""><div><b>${r.q.q.replace(/<br>.*/,'')}</b><p>جوابك: ${r.txt?tx(r.txt):'بدون جواب'}</p><p class="yes">${r.q.r?'إجابات صحيحة':'الصحيح'}: ${tx(r.q.a||(r.q.t==='write'?p.sci:c?plain(c.h):p.ar))}</p>${r.q.r?grade(r.q,(r.txt||'').split('، ')).h:`<p class="mut">${r.q.why}</p>`}${(r.q.chk||r.q.r)&&r.txt?`<button class="btn s" data-fix="${i}">جوابي صحيح بصياغة أخرى</button>`:''}</div>${r.q.r?'':`<a href="#/s/${p.id}">راجعها</a>`}</li>`}).join('')}</ul>`:''}<div class="row" style="justify-content:center;margin-top:32px">${bad.length?'<button class="btn p" id="re">أعد ما أخطأت فيه</button>':''}<a class="btn" href="${again||'#/quiz'}" id="nq">${again?'محاكاة جديدة':'اختبار جديد'}</a></div></div>`);$$('[data-fix]').forEach(b=>b.onclick=()=>{fix(R[+b.dataset.fix]);done()});
  const re=$('#re');if(re)re.onclick=()=>quizRun(shuf(R.filter(r=>!r.good).map(r=>r.q.r?r.q:make(r.q.t,BY[r.q.id],SP,r.q.st)||r.q)),'now');$('#nq').onclick=e=>{if(location.hash===(again||'#/quiz')){e.preventDefault();again?exam():quiz()}}}
 end||k>=Q.length?done():show()}

/* ================= المقالي ================= */
const EK={desc:'الوصف النباتي',care:'البيئة والخدمة',use:'التوظيف في التصميم',cmp:'مقارنة',site:'حالة موقع'};let ef={k:'desc',t:0};
const ecoLine=p=>Object.entries(p.eco).map(([a,b])=>`${ECO[a]}: ${b[1]}`);
const E0=(k,p)=>({desc:{q:`اكتب الوصف النباتي لـ${p.ar} (${p.sci}): ${p.bot.map(b=>b[0]).join(' و')}.`,r:p.bot},care:{q:`وضّح البيئة المناسبة لـ${p.ar} (${p.sci})، وخدماته الزراعية، وطريقة إكثاره.`,r:[['الماء والجفاف',`${ecoLine(p).filter(x=>/الماء|الجفاف/.test(x)).join('، ')}`],['الحرارة والبرودة',ecoLine(p).filter(x=>/الحرارة|البرودة/.test(x)).join('، ')],['الملوحة والرياح والظل',ecoLine(p).filter(x=>/الملوحة|الرياح|الظل/.test(x)).join('، ')],...p.sv,['الإكثار',p.pr],...(p.al?[['تنبيه',p.al]]:[])]},use:{q:`كيف توظّف ${p.ar} (${p.sci}) في تصميم موقع؟ علّل بصفاته.`,r:[['الاستخدام',p.ds],['الصفة الداعمة',p.mk],['البيئة',ecoLine(p).filter(x=>/الماء|الملوحة|الظل/.test(x)).join('، ')],...(p.ex?[['قيمة إضافية',p.ex]]:[])]}})[k];
function items(){if(ef.k==='site')return CASES.map(c=>({key:'site:'+c.id,h:c.q,s:'',mk:()=>{const L=SP.filter(c.f);return{q:c.q,pick:5,r:L.map(p=>[p.ar,`${p.sci}. ${c.w(p)}`])}}}));
 if(ef.k==='cmp')return D.cmp.map(g=>{const P=g.map(i=>BY[i]);return{key:'cmp:'+g.join('-'),t:P.map(p=>p.t),h:P.map(p=>p.ar).join(' و'),s:P.map(p=>p.sci).join(' · '),mk:()=>({q:`قارن بين ${P.map(p=>`${p.ar} (${p.sci})`).join(' و')}: ما الذي يفرّق بينها في الشكل والبيئة والاستخدام؟`,ids:g,r:[['العلامة الفارقة',P.map(p=>`${p.ar}: ${p.mk}`).join('. ')],...['الساق','الورقة','الزهرة','الثمرة'].map(o=>[o,P.map(p=>{const b=p.bot.find(x=>x[0]===o);return b?`${p.ar}: ${b[1].replace(/\.$/,'')}`:''}).filter(Boolean).join('. ')]).filter(x=>x[1]),['البيئة',P.map(p=>`${p.ar}: الماء ${p.eco.water[1]}، والملوحة ${p.eco.salinity[1]}`).join('. ')],['الاستخدام',P.map(p=>`${p.ar}: ${p.ds.replace(/\.$/,'')}`).join('. ')]]})}});
 return SP.map(p=>({key:ef.k+':'+p.id,t:[p.t],h:p.ar,s:p.sci,mk:()=>({...E0(ef.k,p),ids:[p.id]})}))}
function essay(){view(`<section style="margin-top:34px"><h1>الجزء المقالي</h1><p>اكتب إجابتك أولًا، ثم قارنها بعناصر الإجابة النموذجية وصحّح لنفسك.</p><div class="chips" id="ek" style="margin-top:22px">${Object.entries(EK).map(([k,v])=>`<button class="chip" data-k="${k}">${v}</button>`).join('')}</div><div class="chips" id="et" style="margin-top:12px">${[{n:0,name:'كل الجولات'},...D.tours].map(t=>`<button class="chip" data-t="${t.n}">${t.n?'الجولة ':''}${t.name}</button>`).join('')}</div><div class="row" style="margin-top:22px"><button class="btn p" id="rn">سؤال عشوائي</button></div><div class="es"></div></section>`,{focus:false});
 let L=[];const draw=()=>{$$('#ek .chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===ef.k));$('#et').hidden=ef.k==='site'||ef.k==='cmp';$$('#et .chip').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.t===ef.t));L=items().filter(x=>ef.k==='cmp'||ef.k==='site'||!ef.t||x.t.includes(ef.t));$('.es').innerHTML=L.map((x,i)=>`<button data-i="${i}"><b>${esc(x.h)}</b><small>${x.s?la(x.s):''}${S.es[x.key]!=null?` آخر نتيجة: <span class="num">${S.es[x.key]}%</span>`:''}</small></button>`).join('');$$('.es button').forEach(b=>b.onclick=()=>write(L[+b.dataset.i]))};
 $$('#ek .chip').forEach(b=>b.onclick=()=>{ef.k=b.dataset.k;draw()});$$('#et .chip').forEach(b=>b.onclick=()=>{ef.t=+b.dataset.t;draw()});$('#rn').onclick=()=>write(L[rnd(L.length)]);draw()}
function write(x){const e=x.mk();view(`<div class="run setup"><div class="bar"><button class="x" id="quit">رجوع</button></div><h2>${tx(e.q.replace(/ \([^)]*\)/g,''))}</h2>${e.ids?`<p class="mut">${e.ids.map(i=>`<span style="display:inline-block;margin-left:18px">${la(BY[i].sci)}</span>`).join('')}</p>`:''}<textarea id="tx" style="margin-top:20px" aria-label="إجابتك" placeholder="اكتب من ذاكرتك"></textarea><div class="row" style="margin-top:16px"><button class="btn p" id="go">قارن بالإجابة النموذجية</button><span class="mut" id="wc"></span></div><div id="md"></div></div>`);
 $('#quit').onclick=essay;const T=$('#tx');T.focus({preventScroll:true});T.oninput=()=>{const n=T.value.trim().split(/\s+/).filter(Boolean).length;$('#wc').innerHTML=n?cnt(n,'كلمة واحدة','كلمتان','كلمات','كلمة'):''};
 $('#go').onclick=ev=>{ev.target.hidden=true;const need=e.pick||e.r.length;$('#md').innerHTML=`<section style="margin-top:34px"><h2>عناصر الإجابة</h2><p>${e.pick?'علّم الأنواع التي ذكرتها وعلّلت اختيارها. تكفي خمسة من هذه القائمة.':'علّم كل عنصر ذكرته في إجابتك.'}</p><ul class="rub">${e.r.map(([a,b],i)=>`<li><label><input type="checkbox" data-i="${i}"><span><b>${esc(a)}</b><br>${tx(b)}</span></label></li>`).join('')}</ul><div class="fb"><strong><span class="num" id="sc">0%</span></strong><span id="sm">علّم العناصر لحساب نتيجتك.</span></div><div class="row"><button class="btn" id="cp">انسخ سؤالي وإجابتي للتصحيح</button><button class="btn" id="an">سؤال آخر</button></div></section>`;
  $$('.rub input').forEach(c=>c.onchange=()=>{const n=$$('.rub input:checked').length,v=Math.min(100,Math.round(n/need*100));$('#sc').textContent=v+'%';$('#sm').innerHTML=v>=100?'إجابة مكتملة.':`ينقصك ${cnt(need-n,'عنصر واحد','عنصران','عناصر','عنصرًا')}.`;S.es[x.key]=v;save()});
  $('#cp').onclick=async()=>{const s=`صحّح إجابتي في مادة النباتات تصحيح أستاذ جامعي: أعطني درجة من 10، واذكر ما أصبت فيه، وما فاتني، وما أخطأت فيه. اعتمد على عناصر الإجابة فقط.\n\nالسؤال:\n${e.q}\n\nعناصر الإجابة:\n${e.r.map(r=>'- '+r[0]+': '+r[1]).join('\n')}\n\nإجابتي:\n${T.value.trim()||'(لم أكتب إجابة)'}`;try{await navigator.clipboard.writeText(s);toast('نُسخ. الصقه في أي مساعد ذكاء اصطناعي')}catch(_){const a=document.createElement('textarea');a.value=s;document.body.append(a);a.select();document.execCommand('copy');a.remove();toast('نُسخ')}};
  $('#an').onclick=()=>{const L=items();write(L[rnd(L.length)])};$('#md').scrollIntoView({behavior:'smooth',block:'start'})}}

/* ---- routes ---- */
function route(ev){const load=!ev;const[,a,b]=location.hash.split('/');document.querySelectorAll('.top nav a').forEach(n=>{const h=n.getAttribute('href').slice(2);h===(a==='s'?'species':a==='session'?'':a==='exam'?'quiz':a||'')?n.setAttribute('aria-current','page'):n.removeAttribute('aria-current')});
 ({'':home,species,quiz:()=>load&&resume('#/quiz',1)||quiz(),exam:()=>resume('#/exam',load)||exam(),essay,session:()=>session(),s:()=>one(b)}[a||'']||home)()}
window.addEventListener('hashchange',route);window.__t={RULES,pair,who,grade,best,ask,paper,AT,FA,chkFam,chkGrp,chkLt,chkHue,chkAny,TYPES,make,SP,BY,chkAr,chkSci,items,EK,setEf:k=>{ef.k=k}};route();
})();
