# PATCH-065-L — وضع الجزء المحدد على سرير الطابعة

## الهدف

تسهيل تجهيز الجزء للطباعة بعد التأكد من ملاءمته للسرير واختيار الاتجاه.

## التنفيذ

- أضيف وضعان لأصل السرير: توسيط الجزء حول X/Y=0 مع جعل أقل Z يساوي صفرًا، أو وضع أقل X/Y/Z عند الصفر.
- يشترط أن تكون القطعة شبكة مغلقة وأن تدخل أبعادها المدخلة في الاتجاه الحالي.
- يغيّر الإجراء موضع الجزء المحدد فقط؛ يحافظ على الهندسة واللون والدوران والمقياس، ويسجل التغيير في التراجع/الإعادة وحفظ المشروع.
- الأجزاء الأخرى تظل في مواضعها. تحقق من ترتيبها وموضعها في برنامج التقطيع؛ هذه الخطوة لا تضمن نجاح الطباعة.

## التحقق

- اختبارات محرر 3D والطباعة والواجهة المركزة: 63/63 ناجحة محليًا، وفحوص JavaScript نجحت.
- CI [47624946696](https://github.com/clawahmed-web/abshdy/actions/runs/47624946696) اجتاز مجموعة Node الكاملة وبناء Android ونشر Preview؛ OCR [47624946690](https://github.com/clawahmed-web/abshdy/actions/runs/47624946690) اجتاز.
- Preview [preview-6fa019f63b9a](https://github.com/clawahmed-web/abshdy/releases/tag/preview-6fa019f63b9a) يحتوي [APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-6fa019f63b9a/Abshdy-Android-preview.apk) و[ملف المصدر ZIP](https://github.com/clawahmed-web/abshdy/releases/download/preview-6fa019f63b9a/Abshdy-V120-source.zip) و[بصمات SHA-256](https://github.com/clawahmed-web/abshdy/releases/download/preview-6fa019f63b9a/SHA256SUMS.txt).

## ما لم يُختبر

لم يُفتح الملف في برنامج تقطيع ولم تُطبع قطعة فعلية. لم تُختبر أوزان TripoSR أو إعادة بناء صورة على كمبيوتر Lenovo أو هاتف HONOR. محرر 3D موجود في الويب المحلي؛ APK الحالي منفصل ولا يتضمن محرر 3D.

هذا إدراج PATCH-065-L؛ ترقيم PATCH-001 إلى PATCH-120 الأصلي لم يتغير، وmain بقي عند 18717b21da43a7d922d7f9684b7ae573c0c18f88.

## الباتش التالي

PATCH-065-M — إتاحة مسار تثبيت PyTorch محلي يعمل على CPU لأجهزة Windows التي لا يتوفر عليها إعداد CUDA، مع إبقاء الاستدلال والملفات محلية.
