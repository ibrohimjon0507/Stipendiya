const server=!!window.LOCAL_SERVER
const read=(k,def={})=>JSON.parse(localStorage.getItem('stip27.'+k)||'null')??def
const save=(k,v)=>localStorage.setItem('stip27.'+k,JSON.stringify(v))
const now=()=>new Date().toLocaleString('ru-RU',{timeZone:'Asia/Tashkent'})
const warning=info('Sinov muhiti. Faqat sun’iy ma’lumotlardan foydalaning. Rasmiy ariza yuborilmaydi.')
const input=(name,title,v='',attrs='required minlength="2" maxlength="100"')=>`<label>${title}<input name="${name}" id="${name}" value="${esc(v)}" ${attrs}></label>`
const act=(t,js,c='')=>`<button type="button" class="btn ${c}" onclick="${js}">${t}</button>`
const submit=t=>`<button class="btn">${t}</button>`
const form=(html,title)=>`<form>${html}<p class="error" role="alert" style="color:#ac2439;margin:14px 0"></p>${submit(title)}</form>`
function handle(fn){const f=$('main form');f.onsubmit=async e=>{e.preventDefault();const end=Motion.busy(e.submitter);try{await fn(Object.fromEntries(new FormData(f)),f)}catch(err){f.querySelector('.error').textContent=err.message}finally{end()}}}
async function api(path,data){const r=await fetch('/api/v1/'+path,data?{method:'POST',headers:{'Content-Type':'application/json','X-Portal':'1'},body:JSON.stringify(data)}:{cache:'no-store'});const v=await r.json();if(!r.ok)throw Error(typeof v.detail==='string'?uzText(v.detail):'Ma’lumotlarni tekşiring.');return v}
function go(k){if(location.hash==='#/'+k)route();else location.hash='/'+k}
let state={},draft={},otp,phone,track,role
const regions='Toşkent şahri|Qoraqalpoğiston Respublikasi|Andijon|Buxoro|Farğona|Jizzax|Namangan|Navoiy|Qaşqadaryo|Samarqand|Sirdaryo|Surxondaryo|Toşkent viloyati|Xorazm'.split('|')
async function portal(k,arg,v){
try{
if(k==='contact')return contact()
if(k==='news'||k==='results')return await archive(k,arg,v)
if(codes.includes(arg))track=arg
if(cloud&&sessionStorage.demo!=='student')delete sessionStorage.demo
if(k==='apply'&&!sessionStorage.demo&&!server)return welcome()
if(server){Motion.skeleton(pages[k]);const me=await api('me');if(!Motion.current(v))return;state=me;role=state.role}
else {role=sessionStorage.demo;state=read('state')
if(cloud&&role==='student'&&localStorage.getItem('stip27.owner')){
Motion.skeleton(pages[k])
const view=await bridge('mine')
if(!Motion.current(v))return
if(view.app&&view.app.code===state.code){state.number=view.app.number;state.status=view.app.status;state.reason=view.app.reason;save('state',state)}
window.answersCloud=view.tickets
}}
if(!role)return k==='apply'?welcome():login()
if(k==='login')return go(role==='student'?'cabinet':role==='expert'?'expert':'staff')
if(role!=='student')return role==='expert'?expert():staff()
if(k==='apply'&&!['Tasdiqlandi','Rad etildi'].includes(state.status))return application()
if(k==='receipt'&&state.code)return page('Tasdiqnoma',numberCard(true)+panel(`<h3>Sinov arizasi · ${esc(state.code)}</h3><p>2027/2028 · ${state.version}-versiya · ${esc(state.time)} (Toşkent)</p>${summary(state.data)}${act('Çop etiş / PDF','print()')}`),true)
if(k==='exam'&&state.status==='Tasdiqlandi')return exam()
cabinet()
}catch(e){if(!Motion.current(v))return;page('Ulaniş xatosi',info(esc(e.message))+act('Qayta uriniş','route()'))}}
function welcome(){page('Ariza topşiriş',panel(`<span class="pill">2027/2028</span><h3 style="margin-top:18px">Qabul hali oçilmagan</h3><p>${plan}</p><p>${qa[2][1]}</p><div class="row">${btn('login','Sinov kabinetiga kiriş','user')}${btn('competition/'+(track||'BA'),'Talablar','','light')}</div>`),true)}
function login(){page('Şaxsiy kabinet',warning+panel(form(`<h3>Telefon orqali kiriş</h3><p>Sinov raqami oldindan kiritilgan. SMS yuborilmaydi.</p>${input('phone','Telefon raqami','+998000000001','required pattern="[+]99800[0-9]{7}" title="+99800 bilan boşlanadigan sinov raqami" type="tel"')}`,'Sinov kodini oliş')+'<p><a href="#/privacy">Maxfiylik şartlari</a></p>')+(server?panel('<a href="#/login/staff" onclick="employee(event)">Xodimlar uçun kiriş</a>'):cloud?panel('<div class="row">'+act('Talabgor sifatida sinaş',"enter('student')")+'<a href="/admin">Xodimlar uçun kiriş</a></div>'):panel('<h3>Jarayonni sinab köriş</h3><p>Bir brauzerda rollarni almaştirib, arizani tekşiring va anonim esseni baholang.</p><div class="row">'+act('Talabgor',"enter('student')")+act('Kotibiyat',"enter('staff')",'light')+act('Ekspert',"enter('expert')",'light')+'</div>')),true)
handle(async d=>{phone=d.phone;otp=server?await api('otp',d):{code:String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000)};verify()})}
function employee(e){e.preventDefault();page('Xodimlar uçun kiriş',panel(form(input('login','Login')+input('password','Parol','','type=password required')+input('totp','Autentifikator kodi','','required inputmode=numeric'),'Kiriş')),true);handle(async d=>{await api('staff',d);route()})}
function enter(r){sessionStorage.demo=r;go(r==='student'?'cabinet':r)}
async function logout(){if(server)await api('logout',{});delete sessionStorage.demo;go('login')}
function verify(){let end=Date.now()+300000,n=5;page('Kodni tasdiqlaş',panel(form(`<p>${esc(phone)} · 5 daqiqa</p>${info('Sinov kodi — '+otp.code)}${input('code','6 xonali kod','','required pattern="[0-9]{6}" inputmode="numeric"')}`,'Kiriş')+'<p><button onclick="login()">Raqamni özgartiriş yoki kodni qayta oliş</button></p>'),true)
handle(async d=>{if(server){await api('verify',{...d,phone});go('cabinet')}else{if(Date.now()>end||n<=0)throw Error('Yangi kod oling.');if(d.code!==otp.code)throw Error('Kod xato. Qolgan urinişlar — '+ --n);enter('student')}})}
const bar=`<div class="bar"><span class="pill">Sinov mavsumi · 2027/2028</span>${act('Çiqiş','logout()','light small')}</div>`
const labels={surname:'Familiya',name:'Ism',father:'Otasining ismi',email:'E-poçta',track:'Ta’lim bosqiçi',course:'Kurs',uni:'OTM',major:'Mutaxassislik',region:'Hudud',title:'Loyiha',category:'Yutuq toifasi',date:'Sana',award:'Natija',grades:'Transkript',proof:'Yutuq dalili',project:'Loyiha PDF'}
const summary=d=>Object.entries(labels).filter(([k])=>d[k]).map(([k,t])=>`<p><b>${t}</b> · ${esc(k==='region'?uzText(d[k]):d[k])}</p>`).join('')
function application(){
draft=state.draft||state.data||{}
const d=draft,field=(k,attrs)=>input(k,labels[k],d[k],attrs)
const files=['grades','proof','project']
page('Elektron ariza',bar+warning+form(panel(`<h3>Şaxsiy ma’lumotlar</h3><div class="fields">${field('surname')}${field('name')}${field('father','maxlength=100 placeholder="Ixtiyoriy"')}${field('email','type=email placeholder="Ixtiyoriy"')}</div><h3>Ta’lim ma’lumotlari</h3><div class="fields">${select('track',labels.track,tracks,d.track||tracks[+(track==='MA')])}${select('course','Kurs',[1,2,3],d.course)}${field('uni','required minlength=2 list=universities')}<datalist id="universities"><option>Toşkent xalqaro universiteti</option><option>Özbekiston Milliy universiteti</option><option>Samarqand davlat universiteti</option></datalist>${field('major')}${select('region','Sinov hududi',regions,d.region)}</div><h3>Yutuqlar va loyiha</h3><div class="fields">${field('category')}${field('date','required type=date')}${field('award')}${field('title')}</div><p>Loyihada ism, telefon va OTM nomini yozmang. PDF ikki betgaça, har fayl 5 MB gaça. <a href="/Loyiha.txt" download>Şablonni oliş</a></p><p>${server?'Uçta sinov PDF faylini tanlang.':'Brauzerda fayl nomlari saqlanadi. Faylsiz tekşiriş uçun namuna tugmasini bosing.'}</p><div class="fields">${files.map(k=>`<label>${labels[k]}<input type="file" accept=".pdf" id="${k}"><small id="${k}Name">${esc(d[k])}</small></label>`).join('')}</div><div class="row">${!server?act('Namuna bilan töldiriş','example()','light'):''}${act('Qoralamani saqlaş','storeDraft(this)','light')}${btn('cabinet','Kabinet','','light')}</div>`),'Körib çiqiş'))
const course=()=>{const ma=$('#track').value===tracks[1];[...$('#course').options].forEach(o=>o.disabled=ma&&o.value!=='1');if(ma)$('#course').value='1'}
course();$('#track').onchange=course
if(state.code)$('#track').disabled=true
handle(async()=>{const data=await gather();if(files.some(k=>!data[k]))throw Error('Barça ilovalarni tanlang.');draft=data;review()})}
function example(){draft={surname:'Namuna',name:'Talaba',uni:'Sinov universiteti',major:'Axborot tizimlari',category:'Olimpiada',date:'2026-05-12',award:'Ikkinçi örin',title:'Raqamli kutubxona',track:$('#track').value,course:$('#course').value,region:$('#region').value,grades:'Baholar.pdf',proof:'Diplom.pdf',project:'Taklif.pdf'};state.draft=draft;application();toast('Namuna kiritildi')}
async function gather(){const data=Object.fromEntries(new FormData($('main form')));data.track=$('#track').value
for(const k of ['grades','proof','project']){const file=$('#'+k).files[0];if(!file){data[k]=draft[k]||'';continue}
if(file.size>5242880||await file.slice(0,5).text()!=='%PDF-')throw Error('5 MB gaça PDF fayl tanlang.')
if(server){const f=new FormData();f.append('file',file);const r=await fetch('/api/v1/file/'+k,{method:'POST',body:f,headers:{'X-Portal':'1'}});const j=await r.json();if(!r.ok)throw Error(uzText(j.detail));data[k]=j.id}
else {const count=(await file.text()).match(/\/Type\s*\/Page\b/g)?.length;if(k==='project'&&count>2)throw Error('Loyiha '+count+' bet. Iltimos, 2 betgaça qisqartiring.');data[k]=file.name}}
return data}
async function storeDraft(button){const end=Motion.busy(button);try{state.draft=await gather();if(server)await api('draft',state.draft);else save('state',state);toast('Qoralama saqlandi')}catch(e){toast(e.message)}finally{end()}}
function review(){state.draft=draft;page('Arizani tekşiring',warning+(cloud?info('Sinov kotibiyatiga faqat kurs, yönaliş va hudud yuboriladi. Şaxsiy fayllar uzatilmaydi.'): '')+panel(summary(draft)+act('Tahrirlaş','application()','light'))+panel(form(['Nizom loyihasi bilan tanişdim','Ma’lumotlar töğriligini tasdiqlayman','Sinov ma’lumotlariga işlov berişga roziman','Ismim e’lon qilinişiga roziman (ixtiyoriy)'].map((x,i)=>`<label><input name="ok${i}" type="checkbox" ${i<3?'required':''}>${x}</label>`).join(''),'Sinov arizasini yuboriş')),true);scrollTo(0,0)
handle(async d=>{if(server)await api('applications/1/versions',{data:draft,consents:d,version:state.version||0,key:crypto.randomUUID()})
else{const synced=cloud?await bridge('apply',{track:codes[tracks.indexOf(draft.track)],course:draft.course,region:regions.indexOf(draft.region),version:state.remoteVersion||0}):{}
const code=synced.code||state.code||codes[tracks.indexOf(draft.track)]+'-27-'+crypto.randomUUID().slice(0,6).toUpperCase();state={code,number:synced.number,remoteVersion:synced.version,version:(state.version||0)+1,time:now(),status:'Tekshiruvda',data:draft,consents:d};save('state',state);save('history',[...read('history',[]),state])}
toast('Sinov arizasi qabul qilindi.');go('cabinet')})}
function cabinet(){page('Mening arizam',bar+numberCard(false)+(window.answersCloud||[]).map(t=>info(esc(uzText(t.type))+' · '+esc(t.reply||'Javob kutilmoqda'))).join('')+panel(`<div class="bar"><h3>${esc(state.code||'Elektron ariza')}</h3><span class="pill">${esc(uzText(state.status)||(state.draft?'Qoralama':'Boşlanmagan'))}</span></div><p>${state.data?esc(state.data.uni+' · '+state.data.track+' · '+state.data.course+'-kurs'):plan}</p>${state.reason?info(esc(state.reason)):''}<div class="row">${!['Tasdiqlandi','Rad etildi'].includes(state.status)?btn('apply',state.code?'Tahrirlaş':state.draft?'Davom ettiriş':'Sinov arizasini boşlaş','edit'):btn('exam','Hududiy sinov').repeat(+(state.status==='Tasdiqlandi'))}${state.code?btn('receipt','Tasdiqnoma','doc','light'):''}</div>`)+panel(`<h3>Bildirişnomalar va ballar</h3><p>${state.code?esc(state.time)+' · '+state.version+'-versiya saqlandi.':'Hali xabar yöq.'}</p><p>${state.essayDone?'Esse topşirildi. ':''}${state.testDone?'Test yakunlandi. ':''}${state.score!=null?'Hududiy natija — '+state.score+' / 45':''}</p>${state.score!=null&&!state.appeal?act('Apellyatsiya beriş','appeal()'):''}${state.appeal?info('Apellyatsiya · '+esc(state.decision||'Körib çiqilmoqda')):''}<p>Himoya va suhbat sanasi belgilanmagan.</p><div class="row">${btn('contact','Yordam','','light')}${btn('competition','Mezonlar','','light')}</div>`)+steps)}
function contact(){
if(cloud){page('Aloqa',warning+panel(form('<h3>Kotibiyatga murojaat</h3><p>Faqat mavzuni tanlang. Sinov kotibiyati javobi şu brauzerdagi talabgor kabinetida körinadi.</p>'+select('type','Mavzu',['Texnik yordam','Ariza','Rozilikni qaytarish','Boshqa']),'Mavzuni yuboriş')),true)
handle(async d=>{await bridge('support',d);page('Aloqa',info('Murojaat saqlandi. Javobni talabgor kabinetidan köring.')+btn('login','Kabinet'),true)});return}
page('Aloqa',warning+panel(form(`<h3>Kotibiyatga murojaat</h3><p>Rasmiy aloqa kanallari hali tasdiqlanmagan. Xabar sinov kabinetida qoladi.</p>${select('type','Mavzu',['Texnik yordam','Ariza','Rozilikni qaytarish','Boshqa'])}<label>Xabar<textarea name="body" minlength="10" maxlength="2000" required></textarea></label>`,'Sinov xabarini saqlaş')),true)
handle(async d=>{if(server)await api('contact',d);else save('messages',[...read('messages',[]),d]);page('Aloqa',info('Sinov xabari saqlandi. Rasmiy kotibiyatga yuborilmadi.'),true)})}
async function archive(k,arg,v){
if(server||cloud&&k==='news')Motion.skeleton(pages[k])
let data=server?await api(k):cloud&&k==='news'?(await bridge('public')).posts.map(x=>({...x,time:new Date(x.time).toLocaleString('ru-RU',{timeZone:'Asia/Tashkent'})})):read(k,[])
if(!Motion.current(v))return
if(k==='news'){if(data[Number(arg)]){let x=data[Number(arg)];return page(esc(x.title),panel(`<small>${esc(x.time)}</small><pre>${esc(x.body)}</pre>${btn('news','Yangiliklar')}`),true)}
page('Yangiliklar',input('search','Arxivdan izlaş','','type=search')+'<section id="list"></section>')
const refresh=()=>$('#list').innerHTML=data.map((x,i)=>(x.title+x.body).toLowerCase().includes($('#search').value.toLowerCase())?panel(`<small>${esc(x.time)}</small><h3><a href="#/news/${i}">${esc(x.title)}</a></h3>`):'').join('')||info(data.length?'Heç narsa topilmadi.':'Hozirça rasmiy e’lonlar yöq. '+plan);$('#search').oninput=refresh;return refresh()}
page('Tanlov natijalari',panel(`<div class="fields">${select('season','Mavsum',['2027/2028'])}${select('level','Ta’lim bosqiçi',['Barçasi',...tracks])}${select('round','Bosqiç',['Hududiy','Yakuniy'])}</div>${input('lookup','Şaxsiy kod','','placeholder="BA-27-XXXXXX" type=search')}<br>${act('Natijani tekşiriş','searchResults()')}<section id="list" aria-live="polite"></section>`))
window.searchResults=()=>{let rows=data.filter(x=>x.code.includes($('#lookup').value.trim().toUpperCase())&&(!$('#level').selectedIndex||x.code.startsWith(codes[$('#level').selectedIndex-1]))&&x.round===$('#round').value)
$('#list').innerHTML=rows.length?info('Sinov natijalari')+rows.map(x=>`<p>${esc(x.code)} · ${esc(x.score)} ball · ${esc(x.time)} · v${x.version}</p>`).join('')+`<a download="natijalar.csv" href="data:text/csv;charset=utf-8,${encodeURIComponent('Kod,Ball,Versiya\n'+rows.map(x=>[x.code,x.score,x.version].join(',')).join('\n'))}">CSV yuklaş</a>`:info(data.length?'Mos natija topilmadi.':'Uşbu mavsum natijalari hali e’lon qilinmagan.')}
$('#round').onchange=$('#level').onchange=$('#lookup').oninput=searchResults;searchResults()}
const topics=['Talabalar uçun kutubxonani qanday yaxşilaş mumkin?','Hududlarda raqamli savodxonlikni oşiriş','Suvni tejaşga qaratilgan mahalliy taşabbus']
const criteria=['Muammo','Dalillar','Taklif','Bayon'],maxima=[4,6,6,4]
async function change(action,data={}){
if(server)await api(action,data)
else{
let s=read('state')
if(action==='moderate')Object.assign(s,data)
if(action==='appeal')s.appeal=data.text
if(action==='decision')s.decision=data.text
if(action==='grade'){s.grades??=[];s.grades.push(data.total);const a=s.grades.slice().sort((a,b)=>a-b);if(a.length===3&&(a[2]-a[0])*3<=20||a.length===5){if(a.length===5){a.pop();a.shift()}s.essayScore=a.reduce((x,y)=>x+y)/3}}
if(action==='publish'){s.score=Number((s.essayScore+s.testScore).toFixed(2));save('results',[{code:s.code,score:s.score,round:'Hududiy',time:now(),version:1}])}
if(action==='news')save('news',[{...data,time:now()},...read('news',[])])
save('state',s)}
route()}
function appeal(){page('Apellyatsiya',panel(form('<label>Qaysi mezon böyiça e’tirozingiz bor?<textarea required minlength="10" name="text"></textarea></label>','Murojaatni saqlaş')),true);handle(d=>change('appeal',d))}
async function staff(){
const data=server?await api('queue'):{items:state.code?[state]:[],messages:read('messages',[])}
const xs=data.items
page('Kotibiyat',bar+`<div class="grid">${codes.map(c=>panel(`<h3>${tracks[codes.indexOf(c)]}</h3><p>${xs.filter(x=>x.code.startsWith(c)).length} ta ariza</p>`)).join('')}</div><h2>Arizalar</h2>`+(xs.map((x,i)=>panel(`<div class="bar"><h3>${esc(x.code)}</h3><span class="pill">${esc(uzText(x.status))}</span></div><details><summary>Ariza · v${x.version}</summary>${summary(x.data)}${server?['grades','proof','project'].map(k=>`<a href="/api/v1/files/${esc(x.data[k])}">${labels[k]}</a> `).join(''):''}</details><br>
${x.status==='Tekshiruvda'&&role!=='chair'?`<div class="row">${['Tasdiqlandi','Tuzatish kerak','Rad etildi'].map((v,n)=>act(['Tasdiqlaş','Qaytariş','Rad etiş'][n],`moderate(${i},'${v}')`,n?'light':'')).join('')}</div>`:''}
<p>${x.essayDone?'Esse topşirilgan':'Esse kutilmoqda'} · ${x.testDone?'Test yakunlangan':'Test kutilmoqda'}</p>
${role==='chair'&&x.testDone&&x.score==null?act(x.pending?'Naşrni tasdiqlaş':'Naşrga taklif','publishRow('+i+')'):''}${!server&&x.essayScore!=null&&x.testDone&&x.score==null?act('Sinov natijasini çiqariş',"change('publish')"):''}
${x.appeal?info('E’tiroz · '+esc(x.appeal))+(x.decision?esc(x.decision):!server?act('Javob beriş','respond()'):''):''}`)).join('')||info('Hozirça arizalar yöq.'))+panel('<h3>Murojaatlar</h3>'+(data.messages.map(x=>`<p>${esc(uzText(x.type))} · ${esc(x.body)}</p>`).join('')||'Yangi murojaat yöq.'))+panel(form('<h3>Sinov yangiligi</h3>'+input('title','Sarlavha')+'<label>Matn<textarea required name="body"></textarea></label>','Sinov arxiviga qöşiş')))
handle(async d=>{await change('news',{...d,title:'[Sinov] '+d.title});toast('Arxivga qöşildi')})
window.publishRow=i=>change('publish',{code:xs[i].code}).catch(e=>toast(e.message));window.moderate=(i,status)=>{modal(uzText(status),`<p>${esc(xs[i].code)} · ${status==='Tasdiqlandi'?'Şaxs va hujjatlar tekşirildimi?':'Sababini yozing.'}</p><label>Izoh<textarea id="reason"></textarea></label><br>${act('Tasdiqlaş','confirmMod()')}`)
window.confirmMod=async()=>{let reason=$('#reason').value.trim();if(!reason&&status!=='Tasdiqlandi')return $('#reason').focus();try{await change('moderate',{status,reason,code:xs[i].code,version:xs[i].version})}catch(e){dialog.close();toast(e.message)}}}}
function respond(){page('Apellyatsiya',panel(form('<label>Asoslangan qaror<textarea required name="text"></textarea></label>','Qarorni saqlaş')),true);handle(d=>change('decision',d))}
async function expert(){
const jobs=server?await api('jobs'):state.essayDone&&state.essayScore==null?[{code:state.code,text:state.essay.text,topic:state.essay.topic,count:state.grades?.length||0}]:[]
page('Ekspert kabineti',bar+(jobs.map((x,i)=>panel(`<h3>${esc(x.code)} · Esse</h3><p>${esc(x.topic)}</p>${act('Işni oçiş','grade('+i+')')}`)).join('')||info('Hozirça sizga biriktirilgan iş yöq.')))
window.grade=i=>{let x=jobs[i];page('Esse bahosi',bar+panel(`<h3>${esc(x.code)} · ${esc(x.topic)}</h3><pre>${esc(x.text)}</pre>`)+panel(form(`<label><input type="checkbox" name="conflict" required>Manfaatlar töqnaşuvi yöqligini tasdiqlayman</label>${criteria.map((c,j)=>`<div class="fields">${select('c'+j,c+' · '+maxima[j]+' ball',['0%','25%','50%','75%','100%'])}${input('r'+j,'Izoh')}</div>`).join('')}<h3 id="total"></h3>`,'Bahoni tasdiqlaş')),true)
const total=()=>maxima.reduce((a,m,j)=>a+m*$('#c'+j).selectedIndex/4,0)
const update=()=>$('#total').textContent='Jami '+total()+' / 20'
update();$('form').onchange=update;handle(d=>change('grade',{...d,code:x.code,total:total()}))}}
function practice(){return Array.from({length:25},(_,i)=>{let n=i+11,m=3+i%7;return {text:`Maşq ${i+1}. ${n} ta guruhda ${m} nafardan talaba bor. Jami neçta talaba bor?`,options:[n*m,n+m,n*m+1,n*m-m].sort(()=>Math.random()-.5),key:n*m}})}
async function exam(){
const test=state.essayDone
if(state.testDone)return page('Sinov yakunlandi',bar+info('Ikkala iş ham topşirildi. Natija kabinetda körsatiladi.')+btn('cabinet','Kabinet'))
const kind=test?'test':'essay',minutes=test?40:60,limit=state.code.startsWith('BA')?'300–400':'400–500'
let run=server?state.run:state[kind]
if(!run){page(test?'Tanaffus · Test':'Esse',panel(`<h3>${minutes} daqiqa</h3><p>${test?'25 ta hisoblaş maşqi. Rasmiy savol banki kiritilmagan.':'Uç mavzudan bittasini tanlang. '+limit+' söz yozing. Ism, OTM yoki telefonni kiritmang.'}</p><p>Taşqi internet, tayyor matn va generativ sun’iy intellektdan foydalaniş taqiqlanadi. Vaqt tugaşi bilan oxirgi saqlangan javob topşiriladi.</p>${act('Qoidalarni qabul qilib boşlaş','startRun()')}`),true)
window.startRun=async()=>{try{if(server)await api('start',{kind});else{state[kind]={end:Date.now()+minutes*60000,text:'',topic:topics[0],questions:test?practice():[],answers:{},flags:{}};save('state',state)}route()}catch(e){toast(e.message)}};return}
let idx=0,busy=false,finished=false,clock=Date.now()-(run.now||Date.now())
page(test?'Test':'Esse',`<div class="bar"><b id="clock"></b><small id="saved">Sinov davom etmoqda</small></div>`+panel(test?'<div class="row" id="nums"></div><hr><div id="question"></div>':select('topic','Mavzu',topics,run.topic)+`<label>Esse<textarea id="essay" style="min-height:320px">${esc(run.text)}</textarea></label><p id="count"></p>`)+`<div class="row">${act('Yakunlaş','finishAsk()')}${btn('cabinet','Kabinet','','light')}</div>`)
async function sync(done=false){if(finished)return;if(busy){if(done)setTimeout(()=>sync(true),300);return}
busy=true
try{if(server){const a=await api('answer',{kind,text:run.text,topic:run.topic,answers:run.answers,flags:run.flags,version:run.version,done});run.version=a.version;done=a.done}
else{if(done){state[kind+'Done']=true;if(test)state.testScore=run.questions.filter((q,i)=>q.options[run.answers[i]]===q.key).length}save('state',state)}
if($('#saved'))$('#saved').textContent='Saqlandi · '+now();if(done){finished=true;go('cabinet')}}catch(e){if($('#saved'))$('#saved').textContent='Saqlanmadi. '+e.message}finally{busy=false}}
if(test){window.question=i=>{idx=i;const q=run.questions[i];$('#nums').innerHTML=run.questions.map((_,j)=>act((run.flags[j]?'★ ':'')+(j+1)+(j===i?' •':''),'question('+j+')','small '+(j in run.answers?'':'light'))).join('');$('#question').innerHTML=`<h3>${esc(q.text)}</h3>${q.options.map((o,j)=>`<label><input type="radio" name="ans" onchange="answer(${j})" ${run.answers[i]===j?'checked':''}>${esc(o)}</label>`).join('')}<br><div class="row">${act(run.flags[i]?'Belgini olib taşlaş':'Belgilaş','flag()','light')}${i<24?act('Keyingi','question('+(i+1)+')'):''}</div><p>${Object.keys(run.answers).length} / 25</p>`};window.answer=j=>{run.answers[idx]=j;question(idx);sync()};window.flag=()=>{run.flags[idx]=!run.flags[idx];question(idx);sync()};question(0)}
else{let update=()=>{run.topic=$('#topic').value;run.text=$('#essay').value;$('#count').textContent=(run.text.match(/[\p{L}\p{N}]+(?:[‘’'ʻʼ-][\p{L}\p{N}]+)*/gu)||[]).length+' söz · Tavsiya '+limit};$('#topic').onchange=$('#essay').oninput=update;$('#essay').onblur=()=>sync();update()}
window.finishAsk=()=>modal('Işni topşirasizmi?',`<p>${test?25-Object.keys(run.answers).length+' ta javobsiz savol':$('#count').textContent}. Topşirilgan işni özgartirib bölmaydi.</p>${act('Ha, topşiriş','dialog.close();syncFinish()')}`)
window.syncFinish=()=>sync(true)
let tick=0
function count(){const t=Math.max(0,Math.ceil((run.end-Date.now()+clock)/1000));if(!$('#clock'))return;$('#clock').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');if(!t){dialog.close();sync(true)}else if(++tick%6===0)sync()}
window.timer=setInterval(count,1000);count()}
route()
