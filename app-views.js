/* =====================================================================
   app-views.js — الواجهات (الرئيسية، الطالب، الأدمن، PDF) والتشغيل النهائي
   ===================================================================== */

// ==================== 1. الهبوط والمصادقة ====================
const FAQ=[['هل الحساب مربوط بجهاز واحد؟','أيوه لحماية المحتوى، وتقدر تطلب Reset من الدعم.'],['إزاي أشحن المحفظة؟','من كود الشحن اللي في الكارت.'],['هل ولي الأمر بيتابع؟','أيوه، تقارير الغياب والنتائج بتتبعت على الواتساب.'],['ينفع أرجع للمحاضرة؟','أيوه، بتكمل من آخر دقيقة وقفت عندها.']];
const FT=[['🎬','محاضرات مسجلة','شاهد في أي وقت وكمل من آخر دقيقة'],['⏱️','امتحانات بمؤقت','واجب بعد كل محاضرة وتصحيح فوري'],['💰','محفظة وأكواد شحن','اشحن بكود وادفع بضغطة واحدة'],['👨‍👩‍👦','متابعة ولي الأمر','تقارير على الواتساب'],['🏆','نقاط ولوحة شرف','نافس زمايلك واكسب نقاط'],['🛡️','حماية المحتوى','علامة مائية وربط بجهاز واحد']];

const authP=m=>`<div class="auth"><div>${esc(SITE_NAME)}<br><small style="font-size:20px">جاهز للمذاكرة؟</small><p style="font:400 16px/1.8 sans-serif">📚 محاضرات مسجلة · 📝 واجبات بتتصحح · 👨‍👩‍👦 متابعة ولي الأمر</p></div><div><a class="logo" href="#/">← الرئيسية</a><h2 style="margin-top:20px">${m?'حساب جديد':'أهلاً تاني! جاهز للمذاكرة؟'}</h2>${m?`<label>الاسم ثلاثي أو رباعي بالعربي</label><input id="n"><label>الصف الدراسي</label><select id="g">${gradeOpts()}</select><input id="gov" placeholder="المحافظة"><input id="rf" dir="ltr" placeholder="كود الإحالة (اختياري)" value="${esc(refFromUrl())}"><label>رقم الطالب</label><input id="p" placeholder="01XXXXXXXXX" inputmode="numeric"><label>رقم ولي الأمر</label><input id="pp" placeholder="01XXXXXXXXX" inputmode="numeric"><label>كلمة السر</label><div class="pass-wrap"><input id="w" type="password"><button type="button" class="pass-eye" onclick="togglePass('w',this)">👁</button></div><p class="err" id="e"></p><button id="regBtn" class="btn b" onclick="register()">إنشاء الحساب</button><p style="margin-top:14px">عندك حساب؟ <a href="#/login" style="color:var(--m)">سجل دخول</a></p>`:`<label>رقم الهاتف</label><input id="lp" placeholder="01XXXXXXXXX" inputmode="numeric"><label>كلمة السر</label><div class="pass-wrap"><input id="lw" type="password"><button type="button" class="pass-eye" onclick="togglePass('lw',this)">👁</button></div><p style="text-align:left;margin:2px 0 12px"><a href="#/forgot" style="color:var(--m);font-weight:700">نسيت كلمة المرور؟</a></p><p class="err" id="e"></p><button id="logBtn" class="btn b" onclick="login()">تسجيل الدخول</button><p style="margin-top:14px">مفيش حساب؟ <a href="#/register" style="color:var(--m)">أنشئ حسابك الآن!</a></p>`}</div></div>`;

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
    :[['home','home','الرئيسية'],['courses/mine','book','كورساتي'],['recharge','tag','المحفظة'],['exams','clock','الامتحانات الشاملة'],['mistakes','star','بنك غلطاتي'],...(u.role==='assistant'?[['staff','user','لوحة المساعد']]:[]),['books','tag','الكتب'],['bookmarks','star','المفضلة'],['plan','clock','خطتي'],['rewards','tag','المكافآت'],['notifications','star','الإشعارات'],['tickets','chat','الدعم'],['account','user','حسابي']].map(n=>link('#/'+n[0],act===n[0].split('/')[0],n[1],n[2])).join('')+(u.role==='admin'?link('#/admin',0,'gear','الإدارة'):'');
  const bell=`<a href="#/notifications" class="notif-btn" aria-label="الإشعارات">🔔<span id="notifBadge" class="notif-badge" ${notifCount?'':'hidden'}>${notifCount>99?'99+':notifCount}</span></a>`;
  return `<div class="top"><a href="#/home" class="logo">${LG}<span>${esc(SITE_NAME)}</span></a><div class="row">${A?'':`<a href="#/recharge" class="wal">${N(u.wallet)} جنيه</a>`}${bell}<button class="th s2" onclick="miniSide()" aria-label="تصغير القائمة" title="تصغير القائمة">☰</button><button class="th" onclick="theme()" aria-label="الوضع الليلي">◐</button><button class="btn s ot" onclick="logout()">خروج</button></div></div><div class="lay ${A?'adm':''}"><nav class="side">${nav}</nav><main>${h}</main></div>`;
}

