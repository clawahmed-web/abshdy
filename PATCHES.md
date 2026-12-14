# سجل الباتشات وخطة العمل

## تم في 119
مزامنة منطق التمرير المصلح في 118 مع وحدة raf-auto-carousels داخل الحزمة التي تحملها الصفحة الرئيسية، وتحديث رابط ذاكرة التخزين المؤقت. تبقى بقية الحزمة والواجهة دون تغيير.

**الاختبارات** 4 تحققات تكامل و10 تحققات تمرير لكل من المصدر والحزمة (24 تحققًا ناجحًا) في JavaScript V8 مع ملفات وعناصر محاكية. نجح تحليل الحزمة كاملة. لم يُشغّل المتصفح أو Worker.

## تم في 118
إعادة الشريط إلى البداية عند نهاية التمرير في جميع أحجام الشاشة، واستخدام اتجاه كل شريط نفسه بدل اتجاه المستند. لا يغير تصميم الكروت أو محتواها أو وظائف المتجر.

**الاختبارات** 10 checks passed في JavaScript V8 بعناصر تمرير محاكية، ونجح تحليل السكربت. لم يُشغّل المتصفح ولم تُختبر تفاعلات إعادة تدوير الكروت بصريًا.

## تم في 117
إضافة رابط مفكرة القراءة داخل أزرار الصفحة الرئيسية الأصلية ورابط عودة واضح إلى المتجر من المفكرة المستقلة؛ تحديث مولد الحزم وإصدار ذاكرة التخزين المؤقت. تبقى خدمات المتجر الأصلية دون تغيير.

**الاختبارات** 9/9 تحققات بنيوية ناجحة في JavaScript V8 على ملفات محاكية، وتحقق التطابق الكامل للصفحة الأصلية باستثناء رابط الإضافة ورقم التخزين المؤقت. لم يُشغّل المتصفح أو Python أو Cloudflare.

## تم في 116
التحقق من صحة جلسات القراءة والعلامات المكررة قبل الدمج وحماية حدود الطبعة.

**الاختبارات** 7 تحققًا جديدًا و61 تحققًا رجعيًا لكل من المصدر والواجهة (136 تحققًا ناجحًا)، عبر JavaScript V8 مع ملفات محاكية. نجح تحليل الملفين. لم يُشغّل المتصفح أو اختبار الدمج المعتمد على حزمة البناء الخارجية.

## تم في 115
حفظ تقدم وعلامات الطبعة المستوردة في الأرشيف عند الاحتفاظ بالطبعة المحلية.

**الاختبارات** 6 تحققًا جديدًا و55 تحققًا رجعيًا لكل من المصدر والواجهة (122 تحققًا ناجحًا). لم يُشغّل المتصفح.

## تم في 114
نقل تقييمات الكتب والمراجعات النصية مع اختيار مستقل عند التعارض.

**الاختبارات** 8 تحققًا جديدًا و47 تحققًا رجعيًا لكل من المصدر والواجهة (110 تحققًا ناجحًا). لم يُشغّل المتصفح.

## تم في 113
نقل اقتباسات الكتب ومراجعها مع منع تكرار المحتوى والحفاظ على المصادر المختلفة.

**الاختبارات** 7 تحققًا جديدًا و40 تحققًا رجعيًا لكل من المصدر والواجهة (94 تحققًا ناجحًا). لم يُشغّل المتصفح.

## تم في 112
نقل ملخصات فصول الكتب مع حفظ النسخ المختلفة ومنع التكرار.

**الاختبارات** 6 تحققًا جديدًا و34 تحققًا رجعيًا لكل من المصدر والواجهة (80 تحققًا ناجحًا). لم يُشغّل المتصفح.

## تم في 111
نقل قاموس المفردات الشخصي مع معاينة تعارض المعاني والأمثلة.

**الاختبارات** 7 تحققًا جديدًا و27 تحققًا رجعيًا لكل من المصدر والواجهة (68 تحققًا ناجحًا). لم يُشغّل المتصفح.

## تم في 110
مقارنة سجلات مراجعة بطاقات الكتب المتطابقة واختيار سجل الجهاز أو الملف.

**الاختبارات** 6 تحققًا جديدًا و21 تحققًا رجعيًا لكل من المصدر والواجهة (54 تحققًا ناجحًا). لم يُشغّل المتصفح.

## تم في 109
نقل أرشيف الطبعات وعلاماتها ودمج تقدمها دون تغيير صفحة الطبعة النشطة.

**الاختبارات** 7 تحققًا جديدًا و14 تحققًا رجعيًا لكل من المصدر والواجهة (42 تحققًا ناجحًا). لم يُشغّل المتصفح.

## تم في 108
نقل بطاقات الكتب ومواعيد المراجعة وإحصاءاتها ضمن معاينة المكتبة دون تكرار.

