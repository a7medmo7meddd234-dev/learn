/* =====================================================================
   app-views.js — الواجهات (الرئيسية، الطالب، الأدمن، PDF) والتشغيل النهائي
   ===================================================================== */

// ==================== 1. الهبوط والمصادقة ====================
const FAQ=[['هل الحساب مربوط بجهاز واحد؟','أيوه لحماية المحتوى، وتقدر تطلب Reset من الدعم.'],['إزاي أشحن المحفظة؟','من كود الشحن اللي في الكارت.'],['هل ولي الأمر بيتابع؟','أيوه، تقارير الغياب والنتائج بتتبعت على الواتساب.'],['ينفع أرجع للمحاضرة؟','أيوه، بتكمل من آخر دقيقة وقفت عندها.']];
const TS=[['منة الله أحمد','جبت 49/50 في النحو بعد كورس المراجعة، الشرح بسيط جداً!'],['كريم حسام','المنصة سهلة والامتحانات بالمؤقت دربتني على جو الامتحان.'],['هدى إبراهيم','الدعم بيرد بسرعة والمحاضرات واضحة جداً.'],['آدم محمود','باقة الترم وفرت عليا كتير وكل حاجة في مكان واحد.']];
const FT=[['🎬','محاضرات مسجلة','شاهد في أي وقت وكمل من آخر دقيقة'],['⏱️','امتحانات بمؤقت','واجب بعد كل محاضرة وتصحيح فوري'],['💰','محفظة وأكواد شحن','اشحن بكود وادفع بضغطة واحدة'],['👨‍👩‍👦','متابعة ولي الأمر','تقارير على الواتساب'],['🏆','نقاط ولوحة شرف','نافس زمايلك واكسب نقاط'],['🛡️','حماية المحتوى','علامة مائية وربط بجهاز واحد']];

function landing(){
  F={q:'',g:'الكل'};PT={base:()=>1,card:cardL};
  const hv=TEACHER_IMAGE
    ?`<div class="gc" style="padding:10px;text-align:center"><img src="${esc(TEACHER_IMAGE)}" alt="${esc(SITE_NAME)}" style="width:100%;max-height:420px;object-fit:cover;border-radius:12px;display:block"></div>`
    :`<div class="gc"><div class="row sp"><b>جدول مذاكرتك الأسبوع ده</b><span class="tag">مباشر</span></div>${[['السبت','نحو · إن وأخواتها',80],['الاثنين','بلاغة · التشبيه',55],['الأربعاء','أدب · العصر الأموي',30]].map(x=>`<div class="gi"><div class="row sp"><span>${x[0]} — ${x[1]}</span><b>${x[2]}%</b></div><div class="pb"><i style="width:${x[2]}%"></i></div></div>`).join('')}<div class="row sp" style="margin-top:12px"><span>🔥 7 أيام متواصلة</span><span class="ok">+120 نقطة</span></div></div>`;
  return `<div class="top"><a class="logo" href="javascript:go('top')">${LG}<span>${esc(SITE_NAME)}</span></a><nav class="lnk"><a href="javascript:go('top')">الرئيسية</a><a href="javascript:go('crs')">الكورسات</a><a href="javascript:go('mem')">المذكرات</a><a href="javascript:go('ct')">تواصل معنا</a></nav><div class="row"><button class="th" onclick="theme()" aria-label="الوضع الليلي">🌓</button><a class="btn ot s2" href="#/login">تسجيل الدخول</a><a class="btn s2" href="#/register">إنشاء حساب</a><button class="mn" onclick="dr(1)" aria-label="القائمة">☰</button></div></div><div class="dim" id="dim" onclick="dr(0)"></div><aside class="dr" id="dr"><a href="javascript:go('top')">🏠 الرئيسية</a><a href="javascript:go('crs')">📚 الكورسات</a><a href="javascript:go('mem')">📄 المذكرات</a><a href="javascript:go('ct')">💬 تواصل معنا</a><hr><a class="btn ot b" href="#/login">تسجيل الدخول</a><a class="btn b" href="#/register">إنشاء حساب</a></aside>
<div class="hero" id="top"><div><span class="tag">أهلاً بيك في ${esc(SITE_NAME)}</span><h1>${esc(HERO_TITLE)}</h1><p class="mu" style="font-size:18px">${esc(HERO_SUBTITLE)}</p><div class="row" style="margin-top:20px"><a class="btn m" href="#/register" style="font-size:18px;padding:14px 34px">اشترك دلوقتي!</a><a class="btn ot" href="#courses" onclick="document.getElementById('crs').scrollIntoView();return false" style="font-size:18px;padding:12px 28px">شوف الكورسات</a></div></div><div class="hh">${hv}<span class="fl f1">📚 +200 محاضرة</span><span class="fl f2">🏆 98% نجاح</span><span class="fl f3">⭐ 4.9 تقييم</span></div></div>
<div class="band"><div class="in2 rv">${[[5000,'+','طالب'],[200,'+','محاضرة'],[state.courses.length||13,'','كورس'],[98,'%','نسبة النجاح']].map(x=>`<div><b data-n="${x[0]}" data-s="${x[1]}">0</b>${x[2]}</div>`).join('')}</div></div>
<div class="wrap"><div class="sec"><h2 class="rv">ليه ${esc(SITE_NAME)}؟</h2><p class="mu">كل اللي محتاجه عشان تذاكر صح</p><div class="ft2">${FT.map(f=>`<div class="card hv rv"><span class="ic">${f[0]}</span><b>${f[1]}</b><p class="mu">${f[2]}</p></div>`).join('')}</div></div>
<div class="sec" id="crs"><h2 class="rv">الكورسات</h2><p class="mu">اختار كورسك وابدأ النهاردة</p>${fbar()}<div class="grid" id="cg">${state.courses.map(cardL).join('')}</div></div>
<div class="sec" id="mem"><h2 class="rv">المذكرات والملازم</h2><p class="mu">ملازم PDF مرفقة مع كل محاضرة بعد الاشتراك</p><div class="ft2">${[['📘','ملزمة النحو','قواعد وإعراب بالأمثلة'],['🎭','ملزمة البلاغة','تشبيه واستعارة وكناية'],['📜','ملزمة الأدب','عصور وشعراء ونصوص'],['📝','نماذج امتحانات','اختبر نفسك قبل اليوم الكبير']].map(f=>`<div class="card hv rv"><span class="ic">${f[0]}</span><b>${f[1]}</b><p class="mu">${f[2]}</p><a class="btn s ot" href="#/register">سجّل لتحميلها</a></div>`).join('')}</div></div>
<div class="sec"><h2 class="rv">آراء الطلاب</h2><div class="mq"><div>${[...TS,...TS].map((t,i)=>`<div class="card"><div class="row">${av(t[0],i*60)}<b>${t[0]}</b></div><p class="mu">⭐⭐⭐⭐⭐ ${t[1]}</p></div>`).join('')}</div></div></div>
<div class="sec"><h2 class="rv">لوحة الشرف</h2>${leaders()}</div>
<div class="sec"><h2 class="rv">الأسئلة الشائعة</h2>${FAQ.map(f=>`<details class="faq-item rv"><summary><span>${f[0]}</span><i aria-hidden="true"></i></summary><div class="faq-answer"><p class="mu">${f[1]}</p></div></details>`).join('')}</div>
<div class="cta rv"><h2>جاهز تبدأ؟ سجل دلوقتي وابدأ مذاكرة</h2><a class="btn" href="#/register" style="background:#fff;color:var(--m);margin-top:14px;font-size:18px;padding:14px 34px">أنشئ حسابك مجاناً</a></div></div>${FOOT()}`;
}

function forgotPasswordPage(){
  return `<div class="auth"><div>${esc(SITE_NAME)}<br><small style="font-size:20px">استعادة الحساب</small></div><div><a class="logo" href="#/login">← الرجوع لتسجيل الدخول</a><h2 style="margin-top:20px">نسيت كلمة المرور؟</h2><p class="mu">تواصل مع المدرس أو الدعم الفني على الواتساب لإعادة تعيين كلمة المرور.</p><a class="btn b" href="${esc(WHATSAPP_LINK)}" target="_blank" rel="noopener noreferrer">تواصل مع الدعم الفني</a></div></div>`;
}

