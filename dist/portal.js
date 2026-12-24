const warning=()=>season.official?'':info('Sinov muhiti. Bu ariza rasmiy tanlovga kirmaydi.')
const input=(name,title,v='',attrs='required minlength="2" maxlength="100"')=>`<label>${title}<input name="${name}" id="${name}" value="${esc(v)}" ${attrs}></label>`
const act=(t,js,c='')=>`<button type="button" class="btn ${c}" onclick="${js}">${t}</button>`
const form=(html,title)=>`<form>${html}<p class="error" role="alert" style="color:#ac2439;margin:14px 0"></p><button class="btn">${title}</button></form>`
const when=t=>new Date(t).toLocaleString('ru-RU',{timeZone:'Asia/Tashkent',dateStyle:'short',timeStyle:'short'})
const pick=(id,label,pairs,v)=>`<label>${label}<select id="${id}" name="${id}">${pairs.map(([k,t])=>`<option value="${k}" ${String(k)===String(v)?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`
function handle(fn){const f=$('main form');f.onsubmit=async e=>{e.preventDefault();const end=Motion.busy(e.submitter);f.querySelector('.error').textContent='';try{await fn(Object.fromEntries(new FormData(f)),f)}catch(err){f.querySelector('.error').textContent=err.message}finally{end()}}}
function go(k){if(location.hash==='#/'+k)route();else location.hash='/'+k}
let state={},draft={},phone,track
const regions='Toşkent şahri|Qoraqalpoğiston Respublikasi|Andijon|Buxoro|Farğona|Jizzax|Namangan|Navoiy|Qaşqadaryo|Samarqand|Sirdaryo|Surxondaryo|Toşkent viloyati|Xorazm'.split('|')
const files=['grades','proof','project'],closed=['Tasdiqlandi','Rad etildi']
async function portal(k,arg,v){
 try{
  if(k==='news'||k==='results')return await archive(k,arg,v)
  if(k==='staff'||k==='expert')return location.replace('/admin')
  if(codes.includes(arg))track=arg
  Motion.skeleton(pages[k])
  const [me,config]=await Promise.all([api('me'),api('config')])
  if(!Motion.current(v))return
  state=me;season={...season,...config}
  if(!state.role)return k==='apply'?welcome():k==='register'?register():login()
  if(k==='login'||k==='register')return go('cabinet')
  if(k==='contact')return contact()
  if(k==='apply'&&!closed.includes(state.status))return season.accept?application():page('Ariza topşiriş',info('Ariza qabuli hozir yopiq.')+btn('cabinet','Kabinet'),true)
  if(k==='receipt'&&state.code)return page('Tasdiqnoma',numberCard(true)+panel(`<h3>${esc(state.code)}</h3><p>2027/2028 · ${state.version}-versiya · ${when(state.time)} (Toşkent)</p>${summary(state.data)}${act('Çop etiş / PDF','print()')}`),true)
  if(k==='exam'&&state.status==='Tasdiqlandi')return exam()
  cabinet()
 }catch(e){if(!Motion.current(v))return;page('Ulaniş xatosi',info(esc(e.message))+act('Qayta uriniş','route()'))}
}
const consentText='Şaxsiy ma’lumotlarimga <a href="#/privacy">maxfiylik şartlari</a> asosida işlov berilişiga roziman'
const secretField=(name,title,auto)=>input(name,title,'',`required type="password" ${auto==='new-password'?'minlength="8"':''} maxlength="128" autocomplete="${auto}"`)
function welcome(){
 const open=season.accept
 page('Ariza topşiriş',panel(`<span class="pill">2027/2028</span><h3 style="margin-top:18px">${open?'Röyxatdan ötiş oçiq':'Qabul yopiq'}</h3><p>${open?'Röyxatdan öting, ma’lumotlaringizni kiriting va arizani yuboring.':'E’lonlarni yangiliklar bölimida kuzatib boring.'}${season.official?'':' Hozir sinov davri, rasmiy qabul 2027-yil aprelga rejalaştirilgan.'}</p><p>${qa[2][1]}</p><div class="row">${open?btn('register','Röyxatdan ötiş','edit'):''}${btn('login','Kiriş','user','light')}${btn('competition/'+(track||'BA'),'Talablar','','light')}</div>`),true)
}
// OneID slot: replace this message with a redirect once the integration agreement is signed.
function oneId(){modal('OneID orqali kiriş','<p>OneID bilan kiriş tez orada işga tuşadi. Hozirça e-poçta orqali röyxatdan öting.</p>'+act('Tuşunarli','dialog.close()'))}
const oneIdBox=()=>panel(`<h3>OneID</h3><p>Yagona identifikatsiya tizimi orqali kiriş <span class="pill">Tez orada</span></p>${act('OneID orqali kiriş','oneId()','light')}`)
function login(){
 page('Şaxsiy kabinet',warning()+panel(form(`<h3>Kiriş</h3>${input('email','E-poçta','','required type="email" autocomplete="username" maxlength="120"')}${secretField('password','Parol','current-password')}`,'Kiriş')+`<p>Hisobingiz yöqmi? <a href="#/register">Röyxatdan ötiş</a></p><p><small>Parolni unutdingizmi? Kotibiyat uni tiklab beradi.</small></p>${season.telegram?'<p><button type="button" onclick="phoneLogin()">Telegram kodi orqali kiriş</button></p>':''}`)+oneIdBox()+panel('<a href="/admin">Xodimlar uçun kiriş</a>'),true)
 handle(async d=>{await api('login',d);go('cabinet')})
}
function register(){
 if(!season.accept)return page('Röyxatdan ötiş',info('Röyxatdan ötiş hozir yopiq.')+btn('login','Kiriş'),true)
 page('Röyxatdan ötiş',warning()+panel(form(`<div class="fields">${input('surname','Familiya','','required minlength="2" maxlength="100" autocomplete="family-name"')}${input('name','Ism','','required minlength="2" maxlength="100" autocomplete="given-name"')}${input('email','E-poçta','','required type="email" autocomplete="username" maxlength="120"')}${input('phone','Telefon raqami','+998','required type="tel" autocomplete="tel" maxlength="20"')}${secretField('password','Parol · kamida 8 belgi','new-password')}${secretField('repeat','Parolni takrorlang','new-password')}</div><label><input type="checkbox" name="consent" required>${consentText}</label>`,'Röyxatdan ötiş')+'<p>Hisobingiz bormi? <a href="#/login">Kiriş</a></p>')+oneIdBox(),true)
 handle(async({repeat,...d})=>{if(repeat!==d.password)throw Error('Parollar mos kelmadi');await api('register',d);toast('Röyxatdan ötdingiz');go('apply')})
}
function changePassword(){
 page('Parolni özgartiriş',panel(form(secretField('current','Joriy parol','current-password')+secretField('password','Yangi parol · kamida 8 belgi','new-password'),'Saqlaş')),true)
 handle(async d=>{await api('password',d);toast('Parol yangilandi');route()})
}
function phoneLogin(){
 page('Telegram orqali kiriş',panel(form(`<p>Kod Telegram’dagi rasmiy «Verification Codes» çatiga keladi.</p>${input('phone','Telefon raqami','+998','required type="tel" autocomplete="tel" maxlength="20"')}`,'Kodni oliş')),true)
 handle(async d=>{phone=d.phone;verify(await api('otp',d))})
}
function verify(otp){
 page('Kodni tasdiqlaş',panel(form(`<p>${esc(phone)} · kod 5 daqiqa amal qiladi</p>${info(otp.demo?'Sinov kodi — '+esc(otp.code):'Kod Telegram’ga yuborildi. «Verification Codes» çatini oçing.')}${input('code','6 xonali kod','','required pattern="[0-9]{6}" inputmode="numeric" autocomplete="one-time-code" maxlength="6"')}`,'Kiriş')+'<p><button onclick="phoneLogin()">Raqamni özgartiriş yoki kodni qayta oliş</button></p>'),true)
 handle(async d=>{await api('verify',{...d,phone});go('cabinet')})
}
async function logout(){try{await api('logout',{});go('login')}catch(e){toast(e.message)}}
const bar=()=>`<div class="bar"><span class="pill">${season.official?'':'Sinov mavsumi · '}2027/2028</span><span class="row"><small>${esc(state.profile.email||state.profile.phone)}</small>${act('Çiqiş','logout()','light small')}</span></div>`
const labels={surname:'Familiya',name:'Ism',father:'Otasining ismi',email:'E-poçta',track:'Ta’lim bosqiçi',course:'Kurs',uni:'OTM',major:'Mutaxassislik',region:'Hudud',title:'Loyiha',category:'Yutuq toifasi',date:'Sana',award:'Natija',grades:'Transkript',proof:'Yutuq dalili',project:'Loyiha PDF'}
const fileName=x=>state.files?.[x]||draft.names?.[x]||'hujjat.pdf'
const shown=(k,x)=>k==='track'?esc(tracks[codes.indexOf(x)]):k==='region'?regions[x]:files.includes(k)?`<a href="/api/v1/file?id=${esc(x)}" download>${esc(fileName(x))}</a>`:esc(x)
const summary=d=>Object.entries(labels).filter(([k])=>d[k]).map(([k,t])=>`<p><b>${t}</b> · ${shown(k,d[k])}</p>`).join('')
function application(again){
 if(!again)draft={surname:state.profile.surname,name:state.profile.name,email:state.profile.email,...(state.draft||state.data||{}),names:{}}
 const d=draft,field=(k,attrs)=>input(k,labels[k],d[k],attrs),locked=!!state.code
 page('Elektron ariza',bar()+warning()+form(panel(`<h3>Şaxsiy ma’lumotlar</h3><div class="fields">${field('surname')}${field('name')}${field('father','maxlength=100 placeholder="Ixtiyoriy"')}${field('email','type=email maxlength=100 placeholder="Ixtiyoriy"')}</div><h3>Ta’lim ma’lumotlari</h3><div class="fields">${pick('track',labels.track,codes.map((c,i)=>[c,tracks[i]]),d.track||track)}${pick('course','Kurs',[[1,1],[2,2],[3,3]],d.course)}${field('uni','required minlength=2 maxlength=150 list=universities')}<datalist id="universities"><option>Toşkent xalqaro universiteti</option><option>Özbekiston Milliy universiteti</option><option>Samarqand davlat universiteti</option></datalist>${field('major')}${pick('region','Sinov hududi',regions.map((r,i)=>[i,r]),d.region)}</div><h3>Yutuqlar va loyiha</h3><div class="fields">${field('category')}${field('date','required type=date')}${field('award')}${field('title')}</div><p>Loyihada ism, telefon va OTM nomini yozmang. Loyiha ikki betgaça, har bir PDF 4 MB gaça. <a href="/Loyiha.txt" download>Şablonni oliş</a></p><div class="fields">${files.map(k=>`<label>${labels[k]}<input type="file" accept=".pdf,application/pdf" id="${k}"><small id="${k}Name">${d[k]?'✓ '+esc(fileName(d[k])):''}</small></label>`).join('')}</div><div class="row">${act('Qoralamani saqlaş','storeDraft(this)','light')}${btn('cabinet','Kabinet','','light')}</div>`),'Köribçiqiş').replace('Köribçiqiş','Körib çiqiş'))
 const course=()=>{const ma=$('#track').value==='MA';[...$('#course').options].forEach(o=>o.disabled=ma&&o.value!=='1');if(ma)$('#course').value='1'}
 course();$('#track').onchange=course
 if(locked)$('#track').disabled=true
 for(const k of files)$('#'+k).onchange=()=>uploadFile(k)
 handle(async()=>{gather();if(uploading)throw Error('Fayl yuklanişini kuting.');if(files.some(k=>!draft[k]))throw Error('Uçala PDF faylni ham yuklang.');review()})
}
let uploading=0
async function uploadFile(k){
 const el=$('#'+k),note=$('#'+k+'Name'),file=el.files[0]
 if(!file)return
 const end=Motion.busy();uploading++
 note.textContent='Yuklanmoqda…'
 try{
  if(file.size>4194304||await file.slice(0,5).text()!=='%PDF-')throw Error('4 MB gaça PDF fayl tanlang.')
  const r=await fetch(`/api/v1/file?kind=${k}&name=${encodeURIComponent(file.name)}`,{method:'POST',headers:{'Content-Type':'application/octet-stream','X-Portal':'1'},body:file})
  const j=await r.json().catch(()=>({error:'Fayl yuklanmadi'}))
  if(!r.ok)throw Error(uzText(j.error))
  draft[k]=j.id;draft.names[j.id]=j.name;note.textContent='✓ '+j.name
 }catch(e){note.textContent=e.message+(draft[k]?' Avvalgi fayl saqlanib qoldi.':'')}
 finally{el.value='';uploading--;end()}
}
function gather(){for(const [k,v] of new FormData($('main form')))if(labels[k]&&typeof v==='string')draft[k]=v;draft.track=$('#track').value}
const payload=()=>Object.fromEntries(Object.keys(labels).map(k=>[k,String(draft[k]??'')]))
async function storeDraft(button){const end=Motion.busy(button);try{gather();await api('draft',payload());toast('Qoralama saqlandi')}catch(e){toast(e.message)}finally{end()}}
function review(){
 page('Arizani tekşiring',warning()+panel(summary(draft)+act('Tahrirlaş','application(true)','light'))+panel(form([season.official?'Tanlov nizomi bilan tanişdim':'Nizom loyihasi bilan tanişdim','Ma’lumotlar töğriligini tasdiqlayman','Şaxsiy ma’lumotlarimga işlov berişga roziman','Ismim e’lon qilinişiga roziman (ixtiyoriy)'].map((x,i)=>`<label><input name="ok${i}" type="checkbox" ${i<3?'required':''}>${x}</label>`).join(''),'Arizani yuboriş')),true);scrollTo(0,0)
 handle(async consents=>{await api('submit',{data:payload(),consents,version:state.version||0});toast('Ariza qabul qilindi.');go('cabinet')})
}
function cabinet(){
 const s=state,edit=!closed.includes(s.status)&&season.accept
 page('Mening arizam',bar()+numberCard(false)+panel(`<div class="bar"><h3>${esc(s.code||'Elektron ariza')}</h3><span class="pill">${esc(uzText(s.status)||(s.draft?'Qoralama':'Boşlanmagan'))}</span></div><p>${s.data?esc(s.data.uni)+' · '+tracks[codes.indexOf(s.data.track)]+' · '+esc(s.data.course)+'-kurs':'Ariza hali yuborilmagan.'}</p>${s.reason?info(esc(s.reason)):''}<div class="row">${edit?btn('apply',s.code?'Tahrirlaş':s.draft?'Davom ettiriş':'Arizani boşlaş','edit'):''}${s.status==='Tasdiqlandi'&&!s.testDone?btn('exam','Hududiy sinov','book'):''}${s.code?btn('receipt','Tasdiqnoma','doc','light'):''}${s.profile.email?act('Parolni özgartiriş','changePassword()','light'):''}</div>`)
 +panel(`<h3>Bildirişnomalar va ballar</h3><p>${s.code?when(s.time)+' · '+s.version+'-versiya saqlandi.':'Hali xabar yöq.'}</p><p>${s.essayDone?'Esse topşirildi. ':''}${s.testDone?'Test yakunlandi. ':''}${s.score!=null?'Hududiy natija — '+s.score+' / 45':''}</p>${s.score!=null&&!s.appeal?act('Apellyatsiya beriş','appeal()'):''}${s.appeal?info('Apellyatsiya · '+esc(s.decision||'Körib çiqilmoqda')):''}<p>Himoya va suhbat sanasi belgilanmagan.</p><div class="row">${btn('contact','Yordam','','light')}${btn('competition','Mezonlar','','light')}</div>`)
 +(s.tickets?.length?panel('<h3>Murojaatlarim</h3>'+s.tickets.map(t=>`<p><b>${esc(uzText(t.type))}</b> · ${when(t.time)}<br>${esc(t.body)}</p>${info(esc(t.reply||'Javob kutilmoqda'))}`).join('')):'')+steps)
}
function contact(){
 page('Aloqa',warning()+panel(form(`<h3>Kotibiyatga murojaat</h3><p>Javob şaxsiy kabinetingizda körinadi.</p>${select('type','Mavzu',['Texnik yordam','Ariza','Rozilikni qaytarish','Boshqa'])}<label>Xabar<textarea name="body" minlength="10" maxlength="2000" required></textarea></label>`,'Yuboriş')),true)
 handle(async d=>{await api('contact',d);page('Aloqa',info('Murojaat yuborildi. Javobni kabinetda köring.')+btn('cabinet','Kabinet'),true)})
}
async function archive(k,arg,v){
 Motion.skeleton(pages[k])
 const data=k==='news'?(await publicInfo()).posts:await api('results')
 if(!Motion.current(v))return
 if(k==='news'){
  const x=data.find(p=>p.id===arg)
  if(x)return page(esc(x.title),panel(`<small>${when(x.time)}</small><pre>${esc(x.body)}</pre>${btn('news','Yangiliklar')}`),true)
  page('Yangiliklar',input('search','Arxivdan izlaş','','type=search')+'<section id="list"></section>')
  const refresh=()=>$('#list').innerHTML=data.map(x=>(x.title+x.body).toLowerCase().includes($('#search').value.toLowerCase())?panel(`<small>${when(x.time)}</small><h3><a href="#/news/${x.id}">${esc(x.title)}</a></h3>`):'').join('')||info(data.length?'Heç narsa topilmadi.':'Hozirça rasmiy e’lonlar yöq. '+(season.official?'':plan))
  $('#search').oninput=refresh;return refresh()
 }
 page('Tanlov natijalari',panel(`<div class="fields">${select('level','Ta’lim bosqiçi',['Barçasi',...tracks])}${input('lookup','Ariza kodi','','placeholder="BA-27-XXXXXXXXXX" type=search')}</div><section id="list" aria-live="polite"></section>`))
 const refresh=()=>{
  const rows=data.filter(x=>x.code.includes($('#lookup').value.trim().toUpperCase())&&(!$('#level').selectedIndex||x.code.startsWith(codes[$('#level').selectedIndex-1])))
  $('#list').innerHTML=rows.length?info((season.official?'':'Sinov natijalari · ')+'Hududiy bosqiç, 45 balldan')+rows.slice(0,200).map(x=>`<p><b>${esc(x.code)}</b> · ${esc(x.score)} ball · ${when(x.time)}</p>`).join('')+(rows.length>200?`<p>Yana ${rows.length-200} ta natija bor. Kod böyiça izlang.</p>`:'')+`<a download="natijalar.csv" href="data:text/csv;charset=utf-8,${encodeURIComponent('Kod,Ball\n'+rows.map(x=>x.code+','+x.score).join('\n'))}">CSV yuklaş</a>`:info(data.length?'Mos natija topilmadi.':'Uşbu mavsum natijalari hali e’lon qilinmagan.')
 }
 $('#level').onchange=$('#lookup').oninput=refresh;refresh()
}
function appeal(){page('Apellyatsiya',panel(form('<label>Qaysi mezon böyiça e’tirozingiz bor?<textarea required minlength="10" maxlength="3000" name="text"></textarea></label>','Murojaatni yuboriş')),true);handle(async d=>{await api('appeal',d);route()})}
async function exam(){
 const test=state.essayDone
 if(state.testDone)return page('Sinov yakunlandi',bar()+info('Ikkala iş ham topşirildi. Natija kabinetda körsatiladi.')+btn('cabinet','Kabinet'))
 const kind=test?'test':'essay',minutes=test?40:60,limit=state.code.startsWith('BA')?'300–400':'400–500',run=state.run
 if(!run){
  page(test?'Tanaffus · Test':'Esse',panel(`<h3>${minutes} daqiqa</h3><p>${test?'25 ta savol, har töğri javob uçun 1 ball.':'Uç mavzudan bittasini tanlang. '+limit+' söz yozing. Ism, OTM yoki telefonni kiritmang.'}</p><p>Taşqi internet, tayyor matn va generativ sun’iy intellektdan foydalaniş taqiqlanadi. Vaqt tugaşi bilan oxirgi saqlangan javob topşiriladi.</p>${season.exam?act('Qoidalarni qabul qilib boşlaş','startRun()'):info('Hududiy sinov hozir yopiq.')}`),true)
  window.startRun=async()=>{try{await api('start',{kind});route()}catch(e){toast(e.message)}}
  return
 }
 let idx=0,busy=false,finished=false,dirty=false
 const clock=Date.now()-run.now
 page(test?'Test':'Esse',`<div class="bar"><b id="clock"></b><small id="saved">Sinov davom etmoqda</small></div>`+panel(test?'<div class="row" id="nums"></div><hr><div id="question"></div>':select('topic','Mavzu',run.topics,run.topic)+`<label>Esse<textarea id="essay" maxlength="30000" style="min-height:320px">${esc(run.text)}</textarea></label><p id="count"></p>`)+`<div class="row">${act('Yakunlaş','finishAsk()')}${btn('cabinet','Kabinet','','light')}</div>`)
 async function sync(done=false){
  if(finished||!done&&!dirty)return
  if(busy){if(done)setTimeout(()=>sync(true),300);return}
  busy=true;dirty=false
  try{
   const a=await api('answer',{kind,text:run.text,topic:run.topic,answers:run.answers,flags:run.flags,version:run.version,done})
   run.version=a.version
   if($('#saved'))$('#saved').textContent='Saqlandi · '+when(Date.now())
   if(a.done){finished=true;clearInterval(window.timer);go(test?'cabinet':'exam')}
  }catch(e){dirty=true;if($('#saved'))$('#saved').textContent='Saqlanmadi. '+e.message}
  finally{busy=false}
 }
 if(test){
  window.question=i=>{idx=i;const q=run.questions[i];$('#nums').innerHTML=run.questions.map((_,j)=>act((run.flags[j]?'★ ':'')+(j+1)+(j===i?' •':''),'question('+j+')','small '+(j in run.answers?'':'light'))).join('');$('#question').innerHTML=`<h3>${esc(uzText(q.text))}</h3>${q.options.map((o,j)=>`<label><input type="radio" name="ans" onchange="answer(${j})" ${run.answers[i]===j?'checked':''}>${esc(uzText(o))}</label>`).join('')}<br><div class="row">${act(run.flags[i]?'Belgini olib taşlaş':'Belgilaş','flag()','light')}${i<run.questions.length-1?act('Keyingi','question('+(i+1)+')'):''}</div><p>${Object.keys(run.answers).length} / ${run.questions.length}</p>`}
  window.answer=j=>{run.answers[idx]=j;dirty=true;question(idx);sync()};window.flag=()=>{run.flags[idx]=!run.flags[idx];dirty=true;question(idx);sync()};question(0)
 }else{
  const count=()=>$('#count').textContent=(run.text.match(/[\p{L}\p{N}]+(?:[‘’'ʻʼ-][\p{L}\p{N}]+)*/gu)||[]).length+' söz · Tavsiya '+limit
  $('#topic').onchange=$('#essay').oninput=()=>{run.topic=$('#topic').value;run.text=$('#essay').value;dirty=true;count()};$('#essay').onblur=()=>sync();count()
 }
 window.finishAsk=()=>modal('Işni topşirasizmi?',`<p>${test?run.questions.length-Object.keys(run.answers).length+' ta javobsiz savol':$('#count').textContent}. Topşirilgan işni özgartirib bölmaydi.</p>${act('Ha, topşiriş','dialog.close();syncFinish()')}`)
 window.syncFinish=()=>sync(true)
 let tick=0
 function count(){const t=Math.max(0,Math.ceil((run.end-Date.now()+clock)/1000));if(!$('#clock'))return;$('#clock').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');if(!t){dialog.close();if(tick++%5===0)sync(true)}else if(++tick%8===0)sync()}
 window.timer=setInterval(count,1000);count()
}
route()
