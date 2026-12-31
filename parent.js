const sb=supabase.createClient(MT_CONFIG.SUPABASE_URL,MT_CONFIG.SUPABASE_ANON_KEY,{auth:{persistSession:false}});
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const day=d=>new Date(d).toLocaleDateString('ar-EG');
const box=(t,h)=>`<section class="card ab"><h2>${t}</h2>${h||'<p class="mu">لا يوجد</p>'}</section>`;
const row=(a,b)=>`<div class="li"><span>${a}</span><b>${b}</b></div>`;
$('go').onclick=async()=>{
  $('e').textContent='';$('out').innerHTML='';$('go').disabled=true;
  const {data:d,error}=await sb.rpc('parent_report',{p_code:$('c').value,p_phone:$('p').value});
  $('go').disabled=false;
  if(error||!d.ok){$('e').textContent=d?.msg||'تعذر تحميل التقرير، جرّب تاني';return}
  $('out').innerHTML=box(esc(d.name),row('رصيد المحفظة',esc(d.wallet)+' جنيه'))
  +d.courses.map(c=>box(esc(c.title),row('الحصص المكتملة',c.done+' من '+c.total)
    +(c.not_watched?`<p><b>لسه ما كملهاش:</b> ${c.not_watched.map(esc).join('، ')}</p>`:'')
    +(c.no_exam?`<p><b>امتحانات ما حلهاش:</b> ${c.no_exam.map(esc).join('، ')}</p>`:''))).join('')
  +box('الدرجات',d.results.map(r=>row(esc(r.title)+' · '+day(r.created_at),r.status==='graded'?esc(r.score)+'%':'قيد التصحيح')).join(''))
  +box('حركة المحفظة',d.money.map(m=>row(esc(m.note||'عملية')+' · '+day(m.created_at),esc(m.amount)+' جنيه')).join(''));
};
