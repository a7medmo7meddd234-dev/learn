// ==================== 1. إعدادات المنصة والتواصل ====================
const SITE_NAME='أكاديمية التميز'; // غيّر الاسم من هنا فقط
// بيانات التواصل: استبدل القيم التجريبية ببياناتك الحقيقية قبل النشر
const WHATSAPP_NUMBER='201000000000'; // مثال بصيغة دولية بدون +
const TELEGRAM_URL='https://t.me';
const PAY_NUMBER=''; // رقم فودافون كاش / إنستاباي (لو فاضي كارت التحويل مش هيظهر)
const WHATSAPP_LINK=`https://wa.me/${WHATSAPP_NUMBER}`;

// ==================== 2. الثوابت وحالة التطبيق ====================
const $=q=>document.querySelector(q),N=n=>Number(n||0).toLocaleString('en-US'),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const AL='ABCDEFGHJKMNPQRSTUVWXYZ23456789',PH=/^01[0125][0-9]{8}$/,PASS=50,MAXV=3,EXAM_MIN=10;

let state={
  user:null,courses:[],lessons:{},enrollments:[],progress:{},transactions:[],
  results:[],notes:[],tickets:[],ticketMsgs:{},leaderboard:[],drafts:{},
  examStart:{},examQs:{},curMedia:null,
  adminData:{students:[],vouchers:[],essays:[],tickets:[],coupons:[]}
};

// ==================== 3. دوال مساعدة ====================
const me=()=>state.user;
const toast=m=>{const t=$('#toast');if(!t)return;t.textContent=m;t.classList.add('show');clearTimeout(toast.i);toast.i=setTimeout(()=>t.classList.remove('show'),3200)};
function confetti(){for(let i=0;i<70;i++){const s=document.createElement('i');s.className='cf';s.style.cssText=`left:${Math.random()*100}vw;background:hsl(${Math.random()*360},80%,60%);animation-duration:${1.6+Math.random()*1.6}s;animation-delay:${Math.random()*.4}s`;document.body.appendChild(s);setTimeout(()=>s.remove(),3800)}}
const av=(n,h)=>`<div class="av" style="background:linear-gradient(135deg,hsl(${h},65%,40%),hsl(${h+40},70%,58%))">${(n||'ط')[0]}</div>`;
const allLessons=()=>Object.values(state.lessons).flat();
const best=lid=>Math.max(0,...state.results.filter(r=>r.lesson_id===lid&&r.status==='graded').map(r=>r.score));
const enrolled=cid=>state.enrollments.some(e=>e.course_id===cid);
// ==================== 4. شروط فتح المحاضرات ومزامنة قاعدة البيانات ====================
function unlock(l){
  if(!l)return{ok:0,why:'المحاضرة غير موجودة'};
  if(state.user?.role==='admin'||l.is_free_preview)return{ok:1};
  if(l.pre_lesson_id&&l.min_score>0&&best(l.pre_lesson_id)<l.min_score)return{ok:0,why:`لازم تجيب ${l.min_score}% في واجب المحاضرة السابقة`};
  return{ok:1};
}

async function syncAll(silent=false){
  const [cRes,lbRes]=await Promise.all([MT.courses(),MT.leaderboard(10)]);
  if(cRes.ok)state.courses=cRes.data||[];
  if(lbRes.ok)state.leaderboard=lbRes.data||[];
  await Promise.all(state.courses.map(async c=>{
    const lRes=await MT.lessons(c.id);
    if(lRes.ok)state.lessons[c.id]=lRes.data||[];
  }));
  if(state.user){
    const [uRes,eRes,pRes,rRes,tRes,txRes]=await Promise.all([
      MT.me(),MT.myEnrollments(),MT.myProgress(),MT.myResults(),MT.myTickets(),MT.myTransactions()
    ]);
    if(uRes.ok)state.user=uRes.data;
    if(eRes.ok)state.enrollments=eRes.data||[];
    if(pRes.ok){state.progress={};(pRes.data||[]).forEach(p=>state.progress[p.lesson_id]=p);}
    if(rRes.ok)state.results=rRes.data||[];
    if(tRes.ok)state.tickets=tRes.data||[];
    if(txRes.ok)state.transactions=txRes.data||[];
  }
  if(!silent)render();
}

// ==================== 5. النوافذ المنبثقة، الفلاتر، والفوتر ====================
const LG='<i><svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><path d="M3 12 16 5l13 7-13 7z" fill="#F59E0B"/><path d="M8 16.5V22c0 2.2 3.6 4 8 4s8-1.8 8-4v-5.5L16 21z" fill="#fff"/><path d="M29 12v9" stroke="#F59E0B" stroke-width="2" stroke-linecap="round"/></svg></i>';
function modal(o){return new Promise(r=>{const m=document.createElement('div');m.className='mdl';m.innerHTML=`<div class="mb" role="dialog" aria-modal="true"><h3>${esc(o.t)}</h3><p class="mu">${esc(o.m||'')}</p>${o.f?`<input id="mi" ${o.num?'type="number" inputmode="numeric"':''} placeholder="${esc(o.ph||'')}">`:''}<div class="row" style="margin-top:14px"><button class="btn" id="my">${esc(o.y||'تأكيد')}</button><button class="btn ot" id="mn">إلغاء</button></div></div>`;document.body.appendChild(m);const i=m.querySelector('#mi');(i||m.querySelector('#my')).focus();const x=v=>{m.remove();r(v)};m.querySelector('#my').onclick=()=>x(o.f?i.value.trim():true);m.querySelector('#mn').onclick=()=>x(null);m.onclick=e=>{if(e.target===m)x(null)};m.onkeydown=e=>{if(e.key==='Enter')m.querySelector('#my').click();if(e.key==='Escape')x(null)}})}
const FL=['الكل','أولى ثانوي','تانية ثانوي','تالتة ثانوي','المجانية','الباقات'];let F={q:'',g:'الكل'},PT={base:()=>1,card:()=>''};
const fm=c=>(F.g==='الكل'||(F.g==='المجانية'?c.type==='free':F.g==='الباقات'?c.type==='pack':c.grade===F.g))&&(!F.q||((c.title||'')+' '+(c.description||'')+' '+(c.grade||'')).includes(F.q));
const fbar=()=>`<div class="fb"><input id="sq" type="search" placeholder="🔍 دوّر على كورس بالاسم..." oninput="F.q=this.value.trim();paint()"><div class="tabs">${FL.map(x=>`<a data-g="${x}" class="${F.g==x?'on':''}" href="javascript:void(0)" onclick="F.g='${x}';paint()">${x}</a>`).join('')}</div></div>`;
function paint(){const e=$('#cg');if(!e)return;e.innerHTML=state.courses.filter(c=>PT.base(c)&&fm(c)).map(PT.card).join('')||'<div class="card">مفيش كورسات مطابقة. جرّب تغيّر البحث أو التصفية.</div>';document.querySelectorAll('.fb .tabs a').forEach(a=>a.classList.toggle('on',a.dataset.g===F.g))}
const go=id=>{dr(0);document.getElementById(id)?.scrollIntoView({behavior:'smooth'})};
const dr=o=>{$('#dr')?.classList.toggle('open',!!o);$('#dim')?.classList.toggle('open',!!o)};
const FOOT=()=>`<footer class="ft" id="ct"><div class="fg"><div><a class="logo" style="color:#fff">${LG}<span>${SITE_NAME}</span></a><p>منصة تعليمية لطلاب الثانوية العامة: شرح مبسط، امتحانات بمؤقت، ومتابعة مستمرة مع ولي الأمر.</p></div><div><b>روابط سريعة</b><a href="#/">الرئيسية</a><a href="#/courses/platform">الكورسات</a><a href="#/register">إنشاء حساب</a></div><div><b>الدعم الفني</b><a href="${WHATSAPP_LINK}" target="_blank" rel="noopener noreferrer">واتساب للدعم</a><a href="${TELEGRAM_URL}" target="_blank" rel="noopener noreferrer">قناة تليجرام</a></div></div><div class="cp">جميع الحقوق محفوظة © ${SITE_NAME} ${new Date().getFullYear()}</div></footer>`;
const ytid=u=>{const m=String(u||'').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);return m?m[1]:''};
// ==================== 6. مشغل الفيديو، التسجيل، والدخول ====================
function vt(v){const l=allLessons().find(x=>x.id===pl.lid);if(!l||!v.duration||Date.now()-(vt.l||0)<1000)return;vt.l=Date.now();pl.t=v.currentTime/v.duration*(l.duration*60);tick(0)}
function fin(){const l=allLessons().find(x=>x.id===pl.lid);if(!l)return;pl.t=(l.duration*60)*.95;tick(0)}
function qn(lid){const d=state.drafts[lid]||{},qs=state.examQs[lid]||[];let n=0;qs.forEach((q,i)=>{const ok=q.type==='essay'?!!String(d[q.id]||'').trim():d[q.id]!==undefined;n+=ok?1:0;const e=$('#qn'+i);if(e)e.classList.toggle('dn',ok)});const p=$('#qp'),c=$('#qc');if(p)p.style.width=(qs.length?n/qs.length*100:0)+'%';if(c)c.textContent='تم حل '+n+' من '+qs.length+' سؤال'}
const cardL=c=>{const ls=state.lessons[c.id]||[];return `<div class="cc rv"><div class="cv">${cover(c)}<span class="bdg ${c.type=='pack'?'gd':''}">${c.type=='free'?'مجاني':c.type=='pack'?'باقة 🔥':(c.rating?'⭐ '+c.rating:'جديد')}</span><span class="gr">${esc(c.grade)}</span></div><b>${esc(c.title)}</b><div class="mu">⭐ ${c.rating||"جديد"} · 👥 ${N(c.students_count)} طالب · 🎬 ${ls.length} حصة</div><div class="row sp">${c.price>0?`<span class="pr">${N(c.price)} جنيه</span>`:'<span class="tag">مجاني</span>'}</div><a class="btn m" href="#/register">اشترك الآن</a></div>`};

async function register(){
  const n=$('#n').value.trim(),p=$('#p').value.trim(),pp=$('#pp').value.trim(),w=$('#w').value,g=$('#g')?.value||'تالتة ثانوي';
  let e='';
  if(n.split(/\s+/).length<3||!/^[\u0600-\u06FF\s]+$/.test(n))e='الاسم لازم ثلاثي أو رباعي بالعربي';
  else if(!PH.test(p))e='رقم الطالب لازم يبدأ بـ 010/011/012/015';
  else if(!PH.test(pp)||pp===p)e='رقم ولي الأمر لازم يكون صحيح ومختلف';
  else if(w.length<6)e='كلمة السر 6 حروف على الأقل';
  if(e)return $('#e').textContent=e;
  const btn=$('#regBtn');if(btn){btn.disabled=true;btn.textContent='جاري إنشاء الحساب...';}
  const r=await MT.signUp({phone:p,pass:w,name:n,parent_phone:pp,grade:g});
  if(btn){btn.disabled=false;btn.textContent='إنشاء الحساب';}
  if(!r.ok){const el=$('#e');el.className=r.msg.includes('قيد المراجعة')?'ok':'err';return el.textContent=r.msg}
  state.user=r.data;
  await syncAll(true);
  location.hash=state.user.role==='admin'?'#/admin':'#/home';
  setTimeout(()=>{confetti();toast('أهلاً بيك في '+SITE_NAME+'! 🎉')},400);
}