const authP=m=>`<div class="auth"><div>${esc(SITE_NAME)}<br><small style="font-size:20px">جاهز للمذاكرة؟</small><p style="font:400 16px/1.8 sans-serif">📚 محاضرات مسجلة · 📝 واجبات بتتصحح · 👨‍👩‍👦 متابعة ولي الأمر</p></div><div><a class="logo" href="#/">← الرئيسية</a><h2 style="margin-top:20px">${m?'حساب جديد':'أهلاً تاني! جاهز للمذاكرة؟'}</h2>${m?`<label>الاسم ثلاثي أو رباعي بالعربي</label><input id="n"><label>الصف الدراسي</label><select id="g"><option>أولى ثانوي</option><option>تانية ثانوي</option><option selected>تالتة ثانوي</option></select><label>رقم الطالب</label><input id="p" placeholder="01XXXXXXXXX" inputmode="numeric"><label>رقم ولي الأمر</label><input id="pp" placeholder="01XXXXXXXXX" inputmode="numeric"><label>كلمة السر</label><div class="pass-wrap"><input id="w" type="password"><button type="button" class="pass-eye" onclick="togglePass('w',this)">👁</button></div><p class="err" id="e"></p><button id="regBtn" class="btn b" onclick="register()">إنشاء الحساب</button><p style="margin-top:14px">عندك حساب؟ <a href="#/login" style="color:var(--m)">سجل دخول</a></p>`:`<label>رقم الهاتف</label><input id="lp" placeholder="01XXXXXXXXX" inputmode="numeric"><label>كلمة السر</label><div class="pass-wrap"><input id="lw" type="password"><button type="button" class="pass-eye" onclick="togglePass('lw',this)">👁</button></div><p style="text-align:left;margin:2px 0 12px"><a href="#/forgot" style="color:var(--m);font-weight:700">نسيت كلمة المرور؟</a></p><p class="err" id="e"></p><button id="logBtn" class="btn b" onclick="login()">تسجيل الدخول</button><p style="margin-top:14px">مفيش حساب؟ <a href="#/register" style="color:var(--m)">أنشئ حسابك الآن!</a></p>`}</div></div>`;

// ==================== 2. الأيقونات والهيكل العام ====================
const IC={home:'M3 11 12 3l9 8M5 10v10h14V10',book:'M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM4 20a2 2 0 0 0 2 1h13',note:'M5 3h10l4 4v14H5zM9 11h6M9 15h6',chat:'M4 4h16v12H9l-5 4z',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-8 15-8 16 0',gear:'M4 7h16M4 17h16M9 4v6M15 14v6',grid:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',check:'M4 12l5 5L20 6',plus:'M12 5v14M5 12h14',play:'M7 4l13 8-13 8z',edit:'M4 20h4L19 9l-4-4L4 16z',star:'M12 3l3 6 6 1-4 4 1 7-6-3-6 3 1-7-4-4 6-1z',tag:'M3 3h8l10 10-8 8L3 11zM7 7h.01',clock:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l4 2',shield:'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z'};
const I=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const AI={main:'grid',stu:'user',crs:'plus',qs:'edit',tk:'chat',cp:'tag',set:'gear',log:'clock'};
const EM={'⭐':'star','📚':'book','🪪':'user','🎬':'play','⏱️':'clock','💰':'tag','👨‍👩‍👦':'user','🏆':'star','🛡️':'shield','📘':'book','🎭':'book','📜':'note','📝':'edit'};
const box=(t,h)=>`<section class="card ab"><h2>${t}</h2>${h}</section>`;
const none=t=>`<p class="mu">${t}</p>`;
const lt=id=>esc(allLessons().find(l=>l.id===id)?.title||id);

function shell(h,act,u){
  const A=act==='admin',link=(href,on,ic,t,extra='')=>`<a href="${href}" class="${on?'on':''}" ${extra}>${I(ic)}<span>${t}</span></a>`;
  const nav=A?ATS.map(x=>link('javascript:void(0)',AT===x[0],AI[x[0]],x[1],`onclick="tab('${x[0]}')"`)).join('')+link('#/home',0,'home','الموقع')
    :[['home','home','الرئيسية'],['courses/mine','book','كورساتي'],['recharge','tag','المحفظة'],['notifications','star','الإشعارات'],['tickets','chat','الدعم'],['account','user','حسابي']].map(n=>link('#/'+n[0],act===n[0].split('/')[0],n[1],n[2])).join('')+(u.role==='admin'?link('#/admin',0,'gear','الإدارة'):'');
  const bell=`<a href="#/notifications" class="notif-btn" aria-label="الإشعارات">🔔<span id="notifBadge" class="notif-badge" ${notifCount?'':'hidden'}>${notifCount>99?'99+':notifCount}</span></a>`;
  return `<div class="top"><a href="#/home" class="logo">${LG}<span>${esc(SITE_NAME)}</span></a><div class="row">${A?'':`<a href="#/recharge" class="wal">${N(u.wallet)} جنيه</a>`}${bell}<button class="th" onclick="theme()" aria-label="الوضع الليلي">◐</button><button class="btn s ot" onclick="logout()">خروج</button></div></div><div class="lay ${A?'adm':''}"><nav class="side">${nav}</nav><main>${h}</main></div>`;
}

// ==================== 3. دوال الإدارة والتعديل ====================
let AT='main',AC='',EL='',QS=[],RES=[],PQ={},T={};
const ATS=[['main','الرئيسية'],['stu','الطلاب'],['crs','المحتوى'],['qs','الامتحانات'],['tk','الدعم'],['cp','الأكواد'],['set','الإعدادات'],['log','السجل']];
const again=async()=>{await loadAdminData();render()};
const stu=id=>[...(state.adminData.students||[]),...(state.adminData.pending||[])].find(s=>s.id===id);
function tab(x){AT=x;render();loadAdminData(true).then(n=>{if((n||['crs','qs','tk','log'].includes(x))&&AT===x&&H()[0]==='admin'&&!$('.mdl')&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))render()})}

async function loadAdminData(lazy){
  if(state.user?.role!=='admin')return false;if(!lazy)T={};
  const D=state.adminData,q=MT.sb;
  const L={
    students:async()=>{const a=(await MT.admin.students()).data||[];D.pending=a.filter(x=>!x.is_approved);D.students=a.filter(x=>x.is_approved)},
    courses:async()=>{D.allCourses=(await q.from('courses').select('*').order('sort_order')).data||[]},
    essays:async()=>{D.essays=(await MT.admin.pendingEssays()).data||[]},
    tickets:async()=>{D.allTickets=(await q.from('tickets').select('*, profiles(name, phone)').order('created_at',{ascending:false})).data||[]},
    results:async()=>{RES=(await q.from('exam_results').select('*, profiles(name)').order('created_at',{ascending:false}).limit(200)).data||[]},
    coupons:async()=>{D.coupons=(await MT.admin.coupons()).data||[]},
    settings:async()=>{await fetchSettings()},
    audit:async()=>{const r=await MT.admin.auditLog();D.audit=r.ok?(r.data||[]):[]},
    finStats:async()=>{
      const fRes=await q.rpc('admin_financial_stats');
      if(!fRes.error&&fRes.data)D.finStats=fRes.data;
      else{
        const txRes=await q.from('transactions').select('amount, type, note').limit(5000);
        const rows=txRes.data||[];
        const total_sales=rows.filter(t=>Number(t.amount)<0&&(/purch|buy|course/i.test(String(t.type||''))||/شراء|اشتراك|كورس/.test(String(t.note||'')))).reduce((s,t)=>s+Math.abs(Number(t.amount)||0),0);
        const total_recharged=rows.filter(t=>Number(t.amount)>0&&!/refund/i.test(String(t.type||''))).reduce((s,t)=>s+(Number(t.amount)||0),0);
        D.finStats={total_sales,total_recharged,students_count:(D.students||[]).length,pending_count:(D.pending||[]).length};
      }
    }
  };
  const need={main:['students','essays','tickets','finStats'],stu:['students','courses','results'],crs:['courses'],qs:['courses','essays','results'],tk:['tickets'],cp:['coupons'],set:['settings'],log:['audit']}[AT]||[];
  const old=need.filter(k=>!T[k]||Date.now()-T[k]>60000);
  await Promise.all(old.map(async k=>{await L[k]();T[k]=Date.now()}));
  if(AT==='crs'&&AC)state.lessons[AC]=(await MT.lessons(AC)).data||[];
  if(AT==='qs'&&EL)QS=(await MT.admin.questions(EL)).data||[];
  if(AT==='qs')await Promise.all((D.essays||[]).map(async x=>{PQ[x.lesson_id]=(await MT.admin.questions(x.lesson_id)).data||[]}));
  if(AT==='tk')await msgs(D.allTickets||[]);
  return old.length>0;
}

