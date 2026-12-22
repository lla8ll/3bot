# 3bot — الموقع الأم

الموقع التعريفي لعائلة **3bot**: صفحة واحدة تجمع تطبيقات عبدالله عياش العربية بروابطها وأيقوناتها ومستودعات GitHub وإصدارات أندرويد.

**الموقع الحي:** https://3bot-ai.vercel.app

## التطبيقات

| التطبيق | الوصف | الموقع | المستودع |
|---|---|---|---|
| رفيقي Rafeqi | منظّم حياة يومي عربي يعمل دون اتصال | https://rafeqi.vercel.app | https://github.com/lla8ll/rafeqi |
| مدونة 3bot | مدونة اجتماعية عربية | https://3bot-blog.vercel.app | https://github.com/lla8ll/3bot-blog |
| Pocket Notes | دفتر ملاحظات بروح كلاسيكية | https://pkt-notes.vercel.app | https://github.com/lla8ll/pocket-notes |
| حافظتي hafizati | حفظ النصوص ونسخها محليًا | https://hafizati.vercel.app | https://github.com/lla8ll/hafizati |

## البنية

- موقع ثابت عربي RTL بهوية 3bot النيونية الداكنة، مع وضع فاتح اختياري.
- مصدر بيانات واحد: `src/data/apps.json` — الرئيسية وصفحات التطبيقات وsitemap تُولّد منه وقت البناء (`scripts/build.mjs`). إضافة تطبيق = أيقونة في `public/icons/` + سطر في الملف.
- PWA خفيفة (manifest + service worker) تعمل دون اتصال بعد أول زيارة، دون تتبع أو إعلانات.
- SEO/Open Graph وبيانات منظمة، وترويسات أمان CSP/HSTS في `vercel.json`.

## التطوير

```bash
npm test        # اختبارات البيانات والبناء
npm run build   # توليد dist/
```

## النشر

يُنشر على Vercel (مشروع `3bot-ai`) من فرع `main`؛ كل تغيير عبر فرع وطلب سحب وCI.

## الترخيص

MIT © 2026 عبدالله عياش – 3bot. للتواصل: a.8@mail.com
