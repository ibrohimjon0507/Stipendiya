# Yangi O‘zbekiston partiyasi stipendiyasi

Sayt va API Vercel’da (`dist` — loyiha ildizi), ma’lumotlar Postgres’da, PDF fayllar yopiq Vercel Blob’da. Shaxsiy maydonlar, esse, javoblar va fayllar AES-256-GCM bilan shifrlanadi.

## Muhit o‘zgaruvchilari
| Nomi | Vazifasi |
|---|---|
| `DATABASE_URL` | Postgres ulanishi. Vercel → Storage → Neon, Frankfurt. Jadvallar birinchi so‘rovda o‘zi yaratiladi |
| `PORTAL_SECRET` | Shifrlash kaliti. **Yo‘qolsa yoki almashsa, saqlangan ma’lumot ochilmaydi.** Nusxasini parol menejerida saqlang |
| `STIPENDIYA_SETUP` | `superadmin` hisobini birinchi marta ochish paroli |
| `BLOB_READ_WRITE_TOKEN` | Fayllar ombori |
| `TELEGRAM_GATEWAY_TOKEN` | Kirish kodini Telegram orqali yuborish (gateway.telegram.org) |
| `OTP_DAILY_LIMIT` | Ixtiyoriy. Kuniga yuboriladigan kodlar chegarasi, odatda 2000 |

## Jarayon
1. Talabgor telefon va Telegram kodi bilan kiradi, arizani uchta PDF bilan yuboradi.
2. «Arizalar» huquqiga ega xodim qaror beradi.
3. Tasdiqlangan talabgor esse (60 daqiqa) va test (40 daqiqa) topshiradi. Vaqt, to‘g‘ri javoblar va ball faqat serverda.
4. Uch ekspert esseni ismsiz baholaydi. Farq shkalaning uchdan biridan oshsa, beshta baho olinib, eng yuqori va eng pasti tashlanadi.
5. «Natijalar» huquqiga ega bir xodim natijani taklif qiladi, boshqasi tasdiqlaydi. Shundan keyin saytda chiqadi. Apellyatsiya — uch ish kuni.

## Sinov va rasmiy mavsum
Sinov mavsumida `+99800` bilan boshlanadigan raqamlar kodni ekranda ko‘rsatadi. Sozlamalarda «Rasmiy mavsum» yoqilsa, bu raqamlar yopiladi. Undan oldin sinov ma’lumotlari tozalangan bo‘lishi shart. Rasmiy test uchun bankda kamida 8/4/5/8 savol va 3 ta esse mavzusi kerak.

## Mahalliy ishga tushirish va test
    npm --prefix dist install
    DATABASE_URL=postgres://... PORTAL_SECRET=... STIPENDIYA_SETUP=... FILES_DIR=./.files npm run dev
    TEST_DATABASE_URL=postgres://.../bosh_baza npm test

Test uchun bo‘sh baza bering. `legacy/` da avvalgi Python nusxasi arxiv sifatida saqlanadi, u yangi sayt bilan ishlamaydi.

## Hali yo‘q
Xodimlar uchun 2FA (vaqtincha o‘chiq), himoya va suhbat ballari, yakuniy reyting, shartnoma va to‘lov reyestri, bayram kunlari taqvimi, fayllarni antivirus bilan tekshirish, mustaqil xavfsizlik auditi va yuklama sinovi. Qidiruv tizimlari uchun sayt yopiq (`dist/vercel.json`, `X-Robots-Tag`).
