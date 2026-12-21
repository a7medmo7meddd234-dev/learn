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
async function editMe(){
  const n=await modal({t:'تعديل الاسم',m:'اكتب اسمك الثلاثي',f:1,ph:state.user.name,y:'التالي'});if(!n)return;
  const p=await modal({t:'رقم ولي الأمر',m:'11 رقم يبدأ بـ 01',f:1,ph:state.user.parent_phone||'01xxxxxxxxx',y:'حفظ'});if(!p)return;
  if(!PH.test(p))return toast('رقم ولي الأمر غير صحيح');
  const r=await MT.updateProfile({name:n,parent_phone:p});if(!r.ok)return toast(r.msg);
  state.user=r.data;toast('تم الحفظ ✅');render();
}
async function callDelete(body){
  const uid = body?.self ? state.user?.id : Object.values(body || {}).find(v => typeof v === 'string' && v.length > 20);
  const {error}=await SB().rpc('delete_user_account',{target_user_id:uid});
  return error?{ok:false,msg:'فشل الحذف: '+(error.message||'')}:{ok:true};
}

async function deleteMe(){
  if(!await modal({t:'حذف الحساب',m:'هتخسر كل بياناتك ورصيدك نهائيًا. متأكد؟',y:'متابعة'}))return;
  if(await modal({t:'تأكيد أخير',m:'اكتب كلمة: حذف',f:1,ph:'حذف',y:'احذف حسابي'})!=='حذف')return toast('اتلغى');
  const r=await callDelete({self:true});if(!r.ok)return toast(r.msg);
  await MT.logout();location.hash='#/';location.reload();
}

/* ---------- الأدمن: طلاب ---------- */
const stu=id=>[...(state.adminData.students||[]),...(state.adminData.pending||[])].find(s=>s.id===id);
async function editStudent(id){
  const s=stu(id);if(!s)return;
  const n=await modal({t:'تعديل الاسم',m:'',f:1,ph:s.name,y:'التالي'});if(!n)return;
  const p=await modal({t:'رقم ولي الأمر',m:'',f:1,ph:s.parent_phone||'01xxxxxxxxx',y:'حفظ'});if(!p)return;
  if(!PH.test(p))return toast('رقم ولي الأمر غير صحيح');
  const r=await MT.sb.rpc('admin_update_student',{p_user:id,p_name:n,p_parent:p});
  if(r.error)return toast('فشل التعديل');toast('تم ✅');await loadAdminData();render();
}
async function deleteStudent(id){
  const s=stu(id);if(!s)return;
  if(!await modal({t:'حذف حساب '+s.name,m:'حذف نهائي من النظام كله. متأكد؟',y:'متابعة'}))return;
  if(await modal({t:'تأكيد أخير',m:'اكتب كلمة: حذف',f:1,ph:'حذف',y:'احذف نهائيًا'})!=='حذف')return toast('اتلغى');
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
ATS.splice(1,0,['pnd','طلبات التسجيل']);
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
  if(!['pnd','mng','tk'].includes(AT))return _adminP();
  const pd=state.adminData.pending||[],cs=state.adminData.allCourses||[],tk=state.adminData.allTickets||[];
  ATS.find(x=>x[0]==='pnd')[1]='طلبات التسجيل'+(pd.length?` (${pd.length})`:'');
  let b='';
  if(AT==='pnd')b=`<div class="card" style="overflow:auto"><h2>طلبات التسجيل (${pd.length})</h2>${pd.length?`<table><tr><th>الاسم</th><th>التليفون</th><th>ولي الأمر</th><th>إجراءات</th></tr>${pd.map(s=>`<tr><td>${esc(s.name)}</td><td dir="ltr">${esc(s.phone)}</td><td dir="ltr">${esc(s.parent_phone||'—')}</td><td class="row"><button class="btn s" onclick="approveStudent('${s.id}')">✅ قبول</button><button class="btn s r" onclick="rejectStudent('${s.id}')">❌ رفض وحذف</button></td></tr>`).join('')}</table>`:'<p class="mu">لا توجد طلبات جديدة</p>'}</div>`;
  if(AT==='mng')b=`<div class="card" style="overflow:auto"><h2>إدارة الكورسات</h2><table><tr><th>الكورس</th><th>السعر</th><th>الحالة</th><th>إجراءات</th></tr>${cs.map(c=>`<tr><td>${esc(c.title)}</td><td>${c.price>0?N(c.price)+' ج':'مجاني'}</td><td>${c.is_hidden?'⛔ ملغي':'✅ شغال'}</td><td class="row"><button class="btn s" onclick="courseSetPrice('${c.id}')">السعر</button><button class="btn s ot" onclick="courseHide('${c.id}',${!c.is_hidden})">${c.is_hidden?'إظهار':'إلغاء'}</button><button class="btn s r" onclick="courseDelete('${c.id}','${esc(c.title).replace(/'/g,'')}')">حذف</button></td></tr>`).join('')||'<tr><td colspan="4">لا توجد كورسات</td></tr>'}</table></div>`;
  if(AT==='tk')b=`<div class="card" style="overflow:auto"><h2>كل التيكيتات (${tk.length})</h2>${tk.map(t=>`<div class="li"><span><b>${esc(t.title)}</b> — ${esc(t.profiles?.name||'')} (${t.status})</span><button class="btn s r" onclick="ticketDelete(${t.id})">حذف</button></div>`).join('')||'<p class="mu">لا توجد تيكيتات</p>'}</div>`;
  return `<h1>لوحة الأدمن</h1><div class="tabs">${ATS.map(x=>`<a class="${AT==x[0]?'on':''}" href="javascript:void(0)" onclick="AT='${x[0]}';loadAdminData().then(render)">${x[1]}</a>`).join('')}</div>${b}`;
};

/* زرار العين في الباسورد (كان ناقص في الكود الأصلي وبيطلع خطأ) */
function togglePass(id,btn){const i=document.getElementById(id);if(!i)return;const s=i.type==='password';i.type=s?'text':'password';btn.textContent=s?'🙈':'👁'}