// ==================== 3. دوال الإدارة والتعديل ====================
let AT='main',AC='',EL='',QS=[],RES=[],PQ={},T={};
// 24: الصفحات
const PG={stu:0,res:0,tx:0},PGK={stu:'students',res:'results',tx:'tx'},SIZE=50;
const pager=(k,count=0)=>count>SIZE?`<div class="row sp" style="margin-top:10px"><button class="btn s ot" onclick="goPage('${k}',-1)" ${PG[k]?'':'disabled'}>السابق</button><span class="mu">صفحة ${PG[k]+1} من ${Math.ceil(count/SIZE)}</span><button class="btn s ot" onclick="goPage('${k}',1)" ${(PG[k]+1)*SIZE<count?'':'disabled'}>التالي</button></div>`:'';

const ATS=[['main','الرئيسية'],['stu','الطلاب'],['crs','المحتوى'],['qs','الامتحانات'],['tk','الدعم'],['cp','الأكواد'],['set','الإعدادات'],['log','السجل']];
const again=async()=>{await loadAdminData();render()};
const stu=id=>[...(state.adminData.students||[]),...(state.adminData.pending||[])].find(s=>s.id===id);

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
  +box(`الطلاب (${N(D.stuCount)})`,`<input id="sq_s" type="search" placeholder="ابحث بالاسم أو الرقم أو الكود أو الصف أو المحافظة" value="${esc(SQ)}" oninput="findS(this.value)"><button class="btn s ot" onclick="exportStudents()">تصدير Excel (CSV)</button><div id="stt">${st.map(x=>{return `<div class="li"><span><b>${esc(x.name)}</b>${x.is_banned?' 🚫':''}<br><span class="mu">${esc(x.phone)} · ${esc(x.grade||'')} · ${esc(x.governorate||'')} · ${N(x.wallet)} جنيه</span></span><span class="row"><button class="btn s" onclick="studentFile('${x.id}')">الملف</button><a class="btn s ot" target="_blank" rel="noopener" href="${waLink(x.parent_phone,parentMsg(x))}">ولي الأمر</a></span></div>`}).join('')||none(SQ?'مفيش نتيجة للبحث':'لسه مفيش طلاب')}</div>${pager('stu',D.stuCount)}`)},
 crs(D){const cs=D.allCourses||[],c=cs.find(x=>x.id===AC);
  return box('كورس جديد',`<input id="xt" placeholder="اسم الكورس"><div class="row"><select id="xg">${gradeOpts()}</select><input id="xp" type="number" placeholder="السعر (0 = مجاني)"><select id="xy"><option value="paid">مدفوع</option><option value="free">مجاني</option><option value="pack">باقة</option></select></div><input id="xi" type="hidden"><input id="xd" placeholder="وصف مختصر"><label>صورة غلاف الكورس (اختياري)</label><input id="ximg" type="file" accept="image/*"><input id="ximgurl" dir="ltr" placeholder="أو رابط صورة الغلاف (https://...)"><button class="btn" onclick="addCourse()">إضافة</button>`)
  +box('الكورسات',cs.map(x=>`<div class="li"><span class="row" style="gap:10px">${x.image_url?`<img src="${esc(x.image_url)}" alt="" style="width:56px;height:36px;object-fit:cover;border-radius:6px;flex:none">`:''}<span><b>${esc(x.title)}</b><br><span class="mu">${x.price>0?N(x.price)+' جنيه':'مجاني'}${x.is_hidden?' · مخفي':''}</span></span></span><span class="row"><button class="btn s" onclick="AC='${x.id}';again()">الحصص</button><button class="btn s ot" onclick="courseSetImage('${x.id}')">الصورة</button><button class="btn s ot" onclick="courseDays('${x.id}')">مدة الاشتراك</button><button class="btn s ot" onclick="courseSetPrice('${x.id}')">السعر</button><button class="btn s ot" onclick="courseHide('${x.id}',${!x.is_hidden})">${x.is_hidden?'إظهار':'إخفاء'}</button><button class="btn s r" onclick="courseDelete('${x.id}','${esc(x.title).replace(/'/g,'')}')">حذف</button></span></div>`).join('')||none('ضيف أول كورس'))
  +(c?box('حصص: '+esc(c.title),`<label>زرار «نسخ» ينسخ الحصة إلى:</label><select id="cpc">${cs.map(k=>`<option value="${k.id}" ${k.id===AC?'selected':''}>${esc(k.title)} (${esc(k.grade||'')})</option>`).join('')}</select>`+(state.lessons[AC]||[]).map(l=>`<div class="li"><span>${esc(l.title)}</span><span class="row"><button class="btn s" onclick="lessonForm('${l.id}')">تعديل</button><button class="btn s ot" onclick="lessonFree('${l.id}',${!l.is_free_preview})">${l.is_free_preview?'إلغاء المجانية':'خليها مجانية'}</button><button class="btn s ot" onclick="lessonCopy('${l.id}',this)">نسخ</button><button class="btn s r" onclick="lessonDel('${l.id}')">مسح</button></span></div>`).join('')+`<h3>حصة جديدة</h3><input type="hidden" id="xc" value="${c.id}"><input id="xlt" placeholder="عنوان الحصة"><input id="xlv" dir="ltr" placeholder="رابط يوتيوب أو Google Drive"><input id="xlv2" dir="ltr" placeholder="رابط سيرفر 2 (اختياري)"><input id="xunit" placeholder="الوحدة / الفصل (اختياري)"><input id="xmv" type="number" min="0" placeholder="أقصى عدد مشاهدات (فاضي = مفتوح)"><input id="xdur" type="number" min="1" placeholder="المدة بالدقائق (لـ Drive بس)"><input id="xlf" dir="ltr" placeholder="رابط الملزمة PDF"><label>أو ارفع الملزمة</label><input id="xpdf" type="file" accept="application/pdf"><input id="xdur" type="number" placeholder="المدة بالدقائق"><button class="btn" onclick="addLesson()">إضافة الحصة</button>`):'')},
 qs(D){const pend=D.essays||[];
  return examEditor()+box(`تصحيح المقالي (${pend.length})`,pend.map(r=>`<div class="gi"><b>${esc(r.profiles?.name)} — ${esc(resultTitle(r))}</b>${(r.questions_snapshot||[]).filter(x=>x.type==='essay').map(x=>`<p>${qText(x.question_text)} (${x.points} درجة)</p><div class="msg">${qText(r.answers?.[x.id]||'لم يجب')}</div>`).join('')}<div class="row"><input id="g${r.id}" type="number" placeholder="الدرجة"><button class="btn s ot" onclick="aiSuggest(this,${r.id})">🤖 اقتراح</button><button class="btn s" onclick="grade(${r.id})">اعتماد</button></div></div>`).join('')||none('مفيش حاجة مستنية'))
  +box('محاولات الغش (الخروج من الامتحان)','<div id="viol">جاري التحميل…</div>')
  +box('الدرجات',RES.filter(r=>r.status==='graded').map(r=>`<div class="li"><span>${esc(r.profiles?.name)}<br><span class="mu">${esc(resultTitle(r))}</span></span><b>${r.score}%</b></div>`).join('')||none('لسه مفيش درجات')+pager('res',D.resCount))},
 tk(D){return box('الدعم',(D.allTickets||[]).map(t=>`<div class="gi"><b>${esc(t.title)}</b> <span class="tag">${t.status==='closed'?'مغلق':t.status==='open'?'جديد':'تم الرد'}</span> ${t.type==='payment'?'<span class="tag" style="border-color:var(--g);color:var(--m)">طلب شحن</span>':''}<br><span class="mu">${esc(t.profiles?.name)} · ${esc(t.profiles?.phone)}</span>${thread(t.id)}<input id="r${t.id}" placeholder="رد الدعم"><div class="row">${t.type==='payment'&&t.status!=='closed'?`<button class="btn s" style="background:#168a4a;border-color:#168a4a" onclick="approvePaymentTicket(${t.id})">قبول وشحن الرصيد</button>`:''}<button class="btn s" onclick="reply(${t.id},1)">رد</button><button class="btn s ot" onclick="tkClose(${t.id})">إغلاق</button><button class="btn s r" onclick="ticketDelete(${t.id})">حذف</button></div></div>`).join('')||none('مفيش تيكيتات'))},
 cp(D){return box('أكواد الشحن','<div class="row"><label>العدد<input id="vn" type="number" value="50"></label><label>القيمة<input id="vv" type="number" value="100"></label><label>اسم الدفعة<input id="vb"></label></div><div class="row"><button class="btn" onclick="gen()">توليد وتنزيل PDF</button><button class="btn ot" onclick="vouchersPDF()">تنزيل آخر دفعة</button></div>')
  +box('كوبونات الخصم','<div class="row"><input id="xcc" dir="ltr" placeholder="الكود"><input id="xcv" type="number" placeholder="الخصم %"><input id="xmx" type="number" min="1" placeholder="عدد مرات الاستخدام"><button class="btn" onclick="addCp()">إنشاء</button></div>'+(D.coupons||[]).map(c=>`<div class="li"><b dir="ltr">${esc(c.code)}</b><span>${c.discount_percent}% · اتستخدم ${c.used_count??0} من ${c.max_uses??'∞'}</span></div>`).join(''))},
 set(){const s=state.settings||DEFAULT_SETTINGS;return box('إعدادات المنصة والصفحة الرئيسية',`<label>اسم المنصة</label><input id="st_name" value="${esc(s.site_name)}"><label>رقم الواتساب (بصيغة دولية بدون +)</label><input id="st_wa" dir="ltr" inputmode="numeric" value="${esc(s.whatsapp_number)}"><label>رابط قناة تليجرام</label><input id="st_tg" dir="ltr" value="${esc(s.telegram_url)}"><label>رقم فودافون كاش / إنستاباي (اتركه فارغاً لإخفاء كارت التحويل)</label><input id="st_pay" dir="ltr" value="${esc(s.pay_number)}"><label>العنوان الرئيسي في الصفحة الرئيسية</label><input id="st_ht" value="${esc(s.hero_title)}"><label>العنوان الفرعي في الصفحة الرئيسية</label><textarea id="st_hs" rows="3">${esc(s.hero_subtitle)}</textarea><label>صورة المدرس</label>${s.teacher_image?`<div style="margin:8px 0"><img src="${esc(s.teacher_image)}" alt="صورة المدرس" style="max-width:220px;max-height:220px;object-fit:cover;border-radius:12px;border:1px solid var(--bd);display:block"></div>`:''}<input id="st_tfile" type="file" accept="image/*"><input id="st_timg" dir="ltr" value="${esc(s.teacher_image)}" placeholder="أو رابط صورة المدرس (https://...)"><div class="row" style="margin-top:12px"><button id="saveSetBtn" class="btn" onclick="saveSettings()">حفظ الإعدادات</button></div>`)},
 log(D){return box('المعاملات المالية',D.txErr||((D.tx||[]).map(t=>`<div class="li"><span>${esc(t.profiles?.name||'—')} <small class="mu">${esc(t.profiles?.phone||'')}</small><br><span class="mu">${esc(t.note||'')} · ${new Date(t.created_at).toLocaleString('ar-EG')}</span></span><b dir="ltr">${N(t.amount)}</b></div>`).join('')||none('مفيش معاملات'))+pager('tx',D.txCount))+box('سجل النشاطات الإدارية',(D.audit||[]).map(a=>{const title=a.action||a.event||a.type||'عملية',detail=a.details?JSON.stringify(a.details):(a.note||'');return `<div class="li" style="align-items:flex-start"><div style="flex:1"><b>${esc(title)}</b>${detail?`<br><small class="mu" dir="ltr" style="word-break:break-word">${esc(detail)}</small>`:''}</div><small class="mu">${a.created_at?new Date(a.created_at).toLocaleString('ar-EG'):''}</small></div>`}).join('')||none('لا توجد عمليات مسجلة بعد'))}
};

