// ==================== 1. إعدادات المنصة والتواصل ====================
const SITE_NAME='أكاديمية التميز'; // غيّر الاسم من هنا فقط
// بيانات التواصل: استبدل القيم التجريبية ببياناتك الحقيقية قبل النشر
const WHATSAPP_NUMBER='201000000000'; // مثال بصيغة دولية بدون +
const TELEGRAM_URL='https://t.me';
const WHATSAPP_LINK=`https://wa.me{WHATSAPP_NUMBER}`;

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
function cover(c){const h=c.hue||185;return `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g${c.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},70%,36%)"/><stop offset="1" stop-color="hsl(${h+40},78%,56%)"/></linearGradient></defs><rect width="320" height="180" fill="url(#g${c.id})"/><circle cx="270" cy="30" r="70" fill="#fff" opacity=".1"/><circle cx="30" cy="170" r="60" fill="#fff" opacity=".1"/><path d="M0 135Q80 95 160 135T320 120V180H0Z" fill="#fff" opacity=".13"/><text x="160" y="112" font-size="66" text-anchor="middle">${c.icon||'📘'}</text></svg>`}
const av=(n,h)=>`<div class="av" style="background:linear-gradient(135deg,hsl(${h},65%,40%),hsl(${h+40},70%,58%))">${(n||'ط')[0]}</div>`;
const allLessons=()=>Object.values(state.lessons).flat();
const best=lid=>Math.max(0,...state.results.filter(r=>r.lesson_id===lid&&r.status==='graded').map(r=>r.score));
const enrolled=cid=>state.enrollments.some(e=>e.course_id===cid);
// ==================== 4. شروط فتح المحاضرات ومزامنة قاعدة البيانات ====================
function unlock(l){
  if(!l)return{ok:0,why:'المحاضرة غير موجودة'};
  if(state.user?.role==='admin'||l.is_free_preview)return{ok:1};
  if(!l.pre_lesson_id)return{ok:1};
  const pr=state.progress[l.pre_lesson_id];
  if(!pr?.is_done)return{ok:0,why:'أكمل مشاهدة المحاضرة السابقة أولاً'};
  if(l.min_score>0&&best(l.pre_lesson_id)<l.min_score)return{ok:0,why:`لازم تجيب ${l.min_score}% في واجب المحاضرة السابقة`};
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
const cardL=c=>{const ls=state.lessons[c.id]||[];return `<div class="cc rv"><div class="cv">${cover(c)}<span class="bdg ${c.type=='pack'?'gd':''}">${c.type=='free'?'مجاني':c.type=='pack'?'باقة 🔥':'⭐ '+c.rating}</span><span class="gr">${esc(c.grade)}</span></div><b>${esc(c.title)}</b><div class="mu">⭐ ${c.rating} · 👥 ${N(c.students_count)} طالب · 🎬 ${ls.length} حصة</div><div class="row sp">${c.price>0?`<span class="pr">${N(c.price)} جنيه</span>`:'<span class="tag">مجاني</span>'}</div><a class="btn m" href="#/register">اشترك الآن</a></div>`};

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
  if(!r.ok)return $('#e').textContent=r.msg;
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
  await MT.logout();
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
async function viewLesson(lid){
  const l=allLessons().find(x=>x.id===lid);
  const k=unlock(l);if(!k.ok)return toast(k.why);
  const r=await MT.openLesson(lid);
  if(!r.ok)return toast(r.msg);
  state.curMedia=r.data;
  const nRes=await MT.notes(lid);
  if(nRes.ok)state.notes=nRes.data||[];
  clearInterval(pl.i);
  pl={t:r.data.position||0,i:null,lid,lastSave:Date.now()};
  location.hash='#/class/'+lid;
}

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
  if(!state.examStart[lid])state.examStart[lid]=Date.now();
  location.hash='#/exam/'+lid;
}
function pick(lid,qid,idx){(state.drafts[lid]=state.drafts[lid]||{})[qid]=idx;document.querySelectorAll('.q_'+qid+' .op').forEach((b,j)=>b.classList.toggle('on',j===idx));qn(lid)}
function essay(lid,qid,val){(state.drafts[lid]=state.drafts[lid]||{})[qid]=val;qn(lid)}