async function adm(a,uid){
  if(a==='chg'||a==='ded'){
    const v=+await modal({t:a==='chg'?'شحن رصيد الطالب':'خصم من رصيد الطالب',m:'',f:1,num:1,ph:'المبلغ بالجنيه',y:'تنفيذ'});
    if(!(v>0))return;
    const r=await MT.admin.adjustWallet(uid,a==='chg'?v:-v,'من الأدمن');
    if(!r.ok)return toast(r.msg);
  }
  if(a==='ban'||a==='unban'){
    const r=await MT.admin.ban(uid,a==='ban',a==='ban'?'موقوف من الإدارة':null);
    if(!r.ok)return toast(r.msg);
  }
  toast('تم التنفيذ ✅');await loadAdminData();render();
}
async function deleteStudent(id){const s=stu(id);if(!s||!await modal({t:'حذف حساب '+s.name,m:'حذف نهائي من النظام كله. متأكد؟',y:'متابعة'}))return;const r=await callDelete({studentId:id});if(!r.ok)return toast(r.msg);toast('تم حذف الحساب ✅');await loadAdminData();render()}
async function approveStudent(id){const r=await MT.sb.rpc('admin_approve',{p_user:id});if(r.error)return toast('فشل التفعيل');await notifySafe(id,'تم تفعيل حسابك 🎉',`أهلاً بك في ${SITE_NAME}، يمكنك الآن بدء المذاكرة.`);toast('تم قبول الطالب ✅');await loadAdminData();render()}
async function rejectStudent(id){if(!await modal({t:'رفض الطلب',m:'هيتمسح الحساب خالص من الداتا بيس.',y:'ارفض واحذف'}))return;const r=await callDelete({studentId:id});if(!r.ok)return toast(r.msg);toast('تم الرفض والحذف');await loadAdminData();render()}
async function studentForm(s){const o=await form('تعديل البيانات',[['name','الاسم',s.name],['parent_phone','رقم ولي الأمر',s.parent_phone]]);if(!o)return;if(!o.name||!PH.test(o.parent_phone))return toast('راجع الاسم ورقم ولي الأمر');return o}
async function editStudent(id){const s=stu(id),o=s&&await studentForm(s);if(!o)return;const r=await MT.sb.rpc('admin_update_student',{p_user:id,p_name:o.name,p_parent:o.parent_phone});if(bad(r))return alertM('فشل التعديل',bad(r));toast('تم ✅');await loadAdminData();render()}
async function editMe(){const o=await studentForm(state.user);if(!o)return;const r=await MT.sb.from('profiles').update(o).eq('id',state.user.id).select().single();if(r.error)return alertM('فشل التعديل',r.error.message);state.user=r.data;toast('تم الحفظ ✅');render()}
function parentMsg(s){const g=RES.filter(r=>r.user_id===s.id).slice(0,5).map(r=>`• ${allLessons().find(l=>l.id===r.lesson_id)?.title||'واجب'}: ${r.status==='graded'?r.score+'%':'قيد التصحيح'}`);return `تقرير الطالب ${s.name}\nالنقاط: ${s.points}\n${g.length?'آخر الدرجات:\n'+g.join('\n'):'لسه ما حلش واجبات'}`}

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
${table('التقدم',pr.data.map(p=>[ln(p.lesson_id),p.is_done?'خلصها':'لسه']))}
${table('عمليات الرصيد',tx.data.map(t=>[esc(t.note||t.type),N(t.amount),new Date(t.created_at).toLocaleDateString('ar-EG')]))}
<div class="row" style="margin-top:14px">${[['chg','شحن'],['ded','خصم'],[s.is_banned?'unban':'ban',s.is_banned?'فك الحظر':'حظر']].map(([a,t])=>`<button class="btn s" data-a="${a}">${t}</button>`).join('')}<button class="btn s ot" data-a="notif">إرسال إشعار</button><button class="btn s ot" data-a="edit">تعديل</button><button class="btn s r" data-a="del">حذف الحساب</button><button class="btn s ot" data-a="x">إغلاق</button></div></div>`;
  document.body.append(m);
  m.querySelector('select+button').onclick=async()=>{const c=m.querySelector('select').value;if(!c)return;const r=await MT.admin.enroll(id,c);if(!r.ok)return toast(r.msg);m.remove();toast('تم الاشتراك ✅');studentFile(id)};
  m.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=b.dataset.a;m.remove();if(a==='edit')editStudent(id);else if(a==='del')deleteStudent(id);else if(a==='notif')sendStudentNotif(id,s.name);else if(a!=='x')adm(a,id)});
}

async function addCourse(){
  const t=$('#xt').value.trim(),p=+$('#xp').value||0;let ty=$('#xy').value;
  if(!t)return toast('اكتب اسم الكورس');
  if(p>0&&ty==='free')ty='paid';if(!p&&ty==='paid')ty='free';
  let image_url=$('#ximgurl')?.value.trim()||null;
  const imgFile=$('#ximg')?.files[0];
  if(imgFile){toast('جاري رفع صورة غلاف الكورس...');const up=await uploadMedia(imgFile,'courses');if(!up.ok)return toast(up.msg);image_url=up.url}
  const r=await MT.admin.saveCourse({id:'c'+Date.now(),title:t,grade:$('#xg').value,price:p,type:ty,icon:$('#xi').value.trim()||'📘',hue:Math.floor(Math.random()*360),description:$('#xd').value.trim(),image_url,sort_order:state.courses.length+1});
  if(!r.ok)return toast(r.msg);toast('تمت إضافة الكورس ✅');await syncAll(true);again();
}
async function courseSetImage(id){
  const c=(state.adminData.allCourses||[]).find(x=>x.id===id);if(!c)return;
  const m=document.createElement('div');m.className='mdl';
  m.innerHTML=`<div class="mb"><h3>صورة غلاف: ${esc(c.title)}</h3>${c.image_url?`<img src="${esc(c.image_url)}" alt="" style="width:100%;max-height:160px;object-fit:cover;border-radius:10px;margin:8px 0">`:''}<label>رفع صورة جديدة</label><input id="ci_file" type="file" accept="image/*"><label>أو رابط الصورة (اتركه فارغاً لحذف الغلاف)</label><input id="ci_url" dir="ltr" value="${esc(c.image_url||'')}" placeholder="https://..."><div class="row" style="margin-top:14px"><button class="btn" id="ci_save">حفظ</button><button class="btn ot" id="ci_cancel">إلغاء</button></div></div>`;
  document.body.append(m);m.querySelector('#ci_cancel').onclick=()=>m.remove();
  m.querySelector('#ci_save').onclick=async()=>{
    let url=m.querySelector('#ci_url').value.trim()||null;const f=m.querySelector('#ci_file').files[0],btn=m.querySelector('#ci_save');
    btn.disabled=true;btn.textContent='جاري الحفظ...';
    if(f){const up=await uploadMedia(f,'courses');if(!up.ok){btn.disabled=false;btn.textContent='حفظ';return toast(up.msg)}url=up.url}
    const r=await MT.sb.from('courses').update({image_url:url}).eq('id',id);
    if(r.error){btn.disabled=false;btn.textContent='حفظ';return toast('فشل تحديث الصورة')}
    m.remove();toast('تم تحديث صورة الكورس ✅');await syncAll(true);await loadAdminData();render();
  };
}
async function courseSetPrice(id){const v=await modal({t:'سعر الكورس',m:'اكتب 0 لو مجاني',f:1,num:1,ph:'السعر بالجنيه',y:'حفظ'});if(v===null||v===''||isNaN(+v)||+v<0)return;const r=await MT.sb.from('courses').update({price:+v,type:+v>0?'paid':'free'}).eq('id',id);if(r.error)return toast('فشل التعديل');toast('تم ✅');await syncAll(true);await loadAdminData();render()}
async function courseHide(id,hide){const r=await MT.sb.from('courses').update({is_hidden:hide}).eq('id',id);if(r.error)return toast('فشل التنفيذ');toast(hide?'تم إلغاء الكورس (مخفي عن الطلاب)':'تم إظهار الكورس');await syncAll(true);await loadAdminData();render()}
async function courseDelete(id,t){if(!await modal({t:'حذف كورس: '+t,m:'هيتمسح بكل محاضراته وأسئلته ونتائجه نهائيًا.',y:'متابعة'}))return;if(await modal({t:'تأكيد أخير',m:'اكتب كلمة: حذف',f:1,ph:'حذف',y:'احذف الكورس'})!=='حذف')return toast('اتلغى');const r=await MT.sb.rpc('admin_delete_course',{p_id:id});if(r.error)return toast('فشل الحذف');toast('تم حذف الكورس ✅');await syncAll(true);await loadAdminData();render()}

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
async function lessonDel(id){if(!await modal({t:'مسح الحصة',m:'هتتمسح بأسئلتها ودرجات الطلاب فيها.',y:'امسح'}))return;const r=await MT.sb.rpc('admin_delete_lesson',{p_id:id});if(r.error)return alertM('المسح فشل',r.error.message);toast('تم المسح ✅');again()}
async function addLesson(){
  const cid=$('#xc').value,t=$('#xlt').value.trim();let v=$('#xlv').value.trim();const f=$('#xlf').value.trim(),fl=$('#xlfile')?.files[0];
  if(fl){toast('جاري رفع الفيديو...');const up=await uploadMedia(fl,'videos',p=>{const b=$('#upbar');if(b)b.style.width=p+'%'});if(!up.ok)return toast(up.msg);v=up.url}
  if(!cid||!t)return toast('اختار الكورس واكتب عنوان المحاضرة');
  const ls=state.lessons[cid]||[],pv=ls[ls.length-1],lid='l'+Date.now();
  const r=await MT.admin.saveLesson({id:lid,course_id:cid,title:'المحاضرة '+(ls.length+1)+': '+t,duration:+$('#xdur').value||120,pre_lesson_id:pv?pv.id:null,min_score:pv?PASS:0,sort_order:ls.length+1});
  if(!r.ok)return toast(r.msg);await MT.admin.saveMedia({lesson_id:lid,video_url:v||null,pdf_url:f||null});toast('تمت إضافة المحاضرة ✅');await syncAll(true);again();
}

async function addQ(){
  let t=$('#qt').value.trim();const k=+$('#qk').value,o=[0,1,2,3].map(i=>$('#qa'+i).value.trim()),exp=$('#qexp')?.value.trim()||'',imgFile=$('#qimg')?.files[0],hasOptions=o.filter(Boolean).length>0;
  if(!t&&!imgFile)return toast('اكتب نص السؤال أو ارفع صورة للسؤال');
  if(hasOptions&&(o.filter(Boolean).length<2||!o[k]))return toast('اكتب اختيارين على الأقل وحدد الإجابة الصحيحة، أو اترك الاختيارات فارغة لسؤال مقالي');
  const btn=$('#addQBtn');if(btn){btn.disabled=true;btn.textContent='جاري الإضافة...'}
  if(imgFile){toast('جاري رفع صورة السؤال...');const up=await uploadMedia(imgFile,'questions');if(!up.ok){if(btn){btn.disabled=false;btn.textContent='ضيف السؤال'}return toast(up.msg)}t=(t?t+' ':'')+'[img]'+up.url+'[/img]'}
  const lines=[t];if(hasOptions)o.forEach((x,i)=>{if(x)lines.push((i===k?'*':'')+x)});if(exp)lines.push('تفسير: '+exp.replace(/\n+/g,' '));
  const b=$('#bulk');b.value+=(b.value.trim()?'\n\n':'')+lines.join('\n');
  ['qt','qa0','qa1','qa2','qa3','qexp'].forEach(i=>{const el=$('#'+i);if(el)el.value=''});const qi=$('#qimg');if(qi)qi.value='';
  if(btn){btn.disabled=false;btn.textContent='ضيف السؤال'}toast('اتضاف، ولما تخلص دوس حفظ');
}
async function saveExam(){
  const list=[];
  for(const block of $('#bulk').value.split(/\n\s*\n/).filter(x=>x.trim())){
    const rawLines=block.trim().split('\n').map(x=>x.trim()).filter(Boolean);let explanation=null;const contentLines=[];
    rawLines.forEach(line=>{const em=line.match(/^(?:تفسير|الشرح|exp|explanation)\s*[:：]\s*(.+)$/i);if(em)explanation=em[1].trim();else contentLines.push(line)});
    const [text,...o]=contentLines;if(!text)continue;
    const q={lesson_id:EL,question_text:text,points:1,type:'essay',explanation:explanation||null,sort_order:QS.length+list.length+1};
    if(o.length){const c=o.findIndex(x=>x.startsWith('*'));if(c<0||o.length<2)return alertM('راجع السؤال',text);q.options=o.map(x=>x.replace(/^\*\s*/,''));q.correct_answer=c;q.type=q.options.join()==='صح,خطأ'?'tf':'mcq'}
    list.push(q);
  }
  const f=$('#paper').files[0];if(f){const u=await uploadMedia(f,'questions');if(!u.ok)return toast(u.msg);list.push({lesson_id:EL,type:'essay',points:10,question_text:`أجب عن أسئلة الورقة [img]${u.url}[/img]`,explanation:null,sort_order:QS.length+list.length+1})}
  if(!EL||!list.length)return toast('اختار الحصة واكتب الأسئلة');
  for(const q of list){const r=await MT.sb.from('questions').insert(q);if(r.error){await again();return alertM('وقف عند: '+q.question_text,r.error.message)}}
  $('#bulk').value='';toast('تم حفظ '+list.length+' سؤال ✅');again();
}
async function qDel(id){if(!await modal({t:'مسح السؤال',y:'امسح'}))return;const r=await MT.sb.from('questions').delete().eq('id',id).select();if(r.error||!r.data.length)return alertM('المسح فشل',r.error?.message||'الصلاحيات مانعة');again()}
const qCard=(q,i,a)=>{const c=q.correct_answer,exp=String(q.explanation||'').trim(),expBox=exp&&c!=null?`<div class="msg a" style="margin-top:10px;border-inline-start-color:var(--t);background:color-mix(in srgb,var(--t) 9%,var(--c))"><b>💡 تفسير الإجابة الصحيحة:</b><br>${esc(exp)}</div>`:'';return `<div class="card" style="margin-top:10px"><b>${i+1}. ${qText(q.question_text)}</b>${q.options?q.options.map((o,j)=>`<div class="op" style="${c!=null&&j===+c?'border-color:#168a4a;background:#168a4a22':a===j&&c!=null?'border-color:#d33;background:#d3333322':''}">${esc(o)}${a===j?' (إجابتك)':''}</div>`).join(''):`<div class="msg">${a?qText(a):'سؤال مقالي'}</div>`}${expBox}</div>`};
async function showReview(id){
  const r=await MT.reviewResult(id),el=$('#rv');if(!el)return;
  const qs=r.ok&&Array.isArray(r.data.questions_snapshot)?r.data.questions_snapshot:[];
  if(!qs.length){el.innerHTML='<p class="mu">تفاصيل الأسئلة مش متاحة</p>';return}
  if(qs.some(q=>!q.explanation)){const er=await MT.sb.rpc('get_review_explanations',{p_result_id:+id});if(!er.error&&er.data)qs.forEach(q=>{if(!q.explanation&&er.data[String(q.id)])q.explanation=er.data[String(q.id)]})}
  el.innerHTML=qs.map((q,i)=>qCard(q,i,r.data.answers?.[q.id])).join('');
}
function previewExam(){if(!QS.length)return toast('اختار حصة فيها أسئلة محفوظة');const m=document.createElement('div');m.className='mdl';m.innerHTML=`<div class="mb wide">${QS.map((q,i)=>qCard({...q,correct_answer:null},i)).join('')}<button class="btn b" style="margin-top:12px">إغلاق</button></div>`;m.querySelector('button').onclick=()=>m.remove();document.body.append(m)}

function extractPayAmount(t){const src=[t.title||'',...(state.ticketMsgs[t.id]||[]).map(m=>m.body||'')].join('\n'),m1=src.match(/المبلغ\s*[:：]\s*([0-9]+(?:\.[0-9]+)?)/);if(m1)return Number(m1[1]);const m2=src.match(/([0-9]+(?:\.[0-9]+)?)\s*جنيه/);return m2?Number(m2[1]):''}
async function approvePaymentTicket(id){
  const t=(state.adminData.allTickets||[]).find(x=>String(x.id)===String(id));if(!t)return toast('التذكرة غير موجودة');
  const ans=await modal({t:'قبول طلب الشحن وشحن الرصيد',m:`تأكيد المبلغ المطلوب شحنه للطالب ${t.profiles?.name||''} وإغلاق التذكرة`,f:1,num:1,val:extractPayAmount(t),ph:'المبلغ بالجنيه',y:'قبول وشحن الرصيد'});
  if(ans===null)return;const amount=Number(ans);if(!(amount>0))return toast('اكتب مبلغ صحيح أكبر من صفر');
  const r=await MT.admin.adjustWallet(t.user_id,amount,'قبول طلب شحن (تذكرة #'+id+')');if(!r.ok)return toast(r.msg);
  await MT.admin.replyTicket(id,`تم قبول طلب الشحن وإضافة ${N(amount)} جنيه إلى محفظتك بنجاح ✅`);
  await MT.admin.closeTicket(id);
  await notifySafe(t.user_id,'تم قبول طلب الشحن ✅',`تم إضافة ${N(amount)} جنيه إلى محفظتك بنجاح.`);
  toast(`تم شحن ${N(amount)} جنيه وإغلاق التذكرة ✅`);await loadAdminData();render();
}
async function tkClose(id){await MT.admin.closeTicket(id);again()}
async function ticketDelete(id){if(!await modal({t:'حذف التيكيت',m:'هيتمسح هو وكل رسايله.',y:'احذف'}))return;const r=await MT.sb.rpc('admin_delete_ticket',{p_id:id});if(r.error)return toast('فشل الحذف');toast('تم الحذف ✅');await loadAdminData();render()}
async function addCp(){const c=$('#xcc').value.trim().toUpperCase(),p=+$('#xcv').value;if(!c||!(p>=1&&p<=100))return toast('بيانات الكوبون غير صحيحة');const r=await MT.admin.saveCoupon({code:c,discount_percent:p,max_uses:500});if(!r.ok)return toast(r.msg);toast('تم إنشاء الكوبون ✅');await loadAdminData();render()}
async function gen(){
  const n=Math.min(1000,+$('#vn').value||10),v=+$('#vv').value||100,b=$('#vb').value||'دفعة';
  const r=await MT.sb.rpc('admin_generate_vouchers',{p_count:n,p_value:v,p_batch_name:b});if(bad(r))return alertM('التوليد فشل',bad(r));
  let list=Array.isArray(r.data)?r.data:r.data?.codes||r.data?.data;if(!list&&r.data?.batch_id)list=(await MT.admin.vouchers(r.data.batch_id)).data;
  if(!list?.length)return alertM('مفيش أكواد رجعت',JSON.stringify(r.data));LAST={list,v};vouchersPDF();toast('تم توليد '+list.length+' كود');
}
async function saveSettings(){
  const btn=$('#saveSetBtn');if(btn){btn.disabled=true;btn.textContent='جاري الحفظ...'}
  let teacher_image=$('#st_timg').value.trim();const f=$('#st_tfile')?.files[0];
  if(f){toast('جاري رفع صورة المدرس...');const up=await uploadMedia(f,'settings');if(!up.ok){if(btn){btn.disabled=false;btn.textContent='حفظ الإعدادات'}return toast(up.msg)}teacher_image=up.url}
  const payload={id:1,site_name:$('#st_name').value.trim()||DEFAULT_SETTINGS.site_name,whatsapp_number:$('#st_wa').value.replace(/\D/g,'')||DEFAULT_SETTINGS.whatsapp_number,telegram_url:$('#st_tg').value.trim()||DEFAULT_SETTINGS.telegram_url,pay_number:$('#st_pay').value.trim(),hero_title:$('#st_ht').value.trim()||DEFAULT_SETTINGS.hero_title,hero_subtitle:$('#st_hs').value.trim()||DEFAULT_SETTINGS.hero_subtitle,teacher_image,updated_at:new Date().toISOString()};
  const r=await MT.sb.from('settings').upsert(payload,{onConflict:'id'}).select().single();
  if(btn){btn.disabled=false;btn.textContent='حفظ الإعدادات'}if(r.error)return alertM('فشل حفظ الإعدادات',r.error.message);
  applySettings(r.data||payload);T.settings=Date.now();toast('تم حفظ إعدادات المنصة ✅');render();
}
async function showNews(){
  const r=await MT.announcements(),m=$('#app main');
  if(!r.ok||!r.data.length||!m||H()[0]!=='home'||$('#news'))return;
  m.insertAdjacentHTML('afterbegin',`
    <div id="news" class="card" style="margin-bottom:18px;border-inline-start:4px solid var(--g);background:color-mix(in srgb,var(--g) 7%,var(--c))">
      <div class="row sp" style="margin-bottom:10px">
        <h3 style="margin:0;display:flex;align-items:center;gap:8px">📢 أحدث الإعلانات والتنبيهات</h3>
        <span class="tag">${r.data.length} إعلان</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${r.data.slice(0,5).map(n=>`
          <div style="padding:10px 12px;border-radius:10px;background:var(--c);border:1px solid var(--bd)">
            <div class="row sp" style="margin-bottom:4px">
              <b style="color:var(--m)">${esc(n.title)}</b>
              <small class="mu">${n.created_at?new Date(n.created_at).toLocaleDateString('ar-EG'):''}</small>
            </div>
            <p class="mu" style="margin:0;white-space:pre-wrap;line-height:1.6">${esc(n.body)}</p>
          </div>
        `).join('')}
      </div>
    </div>
  `);
}

async function postNews(){
  const t=$('#at').value.trim(),b=$('#ab').value.trim();
  if(!t||!b)return toast('اكتب العنوان والنص');
  const r=await MT.admin.postAnnouncement(t,b);
  if(!r.ok)return alertM('الإعلان متنشرش','راجع صلاحيات جدول announcements.');
  $('#at').value=$('#ab').value='';
  toast('تم النشر ✅');
  await loadAdminNews();
}

async function deleteNews(id){
  if(!await modal({t:'حذف الإعلان',m:'هل تريد حذف هذا الإعلان نهائياً من صفحة الطلاب؟',y:'حذف'}))return;
  const r=await MT.sb.from('announcements').delete().eq('id',id);
  if(r.error)return toast('فشل حذف الإعلان');
  toast('تم حذف الإعلان ✅');
  await loadAdminNews();
}

async function loadAdminNews(){
  const el=$('#adminNewsList');if(!el)return;
  const r=await MT.announcements();
  const list=r.ok?(r.data||[]):[];
  el.innerHTML=list.length?list.map(n=>`
    <div class="li" style="align-items:flex-start">
      <div style="flex:1">
        <b>${esc(n.title)}</b>
        <div class="mu" style="white-space:pre-wrap;font-size:14px">${esc(n.body)}</div>
        <small class="mu">${n.created_at?new Date(n.created_at).toLocaleDateString('ar-EG'):''}</small>
      </div>
      <button class="btn s r" onclick="deleteNews(${n.id})">حذف</button>
    </div>
  `).join(''):none('لا توجد إعلانات منشورة حالياً');
}

// ==================== 4. لوحة الأدمن ====================
const AV={
 main(D){
  const fs=D.finStats||{},fin=[['إجمالي مبيعات الكورسات',`${N(fs.total_sales||0)} جنيه`,'cp'],['إجمالي الرصيد المشحون',`${N(fs.total_recharged||0)} جنيه`,'cp'],['عدد الطلاب',N(fs.students_count??(D.students||[]).length),'stu'],['الطلبات المعلقة',N(fs.pending_count??(D.pending||[]).length),'stu']];
  const ops=[['مقالي للتصحيح',N((D.essays||[]).length),'qs'],['تيكيتات مفتوحة',N((D.allTickets||[]).filter(t=>t.status!=='closed').length),'tk']];
  setTimeout(loadAdminNews,0);
  return `<div class="stats">${fin.map(([t,n,to])=>`<button class="card kpi" onclick="tab('${to}')"><b>${n}</b><span class="mu">${t}</span></button>`).join('')}</div><div class="stats" style="margin-top:14px">${ops.map(([t,n,to])=>`<button class="card kpi" onclick="tab('${to}')"><b>${n}</b><span class="mu">${t}</span></button>`).join('')}</div>`
    +box('إرسال إعلان للطلاب','<input id="at" placeholder="العنوان"><textarea id="ab" placeholder="نص الإعلان"></textarea><button class="btn" onclick="postNews()">نشر</button><hr style="margin:16px 0;border:0;border-top:1px solid var(--bd)"><h3>الإعلانات المنشورة حالياً</h3><div id="adminNewsList"><p class="mu">جاري التحميل...</p></div>');
 },
 stu(D){const p=D.pending||[],st=D.students||[];
  return (p.length?box(`طلبات التسجيل (${p.length})`,p.map(x=>`<div class="li"><span><b>${esc(x.name)}</b><br><span class="mu">${esc(x.phone)} · ولي الأمر ${esc(x.parent_phone||'—')}</span></span><span class="row"><button class="btn s" onclick="approveStudent('${x.id}')">قبول</button><button class="btn s r" onclick="rejectStudent('${x.id}')">رفض</button></span></div>`).join('')):'')
  +box(`الطلاب (${st.length})`,`<input type="search" placeholder="ابحث بالاسم أو الرقم أو الكود" value="${esc(SQ)}" oninput="findS(this.value)"><div id="stt">${st.map(x=>{const k=esc(x.name+' '+x.phone+' '+x.student_code);return `<div class="li" data-s="${k}" ${k.includes(SQ.trim())?'':'hidden'}><span><b>${esc(x.name)}</b>${x.is_banned?' 🚫':''}<br><span class="mu">${esc(x.phone)} · ${N(x.wallet)} جنيه</span></span><span class="row"><button class="btn s" onclick="studentFile('${x.id}')">الملف</button><a class="btn s ot" target="_blank" rel="noopener" href="${waLink(x.parent_phone,parentMsg(x))}">ولي الأمر</a></span></div>`}).join('')||none('لسه مفيش طلاب')}</div>`)},
 crs(D){const cs=D.allCourses||[],c=cs.find(x=>x.id===AC);
  return box('كورس جديد',`<input id="xt" placeholder="اسم الكورس"><div class="row"><select id="xg"><option>أولى ثانوي</option><option>تانية ثانوي</option><option selected>تالتة ثانوي</option></select><input id="xp" type="number" placeholder="السعر (0 = مجاني)"><select id="xy"><option value="paid">مدفوع</option><option value="free">مجاني</option><option value="pack">باقة</option></select></div><input id="xi" type="hidden"><input id="xd" placeholder="وصف مختصر"><label>صورة غلاف الكورس (اختياري)</label><input id="ximg" type="file" accept="image/*"><input id="ximgurl" dir="ltr" placeholder="أو رابط صورة الغلاف (https://...)"><button class="btn" onclick="addCourse()">إضافة</button>`)
  +box('الكورسات',cs.map(x=>`<div class="li"><span class="row" style="gap:10px">${x.image_url?`<img src="${esc(x.image_url)}" alt="" style="width:56px;height:36px;object-fit:cover;border-radius:6px;flex:none">`:''}<span><b>${esc(x.title)}</b><br><span class="mu">${x.price>0?N(x.price)+' جنيه':'مجاني'}${x.is_hidden?' · مخفي':''}</span></span></span><span class="row"><button class="btn s" onclick="AC='${x.id}';again()">الحصص</button><button class="btn s ot" onclick="courseSetImage('${x.id}')">الصورة</button><button class="btn s ot" onclick="courseSetPrice('${x.id}')">السعر</button><button class="btn s ot" onclick="courseHide('${x.id}',${!x.is_hidden})">${x.is_hidden?'إظهار':'إخفاء'}</button><button class="btn s r" onclick="courseDelete('${x.id}','${esc(x.title).replace(/'/g,'')}')">حذف</button></span></div>`).join('')||none('ضيف أول كورس'))
  +(c?box('حصص: '+esc(c.title),(state.lessons[AC]||[]).map(l=>`<div class="li"><span>${esc(l.title)}</span><span class="row"><button class="btn s" onclick="lessonForm('${l.id}')">تعديل</button><button class="btn s r" onclick="lessonDel('${l.id}')">مسح</button></span></div>`).join('')+`<h3>حصة جديدة</h3><input type="hidden" id="xc" value="${c.id}"><input id="xlt" placeholder="عنوان الحصة"><input id="xlv" dir="ltr" placeholder="رابط يوتيوب أو MP4"><label>أو ارفع فيديو</label><input id="xlfile" type="file" accept="video/mp4,video/webm"><div class="pb"><i id="upbar" style="width:0"></i></div><input id="xlf" dir="ltr" placeholder="رابط الملزمة PDF"><input id="xdur" type="number" placeholder="المدة بالدقائق"><button class="btn" onclick="addLesson()">إضافة الحصة</button>`):'')},
 qs(D){const pend=RES.filter(r=>r.status==='pending_review');
  return box('امتحان الحصة',`<select onchange="EL=this.value;again()">${opts(allLessons(),EL)}</select>`+(EL?`<input id="qt" placeholder="نص السؤال"><label>صورة للسؤال (اختياري - ترفع مباشرة من الجهاز)</label><input id="qimg" type="file" accept="image/*">${['أ','ب','ج','د'].map((x,i)=>`<input id="qa${i}" placeholder="الاختيار ${x} (اتركه فارغاً للمقالي)">`).join('')}<label>الإجابة الصحيحة</label><select id="qk"><option value="0">أ</option><option value="1">ب</option><option value="2">ج</option><option value="3">د</option></select><label>تفسير الإجابة الصحيحة (اختياري)</label><textarea id="qexp" rows="2" placeholder="يظهر للطالب في صفحة مراجعة الامتحان بعد التسليم"></textarea><button id="addQBtn" class="btn ot" onclick="addQ()">ضيف السؤال</button><textarea id="bulk" rows="6" placeholder="الأسئلة المضافة. سؤال من غير اختيارات = مقالي. يمكنك إضافة سطر (تفسير: ...) أسفل أي سؤال"></textarea><label>ورقة مقالي (صورة)</label><input id="paper" type="file" accept="image/*"><div class="row"><button class="btn" onclick="saveExam()">حفظ</button><button class="btn ot" onclick="previewExam()">معاينة</button></div>${QS.map((x,i)=>`<div class="li"><span style="flex:1"><b>${i+1}.</b> ${qText(x.question_text)}${x.explanation?`<br><small class="mu">💡 التفسير: ${esc(x.explanation)}</small>`:''}</span><button class="btn s r" onclick="qDel(${x.id})">مسح</button></div>`).join('')}`:none('اختار الحصة الأول')))
  +box(`تصحيح المقالي (${pend.length})`,pend.map(r=>`<div class="gi"><b>${esc(r.profiles?.name)} — ${lt(r.lesson_id)}</b>${(PQ[r.lesson_id]||[]).filter(x=>x.type==='essay').map(x=>`<p>${qText(x.question_text)} (${x.points} درجة)</p><div class="msg">${qText(r.answers?.[x.id]||'لم يجب')}</div>`).join('')}<div class="row"><input id="g${r.id}" type="number" placeholder="الدرجة"><button class="btn s" onclick="grade(${r.id})">اعتماد</button></div></div>`).join('')||none('مفيش حاجة مستنية'))
  +box('الدرجات',RES.filter(r=>r.status==='graded').map(r=>`<div class="li"><span>${esc(r.profiles?.name)}<br><span class="mu">${lt(r.lesson_id)}</span></span><b>${r.score}%</b></div>`).join('')||none('لسه مفيش درجات'))},
 tk(D){return box('الدعم',(D.allTickets||[]).map(t=>`<div class="gi"><b>${esc(t.title)}</b> <span class="tag">${t.status==='closed'?'مغلق':t.status==='open'?'جديد':'تم الرد'}</span> ${t.type==='payment'?'<span class="tag" style="border-color:var(--g);color:var(--m)">طلب شحن</span>':''}<br><span class="mu">${esc(t.profiles?.name)} · ${esc(t.profiles?.phone)}</span>${thread(t.id)}<input id="r${t.id}" placeholder="رد الدعم"><div class="row">${t.type==='payment'&&t.status!=='closed'?`<button class="btn s" style="background:#168a4a;border-color:#168a4a" onclick="approvePaymentTicket(${t.id})">قبول وشحن الرصيد</button>`:''}<button class="btn s" onclick="reply(${t.id},1)">رد</button><button class="btn s ot" onclick="tkClose(${t.id})">إغلاق</button><button class="btn s r" onclick="ticketDelete(${t.id})">حذف</button></div></div>`).join('')||none('مفيش تيكيتات'))},
 cp(D){return box('أكواد الشحن','<div class="row"><label>العدد<input id="vn" type="number" value="50"></label><label>القيمة<input id="vv" type="number" value="100"></label><label>اسم الدفعة<input id="vb"></label></div><div class="row"><button class="btn" onclick="gen()">توليد وتنزيل PDF</button><button class="btn ot" onclick="vouchersPDF()">تنزيل آخر دفعة</button></div>')
  +box('كوبونات الخصم','<div class="row"><input id="xcc" dir="ltr" placeholder="الكود"><input id="xcv" type="number" placeholder="الخصم %"><button class="btn" onclick="addCp()">إنشاء</button></div>'+(D.coupons||[]).map(c=>`<div class="li"><b dir="ltr">${esc(c.code)}</b><span>${c.discount_percent}% · اتستخدم ${c.used_count??0} من ${c.max_uses??'∞'}</span></div>`).join(''))},
 set(){const s=state.settings||DEFAULT_SETTINGS;return box('إعدادات المنصة والصفحة الرئيسية',`<label>اسم المنصة</label><input id="st_name" value="${esc(s.site_name)}"><label>رقم الواتساب (بصيغة دولية بدون +)</label><input id="st_wa" dir="ltr" inputmode="numeric" value="${esc(s.whatsapp_number)}"><label>رابط قناة تليجرام</label><input id="st_tg" dir="ltr" value="${esc(s.telegram_url)}"><label>رقم فودافون كاش / إنستاباي (اتركه فارغاً لإخفاء كارت التحويل)</label><input id="st_pay" dir="ltr" value="${esc(s.pay_number)}"><label>العنوان الرئيسي في الصفحة الرئيسية</label><input id="st_ht" value="${esc(s.hero_title)}"><label>العنوان الفرعي في الصفحة الرئيسية</label><textarea id="st_hs" rows="3">${esc(s.hero_subtitle)}</textarea><label>صورة المدرس</label>${s.teacher_image?`<div style="margin:8px 0"><img src="${esc(s.teacher_image)}" alt="صورة المدرس" style="max-width:220px;max-height:220px;object-fit:cover;border-radius:12px;border:1px solid var(--bd);display:block"></div>`:''}<input id="st_tfile" type="file" accept="image/*"><input id="st_timg" dir="ltr" value="${esc(s.teacher_image)}" placeholder="أو رابط صورة المدرس (https://...)"><div class="row" style="margin-top:12px"><button id="saveSetBtn" class="btn" onclick="saveSettings()">حفظ الإعدادات</button></div>`)},
 log(D){return box('سجل النشاطات الإدارية',(D.audit||[]).map(a=>{const title=a.action||a.event||a.type||'عملية',detail=a.details?JSON.stringify(a.details):(a.note||'');return `<div class="li" style="align-items:flex-start"><div style="flex:1"><b>${esc(title)}</b>${detail?`<br><small class="mu" dir="ltr" style="word-break:break-word">${esc(detail)}</small>`:''}</div><small class="mu">${a.created_at?new Date(a.created_at).toLocaleString('ar-EG'):''}</small></div>`}).join('')||none('لا توجد عمليات مسجلة بعد'))}
};
function adminP(){if(!AV[AT])AT='main';return `<h1>${ATS.find(x=>x[0]===AT)[1]}</h1>`+AV[AT](state.adminData)}

// ==================== 5. ملفات PDF والشهادات ====================
let LAST=null;
function sheet(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#000';g.textAlign='center';g.direction='rtl';return c}
function vouchersPDF(){
  if(!LAST)return toast('ولّد دفعة الأول');const {list,v}=LAST,pages=[];
  list.forEach((x,i)=>{if(i%10===0)pages.push(sheet(1240,1754));const g=pages[pages.length-1].getContext('2d'),left=40+(i%2)*590,top=40+Math.floor(i%10/2)*335,mid=left+285;g.setLineDash([12,8]);g.strokeRect(left,top,570,320);[[SITE_NAME,65,38],['كارت شحن '+v+' جنيه',130,34],[x.code||x,215,52],[location.host,285,24]].forEach(([t,y,z])=>{g.font=`700 ${z}px sans-serif`;g.fillText(t,mid,top+y,540)})});
  savePDF(pages,'vouchers.pdf',595,842);
}
function savePDF(canvases,name,w,h){
  const enc=new TextEncoder(),parts=[],off=[];let len=0;
  const put=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);len+=b.length};
  const obj=(n,dict,data)=>{off[n]=len;put(`${n} 0 obj\n${dict}\n`);if(data){put('stream\n');put(data);put('\nendstream\n')}put('endobj\n')};
  put('%PDF-1.4\n');obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${canvases.length}/Kids[${canvases.map((_,i)=>3+i*3+' 0 R').join(' ')}]>>`);
  canvases.forEach((c,i)=>{const p=3+i*3,img=Uint8Array.from(atob(c.toDataURL('image/jpeg',.92).split(',')[1]),ch=>ch.charCodeAt(0)),draw=`q ${w} 0 0 ${h} 0 0 cm /I Do Q`;obj(p,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</I ${p+2} 0 R>>>>/Contents ${p+1} 0 R>>`);obj(p+1,`<</Length ${draw.length}>>`,draw);obj(p+2,`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${img.length}>>`,img)});
  const x=len,n=off.length;put(`xref\n0 ${n}\n0000000000 65535 f \n`+off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${n}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(parts,{type:'application/pdf'}));a.download=name;document.body.append(a);a.click();a.remove();
}
function cert(id){const x=state.results.find(z=>z.id==id);if(!x)return;const t=allLessons().find(l=>l.id===x.lesson_id)?.title||'',c=sheet(1754,1240),g=c.getContext('2d');g.strokeStyle='#0F3D3E';g.lineWidth=14;g.strokeRect(50,50,1654,1140);[[SITE_NAME,200,60],['شهادة تقدير',380,100],['للطالب/ة',520,44],[me().name,660,80],['لاجتياز واجب «'+t+'»',820,44],['بنسبة '+x.score+'%',940,64]].forEach(([tx,y,z])=>{g.font=`700 ${z}px sans-serif`;g.fillText(tx,877,y,1550)});savePDF([c],'certificate.pdf',842,595)}

// ==================== 6. صفحات الطالب ====================
function homeP(u){
  const mine=state.courses.filter(c=>enrolled(c.id)),ls=mine.flatMap(c=>state.lessons[c.id]||[]),done=ls.filter(l=>state.progress[l.id]?.is_done).length;
  const next=ls.find(l=>!state.progress[l.id]?.is_done),g=state.results.filter(r=>r.status==='graded'),avg=g.length?Math.round(g.reduce((t,r)=>t+ +r.score,0)/g.length)+'%':'—';
  return `<div class="resume"><div><span>أهلاً ${esc(u.name.split(' ')[0])} 👋</span><h1>${next?esc(next.title):mine.length?'خلصت كل الحصص':'ابدأ أول كورس ليك'}</h1></div>${next?`<button class="btn" onclick="viewLesson('${next.id}')">ابدأ المذاكرة</button>`:'<a class="btn" href="#/courses/all">شوف الكورسات</a>'}</div><div class="trio">${[[done+' / '+ls.length,'حصص خلصتها'],[avg,'متوسط درجاتك'],[u.points,'نقاطك']].map(([v,t])=>`<div class="card"><b>${v}</b><span class="mu">${t}</span></div>`).join('')}</div>${mine.length?`<h2 class="hd">كورساتي</h2><div class="grid">${mine.map(cardC).join('')}</div>`:''}<h2 class="hd">لوحة الشرف</h2><div class="card">${leaders()}</div>`;
}
const SV={
 courses(a){const t=a==='mine'||!a?'mine':'all',L=state.courses.filter(c=>t==='all'||enrolled(c.id));F={q:'',g:'الكل'};PT={base:c=>L.includes(c),card:cardC};return `<div class="tabs">${[['mine','كورساتي'],['all','كل الكورسات']].map(x=>`<a class="${t===x[0]?'on':''}" href="#/courses/${x[0]}">${x[1]}</a>`).join('')}</div>${t==='all'?fbar():''}<div class="grid" id="cg">${L.map(cardC).join('')||'<div class="card">لسه مفيش كورسات هنا</div>'}</div>`},
 recharge(a,u){return `<div class="resume"><div><span>رصيدك</span><h1>${N(u.wallet)} جنيه</h1></div></div>${box('اشحن بكود','<input id="vc" dir="ltr" placeholder="اكتب كود الشحن"><p class="err" id="e"></p><button class="btn b" onclick="redeem()">شحن</button>')}${payCard()}${box('سجل العمليات',state.transactions.map(x=>`<div class="li"><span>${esc(x.note||x.type)}</span><b class="${x.amount>0?'ok':'err'}">${x.amount}</b></div>`).join('')||none('لسه مفيش عمليات'))}`},
 notifications(){return box('الإشعارات',`<div class="row sp" style="margin-bottom:10px"><span class="mu">تنبيهات الحساب والدرجات والشحن</span><button class="btn s ot" onclick="markAllNotifsRead()">تحديد الكل كمقروء</button></div><div id="notifList">${notifListHTML()}</div>`)},
 tickets(){return box('محتاج مساعدة؟','<select id="ty"><option value="content">سؤال في المادة</option><option value="technical">مشكلة تقنية</option><option value="payment">مشكلة في الدفع</option></select><input id="tt" placeholder="العنوان"><textarea id="tb" placeholder="اكتب سؤالك"></textarea><button class="btn" onclick="newTk()">إرسال</button>')+state.tickets.map(t=>box(esc(t.title),`<span class="tag">${t.status==='closed'?'مغلق':t.status==='open'?'مستني الرد':'تم الرد'}</span>${t.status==='closed'?'':`<input id="r${t.id}" placeholder="رد..."><button class="btn s" onclick="reply(${t.id},0)">إرسال</button>`}`)).join('')},
 account(a,u){return box(esc(u.name),`<p class="mu">${u.phone} · كود ${esc(u.student_code)}<br>ولي الأمر ${esc(u.parent_phone||'—')}</p><button class="btn s ot" onclick="editMe()">تعديل بياناتي</button>`)+box('نتائجي',state.results.map(x=>`<div class="li"><span>${lt(x.lesson_id)}<br><b>${x.status==='graded'?x.score+'%':'قيد التصحيح'}</b></span><span class="row"><a class="btn s ot" href="#/review/${x.id}">مراجعة</a>${x.status==='graded'&&x.score>=PASS?`<button class="btn s" onclick="cert('${x.id}')">شهادة</button>`:''}</span></div>`).join('')||none('لسه مفيش نتائج'))+box('تغيير كلمة المرور','<input id="newPass" type="password" placeholder="الجديدة"><input id="confirmPass" type="password" placeholder="تأكيدها"><p class="err" id="passError"></p><button class="btn" onclick="changePassword()">حفظ</button>')+`<p style="margin-top:24px;text-align:center"><button class="btn s r" onclick="deleteMe()">حذف حسابي</button></p>`}
};

// ==================== 7. الراوتر وقاعة المشاهدة والتشغيل النهائي ====================
let opening=0;
async function viewLesson(lid){
  if(opening)return;opening=1;
  try{
    const l=allLessons().find(x=>x.id===lid),back=m=>{toast(m);location.hash=l?'#/courses/mine':'#/home'};
    const k=unlock(l);if(!k.ok)return back(k.why);
    const r=MC[lid]||await MT.openLesson(lid);if(!r.ok)return back(r.msg);MC[lid]=r;
    state.curMedia=r.data;clearInterval(pl.i);pl={t:state.progress[lid]?.position||r.data.position||0,i:null,lid,lastSave:Date.now()};
    const h='#/class/'+lid;location.hash===h?render():location.hash=h;
  }finally{opening=0}
}

function render(){
  const app=$('#app'),[r,a]=H(),u=me();clearInterval(window.xt);
  if(r!=='class'){clearInterval(pl.i);pl.i=null}
  if(!r&&!u){app.innerHTML=landing();return}
  if(r==='login'){app.innerHTML=authP(0);return}
  if(r==='forgot'){app.innerHTML=forgotPasswordPage();return}
  if(r==='register'){app.innerHTML=authP(1);return}
  if(!u){location.hash='#/login';return}
  if(!r){location.hash='#/home';return}
  if(r==='class'&&u&&(pl.lid!==a||!state.curMedia)){if(state.courses.length)viewLesson(a);return}
  if(r==='class'&&u&&$('.pl')?.dataset.lid===a)return;
  let o='';
  try{
    if(r==='home')o=homeP(u);
    else if(r==='course'||r==='class'){
      const cur=r==='class'?allLessons().find(x=>x.id===a):null;
      const c=state.courses.find(x=>x.id===(cur?cur.course_id:a));
      if(!c||(!cur&&!enrolled(a)&&u.role!=='admin')){location.hash='#/courses/platform';return}
      const ls=state.lessons[c.id]||[];
      if(r==='course'&&ls.length&&!autoTried[c.id]){const pk=ls.find(l=>unlock(l).ok&&!state.progress[l.id]?.is_done)||ls.find(l=>unlock(l).ok);if(pk){autoTried[c.id]=1;viewLesson(pk.id);return}}
      const dn=ls.filter(l=>state.progress[l.id]?.is_done).length,pc=ls.length?Math.round(dn/ls.length*100):0;
      let ph='';
      if(cur&&state.curMedia){
        const m=state.curMedia,url=m.video_url||'',yt=ytid(url),mp=/\.(mp4|webm|ogg)(\?|$)/i.test(url),bunny=url.startsWith('https://iframe.mediadelivery.net/embed/'),vs='position:absolute;inset:0;width:100%;height:100%;border:0;background:#000';
        ph=`<div class="pl" data-lid="${cur.id}" oncontextmenu="return false"><div class="wm" id="wm">${esc(u.name)} | ${u.phone} | ${u.student_code}</div>${yt?`<iframe src="https://www.youtube-nocookie.com/embed/${yt}?rel=0&modestbranding=1" style="${vs}"></iframe>`:mp?`<video src="${esc(url)}" controls ontimeupdate="vt(this)" style="${vs}"></video>`:bunny?'':`<span style="color:#fff;padding:12px;text-align:center">${url?'رابط الفيديو مش مدعوم':'الفيديو لسه متضافش'}</span>`}</div><div class="card" style="margin-top:14px"><div class="tabs" id="ctabs" style="margin-bottom:14px"><a href="javascript:void(0)" data-tab="pdf" class="${CTAB==='pdf'?'on':''}" onclick="setCTab('pdf','${cur.id}')">📄 الملزمة PDF</a><a href="javascript:void(0)" data-tab="exam" class="${CTAB==='exam'?'on':''}" onclick="setCTab('exam','${cur.id}')">📝 الواجب / الامتحان</a><a href="javascript:void(0)" data-tab="notes" class="${CTAB==='notes'?'on':''}" onclick="setCTab('notes','${cur.id}')">🗒️ ملاحظاتي</a><a href="javascript:void(0)" data-tab="reviews" class="${CTAB==='reviews'?'on':''}" onclick="setCTab('reviews','${cur.id}')">⭐ تقييم الكورس</a></div><div id="cpanel">${courseTabBody(cur,m,CTAB)}</div></div>`;
      }else ph=`<div class="card" style="padding:36px 20px;text-align:center"><h2>${ls.length?'اختر حصة من القائمة لبدء المشاهدة':'لا توجد حصص مضافة في هذا الكورس بعد'}</h2><p class="mu">${ls.length?'اضغط على أي حصة متاحة ▶️ في القائمة الجانبية.':'تابع الكورس قريباً عند إضافة المحتوى.'}</p></div>`;
      const sb=ls.map(l=>{const on=cur?.id===l.id,k=unlock(l),done=!!state.progress[l.id]?.is_done,bs=best(l.id),ic=done?'✅':k.ok?'▶️':'🔒',act=k.ok?`onclick="viewLesson('${l.id}')"`:`data-why="${esc(k.why)}" onclick="toast(this.dataset.why)"`;return `<button type="button" class="lsi ${on?'on':''} ${k.ok?'':'lk'}" style="width:100%;background:${on?'color-mix(in srgb,var(--t) 10%,transparent)':'none'};border:0;border-bottom:1px solid var(--bd);text-align:right;cursor:${k.ok?'pointer':'not-allowed'}" ${act}><span style="font-size:18px;flex:none">${ic}</span><span style="flex:1;min-width:0"><b style="display:block;font-size:14px">${esc(l.title)}</b><small class="mu" style="display:block;font-size:12px">${done?'مكتملة':k.ok?(l.is_free_preview?'معاينة مجانية':'متاحة للمشاهدة'):esc(k.why)}${bs?` · أعلى درجة: <b>${bs}%</b>`:''}</small></span></button>`}).join('')||'<p class="mu" style="padding:10px 0">لا توجد حصص بعد.</p>';
      o=`<div class="row sp" style="margin-bottom:14px"><div><a href="#/courses/mine" class="btn s ot">← كورساتي</a><h1 style="margin:8px 0 0;font-size:24px">${esc(c.title)}</h1>${cur?`<p class="mu" style="font-size:14px">${esc(cur.title)}</p>`:''}</div></div><div class="cls"><div>${ph}</div><aside class="card" style="padding:14px"><div class="row sp" style="margin-bottom:8px"><h3 style="font-size:16px">محتوى الكورس</h3><span class="tag">${dn} / ${ls.length}</span></div><div class="pb" style="margin-bottom:10px"><i style="width:${pc}%"></i></div><div>${sb}</div></aside></div>`;
    }
    else if(r==='exam'){
      const st=state.examStart[a],qs=state.examQs[a]||[];if(!st||!qs.length){location.hash='#/courses/mine';return}const d=state.drafts[a]||{};
      o=`<div class="card exh"><div class="row sp"><h2>واجب ${esc(allLessons().find(x=>x.id===a)?.title||'')}</h2><div class="tm" id="tm"></div></div><div class="pb" style="margin-top:8px"><i id="qp" style="width:0"></i></div><p class="mu" id="qc"></p><div class="qb">${qs.map((q,i)=>`<a id="qn${i}" href="javascript:void(showQ(${i}))">${i+1}</a>`).join('')}</div></div>`+qs.map((q,i)=>`<div class="card q q_${q.id}" style="margin-top:12px;${i===CQ?'':'display:none'}"><b>${i+1}. ${qText(q.question_text)}</b>${q.type==='essay'?`<textarea oninput="essay('${a}',${q.id},this.value)">${esc(d[q.id]||'')}</textarea><label class="btn s ot">📷 ارفع صورة الإجابة<input type="file" accept="image/*" hidden onchange="essayImg('${a}',${q.id},this)"></label>`:(q.options||[]).map((x,j)=>`<button class="op ${d[q.id]===j?'on':''}" onclick="pick('${a}',${q.id},${j})">${esc(x)}</button>`).join('')}</div>`).join('')+`<div class="row sp" style="margin-top:12px"><button class="btn ot" onclick="showQ(CQ-1)">السؤال السابق</button><button class="btn" onclick="showQ(CQ+1)">السؤال التالي</button></div><button class="btn m b" style="margin-top:14px" onclick="submit('${a}')">تسليم الامتحان</button>`;
      setTimeout(()=>qn(a));setTimeout(()=>{const f=()=>{const left=Math.max(0,st+EXAM_MIN*60000-Date.now()),s=Math.floor(left/1000),e=$('#tm');if(e)e.textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');if(left<=0){clearInterval(window.xt);submit(a)}};f();window.xt=setInterval(f,1000)});
    }
    else if(r==='review'){const x=state.results.find(z=>z.id==a);if(!x){location.hash='#/account/results';return}o=`<a href="#/account/results" class="btn s ot">← النتائج</a><div class="card" style="margin:12px 0"><h2>نتيجتك: ${x.score}%</h2><p class="mu">${x.status=='pending_review'?'المقالي قيد التصحيح':'تم التصحيح'}</p></div><div id="rv"></div>`}
    else if(SV[r])o=SV[r](a,u);
    else if(r==='admin'){if(u.role!=='admin'){location.hash='#/home';return}o=adminP()}
    app.innerHTML=shell(o,r,u);
  }catch(e){console.error(e);location.hash='#/home';return}
  if(r==='tickets')state.tickets.forEach(t=>$('#r'+t.id)?.insertAdjacentHTML('beforebegin',thread(t.id)));
  if(r==='class'){guard();const p=$('.pl');if(p)p.dataset.lid=a;if(CTAB==='notes')loadLessonNotes(a);if(CTAB==='reviews'){const cl=allLessons().find(x=>x.id===a);if(cl)loadCourseReviews(cl.course_id)}}
  if(r==='home')showNews();
  if(r==='review')showReview(a);
  if(r==='notifications')refreshNotifications();
  q$('.ic').forEach(e=>{const n=EM[e.textContent.trim()];if(n)e.innerHTML=I(n)});
}

// ==================== 8. التشغيل، المراقبة، والأنيميشن ====================
document.documentElement.dataset.t=localStorage.th||'';
addEventListener('hashchange',()=>{if(H()[0]==='admin'&&me()?.role==='admin')tab(AT);else render()});
let lastVis=Date.now();
document.addEventListener('visibilitychange',()=>{if(document.hidden||Date.now()-lastVis<60000||!state.user||state.user.role==='admin'||['class','exam'].includes(H()[0]))return;lastVis=Date.now();syncAll()});

const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');e.target.querySelectorAll('[data-n]').forEach(cnt);io.unobserve(e.target)}}),{threshold:.1});
function cnt(el){const n=+el.dataset.n,s=el.dataset.s||'';let t0;const f=ts=>{t0=t0||ts;const k=Math.min(1,(ts-t0)/1400);el.textContent=N(Math.round(n*(1-Math.pow(1-k,3))))+s;if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}

addEventListener('DOMContentLoaded',async()=>{
  new MutationObserver(()=>document.querySelectorAll('.rv:not(.in)').forEach(e=>io.observe(e))).observe($('#app'),{childList:true,subtree:true});
  const topBtn=document.getElementById('backTop'),updateTop=()=>topBtn?.classList.toggle('visible',window.scrollY>420);
  addEventListener('scroll',updateTop,{passive:true});updateTop();topBtn?.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
  await fetchSettings();
  const r=await MT.restore(()=>{toast('تم فتح الحساب من جهاز آخر');logout()});
  if(r.ok){state.user=r.data;if(state.user.role==='admin')await loadAdminData()}
  await syncAll();
  const l=$('#ld');if(l){l.style.opacity=0;setTimeout(()=>l.remove(),400)}
  setInterval(()=>{const w=$('#wm');if(w){w.style.left=Math.random()*70+'%';w.style.top=Math.random()*80+'%'}},5000);
});

document.addEventListener('mousemove',e=>{const h=e.target.closest&&e.target.closest('.hh');if(!h)return;const r=h.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;h.style.setProperty('--ry',(-8+x*16)+'deg');h.style.setProperty('--rx',(4-y*12)+'deg')});
document.addEventListener('click',e=>{const summary=e.target.closest('.faq-item summary');if(!summary)return;const cur=summary.parentElement;document.querySelectorAll('.faq-item[open]').forEach(it=>{if(it!==cur)it.removeAttribute('open')})});
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){const s=document.querySelector('#sq');if(s){e.preventDefault();s.focus();s.scrollIntoView({behavior:'smooth',block:'center'})}}});
