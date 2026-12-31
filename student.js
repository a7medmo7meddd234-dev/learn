/* دوال صفحات الطالب (مقسّم من app-views.js) */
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
async function editMe(){const o=await studentForm(state.user);if(!o)return;const r=await MT.sb.from('profiles').update(o).eq('id',state.user.id).select().single();if(r.error)return alertM('فشل التعديل',r.error.message);state.user=r.data;toast('تم الحفظ ✅');render()}
async function courseDelete(id,t){if(!await modal({t:'حذف كورس: '+t,m:'هيتمسح بكل محاضراته وأسئلته ونتائجه نهائيًا.',y:'متابعة'}))return;if(await modal({t:'تأكيد أخير',m:'اكتب كلمة: حذف',f:1,ph:'حذف',y:'احذف الكورس'})!=='حذف')return toast('اتلغى');const r=await MT.sb.rpc('admin_delete_course',{p_id:id});if(r.error)return toast('فشل الحذف');toast('تم حذف الكورس ✅');await syncAll(true);await loadAdminData();render()}
async function ticketDelete(id){if(!await modal({t:'حذف التيكيت',m:'هيتمسح هو وكل رسايله.',y:'احذف'}))return;const r=await MT.sb.rpc('admin_delete_ticket',{p_id:id});if(r.error)return toast('فشل الحذف');toast('تم الحذف ✅');await loadAdminData();render()}
async function postNews(){
  const t=$('#at').value.trim(),b=$('#ab').value.trim();
  if(!t||!b)return toast('اكتب العنوان والنص');
  const r=await MT.admin.postAnnouncement(t,b);
  if(!r.ok)return alertM('الإعلان متنشرش','راجع صلاحيات جدول announcements.');
  $('#at').value=$('#ab').value='';
  toast('تم النشر ✅');
  await loadAdminNews();
}
function sheet(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#000';g.textAlign='center';g.direction='rtl';return c}
function homeP(u){
  const mine=state.courses.filter(c=>enrolled(c.id)),ls=mine.flatMap(c=>state.lessons[c.id]||[]),done=ls.filter(l=>state.progress[l.id]?.is_done).length;
  const next=ls.find(l=>!state.progress[l.id]?.is_done),g=state.results.filter(r=>r.status==='graded'),avg=g.length?Math.round(g.reduce((t,r)=>t+ +r.score,0)/g.length)+'%':'—';
  return `<div class="resume"><div><span>أهلاً ${esc(u.name.split(' ')[0])} 👋</span><h1>${next?esc(next.title):mine.length?'خلصت كل الحصص':'ابدأ أول كورس ليك'}</h1></div>${next?`<button class="btn" onclick="viewLesson('${next.id}')">ابدأ المذاكرة</button>`:'<a class="btn" href="#/courses/all">شوف الكورسات</a>'}</div><div class="trio">${[[done+' / '+ls.length,'حصص خلصتها'],[avg,'متوسط درجاتك'],[u.points,'نقاطك']].map(([v,t])=>`<div class="card"><b>${v}</b><span class="mu">${t}</span></div>`).join('')}</div>${mine.length?`<h2 class="hd">كورساتي</h2><div class="grid">${mine.map(cardC).join('')}</div>`:''}<h2 class="hd">لوحة الشرف</h2><div class="card">${leaders()}</div>`;
}
async function viewLesson(lid){
  if(opening)return;opening=1;
  try{
    const l=allLessons().find(x=>x.id===lid),back=m=>{toast(m);location.hash=l?'#/courses/mine':'#/home'};
    const k=unlock(l);if(!k.ok)return back(k.why);
    if(!state.marks)state.marks=((await MT.sb.from('bookmarks').select('lesson_id')).data||[]).map(x=>String(x.lesson_id));
    const g=(await MT.sb.rpc('mt_lesson_gate',{p_lesson_id:String(lid)})).data;
    if(!g?.ok)return back(g?.msg||'تعذر فتح الحصة');
    flushWatch();
    if(MC[lid]&&!await MT.checkDevice())return;
    const r=MC[lid]||await MT.openLesson(lid);if(!r.ok)return back(r.msg);MC[lid]=r;
    state.curMedia=r.data;clearInterval(pl.i);const t=state.progress[lid]?.position||0,dur=l.duration_sec||(l.duration||120)*60;
    pl={t,i:null,lid,lastSave:Date.now(),sent:Date.now(),pending:0,prev:null,srv:0,left:g.views_left,shown:g.views_left,
      w:Math.max(g.watched_sec,t/((l.duration||120)*60)*dur),resume:g.last_position};
    const h='#/class/'+lid;location.hash===h?render():location.hash=h;
  }finally{opening=0}
}
function cnt(el){const n=+el.dataset.n,s=el.dataset.s||'';let t0;const f=ts=>{t0=t0||ts;const k=Math.min(1,(ts-t0)/1400);el.textContent=N(Math.round(n*(1-Math.pow(1-k,3))))+s;if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
async function cleanup(){
  if(!await modal({t:'تنظيف البيانات',m:'المسح نهائي. متأكد؟',y:'امسح'}))return;
  const r=await MT.sb.rpc('admin_cleanup');
  if(bad(r))return alertM('فشل التنظيف',bad(r));
  toast('اتمسح '+(r.data.notifications+r.data.audit)+' سجل');await again();
}
async function moreTx(btn){
  btn.disabled=true;
  const r=await MT.myTransactions(state.transactions.length);
  if(!r.ok){btn.disabled=false;return toast(r.msg)}
  state.transactions.push(...r.data);render();
}
async function moveLesson(i,d){
  if(moving)return; moving=true;
  const ls=[...(state.lessons[AC]||[])];
  [ls[i],ls[i+d]]=[ls[i+d],ls[i]];
  for(let k=0;k<ls.length;k++){
    const r=await MT.sb.from('lessons').update({sort_order:k+1,pre_lesson_id:k?ls[k-1].id:null,min_score:k?(ls[k].min_score||PASS):0}).eq('id',ls[k].id);
    if(r.error){await alertM('الترتيب ما كملش، راجعه',r.error.message);break}
  }
  moving=false; await again();
}
async function timeline(){
  const id=$('#tls').value, el=$('#tl'); if(!id)return;
  const get=(t,f)=>MT.sb.from(t).select(f).eq('user_id',id).order('created_at',{ascending:false}).limit(50);
  const [e,r,x]=await Promise.all([get('enrollments','course_id,created_at'),get('exam_results','lesson_id,score,created_at'),get('transactions','amount,note,created_at')]);
  if(e.error||r.error||x.error)return el.textContent='تعذر تحميل السجل';
  const rows=[...e.data.map(a=>[a.created_at,'اشترك في '+((D=>D?.title)((state.adminData.allCourses||[]).find(c=>c.id===a.course_id))||a.course_id)]),
    ...r.data.map(a=>[a.created_at,'امتحان '+(allLessons().find(l=>l.id===a.lesson_id)?.title||'')+' · '+(a.score??'—')+'%']),
    ...x.data.map(a=>[a.created_at,(a.note||'حركة محفظة')+' · '+a.amount+' جنيه'])].sort((a,b)=>new Date(b[0])-new Date(a[0]));
  el.innerHTML=rows.map(([d,t])=>`<div class="li"><span>${esc(t)}</span><span class="mu">${new Date(d).toLocaleString('ar-EG')}</span></div>`).join('')||none('مفيش نشاط');
}
