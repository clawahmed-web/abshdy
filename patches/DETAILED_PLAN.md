## PATCH-098-F1 — reconcile lease persistence/restart tests

- Re-authenticate owner sessions after every server restart before owner-only API calls; sessions are intentionally in-memory.
- Assert absent persisted optional fields using nullish semantics where JSON normalization may produce null.
- Verify worker results remain encrypted at rest and are decrypted only through the authenticated admin detail endpoint.
- Preserve worker bearer-token authentication, lease ownership, stale-result rejection, and authorization checks.
- Require exact-head Node, backup/source packaging, Android and Chromium CI. No local execution claimed.

## PATCH-098 — worker signal integration CI repair

- Fix spawned-process SIGINT/SIGTERM integration tests that timed out in PATCH-097's Node run.
- Use a dedicated child fixture with IPC readiness and abort acknowledgement, register waits before signal delivery, and guarantee child cleanup.
- Remove the duplicate exact-16-KiB regression and assert oversized diagnostic reads do not mutate the file.
- Require exact-head Node, backup/source packaging, Android and Chromium CI. No local execution claimed.

## PATCH-097 — owner metadata byte-limit boundary

- Verify the owner-record size limit is inclusive: exactly 16 KiB is accepted when structurally valid, while larger records are rejected.
- Exact-head Node/backup/source packaging/Android/Chromium CI is required. No local execution is claimed.

## PATCH-087 — worker lease HTTP integration (candidate; exact-head CI pending)

- Wire the lease state machine into the authenticated device polling and result endpoints.
- Include lease ID and expiry in the claim response; require the current lease ID for result writes.
- Reclaim expired leases on worker polling and reject stale/missing lease submissions.
- Propagate lease IDs through worker success and failure paths.
- Roll back in-memory job mutations if persistence fails.
- Limitation: persistence remains serialized within one server process; multi-process locking/transactions are not implemented.
- Verification: exact-head Node/Android/Chromium Actions pending. No live Ollama, remote scheduler, or physical handset test is claimed.

# خريطة Abshdy V120 التفصيلية — 120 بندًا

هذه خريطة العمل الكاملة، وليست إعلانًا بأن البنود كلها انتهت. الحالة بجانب كل بند مبنية على التنفيذ والتحقق الموجودين فعلًا: [x] متحقق، [~] جزئي أو ينتظر تحققًا، [ ] لم يبدأ. أرقام البنود تقسم نطاق المنتج والاختبار؛ أما ملفات PATCH-NNN.md فهي سجل تسليمات GitHub المتتابعة، وقد يحقق التسليم الواحد أكثر من بند. PATCH-011 أضاف اختبار استعادة آمنًا للأصل؛ ومراجعة إصدار V120 النهائية ما زالت مطلوبة.


## إضافة 3D — PATCH-065-M

