# Patch 118

Parent: 30a4fc39fabcd91a6e9c01db5c8eeefe7e950edc

استعادة حقول التقدم والأخطاء كلٌّ على حدة، والتحقق من موضع الدرس، والرجوع إلى صيغة التخزين القديمة عند تعذّر قراءة النسخة الحديثة. لا يضمن هذا إصلاح التجمد الذي أبلغ عنه المستخدم لأن المتصفح لم يُشغّل.

11/11 تحققًا جديدًا و72/72 تحققًا رجعيًا من ملفات الاختبارات باستخدام JavaScript V8 وتخزين/ملفات محاكية؛ نجح تحليل app.js. لم يُشغّل Node CLI أو Playwright أو Chromium.

```
11 checks passed
6 checks passed
7 checks passed
8 checks passed
6 checks passed
8 checks passed
8 checks passed
6 checks passed
7 checks passed
7 checks passed: export preserves valid unique scene IDs; merge adds completed scenes without erasing local; repeat import is idempotent; legacy backup leaves stage untouched; reject malformed and out-of-range scenes; corrupt local data is handled; rollback keeps local stage if storage write fails
9 checks passed
```