// ==================== 5. ملفات PDF والشهادات ====================
let LAST=null;

// ==================== 6. صفحات الطالب ====================

const SV={
 courses(a){const t=a==='mine'||!a?'mine':'all',L=state.courses.filter(c=>t==='all'||enrolled(c.id));F={q:'',g:'الكل'};PT={base:c=>L.includes(c),card:cardC};return `<div class="tabs">${[['mine','كورساتي'],['all','كل الكورسات']].map(x=>`<a class="${t===x[0]?'on':''}" href="#/courses/${x[0]}">${x[1]}</a>`).join('')}</div>${t==='all'?fbar():''}<div class="grid" id="cg">${L.map(cardC).join('')||'<div class="card">لسه مفيش كورسات هنا</div>'}</div>`},
 recharge(a,u){return `<div class="resume"><div><span>رصيدك</span><h1>${N(u.wallet)} جنيه</h1></div></div>${box('اشحن بكود','<input id="vc" dir="ltr" placeholder="اكتب كود الشحن"><p class="err" id="e"></p><button class="btn b" onclick="redeem()">شحن</button>')}${payCard()}${box('سجل العمليات',state.transactions.map(x=>`<div class="li"><span>${esc(x.note||x.type)}</span><b class="${x.amount>0?'ok':'err'}">${x.amount}</b></div>`).join('')||none('لسه مفيش عمليات'))}`},
 notifications(){return box('الإشعارات',`<div class="row sp" style="margin-bottom:10px"><span class="mu">تنبيهات الحساب والدرجات والشحن</span><button class="btn s ot" onclick="markAllNotifsRead()">تحديد الكل كمقروء</button></div><div id="notifList">${notifListHTML()}</div>`)},
 tickets(){return box('محتاج مساعدة؟','<select id="ty"><option value="content">سؤال في المادة</option><option value="technical">مشكلة تقنية</option><option value="payment">مشكلة في الدفع</option></select><input id="tt" placeholder="العنوان"><textarea id="tb" placeholder="اكتب سؤالك"></textarea><button class="btn" onclick="newTk()">إرسال</button>')+state.tickets.map(t=>box(esc(t.title),`<span class="tag">${t.status==='closed'?'مغلق':t.status==='open'?'مستني الرد':'تم الرد'}</span>${thread(t.id)}${t.status==='closed'?'':`<input id="r${t.id}" placeholder="رد..."><button class="btn s" onclick="reply(${t.id},0)">إرسال</button>`}`)).join('')},
 account(a,u){return box(esc(u.name),`<p class="mu">${u.phone} · كود ${esc(u.student_code)}<br>ولي الأمر ${esc(u.parent_phone||'—')}</p><button class="btn s ot" onclick="editMe()">تعديل بياناتي</button>`)+resultsBox()+box('معاملاتي',(state.transactions.map(t=>`<div class="li"><span>${esc(t.note||'حركة محفظة')}<br><small class="mu">${new Date(t.created_at).toLocaleDateString('ar-EG')}</small></span><b dir="ltr">${N(t.amount)}</b></div>`).join('')||none('مفيش معاملات'))+(state.transactions.length&&state.transactions.length%20===0?'<button class="btn s ot" onclick="moreTx(this)">عرض المزيد</button>':''))+box('تغيير كلمة المرور','<input id="newPass" type="password" placeholder="الجديدة"><input id="confirmPass" type="password" placeholder="تأكيدها"><p class="err" id="passError"></p><button class="btn" onclick="changePassword()">حفظ</button>')+`<p style="margin-top:24px;text-align:center"><button class="btn s r" onclick="deleteMe()">حذف حسابي</button></p>`}
};

