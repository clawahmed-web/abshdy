# Patch 116

Parent: 006633407a510e7b9cd6602e9f71c70440a094ea

ترفض معاينة نقل المكتبة سجل جلسة أو علامة غير صالح حتى عند تكرار معرفه، ولا تقبل علامة خارج عدد صفحات الطبعة المصرّح به. تظل البيانات المحلية محفوظة عند التكرار، وتُرفض العملية قبل الحفظ عند وجود بيانات تالفة.

7 تحققًا جديدًا و61 تحققًا رجعيًا لكل من المصدر والواجهة (136 تحققًا ناجحًا)، عبر JavaScript V8 مع ملفات محاكية. نجح تحليل الملفين. لم يُشغّل المتصفح أو اختبار الدمج المعتمد على حزمة البناء الخارجية.

```
reader/main.js: 7 checks passed
public/raf-reader.js: 7 checks passed
reader/main.js: 6 checks passed
public/raf-reader.js: 6 checks passed
reader/main.js: 7 checks passed
public/raf-reader.js: 7 checks passed
reader/main.js: 7 checks passed
public/raf-reader.js: 7 checks passed
reader/main.js: 6 checks passed
public/raf-reader.js: 6 checks passed
reader/main.js: 7 checks passed
public/raf-reader.js: 7 checks passed
reader/main.js: 7 checks passed
public/raf-reader.js: 7 checks passed
reader/main.js: 7 checks passed
public/raf-reader.js: 7 checks passed
reader/main.js: 8 checks passed
public/raf-reader.js: 8 checks passed
reader/main.js: 6 checks passed
public/raf-reader.js: 6 checks passed
```
