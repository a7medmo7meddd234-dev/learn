// ==================== 1. إعدادات المنصة والتواصل ====================
const SITE_NAME='أكاديمية التميز'; // غيّر الاسم من هنا فقط
// بيانات التواصل: استبدل القيم التجريبية ببياناتك الحقيقية قبل النشر
const WHATSAPP_NUMBER='201000000000'; // مثال بصيغة دولية بدون +
const TELEGRAM_URL='https://t.me';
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
function dl(t,n){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv;charset=utf-8'}));a.download=n;a.click()}
async function adm(a,uid){let v=0;if(a==='chg'||a==='ded'){v=+await modal({t:a==='chg'?'شحن رصيد الطالب':'خصم من رصيد الطالب',m:'',f:1,num:1,ph:'المبلغ بالجنيه',y:'تنفيذ'});if(!(v>0))return;const r=await MT.admin.adjustWallet(uid,a==='chg'?v:-v,'من الأدمن');if(!r.ok)return toast(r.msg);}if(a==='ban'||a==='unban'){const r=await MT.admin.ban(uid,a==='ban',a==='ban'?'موقوف من الإدارة':null);if(!r.ok)return toast(r.msg);}toast('تم التنفيذ ✅');await loadAdminData();render()}
async function loadAdminData(){if(state.user?.role!=='admin')return;const [s,e,t,c]=await Promise.all([MT.admin.students(),MT.admin.pendingEssays(),MT.admin.openTickets(),MT.admin.coupons()]);if(s.ok)state.adminData.students=s.data||[];if(e.ok)state.adminData.essays=e.data||[];if(t.ok)state.adminData.tickets=t.data||[];if(c.ok)state.adminData.coupons=c.data||[]}

const theme=()=>{const d=document.documentElement;d.dataset.t=d.dataset.t==='d'?'':'d';localStorage.th=d.dataset.t};
function cardC(c){const e=enrolled(c.id),ls=state.lessons[c.id]||[],dn=ls.filter(x=>state.progress[x.id]?.is_done).length,pc=ls.length?Math.round(dn/ls.length*100):0;return `<div class="cc rv"><div class="cv">${cover(c)}<span class="bdg ${c.type=='pack'?'gd':''}">${c.type=='free'?'مجاني':c.type=='pack'?'باقة 🔥':(c.rating?'⭐ '+c.rating:'جديد')}</span><span class="gr">${esc(c.grade)}</span></div><b>${esc(c.title)}</b><div class="mu">⭐ ${c.rating||"جديد"} · 👥 ${N(c.students_count)} طالب · 🎬 ${ls.length} حصة</div><p class="mu">${esc(c.description||'')}</p><div class="row sp">${c.price>0?`<span class="pr">${N(c.price)} جنيه</span>`:'<span class="tag">مجاني</span>'}${e?`<div class="ring" style="--p:${pc}" title="تقدمك"><b>${pc}%</b></div>`:''}</div>${e?`<div class="pb"><i style="width:${pc}%"></i></div><a class="btn o" href="#/course/${c.id}">الدخول للكورس</a>`:`<button class="btn m" onclick="buy('${c.id}')">${c.price>0?'اشترك الآن':'اشترك مجاناً'}</button>`}</div>`}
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
const ATS=[['main','نظرة عامة'],['stu','الطلاب'],['crs','الكورسات'],['qs','الأسئلة'],['cp','الكوبونات'],['mng','إدارة الكورسات'],['tk','حذف التيكيتات']];
async function addCourse(){const t=$('#xt').value.trim(),p=+$('#xp').value||0;let ty=$('#xy').value;if(!t)return toast('اكتب اسم الكورس');if(p>0&&ty==='free')ty='paid';if(!p&&ty==='paid')ty='free';const r=await MT.admin.saveCourse({id:'c'+Date.now(),title:t,grade:$('#xg').value,price:p,type:ty,icon:$('#xi').value.trim()||'📘',hue:Math.floor(Math.random()*360),description:$('#xd').value.trim(),sort_order:state.courses.length+1});if(!r.ok)return toast(r.msg);toast('تمت إضافة الكورس ✅');await syncAll()}
async function addLesson(){const cid=$('#xc').value,t=$('#xlt').value.trim();let v=$('#xlv').value.trim();const f=$('#xlf').value.trim();const fl=$('#xlfile')?.files[0];if(fl){toast('جاري رفع الفيديو...');const up=await uploadMedia(fl,'videos',p=>{const b=$('#upbar');if(b)b.style.width=p+'%'});if(!up.ok)return toast(up.msg);v=up.url}if(!cid||!t)return toast('اختار الكورس واكتب عنوان المحاضرة');const ls=state.lessons[cid]||[],pv=ls[ls.length-1],lid='l'+Date.now();const r=await MT.admin.saveLesson({id:lid,course_id:cid,title:'المحاضرة '+(ls.length+1)+': '+t,duration:120,pre_lesson_id:pv?pv.id:null,min_score:pv?PASS:0,sort_order:ls.length+1});if(!r.ok)return toast(r.msg);await MT.admin.saveMedia({lesson_id:lid,video_url:v||null,pdf_url:f||null});toast('تمت إضافة المحاضرة ✅');await syncAll()}
async function addCp(){const c=$('#xcc').value.trim().toUpperCase(),p=+$('#xcv').value;if(!c||!(p>=1&&p<=100))return toast('بيانات الكوبون غير صحيحة');const r=await MT.admin.saveCoupon({code:c,discount_percent:p,max_uses:500});if(!r.ok)return toast(r.msg);toast('تم إنشاء الكوبون ✅');await loadAdminData();render()}
function adminP(){const st=state.adminData.students||[],pend=state.adminData.essays||[];let b='';
if(AT==='main')b=mainTab();
if(AT==='stu')b=`<div class="card" style="overflow:auto"><h2>الطلاب</h2><table><tr><th>الاسم</th><th>التليفون / الكود</th><th>الرصيد</th><th>إجراءات</th></tr>${st.map(s=>`<tr><td>${esc(s.name)}${s.is_banned?' 🚫':''}</td><td>${s.phone}<br><span class="mu">${s.student_code}</span></td><td>${s.wallet}</td><td class="row"><button class="btn s m" onclick="studentFile('${s.id}')">ملف الطالب</button><button class="btn s" onclick="adm('chg','${s.id}')">شحن</button><button class="btn s" onclick="adm('ded','${s.id}')">خصم</button><button class="btn s ${s.is_banned?'':'r'}" onclick="adm('${s.is_banned?'unban':'ban'}','${s.id}')">${s.is_banned?'فك الحظر':'حظر'}</button><button class="btn s ot" onclick="editStudent('${s.id}')">تعديل</button><button class="btn s r" onclick="deleteStudent('${s.id}')">حذف الحساب</button></td></tr>`).join('')}</table></div>`;
if(AT==='crs')b=`<div class="card"><h2>إضافة كورس جديد</h2><div class="row"><input id="xt" placeholder="اسم الكورس" style="flex:2"><select id="xg" style="flex:1"><option>أولى ثانوي</option><option>تانية ثانوي</option><option selected>تالتة ثانوي</option></select><input id="xp" type="number" placeholder="السعر" style="width:110px"><select id="xy" style="width:120px"><option value="paid">مدفوع</option><option value="free">مجاني</option><option value="pack">باقة</option></select><input id="xi" placeholder="📘" style="width:70px"></div><input id="xd" placeholder="وصف مختصر للكورس"><button class="btn m" onclick="addCourse()">إضافة الكورس</button></div>
<div class="card" style="margin-top:16px"><h2>إضافة محاضرة لكورس</h2><label>الكورس</label><select id="xc">${state.courses.map(c=>`<option value="${c.id}">${esc(c.title)}</option>`).join('')}</select><input id="xlt" placeholder="عنوان المحاضرة"><input id="xlv" dir="ltr" placeholder="رابط الفيديو: YouTube أو MP4"><label>أو ارفع الفيديو من الجهاز</label><input id="xlfile" type="file" accept="video/mp4,video/webm"><div class="pb"><i id="upbar" style="width:0"></i></div><input id="xlf" dir="ltr" placeholder="رابط ملزمة PDF"><button class="btn m" onclick="addLesson()">إضافة المحاضرة</button></div>`;
if(AT==='cp')b=`<div class="card"><h2>إنشاء كوبون خصم</h2><div class="row"><input id="xcc" dir="ltr" placeholder="الكود مثل MT10" style="flex:2"><input id="xcv" type="number" placeholder="نسبة الخصم %" min="1" max="100" style="flex:1"><button class="btn m" onclick="addCp()">إنشاء</button></div></div>`;
return `<h1>لوحة الأدمن</h1><div class="tabs">${ATS.map(x=>`<a class="${AT==x[0]?'on':''}" href="javascript:void(0)" onclick="AT='${x[0]}';loadAdminData().then(render)">${x[1]}</a>`).join('')}</div>${b}`}
// ==================== 11. الراوتر وتشغيل الموقع ====================
function render(){const app=$('#app'),h=location.hash.slice(2)||'',[r,a]=h.split('/'),u=me();clearInterval(window.xt);if(r!=='class'){clearInterval(pl.i);pl.i=null}
if(!r&&!u){app.innerHTML=landing();return}if(r==='login'){app.innerHTML=authP(0);return}if(r==='forgot'){app.innerHTML=forgotPasswordPage();return}if(r==='register'){app.innerHTML=authP(1);return}if(!u){location.hash='#/login';return}if(!r){location.hash='#/home';return}let o='';
if(r==='home')o=homeP(u);
else if(r==='courses'){const t=a||'mine',L=t==='mine'?state.courses.filter(c=>enrolled(c.id)):t==='featured'?state.courses.filter(c=>c.price>0):state.courses.filter(c=>c.price==0);F={q:'',g:'الكل'};PT={base:c=>L.includes(c),card:cardC};o=`<div class="tabs">${[['mine','كورساتي الحالية'],['featured','كورساتنا المقترحة'],['platform','كورسات المنصة المجانية']].map(x=>`<a class="${t==x[0]?'on':''}" href="#/courses/${x[0]}">${x[1]}</a>`).join('')}</div>${fbar()}<div class="grid" id="cg">${L.map(cardC).join('')||'<div class="card">لا توجد كورسات هنا</div>'}</div>`}
else if(r==='course'){const c=state.courses.find(x=>x.id===a);if(!c||!enrolled(a)){location.hash='#/courses/platform';return}const ls=state.lessons[c.id]||[];o=`<h1>${esc(c.title)}</h1><div class="card">${ls.map(l=>{const k=unlock(l),p=state.progress[l.id],bs=best(l.id);return `<div class="ls"><div><b>${esc(l.title)}</b><div class="mu">${p?.is_done?'✅ مكتملة':k.ok?'متاحة':'🔒 '+k.why}${bs?' · أفضل درجة '+bs+'%':''}</div></div><div class="row"><button class="btn s" ${k.ok?'':'disabled'} onclick="viewLesson('${l.id}')">مشاهدة</button><button class="btn s m" ${p?.is_done?'':'disabled'} onclick="examStart('${l.id}')">الواجب</button></div></div>`}).join('')}</div>`}
else if(r==='class'){const l=allLessons().find(x=>x.id===a);if(!l||!state.curMedia){viewLesson(a);return}const c=state.courses.find(x=>x.id===l.course_id),ls=state.lessons[c.id]||[],yt=ytid(state.curMedia.video_url),mp=/\.(mp4|webm|ogg)(\?|$)/i.test(state.curMedia.video_url||''),vs='position:absolute;inset:0;width:100%;height:100%;border:0;background:#000';o=`<div class="row sp"><a href="#/course/${l.course_id}" class="btn s ot">← رجوع للكورس</a><span class="mu">${esc(c.title)}</span></div><h1 style="margin-top:10px">${esc(l.title)}</h1><div class="cls"><div><div class="pl" oncontextmenu="return false"><div class="wm" id="wm">${esc(u.name)} | ${u.phone} | ${u.student_code}</div>${yt?`<iframe src="https://www.youtube-nocookie.com/embed/${yt}?rel=0&modestbranding=1" allowfullscreen style="${vs}"></iframe>`:mp?`<video src="${esc(state.curMedia.video_url)}" controls ontimeupdate="vt(this)" style="${vs}"></video>`:`<div class="row"><button class="btn" onclick="play(1)">▶ تشغيل</button><button class="btn ot" onclick="clearInterval(pl.i)">⏸</button><button class="btn m" onclick="play(15)">تسريع x15</button></div>`}</div><div class="pb" style="margin:10px 0"><i id="bar" style="width:${pl.t/(l.duration*60)*100}%"></i></div><div class="row sp"><p class="mu">المشاهدات المتبقية: ${state.curMedia.views_left}</p>${yt?'<button class="btn s" onclick="fin()">✔ أنهيت المشاهدة</button>':''}</div><div class="row sp" style="margin:12px 0">${state.curMedia.pdf_url?`<a class="btn ot" href="${esc(state.curMedia.pdf_url)}" target="_blank">📄 تحميل الملزمة PDF</a>`:''}</div><div class="card"><h3>ملاحظات مرتبطة بالدقيقة</h3><textarea id="nt" placeholder="اكتب ملاحظة..."></textarea><button class="btn s" onclick="saveNote()">حفظ عند الدقيقة الحالية</button>${state.notes.map(n=>`<p>⏱ دقيقة ${n.minute} — ${esc(n.content)}</p>`).join('')}</div></div><aside class="card lsl"><h3>${esc(c.title)}</h3>${ls.map(x=>{const k=unlock(x),p=state.progress[x.id];return `<a class="lsi ${x.id===a?'on':''} ${k.ok?'':'lk'}" href="javascript:void(0)" onclick="${k.ok?`viewLesson('${x.id}')`:`toast('${esc(k.why)}')`}"><span>${p?.is_done?'✅':k.ok?'▶':'🔒'}</span><span>${esc(x.title)}</span></a>`}).join('')}</aside></div>`}
else if(r==='exam'){const st=state.examStart[a],qs=state.examQs[a]||[];if(!st||!qs.length){location.hash='#/courses/mine';return}const d=state.drafts[a]||{};o=`<div class="card exh"><div class="row sp"><h2>واجب ${esc(allLessons().find(x=>x.id===a)?.title||'')}</h2><div class="tm" id="tm"></div></div><div class="pb" style="margin-top:8px"><i id="qp" style="width:0"></i></div><p class="mu" id="qc"></p><div class="qb">${qs.map((q,i)=>`<a id="qn${i}" href="javascript:document.querySelector('.q_${q.id}').scrollIntoView({behavior:'smooth',block:'center'})">${i+1}</a>`).join('')}</div></div>`+qs.map((q,i)=>`<div class="card q q_${q.id}" style="margin-top:12px"><b>${i+1}. ${qText(q.question_text)}</b>${q.type==='essay'?`<textarea oninput="essay('${a}',${q.id},this.value)">${esc(d[q.id]||'')}</textarea><label class="btn s ot">📷 ارفع صورة الإجابة<input type="file" accept="image/*" hidden onchange="essayImg('${a}',${q.id},this)"></label>`:(q.options||[]).map((x,j)=>`<button class="op ${d[q.id]===j?'on':''}" onclick="pick('${a}',${q.id},${j})">${esc(x)}</button>`).join('')}</div>`).join('')+`<button class="btn m b" style="margin-top:14px" onclick="submit('${a}')">تسليم الامتحان</button>`;setTimeout(()=>qn(a));setTimeout(()=>{const f=()=>{const left=Math.max(0,st+EXAM_MIN*60000-Date.now()),s=Math.floor(left/1000);const e=$('#tm');if(e)e.textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');if(left<=0){clearInterval(window.xt);submit(a)}};f();window.xt=setInterval(f,1000)})}
else if(r==='review'){const x=state.results.find(z=>z.id==a);if(!x){location.hash='#/account/results';return}o=`<a href="#/account/results" class="btn s ot">← النتائج</a><div class="card" style="margin:12px 0"><h2>نتيجتك: ${x.score}%</h2><p class="mu">${x.status=='pending_review'?'المقالي قيد التصحيح':'تم التصحيح'}</p></div>`}
else if(r==='notes'){o=`<h1>النوت بتاعتي</h1><div class="card">افتح أي محاضرة لإضافة ومشاهدة ملاحظاتك المرتبطة بالدقيقة.</div>`}
else if(r==='tickets'){o=`<h1>تيكيتاتي</h1><div class="card"><select id="ty"><option value="content">سؤال لمسؤول علمي</option><option value="technical">مشكلة تقنية</option><option value="payment">مشكلة في الدفع</option></select><input id="tt" placeholder="العنوان"><textarea id="tb" placeholder="اكتب سؤالك"></textarea><button class="btn" onclick="newTk()">فتح تيكيت</button></div>`+state.tickets.map(t=>`<div class="card" style="margin-top:12px"><b>${esc(t.title)}</b> <span class="tag">${t.status=='open'?'مفتوح':'تم الرد'}</span><input id="r${t.id}" placeholder="رد..."><button class="btn s" onclick="reply(${t.id},0)">إرسال</button></div>`).join('')}
else if(r==='recharge'){o=`<h1>اشحن بكود الشحن</h1><div class="card"><p class="mu">اكتب كود الشحن</p><input id="vc" placeholder="XXXXXXXXXXXX"><p class="err" id="e"></p><button class="btn b" onclick="redeem()">أكد الدفع</button></div><h2 style="margin-top:20px">سجل العمليات</h2><div class="card"><table><tr><th>النوع</th><th>المبلغ</th><th>تفاصيل</th></tr>${state.transactions.map(x=>`<tr><td>${x.type}</td><td class="${x.amount>0?'ok':''}">${x.amount}</td><td>${esc(x.note||'')}</td></tr>`).join('')||'<tr><td colspan=3>لا توجد عمليات</td></tr>'}</table></div>`}
else if(r==='account'){const s=a;const opt=[['profile','الملف الشخصي'],['results','نتائج الامتحانات'],['tx','المحفظة والعمليات'],['security','الأمان'],['faq','الأسئلة الشائعة']];let b='';if(!s||s==='profile')b=`<div class="card"><p>الاسم: ${esc(u.name)}</p><p>التليفون: ${u.phone}</p><p>كود الطالب: ${u.student_code}</p><p>ولي الأمر: ${u.parent_phone||'—'}</p><p>النقاط: ${u.points}</p><div class="row" style="margin-top:12px"><button class="btn s" onclick="editMe()">تعديل الاسم / رقم ولي الأمر</button></div></div>`;if(s==='results')b=state.results.map(x=>`<div class="li"><span>${esc(allLessons().find(l=>l.id===x.lesson_id)?.title||x.lesson_id)}</span><span><b>${x.score}%</b> ${x.status=='pending_review'?'(قيد التصحيح)':''}</span></div>`).join('')||'لسه مفيش نتائج';if(s==='tx')b=`<div class="card"><h2>${N(u.wallet)} جنيه</h2><a class="btn" href="#/recharge">شحن بكود</a></div>`;if(s==='security')b=`<div class="card"><h2>تغيير كلمة المرور</h2><input id="newPass" type="password" placeholder="كلمة المرور الجديدة"><input id="confirmPass" type="password" placeholder="تأكيد كلمة المرور"><p class="err" id="passError"></p><button class="btn b" onclick="changePassword()">حفظ</button></div><div class="card" style="margin-top:16px;border:1px solid #ef4444"><h2>حذف حسابي</h2><p class="mu">حذف نهائي لكل بياناتك ورصيدك ومينفعش الرجوع فيه.</p><button class="btn r" onclick="deleteMe()">حذف الحساب</button></div>`;if(s==='faq')b=FAQ.map(f=>`<div class="card" style="margin-bottom:10px"><b>${f[0]}</b><p class="mu">${f[1]}</p></div>`).join('');o=`<h1>حسابي</h1><div class="tabs">${opt.map(x=>`<a class="${s==x[0]?'on':''}" href="#/account/${x[0]}">${x[1]}</a>`).join('')}</div>${b}`}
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
  toast('تم رفع الصورة ✅');render();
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
const _load=loadAdminData;
loadAdminData=async function(){
  await _load();if(state.user?.role!=='admin')return;
  const all=state.adminData.students||[];
  state.adminData.pending=all.filter(s=>!s.is_approved);
  state.adminData.students=all.filter(s=>s.is_approved);
  const [c,t]=await Promise.all([MT.sb.from('courses').select('*').order('sort_order'),
    MT.sb.from('tickets').select('*, profiles(name, phone)').order('created_at',{ascending:false})]);
  state.adminData.allCourses=c.data||[];state.adminData.allTickets=t.data||[];
};
const _adminP=adminP;
adminP=function(){
  if(!['pnd','mng'].includes(AT))return _adminP();
  const pd=state.adminData.pending||[],cs=state.adminData.allCourses||[],tk=state.adminData.allTickets||[];
  ATS.find(x=>x[0]==='pnd')[1]='طلبات التسجيل'+(pd.length?` (${pd.length})`:'');
  let b='';
  if(AT==='pnd')b=`<div class="card" style="overflow:auto"><h2>طلبات التسجيل (${pd.length})</h2>${pd.length?`<table><tr><th>الاسم</th><th>التليفون</th><th>ولي الأمر</th><th>إجراءات</th></tr>${pd.map(s=>`<tr><td>${esc(s.name)}</td><td dir="ltr">${esc(s.phone)}</td><td dir="ltr">${esc(s.parent_phone||'—')}</td><td class="row"><button class="btn s" onclick="approveStudent('${s.id}')">✅ قبول</button><button class="btn s r" onclick="rejectStudent('${s.id}')">❌ رفض وحذف</button></td></tr>`).join('')}</table>`:'<p class="mu">لا توجد طلبات جديدة</p>'}</div>`;
  if(AT==='mng')b=`<div class="card" style="overflow:auto"><h2>إدارة الكورسات</h2><table><tr><th>الكورس</th><th>السعر</th><th>الحالة</th><th>إجراءات</th></tr>${cs.map(c=>`<tr><td>${esc(c.title)}</td><td>${c.price>0?N(c.price)+' ج':'مجاني'}</td><td>${c.is_hidden?'⛔ ملغي':'✅ شغال'}</td><td class="row"><button class="btn s" onclick="courseSetPrice('${c.id}')">السعر</button><button class="btn s ot" onclick="courseHide('${c.id}',${!c.is_hidden})">${c.is_hidden?'إظهار':'إلغاء'}</button><button class="btn s r" onclick="courseDelete('${c.id}','${esc(c.title).replace(/'/g,'')}')">حذف</button></td></tr>`).join('')||'<tr><td colspan="4">لا توجد كورسات</td></tr>'}</table></div>`;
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
  const nav=A?ATS.map(x=>link('javascript:void(0)',AT===x[0],AI[x[0]],x[1],`onclick="AT='${x[0]}';again()"`)).join('')+link('#/home',0,'home','الموقع')
    :[['home','home','الرئيسية'],['courses/mine','book','كورساتي'],['notes','note','ملاحظاتي'],['tickets','chat','الدعم'],['account','user','حسابي']].map(n=>link('#/'+n[0],act===n[0].split('/')[0],n[1],n[2])).join('')+(u.role==='admin'?link('#/admin',0,'gear','الإدارة'):'');
  return `<div class="top"><a href="#/home" class="logo">${LG}<span>${SITE_NAME}</span></a><div class="row">${A?'':`<a href="#/recharge" class="wal">${N(u.wallet)} جنيه</a>`}<button class="th" onclick="theme()" aria-label="الوضع الليلي">◐</button><button class="btn s ot" onclick="logout()">خروج</button></div></div><div class="lay ${A?'adm':''}"><nav class="side">${nav}</nav><main>${h}</main></div>${A?'':FOOT()}`;
}
function cover(c){const h=c.hue||170;return `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice"><rect width="320" height="180" fill="hsl(${h},45%,24%)"/><circle cx="40" cy="190" r="120" fill="hsl(${h},50%,32%)"/><rect y="164" width="320" height="6" fill="#E3A72F"/><text x="160" y="100" font-size="26" font-weight="700" fill="#fff" text-anchor="middle">${esc(String(c.title||'').slice(0,24))}</text></svg>`}
function mainTab(){
  const d=state.adminData,st=d.students||[],open=(d.allTickets||[]).filter(t=>t.status!=='closed').length;
  return `<div class="stats">${[['user','الطلاب',st.length],['check','طلبات جديدة',(d.pending||[]).length],['edit','مقالي للتصحيح',(d.essays||[]).length],['chat','تيكيتات مفتوحة',open]].map(x=>`<div class="card st">${I(x[0])}<div><span class="mu">${x[1]}</span><h2>${x[2]}</h2></div></div>`).join('')}</div>
<div class="card"><h2>توليد أكواد الشحن</h2><div class="row"><label>العدد<input id="vn" type="number" value="50"></label><label>القيمة<input id="vv" type="number" value="100"></label><label>اسم الدفعة<input id="vb"></label><button class="btn" onclick="gen()">توليد وتحميل الملف</button></div></div>
<div class="card scroll"><h2>متابعة أولياء الأمور</h2><table><tr><th>الطالب</th><th>النقاط</th><th></th></tr>${st.map(s=>`<tr><td>${esc(s.name)}</td><td>${s.points}</td><td><a class="btn s ot" target="_blank" href="${waLink(s.parent_phone,parentMsg(s))}">واتساب</a></td></tr>`).join('')}</table></div>`;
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
    const r=await MT.openLesson(lid);if(!r.ok)return back(r.msg);
    state.curMedia=r.data;const n=await MT.notes(lid);state.notes=n.ok?n.data||[]:[];
    clearInterval(pl.i);pl={t:r.data.position||0,i:null,lid,lastSave:Date.now()};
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
  q$('.ic').forEach(e=>{const n=EM[e.textContent.trim()];if(n)e.innerHTML=I(n)});
};
const thread=id=>(state.ticketMsgs[id]||[]).map(m=>`<div class="msg ${m.sender_role==='admin'?'a':''}">${m.sender_role==='admin'?'الدعم':'الطالب'}: ${esc(m.body)}</div>`).join('');
const msgs=list=>Promise.all(list.map(async t=>{const r=await MT.ticketMessages(t.id);if(r.ok)state.ticketMsgs[t.id]=r.data}));
const _sync=syncAll;
syncAll=async function(s){await _sync(true);if(state.user)await msgs(state.tickets);if(!s)render()};

/* تحديث تلقائي */
const sig=()=>JSON.stringify([state.courses,state.lessons,state.enrollments,state.results,state.tickets,state.ticketMsgs,state.adminData]);
let syncing=0;
async function live(){
  const busy=()=>['class','exam','login','register'].includes(H()[0])||$('.mdl')||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)||[...q$('#app input:not([type=search]),#app textarea')].some(e=>e.value!==e.defaultValue);
  if(syncing||document.hidden||busy())return;syncing=1;
  try{const b=sig();await syncAll(true);await loadAdminData();if(sig()!==b&&!busy()){const y=scrollY;render();scrollTo(0,y)}}finally{syncing=0}
}
setInterval(live,20000);document.addEventListener('visibilitychange',live);

/* الأكواد وتعديل الطالب */
async function gen(){
  const n=Math.min(1000,+$('#vn').value||10),v=+$('#vv').value||100,b=$('#vb').value||'دفعة';
  const r=await MT.sb.rpc('admin_generate_vouchers',{p_count:n,p_value:v,p_batch_name:b});
  if(bad(r))return alertM('التوليد فشل',bad(r));
  let list=Array.isArray(r.data)?r.data:r.data?.codes||r.data?.data;
  if(!list&&r.data?.batch_id)list=(await MT.admin.vouchers(r.data.batch_id)).data;
  if(!list?.length)return alertM('مفيش أكواد رجعت',JSON.stringify(r.data));
  dl('\uFEFFCode,Batch,Value\n'+list.map(c=>`${c.code||c},${b},${v}`).join('\n'),`vouchers_${b}.csv`);toast('تم توليد '+list.length+' كود');
};
async function studentForm(s){const o=await form('تعديل البيانات',[['name','الاسم',s.name],['parent_phone','رقم ولي الأمر',s.parent_phone]]);if(!o)return;if(!o.name||!PH.test(o.parent_phone))return toast('راجع الاسم ورقم ولي الأمر');return o}
async function editStudent(id){const s=stu(id),o=s&&await studentForm(s);if(!o)return;const r=await MT.sb.rpc('admin_update_student',{p_user:id,p_name:o.name,p_parent:o.parent_phone});if(bad(r))return alertM('فشل التعديل',bad(r));toast('تم ✅');await loadAdminData();render()};
async function editMe(){const o=await studentForm(state.user);if(!o)return;const r=await MT.sb.from('profiles').update(o).eq('id',state.user.id).select().single();if(r.error)return alertM('فشل التعديل',r.error.message);state.user=r.data;toast('تم الحفظ ✅');render()};

/* الأدمن */
let AC='',EL='',QS=[],RES=[],PQ={};
ATS.splice(0,ATS.length,['main','نظرة عامة'],['pnd','طلبات التسجيل'],['stu','الطلاب'],['crs','إضافة كورس'],['mng','الكورسات'],['cnt','الحصص'],['qs','الامتحانات'],['gr','الدرجات'],['tk','الدعم'],['cp','الكوبونات']);
const _load2=loadAdminData;
loadAdminData=async function(){
  await _load2();if(state.user?.role!=='admin')return;
  const r=await MT.sb.from('exam_results').select('*, profiles(name)').order('created_at',{ascending:false}).limit(200);RES=r.data||[];
  for(const x of RES.filter(x=>x.status==='pending_review'))PQ[x.lesson_id]=(await MT.admin.questions(x.lesson_id)).data||[];
  if(AC)state.lessons[AC]=(await MT.lessons(AC)).data||[];
  if(EL)QS=(await MT.admin.questions(EL)).data||[];
  await msgs(state.adminData.allTickets||[]);
};
const again=async()=>{await loadAdminData();render()};
const opts=(a,sel)=>'<option value="">اختار…</option>'+a.map(x=>`<option value="${x.id}" ${x.id===sel?'selected':''}>${esc(x.title)}</option>`).join('');
async function lessonForm(id){
  const l=(state.lessons[AC]||[]).find(x=>x.id===id);
  const m=id?(await MT.sb.from('lesson_media').select('*').eq('lesson_id',id).maybeSingle()).data:null;
  const o=await form(id?'تعديل الحصة':'حصة جديدة',[['title','العنوان',l?.title],['v','رابط الفيديو',m?.video_url],['p','رابط الملزمة',m?.pdf_url]]);
  if(!o?.title)return;
  const ls=state.lessons[AC]||[],prev=ls[ls.length-1],lid=id||'l'+Date.now();
  const r=id?await MT.sb.from('lessons').update({title:o.title}).eq('id',id):await MT.sb.from('lessons').insert({id:lid,course_id:AC,title:o.title,duration:120,pre_lesson_id:prev?.id||null,min_score:prev?PASS:0,sort_order:(prev?.sort_order||0)+1});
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
  if(AT==='qs')b=`<div class="card"><h2>بناء امتحان</h2><select onchange="EL=this.value;again()">${opts(allLessons(),EL)}</select><p class="mu">سطر فاضي بين كل سؤال. الاختيارات تحت السؤال، وقبل الصح *. سؤال من غير اختيارات = مقالي.</p><textarea id="bulk" rows="10" placeholder="إعراب كلمة «العلمُ» في: العلمُ نورٌ&#10;*مبتدأ&#10;خبر&#10;&#10;اشرح التشبيه البليغ مع مثال"></textarea><label>أو ارفع ورقة امتحان مقالي (صورة)</label><input id="paper" type="file" accept="image/*"><button class="btn m" onclick="saveExam()">حفظ الامتحان</button>${QS.map((x,i)=>`<div class="li"><span>${i+1}. ${qText(x.question_text)}</span><button class="btn s r" onclick="qDel(${x.id})">مسح</button></div>`).join('')}</div>`;
  if(AT==='gr')b=RES.filter(r=>r.status==='pending_review').map(r=>`<div class="card"><h3>${esc(r.profiles?.name)} — ${title(r.lesson_id)}</h3>${(PQ[r.lesson_id]||[]).filter(x=>x.type==='essay').map(x=>`<p>${qText(x.question_text)} (${x.points} درجة)</p><div class="msg">${qText(r.answers?.[x.id]||'لم يجب')}</div>`).join('')}<input id="g${r.id}" type="number" placeholder="درجة المقالي"><button class="btn" onclick="grade(${r.id})">اعتماد</button></div>`).join('')+`<div class="card" style="overflow:auto"><h2>درجات الطلاب</h2><table><tr><th>الطالب</th><th>الحصة</th><th>الدرجة</th></tr>${RES.map(r=>`<tr><td>${esc(r.profiles?.name)}</td><td>${title(r.lesson_id)}</td><td>${r.status==='graded'?r.score+'%':'قيد التصحيح'}</td></tr>`).join('')}</table></div>`;
  if(AT==='tk')b=(state.adminData.allTickets||[]).map(t=>`<div class="card"><b>${esc(t.title)}</b> — ${esc(t.profiles?.name)} (${t.status})${thread(t.id)}<input id="r${t.id}" placeholder="رد الدعم"><div class="row"><button class="btn s" onclick="reply(${t.id},1)">رد</button><button class="btn s ot" onclick="tkClose(${t.id})">إغلاق</button><button class="btn s r" onclick="ticketDelete(${t.id})">حذف</button></div></div>`).join('')||'<div class="card">لا توجد تيكيتات</div>';
  return `<h1>لوحة الأدمن</h1><div class="tabs">${ATS.map(x=>`<a class="${AT==x[0]?'on':''}" href="javascript:void(0)" onclick="AT='${x[0]}';again()">${x[1]}</a>`).join('')}</div>${b}`;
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
${table('المشاهدة',pr.data.map(p=>[ln(p.lesson_id),p.views_used+' مشاهدة',p.is_done?'خلصها':'لسه']))}
${table('عمليات الرصيد',tx.data.map(t=>[esc(t.note||t.type),N(t.amount),new Date(t.created_at).toLocaleDateString('ar-EG')]))}
<div class="row" style="margin-top:14px">${[['chg','شحن'],['ded','خصم'],[s.is_banned?'unban':'ban',s.is_banned?'فك الحظر':'حظر']].map(([a,t])=>`<button class="btn s" data-a="${a}">${t}</button>`).join('')}<button class="btn s ot" data-a="edit">تعديل</button><button class="btn s r" data-a="del">حذف الحساب</button><button class="btn s ot" data-a="x">إغلاق</button></div></div>`;
  document.body.append(m);
  m.querySelector('select+button').onclick=async()=>{const c=m.querySelector('select').value;if(!c)return;const r=await MT.admin.enroll(id,c);if(!r.ok)return toast(r.msg);m.remove();toast('تم الاشتراك ✅');studentFile(id)};
  m.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=b.dataset.a;m.remove();if(a==='edit')editStudent(id);else if(a==='del')deleteStudent(id);else if(a!=='x')adm(a,id)});
}
/* === 1. النصوص + صفحة الدخول + أكواد PDF === */
FAQ.splice(0, FAQ.length,
  ['هل الحساب مربوط بجهاز واحد؟', 'أيوه لحماية المحتوى، وتقدر تطلب Reset من الدعم.'],
  ['إزاي أشحن المحفظة؟', 'من كود الشحن اللي في الكارت.'],
  ['هل ولي الأمر بيتابع؟', 'أيوه، تقارير الغياب والنتائج بتتبعت على الواتساب.'],
  ['ينفع أرجع للمحاضرة؟', 'أيوه، بتكمل من آخر دقيقة وقفت عندها.']
);

const _landFinal = landing;
landing = function() {
  return _landFinal()
    .replace('· هدية 300 جنيه للمسجلين الجدد 🎁', '· تعلم بذكاء وتفوق في دراستك 🎓')
    .replace('سجل دلوقتي واستلم 300 جنيه هدية 🎁', 'سجل دلوقتي وابدأ رحلة التفوق 🎓');
};

const _authFinal = authP;
authP = function(m) {
  return _authFinal(m).replace(
    `${SITE_NAME}<br><small style="font-size:20px">جاهز للمذاكرة؟</small>`,
    `<div style="padding:20px"><div style="font-size:48px;margin-bottom:10px">🎓</div><div>${SITE_NAME}</div><p style="font-size:16px;font-weight:normal;opacity:.85;margin-top:10px;line-height:1.6">منصتك التعليمية المتكاملة: محاضرات منظمة، امتحانات إلكترونية، ومتابعة مستمرة.</p></div>`
  );
};

const _shFinal = shell;
shell = function(h, act, u) {
  return _shFinal(h, act, u).replace(/<a href="#\/notes"[^>]*>.*?<\/a>/g, '');
};

gen = async function() {
  const n = Math.min(1000, +$('#vn').value || 10), v = +$('#vv').value || 100, b = $('#vb').value || 'دفعة';
  const r = await MT.sb.rpc('admin_generate_vouchers', { p_count: n, p_value: v, p_batch_name: b });
  if (bad(r)) return alertM('التوليد فشل', bad(r));
  let list = Array.isArray(r.data) ? r.data : r.data?.codes || r.data?.data;
  if (!list && r.data?.batch_id) list = (await MT.admin.vouchers(r.data.batch_id)).data;
  if (!list?.length) return alertM('مفيش أكواد رجعت', JSON.stringify(r.data));

  const w = window.open('', '_blank');
  if (!w) return alertM('تنبيه', 'اسمح للمتصفح بفتح النوافذ المنبثقة لطباعة الكروت PDF');
  const cards = list.map(c => `<div class="vc-card"><div class="vc-top">${SITE_NAME}</div><div class="vc-val">كارت شحن: <b>${v} جنيه</b></div><div class="vc-code">${c.code || c}</div><div class="vc-foot">دفعة: ${esc(b)}</div></div>`).join('');
  w.document.write(`<html dir="rtl"><head><title>أكواد_${esc(b)}</title><style>body{font-family:Tahoma,sans-serif;display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:15px}.vc-card{border:2px dashed #0F3D3E;border-radius:10px;padding:12px;text-align:center;page-break-inside:avoid}.vc-top{font-weight:800;color:#0F3D3E;font-size:15px;border-bottom:1px solid #eee;padding-bottom:4px}.vc-val{margin:8px 0;font-size:13px}.vc-code{background:#f0f6f6;border:1px solid #0F766E;color:#0F3D3E;padding:6px;font-family:monospace;font-size:16px;font-weight:bold;letter-spacing:2px;border-radius:6px}.vc-foot{font-size:10px;color:#777;margin-top:6px}</style></head><body>${cards}<script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`);
  w.document.close();
  toast('تم توليد ' + list.length + ' كود وجاهز للطباعة PDF ✅');
};
/* === 2. دوال الأدمن المساعدة === */
async function resetStudentDevice(uid) {
  if (!await modal({ t: 'فك ارتباط الجهاز', m: 'هيتم السماح للطالب بالدخول من موبايل جديد. متأكد؟', y: 'فك الارتباط' })) return;
  const r = await MT.sb.from('profiles').update({ device_id: null }).eq('id', uid);
  if (r.error) return toast('فشل فك الجهاز: ' + r.error.message);
  toast('تم فك ارتباط الجهاز بنجاح ✅');
}

mainTab = function() {
  const d = state.adminData, st = d.students || new Array(), open = (d.allTickets || new Array()).filter(t => t.status !== 'closed').length;
  return `<div class="stats">${[['user', 'الطلاب', st.length], ['check', 'طلبات جديدة', (d.pending || new Array()).length], ['edit', 'مقالي للتصحيح', (d.essays || new Array()).length], ['chat', 'تيكيتات مفتوحة', open]].map(x => `<div class="card st">${I(x[0])}<div><span class="mu">${x[1]}</span><h2>${x[2]}</h2></div></div>`).join('')}</div>
  <div class="card"><h2>توليد أكواد الشحن (PDF جاهز للطباعة)</h2><div class="row"><label>العدد<input id="vn" type="number" value="50"></label><label>القيمة<input id="vv" type="number" value="100"></label><label>اسم الدفعة<input id="vb" placeholder="دفعة الشهر"></label><button class="btn" onclick="gen()">توليد وطباعة PDF</button></div></div>`;
};

async function saveVisualQuestion() {
  if (!EL) return toast('اختار الحصة الأول من القائمة فوق');
  const qTxt = $('#vq_text').value.trim(), qType = $('#vq_type').value, qPts = +$('#vq_pts').value || 1, f = $('#vq_img')?.files[0];
  if (!qTxt && !f) return toast('اكتب نص السؤال أو ارفع صورة');
  let finalTxt = qTxt;
  if (f) {
    toast('جاري رفع صورة السؤال...');
    const up = await uploadMedia(f, 'questions');
    if (!up.ok) return toast(up.msg);
    finalTxt = `${qTxt} [img]${up.url}[/img]`.trim();
  }
  const q = { lesson_id: EL, question_text: finalTxt, type: qType, points: qPts, sort_order: QS.length + 1 };
  if (qType === 'mcq') {
    const optsList = [0, 1, 2, 3].map(i => $('#vq_o' + i).value.trim()).filter(x => x !== '');
    const corrEl = document.querySelector('input[name="vq_corr"]:checked');
    if (optsList.length < 2) return toast('اكتب اختيارين على الأقل');
    if (!corrEl) return toast('علم على الإجابة الصحيحة الأول ✅');
    const corrIdx = +corrEl.value;
    if (!$('#vq_o' + corrIdx).value.trim()) return toast('الإجابة الصحيحة اللي اخترتها فاضية!');
    q.options = optsList;
    q.correct_answer = corrIdx;
  }
  const r = await MT.sb.from('questions').insert(q);
  if (r.error) return alertM('فشل حفظ السؤال', r.error.message);
  $('#vq_text').value = '';
  if ($('#vq_img')) $('#vq_img').value = '';
  [0, 1, 2, 3].forEach(i => { if ($('#vq_o' + i)) $('#vq_o' + i).value = ''; });
  document.querySelectorAll('input[name="vq_corr"]').forEach(rb => rb.checked = false);
  toast('تم إضافة السؤال بنجاح ✅');
  again();
}

function previewExamAdmin() {
  if (!EL || !QS.length) return toast('اختار حصة فيها أسئلة الأول');
  state.examQs[EL] = QS;
  state.examStart[EL] = Date.now();
  location.hash = '#/exam/' + EL;
}

addLesson = async function() {
  const cid = $('#xc').value, t = $('#xlt').value.trim(), dur = +$('#xld')?.value || 60;
  let v = $('#xlv').value.trim(); const f = $('#xlf').value.trim(); const fl = $('#xlfile')?.files[0];
  if (fl) { toast('جاري رفع الفيديو...'); const up = await uploadMedia(fl, 'videos', p => { const b = $('#upbar'); if (b) b.style.width = p + '%' }); if (!up.ok) return toast(up.msg); v = up.url }
  if (!cid || !t) return toast('اختار الكورس واكتب عنوان المحاضرة');
  const ls = state.lessons[cid] || new Array(), pv = ls[ls.length - 1], lid = 'l' + Date.now();
  const r = await MT.admin.saveLesson({ id: lid, course_id: cid, title: 'المحاضرة ' + (ls.length + 1) + ': ' + t, duration: dur, pre_lesson_id: pv ? pv.id : null, min_score: pv ? PASS : 0, sort_order: ls.length + 1 });
  if (!r.ok) return toast(r.msg);
  await MT.admin.saveMedia({ lesson_id: lid, video_url: v || null, pdf_url: f || null });
  toast('تمت إضافة المحاضرة ✅'); await syncAll();
};

const _sfFinal = studentFile;
studentFile = async function(id) {
  await _sfFinal(id);
  setTimeout(() => {
    const mb = document.querySelector('.mdl .mb.wide');
    if (!mb) return;
    mb.querySelectorAll('td').forEach(td => { if (td.textContent.includes('مشاهدة')) td.textContent = 'متاح'; });
    const btnRow = mb.querySelector('.row:last-child');
    if (btnRow && !btnRow.querySelector('.rst-dev')) {
      const b = document.createElement('button');
      b.className = 'btn s ot rst-dev';
      b.textContent = '📱 فك الجهاز';
      b.onclick = () => { document.querySelector('.mdl')?.remove(); resetStudentDevice(id); };
      btnRow.insertBefore(b, btnRow.firstChild);
    }
  }, 150);
};
/* === 3. شاشات لوحة الأدمن === */
const _adFinal = adminP;
adminP = function() {
  const st = state.adminData.students || new Array();
  if (AT === 'stu') {
    const b = `<div class="card" style="overflow:auto"><div class="row sp"><h2>الطلاب (${st.length})</h2><input placeholder="🔍 ابحث بالاسم أو الرقم أو الكود..." style="max-width:280px" oninput="const q=this.value.trim();document.querySelectorAll('#stuTbl tr.sr').forEach(tr=>tr.style.display=tr.textContent.includes(q)?'':'none')"></div><table id="stuTbl"><tr><th>الاسم</th><th>التليفون / الكود</th><th>الرصيد</th><th>إجراءات</th></tr>${st.map(s => `<tr class="sr"><td>${esc(s.name)}${s.is_banned ? ' 🚫' : ''}</td><td>${s.phone}<br><span class="mu">${s.student_code}</span></td><td>${s.wallet}</td><td class="row"><button class="btn s m" onclick="studentFile('${s.id}')">ملف الطالب</button><a class="btn s ot" target="_blank" href="${waLink(s.parent_phone, parentMsg(s))}">واتساب ولي الأمر</a><button class="btn s" onclick="adm('chg','${s.id}')">شحن</button><button class="btn s ${s.is_banned ? '' : 'r'}" onclick="adm('${s.is_banned ? 'unban' : 'ban'}','${s.id}')">${s.is_banned ? 'فك الحظر' : 'حظر'}</button><button class="btn s r" onclick="deleteStudent('${s.id}')">حذف</button></td></tr>`).join('')}</table></div>`;
    return `<h1>لوحة الأدمن</h1><div class="tabs">${ATS.map(x => `<a class="${AT == x[0] ? 'on' : ''}" href="javascript:void(0)" onclick="AT='${x[0]}';again()">${x[1]}</a>`).join('')}</div>${b}`;
  }
  if (AT === 'crs') {
    const b = `<div class="card"><h2>إضافة كورس جديد</h2><div class="row"><input id="xt" placeholder="اسم الكورس" style="flex:2"><select id="xg" style="flex:1"><option>أولى ثانوي</option><option>تانية ثانوي</option><option selected>تالتة ثانوي</option></select><input id="xp" type="number" placeholder="السعر" style="width:110px"><select id="xy" style="width:120px"><option value="paid">مدفوع</option><option value="free">مجاني</option><option value="pack">باقة</option></select><input id="xi" placeholder="📘" style="width:70px"></div><input id="xd" placeholder="وصف مختصر للكورس"><button class="btn m" onclick="addCourse()">إضافة الكورس</button></div>
    <div class="card" style="margin-top:16px"><h2>إضافة محاضرة لكورس</h2><label>الكورس</label><select id="xc">${state.courses.map(c => `<option value="${c.id}">${esc(c.title)}</option>`).join('')}</select><input id="xlt" placeholder="عنوان المحاضرة"><input id="xld" type="number" placeholder="مدة الفيديو بالدقائق (مثلاً 45)"><input id="xlv" dir="ltr" placeholder="رابط الفيديو: YouTube أو MP4"><label>أو ارفع الفيديو من الجهاز</label><input id="xlfile" type="file" accept="video/mp4,video/webm"><div class="pb"><i id="upbar" style="width:0"></i></div><input id="xlf" dir="ltr" placeholder="رابط ملزمة PDF"><button class="btn m" onclick="addLesson()">إضافة المحاضرة</button></div>`;
    return `<h1>لوحة الأدمن</h1><div class="tabs">${ATS.map(x => `<a class="${AT == x[0] ? 'on' : ''}" href="javascript:void(0)" onclick="AT='${x[0]}';again()">${x[1]}</a>`).join('')}</div>${b}`;
  }
  if (AT === 'qs') {
    const b = `<div class="card"><div class="row sp"><h2>إدارة الامتحانات والواجبات</h2>${EL && QS.length ? `<button class="btn s m" onclick="previewExamAdmin()">👁 معاينة الامتحان كطالب</button>` : ''}</div>
      <label>1. اختر الحصة التابع لها الامتحان:</label><select onchange="EL=this.value;again()">${opts(allLessons(), EL)}</select>
      ${EL ? `<div style="background:var(--bg);padding:16px;border-radius:12px;margin-top:12px;border:1px solid var(--bd)">
        <h3>+ إضافة سؤال جديد (${QS.length + 1})</h3>
        <div class="row"><div style="flex:2"><label>نوع السؤال</label><select id="vq_type" onchange="document.getElementById('mcq_box').style.display=this.value==='mcq'?'block':'none'"><option value="mcq">اختيار من متعدد (MCQ)</option><option value="essay">سؤال مقالي</option></select></div><div style="flex:1"><label>درجة السؤال</label><input id="vq_pts" type="number" value="1" min="1"></div></div>
        <label>نص السؤال</label><textarea id="vq_text" rows="2" placeholder="اكتب السؤال هنا..."></textarea>
        <label class="btn s ot" style="margin-bottom:10px">📷 إرفاق صورة مع السؤال (اختياري) <input id="vq_img" type="file" accept="image/*" hidden></label>
        <div id="mcq_box"><label style="display:block;margin-bottom:6px">الاختيارات (علم على الدائرة بجانب الإجابة الصح):</label>
          ${[0, 1, 2, 3].map(i => `<div class="row" style="margin-bottom:6px;flex-wrap:nowrap"><input type="radio" name="vq_corr" value="${i}" style="width:20px;height:20px;margin:0;cursor:pointer"><input id="vq_o${i}" placeholder="الاختيار ${['أ', 'ب', 'ج', 'د'][i]} ${i > 1 ? '(اختياري)' : ''}" style="margin:0;flex:1"></div>`).join('')}
        </div>
        <button class="btn b" style="margin-top:12px" onclick="saveVisualQuestion()">حفظ السؤال في الامتحان ✅</button>
      </div>
      <h3 style="margin-top:20px">أسئلة الامتحان الحالية (${QS.length} سؤال)</h3>
      ${QS.length ? QS.map((x, i) => `<div class="card" style="margin-top:10px;background:var(--bg)"><div class="row sp"><b>${i + 1}. ${qText(x.question_text)} <span class="tag">${x.points} درجة</span></b><button class="btn s r" onclick="qDel(${x.id})">حذف</button></div>${x.type === 'mcq' && x.options ? `<div style="margin-top:8px;padding-right:15px">${x.options.map((op, j) => `<div class="${j === x.correct_answer ? 'ok' : 'mu'}" style="font-weight:${j === x.correct_answer ? 'bold' : 'normal'}">${j === x.correct_answer ? '✅' : '○'} ${esc(op)}</div>`).join('')}</div>` : '<p class="mu" style="margin-top:6px">📝 سؤال مقالي</p>'}</div>`).join('') : '<p class="mu">لا توجد أسئلة مضافة بعد.</p>'}` : '<p class="mu" style="margin-top:10px">اختر الحصة أولاً.</p>'}
    </div>`;
    return `<h1>لوحة الأدمن</h1><div class="tabs">${ATS.map(x => `<a class="${AT == x[0] ? 'on' : ''}" href="javascript:void(0)" onclick="AT='${x[0]}';again()">${x[1]}</a>`).join('')}</div>${b}`;
  }
  if (AT === 'cp') {
    const cps = state.adminData.coupons || new Array();
    const b = `<div class="card"><h2>إنشاء كوبون خصم</h2><div class="row"><input id="xcc" dir="ltr" placeholder="الكود مثل MT10" style="flex:2"><input id="xcv" type="number" placeholder="نسبة الخصم %" min="1" max="100" style="flex:1"><button class="btn m" onclick="addCp()">إنشاء</button></div></div><div class="card" style="margin-top:16px"><h2>الكوبونات المتاحة</h2><table><tr><th>الكود</th><th>الخصم</th><th>الاستخدامات</th></tr>${cps.map(c => `<tr><td><b>${esc(c.code)}</b></td><td>${c.discount_percent}%</td><td>${c.used_count || 0} / ${c.max_uses}</td></tr>`).join('') || '<tr><td colspan="3">لا توجد كوبونات</td></tr>'}</table></div>`;
    return `<h1>لوحة الأدمن</h1><div class="tabs">${ATS.map(x => `<a class="${AT == x[0] ? 'on' : ''}" href="javascript:void(0)" onclick="AT='${x[0]}';again()">${x[1]}</a>`).join('')}</div>${b}`;
  }
  return _adFinal();
};
/* === 4. شاشات الطالب (بدون أي لمس لحماية الفيديو) === */
let curQIdx = 0;
function showExamQ(lid, idx) {
  const qs = state.examQs[lid] || new Array();
  if (!qs.length) return;
  curQIdx = Math.max(0, Math.min(qs.length - 1, idx));
  document.querySelectorAll('.exam-q-box').forEach((el, i) => { el.style.display = (i === curQIdx) ? 'block' : 'none'; });
  document.querySelectorAll('.qb a').forEach((a, i) => { a.classList.toggle('cur-q', i === curQIdx); });
  const prevB = $('#exPrev');
  if (prevB) prevB.disabled = (curQIdx === 0);
}

const _rnFinal = render;
render = function() {
  const [r, a] = H(), u = me();

  if (u && r === 'course') {
    const c = state.courses.find(x => x.id === a);
    if (!c || !enrolled(a)) { location.hash = '#/courses/platform'; return }
    const ls = state.lessons[c.id] || new Array();
    const o = `<div class="row sp" style="margin-bottom:16px"><a href="#/courses/mine" class="btn s ot">← رجوع لكورساتي</a><span class="tag">${esc(c.grade)}</span></div>
    <h1>${esc(c.title)}</h1><p class="mu" style="margin-bottom:20px">${esc(c.description || '')}</p>
    <div class="acc-list">${ls.map((l, idx) => {
      const k = unlock(l), p = state.progress[l.id], bs = best(l.id);
      return `<details class="acc-item" ${idx === 0 && k.ok ? 'open' : ''}>
        <summary class="acc-head"><div class="row"><span class="acc-ic">${p?.is_done ? '✅' : k.ok ? '📂' : '🔒'}</span><div><b>${esc(l.title)}</b><div class="mu" style="font-size:13px">${p?.is_done ? 'مكتملة' : k.ok ? 'متاحة الآن' : k.why}</div></div></div><span class="acc-arr">▼</span></summary>
        <div class="acc-body">${k.ok ? `
          <div class="acc-row"><span>🎬 فيديو الشرح والمذكرة</span><button class="btn s" onclick="viewLesson('${l.id}')">دخول المحاضرة ▶</button></div>
          <div class="acc-row"><span>📝 واجب / امتحان الحصة ${bs ? `<b class="ok">(أفضل درجة: ${bs}%)</b>` : ''}</span><button class="btn s m" ${p?.is_done ? '' : 'disabled'} onclick="examStart('${l.id}')">${p?.is_done ? 'ابدأ الواجب' : 'شاهد الفيديو أولاً 🔒'}</button></div>
        ` : `<p class="mu" style="padding:10px">🔒 ${esc(k.why)}</p>`}</div>
      </details>`;
    }).join('')}</div>`;
    $('#app').innerHTML = shell(o, r, u);
    return;
  }

  if (u && r === 'exam') {
    const st = state.examStart[a], qs = state.examQs[a] || new Array();
    if (!st || !qs.length) { location.hash = '#/courses/mine'; return }
    const d = state.drafts[a] || {};
    const o = `<div class="card exh" style="position:sticky;top:72px;z-index:15">
      <div class="row sp"><h2>واجب ${esc(allLessons().find(x => x.id === a)?.title || '')}</h2><div class="tm" id="tm" style="color:var(--t)"></div></div>
      <div class="pb" style="margin:8px 0"><i id="qp" style="width:0"></i></div>
      <div class="row sp"><p class="mu" id="qc"></p><span class="mu">اضغط على رقم السؤال للتنقل</span></div>
      <div class="qb" style="margin-top:8px">${qs.map((q, i) => `<a id="qn${i}" href="javascript:void(0)" onclick="showExamQ('${a}',${i})">${i + 1}</a>`).join('')}</div>
    </div>
    ${qs.map((q, i) => `<div class="card q q_${q.id} exam-q-box" style="margin-top:14px;display:${i === 0 ? 'block' : 'none'}">
      <div class="row sp" style="margin-bottom:10px"><span class="tag">سؤال ${i + 1} من ${qs.length}</span><span class="mu">${q.points || 1} درجة</span></div>
      <h3 style="margin-bottom:14px">${qText(q.question_text)}</h3>
      ${q.type === 'essay'
        ? `<textarea rows="4" placeholder="اكتب إجابتك هنا..." oninput="essay('${a}',${q.id},this.value)">${esc(d[q.id] || '')}</textarea><label class="btn s ot">📷 ارفع صورة الإجابة<input type="file" accept="image/*" hidden onchange="essayImg('${a}',${q.id},this)"></label>`
        : (q.options || new Array()).map((x, j) => `<button class="op ${d[q.id] === j ? 'on' : ''}" onclick="pick('${a}',${q.id},${j})"><b>${['أ', 'ب', 'ج', 'د'][j] || (j + 1)} -</b> ${esc(x)}</button>`).join('')
      }
    </div>`).join('')}
    <div class="card row sp" style="margin-top:14px">
      <button id="exPrev" class="btn ot" onclick="showExamQ('${a}',curQIdx-1)">➡ السؤال السابق</button>
      <div class="row">
        <button id="exNext" class="btn" onclick="showExamQ('${a}',curQIdx+1)">السؤال التالي ⬅</button>
        <button id="exSub" class="btn m" onclick="if(confirm('متأكد من تسليم الامتحان؟'))submit('${a}')">تسليم الامتحان ✔</button>
      </div>
    </div>`;
    $('#app').innerHTML = shell(o, r, u);
    qn(a);
    showExamQ(a, 0);
    clearInterval(window.xt);
    const f = () => {
      const left = Math.max(0, st + 30 * 60000 - Date.now()), s = Math.floor(left / 1000);
      const e = $('#tm'); if (e) e.textContent = '⏱ ' + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
      if (left <= 0) { clearInterval(window.xt); submit(a); }
    };
    f(); window.xt = setInterval(f, 1000);
    return;
  }

  if (u && r === 'review') {
    const x = state.results.find(z => z.id == a);
    if (!x) { location.hash = '#/account/results'; return }
    const o = `<a href="#/account/results" class="btn s ot">← الرجوع للنتائج</a><div class="card" style="margin:12px 0"><h2>نتيجتك: ${x.score}%</h2><p class="mu">${x.status == 'pending_review' ? 'المقالي قيد التصحيح' : 'تم التصحيح ✅'}</p><div id="revBox" style="margin-top:16px">جاري تحميل الأسئلة...</div></div>`;
    $('#app').innerHTML = shell(o, r, u);
    MT.reviewResult(a).then(res => {
      const box = $('#revBox'); if (!box) return;
      if (!res.ok || !res.data?.questions_snapshot) { box.innerHTML = '<p class="mu">لا توجد تفاصيل متاحة.</p>'; return }
      const qs = res.data.questions_snapshot || new Array(), ans = res.data.answers || {};
      box.innerHTML = qs.map((q, i) => {
        const myAns = ans[q.id];
        if (q.type === 'essay') return `<div class="card" style="margin-bottom:10px"><b>${i + 1}. ${qText(q.question_text)}</b><p class="mu">إجابتك: ${qText(myAns || 'لم تجب')}</p></div>`;
        const isOk = myAns === q.correct_answer;
        return `<div class="card ${isOk ? 'rev-ok' : 'rev-no'}" style="margin-bottom:10px"><b>${i + 1}. ${qText(q.question_text)}</b><p style="margin-top:6px">إجابتك: <b>${myAns !== undefined ? esc(q.options[myAns]) : 'لم تجب'}</b> ${isOk ? '✅' : '❌'}</p>${!isOk ? `<p class="ok">الإجابة الصحيحة: <b>${esc(q.options[q.correct_answer])}</b></p>` : ''}</div>`;
      }).join('');
    });
    return;
  }

  if (u && r === 'notes') { location.hash = '#/home'; return }

  // تشغيل العرض الأصلي بالكامل (يحافظ على حماية الفيديو ولوجو اليوتيوب ونظام الحسابات كما هي)
  _rnFinal();

  // إخفاء سطر المشاهدات وبوكس الملاحظات فقط من تحت الفيديو
  if (r === 'class') {
    document.querySelectorAll('main p.mu').forEach(p => { if (p.textContent.includes('المشاهدات')) p.remove(); });
    document.querySelectorAll('main .card').forEach(c => { if (c.querySelector('#nt')) c.remove(); });
  }
};
/* === منع إنهاء المحاضرة في أول ثانية === */
const _tickOld = tick;
tick = function(sp) {
  const l = allLessons().find(x => x.id === pl.lid);
  if (!state.user || !l) return clearInterval(pl.i);
  // لو مدة الفيديو مش متسجلة أو أقل من دقيقة، اعتبرها 15 دقيقة مبدئياً عشان ميخلصش في ثانية
  if (!l.duration || l.duration < 1) l.duration = 15;
  _tickOld(sp);
};
/* === منع إنهاء المحاضرة في أول ثانية === */
const _tickOld = tick;
tick = function(sp) {
  const l = allLessons().find(x => x.id === pl.lid);
  if (!state.user || !l) return clearInterval(pl.i);
  // لو مدة الفيديو مش متسجلة أو أقل من دقيقة، اعتبرها 15 دقيقة مبدئياً عشان ميخلصش في ثانية
  if (!l.duration || l.duration < 1) l.duration = 15;
  _tickOld(sp);
};
/* === عرض مدة الفيديو ونسبة المشاهدة تحت المشغل بشكل شيك === */
const _rnInfo = render;
render = function() {
  _rnInfo();
  const [r, a] = H();
  if (r === 'class') {
    const l = allLessons().find(x => x.id === a);
    const pb = document.querySelector('main .pb');
    if (l && pb && !$('#vidMeta')) {
      const p = state.progress[l.id] || {};
      const dur = l.duration || 45;
      const pct = Math.min(100, Math.round((pl.t / (dur * 60)) * 100));
      pb.insertAdjacentHTML('afterend', `
        <div id="vidMeta" class="row sp" style="background:var(--c);border:1px solid var(--bd);border-radius:10px;padding:10px 14px;margin-bottom:12px;font-size:14px">
          <span>⏱ مدة الحصة: <b>${dur} دقيقة</b></span>
          <span>📊 نسبة المشاهدة: <b id="vPct">${pct}%</b></span>
          <span id="vStat" class="${p.is_done ? 'ok' : 'mu'}">${p.is_done ? '✅ مكتملة (الواجب متاح)' : '⏳ شاهد 90% لفتح الواجب'}</span>
        </div>
      `);
    }
  }
};

// تحديث النسبة لحظياً أثناء تشغيل الفيديو
const _tickMeta = tick;
tick = function(sp) {
  _tickMeta(sp);
  const l = allLessons().find(x => x.id === pl.lid);
  if (!l) return;
  const durSec = (l.duration || 45) * 60;
  const pct = Math.min(100, Math.round((pl.t / durSec) * 100));
  if ($('#vPct')) $('#vPct').textContent = pct + '%';
  if (pct >= 90 && $('#vStat')) {
    $('#vStat').className = 'ok';
    $('#vStat').textContent = '✅ مكتملة (الواجب متاح)';
  }
};