async function login(){
  const id=$('#lp').value.trim(),pw=$('#lw').value;
  const f=m=>{const e=$('#e');e?e.textContent=m:toast(m)};
  const btn=$('#logBtn');if(btn){btn.disabled=true;btn.textContent='جاري الدخول...';}
  const r=await MT.login(id,pw);
  if(btn){btn.disabled=false;btn.textContent='تسجيل الدخول';}
  if(!r.ok)return f(r.msg);
  state.user=r.data;
  await syncAll(true);
  location.hash=state.user.role==='admin'?'#/admin':'#/home';
}

async function logout(){
  await MT.logout();MC={};T={};
  state.user=null;state.enrollments=[];state.progress={};
  location.hash='#/login';
}

// ==================== 7. المحفظة، الشراء، والمحاضرات ====================
async function redeem(){
  const c=$('#vc').value.trim().toUpperCase().replace(/[\s-]/g,'');
  if(!c)return $('#e').textContent='اكتب كود الشحن';
  const r=await MT.redeem(c);
  if(!r.ok)return $('#e').textContent=r.msg;
  toast('تم الشحن +'+r.data.val+' جنيه 🎉');
  await syncAll();
}

async function buy(id){
  const c=state.courses.find(x=>x.id===id);if(!c||enrolled(id))return;
  let cp=null;
  if(c.price>0){
    const ans=await modal({t:'عندك كوبون خصم؟',m:'اكتب الكود لو معاك، أو سيبه فاضي وكمّل الاشتراك',f:1,ph:'مثال: MT10',y:'كمّل الاشتراك'});
    if(ans===null)return;
    cp=ans||null;
  }
  const r=await MT.buyCourse(id,cp);
  if(!r.ok)return toast(r.msg);
  confetti();toast('تم الاشتراك بنجاح 🎉');
  await syncAll(true);
  location.hash='#/courses/mine';
}
// ==================== 8. قاعة المذاكرة والامتحانات ====================
let pl={t:0,i:null,lid:null,lastSave:0};

function tick(sp){
  const l=allLessons().find(x=>x.id===pl.lid);if(!state.user||!l)return clearInterval(pl.i);
  const durSec=(l.duration||120)*60;
  pl.t=Math.min(durSec,pl.t+sp);
  const pc=pl.t/durSec*100;
  const p=state.progress[l.id]||(state.progress[l.id]={position:0,is_done:false});
  p.position=Math.floor(pl.t);
  if(pc>=90&&!p.is_done){p.is_done=true;confetti();toast('تم إكمال المحاضرة 🎉');MT.saveProgress(l.id,pl.t).then(()=>syncAll(true));}
  else if(Date.now()-pl.lastSave>15000){pl.lastSave=Date.now();MT.saveProgress(l.id,pl.t);}
  if($('#bar'))$('#bar').style.width=pc+'%';
  if($('#tt'))$('#tt').textContent=Math.floor(pl.t)+'/'+durSec+' ث';
  if(pl.t>=durSec){clearInterval(pl.i);pl.i=null}
}
const play=sp=>{clearInterval(pl.i);pl.i=setInterval(()=>tick(sp),1000)};

async function saveNote(){
  const t=$('#nt').value.trim();if(!t)return;
  const r=await MT.addNote(pl.lid,Math.floor(pl.t/60),t);
  if(!r.ok)return toast(r.msg);
  state.notes.push(r.data);
  toast('تم حفظ الملاحظة ✅');
  render();
}

async function examStart(lid){
  const qRes=await MT.examQuestions(lid);
  if(!qRes.ok||!qRes.data.length)return toast('الواجب لسه متضافش');
  state.examQs[lid]=qRes.data;
  const x=JSON.parse(localStorage.getItem(exKey(lid))||'null');if(x){state.examStart[lid]=x.t;state.drafts[lid]=x.d}
  if(!state.examStart[lid])state.examStart[lid]=Date.now();saveEx(lid);
  CQ=0;location.hash='#/exam/'+lid;
}
function pick(lid,qid,idx){(state.drafts[lid]=state.drafts[lid]||{})[qid]=idx;saveEx(lid);document.querySelectorAll('.q_'+qid+' .op').forEach((b,j)=>b.classList.toggle('on',j===idx));qn(lid)}
function essay(lid,qid,val){(state.drafts[lid]=state.drafts[lid]||{})[qid]=val;saveEx(lid);qn(lid)}

async function submit(lid){
  if(!state.examStart[lid])return;
  const ans=state.drafts[lid]||{};
  clearInterval(window.xt);
  const r=await MT.submitExam(lid,ans);
  if(!r.ok)return toast(r.msg);
  localStorage.removeItem(exKey(lid));delete state.examStart[lid];delete state.drafts[lid];
  await syncAll(true);
  toast(r.data.status==='pending_review'?'تم التسليم. المقالي في انتظار التصحيح':'تم التسليم: '+r.data.score+'%');
  const latest=state.results.find(x=>x.lesson_id===lid);
  location.hash=latest?'#/review/'+latest.id:'#/account/results';
}

async function grade(resId){
  const m=+$('#g'+resId).value;
  if(isNaN(m)||m<0)return toast('اكتب درجة صحيحة');
  const r=await MT.admin.gradeEssay(resId,m);
  if(!r.ok)return toast(r.msg);
  toast('تم اعتماد الدرجة ✅');
  await loadAdminData();render();
}

