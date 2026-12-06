# PATCH-065-J — اقتراح اتجاهات تدوير مناسبة لسرير الطابعة

## الهدف

إظهار اتجاهات تدوير محورية بديلة عندما لا تدخل القطعة في سرير الطابعة بوضعها الحالي.

## التنفيذ

- أضيف فحص يقارن كل تبديلات محاور X/Y/Z الستة بأبعاد السرير المدخلة، ويعرض التبديلات التي تدخل مع أبعادها بعد التدوير.
- الاقتراحات هندسية تقريبية بزاوية 90° حول المحاور؛ لا تبحث عن تدوير مائل ولا تحسب الدعامات أو حواف الطباعة أو إعدادات المادة.
- لا يغيّر الفحص المجسم ولا يطبّق التدوير. ينفذ المستخدم الاتجاه في برنامج التقطيع ثم يعيد الفحص هناك.

## التحقق

- اختبارات الطباعة والواجهة المركزة: 8/8 ناجحة محليًا، وفحص الصياغة نجح.
- مجموعة 3D المركزة: 106 اختبارات نجحت؛ اختبار API المحلي الوحيد لم يفتح loopback بسبب EACCES في بيئة Windows. مجموعة Node الكاملة في CI اجتازت.
- GitHub CI [47623269710](https://github.com/clawahmed-web/abshdy/actions/runs/47623269710) اجتاز الاختبارات وبناء Android ونشر Preview؛ OCR [47623269711](https://github.com/clawahmed-web/abshdy/actions/runs/47623269711) اجتاز.
- Preview [preview-9cd5a23ba349](https://github.com/clawahmed-web/abshdy/releases/tag/preview-9cd5a23ba349) يحتوي [APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-9cd5a23ba349/Abshdy-Android-preview.apk) و[ملف المصدر ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-9cd5a23ba349/Abshdy-V120-source.zip) و[بصمات SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-9cd5a23ba349/SHA256SUMS.txt).

## ما لم يُختبر

لم يُجرَ تدوير في slicer أو استيراد/طباعة فعلية. لم تُختبر أوزان TripoSR أو إعادة بناء صورة على كمبيوتر Lenovo أو هاتف HONOR. محرر 3D موجود في الويب المحلي؛ APK الحالي منفصل ولا يتضمن محرر 3D.

هذا إدراج PATCH-065-J؛ ترقيم PATCH-001 إلى PATCH-120 الأصلي لم يتغير، وmain بقي عند 18717b21da43a7d922d7f9684b7ae573c0c18f88.

## الباتش التالي

PATCH-065-K — إتاحة تطبيق أحد اتجاهات 90° المختارة على الجزء من داخل المحرر مع الحفاظ على مركزه وتسجيل التغيير في التراجع.