**الاختبارات** 7/7 تحققًا للبطاقات و7/7 للملاحظات في كل من المصدر ونسخة الواجهة (28 تحققًا). لم يُشغّل اختبار المتصفح.

## تم في 107
معاينة تعارض ملاحظات الكتب واختيار المحلي أو المستورد أو دمج النصين.

**الاختبارات** 7/7 اختبارات منطق الدمج في كل من المصدر والنسخة المولدة (14 تحققًا). نجح تحليل JavaScript. لم يُشغّل اختبار المتصفح.

## تم في 106
نقل أهداف الصفحات والدقائق وجدول الأسبوع واختيار موعد انتهاء كل كتاب.

**الاختبارات**  رفض تاريخ غير موجود والتحقق من نقل الأسبوع وهدف الدقائق واختيار موعد منفصل عن هدف الصفحات وحفظ القيم بعد إعادة الفتح.

## تم في 105
اختيار الطبعة وتحديد صفحة الاستكمال مع أرشفة علامات الطبعة السابقة.

**الاختبارات**  تجربة تعارض طبعتين من 40 و90 صفحة وتبديل الخيارات ثم التحقق من الصفحة والعلامات المؤرشفة بعد الحفظ.

## تم في 104
نقل مجموعات المكتبة ومعاينة طابور القراءة بالترتيب النهائي.

**الاختبارات**  دمج مجموعتين مع كتاب شخصي، مراجعة ترتيب ثلاثة عناوين وحذف تكرار الكتاب عند إعادة النقل.

## تم في 103
نقل الكتب الشخصية والرف والصفحات والجلسات والعلامات والملاحظات من نسخة المفكرة مع معاينة قبل الدمج.

**الاختبارات**  استيراد نسخة من جهاز آخر وتجربة الإلغاء، رفض الملفات غير الصالحة، منع تكرار الجلسات، والتحقق من بقاء التقدم الأعلى.

## المتبقي بعد 119

أولوية المستخدم: تجربة الموقع الأصلي الكامل والمحافظة على التصميم والإدارة والألعاب والعضويات، ثم تحسين الاستعادة وتأمين النسخ الاحتياطية واختبارات المتصفح. لا تُحسب الإضافات مكتملة قبل الاختبار.

## الإصدارات المنفّذة
كل صف يوضّح ما أضيف في الإصدار. رابط أحدث نسخة يتبع الفرع. الإصدارات السابقة مرتبطة بمعرّفات Git ثابتة. السجل القديم يلخص المنفّذ، والتخطيط للمتبقي يبدأ من 103.