async function submit(lid){
  if(!state.examStart[lid])return;
  const ans=state.drafts[lid]||{};
  clearInterval(window.xt);
  const r=await MT.submitExam(lid,ans);
  if(!r.ok)return toast(r.msg);
  delete state.examStart[lid];delete state.drafts[lid];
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
function gen(){const n=Math.min(1000,+$('#vn').value||10),v=+$('#vv').value||100,b=$('#vb').value||'دفعة';MT.admin.generateVouchers(n,v,b).then(r=>{if(!r.ok)return toast(r.msg);const csv='\uFEFFCode,Batch,Value\n'+r.data.map(c=>`${c},${b},${v}`).join('\n');dl(csv,`vouchers_${b}.csv`);toast('تم توليد '+n+' كود');render()})}
function dl(t,n){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv;charset=utf-8'}));a.download=n;a.click()}
async function adm(a,uid){let v=0;if(a==='chg'||a==='ded'){v=+await modal({t:a==='chg'?'شحن رصيد الطالب':'خصم من رصيد الطالب',m:'',f:1,num:1,ph:'المبلغ بالجنيه',y:'تنفيذ'});if(!(v>0))return;const r=await MT.admin.adjustWallet(uid,a==='chg'?v:-v,'من الأدمن');if(!r.ok)return toast(r.msg);}if(a==='ban'){await MT.admin.ban(uid,true,'موقوف من الإدارة');}if(a==='approve'){await MT.admin.approve(uid,true);}toast('تم التنفيذ ✅');await loadAdminData();render()}
async function loadAdminData(){if(state.user?.role!=='admin')return;const [s,e,t,c]=await Promise.all([MT.admin.students(),MT.admin.pendingEssays(),MT.admin.openTickets(),MT.admin.coupons()]);if(s.ok)state.adminData.students=s.data||[];if(e.ok)state.adminData.essays=e.data||[];if(t.ok)state.adminData.tickets=t.data||[];if(c.ok)state.adminData.coupons=c.data||[]}

const IC={home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg>',courses:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M12 6.5C10.5 5.3 8.3 4.8 3 5v13c5.3-.2 7.5.3 9 1.5 1.5-1.2 3.7-1.7 9-1.5V5c-5.3-.2-7.5.3-9 1.5z"/><path d="M12 6.5v13"/></svg>',notes:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M5 3h10l4 4v14H5z"/><path d="M9 12h6M9 16h6"/></svg>',tickets:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>',account:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>',admin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>',wallet:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 7l12-3v3"/><circle cx="17" cy="13.5" r="1.2" fill="currentColor"/></svg>',bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/></svg>',chev:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',sun:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',moon:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>'};
const NAV=[['home','الرئيسية','home'],['courses/mine','الكورسات','courses'],['notes','النوت بتاعتي','notes'],['tickets','تيكيتاتي','tickets'],['account','حسابي','account']];
function shell(h,act,u){const nm=esc(u.name||''),ini=esc((u.name||'?').trim().charAt(0)),lk=(r,l,ic)=>`<a href="#/${r}" title="${l}" class="${act==r.split('/')[0]?'on':''}"><span class="ni">${IC[ic]}</span><span class="lb">${l}</span></a>`,sub=(location.hash.slice(2).split('/')[1])||'mine',grp=`<div class="nsg ${act=='courses'?'open':''}">${lk('courses/mine','الكورسات','courses')}<div class="nsub">${[['mine','كورساتي'],['all','جميع الكورسات'],['featured','كورساتنا المقترحة']].map(x=>`<a href="#/courses/${x[0]}" class="${sub==x[0]?'on':''}">${x[1]}</a>`).join('')}</div></div>`;return `<div class="top"><div class="row tl"><a href="#/home" class="logo">${LG}<span>${SITE_NAME}</span></a><button class="tgl" onclick="theme()" aria-label="تبديل الوضع الليلي"><i class="tgs">${IC.sun}</i><i class="tgm">${IC.moon}</i></button></div><div class="row tr"><a href="#/recharge" class="wal"><span class="wi2">${IC.wallet}</span>${N(u.wallet)} جنيه</a><button class="ib" onclick="toast('مفيش إشعارات جديدة')" aria-label="الإشعارات">${IC.bell}</button><div class="um"><button class="uav" onclick="umt(event)" aria-label="قائمة الحساب">${ini}</button><div class="umenu" id="umm"><a href="#/home">🏠 الصفحة الرئيسية</a><div class="uhi">أهلاً ${nm}</div><a href="#/account">👤 حسابي</a><a href="#/recharge">💳 شحن بكود</a><a href="javascript:logout()">🚪 تسجيل خروج</a></div></div></div></div><div class="lay ${localStorage.sb?'mini':''}"><nav class="side"><div class="sbh"><span>تصغير النافذة</span><button class="sbt" onclick="sbt()" aria-label="تصغير القائمة">${IC.chev}</button></div>${NAV.map(n=>n[0]==='courses/mine'?grp:lk(n[0],n[1],n[2])).join('')}${u.role==='admin'?lk('admin','الأدمن','admin'):''}</nav><main>${h}</main></div>${FOOT()}`}
const theme=()=>{const d=document.documentElement;d.dataset.t=d.dataset.t==='d'?'':'d';localStorage.th=d.dataset.t};
const sbt=()=>{const l=document.querySelector('.lay');if(!l)return;l.classList.toggle('mini');try{if(l.classList.contains('mini'))localStorage.sb='1';else localStorage.removeItem('sb')}catch(x){}};
const umt=e=>{e.stopPropagation();$('#umm')?.classList.toggle('open')};
addEventListener('click',e=>{if(!e.target.closest('.um'))$('#umm')?.classList.remove('open')});
function cardC(c){const e=enrolled(c.id),ls=state.lessons[c.id]||[],dn=ls.filter(x=>state.progress[x.id]?.is_done).length,pc=ls.length?Math.round(dn/ls.length*100):0;return `<div class="cc rv${e?' en':''}"><div class="cv">${cover(c)}<span class="bdg ${c.type=='pack'?'gd':''}">${c.type=='free'?'مجاني':c.type=='pack'?'باقة 🔥':'⭐ '+c.rating}</span><span class="gr">${esc(c.grade)}</span></div><b>${esc(c.title)}</b><div class="mu">⭐ ${c.rating} · 👥 ${N(c.students_count)} طالب · 🎬 ${ls.length} حصة</div><p class="mu">${esc(c.description||'')}</p><div class="row sp">${c.price>0?`<span class="pr">${N(c.price)} جنيه</span>`:'<span class="tag">مجاني</span>'}${e?`<div class="ring" style="--p:${pc}" title="تقدمك"><b>${pc}%</b></div>`:''}</div>${e?`<div class="pb"><i style="width:${pc}%"></i></div><a class="btn g" href="#/course/${c.id}">الدخول للكورس</a>`:`<button class="btn m" onclick="buy('${c.id}')">${c.price>0?'اشترك الآن':'اشترك مجاناً'}</button>`}</div>`}
function leaders(){const s=state.leaderboard||[];return s.length?s.slice(0,5).map((u,i)=>`<div class="li rv"><span class="row"><span class="md">${['🥇','🥈','🥉','4','5'][i]}</span>${av(u.name,i*70)}${esc(u.name)}</span><span>${u.points} نقطة</span></div>`).join(''):'<p class="mu">لسه مفيش أوائل. كن أول واحد!</p>'}

const FAQ=[['هل الحساب مربوط بجهاز واحد؟','أيوه لحماية المحتوى، وتقدر تطلب Reset من الدعم.'],['إمتى بتتخصم المشاهدة؟','أول ما تفتح المحاضرة (بحد أقصى 3 مشاهدات).'],['إزاي أشحن المحفظة؟','من كود الشحن اللي في الكارت.'],['هل ولي الأمر بيتابع؟','أيوه، تقارير الغياب والنتائج بتتبعت على الواتساب.'],['هل فيه رصيد هدية؟','أيوه، كل حساب جديد بياخد 300 جنيه هدية ترحيب.'],['ينفع أرجع للمحاضرة؟','أيوه، بتكمل من آخر دقيقة وقفت عندها.']];
const TS=[['منة الله أحمد','جبت 49/50 في النحو بعد كورس المراجعة، الشرح بسيط جداً!'],['كريم حسام','المنصة سهلة والامتحانات بالمؤقت دربتني على جو الامتحان.'],['هدى إبراهيم','الدعم بيرد بسرعة والمحاضرات واضحة جداً.'],['آدم محمود','باقة الترم وفرت عليا كتير وكل حاجة في مكان واحد.']];
const FT=[['🎬','محاضرات مسجلة','شاهد في أي وقت وكمل من آخر دقيقة'],['⏱️','امتحانات بمؤقت','واجب بعد كل محاضرة وتصحيح فوري'],['💰','محفظة وأكواد شحن','اشحن بكود وادفع بضغطة واحدة'],['👨‍👩‍👦','متابعة ولي الأمر','تقارير على الواتساب'],['🏆','نقاط ولوحة شرف','نافس زمايلك واكسب نقاط'],['🛡️','حماية المحتوى','علامة مائية وربط بجهاز واحد']];

function landing(){F={q:'',g:'الكل'};PT={base:()=>1,card:cardL};return `<div class="top"><a class="logo" href="javascript:go('top')">${LG}<span>${SITE_NAME}</span></a><nav class="lnk"><a href="javascript:go('top')">الرئيسية</a><a href="javascript:go('crs')">الكورسات</a><a href="javascript:go('mem')">المذكرات</a><a href="javascript:go('ct')">تواصل معنا</a></nav><div class="row"><button class="th" onclick="theme()" aria-label="الوضع الليلي">🌓</button><a class="btn ot s2" href="#/login">تسجيل الدخول</a><a class="btn s2" href="#/register">إنشاء حساب 🎁</a><button class="mn" onclick="dr(1)" aria-label="القائمة">☰</button></div></div><div class="dim" id="dim" onclick="dr(0)"></div><aside class="dr" id="dr"><a href="javascript:go('top')">🏠 الرئيسية</a><a href="javascript:go('crs')">📚 الكورسات</a><a href="javascript:go('mem')">📄 المذكرات</a><a href="javascript:go('ct')">💬 تواصل معنا</a><hr><a class="btn ot b" href="#/login">تسجيل الدخول</a><a class="btn b" href="#/register">إنشاء حساب 🎁</a></aside>
<div class="hero" id="top"><div><span class="tag">أهلاً بيك في ${SITE_NAME} · هدية 300 جنيه للمسجلين الجدد 🎁</span><h1>افهم العربي صح وحقق الدرجة النهائية!</h1><p class="mu" style="font-size:18px">شرح مبسط، امتحانات بمؤقت، محفظة وأكواد شحن، ومتابعة لولي الأمر. كل ده في مكان واحد.</p><div class="row" style="margin-top:20px"><a class="btn m" href="#/register" style="font-size:18px;padding:14px 34px">اشترك دلوقتي!</a><a class="btn ot" href="#courses" onclick="document.getElementById('crs').scrollIntoView();return false" style="font-size:18px;padding:12px 28px">شوف الكورسات</a></div></div><div class="hh"><div class="gc"><div class="row sp"><b>جدول مذاكرتك الأسبوع ده</b><span class="tag">مباشر</span></div>${[['السبت','نحو · إن وأخواتها',80],['الاثنين','بلاغة · التشبيه',55],['الأربعاء','أدب · العصر الأموي',30]].map(x=>`<div class="gi"><div class="row sp"><span>${x[0]} — ${x[1]}</span><b>${x[2]}%</b></div><div class="pb"><i style="width:${x[2]}%"></i></div></div>`).join('')}<div class="row sp" style="margin-top:12px"><span>🔥 7 أيام متواصلة</span><span class="ok">+120 نقطة</span></div></div><span class="fl f1">📚 +200 محاضرة</span><span class="fl f2">🏆 98% نجاح</span><span class="fl f3">⭐ 4.9 تقييم</span></div></div>
<div class="band"><div class="in2 rv">${[[5000,'+','طالب'],[200,'+','محاضرة'],[state.courses.length||13,'','كورس'],[98,'%','نسبة النجاح']].map(x=>`<div><b data-n="${x[0]}" data-s="${x[1]}">0</b>${x[2]}</div>`).join('')}</div></div>
<div class="wrap"><div class="sec"><h2 class="rv">ليه ${SITE_NAME}؟</h2><p class="mu">كل اللي محتاجه عشان تذاكر صح</p><div class="ft2">${FT.map(f=>`<div class="card hv rv"><span class="ic">${f[0]}</span><b>${f[1]}</b><p class="mu">${f[2]}</p></div>`).join('')}</div></div>
<div class="sec" id="crs"><h2 class="rv">الكورسات</h2><p class="mu">اختار كورسك وابدأ النهاردة</p>${fbar()}<div class="grid" id="cg">${state.courses.map(cardL).join('')}</div></div>
<div class="sec" id="mem"><h2 class="rv">المذكرات والملازم</h2><p class="mu">ملازم PDF مرفقة مع كل محاضرة بعد الاشتراك</p><div class="ft2">${[['📘','ملزمة النحو','قواعد وإعراب بالأمثلة'],['🎭','ملزمة البلاغة','تشبيه واستعارة وكناية'],['📜','ملزمة الأدب','عصور وشعراء ونصوص'],['📝','نماذج امتحانات','اختبر نفسك قبل اليوم الكبير']].map(f=>`<div class="card hv rv"><span class="ic">${f[0]}</span><b>${f[1]}</b><p class="mu">${f[2]}</p><a class="btn s ot" href="#/register">سجّل لتحميلها</a></div>`).join('')}</div></div>
<div class="sec"><h2 class="rv">آراء الطلاب</h2><div class="mq"><div>${[...TS,...TS].map((t,i)=>`<div class="card"><div class="row">${av(t[0],i*60)}<b>${t[0]}</b></div><p class="mu">⭐⭐⭐⭐⭐ ${t[1]}</p></div>`).join('')}</div></div></div>
<div class="sec"><h2 class="rv">لوحة الشرف</h2>${leaders()}</div>
<div class="sec"><h2 class="rv">الأسئلة الشائعة</h2>${FAQ.map(f=>`<details class="faq-item rv"><summary><span>${f[0]}</span><i aria-hidden="true"></i></summary><div class="faq-answer"><p class="mu">${f[1]}</p></div></details>`).join('')}</div>
<div class="cta rv"><h2>جاهز تبدأ؟ سجل دلوقتي واستلم 300 جنيه هدية 🎁</h2><a class="btn" href="#/register" style="background:#fff;color:var(--m);margin-top:14px;font-size:18px;padding:14px 34px">أنشئ حسابك مجاناً</a></div></div>${FOOT()}`}
// ==================== 10. صفحات الحساب، الأدمن، وتشغيل الموقع ====================
window.togglePass=(id,btn)=>{const el=document.getElementById(id);if(!el)return;el.type=el.type==='password'?'text':'password';btn.textContent=el.type==='password'?'👁':'🙈'};
async function changePassword(){const nw=$('#newPass').value,cf=$('#confirmPass').value,e=$('#passError');if(nw.length<6){e.textContent='كلمة المرور الجديدة لازم تكون 6 أحرف على الأقل';return}if(nw!==cf){e.textContent='تأكيد كلمة المرور مش مطابق';return}const r=await MT.changePassword(nw);if(!r.ok){e.textContent=r.msg;return}$('#newPass').value='';$('#confirmPass').value='';e.textContent='';toast('تم تغيير كلمة المرور بنجاح ✅')}
function forgotPasswordPage(){return `<div class="auth"><div>${SITE_NAME}<br><small style="font-size:20px">استعادة الحساب</small></div><div><a class="logo" href="#/login">← الرجوع لتسجيل الدخول</a><h2 style="margin-top:20px">نسيت كلمة المرور؟</h2><p class="mu">تواصل مع المدرس أو الدعم الفني على الواتساب لإعادة تعيين كلمة المرور.</p><a class="btn b" href="${WHATSAPP_LINK}" target="_blank" rel="noopener noreferrer">تواصل مع الدعم الفني</a></div></div>`}
const authP=(m)=>`<div class="auth"><div>${SITE_NAME}<br><small style="font-size:20px">جاهز للمذاكرة؟</small></div><div><a class="logo" href="#/">← الرئيسية</a><h2 style="margin-top:20px">${m?'حساب جديد':'أهلاً تاني! جاهز للمذاكرة؟'}</h2>${m?`<label>الاسم ثلاثي أو رباعي بالعربي</label><input id="n"><label>الصف الدراسي</label><select id="g"><option>أولى ثانوي</option><option>تانية ثانوي</option><option selected>تالتة ثانوي</option></select><label>رقم الطالب</label><input id="p" placeholder="01XXXXXXXXX" inputmode="numeric"><label>رقم ولي الأمر</label><input id="pp" placeholder="01XXXXXXXXX" inputmode="numeric"><label>كلمة السر</label><div class="pass-wrap"><input id="w" type="password"><button type="button" class="pass-eye" onclick="togglePass('w',this)">👁</button></div><p class="err" id="e"></p><button id="regBtn" class="btn b" onclick="register()">إنشاء الحساب</button><p style="margin-top:14px">عندك حساب؟ <a href="#/login" style="color:var(--m)">سجل دخول</a></p>`:`<label>رقم الهاتف</label><input id="lp" placeholder="01XXXXXXXXX" inputmode="numeric"><label>كلمة السر</label><div class="pass-wrap"><input id="lw" type="password"><button type="button" class="pass-eye" onclick="togglePass('lw',this)">👁</button></div><p style="text-align:left;margin:2px 0 12px"><a href="#/forgot" style="color:var(--m);font-weight:700">نسيت كلمة المرور؟</a></p><p class="err" id="e"></p><button id="logBtn" class="btn b" onclick="login()">تسجيل الدخول</button><p style="margin-top:14px">مفيش حساب؟ <a href="#/register" style="color:var(--m)">أنشئ حسابك الآن!</a></p>`}</div></div>`;

let AT='main',AS='';
const ATS=[['main','نظرة عامة'],['stu','الطلاب'],['crs','الكورسات'],['qs','الأسئلة'],['cp','الكوبونات']];
async function addCourse(){const t=$('#xt').value.trim(),p=+$('#xp').value||0;let ty=$('#xy').value;if(!t)return toast('اكتب اسم الكورس');if(p>0&&ty==='free')ty='paid';if(!p&&ty==='paid')ty='free';const r=await MT.admin.saveCourse({id:'c'+Date.now(),title:t,grade:$('#xg').value,price:p,type:ty,icon:$('#xi').value.trim()||'📘',hue:Math.floor(Math.random()*360),description:$('#xd').value.trim(),sort_order:state.courses.length+1});if(!r.ok)return toast(r.msg);toast('تمت إضافة الكورس ✅');await syncAll()}
async function addLesson(){const cid=$('#xc').value,t=$('#xlt').value.trim(),v=$('#xlv').value.trim(),f=$('#xlf').value.trim();if(!cid||!t)return toast('اختار الكورس واكتب عنوان المحاضرة');const ls=state.lessons[cid]||[],pv=ls[ls.length-1],lid='l'+Date.now();const r=await MT.admin.saveLesson({id:lid,course_id:cid,title:'المحاضرة '+(ls.length+1)+': '+t,duration:120,pre_lesson_id:pv?pv.id:null,min_score:pv?PASS:0,sort_order:ls.length+1});if(!r.ok)return toast(r.msg);await MT.admin.saveMedia({lesson_id:lid,video_url:v||null,pdf_url:f||null});toast('تمت إضافة المحاضرة ✅');await syncAll()}
async function addQ(){const t=$('#xqt').value,q=$('#xqq').value.trim(),lid=$('#xql').value;if(!lid||!q)return toast('اختار المحاضرة واكتب السؤال');const o={lesson_id:lid,type:t,question_text:q,points:+$('#xqp').value||1};if(t==='mcq'){o.options=$('#xqo').value.split('\n').map(x=>x.trim()).filter(Boolean);o.correct_answer=+$('#xqa').value-1;}if(t==='tf'){o.options=['صح','خطأ'];o.correct_answer=+$('#xqa').value-1;}if(t==='essay')o.model_answer=$('#xqm').value.trim();const r=await MT.admin.saveQuestion(o);if(!r.ok)return toast(r.msg);toast('تمت إضافة السؤال ✅');render()}
async function addCp(){const c=$('#xcc').value.trim().toUpperCase(),p=+$('#xcv').value;if(!c||!(p>=1&&p<=100))return toast('بيانات الكوبون غير صحيحة');const r=await MT.admin.saveCoupon({code:c,discount_percent:p,max_uses:500});if(!r.ok)return toast(r.msg);toast('تم إنشاء الكوبون ✅');await loadAdminData();render()}
function adminP(){const st=state.adminData.students||[],pend=state.adminData.essays||[];let b='';
if(AT==='main')b=`<div class="grid"><div class="card"><b>الطلاب</b><h1>${st.length}</h1></div><div class="card"><b>مقالي معلق</b><h1>${pend.length}</h1></div><div class="card"><b>تيكيتات مفتوحة</b><h1>${(state.adminData.tickets||[]).length}</h1></div></div>
<div class="card" style="margin-top:16px"><h2>مولد الأكواد الجماعي</h2><div class="row"><input id="vn" type="number" placeholder="العدد" value="50" style="width:110px"><input id="vv" type="number" placeholder="القيمة" value="100" style="width:110px"><input id="vb" placeholder="اسم الدفعة"><button class="btn m" onclick="gen()">توليد وتصدير CSV</button></div></div>
<div class="card" style="margin-top:16px"><h2>تصحيح المقالي (${pend.length})</h2>${pend.map(r=>`<p><b>${esc(r.profiles?.name||'طالب')}</b>: ${esc(JSON.stringify(r.answers||{}))}<br><input id="g${r.id}" type="number" placeholder="الدرجة" style="width:140px"><button class="btn s" onclick="grade(${r.id})">اعتماد</button></p>`).join('')||'<p class="mu">لا يوجد مقالي معلق</p>'}</div>
<div class="card" style="margin-top:16px"><h2>تيكيتات الدعم</h2>${(state.adminData.tickets||[]).map(t=>`<div><b>${esc(t.title)}</b> — ${esc(t.profiles?.name||'')} (${t.status})<input id="r${t.id}" placeholder="رد الدعم"><button class="btn s" onclick="reply(${t.id},1)">رد</button></div>`).join('')||'<p class="mu">لا توجد تيكيتات</p>'}</div>
<div class="card" style="margin-top:16px"><h2>متابعة أولياء الأمور</h2>${st.map(s=>`<p>${esc(s.name)} <a class="btn s ot" target="_blank" href="https://wa.me{s.parent_phone||''}?text=${encodeURIComponent('تقرير الطالب '+s.name+': النقاط '+s.points)}">واتساب ولي الأمر</a></p>`).join('')}</div>`;
if(AT==='stu')b=`<div class="card" style="overflow:auto"><h2>الطلاب</h2><table><tr><th>الاسم</th><th>التليفون / الكود</th><th>الرصيد</th><th>إجراءات</th></tr>${st.map(s=>`<tr><td>${esc(s.name)}${s.is_banned?' 🚫':''}${s.is_approved===false?' <span class="tag">بانتظار الموافقة ⏳</span>':''}</td><td>${s.phone}<br><span class="mu">${s.student_code}</span></td><td>${s.wallet}</td><td class="row">${s.is_approved===false?`<button class="btn s m" onclick="adm('approve','${s.id}')">✅ موافقة</button>`:''}<button class="btn s" onclick="adm('chg','${s.id}')">شحن</button><button class="btn s" onclick="adm('ded','${s.id}')">خصم</button><button class="btn s r" onclick="adm('ban','${s.id}')">حظر</button></td></tr>`).join('')}</table></div>`;
if(AT==='crs')b=`<div class="card"><h2>إضافة كورس جديد</h2><div class="row"><input id="xt" placeholder="اسم الكورس" style="flex:2"><select id="xg" style="flex:1"><option>أولى ثانوي</option><option>تانية ثانوي</option><option selected>تالتة ثانوي</option></select><input id="xp" type="number" placeholder="السعر" style="width:110px"><select id="xy" style="width:120px"><option value="paid">مدفوع</option><option value="free">مجاني</option><option value="pack">باقة</option></select><input id="xi" placeholder="📘" style="width:70px"></div><input id="xd" placeholder="وصف مختصر للكورس"><button class="btn m" onclick="addCourse()">إضافة الكورس</button></div>
<div class="card" style="margin-top:16px"><h2>إضافة محاضرة لكورس</h2><label>الكورس</label><select id="xc">${state.courses.map(c=>`<option value="${c.id}">${esc(c.title)}</option>`).join('')}</select><input id="xlt" placeholder="عنوان المحاضرة"><input id="xlv" dir="ltr" placeholder="رابط الفيديو: YouTube أو MP4"><input id="xlf" dir="ltr" placeholder="رابط ملزمة PDF"><button class="btn m" onclick="addLesson()">إضافة المحاضرة</button></div>`;
if(AT==='qs')b=`<div class="card"><h2>إضافة سؤال</h2><div class="row"><select id="xqt" style="flex:1"><option value="mcq">اختيار من متعدد</option><option value="tf">صح وخطأ</option><option value="essay">مقالي</option></select><select id="xql" style="flex:2">${allLessons().map(l=>`<option value="${l.id}">${esc(l.title)}</option>`).join('')}</select><input id="xqp" type="number" value="1" min="1" style="width:100px"></div><textarea id="xqq" placeholder="نص السؤال"></textarea><textarea id="xqo" placeholder="الاختيارات: كل اختيار في سطر"></textarea><input id="xqa" type="number" placeholder="رقم الإجابة الصحيحة (1 أو 2...)"><textarea id="xqm" placeholder="نموذج الإجابة للمقالي"></textarea><button class="btn m" onclick="addQ()">إضافة السؤال</button></div>`;
if(AT==='cp')b=`<div class="card"><h2>إنشاء كوبون خصم</h2><div class="row"><input id="xcc" dir="ltr" placeholder="الكود مثل MT10" style="flex:2"><input id="xcv" type="number" placeholder="نسبة الخصم %" min="1" max="100" style="flex:1"><button class="btn m" onclick="addCp()">إنشاء</button></div></div>`;
return `<h1>لوحة الأدمن</h1><div class="tabs">${ATS.map(x=>`<a class="${AT==x[0]?'on':''}" href="javascript:void(0)" onclick="AT='${x[0]}';loadAdminData().then(render)">${x[1]}</a>`).join('')}</div>${b}`}
// ==================== 11. الراوتر وتشغيل الموقع ====================
function render(){const app=$('#app'),h=location.hash.slice(2)||'',[r,a]=h.split('/'),u=me();clearInterval(window.xt);if(r!=='class'){clearInterval(pl.i);pl.i=null}
if(!r&&!u){app.innerHTML=landing();return}if(r==='login'){app.innerHTML=authP(0);return}if(r==='forgot'){app.innerHTML=forgotPasswordPage();return}if(r==='register'){app.innerHTML=authP(1);return}if(!u){location.hash='#/login';return}if(!r){location.hash='#/home';return}let o='';
if(r==='home'){const m=state.courses.filter(c=>enrolled(c.id));F={q:'',g:'الكل'};PT={base:c=>!enrolled(c.id),card:cardC};o=`<div class="wel"><h1>أهلاً ${esc(u.name.split(' ')[0])} 👋</h1><p>يلا نذاكر النهاردة!</p></div><div class="grid sg" style="margin-bottom:20px">${[['⭐','نقاطك',u.points],['📚','كورساتك',m.length],['🪪','كود الطالب',u.student_code]].map(x=>`<div class="card st hv rv"><span class="ic">${x[0]}</span><div><span class="mu">${x[1]}</span><h1>${x[2]}</h1></div></div>`).join('')}</div><h2>الكورسات اللي مشترك فيها</h2>${m.length?`<div class="grid">${m.map(cardC).join('')}</div>`:'<div class="card">لسه مشتركتش في كورس. <a href="#/courses/platform" style="color:var(--m)">تصفح الكورسات</a></div>'}<h2 style="margin-top:24px">استكشف كل الكورسات ✨</h2>${fbar()}<div class="grid" id="cg">${state.courses.filter(c=>!enrolled(c.id)).map(cardC).join('')}</div><h2 style="margin-top:24px">لوحة الشرف</h2>${leaders()}`}
else if(r==='courses'){const t=a||'mine',L=t==='mine'?state.courses.filter(c=>enrolled(c.id)):t==='all'?state.courses.slice():t==='featured'?state.courses.filter(c=>c.price>0):state.courses.filter(c=>c.price==0);F={q:'',g:'الكل'};PT={base:c=>L.includes(c),card:cardC};o=`<h1 class="ph">${({mine:'كورساتي',all:'جميع الكورسات',featured:'كورساتنا المقترحة',platform:'كورسات المنصة المجانية'})[t]||'الكورسات'}</h1>${fbar()}<div class="grid${t==='mine'?' big':''}" id="cg">${L.map(cardC).join('')||'<div class="card">لا توجد كورسات هنا</div>'}</div>`}
else if(r==='course'){const c=state.courses.find(x=>x.id===a);if(!c||!enrolled(a)){location.hash='#/courses/platform';return}const ls=state.lessons[c.id]||[],nx=ls.find(l=>unlock(l).ok&&!state.progress[l.id]?.is_done)||ls.find(l=>unlock(l).ok);o=`<div class="chero"><a class="back" href="#/courses/mine">العودة ›</a><h1>${esc(c.title)}</h1><p>${esc(c.description||'')}</p></div><div class="cbody"><div class="card clist"><h2>الدروس</h2><details class="grp" open><summary><span><b>${esc(c.title)}</b><small>${ls.length} حصة</small></span><i class="chv">${IC.chev}</i></summary>${ls.map(l=>{const k=unlock(l),p=state.progress[l.id],bs=best(l.id);return `<div class="lr ${k.ok?'':'lk'}"><span class="lic">${p?.is_done?'✓':k.ok?'▶':'🔒'}</span><div class="lt"><b>${esc(l.title)}</b><div class="mu">${p?.is_done?'✅ مكتملة':k.ok?'متاحة':'🔒 '+k.why}${bs?' · أفضل درجة '+bs+'%':''}</div></div><div class="row"><button class="btn s" ${k.ok?'':'disabled'} onclick="viewLesson('${l.id}')">مشاهدة</button><button class="btn s m" ${p?.is_done?'':'disabled'} onclick="examStart('${l.id}')">الواجب</button></div></div>`}).join('')||'<p class="mu">لا توجد دروس بعد</p>'}</details></div><aside class="card cside"><div class="cv">${cover(c)}</div><button class="btn g b" ${nx?`onclick="viewLesson('${nx.id}')"`:'disabled'}>الدخول للكورس</button><h4>الدروس:</h4><div class="mls">${ls.map(l=>`<div class="ml"><span class="${state.progress[l.id]?.is_done?'dn':''}">${state.progress[l.id]?.is_done?'✓':''}</span><span>${esc(l.title)}</span></div>`).join('')||'<p class="mu">لا توجد دروس بعد</p>'}</div></aside></div>`}
else if(r==='class'){const l=allLessons().find(x=>x.id===a);if(!l||!state.curMedia){viewLesson(a);return}const c=state.courses.find(x=>x.id===l.course_id),ls=state.lessons[c.id]||[],yt=ytid(state.curMedia.video_url),mp=/\.(mp4|webm|ogg)(\?|$)/i.test(state.curMedia.video_url||''),vs='position:absolute;inset:0;width:100%;height:100%;border:0;background:#000';o=`<div class="row sp"><a href="#/course/${l.course_id}" class="btn s ot">← رجوع للكورس</a><span class="mu">${esc(c.title)}</span></div><h1 style="margin-top:10px">${esc(l.title)}</h1><div class="cls"><div><div class="pl" oncontextmenu="return false"><div class="wm" id="wm">${esc(u.name)} | ${u.phone} | ${u.student_code}</div>${yt?`<iframe src="https://youtube-nocookie.com{yt}?rel=0&modestbranding=1" allowfullscreen style="${vs}"></iframe>`:mp?`<video src="${esc(state.curMedia.video_url)}" controls ontimeupdate="vt(this)" style="${vs}"></video>`:`<div class="row"><button class="btn" onclick="play(1)">▶ تشغيل</button><button class="btn ot" onclick="clearInterval(pl.i)">⏸</button><button class="btn m" onclick="play(15)">تسريع x15</button></div>`}</div><div class="pb" style="margin:10px 0"><i id="bar" style="width:${pl.t/(l.duration*60)*100}%"></i></div><div class="row sp"><p class="mu">المشاهدات المتبقية: ${state.curMedia.views_left}</p>${yt?'<button class="btn s" onclick="fin()">✔ أنهيت المشاهدة</button>':''}</div><div class="row sp" style="margin:12px 0">${state.curMedia.pdf_url?`<a class="btn ot" href="${esc(state.curMedia.pdf_url)}" target="_blank">📄 تحميل الملزمة PDF</a>`:''}</div><div class="card"><h3>ملاحظات مرتبطة بالدقيقة</h3><textarea id="nt" placeholder="اكتب ملاحظة..."></textarea><button class="btn s" onclick="saveNote()">حفظ عند الدقيقة الحالية</button>${state.notes.map(n=>`<p>⏱ دقيقة ${n.minute} — ${esc(n.content)}</p>`).join('')}</div></div><aside class="card lsl"><h3>${esc(c.title)}</h3>${ls.map(x=>{const k=unlock(x),p=state.progress[x.id];return `<a class="lsi ${x.id===a?'on':''} ${k.ok?'':'lk'}" href="javascript:void(0)" onclick="${k.ok?`viewLesson('${x.id}')`:`toast('${esc(k.why)}')`}"><span>${p?.is_done?'✅':k.ok?'▶':'🔒'}</span><span>${esc(x.title)}</span></a>`}).join('')}</aside></div>`}
else if(r==='exam'){const st=state.examStart[a],qs=state.examQs[a]||[];if(!st||!qs.length){location.hash='#/courses/mine';return}const d=state.drafts[a]||{};o=`<div class="card exh"><div class="row sp"><h2>واجب ${esc(allLessons().find(x=>x.id===a)?.title||'')}</h2><div class="tm" id="tm"></div></div><div class="pb" style="margin-top:8px"><i id="qp" style="width:0"></i></div><p class="mu" id="qc"></p><div class="qb">${qs.map((q,i)=>`<a id="qn${i}" href="javascript:document.querySelector('.q_${q.id}').scrollIntoView({behavior:'smooth',block:'center'})">${i+1}</a>`).join('')}</div></div>`+qs.map((q,i)=>`<div class="card q q_${q.id}" style="margin-top:12px"><b>${i+1}. ${esc(q.question_text)}</b>${q.type==='essay'?`<textarea oninput="essay('${a}',${q.id},this.value)">${esc(d[q.id]||'')}</textarea>`:(q.options||[]).map((x,j)=>`<button class="op ${d[q.id]===j?'on':''}" onclick="pick('${a}',${q.id},${j})">${esc(x)}</button>`).join('')}</div>`).join('')+`<button class="btn m b" style="margin-top:14px" onclick="submit('${a}')">تسليم الامتحان</button>`;setTimeout(()=>qn(a));setTimeout(()=>{const f=()=>{const left=Math.max(0,st+EXAM_MIN*60000-Date.now()),s=Math.floor(left/1000);const e=$('#tm');if(e)e.textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');if(left<=0){clearInterval(window.xt);submit(a)}};f();window.xt=setInterval(f,1000)})}
else if(r==='review'){const x=state.results.find(z=>z.id==a);if(!x){location.hash='#/account/results';return}o=`<a href="#/account/results" class="btn s ot">← النتائج</a><div class="card" style="margin:12px 0"><h2>نتيجتك: ${x.score}%</h2><p class="mu">${x.status=='pending_review'?'المقالي قيد التصحيح':'تم التصحيح'}</p></div>`}
else if(r==='notes'){o=`<h1>النوت بتاعتي</h1><div class="card">افتح أي محاضرة لإضافة ومشاهدة ملاحظاتك المرتبطة بالدقيقة.</div>`}
else if(r==='tickets'){o=`<h1>تيكيتاتي</h1><div class="card"><select id="ty"><option value="content">سؤال لمسؤول علمي</option><option value="technical">مشكلة تقنية</option><option value="payment">مشكلة في الدفع</option></select><input id="tt" placeholder="العنوان"><textarea id="tb" placeholder="اكتب سؤالك"></textarea><button class="btn" onclick="newTk()">فتح تيكيت</button></div>`+state.tickets.map(t=>`<div class="card" style="margin-top:12px"><b>${esc(t.title)}</b> <span class="tag">${t.status=='open'?'مفتوح':'تم الرد'}</span><input id="r${t.id}" placeholder="رد..."><button class="btn s" onclick="reply(${t.id},0)">إرسال</button></div>`).join('')}
else if(r==='recharge'){o=`<h1>اشحن بكود الشحن</h1><div class="card"><p class="mu">اكتب كود الشحن</p><input id="vc" placeholder="XXXXXXXXXXXX"><p class="err" id="e"></p><button class="btn b" onclick="redeem()">أكد الدفع</button></div><h2 style="margin-top:20px">سجل العمليات</h2><div class="card"><table><tr><th>النوع</th><th>المبلغ</th><th>تفاصيل</th></tr>${state.transactions.map(x=>`<tr><td>${x.type}</td><td class="${x.amount>0?'ok':''}">${x.amount}</td><td>${esc(x.note||'')}</td></tr>`).join('')||'<tr><td colspan=3>لا توجد عمليات</td></tr>'}</table></div>`}
else if(r==='account'){const s=a||'profile';const opt=[['profile','الملف الشخصي'],['results','نتائج الامتحانات'],['tx','المحفظة والعمليات'],['security','الأمان'],['faq','الأسئلة الشائعة']];let b='';if(s==='profile'){const m=state.courses.filter(c=>enrolled(c.id));b=`<div class="grid sg">${[['⭐','نقاطك',u.points],['📚','كورساتك',m.length],['🪪','كود الطالب',u.student_code]].map(x=>`<div class="card st"><span class="ic">${x[0]}</span><div><span class="mu">${x[1]}</span><h1>${x[2]}</h1></div></div>`).join('')}</div>`}if(s==='results')b=state.results.map(x=>`<div class="li"><span>${esc(allLessons().find(l=>l.id===x.lesson_id)?.title||x.lesson_id)}</span><span><b>${x.score}%</b> ${x.status=='pending_review'?'(قيد التصحيح)':''}</span></div>`).join('')||'<div class="card">لسه مفيش نتائج</div>';if(s==='tx')b=`<div class="card"><h2>سجل العمليات</h2><div style="overflow:auto"><table><tr><th>النوع</th><th>المبلغ</th><th>تفاصيل</th></tr>${state.transactions.map(x=>`<tr><td>${x.type}</td><td class="${x.amount>0?'ok':''}">${x.amount}</td><td>${esc(x.note||'')}</td></tr>`).join('')||'<tr><td colspan=3>لا توجد عمليات</td></tr>'}</table></div></div>`;if(s==='security')b=`<div class="card"><h2>تغيير كلمة المرور</h2><input id="newPass" type="password" placeholder="كلمة المرور الجديدة"><input id="confirmPass" type="password" placeholder="تأكيد كلمة المرور"><p class="err" id="passError"></p><button class="btn b" onclick="changePassword()">حفظ</button></div>`;if(s==='faq')b=FAQ.map(f=>`<div class="card" style="margin-bottom:10px"><b>${f[0]}</b><p class="mu">${f[1]}</p></div>`).join('');o=`<div class="acc"><aside class="card prof"><div class="pav">${esc((u.name||'?').trim().charAt(0))}</div><h2>${esc(u.name)}</h2><p class="mu">كود الطالب: ${u.student_code}</p><p>رقم الهاتف: <a href="tel:${u.phone}">${u.phone}</a></p><p>رقم ولي الأمر: ${u.parent_phone?`<a href="tel:${u.parent_phone}">${u.parent_phone}</a>`:'—'}</p><h3>اختيارات أخرى</h3><div class="opts">${opt.map(x=>`<a class="opt ${s==x[0]?'on':''}" href="#/account/${x[0]}"><span>${x[1]}</span><span>‹</span></a>`).join('')}</div></aside><section class="am"><div class="card wlt"><div class="wi3">${IC.wallet}</div><div><span class="mu">الرصيد الحالي في حسابك</span><h1>${N(u.wallet)} جنيه</h1></div><a class="btn" href="#/recharge">شحن بكود</a></div>${b}</section></div>`}
else if(r==='admin'){if(u.role!=='admin'){location.hash='#/home';return}o=adminP()}
app.innerHTML=shell(o,r,u)}

document.documentElement.dataset.t=localStorage.th||'';
addEventListener('hashchange',render);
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

