# Yangi O‘zbekiston yoshlari stipendiyasi
TZ 2.0 asosidagi xususiy sinov nashri. Haqiqiy ariza qabul qilishga mo‘ljallanmagan. Sun’iy ma’lumot ishlating.

## Brauzerda ko‘rish
Python 3.12 o‘rnating. Arxivni ajrating. Papkada PowerShell oching.

    py -3.12 -m http.server 8080 --bind 127.0.0.1 --directory dist

http://127.0.0.1:8080 sahifasini oching. Shaxsiy kabinet orqali Talabgor rolini tanlang. Sinov arizasini boshlang, “Namuna bilan to‘ldirish” va “Ko‘rib chiqish” tugmalarini bosing. Belgilarni tekshirib arizani saqlang. Chiqish orqali Kotibiyat roliga o‘ting, arizani tasdiqlang. Talabgor sifatida qayta kiring, esse va testni yakunlang. Ekspert bo‘limida baholashni uch marta bajaring. Kerak bo‘lsa yana ikki baho kiritiladi. Kotibiyat orqali sinov natijasini chiqaring. Kod orqali izlang. Brauzerda faqat bitta talabgor, fayl nomlari va mahalliy xotira ishlatiladi. Rollar namoyish uchun erkin almashadi. Tozalash uchun sayt ma’lumotlarini brauzer sozlamalaridan o‘chiring.

## Mahalliy API bilan ishlash
Windows PowerShell buyruqlarini bir oynada bajaring. Python 3.12 va paketlar uchun internet kerak.

    py -3.12 -m venv .venv
    .\.venv\Scripts\python -m pip install -r requirements.txt
    .\.venv\Scripts\python test_portal.py
    $env:PORTAL_KEY = .\.venv\Scripts\python -c "from cryptography.fernet import Fernet;print(Fernet.generate_key().decode())"

Oxirgi buyruqni yangi baza uchun bir marta ishlating. Kalitni parol menejeriga saqlang. Keyingi seanslarda avvalgi PORTAL_KEY ni tiklang. Kalitsiz saqlangan ma’lumotni ochib bo‘lmaydi. Shu oynada xodimlarni yarating. Har bir hisobga alohida parol kiriting va chiqqan maxfiy TOTP kalitini autentifikatorga qo‘shing.

    .\.venv\Scripts\python server.py kotib staff
    1..5 | ForEach-Object { .\.venv\Scripts\python server.py "ekspert$_" expert }
    .\.venv\Scripts\python server.py rais1 chair
    .\.venv\Scripts\python server.py rais2 chair
    .\.venv\Scripts\python -m uvicorn server:app --host 127.0.0.1 --port 8000

http://127.0.0.1:8000 da sinov raqami bilan kiring. Lokal OTP ekranda ko‘rinadi. Xodimlar alohida kirish havolasini tanlaydi. Ariza uchun uchta sun’iy PDF biriktiring. Ekspertlarni esse topshirilguncha yaratib bo‘ling. Birinchi uch ekspertga ish avtomatik biriktiriladi. Zarur bo‘lsa keyingi ikki ekspert qo‘shiladi. Ikki chair hisobi hududiy ballni ketma-ket tasdiqlaydi. Baza SQLite, sxema schema.sql, API tavsifi /docs va /openapi.json. Zaxira uchun serverni to‘xtatib local.sqlite va uning mavjud -wal, -shm fayllarini birgalikda nusxalang. Kalitni alohida saqlang. Tiklashni izolyatsiyalangan muhitda sinang.

## Tekshiruvlar
test_portal.py da 4 guruh o‘tdi. TestClient yordamida OTP, qayta yuborish, yopiq obyektlar, ilovalar, ariza nusxalari, dublikat, rollar, esse/test, uchta baho, ikki tasdiq, ochiq natija va apellyatsiya sinovdan o‘tdi. Hisoblash sinovlari 3/5 ekspert, 27 va 70 ball, 343 finalchi, 2 070 reja, 2 255 000 000 so‘m va dam olish kunini qamrab oladi. Kompyuter bosh sahifasi, 360 px mobil va 768 px tanlov ekrani brauzerda ko‘rildi.

