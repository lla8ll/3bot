<div align="center">
  <a href="https://3bot-ai.vercel.app"><img src="public/icons/logo.webp" width="108" height="108" alt="أيقونة الموقع الأم 3bot AI المعتمدة"></a>
</div>

# 3bot AI — الموقع الأم

**3bot AI**، الموقع التعريفي لعائلة **3bot**: صفحة واحدة تجمع تطبيقات عبدالله عياش العربية بروابطها وأيقوناتها ومستودعات GitHub وإصدارات أندرويد. تختلف طريقة حفظ البيانات حسب التطبيق؛ المدونة تعتمد على خادم لحسابات المستخدمين ومحتواهم، وتطبيقات رفيقي وPocket Notes وحافظتي محلية أولًا (مزامنة رفيقي اختيارية).

**الموقع الحي:** https://3bot-ai.vercel.app

## التطبيقات

| الأيقونة | التطبيق | الوصف | الموقع | المستودع |
|:---:|---|---|---|---|
| <img src="public/icons/rafeqi-192.png" width="48" height="48" alt="أيقونة رفيقي"> | رفيقي Rafeqi | منظّم حياة يومي عربي يعمل دون اتصال | https://rafeqi.vercel.app | https://github.com/lla8ll/rafeqi |
| <img src="public/icons/3bot-blog-192.png" width="48" height="48" alt="أيقونة مدونة 3bot"> | مدونة 3bot | مدونة اجتماعية عربية | https://3bot-blog.vercel.app | https://github.com/lla8ll/3bot-blog |
| <img src="public/icons/pocket-notes-192.png" width="48" height="48" alt="أيقونة Pocket Notes"> | Pocket Notes | دفتر ملاحظات بروح كلاسيكية | https://pkt-notes.vercel.app | https://github.com/lla8ll/pocket-notes |
| <img src="public/icons/hafizati-192.png" width="48" height="48" alt="أيقونة حافظتي"> | حافظتي hafizati | حفظ النصوص ونسخها محليًا | https://hafizati.vercel.app | https://github.com/lla8ll/hafizati |

## لقطات الشاشة من إصدار توحيد الهوية (24 ديسمبر 2026)

