# ملح اللمّة

منافسة ووناسة في جمعاتكم وطلعاتكم: أسئلة وسوالف وقيم، للأهل والربع.

- الرابط: https://allamma.pages.dev (يحوّل إلى https://allamma.aalhamidi.workers.dev)
- الاستضافة: Cloudflare Worker اسمه `allamma`، مع قاعدة D1
- الوثيقة الفنية الكاملة: [DOCS.md](DOCS.md)

## التشغيل السريع

```bash
npm install
npm run dev        # http://localhost:8766 والرمز السري للتجربة 1234
npm test           # اختبارات السيرفر
npm run test:e2e   # اختبار شامل بالمتصفح (يحتاج playwright)
npm run cf:dev     # نفس الموقع على محرك Cloudflare محلياً
```

النشر تلقائي من `main` عن طريق Workers Builds في Cloudflare.
