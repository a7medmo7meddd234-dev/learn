/* =====================================================================
   المتميز — طبقة الربط بقاعدة البيانات (Supabase)
   --------------------------------------------------------------------
   1) في الـ HTML حط قبل الملف ده:
      <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>
      <script src="mutamayez-api.js"></script>

   2) غيّر SUPABASE_URL و SUPABASE_ANON_KEY تحت (من Project Settings > API).
      الـ anon key عادي يبان في الفرونت، لأن الحماية في RLS مش في إخفاء المفتاح.
      ماتحطش أبداً الـ service_role key هنا.

   3) في Supabase: Authentication > Providers > Email
      اقفل "Confirm email" (لأننا بنستخدم رقم الموبايل كإيميل شكلي).

   الاستخدام:  const r = await MT.buyCourse('c2', 'MT10');  if (!r.ok) alert(r.msg);
   كل الدوال بترجّع { ok, msg, data } عشان الفرونت يتعامل معاها بنفس الشكل.
   ===================================================================== */

const CFG = window.MT_CONFIG;

const MT = (() => {
  const sb = supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);

  // ---------- أدوات داخلية ----------
  const fakeEmail = (phone) => `${String(phone).trim()}@${CFG.EMAIL_DOMAIN}`;
  const isPhone = (p) => validPhone(p); // حسب إعدادات المنصة

  const ok = (data = null) => ({ ok: true, data });
  const fail = (msg) => ({ ok: false, msg });
  const fromErr = (e) => fail(friendly(e));

  function friendly(e) {
    const m = (e && (e.message || e.error_description)) || String(e || '');
    if (/Invalid login credentials/i.test(m)) return 'رقم الموبايل أو الباسورد غلط';
    if (/already registered|already been registered/i.test(m)) return 'الرقم ده مسجل قبل كده';
    if (/Password should be at least/i.test(m)) return 'الباسورد لازم 6 حروف أو أكتر';
    if (/phone_format/i.test(m)) return 'رقم الموبايل غير صحيح';
    if (/network|fetch/i.test(m)) return 'مشكلة في الاتصال، جرّب تاني';
    window.Sentry?.captureMessage('api: ' + m);
    return 'حصل خطأ، جرّب تاني';
  }

  // نتيجة دالة rpc بترجع JSON فيه ok/msg
  async function rpc(name, args = {}) {
    const { data, error } = await sb.rpc(name, args);
    if (error) return fromErr(error);
    if (data && typeof data === 'object' && 'ok' in data) {
      return data.ok ? { ok: true, data } : { ok: false, msg: data.msg || 'حصل خطأ', data };
    }
    return ok(data);
  }

  async function query(promise) {
    const { data, error } = await promise;
    return error ? fromErr(error) : ok(data);
  }

  const uid = async () => (await sb.auth.getUser()).data.user?.id || null;

  // ---------- الجهاز الواحد ----------
  // بصمة المتصفح: من خصائص الجهاز، من غير أي تخزين
  let fpPromise = null;
  function fingerprint() {
    return fpPromise || (fpPromise = (async () => {
      const parts = [navigator.platform, navigator.languages?.join(), navigator.hardwareConcurrency, navigator.deviceMemory,
        navigator.maxTouchPoints, Math.max(screen.width, screen.height), Math.min(screen.width, screen.height), screen.colorDepth,
        Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.userAgent.replace(/[\d._]+/g, '')];
      try {
        const c = document.createElement('canvas'), x = c.getContext('2d');
        x.font = '16px serif'; x.fillStyle = '#069'; x.fillText('mt-fp أبجد 123', 2, 20);
        parts.push(c.toDataURL());
        const gl = document.createElement('canvas').getContext('webgl');
        const d = gl?.getExtension('WEBGL_debug_renderer_info');
        parts.push(d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl?.getParameter(gl.RENDERER));
      } catch (e) {}
      const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(parts.join('|'))));
      const x = [...h.slice(0, 16)].map(b => b.toString(16).padStart(2, '0')).join('');
      return x.replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-');
    })());
  }

  let deviceTimer = null, kickCb = null;
  async function checkDevice() {
    const { data, error } = await sb.rpc('mt_check_device', { p_fp: await fingerprint() });
    if (error || data !== false) return true;
    await kick();
    return false;
  }
  async function kick() {
    clearInterval(deviceTimer);
    await sb.auth.signOut();
    kickCb && kickCb();
  }
  function watchDevice(onKicked) {
    kickCb = onKicked || kickCb;
    clearInterval(deviceTimer);
    deviceTimer = setInterval(checkDevice, 20000);
  }
  document.addEventListener('visibilitychange', async () => {
    if (!document.hidden && (await sb.auth.getSession()).data.session) checkDevice();
  });
  const logViolation = (lessonId, kind) => sb.rpc('log_exam_violation', { p_lesson_id: lessonId, p_kind: kind }).then(() => {});

  // ---------- الحساب ----------
  async function signUp({ phone, pass, name, parent_phone, grade, governorate }) {
    if (!isPhone(phone)) return fail('رقم الموبايل غير صحيح');
    if (parent_phone && !isPhone(parent_phone)) return fail('رقم ولي الأمر غير صحيح');
    if (!name || name.trim().length < 3) return fail('اكتب اسمك الثلاثي');
    if (!pass || pass.length < 6) return fail('الباسورد لازم 6 حروف أو أكتر');

    const lic = await sb.rpc('mt_license_ok');
    if (lic.data === false) return fail('التسجيل متوقف حالياً، تواصل مع إدارة المنصة');

    const { error } = await sb.auth.signUp({
      email: fakeEmail(phone),
      password: pass,
      options: { data: { phone: phone.trim(), name: name.trim(), parent_phone, grade, governorate, ref: refFromUrl() || document.getElementById('rf')?.value.trim() || '' } },
    });
    if (error) return fromErr(error);
    await sb.auth.signOut();
    return fail('✨ تم استلام بياناتك بنجاح، وحسابك الآن قيد المراجعة وسيتم تفعيله في أقرب وقت ممكن ⏳');
  }

  async function login(phone, pass, unbind = false) {
    if (!isPhone(phone)) return fail('رقم الموبايل غير صحيح');
    const { error } = await sb.auth.signInWithPassword({ email: fakeEmail(phone), password: pass });
    if (error) return fromErr(error);

    const prof = await me();
    if (!prof.ok) return prof;
    if (!prof.data.is_approved) {
      await sb.auth.signOut();
      return fail('حسابك لسه بانتظار موافقة الإدارة');
    }
    if (prof.data.is_banned) {
      await sb.auth.signOut();
      return fail('الحساب موقوف، كلّم الدعم');
    }
    const claim = await sb.rpc('mt_claim_device', { p_fp: await fingerprint() }); // الجهاز ده بقى هو الفعّال
    if (claim.error) { await sb.auth.signOut(); return fromErr(claim.error); }
    if (claim.data === false) {
      let msg = 'الحساب مربوط بجهاز تاني';
      if (unbind) {
        const u = await sb.rpc('mt_unbind_self');
        if (u.data?.ok) await sb.rpc('mt_claim_device', { p_fp: await fingerprint() });
        else msg = u.data?.msg || 'تعذر فك الربط';
        if (u.data?.ok) { watchDevice(); return prof; }
      }
      await sb.auth.signOut();
      return { ...fail(msg), bound: !unbind };
    }
    watchDevice();
    return prof;
  }

  async function logout() {
    clearInterval(deviceTimer);
    await sb.auth.signOut();
    return ok();
  }

  async function me() {
    const id = await uid();
    if (!id) return fail('مش مسجل دخول');
    return query(sb.from('profiles').select('*').eq('id', id).single());
  }

  // استرجاع الجلسة عند فتح الصفحة (استخدمها في بداية كل صفحة)
  async function restore(onKicked) {
    kickCb = onKicked;
    const { data } = await sb.auth.getSession();
    if (!data.session) return fail('مش مسجل دخول');
    if (!await checkDevice()) return fail('الحساب اتفتح من جهاز تاني');
    watchDevice();
    const mm = await me();
    if (mm.ok && (mm.data.is_banned || !mm.data.is_approved)) { await sb.auth.signOut(); return fail('الحساب موقوف أو غير مفعّل'); }
    return mm;
  }

  const updateProfile = async (fields) => {
    const allowed = (({ name, parent_phone, governorate, avatar_url }) => ({ name, parent_phone, governorate, avatar_url }))(fields);
    Object.keys(allowed).forEach((k) => allowed[k] === undefined && delete allowed[k]);
    return query(sb.from('profiles').update(allowed).eq('id', await uid()).select().single());
  };

  const changePassword = async (newPass) => {
    if (!newPass || newPass.length < 6) return fail('الباسورد لازم 6 حروف أو أكتر');
    const { error } = await sb.auth.updateUser({ password: newPass });
    return error ? fromErr(error) : ok();
  };

  // ---------- الكتالوج ----------
  const courses = (grade) => {
    let q = sb.from('courses').select('*').eq('is_hidden', false).order('sort_order');
    if (grade) q = q.eq('grade', grade);
    return query(q);
  };
  const lessons = (courseId) =>
    query(sb.from('lessons').select('*').eq('course_id', courseId).order('sort_order'));
  const myEnrollments = async () =>
    query(sb.from('enrollments').select('course_id, source, created_at, expires_at').eq('user_id', await uid()));
  const myProgress = async () =>
    query(sb.from('progress').select('*').eq('user_id', await uid()));
  const bundleCourses = (bundleId) =>
    query(sb.from('course_bundles').select('course_id').eq('bundle_id', bundleId));

  // 17: كل حصص الكورسات في طلب واحد (على دفعات 1000 بس لو كتير)
  async function fetchAll(make) {
    let out = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await make().range(from, from + 999);
      if (error) return fromErr(error);
      out = out.concat(data);
      if (data.length < 1000) return ok(out);
    }
  }
  const lessonsFor = (ids) => ids.length
    ? fetchAll(() => sb.from('lessons').select('*').in('course_id', ids).order('sort_order').order('id'))
    : Promise.resolve(ok([]));

  // ---------- المحفظة والشراء ----------
  const redeem = (code) => rpc('redeem_voucher_safe', { p_code: code });
  const buyCourse = async (courseId, coupon = null) => {
    await sb.rpc('mt_clear_expired', { p_course_id: String(courseId) }); // تجديد اشتراك منتهي
    if (window.MT_CENTER?.(courseId)) return rpc('mt_buy', { p_kind: 'course', p_id: String(courseId) });
    return rpc('buy_course_safe', { p_course_id: String(courseId), p_coupon: coupon });
  };
  const myTransactions = async (from = 0) =>
    query(sb.from('transactions').select('*').eq('user_id', await uid()).order('created_at', { ascending: false }).range(from, from + 19));

  // ---------- الفصل الدراسي ----------
  const openLesson = async (lessonId) => {
    const r = await rpc('open_lesson_safe', { p_lesson_id: lessonId, p_fp: await fingerprint() });
    if (r.data?.kicked) await kick();
    return r;
  };

  // استخدمها كل 15 ثانية أثناء تشغيل الفيديو (ومرة عند الإغلاق)
  const saveProgress = async (lessonId, seconds) => {
    const { error } = await sb.rpc('save_progress', { p_lesson_id: lessonId, p_position: Math.floor(seconds) });
    return error ? fromErr(error) : ok();
  };

  // ---------- الامتحانات ----------
  const examQuestions = (lessonId) =>
    query(sb.from('questions_public').select('*').eq('lesson_id', lessonId).order('sort_order'));

  const startExam = (lessonId) => rpc('start_exam', { p_lesson_id: lessonId });

  // answers مثال: { 12: 2, 13: 0, 14: 'إجابة مقالية' }  (المفتاح = id السؤال)
  const submitExam = (lessonId, answers) => rpc('submit_exam_safe', { p_lesson_id: lessonId, p_answers: answers });

  const myResults = async (lessonId) => {
    let q = sb.from('exam_results')
      .select('id, lesson_id, exam_id, attempt_no, score, status, got_points, total_points, created_at, started_at, duration_sec, solved, total_q, ai_feedback')
      .eq('user_id', await uid()).order('created_at', { ascending: false });
    if (lessonId) q = q.eq('lesson_id', lessonId);
    return query(q);
  };

  // مراجعة امتحان قديم (الأسئلة والإجابة الصح كما كانت وقت الامتحان)
  const reviewResult = (resultId) =>
    query(sb.from('exam_results').select('answers, questions_snapshot, score').eq('id', resultId).single());

  // ---------- الملاحظات ----------
  const notes = async (lessonId) =>
    query(sb.from('notes').select('*').eq('user_id', await uid()).eq('lesson_id', lessonId).order('minute'));
  const addNote = async (lessonId, minute, content) =>
    content?.trim()
      ? query(sb.from('notes').insert({ user_id: await uid(), lesson_id: lessonId, minute, content: content.trim() }).select().single())
      : fail('اكتب الملاحظة');
  const deleteNote = (id) => query(sb.from('notes').delete().eq('id', id));

  // ---------- الدعم الفني ----------
  const myTickets = async () =>
    query(sb.from('tickets').select('*').eq('user_id', await uid()).order('created_at', { ascending: false }));

  async function openTicket(type, title, body) {
    if (!title?.trim() || !body?.trim()) return fail('اكتب العنوان والرسالة');
    const id = await uid();
    const t = await query(sb.from('tickets').insert({ user_id: id, type, title: title.trim() }).select().single());
    if (!t.ok) return t;
    const m = await sendTicketMessage(t.data.id, body, 'student');
    return m.ok ? t : m;
  }
  const ticketMessages = (ticketId) =>
    query(sb.from('ticket_messages').select('*').eq('ticket_id', ticketId).order('created_at'));
  const sendTicketMessage = async (ticketId, body, role = 'student') =>
    query(sb.from('ticket_messages').insert({ ticket_id: ticketId, sender_id: await uid(), sender_role: role, body }).select().single());

  // ---------- تقييمات / إشعارات / إعلانات / لوحة الشرف ----------

  const notifications = async () =>
    query(sb.from('notifications').select('*').eq('user_id', await uid()).order('created_at', { ascending: false }).limit(50));
  const markNotificationsRead = async () =>
    query(sb.from('notifications').update({ is_read: true }).eq('user_id', await uid()).eq('is_read', false));
  const announcements = () =>
    query(sb.from('announcements').select('*').eq('is_active', true).order('created_at', { ascending: false }).limit(20));
  const leaderboard = (limit = 50) => rpc('get_leaderboard', { p_limit: limit });

  // ---------- الأدمن (كلها بتتحقق من الصلاحية على السيرفر) ----------
  const admin = {
    // 24: صفحة واحدة من السيرفر مع العدد الكلي
    page: async (table, select, page, size, filter = (q) => q) => {
      const { data, count, error } = await filter(sb.from(table).select(select, { count: 'exact' }))
        .order('created_at', { ascending: false }).range(page * size, page * size + size - 1);
      return error ? fromErr(error) : ok({ rows: data, count });
    },
    studentsPage: (search, page, size = 50, f = {}) => {
      const s = String(search || '').replace(/[,()%*\\]/g, ' ').trim();
      return admin.page('profiles', '*', page, size, (q) => {
        q = q.eq('role', 'student').eq('is_approved', true);
        if (f.grade) q = q.eq('grade', f.grade);
        if (f.governorate) q = q.ilike('governorate', `%${f.governorate.replace(/[%_]/g, '')}%`);
        if (f.banned) q = q.eq('is_banned', true);
        return s ? q.or(['name', 'phone', 'student_code', 'grade', 'governorate'].map((c) => `${c}.ilike.%${s}%`).join(',')) : q;
      });
    },
    pendingStudents: () =>
      query(sb.from('profiles').select('*').eq('role', 'student').not('is_approved', 'is', true).order('created_at').limit(100)),
    // للتصدير والعمليات الجماعية بس
    allStudents: () =>
      fetchAll(() => sb.from('profiles').select('*').eq('role', 'student').eq('is_approved', true).order('created_at').order('id')),
    byIds: async (ids) => {
      let out = [];
      for (let i = 0; i < ids.length; i += 200) {
        const r = await query(sb.from('profiles').select('*').in('id', ids.slice(i, i + 200)));
        if (!r.ok) return r;
        out = out.concat(r.data);
      }
      return ok(out);
    },
    generateVouchers: (count, value, batchName) =>
      rpc('admin_generate_vouchers', { p_count: count, p_value: value, p_batch_name: batchName }),
    vouchers: (batchId) =>
      query(sb.from('vouchers').select('*').eq('batch_id', batchId).order('code')),
    adjustWallet: (userId, amount, note) =>
      rpc('admin_adjust_wallet', { p_user: userId, p_amount: amount, p_note: note }),
    enroll: (userId, courseId) => rpc('admin_enroll', { p_user: userId, p_course: courseId }),
    ban: (userId, banned, reason = null) => rpc('admin_ban', { p_user: userId, p_ban: banned, p_reason: reason }),

    pendingEssays: () =>
      query(sb.from('exam_results').select('*, profiles(name, phone)').eq('status', 'pending_review').order('created_at')),
    gradeEssay: (resultId, points, comment = null) =>
      rpc('admin_grade_essay', { p_result_id: resultId, p_essay_points: points, p_comment: comment }),

    openTickets: () =>
      query(sb.from('tickets').select('*, profiles(name, phone)').neq('status', 'closed').order('created_at')),
    replyTicket: async (ticketId, body) => {
      const m = await sendTicketMessage(ticketId, body, 'admin');
      if (m.ok) await sb.from('tickets').update({ status: 'answered' }).eq('id', ticketId);
      return m;
    },
    closeTicket: (ticketId) => query(sb.from('tickets').update({ status: 'closed' }).eq('id', ticketId)),

    // إدارة المحتوى
    saveCourse: (c) => query(sb.from('courses').upsert(c).select().single()),
    deleteCourse: (id) => query(sb.from('courses').delete().eq('id', id)),
    saveLesson: (l) => query(sb.from('lessons').upsert(l).select().single()),
    saveMedia: (m) => query(sb.from('lesson_media').upsert(m)),
    saveQuestion: (q) => query(sb.from('questions').upsert(q).select().single()),
    questions: (lessonId) => query(sb.from('questions').select('*').eq('lesson_id', lessonId).order('sort_order')),
    saveCoupon: (c) => query(sb.from('coupons').upsert({ ...c, code: c.code.toUpperCase() })),
    coupons: () => query(sb.from('coupons').select('*')),
    postAnnouncement: (title, body, grade = null) =>
      query(sb.from('announcements').insert({ title, body, grade })),
    notify: (userId, title, body) =>
      query(sb.from('notifications').insert({ user_id: userId, title, body })),
    auditLog: () => query(sb.from('audit_log').select('*').order('created_at', { ascending: false }).limit(100)),

    // إحصائيات سريعة للداشبورد
    stats: async () => {
      const count = async (t, f) => {
        let q = sb.from(t).select('*', { count: 'exact', head: true });
        if (f) q = f(q);
        const { count: c } = await q;
        return c || 0;
      };
      const [students, enrollments, openTickets, pendingEssays] = await Promise.all([
        count('profiles', (q) => q.eq('role', 'student')),
        count('enrollments'),
        count('tickets', (q) => q.neq('status', 'closed')),
        count('exam_results', (q) => q.eq('status', 'pending_review')),
      ]);
      return ok({ students, enrollments, openTickets, pendingEssays });
    },
  };

  return {
    sb, fingerprint, checkDevice, logViolation, signUp, login, logout, me, restore, updateProfile, changePassword,
    courses, lessons, lessonsFor, myEnrollments, myProgress, bundleCourses,
    redeem, buyCourse, myTransactions,
    openLesson, saveProgress,
    examQuestions, startExam, submitExam, myResults, reviewResult,
    notes, addNote, deleteNote,
    myTickets, openTicket, ticketMessages, sendTicketMessage,
    notifications, markNotificationsRead, announcements, leaderboard,
    admin,
  };
})();