هذه لقطات فعلية من [الموقع الحي لعائلة 3bot](https://3bot-ai.vercel.app) بعد اعتماد الهوية البصرية ونشرها في 24 ديسمبر 2026، وقبل تحديث اسم وأيقونة الموقع الأم إلى 3bot AI. تُعرض الواجهات الفعلية دون إعادة تصميم للصور؛ انقر على أي لقطة لفتحها بالحجم الكامل.

### الموقع الأم على سطح المكتب

| الوضع الفاتح | الوضع الداكن |
|:---:|:---:|
| <a href="docs/screenshots/production-desktop-light.webp"><img src="docs/screenshots/production-desktop-light.webp" width="420" alt="الصفحة الرئيسية للموقع الأم على سطح المكتب بالوضع الفاتح"></a> | <a href="docs/screenshots/production-desktop-dark.webp"><img src="docs/screenshots/production-desktop-dark.webp" width="420" alt="الصفحة الرئيسية للموقع الأم على سطح المكتب بالوضع الداكن"></a> |
| الواجهة الفاتحة وبطاقات التطبيقات الأربعة | الهوية الكحلية النيونية وبطاقات التطبيقات الأربعة |

<details>
<summary>لقطات الجوال وصفحة تفاصيل التطبيق</summary>

| الجوال — الوضع الفاتح | الجوال — الوضع الداكن | تفاصيل رفيقي في الموقع الأم |
|:---:|:---:|:---:|
| <a href="docs/screenshots/production-mobile-light.webp"><img src="docs/screenshots/production-mobile-light.webp" width="200" alt="الصفحة الرئيسية الكاملة للموقع الأم على الجوال بالوضع الفاتح"></a> | <a href="docs/screenshots/production-mobile-dark.webp"><img src="docs/screenshots/production-mobile-dark.webp" width="200" alt="الصفحة الرئيسية الكاملة للموقع الأم على الجوال بالوضع الداكن"></a> | <a href="docs/screenshots/production-mobile-rafeqi-detail.webp"><img src="docs/screenshots/production-mobile-rafeqi-detail.webp" width="200" alt="صفحة تفاصيل رفيقي في الموقع الأم على الجوال بالوضع الداكن"></a> |

</details>

### عائلة 3bot بعد توحيد الهوية

تجمع المعاينتان لقطات من المواقع الخمسة المنشورة على الجوال بالوضعين، باستخدام بيانات تجريبية أو صفحات عامة فقط.

**الوضع الفاتح**

<a href="docs/screenshots/production-family-light.webp"><img src="docs/screenshots/production-family-light.webp" alt="المواقع الخمسة المنشورة لعائلة 3bot على الجوال بالوضع الفاتح"></a>

**الوضع الداكن**

<a href="docs/screenshots/production-family-dark.webp"><img src="docs/screenshots/production-family-dark.webp" alt="المواقع الخمسة المنشورة لعائلة 3bot على الجوال بالوضع الداكن"></a>

## البنية

- موقع ثابت عربي RTL بهوية 3bot النيونية الداكنة، مع وضع فاتح اختياري.
- مصدر بيانات واحد: `src/data/apps.json` — الرئيسية وصفحات التطبيقات وsitemap تُولّد منه وقت البناء (`scripts/build.mjs`). تتطلب إضافة تطبيق تسجيل أيقونته وبياناته وقواعد ميزاته في `scripts/sync.mjs` وتحديث الاختبارات.
- PWA خفيفة (manifest + service worker) تعمل دون اتصال بعد أول زيارة، دون تتبع أو إعلانات.
- SEO/Open Graph وبيانات منظمة، وترويسات أمان CSP/HSTS في `vercel.json`.

## التطوير

```bash
npm test        # اختبارات البيانات والبناء
npm run build   # توليد dist/
```

## مزامنة دليل التطبيقات

يتطلب التشغيل Node.js 22 أو أحدث. نفّذ `npm run sync:check` للمقارنة فقط، أو `npm run sync && npm test && npm run build` لتحديث النسخة المحلية واختبارها. يبقى البناء العادي مستقلًا عن الشبكة. راجع الفرق باستخدام `git diff -- src/data/apps.json`.

- يقرأ السكربت آخر التزام في الفرع الافتراضي لكل مستودع ويثبّت مراجعة الملفات بمعرّف الالتزام. التاريخ المعروض للمستودع هو تاريخ الالتزام بتوقيت UTC، ولا يثبت تاريخ نشر الويب.
- إصدار الويب من `package.json`. عند غيابه في حافظتي يظهر «غير معلن». إصدار أندرويد من `twa-manifest.json`، وتاريخ نشر ملفاته من أحدث إصدار مستقر مطابق. عند اختلاف الوسم أو غياب ملف APK يعرض الموقع رابط الإصدارات. لا ينزّل السكربت الملفات الثنائية ولا يفحص توقيعها.
- تختار المزامنة من قسم الميزات في README عبارات معتمدة فقط، بما فيها أسماء تبويبات رفيقي الموثقة بين علامتي اقتباس عربية داخل قسم الميزات. حدّث قواعد `rules` لمصطلحات جديدة. تُحدّث أقسام وصف رفيقي من القائمة نفسها. لا تنتقل نصوص حرة أو بيانات مساهمين إلى الموقع.
- يؤدي فشل طلب أو تعذّر تحليل مصدر مطلوب إلى إيقاف التحديث قبل استبدال الملف. عند تغيّر بنية التوثيق راجع القواعد. تستخدم مهمة GitHub Actions رمز التشغيل المؤقت بصلاحية قراءة المحتوى فقط لطلبات GitHub API، دون إنشاء سر جديد أو عرضه في السجل. يبقى الرمز اختياريًا للتشغيل المحلي، وتُسجّل حالة HTTP ومسار الطلب وحدود المعدل عند الفشل دون القيم السرية أو محتوى الرد. لا توجد طلبات مزامنة من متصفح الزائر.
- تعمل المزامنة في `.github/workflows/catalog-sync.yml` يوميًا الساعة 06:17 بتوقيت الرياض أو يدويًا، وتعمل أيضًا لمراجعة طلبات السحب التي تغيّر سكربت المزامنة أو اختباراته أو ملف المهمة. بعد نجاح الاختبارات والبناء تُحفظ التغييرات إن وجدت في ملف catalog.patch للمراجعة لمدة 14 يومًا. لا تُدمج التغييرات ولا يُنشر الموقع تلقائيًا من هذه المهمة.

## النشر

يُنشر على Vercel (مشروع `3bot-ai`) من فرع `main`؛ كل تغيير عبر فرع وطلب سحب وCI.

## الترخيص

MIT © 2026 عبدالله عياش – 3bot. للتواصل: a.8@mail.com

## الهوية البصرية

<div align="center">
  <img src="public/icons/brand-logo.webp" width="180" alt="الشعار المعتمد للموقع الأم 3bot AI">
</div>

راجع [دليل الأصول والهوية البصرية](docs/branding.md) لربط الأيقونات المعتمدة ومصادرها وأحجامها وألوانها وكيفية إعادة إنتاج المشتقات المحلية.
