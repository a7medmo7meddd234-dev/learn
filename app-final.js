/* الدفعة 8: بحث الكروت والمعاملات، إدارة الكوبونات، التقرير الشهري، الصيانة */
const val = id => $('#' + id).value.trim();
const num = id => val(id) === '' ? null : +val(id);
const dateF = id => val(id) || null;
const FIND = { v: 0, t: 0 };
const dt = x => x ? new Date(x).toLocaleDateString('ar-EG') : '—';
const resultPager = (k, fn, count) => count > 50 ? `<div class="row sp"><button class="btn s ot" ${FIND[k] ? '' : 'disabled'} onclick="${fn}(${FIND[k] - 1})">السابق</button><span class="mu">${FIND[k] + 1} / ${Math.ceil(count / 50)}</span><button class="btn s ot" ${(FIND[k] + 1) * 50 < count ? '' : 'disabled'} onclick="${fn}(${FIND[k] + 1})">التالي</button></div>` : '';

// ===== 107 =====
const range = p => `<label>من<input id="${p}f" type="date"></label><label>إلى<input id="${p}t" type="date"></label>`;
const voucherSearchBox = () => card('بحث وفلترة كروت الشحن', `<div class="row"><input id="vc" dir="ltr" placeholder="رقم الكارت أو جزء منه"><input id="vn2" placeholder="اسم الطالب أو رقمه"><select id="vs2"><option value="">كل الحالات</option><option value="used">مستخدم</option><option value="new">لسه جديد</option></select><input id="vval" type="number" placeholder="القيمة">${range('v')}</div><button class="btn" onclick="searchVouchers(0)">بحث</button><div id="vres"></div>`);
async function searchVouchers(page) {
  FIND.v = page;
  const r = await MT.sb.rpc('admin_search_vouchers', { p_code: val('vc'), p_status: val('vs2'), p_value: num('vval'), p_from: dateF('vf'), p_to: dateF('vt'), p_name: val('vn2'), p_page: page }), el = $('#vres');
  if (!el) return;
  if (r.error) return el.textContent = 'تعذر البحث (شغّلت ملف 15؟)';
  el.innerHTML = `<p class="mu">${N(r.data.count)} كارت · إجمالي ${N(r.data.sum)} جنيه</p>` + r.data.rows.map(x => `<div class="li"><span><b dir="ltr">${esc(x.code)}</b><br><small class="mu">${x.used ? `مستخدم ${dt(x.used_at)} · ${esc(x.name || '')} ${esc(x.phone || '')}` : 'جديد · ' + dt(x.created_at)}</small></span><b>${N(x.val)}</b></div>`).join('') + resultPager('v', 'searchVouchers', r.data.count);
}
const txSearchBox = () => card('بحث في المعاملات', `<div class="row"><input id="tn" placeholder="اسم الطالب أو رقمه"><select id="td"><option value="">الكل</option><option value="in">إضافة</option><option value="out">خصم</option></select><input id="tmin" type="number" placeholder="أقل مبلغ"><input id="tmax" type="number" placeholder="أعلى مبلغ">${range('t')}</div><button class="btn" onclick="searchTx(0)">بحث</button><div id="tres"></div>`);
async function searchTx(page) {
  FIND.t = page;
  const r = await MT.sb.rpc('admin_search_tx', { p_name: val('tn'), p_dir: val('td'), p_min: num('tmin'), p_max: num('tmax'), p_from: dateF('tf'), p_to: dateF('tt'), p_page: page }), el = $('#tres');
  if (!el) return;
  if (r.error) return el.textContent = 'تعذر البحث (شغّلت ملف 15؟)';
  el.innerHTML = `<p class="mu">${N(r.data.count)} عملية · الصافي ${N(r.data.sum)} جنيه</p>` + r.data.rows.map(x => `<div class="li"><span>${esc(x.name || '—')} <small class="mu">${esc(x.phone || '')}</small><br><small class="mu">${esc(x.note || '')} · ${dt(x.created_at)}</small></span><b dir="ltr">${N(x.amount)}</b></div>`).join('') + resultPager('t', 'searchTx', r.data.count);
}