أضاف PATCH-065-M خيارًا اختياريًا لتثبيت PyTorch وTorchVision المحليين بنسخة CPU داخل بيئة TripoSR المعزولة على Windows، عند تعذر استيراد PyTorch. هذا يسهّل بدء مسار المجسم الكامل على جهاز دون CUDA، لكنه قد يكون أبطأ ولا يثبت نجاح inference أو جودة الشبكة. المسار الافتراضي لـGPU يظل موجودًا، وأوزان TripoSR لا تدخل Git. الاختبارات المركزة 13/13، وCI [47626188005](https://github.com/clawahmed-web/abshdy/actions/runs/47626188005)، وOCR [47626188040](https://github.com/clawahmed-web/abshdy/actions/runs/47626188040)، وPreview [preview-71975225a6b4](https://github.com/clawahmed-web/abshdy/releases/tag/preview-71975225a6b4) نجحوا. تثبيت النموذج والاستدلال الفعلي على جهاز المالك وفحص التقطيع والطباعة ما زالت مطلوبة. هذا إدراج مستقل لا يغير أرقام البنود الأصلية من 120.

## الاستعادة والبنية والتسليم (001–010)

1. [x] استعادة نموذج V1 الأصلي داخل المشروع. التحقق: فحص الملفات المستخرجة وحفظ ملف ZIP الأصلي دون تعديل.
2. [x] إنشاء بنية V120 وإعداد أوامر التشغيل والاختبار والتجميع. التحقق: تشغيل Node.js 20 والأوامر من مجلد المشروع.
3. [x] بناء واجهة API مستقلة عن حزم npm مع ربط محلي آمن افتراضيًا. التحقق: يبدأ الخادم على loopback وتبقى الكتابة محمية بالمصادقة وفحص المصدر.
4. [~] استكمال واجهة موقع مرنة للهاتف والحاسوب. التحقق المتبقي: فحص فعلي في متصفح على عروض صغيرة وكبيرة.
5. [~] استكمال العربية والإنجليزية من الواجهة إلى رسائل النظام. التحقق المتبقي: مراجعة كل الشاشات والنصوص والاتجاه في المتصفح.
6. [x] حفظ ملاحظات كل تسليم وحالته والخطوة التالية. التحقق: ملف PATCH مستقل لكل تسليم مكتمل وملاحظات صريحة عن النواقص.
7. [x] فحص GitHub والمحافظة على main وإنشاء develop من خط الأساس. التحقق: رفع متتابع fast-forward دون تعديل main.
8. [~] توثيق طريقة استكمال Patch بعد Patch ومزامنته. المتبقي: أتمتة آمنة متكررة للفحص والرفع مع بقاء مراجعة المحتوى.
9. [x] إنتاج ZIP تراكمي بتقرير اختبارات وبيان بصمات SHA-256 وبصمة ZIP جانبية. التحقق: استخراج كل مدخل بالذاكرة ومطابقة الحجم وCRC وSHA-256.
10. [x] إجراء استعادة فعلية لنسخة V1 داخل مجلد مؤقت وفحص كل الملفات. الاستعادة التجريبية تمر وتزيل مجلدها المؤقت؛ مراجعة إصدار V120 النهائية باقية بالبند 120.

## الموقع والمحادثة والحفظ (011–020)

11. [~] إكمال التنقل بين الشات والمكتبة والاستوديو والإدارة على الشاشات الصغيرة. المتبقي: تجربة لوحة المفاتيح واللمس وأحجام العرض.
12. [~] توضيح أوضاع Chat وCode وVision واختيار الموديل المحلي. التحقق: قوائم الاستخدام ورسائل فشل الموديل وبدائل النماذج.
13. [~] تحسين تعليمات الرد باللهجة المصرية الطبيعية. المتبقي: مجموعة أسئلة مصرية ومراجعة بشرية للوضوح والدقة.
14. [~] استكمال تعليمات الإنجليزية ومبدل اللغة. المتبقي: مراجعة أن كل الرسائل والتنبيهات تتغير دون إعادة تشغيل.
15. [~] ربط Ollama المحلي للمحادثة والصور المتوافقة. أضيف فحص loopback ثابت للمحادثة دون حفظ prompt؛ المتبقي تشغيله على Ollama حقيقي وتجربة موديل وصورة فعلية.
16. [x] حفظ المحادثات على الخادم وإعادتها بعد إعادة التشغيل. اختبار restart قائم؛ أضاف Patch 016 استعادة لقطة مؤقتة كاملة عند انقطاع rename واختبار 12 كتابة متزامنة.
17. [~] أدوات إعادة التسمية والبحث وتصدير Markdown. أضيفت أرشفة قابلة للاستعادة واختبار API؛ مراجعة التصدير والمتصفح وإتاحة الواجهة ما زالت مفتوحة.
18. [~] إنشاء محادثة وحذف محادثة محددة. GitHub Actions run 47359478880 نجح لاختبار حذف المحددة وبقاء الشقيقة؛ تأكيد المتصفح وتحديث القائمة بصريًا ما زالا مفتوحين.
19. [x] بث الرد مع الإيقاف والحفظ الجزئي وإعادة المحاولة ومنع تكرار الرسالة؛ Patch 019 اختبر أخطاء Ollama والمزود المتوافق وحفظ الجزء المنقطع. CI مرّ بـ37/37 وبناء Android في run 47363213613.
20. [~] ربط جلسات المالك ومتابعة السياق؛ Patch 020 اختبر رسالة من جلسة ثانية ويحافظ على موضع القراءة ويرفض نتيجة مزامنة قديمة. CI مرّ بـ38/38 وبناء Android في run 47408222159؛ مراجعة المتصفح والأدوار المتعددة ما زالت مفتوحة.

## الحسابات والأمان (021–030)

21. [~] إنشاء حساب المالك من loopback؛ Patch 021 يمنع سباق طلبين متزامنين واختبار CI يؤكد حفظ مالك واحد (39/39). استعادة الحساب والتجهيز للنشر ما زالا مفتوحين.
22. [x] تخزين كلمة المرور باستخدام scrypt ومقارنة آمنة. التحقق: لا تحفظ كلمة المرور الصريحة واختبار الدخول ينجح.
23. [x] حماية جلسة الدخول بملف Cookie من نوع HttpOnly وSameSite. التحقق: فحص رؤوس الجلسة ورفض الطلبات غير المصادق عليها.
24. [x] رفض طلبات الكتابة من مصدر مختلف وإرسال رؤوس الحماية. التحقق: اختبار Origin غير المسموح ورؤوس HTML.
25. [~] الحد من محاولات الدخول المتكررة لكل عنوان. الحالي: ثماني محاولات خلال عشر دقائق وحد داخل العملية؛ المتبقي تخزين مشترك واختبارات انتهاء الجلسة.
26. [x] إضافة عدة مستخدمين وأدوار منفصلة. تحقق: عزل المحادثات والمشاريع والقواعد، ومنع صلاحيات العضو، واختبارات تسجيل الدخول وإبطال الجلسات؛ CI للباتش 026 أخضر.
27. [x] تغيير كلمة المرور ورموز استعادة محلية لمرة واحدة، تدوير الجلسات، ورسائل عامة للحسابات غير الموجودة أو الرموز الخاطئة. 61/61 اختبارًا نجحت في CI run 47505350062 مع استعادة النسخة وفحوص أندرويد؛ فحص المتصفح ما زال مطلوبًا.
28. [x] دعم قواعد عامة أو خاصة بالمشروع ومكتبة ملفات قابلة للإدارة مع سجل تدقيق للمالك. 68/68 اختبارًا وفحص الاستعادة وبناء أندرويد وفحص غياب إذن الإنترنت نجحت في CI run 47517371652.
29. [x] منع رفع الأسرار وبيانات التشغيل ووزنات النماذج وقواعد البيانات والسجلات وملفات البناء. فحص 174 commit لم يجد توقيعات أسرار معروفة؛ 69/69 اختبارًا وفحص استعادة وبناء أندرويد نجحت في CI run 47517914651.
30. [~] توثيق نموذج تهديد ومراجعة مصدر يدوية في PATCH-030.md. المتبقي: مراجعة مستقلة منفصلة ومعالجة أو قبول F-1 إلى F-5؛ لذلك لا يعد التطبيق جاهزًا للنشر العام.

## البرمجة وإدارة قواعد البيانات (031–040)

31. [~] تحسين تعليمات وضع البرمجة لاستخدام لغة المستخدم وشرح الافتراضات والخطوات وعدم ادعاء التشغيل، مع ضوابط SQL الإنتاجية. اختبارات تعليمات الموجه 5/5 وNode 77/77؛ المتبقي تقييم إجابات فعلية بالعربية والإنجليزية على موديل Ollama المحلي.
32. [~] إضافة وضع DBA مستقل يفترض عدم وجود اتصال حي، ويطلب المحرك والمخطط، ويفضل الاستعلامات القرائية ويشرح مخاطر الكتابة وEXPLAIN ANALYZE. اختبارات الموجه 3/3 وNode 80/80؛ المتبقي تقييم SQL والنسخ الاحتياطي والترحيل على الموديل المحلي.
33. [~] توضيح أن كتابة الكود لا تشغله، وإظهار معاينة المصدر، وطلب موافقة منفصلة لكل تشغيل، ونسبة النتائج لخرج حاوية Docker المحلية مع رمز الخروج والخرج/الأخطاء. فحص التكامل وNode 80/80؛ تشغيل Docker الحقيقي غير ممكن هنا لأنه غير مثبت.
34. [~] اختبارات بناء خطة Docker لـJavaScript: شبكة معطلة، نظام ملفات للقراءة فقط، إسقاط الصلاحيات، مستخدم غير root، حدود الموارد، وتمرير الشفرة عبر stdin. Node 83/83 واستعادة V1 نجحت؛ المتبقي تحقق التنفيذ والعزل فعليًا على Docker.
35. [~] فحص خطة Python داخل Docker: ‎-I و-S وتمرير الشفرة كوسيط واحد، بلا شبكة أو كتابة للنظام، بهوية غير root وحدود موارد ومهلة. Node 83/83؛ المتبقي إثبات التشغيل والحدود في Docker حقيقي.
36. [~] أداة تحقق محلية بلا تنزيل صور تختبر الشبكة وملفًا مضيفًا والكتابة خارج tmpfs والذاكرة والمهلة وتنظيف الحاوية بعد timeout. Node 86/86؛ Docker غير مثبت، لذا قياس العزل الفعلي ما زال معلقًا.
37. [~] أداة محلية تراجع SELECT واحدًا وتبني قالب EXPLAIN لـPostgreSQL/MySQL/SQLite دون اتصال أو تنفيذ، وترفض الكتابات والتعدد وSELECT INTO والأقفال. 10 اختبارات للمحلل وNode 96/96؛ المتبقي تحقق لهجي بمخططات حقيقية.
38. [~] إضافة ملفات اتصال PostgreSQL/MySQL محلية ببيانات اعتماد مشفرة ومنفذ loopback فقط، مع رفض نمط الكتابة واختبارات حفظ/حذف وعزل الأسرار. 101/101 اختبارًا نجحت؛ الاتصال الفعلي ومنح read-only الحقيقي غير متحققين بعد.
39. [~] تفسير محلي إرشادي لنصوص خطط PostgreSQL/MySQL/SQLite ورموز الأخطاء الشائعة، بلا اتصال أو تنفيذ أو إعادة عرض للنص الملصق. 8 اختبارات تشخيصية والمجموعة كاملة 109/109؛ التحقق بخطط فعلية وعلى متصفح ما زال مطلوبًا.
40. [~] سجل مالك لطلبات SQL محلية مشفرة مع موافقة منفصلة وبصمة للاستعلام وسببها وإلغاء الطلب المعلق. 110/110 اختبارًا نجحت؛ السجل يقول بوضوح «موافق عليه ولم يُنفذ» لأن مسار اتصال/تنفيذ قواعد البيانات غير موجود بعد.

## فهم الصور وOCR (041–050)

41. [~] توحيد فحص MIME وBase64 وبصمات JPEG/PNG/WebP واستخدامه في chat وstream وOCR و3D. اختبارات الوحدة 6/6 والمجموعة 116/116؛ فك ترميز البكسلات ومجموعة أوسع للتلف ما زالا مطلوبين.
42. [x] اختبار الحد الموحد بعد طلب المالك: chat/stream/OCR و3D حتى 20 MiB؛ chat/OCR/3D تقبل الحد نفسه وترفض +1، والصور التالفة لا تصل للمعالج أو الحفظ. مكتبة الملفات تبقى 8 MiB؛ اختبارات الوحدة 6/6 والمجموعة 116/116.
43. [~] تمرير الصورة إلى Ollama المحلي في الإرسال العادي والمتدفق؛ اختبار تكاملي محلي 1/1 والمجموعة 117/117 يؤكدان الصورة وتعليمات الرؤية وعدم حفظ بياناتها. اختبار نموذج رؤية فعلي ووصف صور معروفة ما زالا مطلوبين.
44. [~] أداة قياس رؤية محلية بثلاث صور PNG اصطناعية وأسئلة عربية/إنجليزية ومقاييس الدقة والتغطية والزمن. الاختبارات 4/4 والمجموعة 121/121؛ تشغيل موديل رؤية حقيقي على هذه الصور ما زال مطلوبًا.
45. [~] دعم OCR اختياري عبر Tesseract مع تنظيف الملفات المؤقتة. اختبارات المحرك الوهمي تغطي الخروج غير الناجح وغياب العربية والمهلة وتجاوز حد الخرج وغياب البرنامج، وتتحقق من تنظيف الصور المؤقتة. المجموعة كاملة 123/123؛ محرك Tesseract وحزم العربية/الإنجليزية غير مثبتة، لذا دقة المحرك الحقيقي لم تتحقق.
46. [~] تقييم مطبوع عربي/إنجليزي بأربع صور اصطناعية مع تقرير CER/WER والتغطية والمطابقة والزمن منفصل للمطبوع والدقة المنخفضة. اختبار Windows المحلي 5/5؛ CI run 47541853578 استخدم Tesseract 5.5.0 وحقق تطابق 4/4 وCER/WER=0 وتغطية 100% ومتوسط 152ms. النتيجة تخص العينات الاصطناعية فقط؛ الصور الطبيعية الأوسع ما زالت غير مقاسة.
47. [x] الصور في chat/OCR/3D مؤقتة افتراضيًا؛ رفع الصورة صراحة إلى المكتبة هو اختيار الاحتفاظ. اختبار الصورة يثبت تطابق الملف المحفوظ، عدم وضع البايتات في metadata، ثم حذف النسخة وmetadata فعليًا ورجوع 404 للتنزيل. رسائل العربية/الإنجليزية توضح السلوك. الحذف يعني إزالة نسخة أبشدي النشطة، لا ضمان محو نسخ نظام الملفات أو النسخ الاحتياطية.
48. [~] دعم OCR لأكثر من صورة وPDF محليًا؛ 20 MiB لكل ملف و10 صور/صفحات إجمالًا، Poppler يرسم صفحات PDF بالتتابع، والحالة تعلن تقدم الملفات، والملفات المؤقتة تُحذف. اختبار PDF المحلي 4/4 والمجموعة 130/130؛ CI run 47545572078 قرأ النص المتوقع في صفحتين اصطناعيتين بـTesseract 5.5.0. هذا يفحص المسار فقط لا الدقة العامة.
49. [~] معاينة للصورة في chat ووصف بديل لصورة مصدر 3D، إزالة الصورة بلوحة المفاتيح، إلغاء object URL المؤقت، ونسبة تجهيز الملف وحالة حية لمعالجة OCR/الموديل. المجموعة 130/130؛ مراجعة بصرية ولوحة مفاتيح وقارئ شاشة على المتصفح/الهاتف ما زالت مطلوبة.
50. [~] مراجعة خصوصية وأمان الوسائط جزئيًا: حظر الاستدلال الخارجي، رفض عناوين Ollama البعيدة والتحويلات، حذف إعدادات المزود القديمة، تحديد قراءتي طلب متزامنتين ومهلة 30 ثانية. الاختبارات المركزة 6 Node و2 Python، المجموعة 134/134، وCI run 47552137629 وOCR run 47552137613 نجحا. مراجعة المتصفح وحدود فك الصور، F-1/F-4/F-5، والمصادقة قبل قراءة الجسم ما زالت مفتوحة.

## استوديو 3D والتحويل إلى مجسم (051–060)

تحديث بعد PATCH-056: PATCH-056-A يفحص ملفات TripoSR المحلية دون عرض المسارات، ويشغّل إعادة بناء كاملة تلقائيًا عند رفع الصورة إذا كانت الملفات موجودة، ويبقي نقش 2.5D خيارًا منفصلًا. اختبارا الجاهزية و5 اختبارات واجهة نجحت؛ preview CI 47590527271 وOCR CI 47590527287 نجحا ونُشرت الحزمة عند preview-8eb37e5bb731. اختبار API تعذر محليًا بسبب `EACCES` لكنه نجح في CI. PATCH-057 يضيف تحديد الجزء الظاهر وتحريكه بالسحب؛ الاختبارات المركزة 34/34 وpreview CI 47591611639 وOCR CI 47591611619 نجحتا، ونُشرت الحزمة عند preview-24e2c7a8d3df. مراجعة المتصفح واللمس ما زالت مفتوحة. PATCH-057-A يضيف قصًا مستويًا على X/Y/Z مع غطاءين مغلقين وتصدير STL منفصل لكل جزء؛ 38 اختبارًا مركزًا نجحت، وCI 47594019993 وOCR 47594019932 اجتازا، ونُشرت الحزمة عند preview-e9370ee93fda. الأجسام المجوفة أو المعقدة تُرفض لتجنب قص مفتوح. PATCH-057-B يضيف تلوينًا مسطحًا قابلًا للتراجع لكل جزء وتصدير OBJ+MTL؛ 41/41 اختبارًا مركزًا، وCI 47596481716 وOCR 47596481735 اجتازا، ونُشرت الحزمة preview-0ce7736e958f. PATCH-057-C يضيف تجهيزًا محليًا بموافقة المستخدم وفحص Python/الموديل ومحاولات CUDA أقل استهلاكًا للذاكرة ثم fallback للمعالج؛ 49/49 اختبارًا مركّزًا يتضمن Python/CLI افتراضيًا، وستة فحوص syntax وPowerShell parser نجحت محليًا، وAPI loopback تعذر بسبب `EACCES`، وCI قيد التشغيل. لم تُجرَ إعادة بناء فعلية بعد؛ لم يتغير تسلسل البنود الأصلية.

معايير 3D التي أكدها المالك للباتشات 057–060 وما يلزم بعدها: تحكم مباشر في أجزاء المجسم ونقاطه وأوجهه، قص وإضافة وتلوين يغيّرون بيانات المجسم فعلًا، وتقسيمه إلى قطع مستقلة للطباعة. PATCH-057 يضيف تحديد الجزء وتحريكه، وPATCH-057-A قصًا مستويًا محدودًا مع STL مغلق لكل قطعة، وPATCH-057-B لونًا مسطحًا مستقلًا لكل جزء، وPATCH-057-C تجهيزًا محليًا وفحصًا للـruntime ومحاولات ذاكرة أقل. هذه خطوات جزئية: لا توجد إعادة بناء فعلية موثقة؛ أضاف PATCH-065-A تلوين الأوجه المحددة وحفظه وتصديره كمواد OBJ/MTL، وPATCH-065-B تقسيم المستوى المحلي بأي متجهة X/Y/Z إلى قطعتين مغلقتين. ما زال مطلوبًا Boolean add/subtract وتقسيم عدة أجزاء في عملية واحدة ودهان أدق بفرشاة، وفحص slicer وتجربة طباعة قبل ادعاء الجاهزية.

51. [~] إضافة أبعاد Box رقمية X/Y/Z بالملليمتر تغيّر رؤوس المجسم الفعلية وتحافظ على المركز والطوبولوجيا، وتدعم التراجع والتصدير. اختبارات محرر/عارض 3D نجحت 22/22 والمجموعة كاملة 136/136؛ CI run 47553839792 وOCR run 47553839809 نجحا. المراجعة البصرية واللمس على الهاتف ما زالا مطلوبين.
52. [~] زيادة دقة سطح Sphere إلى 482 رأسًا و960 مثلثًا، وإضافة أقطار X/Y/Z بالملليمتر لتشكيل الكرة/الإهليلج الفعلي مع حفظ الطوبولوجيا والتصدير والتراجع. اختبارات المحرر/العارض 24/24 والمجموعة كاملة 138/138؛ CI run 47554811963 وOCR run 47554812024 نجحا. مراجعة الهاتف/المتصفح ما زالت مطلوبة.
53. [~] زيادة جوانب Cylinder إلى 48 وإضافة قطر X/Z وارتفاع Y بالملليمتر؛ إثبات 96 رأسًا و50 وجهًا منها غطاءان، و188 مثلثًا مغلقًا بعد التحويل، وفهارس OBJ سليمة. الاختبارات المركزة 26/26 والمجموعة كاملة 140/140؛ CI ومراجعة الهاتف/المتصفح ما زالت مطلوبة.
54. [~] دوران المعاينة بسحب الماوس/إصبع واحد، وتكبيرها بعجلة الماوس أو بلمس إصبعين، مع شريط وصول بلوحة المفاتيح وأسهم و+/− وHome لإعادة الضبط. التكبير للكاميرا فقط؛ الأبعاد والتصدير لا يتغيران. Node 141/141؛ مراجعة اللمس الفعلية على HONOR 400 Pro ما زالت مطلوبة. نشر APK وحزمة المصدر إلى Latest Release مضاف لنجاح develop.
55. [~] تصدير OBJ مع تعليق يوضح وحدة المليمتر وتنبيه ثنائي اللغة. قارئ مستقل في الاختبار يثبت أبعاد X/Y/Z غير المتماثلة وموضع العالم وحدود الأجزاء وفهارس الأوجه ذات الأساس 1 وطوبولوجيا الوجهين. الاختبارات المركزة 27/27 والمجموعة كاملة 143/143؛ CI [47578506509](https://github.com/clawahmed-web/abshdy/actions/runs/47578506509) وOCR [47578506581](https://github.com/clawahmed-web/abshdy/actions/runs/47578506581) نجحا. إدراج PATCH-055-A المضاف بعد هذا الباتش يوقف طلب كلمة المرور في إنشاء المالك؛ المراجعة البصرية وبرنامج العرض الخارجي وفحص slicer ما زالت مطلوبة.
56. [~] استيراد GLB وOBJ/MTL إلى أجزاء قابلة للتحرير؛ تحويل m إلى mm، وعرض ألوان الخامات وحفظ بيانات PBR وصور GLB المضمّنة. اختبارات الملفات غير الصالحة ومجموعات المواد نجحت محليًا. المتبقي: CI، مراجعة ملفات مستخدم فعلية، عرض صور الخامات، وفحص slicer. إضافة [PATCH-065-P](PATCH-065-P.md) تحفظ ألوان RGB من رؤوس OBJ في ألوان الأوجه القابلة للتعديل، وتتيح توحيد لون الجزء مع التراجع. اجتازت الاختبارات المركزة 62/62 والبناء.
57. [~] تحديد المجسمات الظاهرة بالسماكة/العمق وتحريكها مباشرة في المعاينة مع ضبط المحاور والدوران والمقياس. إدراج PATCH-065-A/B/C/D/E/F/G/H أضاف تلوين الأوجه، قصًا حرًا وتقسيمًا متعددًا، عمليات Boolean محلية، إصلاح فتحات مستوية، وفحص طباعة مستقل لناتج الصورة. فحوص F المركزة 73/73؛ CI [47618005257](https://github.com/clawahmed-web/abshdy/actions/runs/47618005257), OCR [47618005279](https://github.com/clawahmed-web/abshdy/actions/runs/47618005279), وPreview [preview-e5199c53e6e6](https://github.com/clawahmed-web/abshdy/releases/tag/preview-e5199c53e6e6) اجتازت. المتبقي: inference حقيقي، مراجعة المتصفح/اللمس، وتجربة slicer والطباعة. PATCH-065-G adds a single multi-object 3MF export in millimeters with part-level separation and triangle material colors, guarded by closed-mesh checks. Focused 3D/UI tests 76/76; CI [47619651797](https://github.com/clawahmed-web/abshdy/actions/runs/47619651797), OCR [47619651859](https://github.com/clawahmed-web/abshdy/actions/runs/47619651859), and preview [preview-b08a140dfd7d](https://github.com/clawahmed-web/abshdy/releases/tag/preview-b08a140dfd7d) passed. Slicer color rendering and a physical print remain unverified. PATCH-065-H adds a single ZIP with one independently printable STL per valid scene part, world millimeters, sanitized filenames and a manifest; STL has no color. Focused 3D/UI tests 80/80; CI [47620938069](https://github.com/clawahmed-web/abshdy/actions/runs/47620938069), OCR [47620938222](https://github.com/clawahmed-web/abshdy/actions/runs/47620938222), preview [preview-68264ed5a4c4](https://github.com/clawahmed-web/abshdy/releases/tag/preview-68264ed5a4c4) passed. No slicer or physical print was tested. PATCH-065-I also adds current-orientation printer-bed fit checking; see its inserted note. PATCH-065-J reports which 90-degree axis permutations fit the entered printer bed; focused tests 8/8, full CI/OCR and Preview passed. It does not rotate the mesh. PATCH-065-K adds undoable application of a fitting orientation in the 3D editor while preserving world-space center and scale; focused tests 61/61 and full CI/OCR/Preview passed. PATCH-065-L adds selected-part placement at a centered or corner bed origin when the part is closed and fits; focused tests 63/63 and full CI/OCR/Preview passed.
58. [~] تراجع/إعادة داخل جلسة محرر 3D مع حفظ/تحميل مشروع محلي يشمل الأجزاء والهندسة والخامات والتحويلات وسجلًا محدودًا؛ اختبارات mesh/project/UI اجتازت 48/48، وCI [47599712418](https://github.com/clawahmed-web/abshdy/actions/runs/47599712418) وOCR [47599712404](https://github.com/clawahmed-web/abshdy/actions/runs/47599712404) اجتازا، والإصدار [preview-f4e287dd29df](https://github.com/clawahmed-web/abshdy/releases/tag/preview-f4e287dd29df) يحتوي APK والمصدر والبصمات. مراجعة المتصفح والاسترجاع اليدوي بعد إعادة التشغيل ما زالت مطلوبة.
59. [~] PATCH-022-A provides optional 2.5D relief and PATCH-022-B adds local TripoSR with a solid surface preview; PATCH-057-C adds runtime readiness and PATCH-059 improves Windows setup by preferring Python 3.11/3.10, building torchmcubes after PyTorch, and documenting optional C++/CUDA requirements. Mesh/project/TripoSR UI checks passed 49/49; PowerShell parsing passed. CI [47600723338](https://github.com/clawahmed-web/abshdy/actions/runs/47600723338), OCR [47600723415](https://github.com/clawahmed-web/abshdy/actions/runs/47600723415), and release [preview-1000fe30a259](https://github.com/clawahmed-web/abshdy/releases/tag/preview-1000fe30a259) passed. Model weights, a real image inference, runtime/quality measures, and browser/phone review remain. إضافة [PATCH-065-O](PATCH-065-O.md) تجهز ملف إعداد DINO للتشغيل دون شبكة وتضيف خيار استخراج السطح على CPU بحزمة جاهزة. نجحت فحوص الجاهزية 23/23 والبناء، وتجربة تحويل صورة فعليًا ما زالت جارية. في [PATCH-065-R](PATCH-065-R.md) نجح تحويل صورة كرسي عامة على ويندوز باستخدام المعالج خلال 94.255 ثانية. الشبكة الناتجة قابلة للتعديل ومكوّنة من 18,268 مثلثًا ملوّنًا. تظل سرعة جهاز المالك وجودة صور متنوعة غير متحققتين.
60. [~] Relief and TripoSR validate closure and face winding before STL. PATCH-060 reports selected-part world X/Y/Z millimeter dimensions, triangle count, and volume when valid, and disables export for open geometry. PATCH-065-I checks printer-bed fit, J lists fitting 90-degree axis permutations, K applies one with undo, and L places the selected closed fitting part at a centered or corner origin. Focused tests 63/63; CI [47624946696](https://github.com/clawahmed-web/abshdy/actions/runs/47624946696), OCR [47624946690](https://github.com/clawahmed-web/abshdy/actions/runs/47624946690), and preview [preview-6fa019f63b9a](https://github.com/clawahmed-web/abshdy/releases/tag/preview-6fa019f63b9a) passed. Slicer validation and physical printing remain open; إضافة [PATCH-065-N](PATCH-065-N.md) تعرض مواضع القص وأبعاد كل قطعة مغلقة قبل التنفيذ حسب مساحة الطابعة عند تجاوز محور واحد. اجتازت الاختبارات 78/78 والبناء على GitHub. تظل تجربة برنامج التقطيع والطابعة مفتوحة. إضافة [PATCH-065-Q](PATCH-065-Q.md) تدعم معاينة القص حسب سرير الطابعة على أكثر من محور، مع فحص إغلاق كل قطعة وأبعادها قبل التطبيق. اجتازت 71/71 اختبارًا والبناء. تجربة برنامج التقطيع والطباعة ما زالت مفتوحة.

## اكتشاف العتاد وتوجيه النماذج (061–070)

61. [~] CPU/RAM reporting considers Linux cgroup v1/v2 limits, nested process paths, and visible Windows/system resources; the API exposes effective RAM and CPU limits. Focused hardware/mesh/print tests passed 42/42; CI [47603703176](https://github.com/clawahmed-web/abshdy/actions/runs/47603703176), OCR [47603703157](https://github.com/clawahmed-web/abshdy/actions/runs/47603703157), and preview [preview-634e91e42906](https://github.com/clawahmed-web/abshdy/releases/tag/preview-634e91e42906) passed. Cgroup fixtures are simulated; Lenovo measurements remain open.
62. [~] NVIDIA memory parsing converts nvidia-smi MiB to GiB and leaves failed/missing probes unknown; multiple cards are not added together. Focused hardware/mesh/print tests passed 44/44; CI [47604210290](https://github.com/clawahmed-web/abshdy/actions/runs/47604210290), OCR [47604210237](https://github.com/clawahmed-web/abshdy/actions/runs/47604210237), and preview [preview-0e67846708d5](https://github.com/clawahmed-web/abshdy/releases/tag/preview-0e67846708d5) passed. No target GPU measurement or TripoSR inference was run.
63. [~] فصل توجيه RAM العام عن VRAM لمسار الصورة إلى 3D: كارت 4GB أقل من مرجع TripoSR التقريبي 6GB حتى مع RAM 16GB، وبلوغ المرجع لا يضمن الاستدلال. مجموعة اختبارات 3D/العتاد المحلية نجحت 80/81؛ الاختبار الوحيد المتعثر هو API loopback بسبب Windows EACCES. اختبارات hardware/UI نجحت 18/18 وsyntax checks نجحت. CI [47606237453](https://github.com/clawahmed-web/abshdy/actions/runs/47606237453) وOCR [47606237490](https://github.com/clawahmed-web/abshdy/actions/runs/47606237490) وPreview [preview-279ce44ca0db](https://github.com/clawahmed-web/abshdy/releases/tag/preview-279ce44ca0db) نجحت. لم يُختبر GPU المستخدم أو inference حقيقي.
64. [x] توضح واجهة API أساس ترشيح الحجم وحد البايتات والهامش وأنه تقديري، وتختار أكبر موديل محلي مثبت تحت حد 80% من VRAM المرصودة أو 35% من RAM الفعلية. اختبارات hardware نجحت 10/10؛ CI [47607164682](https://github.com/clawahmed-web/abshdy/actions/runs/47607164682)، وOCR [47607164662](https://github.com/clawahmed-web/abshdy/actions/runs/47607164662)، وPreview [preview-0b3af6a1381e](https://github.com/clawahmed-web/abshdy/releases/tag/preview-0b3af6a1381e) نجحت. API loopback المحلي تعذر بسبب Windows EACCES، والتوصية لا تضمن السرعة أو الاستدلال.
65. [~] يختار TripoSR بداية محافظة لحجم أجزاء الاستخراج وفق إجمالي VRAM المقاس محليًا: 32 تحت 4GB، و64 ثم32 من 4 إلى أقل من 6GB، مع ترتيب المحاولات الحالي للذاكرة الأعلى أو غير المعروفة. عند نجاح إعادة البناء تعرض الواجهة زمن تنفيذ أمر الموديل الفعلي شاملًا محاولات OOM والانتقال للمعالج. اختبارات runner المركزة 6/6 وواجهة 3D 11/11؛ CI [47608918556](https://github.com/clawahmed-web/abshdy/actions/runs/47608918556) وOCR [47608918574](https://github.com/clawahmed-web/abshdy/actions/runs/47608918574) وPreview [preview-3f740169e3e5](https://github.com/clawahmed-web/abshdy/releases/tag/preview-3f740169e3e5) نجحت. لم تُثبت أوزان TripoSR ولم يُجرَ inference حقيقي؛ قياس peak VRAM والتكرار على الأجهزة ما زال مفتوحًا.
66. [~] [PATCH-066](PATCH-066.md) يتيح توجيه مهمة نصية لجهاز محلي مسجّل حسب حد الذاكرة التقديري والموديل المثبّت وحداثة تقارير العامل وحمل الطابور. نجحت الاختبارات 3/3 وتجربة عامل مع خدمة Ollama محاكاة على الجهاز نفسه وCI وOCR والنشر. تجربة استدلال عبر جهازين فعليين ما زالت مطلوبة.
67. [~] [PATCH-067](PATCH-067.md) يعرض الذاكرة المشتركة على Apple Silicon ويكتشف AMD على Windows وLinux. قياس AMD على Linux يأتي من تعريف الجهاز. الاختبارات 14/14 والبناء وخادم OCR نجحوا. أجهزة Apple وAMD الفعلية وتشغيل Metal أو ROCm ما زالت بحاجة للتحقق.
68. [~] [PATCH-068](PATCH-068.md) يعرض حجم أوزان TripoSR الرسمية ويفحص مساحة التخزين قبل التنزيل على Windows، ويعيد استخدام الملفات المطابقة للبصمات. اجتازت اختبارات الواجهة 15/15، ونجحت محاكاة نقص المساحة وفحص إعادة استخدام الأوزان الحقيقية. باقي مسارات تنزيل النماذج تحتاج تغطية.
69. [~] اختيار المستخدم للموديل المحلي مع حفظ الاختيار في المتصفح، أولوية الاختيار اليدوي على الترشيح، وزر للعودة للترشيح مع توضيح أساس الذاكرة وهامش الأمان. اختبارات الوحدة تغطي الأولوية والاختيار الاحتياطي؛ مراجعة المتصفح/الهاتف ما زالت مطلوبة.
70. [~] PATCH-070 يضيف fixtures للذاكرة المنخفضة وVRAM المنخفضة/العالية، وأولوية VRAM، وحد المطابقة الدقيق والبايت الزائد والعتاد المجهول والبيانات غير الصالحة؛ اجتياز Node CI مطلوب قبل الاعتماد. قياسات الأجهزة الحقيقية وأداء الاستدلال لا تُستنتج من هذه fixtures.

## جدولة آمنة لأجهزة متعددة (071–080)

71. [~] PATCH-071 يوحد hash/expiry/claim/revoke للدعوات، ويمنع الاستهلاك المزدوج داخل عملية الخادم ويضيف إبطالًا للمالك؛ اختبارات المسار والصلاحيات، وfault-injection لفشل الحفظ والتراجع وإعادة المحاولة، واختبارات timestamp=0 مضافة. CI على exact head الأخير مطلوب قبل الاعتماد. ضمان المعاملات متعدد العمليات ونشر عدة نسخ ما زال مفتوحًا.
72. [x] حفظ تجزئة رمز الجهاز بدل الرمز نفسه. التحقق: قراءة ملف التخزين لا تكشف الرمز.
73. [~] PATCH-073 يقيّد الثقة في X-Forwarded-Proto بعنوان proxy محدد، ويجعل true يثق في loopback فقط، ويرفض القيم المتعددة/الملتبسة؛ ويوحد سياسة HTTPS لروابط العمال ويغطي IPv6 loopback، ويمنع اتباع redirects في طلبات التسجيل والـheartbeat والمهام والنتائج. أضيفت اختبارات allowlist وURL ومنع تسريب الرموز عبر redirect، لكن اختبار proxy TLS حي بشهادة موثوقة على بيئة نشر فعلية ما زال مطلوبًا.
74. [x] تشفير محتوى المهمة والنتيجة عند التخزين. التحقق: اختبار عدم وجود النص الصريح في الملف.
75. [x] طابور تسجيل وحجز وإرجاع نتيجة مهمة. التحقق: صلاحيات المالك والجهاز وحالات المهمة.
76. [~] تشغيل عميل Ollama على جهاز عامل. المتبقي: تشغيل جهاز ثانٍ متصل بالخادم الحقيقي.
77. [~] اختبار heartbeat وإعادة الاتصال. أضيفت استعادة heartbeat بعد HTTP 503، ومنع التداخل وإلغاء إعادة المحاولة؛ اختبار دورة حياة العامل وفقد المهمة ما زال مطلوبًا.
78. [~] اختبار تنافس طلبَي استلام المهمة؛ أضيف اختبار HTTP متزامن يثبت تسليم المهمة مرة واحدة فقط. حمل عدة عمال والمهل والمحاولات والإلغاء ما زالت مفتوحة.
79. [~] تدوير رمز العامل من المالك فقط؛ الرمز القديم يُرفض والجديد يُقبل، وتُلغى المهام الجارية/المعلقة التابعة للهوية بعد التدوير. اختبارات التكامل مضافة؛ exact-head CI مطلوب.
80. [~] مراجعة نشر TLS والبيئة الإنتاجية. أضيف مثال Nginx آمن واختبارات ثابتة وقائمة تشغيل؛ المتبقي نشر فعلي بشهادة عامة وتجديدها وجدار ناري ومراجعة الأسرار والسجلات والنسخ والاستعادة واختبار عامل بعيد.

## الإدارة ومزودو النماذج (081–090)

81. [x] حصر واجهة الإعدادات في المالك. التحقق: رفض زائر ومستخدم غير مالك.
82. [x] السماح للمالك بتغيير الاسم واللون. التحقق: حفظ القيم وظهورها بعد إعادة التحميل.
83. [x] إزالة إعداد المزود المدفوع ورفض الاستدلال الخارجي في النسخة المحلية؛ PATCH-050 يختبر الرفض.
84. [x] التحقق أن الرسائل والصور لا تصل إلى عنوان نموذج غير loopback؛ PATCH-050 يغطي chat وstream.
85. [x] إزالة مفاتيح المزود القديمة عند بدء الخادم؛ اختبار PATCH-050 يتحقق من محو السر المخزن.
86. [ ] حدود استخدام وتكلفة وميزانية للطلبات. المطلوب: إعدادات وتوقف تلقائي وتنبيه دون إرسال طلب زائد.
87. [ ] حماية اتصال خادم الأجهزة المملوك من إساءة التوجيه وSSRF. مزودو الاستدلال الخارجي أزيلوا بقرار local-only؛ راجع عنوان خادم الجهاز والتحويلات قبل المزامنة.
88. [ ] إدارة تفعيل الموديلات والتوجيه. المطلوب: تفضيل محلي وتحكم صريح لكل موديل.
89. [ ] لوحة للحسابات والجلسات والأجهزة. المطلوب: عرض الحالة والإبطال واختبارات صلاحيات المالك.
90. [ ] سجل تدقيق إداري وتصديره. المطلوب: أحداث مهمة مع حذف الأسرار واختبار نطاق الوصول.

## Android وتثبيت الويب (091–100)

91. [~] توفير مشروع Android Studio بغلاف WebView. المتبقي: فتح المشروع وبناؤه عبر Android SDK.
92. [~] إعداد عنوان الخادم. المتبقي: واجهة إعداد موثوقة واختبار أكثر من بيئة.
93. [~] قصر HTTP الصريح على بوابة المحاكي. المتبقي: تجربة على محاكي وجهاز فعلي مع HTTPS.
94. [ ] إضافة Gradle wrapper والتحقق من checksum. المطلوب: نسخة ثابتة وبناء يمكن تكراره.
95. [x] بناء APK debug في CI والتحقق من عدم وجود INTERNET permission؛ تشغيل الموديل الفعلي على هاتف المالك ما زال منفصلًا.
96. [ ] تجربة تشغيل على Android emulator. المطلوب: دخول ومحادثة ومكتبة وتنقل واختبار اتصال الخادم.
97. [ ] اختبار هاتف فعلي عبر HTTPS. المطلوب: شهادات صحيحة وشبكة خارجية وتدوير الشاشة.
98. [~] توفير manifest وService Worker لنسخة ويب قابلة للتثبيت. المتبقي: تجربة install/update على متصفحات حقيقية.
99. [ ] اختبار العمل دون اتصال والعودة للاتصال. المطلوب: بيان الأجزاء المتاحة دون شبكة واسترجاع الحالة.
100. [ ] فحص إتاحة الواجهة والهاتف الصغير. المطلوب: قارئ شاشة ولوحة مفاتيح وتباين وتدفق RTL.

## الاختبارات والتوثيق والتجميع والمزامنة (101–120)

101. [x] اختبارات API وسلامة JavaScript؛ 21 اختبارًا تمر على Node.js 20، دون أن يغطي ذلك المتصفح أو Android.
102. [x] تغطية إنشاء المالك وتسجيل الدخول والخروج ومحاولات الدخول الفاشلة. التحقق: جلسات وصلاحيات وحد المحاولات.
103. [x] اختبار بقاء المحادثة بعد إعادة تشغيل الخادم. التحقق: قراءة الرسائل بعد إنشاء جلسة جديدة.
104. [x] اختبار رفض تفعيل الاستدلال الخارجي وعدم حفظ السر أو إرساله؛ يثبت PATCH-050 رفض الإعداد ومحو أي مفتاح قديم.
105. [x] اختبار حد 8 MiB و+1، ورفض MIME وBase64 والبصمة غير المطابقة في chat/stream/OCR، وعدم استدعاء المزود أو حفظ الصورة عند الرفض. دقة الصور الحقيقية مسار تحقق منفصل.
106. [x] اختبار الصلاحيات وتشفير بيانات مهام الأجهزة. التحقق: رفض الضيف وفحص الملف المخزن.
107. [~] اختبار أن منفذ الكود يبقى مغلقًا افتراضيًا. المتبقي: سلوك التنفيذ وحدود Docker عند توفره.
108. [ ] اختبار الواجهة في متصفح حقيقي. المطلوب: الدخول والبث والملفات وتدفق إنشاء ومتابعة المحادثة.
109. [ ] مراجعة عربية/إنجليزية كاملة. المطلوب: اتجاه النصوص والترجمة والرسائل على الهاتف والحاسوب.
110. [~] CI يوثق اختبارات Android وبناء APK وصلاحياته؛ تقرير تشغيل الموديل على الهاتف الفعلي ما زال ناقصًا.
111. [x] توثيق التشغيل والمساهمة والسلامة. التحقق: README وAGENTS يشرحان التشغيل والمزامنة ومنع رفع الأسرار.
112. [x] حفظ changelog وحالة المشروع. التحقق: كل تسليم يضيف نتيجته وقيوده والحالة الراهنة.
113. [~] Patch notes are present through original PATCH-065, with inserted PATCH-065-A through PATCH-065-L tracked separately. A full item-by-item audit of all 120 original items remains under item 114.
114. [ ] تدقيق حالة كل واحد من البنود الـ120 مقابل دليل فعلي. المطلوب: مصدر اختبار أو فحص أو صياغة صريحة بأنه لم يبدأ.
115. [x] فحص GitHub قبل الرفع والمحافظة على main. التحقق: تحديث develop بتوقع SHA ودون force.
116. [x] إبقاء محتوى README الموجود وإضافة توثيق المشروع. التحقق: مراجعة تاريخ المستودع قبل التغييرات.
117. [~] develop contains patch notes through original PATCH-065 plus inserted PATCH-065-A through PATCH-065-L; original PATCH-066 through PATCH-120 remain ahead. main remains unchanged.
118. [ ] مراجعة الإصدار الكامل ودمجه إلى main. لا يدمج قبل الاختبار والموافقة على إصدار V120.
119. [x] إنشاء ZIP تراكمي وتقرير اختبارات وبصمات. الحالي: checkpoint 011 مع ملف ZIP وبصمة جانبية وبيان داخلي.
120. [~] مراجعة نهائية للZIP والنسخة الأصلية والفروع وسلامة الملفات. البصمة ومطابقة backup واستعادة مؤقتة تحققت؛ مراجعة إصدار V120 النهائية ما زالت مفتوحة.


## PATCH-077 progress — heartbeat integration

Added API-level coverage for authenticated worker heartbeat persistence and strict normalization of routing inventory. This advances item 77 but does not complete worker-process reconnect/retry integration; keep the item partial until a controlled worker-process fixture proves recovery after a dropped connection. Exact-head CI is pending.


## PATCH-077 follow-up — worker heartbeat recovery

- Extracted the worker heartbeat scheduler into `lib/worker-heartbeat.mjs`. It sends immediately, schedules the normal cadence after success, retries transient failures after 5 seconds, prevents overlapping requests, and cancels future attempts on stop.
- Integrated the scheduler into `workers/ollama-worker.mjs`; failed scheduler heartbeats are no longer swallowed until the next fixed 20-second interval.
- Added real loopback HTTP tests using the production `workerFetch` wrapper for a 503-then-success recovery, single-flight behavior when requests are slow, and cancellation of a pending retry.
- This remains a controlled scheduler/HTTP fixture, not a spawned full worker process, a second device, live Ollama, or a physical handset.
- Exact-head CI for this follow-up is pending. Continue PATCH-077 with worker-process lifecycle coverage only if a safe injectable entry point can be added without triggering token-file reads on import; then proceed to PATCH-078.


## PATCH-080 deployment-template checkpoint (2026-12-23)

Candidate head `ce9983f42243d41ab3066a8cb1de9e779d43b09b` passed V120 run [51356914450](https://github.com/clawahmed-web/abshdy/actions/runs/51356914450): Node 300 total / 298 passed / 0 failed / 2 skipped, syntax, backup restore, and source packaging; Android debug/unified APK builds, bundled model and permission checks, unified APK identity/permission/model checks, and artifact uploads also passed. The workflow skipped preview publication. This patch provides a reviewed Nginx example and static checks only; live Nginx/TLS/DNS/firewall, remote worker and off-host backup/restore acceptance remain open.


## PATCH-081 worker runtime lifecycle candidate

An injectable worker runtime now separates polling, heartbeat, local inference and result reporting from CLI-only credential loading and hardware detection. Controlled tests cover scheduler retry, job completion, model failure reporting, heartbeat shutdown, redirect refusal, invalid server URL rejection and side-effect-free CLI import. Exact-head CI is pending. This does not establish a spawned process, real worker, live Ollama, multi-device fleet, or physical Android acceptance.


## PATCH-082 — pre-aborted worker shutdown

- A pre-cancelled runtime now exits without announcing itself online, starting heartbeat, or polling the scheduler.
- Tests cover zero network/heartbeat side effects on pre-aborted startup and prompt abort-aware delay completion.
- Controlled in-process tests only; OS signal delivery, lease recovery and physical worker behavior remain unverified.


### Worker lifecycle continuation — PATCH-084

[~] Bridge SIGINT/SIGTERM in the executable worker entrypoint to the injected AbortController so active requests receive cancellation and the runtime's finally block stops heartbeat activity. Unit tests use an EventEmitter and do not prove OS signal delivery or spawned-process behavior. Next: process-level test harness and scheduler lease-expiry/recovery semantics, without claiming exactly-once execution across processes.


### Worker lifecycle continuation — PATCH-085

[~] Added spawned-child integration coverage for actual SIGINT/SIGTERM delivery to the shared signal bridge. CI must confirm behavior on the hosted runner. Next independent gap: scheduler lease expiry/reclaim semantics; do not imply exactly-once behavior across server processes.


## PATCH-086 — worker lease state machine (isolated groundwork)

[~] Added `lib/worker-job-lease.mjs` and deterministic tests for exclusive claim, expiry, reclaim, stale lease rejection, terminal completion and invalid inputs. Not wired into scheduler routes or worker protocol yet. Next: integrate lease IDs into claim and result requests, then test stale-result rejection and persistence rollback. Do not claim production lease recovery from this module alone.


## PATCH-088 — worker lease expiry over HTTP

[~] Added deterministic loopback HTTP coverage for claim, expiry, reclaim, stale lease rejection (409), and completion with the replacement lease. This validates the protocol within one server process; multi-process locking and crash-durable transactions remain open. Exact-head CI pending.


## PATCH-089 — worker lease persistence rollback

[~] Add route-level fault injection for claim and completion writes. Acceptance: failed claim leaves the job queued without lease metadata; failed completion leaves the same valid running lease and no result; subsequent saves and retries succeed. This is single-process persistence rollback only. Multi-process locking and durable distributed transactions remain separate work.


## PATCH-090 verification note

Worker job lease recovery is now covered across an orderly server restart using the existing persistent JSON store. A still-valid running lease must not be reissued on the next poll, and the original worker may complete with that lease after restart. Exact-head CI is pending. This does not establish crash durability or multi-process locking.


## PATCH-091 verification note

Expired lease recovery is now covered across an orderly server restart: the fixture expires the persisted lease while the server is offline, then verifies that polling issues a new lease, rejects the prior lease's result with HTTP 409, and accepts the replacement lease. Exact-head CI is pending. This is deterministic single-process fixture coverage, not crash durability or multi-process coordination.

## PATCH-092 — single-writer data directory protection

[~] Acquire an atomic per-data-directory lock before runtime initialization; reject a second server process without reading/writing the store; release only when the random ownership token matches; wait for lock release before the server close callback. Tests cover lock contention, ownership mismatch, release/reacquire and HTTP startup refusal. A crash may leave a stale lock; automatic stale-lock stealing is intentionally prohibited and requires operator verification before manual cleanup. This does not provide multi-writer coordination, distributed transactions, or network-filesystem guarantees. Exact-head CI pending.


## PATCH-093 — startup failure lock cleanup

[~] Ensure synchronous application initialization is inside the lock cleanup boundary, and verify a failed listen() releases the data-directory lock so a subsequent server can start with the same directory. Exact-head CI pending. This does not recover stale locks after process crashes and does not add multi-writer support.


## PATCH-094 — incomplete lock metadata failure

[~] Separate atomic lock-directory creation from owner metadata writing. On metadata write failure, preserve the incomplete lock and original error rather than recursively deleting a possibly replaced path. Fault-injection test verifies fail-closed behavior and explicit recovery after operator cleanup. Exact-head CI pending; no automatic stale-lock recovery or multi-writer support.

## PATCH-095 — read-only lock inspection

- Add an operator-facing read-only API to classify lock-path and owner-record state.
- Reject symlink/non-regular paths as unsafe; never follow or modify them.
- Redact the ownership token and do not infer process liveness from PID/hostname metadata.
- Test absent, incomplete, malformed, invalid, valid-record and symlink states.
- Exact-head CI pending. No automatic stale-lock removal or multi-process guarantee.


## PATCH-096 — safe owner-record inspection

[~] Open owner metadata with no-follow semantics where supported, verify opened file identity and lock-directory identity, and enforce a 16 KiB metadata limit. Add regressions for a symlinked owner record and oversized metadata. Exact-head CI pending. Inspection remains read-only; no stale-lock recovery or PID liveness inference.