// ==================== 7. الراوتر وقاعة المشاهدة والتشغيل النهائي ====================
let opening=0;

function render(){
  const app=$('#app'),[r,a]=H(),u=me();clearInterval(window.xt);
  if(r!=='class'){clearInterval(pl.i);pl.i=null}
  updateFloat();
  if(r==='preview'){const[,cid,lid]=H();app.innerHTML=previewPage(cid,lid);return}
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
      const dn=ls.filter(l=>state.progress[l.id]?.is_done).length,pc=ls.length?Math.round(dn/ls.length*100):0;
      let ph='';
      if(cur&&state.curMedia){
        const m=state.curMedia;
        ph=`<div class="pl" data-lid="${cur.id}" oncontextmenu="return false"><div class="wm" id="wm">${esc(u.name)} | ${esc(u.phone)} | ${esc(u.student_code)}</div></div><small class="mu" id="vleft"></small> <button class="btn s ot" id="starBtn" onclick="lessonStar('${cur.id}')">${isMarked(cur.id)?'★ في المفضلة':'☆ أضف للمفضلة'}</button><div class="card" style="margin-top:14px"><div class="tabs" id="ctabs" style="margin-bottom:14px"><a href="javascript:void(0)" data-tab="pdf" class="${CTAB==='pdf'?'on':''}" onclick="setCTab('pdf','${cur.id}')">📄 الملزمة PDF</a><a href="javascript:void(0)" data-tab="exam" class="${CTAB==='exam'?'on':''}" onclick="setCTab('exam','${cur.id}')">📝 الواجب / الامتحان</a><a href="javascript:void(0)" data-tab="notes" class="${CTAB==='notes'?'on':''}" onclick="setCTab('notes','${cur.id}')">🗒️ ملاحظاتي</a></div><div id="cpanel">${courseTabBody(cur,m,CTAB)}</div></div>`;
      }else ph=`<div class="card" style="padding:36px 20px;text-align:center"><h2>${ls.length?'اختر حصة من القائمة لبدء المشاهدة':'لا توجد حصص مضافة في هذا الكورس بعد'}</h2><p class="mu">${ls.length?'اضغط على أي حصة متاحة ▶️ في القائمة الجانبية.':'تابع الكورس قريباً عند إضافة المحتوى.'}</p></div>`;
      const sb=unitsHTML(ls,cur);
      o=`<div class="row sp" style="margin-bottom:14px"><div><a href="#/courses/mine" class="btn s ot">← كورساتي</a><h1 style="margin:8px 0 0;font-size:24px">${esc(c.title)}</h1>${cur?`<p class="mu" style="font-size:14px">${esc(cur.title)}</p>`:''}</div></div><div class="cls"><div>${ph}</div><aside class="card" style="padding:14px"><div class="row sp" style="margin-bottom:8px"><h3 style="font-size:16px">محتوى الكورس</h3><span class="tag">${dn} / ${ls.length}</span></div><div class="pb" style="margin-bottom:10px"><i style="width:${pc}%"></i></div><div>${sb}</div></aside></div>`;
    }
    else if(r==='exam')o=examPage(a);
    else if(r==='review')o=reviewPage(a);
    else if(SV[r])o=SV[r](a,u);
    else if(r==='admin'){if(u.role!=='admin'){location.hash='#/home';return}o=adminP()}
    app.innerHTML=shell(o,r,u);
  }catch(e){console.error(e);location.hash='#/home';return}
  if(r==='class'){guard();const p=$('.pl');if(p)p.dataset.lid=a;if(CTAB==='notes')loadLessonNotes(a);}
  if(r==='home'||r==='courses'||r==='course')$('main')?.insertAdjacentHTML('afterbegin',expiryNotice(r==='course'?a:''));
  newsBar();focusButton();
  if(r==='notifications')refreshNotifications();
  q$('.ic').forEach(e=>{const n=EM[e.textContent.trim()];if(n)e.innerHTML=I(n)});
}

