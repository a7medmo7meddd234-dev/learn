// إعدادات الموقع: الملف الوحيد اللي بيتغير لكل مدرس/دومين
window.MT_CONFIG = {
  SUPABASE_URL: 'https://qqtutehokzjbyosdoftj.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_rCqrFKCYBd0b1fM1whryvA_qnP7gkBk',
  EMAIL_DOMAIN: 'mutamayez.app', // ماتغيرهوش لموقع فيه طلاب مسجلين (دخولهم مربوط بيه)
  SITE_NAME: 'أكاديمية التميز',
  SENTRY_DSN: '',      // من sentry.io > Project Settings > Client Keys
  PAY_URL: '',         // رابط Worker الدفع (cloudflare/payments)
  R2_UPLOAD_URL: '',   // رابط Cloudflare Worker (cloudflare/README.md)
  CDN_BASE: '',        // مثال: 'https://cdn.jsdelivr.net/gh/USER/REPO@v10/' وفاضي = ملفات الموقع
  VERSION: '29',
  // صفحة المطور agency.html
  AGENCY: {
    WHATSAPP: '',                // رقمك بصيغة دولية
    DEMO_URL: 'index.html',      // الأفضل: نسخة على مشروع Supabase منفصل
    DEMO_PHONE: '', DEMO_PASS: '' // حساب طالب تجريبي بس، ماتحطش أدمن
  }
};
