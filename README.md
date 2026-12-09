# صاد SAAD — Front end

واجهة المتجر ولوحة التحكم (React + Vite)، بهوية صاد.

## التشغيل

```powershell
npm install
copy .env.example .env      # وحط رابط الـ API بـ VITE_API_URL
npm run dev                 # http://localhost:5173
```

- `VITE_API_URL`: رابط الباك إند، مثلاً `http://localhost:4000` محلياً أو رابط Vercel بعد الرفع.
- لوحة التحكم على `/admin`. سجّل دخول بحساب أدمن من `/login`.

## الصفحات

**المتجر:** الرئيسية · المتجر (فلترة حسب الفئة والمقاس والسعر والمتوفر والعروض، ترتيب، بحث، صفحات) · صفحة المنتج (الصورة الحقيقية / تصوّر AI، المقاسات، الكمية، قطع مشابهة) · السلة (درج جانبي + صفحة) · إتمام الطلب · تأكيد الطلب · تسجيل دخول / حساب جديد · حسابي (طلباتي، معلوماتي، كلمة السر). عربي/English، ليرة/دولار.

**لوحة التحكم:** الرئيسية · التقارير (المبيعات، التكلفة، الربح، المشتريات، صافي الكاش، رسم بياني، حسب القناة والفئة، الأكثر مبيعاً، المخزون) · الطلبات الواردة (تواصل، واتساب، تحويل لبيعة) · المنتجات (جدول، مخزون سريع، نسخ للون تاني) · إضافة/تعديل منتج · الفئات (ترتيب، صورة، إخفاء) · المبيعات وتسجيل بيعة · المشتريات وتسجيل شراء · المستخدمين · سجل النشاطات · الإعدادات (سعر الصرف ومعلومات التواصل).

## البنية

```
src/
  lib/          router, api client, auth/cart/settings state, i18n, formatting
  components/   UI kit, icons, logo (SVG), charts (SVG)
  store/        storefront layout & pages
  admin/        dashboard layout & pages (loaded only for /admin)
  styles/       base.css (tokens & components), store.css, admin.css
```

ما في مكتبات غير React: الراوتر والرسوم البيانية والأيقونات مكتوبين ضمن المشروع.

## الرفع على Vercel

1. ارفع المجلد على GitHub.
2. Vercel → Add New → Project → اختار الـ repo (Preset: **Vite**).
3. Environment Variables: `VITE_API_URL` = رابط الباك إند.
4. Deploy. ملف `vercel.json` بيخلّي كل الروابط تفتح صح (SPA).