// ==================== 8. التشغيل، المراقبة، والأنيميشن ====================
document.documentElement.dataset.t=localStorage.th||'';
addEventListener('hashchange',()=>{if(H()[0]==='admin'&&me()?.role==='admin')tab(AT);else render()});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');e.target.querySelectorAll('[data-n]').forEach(cnt);io.unobserve(e.target)}}),{threshold:.1});

setTimeout(async()=>{
  new MutationObserver(()=>document.querySelectorAll('.rv:not(.in)').forEach(e=>io.observe(e))).observe($('#app'),{childList:true,subtree:true});
  const topBtn=document.getElementById('backTop'),updateTop=()=>topBtn?.classList.toggle('visible',window.scrollY>420);
  addEventListener('scroll',updateTop,{passive:true});updateTop();topBtn?.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
  await fetchSettings();
  const r=await MT.restore(()=>{toast('تم فتح الحساب من جهاز آخر');logout()});
  if(r.ok){state.user=r.data;if(state.user.role==='admin')await loadAdminData()}
  await syncAll();
  const l=$('#ld');if(l){l.style.opacity=0;setTimeout(()=>l.remove(),400)}
  setInterval(()=>{const w=$('#wm');if(w){w.style.left=Math.random()*70+'%';w.style.top=Math.random()*80+'%'}},5000);
},0);

