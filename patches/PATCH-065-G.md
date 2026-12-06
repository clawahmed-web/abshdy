# PATCH-065-G — multi-part 3MF export

## الهدف

تسهيل طباعة المشهد بعد تقسيم المجسم إلى قطع: ملف واحد يحتوي كل قطعة كجسم منفصل، مع الحفاظ على ألوان الأوجه المدعومة من برنامج التقطيع.

## التنفيذ

- أُضيف تصدير 3MF محلي داخل المتصفح، دون خدمة مستضافة أو ملفات موديل إضافية.
- يحفظ هندسة كل جزء بعد تحويله إلى إحداثيات المشهد بالملليمتر، ويضع كل جزء داخل عنصر مستقل في بناء 3MF.
- يضمّن ألوان الأوجه عبر امتداد مواد 3MF؛ عرض الألوان يعتمد على دعم برنامج التقطيع. صور الخامات المضمّنة غير مصدّرة.
- يرفض التصدير إذا كان أي جزء مفتوحًا أو غير سليم. الحدود: 64 جزءًا، 250,000 رأس/مثلث، و96 MiB للحزمة.
- أضيفت الواجهة بالعربية والإنجليزية مع توضيح شرط الشبكة المغلقة ومراجعة إعدادات برنامج التقطيع.

## التحقق

- اختبارات 3D والواجهة المركزة: 76/76 ناجحة محليًا.
- CI [47619651797](https://github.com/clawahmed-web/abshdy/actions/runs/47619651797) وOCR [47619651859](https://github.com/clawahmed-web/abshdy/actions/runs/47619651859) نجحا.
- Preview [preview-b08a140dfd7d](https://github.com/clawahmed-web/abshdy/releases/tag/preview-b08a140dfd7d) يحتوي [APK](https://github.com/clawahmed-web/abshdy/releases/download/preview-b08a140dfd7d/Abshdy-Android-preview.apk)، [المصدر](https://github.com/clawahmed-web/abshdy/releases/download/preview-b08a140dfd7d/Abshdy-V120-source.zip)، و[SHA256SUMS](https://github.com/clawahmed-web/abshdy/releases/download/preview-b08a140dfd7d/SHA256SUMS.txt).
- اختبارات الحزمة تغطي CRC لملفات ZIP، العناصر المنفصلة، التحويلات، ألوان الأوجه، الهروب من محارف XML، ورفض القطعة المفتوحة. CI شغّل مجموعة Node الكاملة وبناء APK وفحص عدم وجود إذن الإنترنت.

## ما زال غير متحقق

لم يُختبر الملف داخل برنامج تقطيع أو بطباعة فعلية. ظهور ألوان المواد يختلف حسب برنامج التقطيع والطابعة. لم تُشغّل أوزان TripoSR أو إعادة بناء صورة حقيقية على Lenovo Legion أو HONOR 400 Pro؛ الكود لا يثبت وجود الملفات أو قدرة الجهاز.

هذا إدراج إضافي ولا يغيّر ترقيم PATCH-001 إلى PATCH-120. main ما زال عند 18717b21da43a7d922d7f9684b7ae573c0c18f88.
