import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const dict = {
  ar: {
    home: 'الرئيسية', shop: 'المتجر', categories: 'التشكيلات', account: 'حسابي', login: 'تسجيل الدخول', logout: 'تسجيل الخروج',
    register: 'حساب جديد', cart: 'السلة', search: 'ابحث عن قطعة…', admin: 'لوحة التحكم',
    heroKicker: 'مجموعة الشتاء', heroTitle: 'بساطة\nبتحكي عنك', heroText: 'هوديز سادة بقصّات مريحة وقماش ثقيل، مصممة لتلبسها كل يوم وتضل مرتاح.',
    shopNow: 'تسوّق الآن', exploreCats: 'تصفّح التشكيلات', newArrivals: 'وصل حديثاً', onSale: 'عروض', featured: 'مختارات صاد', viewAll: 'عرض الكل',
    freeDelivery: 'توصيل مجاني', freeDeliveryText: 'داخل حمص، وشحن لكل المحافظات', cod: 'الدفع عند الاستلام', codText: 'ما في دفع أونلاين، بتدفع لما توصلك القطعة',
    sizesTitle: 'كل المقاسات', sizesText: 'من الصغير لحد XXXL، بنفس الجودة', products: 'منتج',
    filters: 'الفلاتر', clear: 'مسح', sort: 'الترتيب', size: 'المقاس', price: 'السعر', from: 'من', to: 'إلى', inStock: 'المتوفر فقط', onSaleOnly: 'عليها خصم', all: 'الكل',
    sort_newest: 'الأحدث', sort_oldest: 'الأقدم', sort_price_asc: 'السعر: من الأقل', sort_price_desc: 'السعر: من الأعلى', sort_discount: 'أكبر خصم', sort_best_selling: 'الأكثر مبيعاً', sort_name: 'الاسم',
    results: 'نتيجة', noResults: 'ما لقينا قطع بهالمواصفات', noResultsText: 'جرّب تغيّر الفلاتر أو امسحها', showResults: 'عرض النتائج',
    soldOut: 'نفدت الكمية', lowStock: 'آخر القطع', addToCart: 'أضف للسلة', added: 'انضافت للسلة', chooseSize: 'اختار المقاس', quantity: 'الكمية',
    realPhoto: 'الصورة الحقيقية', aiPhoto: 'تصوّر AI', related: 'قطع مشابهة', description: 'الوصف', save: 'وفّر',
    cartEmpty: 'سلتك فاضية', cartEmptyText: 'ضيف قطع من المتجر وارجع لهون', subtotal: 'المجموع', savings: 'وفّرت', checkout: 'إتمام الطلب', continueShopping: 'كمّل التسوق',
    remove: 'إزالة', unavailable: 'غير متوفر', insufficient: 'الكمية المطلوبة أكبر من المتوفر', fixCart: 'عدّل القطع غير المتوفرة قبل إرسال الطلب',
    yourInfo: 'معلوماتك', name: 'الاسم الكامل', phone: 'رقم الموبايل', governorate: 'المحافظة', address: 'العنوان بالتفصيل', notes: 'ملاحظات (اختياري)',
    placeOrder: 'إرسال الطلب', orderSummary: 'ملخص الطلب', payOnDelivery: 'الدفع نقداً عند الاستلام. رح نتواصل معك لتأكيد الطلب.',
    whatsappConfirm: 'تأكيد الطلب على واتساب', whatsappConfirmText: 'بدك تأكّد أسرع؟ ابعتلنا تفاصيل طلبك على واتساب بكبسة وحدة.',
    orderSent: 'وصلنا طلبك!', orderNumber: 'رقم الطلب', orderSentText: 'رح نتواصل معك قريباً على رقم موبايلك لتأكيد الطلب وموعد التوصيل.',
    email: 'البريد الإلكتروني', password: 'كلمة السر', noAccount: 'ما عندك حساب؟', haveAccount: 'عندك حساب؟', createAccount: 'إنشاء الحساب',
    welcomeBack: 'أهلاً من جديد', joinSaad: 'انضم لصاد', authNote: 'الحساب اختياري: فيك تطلب كزائر، بس مع الحساب بتتابع طلباتك وبتنحفظ سلتك.',
    myOrders: 'طلباتي', profile: 'معلوماتي', changePassword: 'تغيير كلمة السر', currentPassword: 'كلمة السر الحالية', newPassword: 'كلمة السر الجديدة',
    saveChanges: 'حفظ التغييرات', saved: 'تم الحفظ', noOrders: 'ما عندك طلبات لسا', items: 'قطعة', status: 'الحالة',
    notFound: 'الصفحة مو موجودة', notFoundText: 'يمكن الرابط غلط أو الصفحة انحذفت', backHome: 'رجوع للرئيسية',
    footerText: 'هوديز سادة بجودة عالية، مصنوعة لتعيش معك.', contact: 'تواصل معنا', followUs: 'تابعنا', rights: 'كل الحقوق محفوظة',
    color: 'اللون', colorsCount: 'ألوان',
    reviews: 'آراء العملاء', reviewsTitle: 'شو قالوا عن صاد', reviewsSubtitle: 'تجارب حقيقية من زبائننا. جرّبت قطعة من صاد؟ احكيلنا رأيك.',
    reviewsCount: 'تقييم', featuredReview: 'مميّز', saadReply: 'رد صاد', verifiedOrder: 'طلب مؤكد', allReviews: 'كل الآراء', writeReview: 'اكتب رأيك',
    shareOpinion: 'شاركنا رأيك', shareOpinionText: 'تقييمك بيساعد غيرك يختار، وبيساعدنا نصير أحسن.', yourComment: 'رأيك',
    commentPlaceholder: 'كيف كان القماش، المقاس، التوصيل…؟', cityOptional: 'المدينة (اختياري)', cityPlaceholder: 'مثلاً حمص',
    orderNumberOptional: 'رقم الطلب (اختياري)', orderNumberHint: 'إذا كتبته بيطلع جنب رأيك «طلب مؤكد»', sendReview: 'إرسال التقييم',
    rate1: 'سيئ', rate2: 'مقبول', rate3: 'جيد', rate4: 'جيد جداً', rate5: 'ممتاز',
    pickStars: 'اختار عدد النجوم', writeComment: 'اكتب رأيك (3 أحرف على الأقل)', required: 'حقل مطلوب',
    reviewThanks: 'شكراً لرأيك! 🤍', reviewPending: 'وصلنا تقييمك، ورح ينعرض هون بعد ما نراجعه.', writeAnother: 'اكتب رأي تاني',
    noReviews: 'لسا ما في آراء', noReviewsFilter: 'ما في آراء بهالتقييم', beFirst: 'كون أول واحد بيكتب رأيه بصاد.', showing: 'عم نعرض:', loadMore: 'عرض المزيد',
    rateExperience: 'قيّم تجربتك',
    retry: 'إعادة المحاولة', error: 'صار خطأ', loading: 'جاري التحميل…', currency: 'العملة',
  },
  en: {
    home: 'Home', shop: 'Shop', categories: 'Collections', account: 'Account', login: 'Sign in', logout: 'Sign out',
    register: 'Create account', cart: 'Cart', search: 'Search pieces…', admin: 'Dashboard',
    heroKicker: 'Winter collection', heroTitle: 'Simple.\nSays it all.', heroText: 'Plain hoodies in relaxed cuts and heavyweight fabric, made for every day.',
    shopNow: 'Shop now', exploreCats: 'Browse collections', newArrivals: 'New arrivals', onSale: 'On sale', featured: 'SAAD picks', viewAll: 'View all',
    freeDelivery: 'Free delivery', freeDeliveryText: 'In Homs, shipping to every governorate', cod: 'Cash on delivery', codText: 'No online payment, pay when it arrives',
    sizesTitle: 'Every size', sizesText: 'S to XXXL, same quality', products: 'products',
    filters: 'Filters', clear: 'Clear', sort: 'Sort', size: 'Size', price: 'Price', from: 'From', to: 'To', inStock: 'In stock only', onSaleOnly: 'On sale', all: 'All',
    sort_newest: 'Newest', sort_oldest: 'Oldest', sort_price_asc: 'Price: low to high', sort_price_desc: 'Price: high to low', sort_discount: 'Biggest discount', sort_best_selling: 'Best selling', sort_name: 'Name',
    results: 'results', noResults: 'No pieces match', noResultsText: 'Try changing or clearing the filters', showResults: 'Show results',
    soldOut: 'Sold out', lowStock: 'Last pieces', addToCart: 'Add to cart', added: 'Added to cart', chooseSize: 'Choose a size', quantity: 'Quantity',
    realPhoto: 'Real photo', aiPhoto: 'AI view', related: 'You may also like', description: 'Description', save: 'Save',
    cartEmpty: 'Your cart is empty', cartEmptyText: 'Add pieces from the shop and come back', subtotal: 'Subtotal', savings: 'You save', checkout: 'Checkout', continueShopping: 'Continue shopping',
    remove: 'Remove', unavailable: 'Unavailable', insufficient: 'Not enough stock', fixCart: 'Update unavailable items before sending your order',
    yourInfo: 'Your details', name: 'Full name', phone: 'Mobile number', governorate: 'Governorate', address: 'Full address', notes: 'Notes (optional)',
    placeOrder: 'Send order', orderSummary: 'Order summary', payOnDelivery: 'Cash on delivery. We will call you to confirm.',
    whatsappConfirm: 'Confirm on WhatsApp', whatsappConfirmText: 'Want a faster confirmation? Send us your order details on WhatsApp in one tap.',
    orderSent: 'Order received!', orderNumber: 'Order number', orderSentText: 'We will contact you soon to confirm your order and delivery time.',
    email: 'Email', password: 'Password', noAccount: "Don't have an account?", haveAccount: 'Already have an account?', createAccount: 'Create account',
    welcomeBack: 'Welcome back', joinSaad: 'Join SAAD', authNote: 'An account is optional: you can order as a guest, but with one you can track orders and keep your cart.',
    myOrders: 'My orders', profile: 'Profile', changePassword: 'Change password', currentPassword: 'Current password', newPassword: 'New password',
    saveChanges: 'Save changes', saved: 'Saved', noOrders: 'No orders yet', items: 'items', status: 'Status',
    notFound: 'Page not found', notFoundText: 'The link may be wrong or the page was removed', backHome: 'Back home',
    footerText: 'Plain hoodies, made to last.', contact: 'Contact', followUs: 'Follow us', rights: 'All rights reserved',
    color: 'Color', colorsCount: 'colors',
    reviews: 'Reviews', reviewsTitle: 'What people say about SAAD', reviewsSubtitle: 'Real experiences from our customers. Tried a SAAD piece? Tell us.',
    reviewsCount: 'reviews', featuredReview: 'Featured', saadReply: 'SAAD replied', verifiedOrder: 'Verified order', allReviews: 'All reviews', writeReview: 'Write a review',
    shareOpinion: 'Share your opinion', shareOpinionText: 'Your rating helps others choose, and helps us get better.', yourComment: 'Your review',
    commentPlaceholder: 'How was the fabric, the fit, the delivery…?', cityOptional: 'City (optional)', cityPlaceholder: 'e.g. Homs',
    orderNumberOptional: 'Order number (optional)', orderNumberHint: 'Adds a “Verified order” badge to your review', sendReview: 'Send review',
    rate1: 'Bad', rate2: 'Fair', rate3: 'Good', rate4: 'Very good', rate5: 'Excellent',
    pickStars: 'Choose a star rating', writeComment: 'Write your review (at least 3 characters)', required: 'Required',
    reviewThanks: 'Thank you! 🤍', reviewPending: 'We got your review. It will appear here after we check it.', writeAnother: 'Write another',
    noReviews: 'No reviews yet', noReviewsFilter: 'No reviews with this rating', beFirst: 'Be the first to review SAAD.', showing: 'Showing:', loadMore: 'Load more',
    rateExperience: 'Rate your experience',
    retry: 'Try again', error: 'Something went wrong', loading: 'Loading…', currency: 'Currency',
  },
};

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      return localStorage.getItem('saad.lang') === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });
  const setLang = useCallback((l) => {
    setLangState(l);
    try {
      localStorage.setItem('saad.lang', l);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, dir: lang === 'ar' ? 'rtl' : 'ltr', t: (key) => dict[lang][key] ?? dict.ar[key] ?? key }), [lang, setLang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