document.addEventListener('mousemove',e=>{const h=e.target.closest&&e.target.closest('.hh');if(!h)return;const r=h.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;h.style.setProperty('--ry',(-8+x*16)+'deg');h.style.setProperty('--rx',(4-y*12)+'deg')});
document.addEventListener('click',e=>{const summary=e.target.closest('.faq-item summary');if(!summary)return;const cur=summary.parentElement;document.querySelectorAll('.faq-item[open]').forEach(it=>{if(it!==cur)it.removeAttribute('open')})});
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){const s=document.querySelector('#sq');if(s){e.preventDefault();s.focus();s.scrollIntoView({behavior:'smooth',block:'center'})}}});

// 124: دليل المدرس
ATS.push(['help','الدليل']);
AI.help='book';
AV.help=()=>box('دليل الاستخدام السريع',[
  ['الطلاب','وافق على الطلبات الجديدة، وافتح «الملف» للشحن والاشتراك والحظر.'],
  ['المحتوى','أضف الكورس الأول، وبعدين الحصص. «نسخ» ينقل الحصة بأسئلتها لكورس تاني.'],
  ['الامتحانات','اختار الحصة واكتب الأسئلة، وصحح المقالي من نفس الصفحة.'],
  ['الدعم','رد على التيكيتات وراجع طلبات الشحن. اتأكد من التحويل قبل القبول.'],
  ['الأكواد','ولّد كروت الشحن وكوبونات الخصم.']
].map(([t,d])=>`<h3>${t}</h3><p class="mu">${d}</p>`).join(''));

// 75: رسم تطور المستوى
const accountBase=SV.account;
SV.account=(a,u)=>{
  const done=state.results.filter(x=>x.status==='graded').slice(0,10).reverse();
  return accountBase(a,u)+(done.length?box('تطور مستواك (آخر '+done.length+' محاولات)',done.map(x=>`<div class="gi"><div class="row sp"><span>${lt(x.lesson_id)}</span><b>${+x.score}%</b></div><div class="pb"><i style="width:${+x.score}%"></i></div></div>`).join('')):'');
};

// 95 + 97 + 109
const stuBase=AV.stu;
AV.stu=D=>{
  const gl=grades(), cs=D.allCourses||[];
  return stuBase(D)
  +box('عملية جماعية',`<select id="bg"><option value="">كل الطلاب المقبولين</option>${gl.map(g=>`<option>${esc(g)}</option>`).join('')}</select><select id="ba" onchange="$('#bc').hidden=!/enroll/.test(this.value);$('#bv').hidden=!/notify|charge/.test(this.value)"><option value="notify">إرسال إشعار</option><option value="charge">شحن رصيد</option><option value="enroll">تفعيل كورس</option><option value="unenroll">إلغاء كورس</option><option value="grade">نقل لصف</option><option value="ban">حظر</option><option value="unban">فك الحظر</option></select><select id="bgr" aria-label="الصف الجديد">${gradeOpts()}</select><select id="bin"><option value="">من غير فلتر كورس</option>${cs.map(c=>`<option value="${c.id}">المشتركين في: ${esc(c.title)}</option>`).join('')}</select><select id="bc" hidden>${cs.map(c=>`<option value="${c.id}">${esc(c.title)}</option>`).join('')}</select><input id="bv" placeholder="نص الإشعار، أو المبلغ بالجنيه"><button class="btn" onclick="bulkRun(this)">تنفيذ</button>`)
  +box('تقرير المتأخرين',`<select id="abc">${cs.map(c=>`<option value="${c.id}">${esc(c.title)}</option>`).join('')}</select><button class="btn" onclick="absentReport()">اعرض المشتركين اللي ما كملوش كل الحصص</button><div id="abr"></div>`);
};

// 92 + 93
const stuBase2=AV.stu;
AV.stu=D=>stuBase2(D)+box('تعديل صف أو إلغاء اشتراك',`<select id="xs">${(D.students||[]).map(s=>`<option value="${s.id}">${esc(s.name)} - ${esc(s.phone)}</option>`).join('')}</select><div class="row"><select id="xgr">${gradeOpts()}</select><button class="btn" onclick="setGrade()">غيّر الصف</button></div><div class="row"><select id="xun">${(D.allCourses||[]).map(c=>`<option value="${c.id}">${esc(c.title)}</option>`).join('')}</select><input id="xrf" type="number" min="0" placeholder="مبلغ الاسترجاع (0 لو مفيش)"><button class="btn r" onclick="unenroll(this)">إلغاء الاشتراك</button></div>`);

