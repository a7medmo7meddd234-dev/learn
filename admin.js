/* دوال لوحة التحكم (مقسّم من app-views.js) */
async function goPage(k,d){PG[k]=Math.max(0,PG[k]+d);T[PGK[k]]=0;await loadAdminData(true);render()}
function tab(x){AT=x;render();loadAdminData(true).then(n=>{if((n||['crs','qs','tk','log'].includes(x))&&AT===x&&H()[0]==='admin'&&!$('.mdl')&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))render()})}
async function loadAdminData(lazy){
  if(state.user?.role!=='admin')return false;if(!lazy)T={};
  const D=state.adminData,q=MT.sb;
  const L={
    students:async()=>{
      const [a,p]=await Promise.all([MT.admin.studentsPage(SQ,PG.stu,SIZE,SF),MT.admin.pendingStudents()]);
      D.students=a.data?.rows||[];D.stuCount=a.data?.count||0;D.pending=p.data||[];
      const ids=D.students.map(s=>s.id);
      D.stuRes=ids.length?(await q.from('exam_results').select('user_id,lesson_id,score,status').in('user_id',ids).order('created_at',{ascending:false}).limit(1000)).data||[]:[];
    },
    courses:async()=>{D.allCourses=(await q.from('courses').select('*').order('sort_order')).data||[]},
    essays:async()=>{D.essays=(await MT.admin.pendingEssays()).data||[]},
    tickets:async()=>{D.allTickets=(await q.from('tickets').select('*, profiles(name, phone)').order('created_at',{ascending:false})).data||[]},
    results:async()=>{const r=await MT.admin.page('exam_results','*, profiles(name)',PG.res,SIZE,x=>x.eq('status','graded'));RES=r.data?.rows||[];D.resCount=r.data?.count||0},
    tx:async()=>{const r=await MT.admin.page('transactions','*, profiles(name, phone)',PG.tx,SIZE);D.tx=r.data?.rows||[];D.txCount=r.data?.count||0;D.txErr=r.ok?'':'تعذر تحميل المعاملات'},
    coupons:async()=>{D.coupons=(await MT.admin.coupons()).data||[]},
    settings:async()=>{await fetchSettings()},
    audit:async()=>{const r=await MT.admin.auditLog();D.audit=r.ok?(r.data||[]):[]},
    finStats:async()=>{const r=await q.rpc('mt_financial_stats');D.finStats=r.data||{};if(r.error)toast('شغّل ملف 09 في Supabase')}
  };
  const need={main:['essays','tickets','finStats'],stu:['students','courses'],crs:['courses'],qs:['courses','essays','results'],tk:['tickets'],cp:['coupons'],set:['settings'],log:['audit','tx']}[AT]||[];
  const old=need.filter(k=>!T[k]||Date.now()-T[k]>60000);
  await Promise.all(old.map(async k=>{await L[k]();T[k]=Date.now()}));
  if(AT==='crs'&&AC)state.lessons[AC]=(await MT.lessons(AC)).data||[];
  if(AT==='qs'&&EL)QS=(EL.startsWith('x')?(await MT.sb.from('questions').select('*').eq('exam_id',EL).order('sort_order').order('id')).data:(await MT.admin.questions(EL)).data)||[];
  if(AT==='qs')await Promise.all((D.essays||[]).filter(x=>x.lesson_id).map(async x=>{PQ[x.lesson_id]=(await MT.admin.questions(x.lesson_id)).data||[]}));
  if(AT==='tk')await msgs(D.allTickets||[]);
  return old.length>0;
}
async function deleteStudent(id){const s=stu(id);if(!s||!await modal({t:'حذف حساب '+s.name,m:'حذف نهائي من النظام كله. متأكد؟',y:'متابعة'}))return;const r=await callDelete({studentId:id});if(!r.ok)return toast(r.msg);toast('تم حذف الحساب ✅');await loadAdminData();render()}
async function approveStudent(id){const r=await MT.sb.rpc('admin_approve',{p_user:id});if(r.error)return toast('فشل التفعيل');await notifySafe(id,'تم تفعيل حسابك 🎉',`أهلاً بك في ${SITE_NAME}، يمكنك الآن بدء المذاكرة.`);toast('تم قبول الطالب ✅');await loadAdminData();render()}
async function rejectStudent(id){if(!await modal({t:'رفض الطلب',m:'هيتمسح الحساب خالص من الداتا بيس.',y:'ارفض واحذف'}))return;const r=await callDelete({studentId:id});if(!r.ok)return toast(r.msg);toast('تم الرفض والحذف');await loadAdminData();render()}
async function studentForm(s){const o=await form('تعديل البيانات',[['name','الاسم',s.name],['parent_phone','رقم ولي الأمر',s.parent_phone]]);if(!o)return;if(!o.name||!validPhone(o.parent_phone))return toast('راجع الاسم ورقم ولي الأمر');return o}
async function editStudent(id){const s=stu(id),o=s&&await studentForm(s);if(!o)return;const r=await MT.sb.rpc('admin_update_student',{p_user:id,p_name:o.name,p_parent:o.parent_phone});if(bad(r))return alertM('فشل التعديل',bad(r));toast('تم ✅');await loadAdminData();render()}
function parentMsg(s){const g=(state.adminData.stuRes||[]).filter(r=>r.user_id===s.id).slice(0,5).map(r=>`• ${allLessons().find(l=>l.id===r.lesson_id)?.title||'واجب'}: ${r.status==='graded'?r.score+'%':'قيد التصحيح'}`);return `تقرير الطالب ${s.name}\nالنقاط: ${s.points}\n${g.length?'آخر الدرجات:\n'+g.join('\n'):'لسه ما حلش واجبات'}`}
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
async function lessonForm(id){
  const l=(state.lessons[AC]||[]).find(x=>x.id===id);
  const m=id?(await MT.sb.from('lesson_media').select('*').eq('lesson_id',id).maybeSingle()).data:null;
  const o=await form(id?'تعديل الحصة':'حصة جديدة',[['title','العنوان',l?.title],['v','رابط الفيديو',m?.video_url],['p','رابط الملزمة',m?.pdf_url],['d','المدة بالدقائق (تلقائي لليوتيوب)',l?.duration],['v2','رابط سيرفر 2 (اختياري)',m?.video_url2],['u','الوحدة / الفصل',l?.unit],['mv','أقصى عدد مشاهدات (0 = مفتوح)',l?.max_views]]);
  if(!o?.title)return;
  if(o.v&&o.v!==m?.video_url&&!ytid(o.v)&&!gdid(o.v))return toast('الفيديو لازم يكون رابط يوتيوب أو Google Drive');
  if(o.v2&&o.v2!==m?.video_url2&&!ytid(o.v2)&&!gdid(o.v2))return toast('رابط سيرفر 2 لازم يكون يوتيوب أو Drive');
  const extra={unit:o.u?.trim()||null,max_views:Math.max(0,Math.floor(+o.mv||0))||null};
  const ls=state.lessons[AC]||[],prev=ls[ls.length-1],lid=id||'l'+Date.now();
  const r=id?await MT.sb.from('lessons').update({title:o.title,duration:+o.d||l?.duration||120,...extra}).eq('id',id):await MT.sb.from('lessons').insert({id:lid,course_id:AC,title:o.title,duration:+o.d||120,pre_lesson_id:prev?.id||null,min_score:prev?PASS:0,sort_order:(prev?.sort_order||0)+1,...extra});
  if(r.error)return alertM('فشل الحفظ',r.error.message);
  const md=await MT.sb.from('lesson_media').upsert({lesson_id:lid,video_url:o.v||null,video_url2:o.v2||null,pdf_url:o.p||null});
  const sec=await ytDuration(o.v);if(sec)await MT.sb.rpc('mt_set_duration',{p_lesson_id:String(lid),p_sec:sec});
  if(md.error)await alertM('الحصة اتحفظت بس الفيديو لأ',md.error.message);
  again();
}
async function lessonDel(id){if(!await modal({t:'مسح الحصة',m:'هتتمسح بأسئلتها ودرجات الطلاب فيها.',y:'امسح'}))return;const r=await MT.sb.rpc('admin_delete_lesson',{p_id:id});if(r.error)return alertM('المسح فشل',r.error.message);toast('تم المسح ✅');again()}
async function addLesson(){
  const cid=$('#xc').value,t=$('#xlt').value.trim();const v=$('#xlv').value.trim(),fl=$('#xpdf')?.files[0];let f=$('#xlf').value.trim();
  if(!cid||!t)return toast('اختار الكورس واكتب عنوان المحاضرة');
  if(v&&!ytid(v)&&!gdid(v))return toast('الفيديو لازم يكون رابط يوتيوب أو Google Drive');
  if(fl){toast('جاري رفع الملزمة...');const up=await uploadMedia(fl,'pdfs');if(!up.ok)return toast(up.msg);f=up.url}
  const ls=state.lessons[cid]||[],pv=ls[ls.length-1],lid='l'+Date.now();
  const sec=await ytDuration(v);
  const r=await MT.admin.saveLesson({id:lid,course_id:cid,title:'المحاضرة '+(ls.length+1)+': '+t,duration:sec?Math.max(1,Math.round(sec/60)):+$('#xdur').value||120,duration_sec:sec||null,unit:$('#xunit').value.trim()||null,max_views:+$('#xmv').value||null,pre_lesson_id:pv?pv.id:null,min_score:pv?PASS:0,sort_order:ls.length+1});
  if(!r.ok)return toast(r.msg);await MT.admin.saveMedia({lesson_id:lid,video_url:v||null,video_url2:ytid($('#xlv2').value)||gdid($('#xlv2').value)?$('#xlv2').value.trim():null,pdf_url:f||null});toast('تمت إضافة المحاضرة ✅');await syncAll(true);again();
}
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
async function addCp(){const c=$('#xcc').value.trim().toUpperCase(),p=+$('#xcv').value;if(!c||!(p>=1&&p<=100))return toast('بيانات الكوبون غير صحيحة');const r=await MT.admin.saveCoupon({code:c,discount_percent:p,max_uses:Math.floor(+$('#xmx').value)||500});if(!r.ok)return toast(r.msg);toast('تم إنشاء الكوبون ✅');await loadAdminData();render()}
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
function adminP(){if(!AV[AT])AT='main';return `<h1>${ATS.find(x=>x[0]===AT)[1]}</h1>`+AV[AT](state.adminData)}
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
async function everyone(){const r=await MT.admin.allStudents();if(!r.ok){toast(r.msg);return[]}return r.data}
async function exportStudents(){
  const all=await everyone();if(!all.length)return;
  const cols=[['name','الاسم'],['phone','الموبايل'],['parent_phone','ولي الأمر'],['student_code','الكود'],['grade','الصف'],['governorate','المحافظة'],['wallet','الرصيد'],['points','النقاط']];
  const cell=x=>{let s=String(x??'');if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
  const rows=[cols.map(c=>cell(c[1])),...all.map(u=>cols.map(c=>cell(u[c[0]])))];
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  a.download='students.csv';document.body.append(a);a.click();a.remove();
}
async function lessonCopy(id,btn){
  const to=$('#cpc').value,src=(state.lessons[AC]||[]).find(l=>l.id===id);
  if(!src||!to)return;
  btn.disabled=true;
  try{
    const media=await MT.sb.from('lesson_media').select('*').eq('lesson_id',id).maybeSingle();
    const qs=await MT.admin.questions(id), old=await MT.lessons(to);
    if(media.error||!qs.ok||!old.ok)return toast('تعذر قراءة الحصة، ماتنسخش حاجة');
    const prev=old.data[old.data.length-1],lid='l'+Date.now();
    const r=await MT.sb.from('lessons').insert({id:lid,course_id:to,title:src.title,duration:src.duration,duration_sec:src.duration_sec,unit:src.unit,max_views:src.max_views,pre_lesson_id:prev?.id||null,min_score:prev?src.min_score||0:0,sort_order:(prev?.sort_order||0)+1});
    if(r.error)return alertM('فشل النسخ',r.error.message);
    let err=null;
    if(media.data)err=(await MT.sb.from('lesson_media').insert({...media.data,lesson_id:lid})).error;
    if(!err&&qs.data.length)err=(await MT.sb.from('questions').insert(qs.data.map(({id,created_at,...q})=>({...q,lesson_id:lid})))).error;
    if(err)await alertM('الحصة اتنسخت ناقصة، امسحها وجرب تاني',err.message);
    else toast('تم النسخ ✅');
    await again();
  }finally{btn.disabled=false}
}
async function bulkRun(btn){
  const g=$('#bg').value, act=$('#ba').value, val=$('#bv').value.trim(), course=$('#bc').value;
  let list=(await everyone()).filter(s=>(act==='unban'?s.is_banned:!s.is_banned)&&(!g||s.grade===g));
  const inCourse=$('#bin').value,newGrade=$('#bgr').value;
  if(inCourse){
    const ids=new Set();
    for(let from=0;;from+=1000){
      const en=await MT.sb.from('enrollments').select('user_id').eq('course_id',inCourse).order('user_id').range(from,from+999);
      if(en.error)return toast('تعذر تحميل المشتركين');
      en.data.forEach(e=>ids.add(e.user_id));
      if(en.data.length<1000)break;
    }
    list=list.filter(s=>ids.has(s.id));
  }
  if(!list.length)return toast('مفيش طلاب');
  if(act==='notify'&&!val)return toast('اكتب نص الإشعار');
  if(act==='charge'&&!(+val>0))return toast('اكتب مبلغ صحيح');
  if(/enroll/.test(act)&&!course)return toast('اختار كورس');
  btn.disabled=true;
  const what={notify:'إرسال إشعار',charge:'شحن '+val+' جنيه لكل طالب',enroll:'تفعيل الكورس',unenroll:'إلغاء الكورس',grade:'نقل لصف '+newGrade,ban:'حظر',unban:'فك الحظر'}[act];
  const rpcOk=async(n,a)=>{const x=await MT.sb.rpc(n,a);return{ok:!x.error&&x.data?.ok!==false}};
  if(!await modal({t:'تأكيد',m:what+' لعدد '+list.length+' طالب. متأكد؟',y:'نفذ'})){btn.disabled=false;return}
  const failed=[];
  for(const s of list){
    try{
      const r=act==='notify'?await MT.admin.notify(s.id,'رسالة من الإدارة',val)
        :act==='charge'?await MT.admin.adjustWallet(s.id,+val,'شحن جماعي')
        :act==='enroll'?await MT.admin.enroll(s.id,course)
        :act==='unenroll'?await rpcOk('admin_unenroll',{p_user:s.id,p_course:course})
        :act==='grade'?await rpcOk('admin_set_grade',{p_user:s.id,p_grade:newGrade})
        :await MT.admin.ban(s.id,act==='ban',act==='ban'?'موقوف من الإدارة':null);
      if(!r.ok)failed.push(s.name);
    }catch(e){failed.push(s.name)}
  }
  await alertM('خلصت العملية','نجح: '+(list.length-failed.length)+(failed.length?' · فشل: '+failed.join('، '):''));
  await again();
}
async function setGrade(){
  const r=await MT.sb.rpc('admin_set_grade',{p_user:$('#xs').value,p_grade:$('#xgr').value});
  if(bad(r))return alertM('فشل التعديل',bad(r));
  toast('تم تغيير الصف ✅');await again();
}
async function unenroll(btn){
  const user=$('#xs').value,course=$('#xun').value,amount=+$('#xrf').value||0;
  if(!user||!course||amount<0)return toast('راجع البيانات');
  btn.disabled=true;
  try{
    if(!await modal({t:'إلغاء الاشتراك',m:'هيتلغي الاشتراك ويترد '+amount+' جنيه. متأكد؟',y:'نفذ'}))return;
    const r=await MT.sb.rpc('admin_unenroll',{p_user:user,p_course:course});
    if(bad(r))return alertM('فشل الإلغاء',bad(r));
    if(amount>0){
      const w=await MT.admin.adjustWallet(user,amount,'استرجاع اشتراك');
      if(!w.ok)return alertM('الاشتراك اتلغى لكن الرصيد ما رجعش','اشحن '+amount+' جنيه يدوي. '+w.msg);
    }
    toast('تم ✅');await again();
  }finally{btn.disabled=false}
}
async function archiveResults(btn){
  const d=$('#arcd').value;if(!d)return toast('اختار التاريخ');
  if(!await modal({t:'تأكيد الأرشفة',m:'كل النتائج قبل '+d+' هتتنقل، وأي حصة مشروطة بيها هتتقفل تاني.',y:'أرشف'}))return;
  btn.disabled=true;
  const r=await MT.sb.rpc('admin_archive_results',{p_before:d});
  btn.disabled=false;
  if(bad(r))return alertM('فشلت الأرشفة',bad(r));
  T={};toast('اتأرشف '+r.data.count+' نتيجة ✅');
}
async function lessonFree(id,on){
  const r=await MT.sb.from('lessons').update({is_free_preview:on}).eq('id',id).select();
  if(r.error||!r.data.length)return alertM('فشل التعديل',r.error?.message||'راجع الصلاحيات');
  toast(on?'الحصة بقت متاحة للزوار':'اتلغت المعاينة');await again();
}
async function promote(btn){
  const gl=grades(),next=Object.fromEntries(gl.slice(0,-1).map((g,i)=>[g,gl[i+1]]));
  const list=(await everyone()).filter(s=>next[s.grade]);
  if(!list.length)return toast('مفيش طلاب للترحيل');
  btn.disabled=true;
  if(!await modal({t:'تأكيد الترحيل',m:list.length+' طالب هينتقلوا: '+Object.entries(next).map(([a,b])=>a+' ← '+b).join('، ')+'. متأكد؟',y:'رحّل'})){btn.disabled=false;return}
  const failed=[];
  for(const s of list){
    const r=await MT.sb.rpc('admin_set_grade',{p_user:s.id,p_grade:next[s.grade]});
    if(bad(r))failed.push(s.name);
  }
  await alertM('خلص الترحيل','نجح: '+(list.length-failed.length)+(failed.length?' · فشل: '+failed.join('، '):''));
  await again();
}
function saveTodo(t){try{localStorage.setItem('mt_todo_'+state.user.id,t)}catch(e){}}
