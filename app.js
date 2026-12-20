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