// 57: الرئيسية
const homeBase=homeP;
homeP=u=>{setTimeout(loadToday);return homeBase(u)+box('التزامك اليومي','<div id="today">جاري التحميل…</div>')};

// 58+61+62: صفحات الطالب الجديدة
SV.bookmarks=()=>{setTimeout(loadMarks);return box('الحصص المحفوظة','<div id="mkl">جاري التحميل…</div>')+box('الأسئلة الصعبة','<div id="mkq"></div>')};
SV.plan=()=>{const cs=myCourses();if(!cs.length)return box('منظم المذاكرة',none('اشترك في كورس الأول'));setTimeout(loadPlan);
  return box('منظم المذاكرة الأسبوعي',`<select id="plc" onchange="loadPlan()">${opts(cs)}</select><div id="pld" class="row" style="flex-wrap:wrap">${DAYS.map((d,i)=>`<label><input type="checkbox" value="${i}"> ${d}</label>`).join('')}</div><label>عدد الحصص في اليوم<input id="pln" type="number" min="1" max="10" value="1"></label><button class="btn" onclick="savePlan()">احفظ الخطة</button>`)+box('جدولك','<div id="plo"></div>')};
SV.rewards=(a,u)=>{setTimeout(loadRewards);const s=state.settings,paid=state.courses.filter(c=>c.price>0&&!c.is_hidden);
  return box('استبدال النقاط',`<p>نقاطك المتاحة: <b id="pts">…</b> · كل ${N(s.points_per_pound)} نقطة = 1 جنيه في المحفظة</p><input id="rdp" type="number" min="0" step="${s.points_per_pound}" placeholder="عدد النقاط"><button class="btn" onclick="redeemPoints()">استبدال</button>`)
  +box('اهدي كورس لصاحبك',`<select id="gfc">${paid.map(c=>`<option value="${esc(c.id)}">${esc(c.title)} — ${N(c.price)} جنيه</option>`).join('')}</select><input id="gfp" dir="ltr" inputmode="tel" placeholder="رقم موبايل صاحبك المسجل"><button class="btn" onclick="giftCourse(this)">إهداء من محفظتي</button>`)
  +box('ادعُ صحابك',`<p>كودك: <b>${esc(u.student_code)}</b> · بتاخد ${N(s.referral_percent)}% من أول اشتراك مدفوع لصاحبك</p><p class="mu" id="refs"></p><button class="btn ot" onclick="shareRef()">انسخ رابط الدعوة</button>`)};
const accountBase5=SV.account;
SV.account=(a,u)=>accountBase5(a,u)+(u.role==='admin'?'':box('سؤال الأمان (لاستعادة كلمة المرور)','<input id="sq_q" placeholder="سؤال محدش يعرف إجابته غيرك"><input id="sq_a" placeholder="الإجابة"><input id="sq_p" type="password" placeholder="كلمة المرور الحالية"><button class="btn" onclick="saveSecurity()">حفظ</button>'));

// 66+68
SV.exams=()=>{setTimeout(loadExams);return card('الامتحانات الشاملة','<div id="exl">جاري التحميل…</div>')};
SV.mistakes=()=>{setTimeout(loadMistakes);return card('بنك غلطاتي','<div id="mst">جاري التحميل…</div>')};
const homeExams=homeP;
homeP=u=>{const now=Date.now(),next=(state.exams||[]).filter(e=>Date.parse(e.starts_at)+e.minutes*60000>now&&(!e.grade||e.grade===u.grade)).pop();
  return (next?card('📅 امتحان شامل قادم',`<p><b>${esc(next.title)}</b> · ${new Date(next.starts_at).toLocaleString('ar-EG',{dateStyle:'full',timeStyle:'short'})}</p><a class="btn" href="#/exams">التفاصيل</a>`):'')+homeExams(u)};

adminExtras();
finalExtras();
centerExtras();

// 59+61+62: إعدادات
const setRules=AV.set;
AV.set=D=>{const s=state.settings;setTimeout(loadUnbinds);return setRules(D)+box('الجهاز والنقاط والإحالة',`<label><input type="checkbox" id="st_bind" ${s.device_bind?'checked':''}> ربط حساب الطالب بجهاز واحد</label><label>نسبة عمولة الإحالة %<input id="st_refp" type="number" min="0" max="100" value="${s.referral_percent}"></label><label>كام نقطة = 1 جنيه (0 = إيقاف)<input id="st_ppp" type="number" min="0" value="${s.points_per_pound}"></label><button class="btn" onclick="saveRules()">حفظ</button>`)+box('طلبات فك ربط الأجهزة','<div id="unb">جاري التحميل…</div>')};

