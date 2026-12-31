# 3bot

![المنصة](public/icons/banner.webp)

دليل عربي ثابت يولد الصفحات من [سجل التطبيقات](src/data/apps.json). يستضيف أيضًا بطاقة في MyID ومخرجات مركبات في markabati. يُبنى تطبيق عائلة في /family وأهداف في /objectives من src/centers. لكل منهما تخزين محلي ونسخ احتياطي مشفّر مستقل. لاستعادة نسخة التطبيق افتح بيانات عائلة أو قائمة المزيد في أهداف. مسار /player له معالج مستقل في api/player.js.

## التشغيل

استخدم Node 22.18 أو أحدث داخل مجلد المستودع.

```sh
npm ci
npm run validate
npm test
npm run build
python3 -m http.server 3101 --bind 127.0.0.1 --directory dist
```

افتح http://127.0.0.1:3101/ في البيئة نفسها. يستخدم البناء الافتراضي روابط الخدمات الفعلية. للمعاينة المحلية فقط شغّل THREEBOT_PREVIEW=1 npm run build مع خوادم التطبيقات على المنافذ المحددة في previewUrl. تجنّب نشر بناء المعاينة. خادم الملفات لا يحاكي وظائف Vercel أو رؤوسها أو التحويلات.

## إضافة تطبيق

انسخ سجلًا من apps في src/data/apps.json. يعرض الأمر التالي مثال البطاقة الحقيقي كاملًا.

```sh
node -p "JSON.stringify(require('./src/data/apps.json').apps.find(a=>a.id==='card'),null,2)"
```

اختر id ثابتًا وslug فريدًا بحروف إنجليزية صغيرة وأرقام وشرطات. غيّر nameAr وnameEn وtagline المختصر وdescription المفصل وcategory وkeywords وfeatures وtags. استخدم order فريدًا تصاعديًا وpublished بقيمة false للمسودات وtrue للإظهار. اضبط accentColor بست خانات بعد #. أضف ملف icon إلى public/icons وصور screenshots إلى public/screenshots. لكل صورة src يبدأ بشرطة مائلة وalt وصفي وkind يساوي mobile أو desktop وwidth وheight بالبكسل. اترك القائمة فارغة عند غياب الصور.

ضع موقع الفتح في siteUrl والمستودع والإصدارات والخصوصية في repoUrl وreleasesUrl وprivacyUrl. استخدم null للروابط غير المتاحة. اشتقاق التفاصيل تلقائي من slug. يحصر المدقق المواقع في 3bot.dev ونطاقاته ومستودعات المالك. مسارات المعاينة المضمنة مخصصة للبطاقة والمركبات.

أدخل version للويب بصيغة v1.2.3 أو null وupdatedAt كتاريخ YYYY-MM-DD. حدّد web.pwa وweb.offline وprivacy.accountRequired بقيم منطقية أو null للمجهول. راجع privacy.storage وprivacy.description والتراخيص والمنصات والمتطلبات. لا تضع بيانات خاصة في الدليل.

اترك android بقيمة null لتطبيق ويب فقط. استخدم android.version وapk وapkBytes بالبايت وpublishedAt وavailable للإصدار الرسمي. يجب أن يطابق رابط APK المستودع ووسم الإصدار. لا تفعّل available قبل التحقق من الملف والتوقيع. لا يُعرض AAB للتثبيت. npm run sync:check يفحص بيانات GitHub عند الطلب وnpm run sync يكتب محليًا بعد نجاح الجلب. راجع الفروق وفعّل الإصدار الجديد يدويًا ثم أعد التحقق والبناء. لم تُشغّل المزامنة الحية أثناء المراجعة.

نفّذ الأوامر أعلاه بعد كل تغيير. افحص الغلاف والبطاقات والتفاصيل والتنزيل وخريطة الموقع. انشر dist فقط بعد المراجعة. احتفظ بإعدادات API المنفصلة عند استخدام Vercel.

الخط المحلي Tajawal بترخيصه داخل public/fonts. توليد QR في البطاقة يستخدم qrcode-generator بترخيص MIT. الصور المشتقة داخل public/icons بصيغة WebP، والأصول المعتمدة في approved ضمن حزمة المراجعة. مولّد الأصول القديم خاص بالهوية السابقة ولا يصلح لإعادة توليد هذه الصور. الترخيص العام للمشروع في LICENSE.
