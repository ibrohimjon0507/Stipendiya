const cloud=!window.LOCAL_SERVER&&!['localhost','127.0.0.1',''].includes(location.hostname)
const $=s=>document.querySelector(s), main=$('main'), dialog=$('dialog')
const icons={
user:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
date:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 14h1m3 0h1m3 0h1m-9 3h1m3 0h1',
doc:'M13 2H6q-2 0-2 2v16q0 2 2 2h12q2 0 2-2v-11zM13 2v7h7M8 13h8M8 17h5',
edit:'M12 4H5q-2 0-2 2v13q0 2 2 2h13q2 0 2-2v-7M17 4l3 3M10 17l-4 1 1-4L18 3q1.5-1.5 3 0t0 3z',
book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
menu:'M3 6h18M3 12h18M3 18h18',screen:'M3 3h18v13H3zM8 21l4-5 4 5M7 12l4-4 3 2 3-4',
cup:'M7 3h10v7a5 5 0 0 1-10 0zM7 5H2q0 7 5 7M17 5h5q0 7-5 7M12 15v6M7 21h10',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6'}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[k]}"/></svg>`
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const btn=(url,title,i='',c='')=>`<a class="btn ${c}" href="#/${url}">${i?icon(i):''}${title}</a>`
const logo=`<a class="logo" href="#/"><img alt="" src="/logo.svg">Yangi O‘zbekiston<br>yoshlari</a>`
const pages={'':'Bosh sahifa',about:'Stipendiya haqida',competition:'Tanlov',results:'Natijalar',news:'Yangiliklar',faq:'Savollar',contact:'Aloqa',regulation:'Nizom',privacy:'Maxfiylik',login:'Shaxsiy kabinet',apply:'Ariza topshirish',cabinet:'Mening arizam',staff:'Boshqaruv',exam:'Hududiy sinov',expert:'Ekspert kabineti',receipt:'Tasdiqnoma'}
const links=xs=>xs.map(k=>`<a href="#/${k}">${pages[k]}</a>`).join('')
$('header').innerHTML=`<div class="wrap bar">${logo}<nav>${links(Object.keys(pages).slice(0,7))}</nav><div class="row"><a aria-label="Shaxsiy kabinet" class="btn" href="#/login">${icon('user')}Shaxsiy kabinet</a><button aria-label="Menyu" class="burger" onclick="$('nav').classList.toggle('open')">${icon('menu')}</button></div></div>`
let toastId
function toast(t){$('#toast').textContent=t;clearTimeout(toastId);toastId=setTimeout(()=>$('#toast').textContent='',4500)}
function modal(title,content){dialog.innerHTML=`<div class="bar"><h3>${title}</h3><button aria-label="Yopish" onclick="dialog.close()" style="font-size:28px">×</button></div>${content}`;dialog.showModal()}
function page(title,html,slim=false){main.innerHTML=`<div class="wrap page ${slim?'slim':''}"><a class="crumb" href="#/">Bosh sahifa</a> <small class="crumb"> / ${title}</small><h1>${title}</h1>${html}</div>`}
const qa=[
['Kimlar tanlovda qatnasha oladi?','O‘zbekistondagi davlat, nodavlat va xorijiy oliygohlar hamda filiallarning bakalavriat 1–3-kurs va magistratura 1-kurs talabalari. Kurs ariza yuborilgan kunda hisobga olinadi.'],
['Arizalar qachon qabul qilinadi?','Reja bo‘yicha 2027-yil martda e’lon beriladi. Aprelda qabul 20 kalendar kun davom etadi. Aniq sana va vaqt hali tasdiqlanmagan.'],
['Qanday hujjatlar tayyorlash kerak?','Elektron arizaga transkript yoki baholar ko‘chirmasi, yutuqlar haqida ma’lumot va dalil hamda ikki betgacha loyiha taklifi ilova qilinadi. A’zolik hujjati so‘ralmaydi.'],
['Tanlovda ishtirok etish pullikmi?','Ishtirok bepul. Har bir talabgor bir mavsumda faqat bitta ta’lim dasturi bo‘yicha ariza beradi.'],
['Kabinetga qanday kiraman?','Qabul ochilganda +998 raqamingizni kiritib, SMS kod bilan tasdiqlaysiz. Kod 5 daqiqa amal qiladi. Hozir faqat sinov kabineti ochiq.'],
['Hududiy sinov qanday o‘tadi?','Nazorat ostida esse uchun 60 daqiqa va 25 savollik test uchun 40 daqiqa beriladi. Ikki sinov orasida tanaffus bor.'],
['Loyiha tayyor mahsulot bo‘lishi shartmi?','Yo‘q. Ikki betlik PDFda muammo, foydalanuvchi, yechim, xarajatlar va natijani baholash usulini asoslang. Ism, OTM yoki telefon yozmang.'],
['Texnik uzilish yuz bersa nima qilaman?','Nazoratchiga xabar bering. Vaqt va oxirgi saqlangan javob qayd etiladi. Dalolatnoma asosida vaqt tiklanishi yoki teng variant berilishi mumkin.'],
['Natijaga qanday e’tiroz bildiriladi?','Xabardan keyingi uch ish kunida kabinetdan apellyatsiya beriladi. Uch mustaqil a’zo uni besh ish kunida ko‘rib chiqadi.'],
['Stipendiya qancha vaqt to‘lanadi?','Loyihada sentabrdan iyungacha 10 oy davomida har oyning 25-sanasigacha to‘lash nazarda tutilgan.']]
const faq=(q=qa)=>q.map(([a,b])=>`<details><summary>${a}</summary><p>${b}</p></details>`).join('')
const tracks=['Bakalavriat','Magistratura'],codes=['BA','MA']
const cards=`<div class="grid">${tracks.map((x,i)=>`<a class="track" href="#/competition/${codes[i]}"><img src="/art${i}.webp" alt=""><h3>${x}</h3><p>${i?'1-kurs':'1–3-kurs'} talabalari uchun</p><strong>${i?'1 500 000':'1 000 000'} so‘m <small>/ oy</small></strong><hr><b>${i?37:170} ta o‘rin</b> · Batafsil${cloud?`<div class="applied">${icon("user")}<span>Sinov arizalari</span><strong data-count="${codes[i]}">…</strong></div>`:""}</a>`).join('')}</div><p class="note">2027/2028-yil uchun reja. Kvota va stipendiya miqdori tasdiqlangach, rasmiy e’lon beriladi.</p>`
const steps=`<div class="steps">${[['edit','Elektron ariza','Aprel','Ta’lim ma’lumotlari va hujjatlarni yuboring.'],['book','Hududiy sinov','May','Esse yozing va 25 ta test savoliga javob bering.'],['screen','Respublika bosqichi','Iyun','Loyihangizni himoya qiling va suhbatdan o‘ting.'],['cup','Taqdirlash','Yakun','Shaxsiy kodingiz orqali natijani tekshiring.']].map(([i,t,m,p])=>`<div>${icon(i)}<h3>${t}</h3><p><b>${m}.</b> ${p}</p></div>`).join('')}</div>`
const plan='Tanlov hali e’lon qilinmagan. Qabul 2027-yil aprel oyiga rejalashtirilgan.'
function home(){main.innerHTML=`<section class="hero"><div class="photo"></div><div class="wrap"><div class="pill">${icon('date')}2027/2028-o‘quv yili</div><h1>Yangi O‘zbekiston<br>yoshlari <span>stipendiyasi</span></h1><p>Bakalavriat va magistraturada tahsil olayotgan iqtidorli, tashabbuskor va faol talabalar uchun stipendiya tanlovi.</p><div class="row actions">${btn('apply','Ariza topshirish','edit')}${btn('regulation','Tanlov nizomi','doc','light')}</div><div class="row status"><i class="dot"></i>Qabul boshlanmagan · 2027-yil aprel (reja)</div></div></section>
<section class="wrap section"><div class="bar"><h2>Ta’lim yo‘nalishlari</h2>${cloud?'<span class="pill">Jami sinov arizalari <b data-count="total">…</b></span>':""}</div>${cards}</section>
<section class="soft section"><div class="wrap"><div class="bar"><h2>Tanlov bosqichlari</h2><a href="#/competition">Baholash mezonlari</a></div>${steps}</div></section>
<section class="wrap section"><div class="band bar"><div><h2>Tanlov natijalari</h2><p>Natijalar e’lon qilingach, ariza kodingiz orqali ballingizni bilib oling.</p></div>${btn('results','Natijani tekshirish','search','light')}</div></section>
<section class="wrap faqs" style="padding-bottom:65px"><div class="bar"><h2>Ko‘p so‘raladigan savollar</h2><a href="#/faq">Barcha savollar</a></div>${faq(qa.slice(0,4))}</section>`}
const info=s=>`<div class="info">${s}</div>`
const panel=s=>`<div class="panel">${s}</div>`
const select=(id,label,list,v='')=>`<label>${label}<select id="${id}" name="${id}">${list.map(x=>`<option ${x==v?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`
function competition(i){page('Tanlov shartlari',`<div class="row">${tracks.map((x,j)=>btn('competition/'+codes[j],x,'',i===j?'':'light')).join('')}</div>${panel(`<h3>${tracks[i]} · ${i?'1':'1–3'}-kurs</h3><p>${qa[0][1]} Ta’lim shakli va mutaxassislik bo‘yicha cheklov yo‘q.</p><p>Rejada ${i?'37 ta o‘rin va oyiga 1 500 000':'170 ta o‘rin va oyiga 1 000 000'} so‘m. To‘lov muddati 10 oy. Ishtirok bepul.</p>${steps}`)}
${panel(`<h3>Baholash mezonlari</h3><p>Hujjatlar uchun ball berilmaydi. Hududiy bosqichda kamida 27/45 ball to‘plaganlar orasidan eng yaxshi ${i?74:340} talabgor va chegara baliga teng natija ko‘rsatganlar finalga o‘tadi.</p>
${faq([['Esse · 20 ball',`Uch mavzudan birini tanlab 60 daqiqada ${i?'400–500':'300–400'} so‘z yozing. Muammo 4, dalillar 6, taklif 6, bayon 4 ball.`],['Test · 25 ball','40 daqiqada 8 ta huquqiy, 4 ta Ustav, 5 ta Dastur va 8 ta so‘nggi 12 oydagi islohotlar bo‘yicha savol. Har to‘g‘ri javob uchun 1 ball.'],['Loyiha himoyasi · 35 ball','7 daqiqa. Ehtiyoj 7, yechim 7, amalga oshirish 8, xarajatlar 5, natijani o‘lchash 8 ball.'],['Suhbat · 20 ball','10 daqiqa. Shaxsiy hissa 6, yangi vaziyat 8, kasbiy reja 6 ball.'],qa[8]])}<p>Yakuniy reyting uchun kamida 70/100 ball kerak. Tenglikda himoya, so‘ng esse bali, zarur bo‘lsa qo‘shimcha savol natijasi hisobga olinadi.</p>`)}
<div class="row">${btn('apply/'+codes[i],'Ariza topshirish','edit')}<a class="btn light" download href="/Loyiha.txt">Loyiha shabloni</a></div>`)}
function publicPage(k,arg){
if(!k)return home()
if(k==='competition')return competition(+(arg==='MA'))
if(k==='about')return page(pages[k],panel('<h3>Ta’lim va tashabbusni qo‘llab-quvvatlash</h3><p>“Yangi O‘zbekiston” partiyasi talabalarning bilimini, mustaqil fikrlashini va amaliy muammolarga yechim taklif qilish qobiliyatini rag‘batlantirishni maqsad qilgan. Tanlovni Markaziy apparat kotibiyati tashkil etadi.</p><p>'+qa[0][1]+'</p><p>G‘oliblar bilan shartnoma tuziladi. To‘lovlar sentabrdan iyungacha davom etadi.</p>'+btn('contact','Bog‘lanish'))+cards)
if(k==='regulation')return page('Tanlov nizomi',info('Tasdiqlangan nizom va uning PDF nusxasi hali e’lon qilinmagan. Quyida 2026-yil 20-dekabrdagi texnik topshiriq (2.0) asosidagi qisqacha loyiha berilgan.')+panel(qa.slice(0,4).concat(qa.slice(5)).map(([q,a])=>`<h3>${q}</h3><p>${a}</p>`).join('')+'<button class="btn" onclick="print()">Chop etish / PDF</button>'),true)
if(k==='privacy')return page(pages[k],panel('<h3>Sinov muhiti · 1.0 · 22.12.2026</h3><p>Faqat sun’iy ma’lumotlardan foydalaning. Haqiqiy telefon, shaxsiy hujjat yoki bank rekvizitini kiritmang. Sinov arizalari jarayonni tekshirish uchun saqlanadi. A’zolik ma’lumoti yig‘ilmaydi.</p><p>Ko‘rgazma rejimida ma’lumot shu brauzerda saqlanadi. Mahalliy server ishga tushirilsa, uning sinov bazasida saqlanadi. Vercel sinovida anonim ariza kodi, kurs, hudud, yo‘nalish, murojaat mavzusi va tasodifiy identifikator saqlanadi. Shaxsiy hujjatlar serverga uzatilmaydi. Brauzer ma’lumotlarini tozalash serverdagi yozuvlarni o‘chirmaydi.</p><p>Rasmiy saqlash muddati va operator tasdiqlanmagan. Rozilikni qaytarish bo‘yicha <a href="#/contact">murojaat shakli</a> mavjud.</p>'),true)
if(k==='faq') {page(pages[k],'<label>Savol izlash<input type="search" id="q" placeholder="Masalan, loyiha"></label><div id="answers">'+faq()+'</div>',true);$('#q').oninput=e=>$('#answers').innerHTML=faq(qa.filter(x=>x.join(' ').toLowerCase().includes(e.target.value.toLowerCase())))||info('Savol topilmadi. <a href="#/contact">Bog‘lanish</a>');return}
return portal(k,arg)}
function route(){dialog.close();$('nav').classList.remove('open');clearInterval(window.timer);let [k,arg]=(location.hash.slice(2)||location.pathname.slice(1)).split('/');if(!(Object.hasOwn(pages,k)))k='';document.title=(k?pages[k]+' | ':'')+'Yangi O‘zbekiston yoshlari stipendiyasi';document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#/'+k));publicPage(k,arg);if(cloud)updateCounts();scrollTo(0,0)}
window.onhashchange=route
document.addEventListener('click',e=>{if(e.target.closest('a'))$('nav').classList.remove('open')})