// 26: تنظيف السجل
const logBase=AV.log;
AV.log=D=>box('تنظيف','<p class="mu">يمسح الإشعارات المقروءة وسجل النشاط الأقدم من 30 يوم</p><button class="btn r" onclick="cleanup()">نظف الآن</button>')+logBase(D);

// 27: أرشفة نتائج العام اللي خلص
const setArch=AV.set;
AV.set=D=>setArch(D)+box('أرشفة نتائج الامتحانات','<p class="mu">ينقل النتائج المصححة الأقدم من التاريخ للأرشيف، وتختفي من عند الطلاب. اعملها بعد نهاية العام.</p><input id="arcd" type="date"><button class="btn r" onclick="archiveResults(this)">أرشفة</button>');

let SHOWN=20;

// 38

// 34+35+36
const setContent=AV.set;
AV.set=D=>{
  const s=state.settings,cur={
    grades:s.grades?.length?s.grades:DEFAULT_GRADES,
    features:s.features??FT.map(([icon,title,text])=>({icon,title,text})),
    faq:s.faq??FAQ.map(([q,a])=>({q,a})),
    socials:s.socials??[]};
  return setContent(D)+box('الصفوف ومحتوى الصفحة الرئيسية',`<label>كود الدولة<input id="st_cc" dir="ltr" inputmode="numeric" value="${esc(s.country_code)}"></label><label>صيغة الرقم المحلي (regex)<input id="st_pp" dir="ltr" value="${esc(s.phone_pattern)}"></label>`
    +Object.keys(EDIT).map(k=>`<h3>${EDIT[k][0]}</h3><div id="ed_${k}">${cur[k].map(v=>editRow(k,v)).join('')}</div><button class="btn s ot" onclick="addRow('${k}')">إضافة</button>`).join('')
    +'<p class="mu">تغيير اسم صف مش بيعدّل الطلاب والكورسات المسجلين عليه.</p><button class="btn b" onclick="saveContent(this)">حفظ المحتوى</button>');
};

// 11: منع النسخ واللصق في الامتحان والمشاهدة
['copy','cut','paste'].forEach(t=>document.addEventListener(t,e=>{if(['exam','class','course'].includes(H()[0]))e.preventDefault()}));

// 111: الترحيل السنوي
const stuBase4=AV.stu;
AV.stu=D=>stuBase4(D)+box('الترحيل السنوي','<p class="mu">كل صف يتنقل للي بعده في ترتيب الصفوف بالإعدادات. راجع الترتيب ونفّذه مرة في السنة</p><button class="btn r" onclick="promote(this)">رحّل الطلاب</button>');

// 57 + 62: مهام اليوم ومنظم الأسبوع
const homeBase5=homeP;
homeP=u=>{
  const left=state.courses.filter(c=>enrolled(c.id)).flatMap(c=>state.lessons[c.id]||[]).filter(l=>!state.progress[l.id]?.is_done);
  const days=['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس'], per=Math.ceil(left.length/days.length);
  let todo='';try{todo=localStorage.getItem('mt_todo_'+u.id)||''}catch(e){}
  return homeBase5(u)
  +(left.length?box('خطة الأسبوع',days.map((d,i)=>{const x=left.slice(i*per,(i+1)*per);return x.length?`<div class="li"><b>${d}</b><span>${x.map(l=>esc(l.title)).join('، ')}</span></div>`:''}).join('')):'')
  +box('مهامي',`<textarea rows="3" oninput="saveTodo(this.value)">${esc(todo)}</textarea>`);
};

// 102: ترتيب الحصص
const crsBase=AV.crs;
AV.crs=D=>{
  const ls=state.lessons[AC]||[];
  return crsBase(D)+(AC&&ls.length>1?box('ترتيب الحصص',ls.map((l,i)=>`<div class="li"><span>${esc(l.title)}</span><span class="row"><button class="btn s ot" onclick="moveLesson(${i},-1)" ${i?'':'disabled'}>↑</button><button class="btn s ot" onclick="moveLesson(${i},1)" ${i<ls.length-1?'':'disabled'}>↓</button></span></div>`).join('')):'');
};
let moving=false;

// 94: سجل الطالب
const stuBase5=AV.stu;
AV.stu=D=>stuBase5(D)+box('سجل نشاط طالب',`<select id="tls">${(D.students||[]).map(s=>`<option value="${s.id}">${esc(s.name)} - ${esc(s.phone)}</option>`).join('')}</select><button class="btn" onclick="timeline()">اعرض</button><div id="tl"></div>`);

// 49: زر أنهيت المشاهدة
new MutationObserver(()=>{
  const p=document.querySelector('#app .pl[data-lid]');
  if(!p||document.getElementById('finb')||!p.querySelector('iframe[src*="drive.google"]'))return;
  const b=document.createElement('button');
  b.id='finb';b.className='btn ot b';b.textContent='أنهيت المشاهدة';
  b.onclick=()=>{if(pl.lid!==p.dataset.lid)return toast('شغّل الفيديو الأول');b.disabled=true;fin()};
  p.after(b);
}).observe(document.getElementById('app'),{childList:true,subtree:true});