## Ishga tushirish chegaralari
- Havoladagi nusxa faqat dist. API alohida lokal integratsiya muhiti. Real SMS, email, HEMIS, OneID, E-IMZO, bank, antivirus yoki tashqi xabar yuborish ulanmagan. Serverni internetga ochmang.
- Logotip vaqtinchalik, tasvirlar AI orqali tayyorlangan. Nizom qisqacha loyiha, kvotalar reja. Rasmiy brend, aloqa, nizom, maxfiylik, saqlash muddati va mavsum taqvimini tasdiqlash kerak. A’zolik maydoni yopiq.
- Bitta sinov mavsumi. Hududiy punktlar va davomat, bayram kalendari, to‘liq rollar, anonimlashtirish nazorati, yuklanmalarni skanerlash, ekspertlarni boshqarish, real mavzular va 8/4/5/8 banki, kalitni qayta hisoblash, himoya/suhbat, uch tomonlama apellyatsiya, final, diplom, shartnoma va bank reyestrini yakunlash kerak. rules.py dagi reyting va oylik reja funksiyalari alohida hisob-kitob bo‘lib, real to‘lov qilmaydi.
- Taymer tugashi serverga keyingi so‘rovda tekshiriladi. Doimiy fon vazifalari yo‘q. Brauzer rejimida vaqt va ball klientda. Xavfsizlik auditi, 3000 sessiyada yuklama, WCAG auditi, tiklash mashqi, CI/CD, mahalliy ishlab chiqarish infratuzilmasi, Figma, video va buyurtmachi UAT hali bajarilmagan.


## Vercel boshqaruv paneli
Vercel loyiha ildizi dist. /super-admin sahifasida birinchi hisobni STIPENDIYA_SETUP qiymati bilan faollashtiring. Login kichik lotin harfidan boshlanadi, parol kamida 12 belgi. Birinchi login superadmin. STIPENDIYA_SETUP vaqtinchalik parol sifatida ishlaydi. Keyin shaxsiy parolni belgilang. Birinchi hisob yaratilgach STIPENDIYA_SETUP qayta ishlamaydi. Xodimlar bo‘limida Admin taklifini yarating. Taklif kodi 24 soat amal qiladi. Xodim /admin orqali login va taklif kodini kiritib, yangi parolni belgilaydi. Vercel sinov panellarida ikki bosqichli tasdiq o‘chirilgan. Rasmiy qabuldan oldin TZ bo‘yicha 2FA qayta yoqilishi kerak. Xodimga ruxsatlarni tor doirada bering.

Production uchun alohida, yuqori entropiyali PORTAL_SECRET, STIPENDIYA_SETUP va private Blob uchun BLOB_READ_WRITE_TOKEN kerak. Kalitni almashtirishdan avval saqlangan yozuvlarni migratsiya qiling. Barcha so‘rovlar /api/control orqali o‘tadi. Mahalliy Python server va Vercel boshqaruv muhiti alohida ishlaydi. Test buyrug‘i — node control-test.mjs.

Sinov tizimi. Vercel Blob (Frankfurt) da shifrlangan yagona obyekt, versiyali yozish, so‘nggi 1500 amal. Real ma’lumot kiritmang. Arizadan faqat yo‘nalish kodi, kurs, hudud, tasodifiy identifikator va xizmat ma’lumotlari olinadi. Murojaatdan faqat mavzu yuboriladi. PDF, shaxsiy ma’lumotlar, imtihonlar va to‘lovlar cloud panelga uzatilmaydi. Ommaviy qabuldan oldin mahalliy infratuzilma, tranzaksion baza, mustaqil audit, saqlash siyosati va xavfsizlik sinovlari zarur.

