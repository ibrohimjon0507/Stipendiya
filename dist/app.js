const uzText=v=>String(v??'').replace(/O[‘’ʻʼ']/g,'Ö').replace(/o[‘’ʻʼ']/g,'ö').replace(/G[‘’ʻʼ']/g,'Ğ').replace(/g[‘’ʻʼ']/g,'ğ').replaceAll('Sh','Ş').replaceAll('sh','ş').replaceAll('Ch','Ç').replaceAll('ch','ç')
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
const logo=`<a class="logo party-brand" href="#/" aria-label="Yangi Özbekiston partiyasi"><img alt="" width="46" height="46" src="/logo.svg"><span>YANGI<br>ÖZBEKISTON<br>PARTIYASI</span></a>`
const pages={'':'Boş sahifa',about:'Stipendiya haqida',competition:'Tanlov',results:'Natijalar',news:'Yangiliklar',faq:'Savollar',contact:'Aloqa',regulation:'Nizom',privacy:'Maxfiylik',login:'Şaxsiy kabinet',apply:'Ariza topşiriş',cabinet:'Mening arizam',staff:'Boşqaruv',exam:'Hududiy sinov',expert:'Ekspert kabineti',receipt:'Tasdiqnoma'}
const links=xs=>xs.map(k=>`<a href="#/${k}">${pages[k]}</a>`).join('')
$('header').innerHTML=`<div class="wrap bar">${logo}<nav>${links(Object.keys(pages).slice(0,7))}</nav><div class="row"><a aria-label="Şaxsiy kabinet" class="btn" href="#/login">${icon('user')}Şaxsiy kabinet</a><button aria-label="Menyu" class="burger" onclick="$('nav').classList.toggle('open')">${icon('menu')}</button></div></div>`
let toastId
function toast(t){$('#toast').textContent=t;clearTimeout(toastId);toastId=setTimeout(()=>$('#toast').textContent='',4500)}
function modal(title,content){dialog.innerHTML=`<div class="bar"><h3>${title}</h3><button aria-label="Yopiş" onclick="dialog.close()" style="font-size:28px">×</button></div>${content}`;dialog.showModal()}
function page(title,html,slim=false){main.innerHTML=`<div class="wrap page ${slim?'slim':''}"><a class="crumb" href="#/">Boş sahifa</a> <small class="crumb"> / ${title}</small><h1>${title}</h1>${html}</div>`}
const qa=[
['Kimlar tanlovda qatnaşa oladi?','Özbekistondagi davlat, nodavlat va xorijiy oliygohlar hamda filiallarning bakalavriat 1–3-kurs va magistratura 1-kurs talabalari. Kurs ariza yuborilgan kunda hisobga olinadi.'],
['Arizalar qaçon qabul qilinadi?','Reja böyiça 2027-yil martda e’lon beriladi. Aprelda qabul 20 kalendar kun davom etadi. Aniq sana va vaqt hali tasdiqlanmagan.'],
['Qanday hujjatlar tayyorlaş kerak?','Elektron arizaga transkript yoki baholar köçirmasi, yutuqlar haqida ma’lumot va dalil hamda ikki betgaça loyiha taklifi ilova qilinadi. A’zolik hujjati söralmaydi.'],
['Tanlovda iştirok etiş pullikmi?','Iştirok bepul. Har bir talabgor bir mavsumda faqat bitta ta’lim dasturi böyiça ariza beradi.'],
['Kabinetga qanday kiraman?','+998 raqamingizni kiritib, Telegram’dagi «Verification Codes» çatiga kelgan kod bilan tasdiqlaysiz. Kod 5 daqiqa amal qiladi. Raqamingiz Telegram’ga ulangan bölişi kerak.'],
['Hududiy sinov qanday ötadi?','Nazorat ostida esse uçun 60 daqiqa va 25 savollik test uçun 40 daqiqa beriladi. Ikki sinov orasida tanaffus bor.'],
['Loyiha tayyor mahsulot bölişi şartmi?','Yöq. Ikki betlik PDFda muammo, foydalanuvçi, yeçim, xarajatlar va natijani baholaş usulini asoslang. Ism, OTM yoki telefon yozmang.'],
['Texnik uziliş yuz bersa nima qilaman?','Nazoratçiga xabar bering. Vaqt va oxirgi saqlangan javob qayd etiladi. Dalolatnoma asosida vaqt tiklanişi yoki teng variant berilişi mumkin.'],
['Natijaga qanday e’tiroz bildiriladi?','Xabardan keyingi uç iş kunida kabinetdan apellyatsiya beriladi. Uç mustaqil a’zo uni beş iş kunida körib çiqadi.'],
['Stipendiya qança vaqt tölanadi?','Loyihada sentabrdan iyungaça 10 oy davomida har oyning 25-sanasigaça tölaş nazarda tutilgan.']]
const faq=(q=qa)=>q.map(([a,b])=>`<details><summary>${a}</summary><p>${b}</p></details>`).join('')
const tracks=['Bakalavriat','Magistratura'],codes=['BA','MA']
const cards=`<div class="grid">${tracks.map((x,i)=>`<a class="track" href="#/competition/${codes[i]}"><img src="/art${i}.webp" alt=""><h3>${x}</h3><p>${i?'1-kurs':'1–3-kurs'} talabalari uçun</p><strong>${i?'1 500 000':'1 000 000'} söm <small>/ oy</small></strong><hr><b>${i?37:170} ta örin</b> · Batafsil<div class="applied">${icon("user")}<span data-season="apps">Sinov arizalari</span><strong data-count="${codes[i]}">…</strong></div></a>`).join('')}</div><p class="note">2027/2028-yil uçun reja. Kvota va stipendiya miqdori tasdiqlangaç, rasmiy e’lon beriladi.</p>`
const steps=`<div class="steps">${[['edit','Elektron ariza','Aprel','Ta’lim ma’lumotlari va hujjatlarni yuboring.'],['book','Hududiy sinov','May','Esse yozing va 25 ta test savoliga javob bering.'],['screen','Respublika bosqiçi','Iyun','Loyihangizni himoya qiling va suhbatdan öting.'],['cup','Taqdirlaş','Yakun','Şaxsiy kodingiz orqali natijani tekşiring.']].map(([i,t,m,p])=>`<div>${icon(i)}<h3>${t}</h3><p><b>${m}.</b> ${p}</p></div>`).join('')}</div>`
const plan='Tanlov hali e’lon qilinmagan. Qabul 2027-yil aprel oyiga rejalaştirilgan.'
let unmountSlides
function home(){main.innerHTML=`<section class="hero"><div class="photo" role="img" aria-label="Registon maydonida uç nafar yigit va uç nafar qiz"></div><div class="wrap"><div class="pill">${icon('date')}2027/2028-öquv yili</div><h1>Yangi Özbekiston<br>partiyasi <span>stipendiyasi</span></h1><p>Bakalavriat va magistraturada tahsil olayotgan iqtidorli, taşabbuskor va faol talabalar uçun stipendiya tanlovi.</p><div class="row actions">${btn('apply','Ariza topşiriş','edit')}${btn('regulation','Tanlov nizomi','doc','light')}</div><div class="row status"><i class="dot"></i><span data-season="status">Qabul boşlanmagan · 2027-yil aprel (reja)</span></div></div></section>
<section class="wrap section"><div class="bar"><h2>Ta’lim yönalişlari</h2><span class="pill">Jami · <span data-season="apps">Sinov arizalari</span> <b data-count="total">…</b></span></div>${cards}</section>
<section class="soft section"><div class="wrap"><div class="bar"><h2>Tanlov bosqiçlari</h2><a href="#/competition">Baholaş mezonlari</a></div>${steps}</div></section>
<section class="wrap section"><div class="band bar"><div><h2>Tanlov natijalari</h2><p>Natijalar e’lon qilingaç, ariza kodingiz orqali ballingizni bilib oling.</p></div>${btn('results','Natijani tekşiriş','search','light')}</div></section>
<section class="wrap faqs" style="padding-bottom:65px"><div class="bar"><h2>Köp söraladigan savollar</h2><a href="#/faq">Barça savollar</a></div>${faq(qa.slice(0,4))}</section>`
unmountSlides=mountCarousels($('.hero'),$('.soft .steps'))
}
const info=s=>`<div class="info">${s}</div>`
const panel=s=>`<div class="panel">${s}</div>`
const select=(id,label,list,v='')=>`<label>${label}<select id="${id}" name="${id}">${list.map(x=>`<option value="${esc(x)}" ${uzText(x)===uzText(v)?'selected':''}>${esc(uzText(x))}</option>`).join('')}</select></label>`
function competition(i){page('Tanlov şartlari',`<div class="row">${tracks.map((x,j)=>btn('competition/'+codes[j],x,'',i===j?'':'light')).join('')}</div>${panel(`<h3>${tracks[i]} · ${i?'1':'1–3'}-kurs</h3><p>${qa[0][1]} Ta’lim şakli va mutaxassislik böyiça çeklov yöq.</p><p>Rejada ${i?'37 ta örin va oyiga 1 500 000':'170 ta örin va oyiga 1 000 000'} söm. Tölov muddati 10 oy. Iştirok bepul.</p>${steps}`)}
${panel(`<h3>Baholaş mezonlari</h3><p>Hujjatlar uçun ball berilmaydi. Hududiy bosqiçda kamida 27/45 ball töplaganlar orasidan eng yaxşi ${i?74:340} talabgor va çegara baliga teng natija körsatganlar finalga ötadi.</p>
${faq([['Esse · 20 ball',`Uç mavzudan birini tanlab 60 daqiqada ${i?'400–500':'300–400'} söz yozing. Muammo 4, dalillar 6, taklif 6, bayon 4 ball.`],['Test · 25 ball','40 daqiqada 8 ta huquqiy, 4 ta Ustav, 5 ta Dastur va 8 ta sönggi 12 oydagi islohotlar böyiça savol. Har töğri javob uçun 1 ball.'],['Loyiha himoyasi · 35 ball','7 daqiqa. Ehtiyoj 7, yeçim 7, amalga oşiriş 8, xarajatlar 5, natijani ölçaş 8 ball.'],['Suhbat · 20 ball','10 daqiqa. Şaxsiy hissa 6, yangi vaziyat 8, kasbiy reja 6 ball.'],qa[8]])}<p>Yakuniy reyting uçun kamida 70/100 ball kerak. Tenglikda himoya, söng esse bali, zarur bölsa qöşimça savol natijasi hisobga olinadi.</p>`)}
<div class="row">${btn('apply/'+codes[i],'Ariza topşiriş','edit')}<a class="btn light" download href="/Loyiha.txt">Loyiha şabloni</a></div>`)}
function publicPage(k,arg,v){
if(!k)return home()
if(k==='competition')return competition(+(arg==='MA'))
if(k==='about')return page(pages[k],panel('<h3>Ta’lim va taşabbusni qöllab-quvvatlaş</h3><p>Yangi Özbekiston partiyasi talabalarning bilimini, mustaqil fikrlaşini va amaliy muammolarga yeçim taklif qiliş qobiliyatini rağbatlantirişni maqsad qilgan. Tanlovni Markaziy apparat kotibiyati taşkil etadi.</p><p>'+qa[0][1]+'</p><p>Ğoliblar bilan şartnoma tuziladi. Tölovlar sentabrdan iyungaça davom etadi.</p>'+btn('contact','Boğlaniş'))+cards)
if(k==='regulation')return page('Tanlov nizomi',info('Tasdiqlangan nizom va uning PDF nusxasi hali e’lon qilinmagan. Quyida 2026-yil 20-dekabrdagi texnik topşiriq (2.0) asosidagi qisqaça loyiha berilgan.')+panel(qa.slice(0,4).concat(qa.slice(5)).map(([q,a])=>`<h3>${q}</h3><p>${a}</p>`).join('')+'<button class="btn" onclick="print()">Çop etiş / PDF</button>'),true)
if(k==='privacy')return page(pages[k],panel('<h3>Loyiha · 24.12.2026</h3><p>Saqlanadigan ma’lumotlar: telefon raqami, ism-familiya, ta’lim va yutuqlar, yuklangan PDF fayllar, esse va test javoblari, murojaatlar. Ular faqat tanlovni ötkaziş uçun işlatiladi. A’zolik ma’lumoti yiğilmaydi.</p><p>Şaxsiy ma’lumotlar bazada va fayl omborida şifrlangan holda, Germaniyadagi (Frankfurt) serverlarda saqlanadi. Ularni faqat ruxsati bor xodimlar köradi va har bir oçiş jurnalga yoziladi. Ekspertlar esseni ism-familiyasiz baholaydi.</p><p>Kiriş kodini yuboriş uçun telefon raqamingiz Telegram Gateway xizmatiga uzatiladi.</p><p>Natijalarda faqat ariza kodi va ball e’lon qilinadi.</p><p>Rasmiy saqlaş muddati va operator hali tasdiqlanmagan. Rozilikni qaytariş böyiça <a href="#/contact">murojaat yuboring</a>.</p>'),true)
if(k==='faq') {page(pages[k],'<label>Savol izlaş<input type="search" id="q" placeholder="Masalan, loyiha"></label><div id="answers">'+faq()+'</div>',true);$('#q').oninput=e=>$('#answers').innerHTML=faq(qa.filter(x=>x.join(' ').toLowerCase().includes(uzText(e.target.value.toLowerCase()))))||info('Savol topilmadi. <a href="#/contact">Boğlaniş</a>');return}
return portal(k,arg,v)}
async function route(){
unmountSlides?.()
unmountSlides=null
const finishRoute=Motion.busy()
requestAnimationFrame(()=>setTimeout(finishRoute,300))
dialog.close();$('nav').classList.remove('open');clearInterval(window.timer);let [k,arg]=(location.hash.slice(2)||location.pathname.slice(1)).split('/');if(!(Object.hasOwn(pages,k)))k='';document.title=(k?pages[k]+' | ':'')+'Yangi Özbekiston partiyasi stipendiyasi';document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#/'+k));const v=Motion.begin()
scrollTo(0,0)
const pending=publicPage(k,arg,v)
if(pending?.then){
 const end=Motion.busy()
 try{await pending}finally{end()}
}
if(!Motion.current(v))return
Motion.prepare()
applySeason();updateCounts()}
window.onhashchange=route
document.addEventListener('click',e=>{if(e.target.closest('a'))$('nav').classList.remove('open')})