// ===== 108 =====
function couponsBox(list) {
  return list.length ? card('تعديل وإيقاف الكوبونات', list.map((c, i) => {
    const off = c.max_uses != null && (c.used_count || 0) >= c.max_uses;
    return `<div class="li cpr"><b dir="ltr">${esc(c.code)}${off ? ' (متوقف)' : ''}</b><span class="row"><input type="number" min="1" max="100" id="cd${i}" value="${c.discount_percent}" aria-label="الخصم"><input type="number" min="1" id="cm${i}" value="${c.max_uses ?? ''}" placeholder="∞" aria-label="عدد المرات"><input type="date" id="ce${i}" value="${c.expires_at ? c.expires_at.slice(0, 10) : ''}" aria-label="ينتهي"><button class="btn s" onclick="couponSave(${i})">حفظ</button><button class="btn s ot" onclick="couponStop(${i})">إيقاف</button><button class="btn s r" onclick="couponDel(${i})">حذف</button></span></div>`;
  }).join('')) : '';
}
async function couponWrite(q) {
  const r = await q.select();
  if (r.error || !r.data.length) return toast('فشل التعديل');
  toast('تم ✅'); await again();
}
const couponAt = i => state.adminData.coupons[i];
function couponSave(i) {
  const d = +val('cd' + i), m = val('cm' + i), e = val('ce' + i);
  if (!(d > 0 && d <= 100)) return toast('الخصم من 1 لـ 100');
  couponWrite(MT.sb.from('coupons').update({ discount_percent: d, max_uses: m ? Math.max(1, Math.floor(+m)) : null, expires_at: e ? new Date(e + 'T23:59:59').toISOString() : null }).eq('code', couponAt(i).code));
}
// الإيقاف = انتهاء الصلاحية بالأمس، وممكن ترجعه بتغيير التاريخ
const couponStop = i => couponWrite(MT.sb.from('coupons').update({ expires_at: new Date(Date.now() - 864e5).toISOString() }).eq('code', couponAt(i).code));
async function couponDel(i) {
  if (!await modal({ t: 'حذف الكوبون', m: 'هيتمسح ' + couponAt(i).code, y: 'احذف' })) return;
  couponWrite(MT.sb.from('coupons').delete().eq('code', couponAt(i).code));
}

// ===== 110 =====
let report = [];
async function monthly() {
  const el = $('#mr'), r = await MT.sb.rpc('mt_monthly_report');
  if (r.error) return el.textContent = 'تعذر تحميل التقرير';
  report = r.data;
  const max = Math.max(1, ...report.map(x => +x.money_in), ...report.map(x => +x.money_out));
  const bar = (v, c) => `<div class="pb"><i style="width:${v / max * 100}%;background:${c}"></i></div>`;
  el.innerHTML = report.length ? '<button class="btn s ot" onclick="exportMonthly()">تصدير CSV</button>' + report.map(x => `<div style="margin-top:10px"><b>${esc(x.month)}</b> <small class="mu">داخل ${N(x.money_in)} · خارج ${N(x.money_out)} · الفرق ${N(x.money_in - x.money_out)}</small>${bar(x.money_in, '#168a4a')}${bar(x.money_out, '#f59e0b')}</div>`).join('') : none('مفيش حركات');
}
const exportMonthly = () => downloadCSV('monthly.csv', [['الشهر', 'داخل المحافظ', 'خارج', 'الفرق'], ...report.map(x => [x.month, x.money_in, x.money_out, x.money_in - x.money_out])]);

// ===== 128 =====
const maintenanceBox = () => card('وضع الصيانة', `<input id="mnote" placeholder="رسالة تظهر للطلاب (اختياري)" value="${esc(state.settings.maintenance_note || '')}"><p class="mu">بيمنع الشراء وبدء امتحانات جديدة. الامتحان الشغال يكمل عادي</p><div class="row"><button class="btn r" onclick="setMaintenance(true)">تشغيل</button><button class="btn" onclick="setMaintenance(false)">إيقاف</button></div>`);
async function setMaintenance(on) {
  const r = await MT.sb.from('settings').update({ maintenance: on, maintenance_note: val('mnote') || null }).eq('id', 1).select();
  if (r.error || !r.data.length) return alertM('فشل التعديل', r.error?.message || 'راجع الصلاحيات');
  applySettings(r.data[0]);
  toast(on ? 'وضع الصيانة شغال' : 'الموقع رجع');
}
async function checkMaintenance() {
  const r = await MT.sb.from('settings').select('maintenance, maintenance_note').eq('id', 1).maybeSingle();
  if (r.error) return;
  const [route] = H();
  // اللي في نص امتحان مايتقطعش
  const on = r.data?.maintenance && !['admin', 'assistant'].includes(state.user?.role) && !['login', 'exam'].includes(route);
  let el = $('#mnt');
  if (!on) return el?.remove();
  if (!el) {
    el = document.createElement('div'); el.id = 'mnt'; el.className = 'sk-wrap';
    document.body.append(el);
  }
  el.innerHTML = `<div class="card" style="margin:auto;text-align:center"><h2>الموقع تحت الصيانة</h2><p>${esc(r.data.maintenance_note || 'هنرجع قريب')}</p><a class="btn ot" href="#/login">دخول الإدارة</a></div>`;
}
addEventListener('hashchange', checkMaintenance);
setInterval(() => { if (!document.hidden) checkMaintenance(); }, 60000);

// بيتنده من app-views
function finalExtras() {
  const cp = AV.cp;
  AV.cp = D => cp(D) + couponsBox(D.coupons || []) + voucherSearchBox();
  const lg = AV.log;
  AV.log = D => txSearchBox() + lg(D);
  const mn = AV.main;
  AV.main = D => mn(D) + card('التقرير المالي الشهري', '<button class="btn" onclick="monthly()">اعرض</button><div id="mr"></div>');
  const st = AV.set;
  AV.set = D => st(D) + maintenanceBox();
  setTimeout(checkMaintenance);
}