async function newTk(){
  const t=$('#tt').value.trim(),b=$('#tb').value.trim(),ty=$('#ty').value;
  if(!t||!b)return toast('اكتب العنوان والسؤال');
  const r=await MT.openTicket(ty,t,b);
  if(!r.ok)return toast(r.msg);
  toast('تم إرسال التيكيت ✅');
  await syncAll();
}
async function reply(id,adm){
  const x=$('#r'+id).value.trim();if(!x)return;
  const r=adm?await MT.admin.replyTicket(id,x):await MT.sendTicketMessage(id,x,'student');
  if(!r.ok)return toast(r.msg);
  const mRes=await MT.ticketMessages(id);
  if(mRes.ok)state.ticketMsgs[id]=mRes.data||[];
  if(adm)await loadAdminData();else await syncAll(true);
  render();
}
// ==================== 9. دوال لوحة الأدمن والقوائم ====================
function dl(t,n){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv;charset=utf-8'}));a.download=n;a.click()}
async function adm(a,uid){let v=0;if(a==='chg'||a==='ded'){v=+await modal({t:a==='chg'?'شحن رصيد الطالب':'خصم من رصيد الطالب',m:'',f:1,num:1,ph:'المبلغ بالجنيه',y:'تنفيذ'});if(!(v>0))return;const r=await MT.admin.adjustWallet(uid,a==='chg'?v:-v,'من الأدمن');if(!r.ok)return toast(r.msg);}if(a==='ban'||a==='unban'){const r=await MT.admin.ban(uid,a==='ban',a==='ban'?'موقوف من الإدارة':null);if(!r.ok)return toast(r.msg);}toast('تم التنفيذ ✅');await loadAdminData();render()}
const theme=()=>{const d=document.documentElement;d.dataset.t=d.dataset.t==='d'?'':'d';localStorage.th=d.dataset.t};
function cardC(c){const e=enrolled(c.id),ls=state.lessons[c.id]||[],dn=ls.filter(x=>state.progress[x.id]?.is_done).length,pc=ls.length?Math.round(dn/ls.length*100):0;return `<div class="cc rv"><div class="cv">${cover(c)}<span class="bdg ${c.type=='pack'?'gd':''}">${c.type=='free'?'مجاني':c.type=='pack'?'باقة 🔥':(c.rating?'⭐ '+c.rating:'جديد')}</span><span class="gr">${esc(c.grade)}</span></div><b>${esc(c.title)}</b><div class="mu">⭐ ${c.rating||"جديد"} · 👥 ${N(c.students_count)} طالب · 🎬 ${ls.length} حصة</div><p class="mu">${esc(c.description||'')}</p><div class="row sp">${c.price>0?`<span class="pr">${N(c.price)} جنيه</span>`:'<span class="tag">مجاني</span>'}${e?`<div class="ring" style="--p:${pc}" title="تقدمك"><b>${pc}%</b></div>`:''}</div>${e?`<div class="pb"><i style="width:${pc}%"></i></div><a class="btn o" href="#/course/${c.id}">الدخول للكورس</a>`:`<button class="btn m" onclick="buy('${c.id}')">${c.price>0?'اشترك الآن':'اشترك مجاناً'}</button>`}</div>`}
function leaders(){const s=state.leaderboard||[];return s.length?s.slice(0,5).map((u,i)=>`<div class="li rv"><span class="row"><span class="md">${['🥇','🥈','🥉','4','5'][i]}</span>${av(u.name,i*70)}${esc(u.name)}</span><span>${u.points} نقطة</span></div>`).join(''):'<p class="mu">لسه مفيش أوائل. كن أول واحد!</p>'}

const FAQ=[['هل الحساب مربوط بجهاز واحد؟','أيوه لحماية المحتوى، وتقدر تطلب Reset من الدعم.'],['إزاي أشحن المحفظة؟','من كود الشحن اللي في الكارت.'],['هل ولي الأمر بيتابع؟','أيوه، تقارير الغياب والنتائج بتتبعت على الواتساب.'],['ينفع أرجع للمحاضرة؟','أيوه، بتكمل من آخر دقيقة وقفت عندها.']];
const TS=[['منة الله أحمد','جبت 49/50 في النحو بعد كورس المراجعة، الشرح بسيط جداً!'],['كريم حسام','المنصة سهلة والامتحانات بالمؤقت دربتني على جو الامتحان.'],['هدى إبراهيم','الدعم بيرد بسرعة والمحاضرات واضحة جداً.'],['آدم محمود','باقة الترم وفرت عليا كتير وكل حاجة في مكان واحد.']];
const FT=[['🎬','محاضرات مسجلة','شاهد في أي وقت وكمل من آخر دقيقة'],['⏱️','امتحانات بمؤقت','واجب بعد كل محاضرة وتصحيح فوري'],['💰','محفظة وأكواد شحن','اشحن بكود وادفع بضغطة واحدة'],['👨‍👩‍👦','متابعة ولي الأمر','تقارير على الواتساب'],['🏆','نقاط ولوحة شرف','نافس زمايلك واكسب نقاط'],['🛡️','حماية المحتوى','علامة مائية وربط بجهاز واحد']];

function landing(){F={q:'',g:'الكل'};PT={base:()=>1,card:cardL};return `<div class="top"><a class="logo" href="javascript:go('top')">${LG}<span>${SITE_NAME}</span></a><nav class="lnk"><a href="javascript:go('top')">الرئيسية</a><a href="javascript:go('crs')">الكورسات</a><a href="javascript:go('mem')">المذكرات</a><a href="javascript:go('ct')">تواصل معنا</a></nav><div class="row"><button class="th" onclick="theme()" aria-label="الوضع الليلي">🌓</button><a class="btn ot s2" href="#/login">تسجيل الدخول</a><a class="btn s2" href="#/register">إنشاء حساب</a><button class="mn" onclick="dr(1)" aria-label="القائمة">☰</button></div></div><div class="dim" id="dim" onclick="dr(0)"></div><aside class="dr" id="dr"><a href="javascript:go('top')">🏠 الرئيسية</a><a href="javascript:go('crs')">📚 الكورسات</a><a href="javascript:go('mem')">📄 المذكرات</a><a href="javascript:go('ct')">💬 تواصل معنا</a><hr><a class="btn ot b" href="#/login">تسجيل الدخول</a><a class="btn b" href="#/register">إنشاء حساب</a></aside>
<div class="hero" id="top"><div><span class="tag">أهلاً بيك في ${SITE_NAME}</span><h1>افهم العربي صح وحقق الدرجة النهائية!</h1><p class="mu" style="font-size:18px">شرح مبسط، امتحانات بمؤقت، محفظة وأكواد شحن، ومتابعة لولي الأمر. كل ده في مكان واحد.</p><div class="row" style="margin-top:20px"><a class="btn m" href="#/register" style="font-size:18px;padding:14px 34px">اشترك دلوقتي!</a><a class="btn ot" href="#courses" onclick="document.getElementById('crs').scrollIntoView();return false" style="font-size:18px;padding:12px 28px">شوف الكورسات</a></div></div><div class="hh"><div class="gc"><div class="row sp"><b>جدول مذاكرتك الأسبوع ده</b><span class="tag">مباشر</span></div>${[['السبت','نحو · إن وأخواتها',80],['الاثنين','بلاغة · التشبيه',55],['الأربعاء','أدب · العصر الأموي',30]].map(x=>`<div class="gi"><div class="row sp"><span>${x[0]} — ${x[1]}</span><b>${x[2]}%</b></div><div class="pb"><i style="width:${x[2]}%"></i></div></div>`).join('')}<div class="row sp" style="margin-top:12px"><span>🔥 7 أيام متواصلة</span><span class="ok">+120 نقطة</span></div></div><span class="fl f1">📚 +200 محاضرة</span><span class="fl f2">🏆 98% نجاح</span><span class="fl f3">⭐ 4.9 تقييم</span></div></div>
<div class="band"><div class="in2 rv">${[[5000,'+','طالب'],[200,'+','محاضرة'],[state.courses.length||13,'','كورس'],[98,'%','نسبة النجاح']].map(x=>`<div><b data-n="${x[0]}" data-s="${x[1]}">0</b>${x[2]}</div>`).join('')}</div></div>
<div class="wrap"><div class="sec"><h2 class="rv">ليه ${SITE_NAME}؟</h2><p class="mu">كل اللي محتاجه عشان تذاكر صح</p><div class="ft2">${FT.map(f=>`<div class="card hv rv"><span class="ic">${f[0]}</span><b>${f[1]}</b><p class="mu">${f[2]}</p></div>`).join('')}</div></div>
<div class="sec" id="crs"><h2 class="rv">الكورسات</h2><p class="mu">اختار كورسك وابدأ النهاردة</p>${fbar()}<div class="grid" id="cg">${state.courses.map(cardL).join('')}</div></div>
<div class="sec" id="mem"><h2 class="rv">المذكرات والملازم</h2><p class="mu">ملازم PDF مرفقة مع كل محاضرة بعد الاشتراك</p><div class="ft2">${[['📘','ملزمة النحو','قواعد وإعراب بالأمثلة'],['🎭','ملزمة البلاغة','تشبيه واستعارة وكناية'],['📜','ملزمة الأدب','عصور وشعراء ونصوص'],['📝','نماذج امتحانات','اختبر نفسك قبل اليوم الكبير']].map(f=>`<div class="card hv rv"><span class="ic">${f[0]}</span><b>${f[1]}</b><p class="mu">${f[2]}</p><a class="btn s ot" href="#/register">سجّل لتحميلها</a></div>`).join('')}</div></div>
<div class="sec"><h2 class="rv">آراء الطلاب</h2><div class="mq"><div>${[...TS,...TS].map((t,i)=>`<div class="card"><div class="row">${av(t[0],i*60)}<b>${t[0]}</b></div><p class="mu">⭐⭐⭐⭐⭐ ${t[1]}</p></div>`).join('')}</div></div></div>
<div class="sec"><h2 class="rv">لوحة الشرف</h2>${leaders()}</div>
<div class="sec"><h2 class="rv">الأسئلة الشائعة</h2>${FAQ.map(f=>`<details class="faq-item rv"><summary><span>${f[0]}</span><i aria-hidden="true"></i></summary><div class="faq-answer"><p class="mu">${f[1]}</p></div></details>`).join('')}</div>
<div class="cta rv"><h2>جاهز تبدأ؟ سجل دلوقتي وابدأ مذاكرة</h2><a class="btn" href="#/register" style="background:#fff;color:var(--m);margin-top:14px;font-size:18px;padding:14px 34px">أنشئ حسابك مجاناً</a></div></div>${FOOT()}`}
// ==================== 10. صفحات الحساب، الأدمن، وتشغيل الموقع ====================
window.togglePass=(id,btn)=>{const el=document.getElementById(id);if(!el)return;el.type=el.type==='password'?'text':'password';btn.textContent=el.type==='password'?'👁':'🙈'};
async function changePassword(){const nw=$('#newPass').value,cf=$('#confirmPass').value,e=$('#passError');if(nw.length<6){e.textContent='كلمة المرور الجديدة لازم تكون 6 أحرف على الأقل';return}if(nw!==cf){e.textContent='تأكيد كلمة المرور مش مطابق';return}const r=await MT.changePassword(nw);if(!r.ok){e.textContent=r.msg;return}$('#newPass').value='';$('#confirmPass').value='';e.textContent='';toast('تم تغيير كلمة المرور بنجاح ✅')}
function forgotPasswordPage(){return `<div class="auth"><div>${SITE_NAME}<br><small style="font-size:20px">استعادة الحساب</small></div><div><a class="logo" href="#/login">← الرجوع لتسجيل الدخول</a><h2 style="margin-top:20px">نسيت كلمة المرور؟</h2><p class="mu">تواصل مع المدرس أو الدعم الفني على الواتساب لإعادة تعيين كلمة المرور.</p><a class="btn b" href="${WHATSAPP_LINK}" target="_blank" rel="noopener noreferrer">تواصل مع الدعم الفني</a></div></div>`}
const authP=(m)=>`<div class="auth"><div>${SITE_NAME}<br><small style="font-size:20px">جاهز للمذاكرة؟</small><p style="font:400 16px/1.8 sans-serif">📚 محاضرات مسجلة · 📝 واجبات بتتصحح · 👨‍👩‍👦 متابعة ولي الأمر</p></div><div><a class="logo" href="#/">← الرئيسية</a><h2 style="margin-top:20px">${m?'حساب جديد':'أهلاً تاني! جاهز للمذاكرة؟'}</h2>${m?`<label>الاسم ثلاثي أو رباعي بالعربي</label><input id="n"><label>الصف الدراسي</label><select id="g"><option>أولى ثانوي</option><option>تانية ثانوي</option><option selected>تالتة ثانوي</option></select><label>رقم الطالب</label><input id="p" placeholder="01XXXXXXXXX" inputmode="numeric"><label>رقم ولي الأمر</label><input id="pp" placeholder="01XXXXXXXXX" inputmode="numeric"><label>كلمة السر</label><div class="pass-wrap"><input id="w" type="password"><button type="button" class="pass-eye" onclick="togglePass('w',this)">👁</button></div><p class="err" id="e"></p><button id="regBtn" class="btn b" onclick="register()">إنشاء الحساب</button><p style="margin-top:14px">عندك حساب؟ <a href="#/login" style="color:var(--m)">سجل دخول</a></p>`:`<label>رقم الهاتف</label><input id="lp" placeholder="01XXXXXXXXX" inputmode="numeric"><label>كلمة السر</label><div class="pass-wrap"><input id="lw" type="password"><button type="button" class="pass-eye" onclick="togglePass('lw',this)">👁</button></div><p style="text-align:left;margin:2px 0 12px"><a href="#/forgot" style="color:var(--m);font-weight:700">نسيت كلمة المرور؟</a></p><p class="err" id="e"></p><button id="logBtn" class="btn b" onclick="login()">تسجيل الدخول</button><p style="margin-top:14px">مفيش حساب؟ <a href="#/register" style="color:var(--m)">أنشئ حسابك الآن!</a></p>`}</div></div>`;

let AT='main',AS='';
const ATS=[['main','نظرة عامة'],['stu','الطلاب'],['crs','الكورسات'],['qs','الأسئلة'],['cp','الكوبونات'],['mng','إدارة الكورسات'],['tk','حذف التيكيتات']];
async function addCourse(){const t=$('#xt').value.trim(),p=+$('#xp').value||0;let ty=$('#xy').value;if(!t)return toast('اكتب اسم الكورس');if(p>0&&ty==='free')ty='paid';if(!p&&ty==='paid')ty='free';const r=await MT.admin.saveCourse({id:'c'+Date.now(),title:t,grade:$('#xg').value,price:p,type:ty,icon:$('#xi').value.trim()||'📘',hue:Math.floor(Math.random()*360),description:$('#xd').value.trim(),sort_order:state.courses.length+1});if(!r.ok)return toast(r.msg);toast('تمت إضافة الكورس ✅');await syncAll(true);again()}
async function addLesson(){const cid=$('#xc').value,t=$('#xlt').value.trim();let v=$('#xlv').value.trim();const f=$('#xlf').value.trim();const fl=$('#xlfile')?.files[0];if(fl){toast('جاري رفع الفيديو...');const up=await uploadMedia(fl,'videos',p=>{const b=$('#upbar');if(b)b.style.width=p+'%'});if(!up.ok)return toast(up.msg);v=up.url}if(!cid||!t)return toast('اختار الكورس واكتب عنوان المحاضرة');const ls=state.lessons[cid]||[],pv=ls[ls.length-1],lid='l'+Date.now();const r=await MT.admin.saveLesson({id:lid,course_id:cid,title:'المحاضرة '+(ls.length+1)+': '+t,duration:+$('#xdur').value||120,pre_lesson_id:pv?pv.id:null,min_score:pv?PASS:0,sort_order:ls.length+1});if(!r.ok)return toast(r.msg);await MT.admin.saveMedia({lesson_id:lid,video_url:v||null,pdf_url:f||null});toast('تمت إضافة المحاضرة ✅');await syncAll(true);again()}
async function addCp(){const c=$('#xcc').value.trim().toUpperCase(),p=+$('#xcv').value;if(!c||!(p>=1&&p<=100))return toast('بيانات الكوبون غير صحيحة');const r=await MT.admin.saveCoupon({code:c,discount_percent:p,max_uses:500});if(!r.ok)return toast(r.msg);toast('تم إنشاء الكوبون ✅');await loadAdminData();render()}
function adminP(){const st=state.adminData.students||[],pend=state.adminData.essays||[];let b='';
if(AT==='main')b=mainTab();
if(AT==='stu')b=`<div class="card" style="overflow:auto"><h2>الطلاب</h2><input type="search" placeholder="ابحث بالاسم أو الرقم أو الكود" value="${esc(SQ)}" oninput="findS(this.value)"><table id="stt"><tr><th>الاسم</th><th>التليفون / الكود</th><th>الرصيد</th><th>إجراءات</th></tr>${st.map(s=>{const k=esc(s.name+' '+s.phone+' '+s.student_code);return `<tr data-s="${k}" ${k.includes(SQ.trim())?'':'hidden'}><td>${esc(s.name)}${s.is_banned?' 🚫':''}</td><td>${s.phone}<br><span class="mu">${s.student_code}</span></td><td>${s.wallet}</td><td class="row"><a class="btn s ot" target="_blank" href="${waLink(s.parent_phone,parentMsg(s))}">واتساب ولي الأمر</a><button class="btn s m" onclick="studentFile('${s.id}')">ملف الطالب</button><button class="btn s" onclick="adm('chg','${s.id}')">شحن</button><button class="btn s" onclick="adm('ded','${s.id}')">خصم</button><button class="btn s ${s.is_banned?'':'r'}" onclick="adm('${s.is_banned?'unban':'ban'}','${s.id}')">${s.is_banned?'فك الحظر':'حظر'}</button><button class="btn s ot" onclick="editStudent('${s.id}')">تعديل</button><button class="btn s r" onclick="deleteStudent('${s.id}')">حذف الحساب</button></td></tr>`}).join('')}</table></div>`;
if(AT==='cp')b=`<div class="card"><h2>إنشاء كوبون خصم</h2><div class="row"><input id="xcc" dir="ltr" placeholder="الكود مثل MT10" style="flex:2"><input id="xcv" type="number" placeholder="نسبة الخصم %" min="1" max="100" style="flex:1"><button class="btn m" onclick="addCp()">إنشاء</button></div></div><div class="card scroll"><h2>الكوبونات</h2><table><tr><th>الكود</th><th>الخصم</th><th>الاستخدام</th></tr>${(state.adminData.coupons||[]).map(c=>`<tr><td dir="ltr">${esc(c.code)}</td><td>${c.discount_percent}%</td><td>${c.used_count??c.uses??'—'} / ${c.max_uses??'∞'}</td></tr>`).join('')}</table></div>`;
return `<h1>لوحة الأدمن</h1><div class="tabs">${ATS.map(x=>`<a class="${AT==x[0]?'on':''}" href="javascript:void(0)" onclick="AT='${x[0]}';loadAdminData().then(render)">${x[1]}</a>`).join('')}</div>${b}`}
// ==================== 11. الراوتر وتشغيل الموقع ====================
function render(){const app=$('#app'),h=location.hash.slice(2)||'',[r,a]=h.split('/'),u=me();clearInterval(window.xt);if(r!=='class'){clearInterval(pl.i);pl.i=null}
if(!r&&!u){app.innerHTML=landing();return}if(r==='login'){app.innerHTML=authP(0);return}if(r==='forgot'){app.innerHTML=forgotPasswordPage();return}if(r==='register'){app.innerHTML=authP(1);return}if(!u){location.hash='#/login';return}if(!r){location.hash='#/home';return}let o='';
if(r==='home')o=homeP(u);
else if(r==='courses'){const t=a||'mine',L=t==='mine'?state.courses.filter(c=>enrolled(c.id)):t==='featured'?state.courses.filter(c=>c.price>0):state.courses.filter(c=>c.price==0);F={q:'',g:'الكل'};PT={base:c=>L.includes(c),card:cardC};o=`<div class="tabs">${[['mine','كورساتي الحالية'],['featured','كورساتنا المقترحة'],['platform','كورسات المنصة المجانية']].map(x=>`<a class="${t==x[0]?'on':''}" href="#/courses/${x[0]}">${x[1]}</a>`).join('')}</div>${fbar()}<div class="grid" id="cg">${L.map(cardC).join('')||'<div class="card">لا توجد كورسات هنا</div>'}</div>`}
else if(r==='course'||r==='class'){
  const cur=r==='class'?allLessons().find(x=>x.id===a):null;
  if(r==='class'&&(!cur||!state.curMedia)){viewLesson(a);return}
  const c=state.courses.find(x=>x.id===(cur?cur.course_id:a));
  if(!c||(!cur&&!enrolled(a))){location.hash='#/courses/platform';return}
  const body=l=>{const m=state.curMedia,url=m.video_url||'',yt=ytid(url),mp=/\.(mp4|webm|ogg)(\?|$)/i.test(url),bunny=url.startsWith('https://iframe.mediadelivery.net/embed/'),vs='position:absolute;inset:0;width:100%;height:100%;border:0;background:#000';
    return `<div class="acc-b"><div><div class="pl" oncontextmenu="return false"><div class="wm" id="wm">${esc(u.name)} | ${u.phone} | ${u.student_code}</div>${yt?`<iframe src="https://www.youtube-nocookie.com/embed/${yt}?rel=0&modestbranding=1" style="${vs}"></iframe>`:mp?`<video src="${esc(url)}" controls ontimeupdate="vt(this)" style="${vs}"></video>`:bunny?'':'<span style="color:#fff">الفيديو لسه متضافش</span>'}</div></div>
    <div class="row">${m.pdf_url?`<a class="btn ot" href="${esc(m.pdf_url)}" target="_blank" rel="noopener">📄 الملزمة</a>`:''}<button class="btn m" onclick="examStart('${l.id}')">📝 الواجب</button></div></div>`};
  o=`<a href="#/courses/mine" class="btn s ot">← كورساتي</a><h1 style="margin:10px 0 16px">${esc(c.title)}</h1>`+(state.lessons[c.id]||[]).map(l=>{const on=cur?.id===l.id,k=unlock(l),bs=best(l.id);
    const act=on?`location.hash='#/course/${c.id}'`:k.ok?`viewLesson('${l.id}')`:`toast('${esc(k.why)}')`;
    return `<div class="card acc ${on?'on':''}"><button class="acc-h" aria-expanded="${on}" onclick="${act}"><span><b>${esc(l.title)}</b><small class="mu">${k.ok?(bs?'أفضل درجة '+bs+'%':''):'🔒 '+k.why}</small></span><span>${on?'▲':'▼'}</span></button>${on?body(l):''}</div>`}).join('');
  if(cur)setTimeout(()=>$('.acc.on')?.scrollIntoView({block:'start'}));
}
else if(r==='exam'){const st=state.examStart[a],qs=state.examQs[a]||[];if(!st||!qs.length){location.hash='#/courses/mine';return}const d=state.drafts[a]||{};o=`<div class="card exh"><div class="row sp"><h2>واجب ${esc(allLessons().find(x=>x.id===a)?.title||'')}</h2><div class="tm" id="tm"></div></div><div class="pb" style="margin-top:8px"><i id="qp" style="width:0"></i></div><p class="mu" id="qc"></p><div class="qb">${qs.map((q,i)=>`<a id="qn${i}" href="javascript:void(showQ(${i}))">${i+1}</a>`).join('')}</div></div>`+qs.map((q,i)=>`<div class="card q q_${q.id}" style="margin-top:12px;${i===CQ?'':'display:none'}"><b>${i+1}. ${qText(q.question_text)}</b>${q.type==='essay'?`<textarea oninput="essay('${a}',${q.id},this.value)">${esc(d[q.id]||'')}</textarea><label class="btn s ot">📷 ارفع صورة الإجابة<input type="file" accept="image/*" hidden onchange="essayImg('${a}',${q.id},this)"></label>`:(q.options||[]).map((x,j)=>`<button class="op ${d[q.id]===j?'on':''}" onclick="pick('${a}',${q.id},${j})">${esc(x)}</button>`).join('')}</div>`).join('')+`<div class="row sp" style="margin-top:12px"><button class="btn ot" onclick="showQ(CQ-1)">السؤال السابق</button><button class="btn" onclick="showQ(CQ+1)">السؤال التالي</button></div><button class="btn m b" style="margin-top:14px" onclick="submit('${a}')">تسليم الامتحان</button>`;setTimeout(()=>qn(a));setTimeout(()=>{const f=()=>{const left=Math.max(0,st+EXAM_MIN*60000-Date.now()),s=Math.floor(left/1000);const e=$('#tm');if(e)e.textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');if(left<=0){clearInterval(window.xt);submit(a)}};f();window.xt=setInterval(f,1000)})}
else if(r==='review'){const x=state.results.find(z=>z.id==a);if(!x){location.hash='#/account/results';return}o=`<a href="#/account/results" class="btn s ot">← النتائج</a><div class="card" style="margin:12px 0"><h2>نتيجتك: ${x.score}%</h2><p class="mu">${x.status=='pending_review'?'المقالي قيد التصحيح':'تم التصحيح'}</p></div><div id="rv"></div>`}
else if(r==='notes'){o=`<h1>النوت بتاعتي</h1><div class="card">افتح أي محاضرة لإضافة ومشاهدة ملاحظاتك المرتبطة بالدقيقة.</div>`}
else if(r==='tickets'){o=`<h1>تيكيتاتي</h1><div class="card"><select id="ty"><option value="content">سؤال لمسؤول علمي</option><option value="technical">مشكلة تقنية</option><option value="payment">مشكلة في الدفع</option></select><input id="tt" placeholder="العنوان"><textarea id="tb" placeholder="اكتب سؤالك"></textarea><button class="btn" onclick="newTk()">فتح تيكيت</button></div>`+state.tickets.map(t=>`<div class="card" style="margin-top:12px"><b>${esc(t.title)}</b> <span class="tag">${t.status=='open'?'مفتوح':'تم الرد'}</span><input id="r${t.id}" placeholder="رد..."><button class="btn s" onclick="reply(${t.id},0)">إرسال</button></div>`).join('')}
else if(r==='recharge'){o=`<h1>اشحن بكود الشحن</h1><div class="card"><p class="mu">اكتب كود الشحن</p><input id="vc" placeholder="XXXXXXXXXXXX"><p class="err" id="e"></p><button class="btn b" onclick="redeem()">أكد الدفع</button></div>${payCard()}<h2 style="margin-top:20px">سجل العمليات</h2><div class="card"><table><tr><th>النوع</th><th>المبلغ</th><th>تفاصيل</th></tr>${state.transactions.map(x=>`<tr><td>${x.type}</td><td class="${x.amount>0?'ok':''}">${x.amount}</td><td>${esc(x.note||'')}</td></tr>`).join('')||'<tr><td colspan=3>لا توجد عمليات</td></tr>'}</table></div>`}
else if(r==='account'){const s=a;const opt=[['profile','الملف الشخصي'],['results','نتائج الامتحانات'],['tx','المحفظة والعمليات'],['security','الأمان'],['faq','الأسئلة الشائعة']];let b='';if(!s||s==='profile')b=`<div class="card"><p>الاسم: ${esc(u.name)}</p><p>التليفون: ${u.phone}</p><p>كود الطالب: ${u.student_code}</p><p>ولي الأمر: ${u.parent_phone||'—'}</p><p>النقاط: ${u.points}</p><div class="row" style="margin-top:12px"><button class="btn s" onclick="editMe()">تعديل الاسم / رقم ولي الأمر</button></div></div>`;if(s==='results')b=state.results.map(x=>`<div class="li"><span>${esc(allLessons().find(l=>l.id===x.lesson_id)?.title||x.lesson_id)}</span><span><b>${x.score}%</b> ${x.status=='pending_review'?'(قيد التصحيح)':''} ${x.status==='graded'&&x.score>=PASS?`<button class="btn s ot" onclick="cert('${x.id}')">شهادة</button>`:''}</span></div>`).join('')||'لسه مفيش نتائج';if(s==='tx')b=`<div class="card"><h2>${N(u.wallet)} جنيه</h2><a class="btn" href="#/recharge">شحن بكود</a></div>`;if(s==='security')b=`<div class="card"><h2>تغيير كلمة المرور</h2><input id="newPass" type="password" placeholder="كلمة المرور الجديدة"><input id="confirmPass" type="password" placeholder="تأكيد كلمة المرور"><p class="err" id="passError"></p><button class="btn b" onclick="changePassword()">حفظ</button></div><div class="card" style="margin-top:16px;border:1px solid #ef4444"><h2>حذف حسابي</h2><p class="mu">حذف نهائي لكل بياناتك ورصيدك ومينفعش الرجوع فيه.</p><button class="btn r" onclick="deleteMe()">حذف الحساب</button></div>`;if(s==='faq')b=FAQ.map(f=>`<div class="card" style="margin-bottom:10px"><b>${f[0]}</b><p class="mu">${f[1]}</p></div>`).join('');o=`<h1>حسابي</h1><div class="tabs">${opt.map(x=>`<a class="${s==x[0]?'on':''}" href="#/account/${x[0]}">${x[1]}</a>`).join('')}</div>${b}`}
else if(r==='admin'){if(u.role!=='admin'){location.hash='#/home';return}o=adminP()}
app.innerHTML=shell(o,r,u)}

document.documentElement.dataset.t=localStorage.th||'';
addEventListener('hashchange',()=>render());
addEventListener('DOMContentLoaded',async()=>{
  const r=await MT.restore(()=>{toast('تم فتح الحساب من جهاز آخر');logout()});
  if(r.ok){state.user=r.data;if(state.user.role==='admin')await loadAdminData();}
  await syncAll();
  const l=$('#ld');if(l){l.style.opacity=0;setTimeout(()=>l.remove(),400)}
  setInterval(()=>{const w=$('#wm');if(w){w.style.left=Math.random()*70+'%';w.style.top=Math.random()*80+'%'}},5000);
});
// ==================== 12. الأنيميشن والمؤثرات وتجربة الاستخدام ====================
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');e.target.querySelectorAll('[data-n]').forEach(cnt);io.unobserve(e.target)}}),{threshold:.1});
function cnt(el){const n=+el.dataset.n,s=el.dataset.s||'';let t0;const f=ts=>{t0=t0||ts;const k=Math.min(1,(ts-t0)/1400);el.textContent=N(Math.round(n*(1-Math.pow(1-k,3))))+s;if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}

addEventListener('DOMContentLoaded',()=>{
  new MutationObserver(()=>document.querySelectorAll('.rv:not(.in)').forEach(e=>io.observe(e))).observe($('#app'),{childList:true,subtree:true});
  document.querySelectorAll('.rv').forEach(e=>io.observe(e));
  const topBtn=document.getElementById('backTop');
  const updateTop=()=>topBtn?.classList.toggle('visible',window.scrollY>420);
  addEventListener('scroll',updateTop,{passive:true});updateTop();
  topBtn?.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
});

document.addEventListener('mousemove',e=>{const h=e.target.closest&&e.target.closest('.hh');if(!h)return;const r=h.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;h.style.setProperty('--ry',(-8+x*16)+'deg');h.style.setProperty('--rx',(4-y*12)+'deg')});
document.addEventListener('click',e=>{const summary=e.target.closest('.faq-item summary');if(!summary)return;const current=summary.parentElement;document.querySelectorAll('.faq-item[open]').forEach(item=>{if(item!==current)item.removeAttribute('open')})});
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){const search=document.querySelector('#sq');if(search){e.preventDefault();search.focus();search.scrollIntoView({behavior:'smooth',block:'center'})}}});

/* admin-plus.js — إضافات المتميز: رفع ملفات، موافقة التسجيل، إدارة الكورسات/الطلاب/التيكيتات، حذف الحساب */
const SB=()=>MT.sb;
const waLink=(p,t)=>{let n=String(p||'').replace(/\D/g,'');if(n.startsWith('0'))n='20'+n.slice(1);return `https://wa.me/${n}?text=${encodeURIComponent(t||'')}`};

async function uploadMedia(file,folder,onP){
  const ext=(file.name.split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'');
  const path=`${folder}/${Date.now()}_${Math.random().toString(36).slice(2,8)}.${ext}`;
  const {error}=await SB().storage.from('media').upload(path,file,{contentType:file.type||undefined,upsert:false});
  if(error)return{ok:false,msg:'فشل الرفع: '+error.message};
  onP&&onP(100);
  return{ok:true,url:SB().storage.from('media').getPublicUrl(path).data.publicUrl};
}
function qText(t){
  const s=String(t||''),im=[...s.matchAll(/\[img\](https:\/\/[^\s\[]+)\[\/img\]/g)].map(m=>`<img src="${esc(m[1])}" alt="" loading="lazy" style="max-width:100%;border-radius:12px;display:block;margin:10px 0">`);
  return esc(s.replace(/\[img\].+?\[\/img\]/g,'').trim())+im.join('');
}
async function essayImg(lid,qid,inp){
  const f=inp.files[0];if(!f)return;toast('جاري رفع الصورة...');
  const up=await uploadMedia(f,'essays/'+state.user.id);if(!up.ok)return toast(up.msg);
  const d=(state.drafts[lid]=state.drafts[lid]||{});d[qid]=((d[qid]||'')+' [img]'+up.url+'[/img]').trim();
  saveEx(lid);toast('تم رفع الصورة ✅');render();
}

/* ---------- الطالب ---------- */
async function callDelete(body){
  const uid = body?.self ? state.user?.id : Object.values(body || {}).find(v => typeof v === 'string' && v.length > 20);
  const {error}=await SB().rpc('delete_user_account',{target_user_id:uid});
  return error?{ok:false,msg:'فشل الحذف: '+(error.message||'')}:{ok:true};
}

async function deleteMe(){
  if(!await modal({t:'حذف الحساب',m:'متأكد؟ هتخسر كل بياناتك ورصيدك نهائياً.',y:'متابعة'}))return;
  const r=await callDelete({self:true});if(!r.ok)return toast(r.msg);
  await MT.logout();location.hash='#/';location.reload();
}


/* ---------- الأدمن: طلاب ---------- */
const stu=id=>[...(state.adminData.students||[]),...(state.adminData.pending||[])].find(s=>s.id===id);
async function deleteStudent(id){
  const s=stu(id);if(!s)return;
  if(!await modal({t:'حذف حساب '+s.name,m:'حذف نهائي من النظام كله. متأكد؟',y:'متابعة'}))return;
  const r=await callDelete({studentId:id});if(!r.ok)return toast(r.msg);
  toast('تم حذف الحساب ✅');await loadAdminData();render();
}
async function approveStudent(id){
  const r=await MT.sb.rpc('admin_approve',{p_user:id});if(r.error)return toast('فشل التفعيل');
  toast('تم قبول الطالب ✅');await loadAdminData();render();
}
async function rejectStudent(id){
  if(!await modal({t:'رفض الطلب',m:'هيتمسح الحساب خالص من الداتا بيس.',y:'ارفض واحذف'}))return;
  const r=await callDelete({studentId:id});if(!r.ok)return toast(r.msg);
  toast('تم الرفض والحذف');await loadAdminData();render();
}

/* ---------- الأدمن: كورسات وتيكيتات ---------- */
async function courseSetPrice(id){
  const v=await modal({t:'سعر الكورس',m:'اكتب 0 لو مجاني',f:1,num:1,ph:'السعر بالجنيه',y:'حفظ'});
  if(v===null||v===''||isNaN(+v)||+v<0)return;
  const r=await MT.sb.from('courses').update({price:+v,type:+v>0?'paid':'free'}).eq('id',id);
  if(r.error)return toast('فشل التعديل');toast('تم ✅');await syncAll(true);await loadAdminData();render();
}
async function courseHide(id,hide){
  const r=await MT.sb.from('courses').update({is_hidden:hide}).eq('id',id);
  if(r.error)return toast('فشل التنفيذ');toast(hide?'تم إلغاء الكورس (مخفي عن الطلاب)':'تم إظهار الكورس');
  await syncAll(true);await loadAdminData();render();
}
async function courseDelete(id,t){
  if(!await modal({t:'حذف كورس: '+t,m:'هيتمسح بكل محاضراته وأسئلته ونتائجه نهائيًا.',y:'متابعة'}))return;
  if(await modal({t:'تأكيد أخير',m:'اكتب كلمة: حذف',f:1,ph:'حذف',y:'احذف الكورس'})!=='حذف')return toast('اتلغى');
  const r=await MT.sb.rpc('admin_delete_course',{p_id:id});
  if(r.error)return toast('فشل الحذف');toast('تم حذف الكورس ✅');await syncAll(true);await loadAdminData();render();
}
async function ticketDelete(id){
  if(!await modal({t:'حذف التيكيت',m:'هيتمسح هو وكل رسايله.',y:'احذف'}))return;
  const r=await MT.sb.rpc('admin_delete_ticket',{p_id:id});
  if(r.error)return toast('فشل الحذف');toast('تم الحذف ✅');await loadAdminData();render();
}

/* ---------- ربط التابات ---------- */
let T={};
async function loadAdminData(lazy){
  if(state.user?.role!=='admin')return false;if(!lazy)T={};
  const D=state.adminData,q=MT.sb;
  const L={
    students:async()=>{const a=(await MT.admin.students()).data||[];D.pending=a.filter(x=>!x.is_approved);D.students=a.filter(x=>x.is_approved)},
    courses:async()=>{D.allCourses=(await q.from('courses').select('*').order('sort_order')).data||[]},
    essays:async()=>{D.essays=(await MT.admin.pendingEssays()).data||[]},
    tickets:async()=>{D.allTickets=(await q.from('tickets').select('*, profiles(name, phone)').order('created_at',{ascending:false})).data||[]},
    results:async()=>{RES=(await q.from('exam_results').select('*, profiles(name)').order('created_at',{ascending:false}).limit(200)).data||[]},
    coupons:async()=>{D.coupons=(await MT.admin.coupons()).data||[]}};
  const need={main:['students','essays','tickets'],pnd:['students'],stu:['students','courses','results'],mng:['courses'],cnt:['courses'],qs:['courses'],gr:['essays','results'],tk:['tickets'],cp:['coupons']}[AT]||[];
  const old=need.filter(k=>!T[k]||Date.now()-T[k]>60000);
  await Promise.all(old.map(async k=>{await L[k]();T[k]=Date.now()}));
  if(AT==='cnt'&&AC)state.lessons[AC]=(await MT.lessons(AC)).data||[];
  if(AT==='qs'&&EL)QS=(await MT.admin.questions(EL)).data||[];
  if(AT==='gr')await Promise.all((D.essays||[]).map(async x=>{PQ[x.lesson_id]=(await MT.admin.questions(x.lesson_id)).data||[]}));
  if(AT==='tk')await msgs(D.allTickets||[]);
  return old.length>0;
}
const _adminP=adminP;
adminP=function(){
  if(!['pnd','mng'].includes(AT))return _adminP();
  const pd=state.adminData.pending||[],cs=state.adminData.allCourses||[],tk=state.adminData.allTickets||[];
  ATS.find(x=>x[0]==='pnd')[1]='طلبات التسجيل'+(pd.length?` (${pd.length})`:'');
  let b='';
  if(AT==='pnd')b=`<div class="card" style="overflow:auto"><h2>طلبات التسجيل (${pd.length})</h2>${pd.length?`<table><tr><th>الاسم</th><th>التليفون</th><th>ولي الأمر</th><th>إجراءات</th></tr>${pd.map(s=>`<tr><td>${esc(s.name)}</td><td dir="ltr">${esc(s.phone)}</td><td dir="ltr">${esc(s.parent_phone||'—')}</td><td class="row"><button class="btn s" onclick="approveStudent('${s.id}')">✅ قبول</button><button class="btn s r" onclick="rejectStudent('${s.id}')">❌ رفض وحذف</button></td></tr>`).join('')}</table>`:'<p class="mu">لا توجد طلبات جديدة</p>'}</div>`;
  if(AT==='mng')b=crsCards()+`<div class="card" style="overflow:auto"><h2>إدارة الكورسات</h2><table><tr><th>الكورس</th><th>السعر</th><th>الحالة</th><th>إجراءات</th></tr>${cs.map(c=>`<tr><td>${esc(c.title)}</td><td>${c.price>0?N(c.price)+' ج':'مجاني'}</td><td>${c.is_hidden?'⛔ ملغي':'✅ شغال'}</td><td class="row"><button class="btn s" onclick="courseSetPrice('${c.id}')">السعر</button><button class="btn s ot" onclick="courseHide('${c.id}',${!c.is_hidden})">${c.is_hidden?'إظهار':'إلغاء'}</button><button class="btn s r" onclick="courseDelete('${c.id}','${esc(c.title).replace(/'/g,'')}')">حذف</button></td></tr>`).join('')||'<tr><td colspan="4">لا توجد كورسات</td></tr>'}</table></div>`;
  return `<h1>لوحة الأدمن</h1><div class="tabs">${ATS.map(x=>`<a class="${AT==x[0]?'on':''}" href="javascript:void(0)" onclick="AT='${x[0]}';loadAdminData().then(render)">${x[1]}</a>`).join('')}</div>${b}`;
};

/* زرار العين في الباسورد (كان ناقص في الكود الأصلي وبيطلع خطأ) */

/* ---------- الأيقونات والهيكل ---------- */
const IC={home:'M3 11 12 3l9 8M5 10v10h14V10',book:'M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM4 20a2 2 0 0 0 2 1h13',note:'M5 3h10l4 4v14H5zM9 11h6M9 15h6',chat:'M4 4h16v12H9l-5 4z',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-8 15-8 16 0',gear:'M4 7h16M4 17h16M9 4v6M15 14v6',grid:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',check:'M4 12l5 5L20 6',plus:'M12 5v14M5 12h14',play:'M7 4l13 8-13 8z',edit:'M4 20h4L19 9l-4-4L4 16z',star:'M12 3l3 6 6 1-4 4 1 7-6-3-6 3 1-7-4-4 6-1z',tag:'M3 3h8l10 10-8 8L3 11zM7 7h.01',clock:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l4 2',shield:'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z'};
const I=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const AI={main:'grid',pnd:'check',stu:'user',crs:'plus',mng:'book',cnt:'play',qs:'edit',gr:'star',tk:'chat',cp:'tag'};
const EM={'⭐':'star','📚':'book','🪪':'user','🎬':'play','⏱️':'clock','💰':'tag','👨‍👩‍👦':'user','🏆':'star','🛡️':'shield','📘':'book','🎭':'book','📜':'note','📝':'edit'};
function shell(h,act,u){
  const A=act==='admin',link=(href,on,ic,t,extra='')=>`<a href="${href}" class="${on?'on':''}" ${extra}>${I(ic)}<span>${t}</span></a>`;
  const nav=A?ATS.map(x=>link('javascript:void(0)',AT===x[0],AI[x[0]],x[1],`onclick="tab('${x[0]}')"`)).join('')+link('#/home',0,'home','الموقع')
    :[['home','home','الرئيسية'],['courses/mine','book','كورساتي'],['tickets','chat','الدعم'],['account','user','حسابي']].map(n=>link('#/'+n[0],act===n[0].split('/')[0],n[1],n[2])).join('')+(u.role==='admin'?link('#/admin',0,'gear','الإدارة'):'');
  return `<div class="top"><a href="#/home" class="logo">${LG}<span>${SITE_NAME}</span></a><div class="row">${A?'':`<a href="#/recharge" class="wal">${N(u.wallet)} جنيه</a>`}<button class="th" onclick="theme()" aria-label="الوضع الليلي">◐</button><button class="btn s ot" onclick="logout()">خروج</button></div></div><div class="lay ${A?'adm':''}"><nav class="side">${nav}</nav><main>${h}</main></div>${A?'':FOOT()}`;
}
function cover(c){const h=c.hue||170;return `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice"><rect width="320" height="180" fill="hsl(${h},45%,24%)"/><circle cx="40" cy="190" r="120" fill="hsl(${h},50%,32%)"/><rect y="164" width="320" height="6" fill="#E3A72F"/><text x="160" y="100" font-size="26" font-weight="700" fill="#fff" text-anchor="middle">${esc(String(c.title||'').slice(0,24))}</text></svg>`}
function mainTab(){
  const d=state.adminData,st=d.students||[],open=(d.allTickets||[]).filter(t=>t.status!=='closed').length;
  return `<div class="stats">${[['user','الطلاب',st.length],['check','طلبات جديدة',(d.pending||[]).length],['edit','مقالي للتصحيح',(d.essays||[]).length],['chat','تيكيتات مفتوحة',open]].map(x=>`<div class="card st">${I(x[0])}<div><span class="mu">${x[1]}</span><h2>${x[2]}</h2></div></div>`).join('')}</div>
<div class="card"><h2>توليد أكواد الشحن</h2><div class="row"><label>العدد<input id="vn" type="number" value="50"></label><label>القيمة<input id="vv" type="number" value="100"></label><label>اسم الدفعة<input id="vb"></label><button class="btn" onclick="gen()">توليد وطباعة PDF</button><button class="btn ot" onclick="if($('#print'))print()">طباعة آخر دفعة</button></div></div>`;
}

const q$=s=>document.querySelectorAll(s),H=()=>location.hash.slice(2).split('/');
const alertM=(t,m)=>modal({t,m,y:'تمام'});
const bad=r=>r.error?.message||(r.data?.ok===false?r.data.msg:'');
function form(t,fs){return new Promise(res=>{const m=document.createElement('div');m.className='mdl';m.innerHTML=`<div class="mb"><h3>${esc(t)}</h3>${fs.map(([k,l,v])=>`<label>${l}</label><input name="${k}" value="${esc(v||'')}">`).join('')}<div class="row"><button class="btn">حفظ</button><button class="btn ot">إلغاء</button></div></div>`;document.body.append(m);const [y,n]=m.querySelectorAll('button');y.onclick=()=>{const o={};m.querySelectorAll('input').forEach(i=>o[i.name]=i.value.trim());m.remove();res(o)};n.onclick=()=>{m.remove();res(null)}})}

/* الصفحة البيضا */
let opening=0;
async function viewLesson(lid){
  if(opening)return;opening=1;
  try{const l=allLessons().find(x=>x.id===lid),back=m=>{toast(m);location.hash=l?'#/course/'+l.course_id:'#/home'};
    const k=unlock(l);if(!k.ok)return back(k.why);
    const r=MC[lid]||await MT.openLesson(lid);if(!r.ok)return back(r.msg);MC[lid]=r;
    state.curMedia=r.data;const n=await MT.notes(lid);state.notes=n.ok?n.data||[]:[];
    clearInterval(pl.i);pl={t:state.progress[lid]?.position||r.data.position||0,i:null,lid,lastSave:Date.now()};
    const h='#/class/'+lid;location.hash===h?render():location.hash=h;
  }finally{opening=0}
};
const _render=render;
render=function(){
  const [r,a]=H();
  if(r==='class'&&state.user&&(pl.lid!==a||!state.curMedia)){if(state.courses.length)viewLesson(a);return}
  try{_render()}catch(e){console.error(e);location.hash='#/home';return}
  if(r==='tickets')state.tickets.forEach(t=>$('#r'+t.id)?.insertAdjacentHTML('beforebegin',thread(t.id)));
  if(r==='class')guard();
  if(r==='home')showNews();
  if(r==='review')showReview(a);
  q$('.ic').forEach(e=>{const n=EM[e.textContent.trim()];if(n)e.innerHTML=I(n)});
};
const thread=id=>(state.ticketMsgs[id]||[]).map(m=>`<div class="msg ${m.sender_role==='admin'?'a':''}">${m.sender_role==='admin'?'الدعم':'الطالب'}: ${esc(m.body)}</div>`).join('');
const msgs=list=>Promise.all(list.map(async t=>{const r=await MT.ticketMessages(t.id);if(r.ok)state.ticketMsgs[t.id]=r.data}));
const _sync=syncAll;
syncAll=async function(s){await _sync(true);if(state.user)await msgs(state.tickets);if(!s)render()};

/* تحديث عند الرجوع للصفحة بس */
let last=Date.now();
document.addEventListener('visibilitychange',()=>{if(document.hidden||Date.now()-last<60000||!state.user||state.user.role==='admin'||['class','exam'].includes(H()[0]))return;last=Date.now();syncAll()});
/* الأكواد وتعديل الطالب */
async function gen(){
  const n=Math.min(1000,+$('#vn').value||10),v=+$('#vv').value||100,b=$('#vb').value||'دفعة';
  const r=await MT.sb.rpc('admin_generate_vouchers',{p_count:n,p_value:v,p_batch_name:b});
  if(bad(r))return alertM('التوليد فشل',bad(r));
  let list=Array.isArray(r.data)?r.data:r.data?.codes||r.data?.data;
  if(!list&&r.data?.batch_id)list=(await MT.admin.vouchers(r.data.batch_id)).data;
  if(!list?.length)return alertM('مفيش أكواد رجعت',JSON.stringify(r.data));
  $('#print')?.remove();
  document.body.insertAdjacentHTML('beforeend','<div id="print">'+list.map(c=>`<div class="vc"><b>${SITE_NAME}</b><span>كارت شحن ${v} جنيه</span><code dir="ltr">${esc(c.code||c)}</code><small>${esc(location.host)}</small></div>`).join('')+'</div>');
  toast('تم توليد '+list.length+' كود');print();
};
async function studentForm(s){const o=await form('تعديل البيانات',[['name','الاسم',s.name],['parent_phone','رقم ولي الأمر',s.parent_phone]]);if(!o)return;if(!o.name||!PH.test(o.parent_phone))return toast('راجع الاسم ورقم ولي الأمر');return o}
async function editStudent(id){const s=stu(id),o=s&&await studentForm(s);if(!o)return;const r=await MT.sb.rpc('admin_update_student',{p_user:id,p_name:o.name,p_parent:o.parent_phone});if(bad(r))return alertM('فشل التعديل',bad(r));toast('تم ✅');await loadAdminData();render()};
async function editMe(){const o=await studentForm(state.user);if(!o)return;const r=await MT.sb.from('profiles').update(o).eq('id',state.user.id).select().single();if(r.error)return alertM('فشل التعديل',r.error.message);state.user=r.data;toast('تم الحفظ ✅');render()};

/* الأدمن */
let AC='',EL='',QS=[],RES=[],PQ={};
ATS.splice(0,ATS.length,['main','نظرة عامة'],['pnd','طلبات التسجيل'],['stu','الطلاب'],['mng','الكورسات'],['cnt','الحصص'],['qs','الامتحانات'],['gr','الدرجات'],['tk','الدعم'],['cp','الكوبونات']);
const again=async()=>{await loadAdminData();render()};
const opts=(a,sel)=>'<option value="">اختار…</option>'+a.map(x=>`<option value="${x.id}" ${x.id===sel?'selected':''}>${esc(x.title)}</option>`).join('');
async function lessonForm(id){
  const l=(state.lessons[AC]||[]).find(x=>x.id===id);
  const m=id?(await MT.sb.from('lesson_media').select('*').eq('lesson_id',id).maybeSingle()).data:null;
  const o=await form(id?'تعديل الحصة':'حصة جديدة',[['title','العنوان',l?.title],['v','رابط الفيديو',m?.video_url],['p','رابط الملزمة',m?.pdf_url],['d','مدة الفيديو بالدقائق',l?.duration]]);
  if(!o?.title)return;
  const ls=state.lessons[AC]||[],prev=ls[ls.length-1],lid=id||'l'+Date.now();
  const r=id?await MT.sb.from('lessons').update({title:o.title,duration:+o.d||l?.duration||120}).eq('id',id):await MT.sb.from('lessons').insert({id:lid,course_id:AC,title:o.title,duration:+o.d||120,pre_lesson_id:prev?.id||null,min_score:prev?PASS:0,sort_order:(prev?.sort_order||0)+1});
  if(r.error)return alertM('فشل الحفظ',r.error.message);
  const md=await MT.sb.from('lesson_media').upsert({lesson_id:lid,video_url:o.v||null,pdf_url:o.p||null});
  if(md.error)await alertM('الحصة اتحفظت بس الفيديو لأ',md.error.message);
  again();
}
async function lessonDel(id){
  if(!await modal({t:'مسح الحصة',m:'هتتمسح بأسئلتها ودرجات الطلاب فيها.',y:'امسح'}))return;
  const r=await MT.sb.rpc('admin_delete_lesson',{p_id:id});
  if(r.error)return alertM('المسح فشل',r.error.message);
  toast('تم المسح ✅');again();
}
async function saveExam(){
  const list=[];
  for(const block of $('#bulk').value.split(/\n\s*\n/).filter(x=>x.trim())){
    const [text,...o]=block.trim().split('\n').map(x=>x.trim());
    const q={lesson_id:EL,question_text:text,points:1,type:'essay',sort_order:QS.length+list.length+1};
    if(o.length){const c=o.findIndex(x=>x.startsWith('*'));if(c<0||o.length<2)return alertM('راجع السؤال',text);q.options=o.map(x=>x.replace(/^\*\s*/,''));q.correct_answer=c;q.type=q.options.join()==='صح,خطأ'?'tf':'mcq'}
    list.push(q);
  }
  const f=$('#paper').files[0];
  if(f){const u=await uploadMedia(f,'questions');if(!u.ok)return toast(u.msg);list.push({lesson_id:EL,type:'essay',points:10,question_text:`أجب عن أسئلة الورقة [img]${u.url}[/img]`,sort_order:QS.length+list.length+1})}
  if(!EL||!list.length)return toast('اختار الحصة واكتب الأسئلة');
  for(const q of list){const r=await MT.sb.from('questions').insert(q);if(r.error){await again();return alertM('وقف عند: '+q.question_text,r.error.message)}}
  $('#bulk').value='';toast('تم حفظ '+list.length+' سؤال ✅');again();
}
async function qDel(id){if(!await modal({t:'مسح السؤال',y:'امسح'}))return;const r=await MT.sb.from('questions').delete().eq('id',id).select();if(r.error||!r.data.length)return alertM('المسح فشل',r.error?.message||'الصلاحيات مانعة');again()}
async function tkClose(id){await MT.admin.closeTicket(id);again()}
const _adm=adminP;
adminP=function(){
  if(!['cnt','qs','gr','tk'].includes(AT))return _adm();
  const cs=state.adminData.allCourses||[],title=id=>esc(allLessons().find(l=>l.id===id)?.title||id);let b='';
  if(AT==='cnt'){const c=cs.find(x=>x.id===AC);b=`<div class="card"><h2>حصص الكورس</h2><select onchange="AC=this.value;again()">${opts(cs,AC)}</select>${c?`<div class="row"><button class="btn" onclick="lessonForm()">+ حصة</button><button class="btn ot" onclick="courseHide('${c.id}',${!c.is_hidden})">${c.is_hidden?'إظهار الكورس':'إلغاء الكورس'}</button></div>${(state.lessons[AC]||[]).map(l=>`<div class="li"><span>${esc(l.title)}</span><span class="row"><button class="btn s" onclick="lessonForm('${l.id}')">تعديل / فيديو</button><button class="btn s r" onclick="lessonDel('${l.id}')">مسح</button></span></div>`).join('')}`:''}</div>`}
  if(AT==='qs')b=`<div class="card"><h2>بناء امتحان</h2><select onchange="EL=this.value;again()">${opts(allLessons(),EL)}</select><p class="mu">سطر فاضي بين كل سؤال. الاختيارات تحت السؤال، وقبل الصح *. سؤال من غير اختيارات = مقالي.</p><input id="qt" placeholder="نص السؤال">${['أ','ب','ج','د'].map((x,i)=>`<input id="qa${i}" placeholder="الاختيار ${x}">`).join('')}<label>الإجابة الصحيحة</label><select id="qk"><option value="0">أ</option><option value="1">ب</option><option value="2">ج</option><option value="3">د</option></select><button class="btn ot" onclick="addQ()">ضيف السؤال للامتحان</button><textarea id="bulk" rows="10" placeholder="إعراب كلمة «العلمُ» في: العلمُ نورٌ&#10;*مبتدأ&#10;خبر&#10;&#10;اشرح التشبيه البليغ مع مثال"></textarea><label>أو ارفع ورقة امتحان مقالي (صورة)</label><input id="paper" type="file" accept="image/*"><button class="btn m" onclick="saveExam()">حفظ الامتحان</button> <button class="btn ot" onclick="previewExam()">معاينة كطالب</button>${QS.map((x,i)=>`<div class="li"><span>${i+1}. ${qText(x.question_text)}</span><button class="btn s r" onclick="qDel(${x.id})">مسح</button></div>`).join('')}</div>`;
  if(AT==='gr')b=RES.filter(r=>r.status==='pending_review').map(r=>`<div class="card"><h3>${esc(r.profiles?.name)} — ${title(r.lesson_id)}</h3>${(PQ[r.lesson_id]||[]).filter(x=>x.type==='essay').map(x=>`<p>${qText(x.question_text)} (${x.points} درجة)</p><div class="msg">${qText(r.answers?.[x.id]||'لم يجب')}</div>`).join('')}<input id="g${r.id}" type="number" placeholder="درجة المقالي"><button class="btn" onclick="grade(${r.id})">اعتماد</button></div>`).join('')+`<div class="card" style="overflow:auto"><h2>درجات الطلاب</h2><table><tr><th>الطالب</th><th>الحصة</th><th>الدرجة</th></tr>${RES.map(r=>`<tr><td>${esc(r.profiles?.name)}</td><td>${title(r.lesson_id)}</td><td>${r.status==='graded'?r.score+'%':'قيد التصحيح'}</td></tr>`).join('')}</table></div>`;
  if(AT==='tk')b=(state.adminData.allTickets||[]).map(t=>`<div class="card"><b>${esc(t.title)}</b> — ${esc(t.profiles?.name)} (${t.status})${thread(t.id)}<input id="r${t.id}" placeholder="رد الدعم"><div class="row"><button class="btn s" onclick="reply(${t.id},1)">رد</button><button class="btn s ot" onclick="tkClose(${t.id})">إغلاق</button><button class="btn s r" onclick="ticketDelete(${t.id})">حذف</button></div></div>`).join('')||'<div class="card">لا توجد تيكيتات</div>';
  return `<h1>لوحة الأدمن</h1><div class="tabs">${ATS.map(x=>`<a class="${AT==x[0]?'on':''}" href="javascript:void(0)" onclick="tab('${x[0]}')">${x[1]}</a>`).join('')}</div>${b}`;
};

/* حماية الفيديو */
function guard(){
  const box=$('.pl'),id=ytid(state.curMedia?.video_url),l=allLessons().find(x=>x.id===pl.lid);
  q$('.pl video').forEach(v=>{v.setAttribute('controlsList','nodownload');v.disablePictureInPicture=true});
  if(!box||!id||!l)return;
  q$('button[onclick="fin()"]').forEach(b=>b.remove());
  const f=box.querySelector('iframe');
  /* من غير allow-popups: المشغل مايقدرش يفتح يوتيوب في صفحة برا */
  f.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
  f.removeAttribute('allowfullscreen');f.id='yp';
  f.src=`https://www.youtube-nocookie.com/embed/${id}?enablejsapi=1&controls=1&fs=0&rel=0&hl=en&playsinline=1&origin=${location.origin}`;
  box.insertAdjacentHTML('beforeend','<div class="blk top-b"></div><div class="blk logo-b"></div><div class="blk end-b" hidden></div><button class="btn s fs">⛶</button>');
  box.querySelector('.fs').onclick=()=>document.fullscreenElement?document.exitFullscreen():box.requestFullscreen?box.requestFullscreen():box.classList.toggle('full');
  const make=()=>{if(!box.isConnected)return;const p=new YT.Player(f,{events:{
    onReady(){
      const from=pl.t/(l.duration*60);if(from>0&&from<.95){p.seekTo(from*p.getDuration(),true);p.pauseVideo()}
      const i=setInterval(()=>{if(!box.isConnected)return clearInterval(i);if(p.getPlayerState()!==1||!p.getDuration())return;pl.t=p.getCurrentTime()/p.getDuration()*l.duration*60;tick(0)},1000);
    },
    onStateChange(e){
      /* لو داس على فيديو مقترح: ارجع لفيديو الحصة */
      const v=p.getVideoData().video_id;if(v&&v!==id){p.loadVideoById(id,pl.t/(l.duration*60)*(p.getDuration()||0));return}
      const c=box.querySelector('.end-b'),end=e.data===0;
      c.hidden=!end&&e.data!==2;c.classList.toggle('paused',!end);
      c.textContent=end?'إعادة التشغيل':'▶ كمّل المشاهدة';
      c.onclick=()=>{if(end)p.seekTo(0);p.playVideo()};
    }
  }})};
  if(window.YT?.Player)return make();
  window.onYouTubeIframeAPIReady=make;
  if(!$('#yta')){const s=document.createElement('script');s.id='yta';s.src='https://www.youtube.com/iframe_api';document.head.append(s)}
}
/* ---------- رئيسية الطالب ---------- */
function homeP(u){
  const mine=state.courses.filter(c=>enrolled(c.id)),ls=mine.flatMap(c=>state.lessons[c.id]||[]);
  const done=ls.filter(l=>state.progress[l.id]?.is_done).length,pc=ls.length?Math.round(done/ls.length*100):0;
  const open=ls.filter(l=>!state.progress[l.id]?.is_done&&unlock(l).ok),next=open.find(l=>state.progress[l.id]?.position>0)||open[0];
  const graded=state.results.filter(r=>r.status==='graded'),avg=graded.length?Math.round(graded.reduce((s,r)=>s+ +r.score,0)/graded.length)+'%':'—';
  F={q:'',g:'الكل'};PT={base:c=>!enrolled(c.id),card:cardC};
  return `<div class="resume"><div><span>أهلاً ${esc(u.name.split(' ')[0])}</span><h1>${next?esc(next.title):mine.length?'خلصت كل الحصص المتاحة':'ابدأ أول كورس ليك'}</h1><p>${next?esc(mine.find(c=>c.id===next.course_id)?.title):'اختار من الكورسات المتاحة تحت'}</p></div>${next?`<button class="btn" onclick="viewLesson('${next.id}')">${I('play')} ${state.progress[next.id]?.position>0?'كمّل المشاهدة':'ابدأ الحصة'}</button>`:''}</div>
<div class="stats">${[['play','تقدمك',pc+'%'],['check','حصص خلصتها',done+' من '+ls.length],['edit','متوسط درجاتك',avg],['star','نقاطك',u.points]].map(x=>`<div class="card st">${I(x[0])}<div><span class="mu">${x[1]}</span><h2>${x[2]}</h2></div></div>`).join('')}</div>
${mine.length?`<h2 class="hd">كورساتي</h2><div class="grid">${mine.map(cardC).join('')}</div>`:''}
<h2 class="hd">كورسات تانية</h2>${fbar()}<div class="grid" id="cg">${state.courses.filter(c=>!enrolled(c.id)).map(cardC).join('')||'<p class="mu">مشترك في كل الكورسات</p>'}</div>`;
}
function parentMsg(s){
  const g=RES.filter(r=>r.user_id===s.id).slice(0,5).map(r=>`• ${allLessons().find(l=>l.id===r.lesson_id)?.title||'واجب'}: ${r.status==='graded'?r.score+'%':'قيد التصحيح'}`);
  return `تقرير الطالب ${s.name}\nالنقاط: ${s.points}\n${g.length?'آخر الدرجات:\n'+g.join('\n'):'لسه ما حلش واجبات'}`;
}
/* ---------- مشغل Bunny وتقديم 10 ثواني ---------- */
const _guard=guard;
guard=function(){
  let url=state.curMedia?.video_url||'';const box=$('.pl'),lid=pl.lid;
  if(box&&/^https:\/\/iframe\.mediadelivery\.net\/embed\//.test(url)){
    const wm=box.querySelector('.wm');box.innerHTML='';box.append(wm);
    box.parentElement.insertAdjacentHTML('beforeend','<button class="btn s" onclick="fin()">أنهيت المشاهدة</button>');
    MT.sb.functions.invoke('video-token',{body:{lessonId:lid}}).then(r=>{
      if(!box.isConnected)return;
      box.insertAdjacentHTML('beforeend',`<iframe src="${esc(r.data?.url||url)}" allow="autoplay;encrypted-media"></iframe><button class="btn s fs">⛶</button>`);
      box.querySelector('.fs').onclick=()=>document.fullscreenElement?document.exitFullscreen():box.requestFullscreen?box.requestFullscreen():box.classList.toggle('full');
    });return;
  }
  _guard();
};

/* ---------- ملف الطالب ---------- */
async function studentFile(id){
  const s=stu(id);if(!s)return;
  const get=t=>MT.sb.from(t).select('*').eq('user_id',id);
  const [en,pr,res,tx]=await Promise.all(['enrollments','progress','exam_results','transactions'].map(get));
  const err=[en,pr,res,tx].find(r=>r.error);if(err)return alertM('تعذر تحميل ملف الطالب',err.error.message);
  const cs=state.adminData.allCourses||[];
  for(const c of cs)if(!state.lessons[c.id])state.lessons[c.id]=(await MT.lessons(c.id)).data||[];
  const ln=x=>esc(allLessons().find(l=>l.id===x)?.title||x),cn=x=>esc(cs.find(c=>c.id===x)?.title||x);
  const table=(t,rows)=>`<h3>${t}</h3>${rows.length?`<table>${rows.map(r=>`<tr>${r.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</table>`:'<p class="mu">لا يوجد</p>'}`;
  const m=document.createElement('div');m.className='mdl';
  m.innerHTML=`<div class="mb wide"><h2>${esc(s.name)}</h2><p>${esc(s.phone)} · ولي الأمر ${esc(s.parent_phone||'—')} · كود ${esc(s.student_code)}<br>الرصيد ${N(s.wallet)} جنيه · النقاط ${s.points}${s.is_banned?' · موقوف':''}</p>
${table('الكورسات',en.data.map(e=>[cn(e.course_id)]))}
<div class="row"><select>${opts(cs.filter(c=>!en.data.some(e=>e.course_id===c.id)))}</select><button class="btn s">اشتراك مجاني</button></div>
${table('الدرجات',res.data.map(r=>[ln(r.lesson_id),'محاولة '+r.attempt_no,r.status==='graded'?r.score+'%':'قيد التصحيح']))}
${table('المشاهدة',pr.data.map(p=>[ln(p.lesson_id),p.is_done?'خلصها':'لسه']))}
${table('عمليات الرصيد',tx.data.map(t=>[esc(t.note||t.type),N(t.amount),new Date(t.created_at).toLocaleDateString('ar-EG')]))}
<div class="row" style="margin-top:14px">${[['chg','شحن'],['ded','خصم'],[s.is_banned?'unban':'ban',s.is_banned?'فك الحظر':'حظر']].map(([a,t])=>`<button class="btn s" data-a="${a}">${t}</button>`).join('')}<button class="btn s ot" data-a="edit">تعديل</button><button class="btn s r" data-a="del">حذف الحساب</button><button class="btn s ot" data-a="x">إغلاق</button></div></div>`;
  document.body.append(m);
  m.querySelector('select+button').onclick=async()=>{const c=m.querySelector('select').value;if(!c)return;const r=await MT.admin.enroll(id,c);if(!r.ok)return toast(r.msg);m.remove();toast('تم الاشتراك ✅');studentFile(id)};
  m.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=b.dataset.a;m.remove();if(a==='edit')editStudent(id);else if(a==='del')deleteStudent(id);else if(a!=='x')adm(a,id)});
}

let CQ=0,SQ='';
function showQ(n){const a=document.querySelectorAll('.card.q');CQ=Math.max(0,Math.min(a.length-1,n));a.forEach((e,i)=>e.style.display=i===CQ?'':'none')}
function findS(v){SQ=v;document.querySelectorAll('#stt tr[data-s]').forEach(r=>r.hidden=!r.dataset.s.includes(v.trim()))}
function tab(x){AT=x;render();loadAdminData(true).then(n=>{if((n||['cnt','qs','gr','tk'].includes(x))&&AT===x&&H()[0]==='admin'&&!$('.mdl')&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))render()})}
function addQ(){const t=$('#qt').value.trim(),k=+$('#qk').value,o=[0,1,2,3].map(i=>$('#qa'+i).value.trim());
  if(!t||o.filter(Boolean).length<2||!o[k])return toast('اكتب السؤال واختيارين على الأقل وحدد الصح');
  const b=$('#bulk');b.value+=(b.value.trim()?'\n\n':'')+[t,...o.map((x,i)=>x&&(i===k?'*':'')+x).filter(Boolean)].join('\n');
  ['qt','qa0','qa1','qa2','qa3'].forEach(i=>$('#'+i).value='');toast('اتضاف، ولما تخلص دوس حفظ الامتحان')}

function crsCards(){return `<div class="card"><h2>إضافة كورس جديد</h2><div class="row"><input id="xt" placeholder="اسم الكورس" style="flex:2"><select id="xg" style="flex:1"><option>أولى ثانوي</option><option>تانية ثانوي</option><option selected>تالتة ثانوي</option></select><input id="xp" type="number" placeholder="السعر" style="width:110px"><select id="xy" style="width:120px"><option value="paid">مدفوع</option><option value="free">مجاني</option><option value="pack">باقة</option></select><input id="xi" placeholder="📘" style="width:70px"></div><input id="xd" placeholder="وصف مختصر للكورس"><button class="btn m" onclick="addCourse()">إضافة الكورس</button></div>
<div class="card" style="margin-top:16px"><h2>إضافة محاضرة لكورس</h2><label>الكورس</label><select id="xc">${state.courses.map(c=>`<option value="${c.id}">${esc(c.title)}</option>`).join('')}</select><input id="xlt" placeholder="عنوان المحاضرة"><input id="xdur" type="number" min="1" placeholder="مدة الفيديو بالدقائق"><input id="xlv" dir="ltr" placeholder="رابط الفيديو: YouTube أو MP4"><label>أو ارفع الفيديو من الجهاز</label><input id="xlfile" type="file" accept="video/mp4,video/webm"><div class="pb"><i id="upbar" style="width:0"></i></div><input id="xlf" dir="ltr" placeholder="رابط ملزمة PDF"><button class="btn m" onclick="addLesson()">إضافة المحاضرة</button></div>`}
let MC={};
const exKey=l=>'mt_ex_'+state.user.id+'_'+l,saveEx=l=>localStorage.setItem(exKey(l),JSON.stringify({t:state.examStart[l],d:state.drafts[l]||{}}));
addEventListener('hashchange',()=>{if(H()[0]==='admin'&&me()?.role==='admin')tab(AT)});
const qCard=(q,i,a)=>{const c=q.correct_answer;return `<div class="card" style="margin-top:10px"><b>${i+1}. ${qText(q.question_text)}</b>${q.options?q.options.map((o,j)=>`<div class="op" style="${c!=null&&j===+c?'border-color:#168a4a;background:#168a4a22':a===j&&c!=null?'border-color:#d33;background:#d3333322':''}">${esc(o)}${a===j?' (إجابتك)':''}</div>`).join(''):`<div class="msg">${a?qText(a):'سؤال مقالي'}</div>`}</div>`};
async function showReview(id){const r=await MT.reviewResult(id),el=$('#rv');if(!el)return;const qs=r.ok&&Array.isArray(r.data.questions_snapshot)?r.data.questions_snapshot:[];
  el.innerHTML=qs.map((q,i)=>qCard(q,i,r.data.answers?.[q.id])).join('')||'<p class="mu">تفاصيل الأسئلة مش متاحة</p>'}
function previewExam(){if(!QS.length)return toast('اختار حصة فيها أسئلة محفوظة');const m=document.createElement('div');m.className='mdl';m.innerHTML=`<div class="mb wide">${QS.map((q,i)=>qCard({...q,correct_answer:null},i)).join('')}<button class="btn b" style="margin-top:12px">إغلاق</button></div>`;m.querySelector('button').onclick=()=>m.remove();document.body.append(m)}

const payCard=()=>PAY_NUMBER?`<div class="card" style="margin-top:16px"><h2>الدفع بفودافون كاش أو إنستاباي</h2><p>حوّل على <b dir="ltr">${PAY_NUMBER}</b> وبعدين ابعت البيانات دي. الرصيد بيتضاف بعد مراجعة الإدارة.</p><input id="pa" type="number" min="1" placeholder="المبلغ"><input id="pf" inputmode="numeric" placeholder="الرقم اللي حوّلت منه"><input id="pr" placeholder="رقم العملية"><button id="pb" class="btn b" onclick="payReq()">إرسال للمراجعة</button></div>`:'';
async function payReq(){
  const a=+$('#pa').value,f=$('#pf').value.trim(),ref=$('#pr').value.trim();
  if(!(a>0)||!f||!ref)return toast('اكتب المبلغ والرقم ورقم العملية');
  const b=$('#pb');b.disabled=true;
  const r=await MT.openTicket('payment','طلب شحن '+a+' جنيه',`المبلغ: ${a}\nمن رقم: ${f}\nرقم العملية: ${ref}`);
  b.disabled=false;if(!r.ok)return toast(r.msg);
  ['pa','pf','pr'].forEach(i=>$('#'+i).value='');toast('طلبك وصل، وهيتراجع');
}
function cert(id){
  const x=state.results.find(z=>z.id==id);if(!x)return;
  const t=allLessons().find(l=>l.id===x.lesson_id)?.title||'';
  $('#print')?.remove();
  document.body.insertAdjacentHTML('beforeend',`<div id="print"><div class="vc cert"><b>${SITE_NAME}</b><h1>شهادة تقدير</h1><p>للطالب/ة</p><h2>${esc(me().name)}</h2><p>لاجتياز واجب «${esc(t)}» بنسبة ${x.score}%</p></div></div>`);
  print();
}
async function showNews(){
  const r=await MT.announcements(),m=$('#app main');
  if(!r.ok||!r.data.length||!m||H()[0]!=='home'||$('#news'))return;
  m.insertAdjacentHTML('afterbegin',`<div id="news" class="card" style="margin-bottom:16px"><h3>📢 إعلانات</h3>${r.data.slice(0,3).map(n=>`<div class="msg a"><b>${esc(n.title)}</b><br>${esc(n.body)}</div>`).join('')}</div>`);
}
const _main=mainTab;
mainTab=()=>_main()+`<div class="card" style="margin-top:16px"><h2>إرسال إعلان للطلاب</h2><input id="at" placeholder="العنوان"><textarea id="ab" placeholder="نص الإعلان"></textarea><button class="btn" onclick="postNews()">نشر</button></div>`;
async function postNews(){
  const t=$('#at').value.trim(),b=$('#ab').value.trim();if(!t||!b)return toast('اكتب العنوان والنص');
  const r=await MT.admin.postAnnouncement(t,b);
  if(!r.ok)return alertM('الإعلان متنشرش','غالبًا صلاحيات جدول announcements في قاعدة البيانات محتاجة تتظبط.');
  $('#at').value=$('#ab').value='';toast('تم النشر ✅');
}