| الباتش | التغيير المنفّذ | السورس الكامل |
|---|---|---|
| 119 | تفعيل إصلاح التمرير في حزمة JavaScript المستخدمة فعليًا بالصفحة الرئيسية | [ZIP](https://github.com/clawahmed-web/abshdy/archive/refs/heads/alaraf-reader.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/alaraf-reader) |
| 118 | إصلاح استمرار التمرير التلقائي لشرائط المنتجات عند النهاية على الكمبيوتر والهاتف | [ZIP](https://github.com/clawahmed-web/abshdy/archive/183cf08f0faa5f545622adc015803596a1f61565.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/183cf08f0faa5f545622adc015803596a1f61565) |
| 117 | ربط مفكرة القراءة بالموقع الأصلي دون استبدال الصفحة الرئيسية | [ZIP](https://github.com/clawahmed-web/abshdy/archive/883e4c6e15bf2384548edfc6bf125d1a5a095617.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/883e4c6e15bf2384548edfc6bf125d1a5a095617) |
| 116 | التحقق من صحة جلسات القراءة والعلامات المكررة قبل الدمج وحماية حدود الطبعة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/bf884c16adc0cc0898ce5de516c5b24c7e17f55b.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/bf884c16adc0cc0898ce5de516c5b24c7e17f55b) |
| 115 | حفظ تقدم وعلامات الطبعة المستوردة في الأرشيف عند الاحتفاظ بالطبعة المحلية | [ZIP](https://github.com/clawahmed-web/abshdy/archive/006633407a510e7b9cd6602e9f71c70440a094ea.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/006633407a510e7b9cd6602e9f71c70440a094ea) |
| 114 | نقل تقييمات الكتب والمراجعات النصية مع اختيار مستقل عند التعارض | [ZIP](https://github.com/clawahmed-web/abshdy/archive/b3ea2ab3bebf8e6adbed8de383a93a48dee79378.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/b3ea2ab3bebf8e6adbed8de383a93a48dee79378) |
| 113 | نقل اقتباسات الكتب ومراجعها مع منع تكرار المحتوى والحفاظ على المصادر المختلفة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/a8806e40e94f8d9dd800e8b305778d024b15a6cc.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/a8806e40e94f8d9dd800e8b305778d024b15a6cc) |
| 112 | نقل ملخصات فصول الكتب مع حفظ النسخ المختلفة ومنع التكرار | [ZIP](https://github.com/clawahmed-web/abshdy/archive/521b7bc7f57c4703f13836f6de496ca907e60eab.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/521b7bc7f57c4703f13836f6de496ca907e60eab) |
| 111 | نقل قاموس المفردات الشخصي مع معاينة تعارض المعاني والأمثلة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/5599b7ef9ee2eba091437540ddfff9cb584ef985.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/5599b7ef9ee2eba091437540ddfff9cb584ef985) |
| 110 | مقارنة سجلات مراجعة بطاقات الكتب المتطابقة واختيار سجل الجهاز أو الملف | [ZIP](https://github.com/clawahmed-web/abshdy/archive/fdbf088fd5e5ec973f5677054cb62778736eb5ae.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/fdbf088fd5e5ec973f5677054cb62778736eb5ae) |
| 109 | نقل أرشيف الطبعات وعلاماتها ودمج تقدمها دون تغيير صفحة الطبعة النشطة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/802614a9c399bc98f3b86d93411dfa7a88877801.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/802614a9c399bc98f3b86d93411dfa7a88877801) |
| 108 | نقل بطاقات الكتب ومواعيد المراجعة وإحصاءاتها ضمن معاينة المكتبة دون تكرار | [ZIP](https://github.com/clawahmed-web/abshdy/archive/ce5b1ba2dab7452f217eed0256c3034712757c1d.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/ce5b1ba2dab7452f217eed0256c3034712757c1d) |
| 107 | معاينة تعارض ملاحظات الكتب واختيار المحلي أو المستورد أو دمج النصين | [ZIP](https://github.com/clawahmed-web/abshdy/archive/1bd67e30dfc3ec18c0d73b51999b6d5c856ef307.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/1bd67e30dfc3ec18c0d73b51999b6d5c856ef307) |
| 106 | نقل أهداف الصفحات والدقائق وجدول الأسبوع واختيار موعد انتهاء كل كتاب | [ZIP](https://github.com/clawahmed-web/abshdy/archive/4a3290eba53a009de0650c64d01eabc26254683c.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/4a3290eba53a009de0650c64d01eabc26254683c) |
| 105 | اختيار الطبعة وتحديد صفحة الاستكمال مع أرشفة علامات الطبعة السابقة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/3b68f1f0f866a77afd7bcd593af0d2aa25c818d0.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/3b68f1f0f866a77afd7bcd593af0d2aa25c818d0) |
| 104 | نقل مجموعات المكتبة ومعاينة طابور القراءة بالترتيب النهائي | [ZIP](https://github.com/clawahmed-web/abshdy/archive/3687d1b0c201fce608bf9c0d60ce7a13f278ad68.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/3687d1b0c201fce608bf9c0d60ce7a13f278ad68) |
| 103 | نقل الكتب الشخصية والرف والصفحات والجلسات والعلامات والملاحظات من نسخة المفكرة مع معاينة قبل الدمج | [ZIP](https://github.com/clawahmed-web/abshdy/archive/4903f5d5208acd5d0568aa5ee47f0e5e366603ee.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/4903f5d5208acd5d0568aa5ee47f0e5e366603ee) |
| 102 | متابعة القراءة من آخر صفحة وتقدير الوقت والأولوية حسب موعد الانتهاء | [ZIP](https://github.com/clawahmed-web/abshdy/archive/78580b4587f857a88a9b77180a5b6dda3b30f3e8.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/78580b4587f857a88a9b77180a5b6dda3b30f3e8) |
| 101 | ربط الكتب الشخصية بالبحث والرف والترشيحات وإتاحة تعديلها من بطاقة الكتاب | [ZIP](https://github.com/clawahmed-web/abshdy/archive/1146f33bcb3130f528a9d4fddca0a9b410f15e72.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/1146f33bcb3130f528a9d4fddca0a9b410f15e72) |
| 100 | البحث في وظائف المفكرة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/f9f0691d553f27d3f986cb2eb19e18650affa06f.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/f9f0691d553f27d3f986cb2eb19e18650affa06f) |
| 099 | اختصارات أدوات المفكرة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/930cbfd8536041d3403c63c25b00030060c26944.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/930cbfd8536041d3403c63c25b00030060c26944) |
| 098 | إعدادات راحة القراءة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/aceca1d81da9c9eb9896e4441f93557023985755.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/aceca1d81da9c9eb9896e4441f93557023985755) |
| 097 | استعادة الملاحظات والبطاقات | [ZIP](https://github.com/clawahmed-web/abshdy/archive/61e2a48efd82826f0af522d4338885ddf03a4e3d.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/61e2a48efd82826f0af522d4338885ddf03a4e3d) |
| 096 | نسخة احتياطية من المفكرة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/f6d0e59b1d05133adc9b8d47b196032c4df5c89e.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/f6d0e59b1d05133adc9b8d47b196032c4df5c89e) |
| 095 | تجميع مذكرة كتاب | [ZIP](https://github.com/clawahmed-web/abshdy/archive/25fc2a09bbc1264e166863941a7b79470b0f99da.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/25fc2a09bbc1264e166863941a7b79470b0f99da) |
| 094 | تصدير سجل الجلسات | [ZIP](https://github.com/clawahmed-web/abshdy/archive/bdd0643c5bc27b42c794345cecd22dcc5ba0b68d.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/bdd0643c5bc27b42c794345cecd22dcc5ba0b68d) |
| 093 | استيراد بطاقات نصية | [ZIP](https://github.com/clawahmed-web/abshdy/archive/0f772d3a9a4818de1c597d747c9a37e1aa435f35.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/0f772d3a9a4818de1c597d747c9a37e1aa435f35) |
| 092 | تصدير بطاقات للمراجعة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/445299d4d4b52b5decfc81acbf22f479963b1092.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/445299d4d4b52b5decfc81acbf22f479963b1092) |
| 091 | اختبار توقعات القصة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/f5130734f9013e2b9be368e18ced59178af3488c.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/f5130734f9013e2b9be368e18ced59178af3488c) |
| 090 | الخط الزمني للأحداث | [ZIP](https://github.com/clawahmed-web/abshdy/archive/a09e4e22396da68d18e93113855d981d3bde5b81.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/a09e4e22396da68d18e93113855d981d3bde5b81) |
| 089 | سجل الشخصيات وعلاقاتها | [ZIP](https://github.com/clawahmed-web/abshdy/archive/20fd4448a77f2e9c4f2fe49c0907c85a0361a962.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/20fd4448a77f2e9c4f2fe49c0907c85a0361a962) |
| 088 | ملخصات الفصول | [ZIP](https://github.com/clawahmed-web/abshdy/archive/822d51bb6d8191e177e826ce075242b240d2b63d.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/822d51bb6d8191e177e826ce075242b240d2b63d) |
| 087 | إخفاء كلمات النص للمراجعة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/8aa9db9afeaf155f95c68bfa4fdfca30ed727870.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/8aa9db9afeaf155f95c68bfa4fdfca30ed727870) |
| 086 | تحويل القاموس لبطاقات | [ZIP](https://github.com/clawahmed-web/abshdy/archive/fd771fd99d45c02313fbff8d7566cdf99078e898.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/fd771fd99d45c02313fbff8d7566cdf99078e898) |
| 085 | قاموس المفردات الشخصي | [ZIP](https://github.com/clawahmed-web/abshdy/archive/9f5aa3b28751ab62599259f452c9208fc9db844e.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/9f5aa3b28751ab62599259f452c9208fc9db844e) |
| 084 | بطاقات تحتاج لدعم | [ZIP](https://github.com/clawahmed-web/abshdy/archive/8fb96841add7f45dced9e0ec2b17adda0d9da3a7.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/8fb96841add7f45dced9e0ec2b17adda0d9da3a7) |
| 083 | اختبار الكتابة والتصحيح | [ZIP](https://github.com/clawahmed-web/abshdy/archive/9b1b80a51b4a3f2afd8a3e813fcfa8289b433b01.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/9b1b80a51b4a3f2afd8a3e813fcfa8289b433b01) |
| 082 | جدول المراجعات لكل الكتب | [ZIP](https://github.com/clawahmed-web/abshdy/archive/bafea91de5846b3521e984686ec1a9360812065d.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/bafea91de5846b3521e984686ec1a9360812065d) |
| 081 | مراجعة متباعدة بالاسترجاع | [ZIP](https://github.com/clawahmed-web/abshdy/archive/bee4dca0171c71d06d3ade8027759f2d0e7bf909.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/bee4dca0171c71d06d3ade8027759f2d0e7bf909) |
| 080 | إنشاء بطاقات الاستذكار | [ZIP](https://github.com/clawahmed-web/abshdy/archive/ed6a684fefead4830a94c6d352f4dd6c05b0a215.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/ed6a684fefead4830a94c6d352f4dd6c05b0a215) |
| 079 | تقرير النادي القابل للمشاركة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/0ffc157e83873971ea65ae2b4f05545382d0df29.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/0ffc157e83873971ea65ae2b4f05545382d0df29) |
| 078 | قرارات ومهام النادي | [ZIP](https://github.com/clawahmed-web/abshdy/archive/c90d3f79db85e208cd1bc259deacb5c30ef91220.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/c90d3f79db85e208cd1bc259deacb5c30ef91220) |
| 077 | تسجيل حضور لقاء | [ZIP](https://github.com/clawahmed-web/abshdy/archive/32253546f6f8b5d1da3aaeda638b27756eb17ba6.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/32253546f6f8b5d1da3aaeda638b27756eb17ba6) |
| 076 | وقت الكلام بالتساوي | [ZIP](https://github.com/clawahmed-web/abshdy/archive/1aaeeb6cb008584c3dcb9ebe55f3c5d7f01efab2.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/1aaeeb6cb008584c3dcb9ebe55f3c5d7f01efab2) |
| 075 | صندوق أسئلة النقاش | [ZIP](https://github.com/clawahmed-web/abshdy/archive/b77b18c85b10ef749b91c8523b694ceef1b9dfcf.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/b77b18c85b10ef749b91c8523b694ceef1b9dfcf) |
| 074 | تدوير أدوار النقاش | [ZIP](https://github.com/clawahmed-web/abshdy/archive/3a4e65fdb75845c9f3a68575ac82d145bf0b3438.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/3a4e65fdb75845c9f3a68575ac82d145bf0b3438) |
| 073 | تقسيم الفصول على اللقاءات | [ZIP](https://github.com/clawahmed-web/abshdy/archive/e52215f6fef8906c2f16458a945a6ff157437d52.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/e52215f6fef8906c2f16458a945a6ff157437d52) |
| 072 | تنزيل دعوة تقويم | [ZIP](https://github.com/clawahmed-web/abshdy/archive/3d3d0dcf31e803efecae09ee3907d27be6eb68c6.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/3d3d0dcf31e803efecae09ee3907d27be6eb68c6) |
| 071 | روزنامة لقاءات النادي | [ZIP](https://github.com/clawahmed-web/abshdy/archive/02d50162ac08d87d773e00037c104d9ba7869bcb.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/02d50162ac08d87d773e00037c104d9ba7869bcb) |
| 070 | تصويت الأعضاء وفرز النتائج | [ZIP](https://github.com/clawahmed-web/abshdy/archive/ce2ca39c6c03f7ad2a708e81f8f485e3b638dde6.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/ce2ca39c6c03f7ad2a708e81f8f485e3b638dde6) |
| 069 | ترشيحات النادي | [ZIP](https://github.com/clawahmed-web/abshdy/archive/f1d3db1e590725cfd32e2448c933a93fd1e25edf.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/f1d3db1e590725cfd32e2448c933a93fd1e25edf) |
| 068 | أعضاء نادي القراءة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/c41c8ebc52173ac7c11576cf0ae2a6d26f64c613.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/c41c8ebc52173ac7c11576cf0ae2a6d26f64c613) |
| 067 | أولوية حسب تاريخ الإرجاع | [ZIP](https://github.com/clawahmed-web/abshdy/archive/f9e3f19d1ca2a084f8289ad097cf00bf4ea02eb1.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/f9e3f19d1ca2a084f8289ad097cf00bf4ea02eb1) |
| 066 | تحدي مؤلف جديد كل يوم | [ZIP](https://github.com/clawahmed-web/abshdy/archive/63c5cfb79c119e10e641e4c726dbc00bdc079734.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/63c5cfb79c119e10e641e4c726dbc00bdc079734) |
| 065 | خارطة المؤلفين | [ZIP](https://github.com/clawahmed-web/abshdy/archive/7733b4d56771539398005d3467f6ca568bd3163c.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/7733b4d56771539398005d3467f6ca568bd3163c) |
| 064 | استبعاد دائم من الاقتراحات | [ZIP](https://github.com/clawahmed-web/abshdy/archive/e438551c1b126334c040b23292680925bb0e82e2.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/e438551c1b126334c040b23292680925bb0e82e2) |
| 063 | ترشيح مشترك لشخصين | [ZIP](https://github.com/clawahmed-web/abshdy/archive/e611b79431e4f9f96719e6c556e244d401c0faaa.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/e611b79431e4f9f96719e6c556e244d401c0faaa) |
| 062 | اختيار يناسب وقتك | [ZIP](https://github.com/clawahmed-web/abshdy/archive/56794f91b914ea60ef344ad1c39f5804f01a534f.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/56794f91b914ea60ef344ad1c39f5804f01a534f) |
| 061 | خارج منطقة الراحة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/386e10b6e2d3934c656a5a0f638d38fd84150f16.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/386e10b6e2d3934c656a5a0f638d38fd84150f16) |
| 060 | ترشيحات مبنية على إعجابك | [ZIP](https://github.com/clawahmed-web/abshdy/archive/ee660d21cbcdf20d354a6ee584efe131e79d826a.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/ee660d21cbcdf20d354a6ee584efe131e79d826a) |
| 059 | بصمة الذوق حسب التقييم | [ZIP](https://github.com/clawahmed-web/abshdy/archive/91caf92f7f70ffa2a30a19c5b0ef2055d556fa4f.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/91caf92f7f70ffa2a30a19c5b0ef2055d556fa4f) |
| 058 | مقارنة كتابين | [ZIP](https://github.com/clawahmed-web/abshdy/archive/de4187280560fd345b3a5b06a922a6bd16ee01d8.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/de4187280560fd345b3a5b06a922a6bd16ee01d8) |
| 057 | دفتر الإعارة والاسترجاع | [ZIP](https://github.com/clawahmed-web/abshdy/archive/991e21678b348a683efb2e029e15cddf04d1fe86.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/991e21678b348a683efb2e029e15cddf04d1fe86) |
| 056 | ترتيب الأجزاء في سلسلة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/89e7ccf568a1b38b647b54510e3705d1706cd914.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/89e7ccf568a1b38b647b54510e3705d1706cd914) |
| 055 | فحص الرقم الدولي وتحديد الطبعة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/07f9d28dfd60246ee28db3f6c2d807c3a093b3c0.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/07f9d28dfd60246ee28db3f6c2d807c3a093b3c0) |
| 054 | استيراد قائمة كتب | [ZIP](https://github.com/clawahmed-web/abshdy/archive/71efbad0609e076a8d8691475ad0cc6337fda673.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/71efbad0609e076a8d8691475ad0cc6337fda673) |
| 053 | تحرير بيانات الكتاب بلغتين | [ZIP](https://github.com/clawahmed-web/abshdy/archive/3f8dc5bb686fd01c222b9a711ec277bbfcd0383d.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/3f8dc5bb686fd01c222b9a711ec277bbfcd0383d) |
| 052 | إضافة كتاب شخصي | [ZIP](https://github.com/clawahmed-web/abshdy/archive/cf9a8a67019baa420e849d4a9f91aa31a6f757a0.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/cf9a8a67019baa420e849d4a9f91aa31a6f757a0) |
| 051 | لوحة قراءة اليوم | [ZIP](https://github.com/clawahmed-web/abshdy/archive/703d3a7494d7bab577af9e901a80c42eba2f3df4.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/703d3a7494d7bab577af9e901a80c42eba2f3df4) |
| 050 | كشف جلسات بين تاريخين | [ZIP](https://github.com/clawahmed-web/abshdy/archive/b1d35f03ff7e8e09e0ef892e297cea25201e764e.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/b1d35f03ff7e8e09e0ef892e297cea25201e764e) |
| 049 | تقسيم الوقت بين الكتب | [ZIP](https://github.com/clawahmed-web/abshdy/archive/5da6082f21cf9dd6316087c50bd742ce5ca87772.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/5da6082f21cf9dd6316087c50bd742ce5ca87772) |
| 048 | المراجعة الدورية للعلامات | [ZIP](https://github.com/clawahmed-web/abshdy/archive/3020c4f208dad628bca0653a4c3314931f53e830.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/3020c4f208dad628bca0653a4c3314931f53e830) |
| 047 | تأجيل القراءة والتذكير الداخلي | [ZIP](https://github.com/clawahmed-web/abshdy/archive/bb5533159666b4583cde24c0b9bce341eab4128b.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/bb5533159666b4583cde24c0b9bce341eab4128b) |
| 046 | سجل إعادة القراءة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/21fcd93aa0ccde471e73c4595fe1312818128cf9.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/21fcd93aa0ccde471e73c4595fe1312818128cf9) |
| 045 | تكلفة ساعة القراءة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/84fc27ac46864908ba2bf4d6000ca8556ac664a5.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/84fc27ac46864908ba2bf4d6000ca8556ac664a5) |
| 044 | ميزانية شراء الكتب | [ZIP](https://github.com/clawahmed-web/abshdy/archive/edb243997dcc87369c209de72ed54a7fb1a8868a.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/edb243997dcc87369c209de72ed54a7fb1a8868a) |
| 043 | سجل شراء نسخي | [ZIP](https://github.com/clawahmed-web/abshdy/archive/c38d17c72f0b8de63cba3eb0c67652966a10c18f.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/c38d17c72f0b8de63cba3eb0c67652966a10c18f) |
| 042 | تفضيلات نوع النسخة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/09304af034002dc2580d9b2375b65610782b2404.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/09304af034002dc2580d9b2375b65610782b2404) |
| 041 | جرد المكتبة حسب المكان | [ZIP](https://github.com/clawahmed-web/abshdy/archive/77d337a852c97109fadd58ffcfa04544134f42b5.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/77d337a852c97109fadd58ffcfa04544134f42b5) |
| 040 | دليل موقع النسخة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/aaf1df3d8e76f4a15fc4b7b0fabf58078dd5418f.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/aaf1df3d8e76f4a15fc4b7b0fabf58078dd5418f) |
| 039 | مصفوفة الأولويات | [ZIP](https://github.com/clawahmed-web/abshdy/archive/b369278ab682b55ae35239c3e88a684a502d2a9c.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/b369278ab682b55ae35239c3e88a684a502d2a9c) |
| 038 | طابور القراءة وترتيبه | [ZIP](https://github.com/clawahmed-web/abshdy/archive/a6a9e789ccc2a5a7c042153e2a313afc209999de.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/a6a9e789ccc2a5a7c042153e2a313afc209999de) |
| 037 | بحث يجمع عدة وسوم | [ZIP](https://github.com/clawahmed-web/abshdy/archive/247d9c4a84af0d119dc36c997229b2351ec528ce.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/247d9c4a84af0d119dc36c997229b2351ec528ce) |
| 036 | إنجاز كل مجموعة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/90617c6b7565360abc37aa71930f14b3ec56f837.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/90617c6b7565360abc37aa71930f14b3ec56f837) |
| 035 | التداخل بين المجموعات | [ZIP](https://github.com/clawahmed-web/abshdy/archive/36b4857bf1a88a2350ef24a5a299264b292f3087.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/36b4857bf1a88a2350ef24a5a299264b292f3087) |
| 034 | دمج مجموعتين دون تكرار | [ZIP](https://github.com/clawahmed-web/abshdy/archive/4ee64f836e833fdefc267f6d1cd07f8e882fc20f.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/4ee64f836e833fdefc267f6d1cd07f8e882fc20f) |
| 033 | مجموعات الكتب | [ZIP](https://github.com/clawahmed-web/abshdy/archive/802a1df664f522122739563fca79c384b006a075.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/802a1df664f522122739563fca79c384b006a075) |
| 032 | مراجعة انتظام الأهداف | [ZIP](https://github.com/clawahmed-web/abshdy/archive/7d252c67a5a648dfb4b19d60c4de354e42bd27d3.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/7d252c67a5a648dfb4b19d60c4de354e42bd27d3) |
| 031 | محطات الإنجاز | [ZIP](https://github.com/clawahmed-web/abshdy/archive/f7f1701762ddbf51b3998964ca9c81f19de02938.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/f7f1701762ddbf51b3998964ca9c81f19de02938) |
| 030 | خطوات متابعة الكتاب | [ZIP](https://github.com/clawahmed-web/abshdy/archive/1a8b96d4a9a10bf71982f4ae28629c0886a2fe59.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/1a8b96d4a9a10bf71982f4ae28629c0886a2fe59) |
| 029 | توزيع القراءة حتى موعد التسليم | [ZIP](https://github.com/clawahmed-web/abshdy/archive/65bdcbdc83eefb3c67194c3d55fdc5e031215076.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/65bdcbdc83eefb3c67194c3d55fdc5e031215076) |
| 028 | تقسيم الصفحات على جلسات | [ZIP](https://github.com/clawahmed-web/abshdy/archive/1847e8f30e1aa9b1ede34a650ab7146e4e429760.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/1847e8f30e1aa9b1ede34a650ab7146e4e429760) |
| 027 | توقّع يوم الانتهاء | [ZIP](https://github.com/clawahmed-web/abshdy/archive/0b05c49d979bd771a7df274ffb31112f752afa89.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/0b05c49d979bd771a7df274ffb31112f752afa89) |
| 026 | ماذا أقرأ في وقتي المتاح؟ | [ZIP](https://github.com/clawahmed-web/abshdy/archive/380002f81277aff2df6328a8b28ead5cbe0d092d.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/380002f81277aff2df6328a8b28ead5cbe0d092d) |
| 025 | جدول أيام الأسبوع | [ZIP](https://github.com/clawahmed-web/abshdy/archive/8c417d5f9f0d37107aa26099c58e0560cee0ed0f.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/8c417d5f9f0d37107aa26099c58e0560cee0ed0f) |
| 024 | موعد إنهاء الكتاب | [ZIP](https://github.com/clawahmed-web/abshdy/archive/cb46d2c5ec67a85a11ead7c4e87de2a692f3af1d.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/cb46d2c5ec67a85a11ead7c4e87de2a692f3af1d) |
| 023 | تحدي إنهاء الكتب الشهري | [ZIP](https://github.com/clawahmed-web/abshdy/archive/ccf5dfaf076c38e4dff888b20ffd0bc6602d63b7.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/ccf5dfaf076c38e4dff888b20ffd0bc6602d63b7) |
| 022 | هدف وقت القراءة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/a3d8afbdfc5bdd78248fd1cca24df5a14922b44c.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/a3d8afbdfc5bdd78248fd1cca24df5a14922b44c) |
| 021 | هدف الصفحات اليومي | [ZIP](https://github.com/clawahmed-web/abshdy/archive/31e9ff9bdd70e09ef80938bf2c35d770869f4b33.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/31e9ff9bdd70e09ef80938bf2c35d770869f4b33) |
| 020 | ملخص سنة القراءة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/be7041d291c002992c68e971e9c147c6056dad34.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/be7041d291c002992c68e971e9c147c6056dad34) |
| 019 | كتب متوقفة تحتاج متابعة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/ef3af784a2c012a193a4431c598774eda27898aa.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/ef3af784a2c012a193a4431c598774eda27898aa) |
| 018 | مقارنة سرعة كتابين | [ZIP](https://github.com/clawahmed-web/abshdy/archive/932e2263969fe41761d67839877be4b0ba237722.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/932e2263969fe41761d67839877be4b0ba237722) |
| 017 | سرعة القراءة والوقت المتبقي | [ZIP](https://github.com/clawahmed-web/abshdy/archive/ba107d6d17f134e5798ef552e8ed53d8a03693a4.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/ba107d6d17f134e5798ef552e8ed53d8a03693a4) |
| 016 | سلسلة أيام القراءة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/aa27062dfa5244aaf90afbc643a386cc071bf23c.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/aa27062dfa5244aaf90afbc643a386cc071bf23c) |
| 015 | تقويم القراءة الشهري | [ZIP](https://github.com/clawahmed-web/abshdy/archive/1775a1e86079de6edab1162793cf02ee7ade8096.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/1775a1e86079de6edab1162793cf02ee7ade8096) |
| 014 | نشاط آخر أسبوع | [ZIP](https://github.com/clawahmed-web/abshdy/archive/6ffedb108b0fc21f06d57f7b874583aee9c14e70.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/6ffedb108b0fc21f06d57f7b874583aee9c14e70) |
| 013 | جلسة تركيز واستراحة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/2f6ed36a3c7292a53a5d11e302af7b733bed8ea1.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/2f6ed36a3c7292a53a5d11e302af7b733bed8ea1) |
| 012 | ساعة القراءة مع إيقاف مؤقت | [ZIP](https://github.com/clawahmed-web/abshdy/archive/68065796ca858c94d7c4c6a78b0446cba9213e49.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/68065796ca858c94d7c4c6a78b0446cba9213e49) |
| 011 | تسجيل جلسات القراءة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/780e3cd65ec233d010249affb8bb2bb33955b60c.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/780e3cd65ec233d010249affb8bb2bb33955b60c) |
| 010 | دفتر الاقتباسات والمواضع | [ZIP](https://github.com/clawahmed-web/abshdy/archive/ed37b8512168f6fdec48ecec2aba84c9de0de95e.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/ed37b8512168f6fdec48ecec2aba84c9de0de95e) |
| 009 | بحث داخل مفكرتي | [ZIP](https://github.com/clawahmed-web/abshdy/archive/ac161beed431edbf7cbf8697bd09273b053113cc.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/ac161beed431edbf7cbf8697bd09273b053113cc) |
| 008 | تصنيف شخصي بالوسوم | [ZIP](https://github.com/clawahmed-web/abshdy/archive/4ff21c9c9df08d7d99b0c011f36c3967a8739397.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/4ff21c9c9df08d7d99b0c011f36c3967a8739397) |
| 007 | التقييم ومراجعتي للكتاب | [ZIP](https://github.com/clawahmed-web/abshdy/archive/9cdd71049d352df20f7f51fbe0a7c5e7dad5f7a7.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/9cdd71049d352df20f7f51fbe0a7c5e7dad5f7a7) |
| 006 | بداية القراءة ونهايتها | [ZIP](https://github.com/clawahmed-web/abshdy/archive/841824dede3a531b5d0878746e215ed9e46c60ec.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/841824dede3a531b5d0878746e215ed9e46c60ec) |
| 005 | تدوينات مؤرخة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/be65dff4868fea25c959d9120e4a5513d57019e0.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/be65dff4868fea25c959d9120e4a5513d57019e0) |
| 004 | علامات الصفحة | [ZIP](https://github.com/clawahmed-web/abshdy/archive/d4d61685417185d8d8079c215981cdc61401c09b.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/d4d61685417185d8d8079c215981cdc61401c09b) |
| 003 | تقدّم الصفحات | [ZIP](https://github.com/clawahmed-web/abshdy/archive/314c11ad1247851936305b3071cc7c1d9dd9cd7c.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/314c11ad1247851936305b3071cc7c1d9dd9cd7c) |
| 002 | يوميات الكتاب | [ZIP](https://github.com/clawahmed-web/abshdy/archive/1824f3674aff6fcd4e67e91da77d42c1a9349195.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/1824f3674aff6fcd4e67e91da77d42c1a9349195) |
| 001 | مساعد فرز واستبعاد وتصنيف الكتب • 28 أداة بالعربية والإنجليزية | [ZIP](https://github.com/clawahmed-web/abshdy/archive/39d16e5709d2c7cb8839f7d794d8acc81f1b1306.zip) · [تصفح](https://github.com/clawahmed-web/abshdy/tree/39d16e5709d2c7cb8839f7d794d8acc81f1b1306) |
