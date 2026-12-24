const uzText=v=>String(v??'').replace(/O[‘’ʻʼ']/g,'Ö').replace(/o[‘’ʻʼ']/g,'ö').replace(/G[‘’ʻʼ']/g,'Ğ').replace(/g[‘’ʻʼ']/g,'ğ').replaceAll('Sh','Ş').replaceAll('sh','ş').replaceAll('Ch','Ç').replaceAll('ch','ç')
const $=s=>document.querySelector(s),main=$('main'),dlg=$('dialog')
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const date=t=>t?new Date(t).toLocaleString('ru-RU',{timeZone:'Asia/Tashkent',dateStyle:'short',timeStyle:'short'}):'—'
const brand='<a class="logo" href="/"><img src="/logo.svg" alt="">Yangi Özbekiston<br>partiyasi</a>'
const title={home:'Umumiy köriniş',applications:'Arizalar',messages:'Murojaatlar',news:'Yangiliklar',reports:'Hisobotlar',grading:'Esse baholaş',results:'Natijalar',questions:'Savollar banki',users:'Xodimlar',sessions:'Sessiyalar',audit:'Amallar jurnali',settings:'Sozlamalar',profile:'Profil'}
const paths={home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',applications:'M5 3h10l4 4v14H5zM9 10h6M9 14h6M9 18h4',messages:'M3 4h18v13H9l-6 4zM7 9h10M7 13h6',news:'M4 3h16v18H4zM8 7h8M8 11h3v5H8zM14 11h2M14 16h2',reports:'M4 20V9M11 20V4M18 20v-7',users:'M15 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21v-2q0-5 8-5t8 5v2M19 6v5m-2-2.5h5',grading:'M12 4H5q-2 0-2 2v13q0 2 2 2h13q2 0 2-2v-7M10 17l-4 1 1-4L18 3q1.5-1.5 3 0t0 3z',results:'M7 3h10v7a5 5 0 0 1-10 0zM7 5H2q0 7 5 7M17 5h5q0 7-5 7M12 15v6M7 21h10',questions:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',sessions:'M2 4h20v13H2zM12 17v4M8 21h8',audit:'M3 12a9 9 0 1 0 3-7L3 8M3 3v5h5M12 6v6l4 2',settings:'M3 6h7m4 0h7M3 12h12m4 0h2M3 18h2m4 0h12M10 4v4h4V4zM15 10v4h4v-4zM5 16v4h4v-4z',logout:'M10 3H3v18h7M8 12h13m-5-5 5 5-5 5',menu:'M3 6h18M3 12h18M3 18h18'}
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]||paths.users}"/></svg>`
const B=(label,cmd,style='light')=>`<button type="button" class="btn small ${style}" data-cmd="${esc(cmd)}">${label}</button>`
const field=(key,label,value='',attrs='required')=>`<label>${label}<input name="${key}" value="${esc(value)}" ${attrs}></label>`
const area=(k,t,v='',attr='required maxlength="500"')=>`<label>${t}<textarea name="${k}" ${attr}>${esc(v)}</textarea></label>`
const check=(k,l,yes)=>`<label class="check"><input type="checkbox" name="${k}" ${yes?'checked':''}>${l}</label>`
const region='Toşkent şahri|Qoraqalpoğiston Respublikasi|Andijon|Buxoro|Farğona|Jizzax|Namangan|Navoiy|Qaşqadaryo|Samarqand|Sirdaryo|Surxondaryo|Toşkent viloyati|Xorazm'.split('|')
const box=x=>'<section class="box">'+x+'</section>'
const tag=x=>`<span class="tag ${['Faol','Tasdiqlandi','Çop etilgan','Yopilgan'].includes(x)?'good':['Rad etildi','Bloklangan'].includes(x)?'bad':''}">${esc(uzText(x))}</span>`
const table=(heads,rows)=>rows.length?`<div class="list"><table><thead><tr>${heads.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map((x,i)=>`<td data-key="${heads[i]}"><span>${x}</span></td>`).join('')+'</tr>').join('')}</tbody></table></div>`:'<div class="empty">Hozirça yozuvlar yöq</div>'
let data={},tab='home',tm,activation,filtered=[]
const root=()=>data.me?.role==='super'
const role=x=>x==='super'?'Super Admin':'Admin'
const show=(k)=>root()||['home','profile'].includes(k)||data.me.rights.includes(k)
const rights=['applications','messages','news','reports','grading','results'],levels=['BA','MA'],sections=['Huquqiy','Ustav','Dastur','Islohotlar']
const criteria=[['Muammo',4],['Dalillar',6],['Taklif',6],['Bayon',4]]
const dataLabels={surname:'Familiya',name:'Ism',father:'Otasining ismi',email:'E-poçta',uni:'OTM',major:'Mutaxassislik',title:'Loyiha',category:'Yutuq toifasi',date:'Sana',award:'Natija'},fileLabels={grades:'Transkript',proof:'Yutuq dalili',project:'Loyiha PDF'}
const toast=t=>{clearTimeout(tm);$('#toast').textContent=t;tm=setTimeout(()=>$('#toast').textContent='',4000)}
async function request(action,body={}){
 const r=await fetch('/api/control'+(action==='status'?'?action=status':''),action==='status'?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json','X-Control':'1'},body:JSON.stringify({...body,rev:data.rev,action})})
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Server javob bermadi. Qayta urinib köring.')
 const out=await r.json()
 if(!r.ok){if(r.status===401&&data.me){data={};dlg.close();auth(false)}throw Error(uzText(out.error))}
 return out
}
function modal(t,body){dlg.innerHTML=`<div class="bar"><h3>${t}</h3><button aria-label="Yopiş" data-cmd="close" style="font-size:28px">×</button></div>${body}`;if(!dlg.open)dlg.showModal()}
function form(action,body,label,id=''){return `<form data-action="${action}" data-id="${id}">${body}<p class="alert" role="alert"></p><button class="btn">${label}</button></form>`}
const pass='required type="password" minlength="12" maxlength="128" autocomplete="new-password"'
const login=field('login','Login','','required minlength="3" maxlength="32" placeholder="Login" autocomplete="username" autocapitalize="none"')
function auth(reg=false){
 const isRoot=location.pathname.includes('super')||data.setup
 if(!reg)activation=null
 const user=data.setup?'superadmin':(activation?.login||'')
 const description=reg?'Keyingi kirişlar uçun kamida 12 belgili parol tanlang.':data.setup?'Birinçi kirişda Vercel sozlamalaridagi STIPENDIYA_SETUP qiymatini parol sifatida kiriting.':'Login va parolingizni kiriting.'
 const inputs=field('login','Login',user,'required autocomplete=username autocapitalize=none '+(reg||data.setup?'readonly':''))+field('password',reg?'Yangi parol':'Parol','',reg?pass:pass.replace('new-password','current-password'))+(reg?field('repeat','Parolni takrorlang','',pass):'')+'<label class="check"><input type="checkbox" id="visiblePass">Parolni körsatiş</label>'
 main.innerHTML=`<div class="entry"><section class="brand">${brand}<small>2027 / 2028</small><h1>${isRoot?'Super Admin':'Admin'}<br>paneli</h1><p>${isRoot?'Xodimlar, kiriş huquqlari va platforma sozlamalari.':'Arizalarni körib çiqing, murojaatlarga javob bering va yangiliklar tayyorlang.'}</p></section><section class="auth"><a href="/">Boş sahifa</a><h2>${reg?'Yangi parol yaratiş':'Kiriş'}</h2><p>${description}</p>${form(reg?'register':'login',inputs,reg?'Saqlaş va kiriş':'Kiriş')}${reg?B('Orqaga','login'):data.setup?'<a href="https://vercel.com/rxp1/stipendiya/settings/environment-variables" target="_blank" rel="noopener">Vercel sozlamalari</a>':'<small>Yangi xodimlar birinçi kirişda taklif kodini parol örniga kiritadi.</small>'}</section></div>`
 $('#visiblePass').onchange=e=>document.querySelectorAll('.auth input[name=password],.auth input[name=repeat]').forEach(x=>x.type=e.target.checked?'text':'password')
}
async function refresh(button){
 const end=Motion.busy(button)
 try{data=await request('status');if(!data.me)return auth(false);render()}
 catch(e){main.innerHTML=box('<p>'+esc(e.message)+'</p>'+B('Qayta uriniş','refresh'))}
 finally{end()}
}
function render(){
 if(!show(tab))tab='home'
 const me=data.me
 history.replaceState({},'',root()?'/super-admin':'/admin')
 main.innerHTML=`<div class="shell"><aside class="side">${brand}<small>${role(me.role).toUpperCase()}</small>${Object.keys(title).filter(show).map(k=>`<button class="${tab===k?'active':''}" data-cmd="tab:${k}">${icon(k)}${title[k]}</button>`).join('')}<button class="end" data-cmd="logout">${icon('logout')}Çiqiş</button></aside><div class="content"><div class="bar top"><button class="phone" aria-label="Menyu" data-cmd="menu">${icon('menu')}</button><b>${data.config.official?'Rasmiy':'Sinov'} mavsumi · 2027/28</b><div class="row">${tag(role(me.role))}<button data-cmd="tab:profile">${esc(me.login)}</button>${B('Yangilaş','refresh')}</div></div><div class="inside"><h2>${title[tab]}</h2><p>Toşkent vaqti · ${date(Date.now())}</p><div id="incoming" role="status"></div><div id="view"></div></div></div></div>`
 const {stats:s,config:c,apps,tickets,posts,users}=data
 let html=''
 if(['home','reports'].includes(tab)){
 html=`<div class="stats">${[['Jami arizalar',s.apps,'applications'],['Tekşiruvda',s.waiting,'audit'],['Tasdiqlangan',s.approved,'users'],['Oçiq murojaatlar',s.tickets,'messages']].map(([l,n,i])=>`<div class="stat"><div class="bar"><span>${l}</span>${icon(i)}</div><b>${n}</b></div>`).join('')}</div>`
 html+='<div class="grid">'+box('<h3>Ta’lim bosqiçlari</h3><br>'+[['Bakalavriat',s.ba],['Magistratura',s.apps-s.ba]].map(([k,n])=>`<div class="bar">${k}<b>${n}</b></div><div class="progress"><div style="width:${100*n/(s.apps||1)}%"></div></div>`).join(''))+box('<h3>Ariza qabuli</h3><p>'+tag(c.accept&&(!c.deadline||Date.parse(c.deadline)>Date.now())?'Faol':'Yopilgan')+'</p><p>'+(c.deadline?'Muddat · '+date(c.deadline):'Muddat belgilanmagan')+'</p>'+(root()?B('Sozlamalar','tab:settings'):'')+(tab==='reports'?B('Hisobot CSV','stats'):'') )+'</div>'
 if(show('applications'))html+=box('<div class="bar"><h3>Oxirgi arizalar</h3>'+B('Barçasi','tab:applications')+'</div>'+rows(apps.slice(0,5)))
 if(tab==='reports'&&show('applications'))html+=box('<h3>Hududlar böyiça</h3>'+table(['Hudud','BA','MA'],region.map((r,i)=>[r,...['BA','MA'].map(t=>apps.filter(a=>a.region===i&&a.track===t).length)])))
 }
 if(tab==='applications')html=box('<div class="bar"><h3>Arizalar röyxati</h3>'+(show('reports')?B('CSV yuklaş','export'):'')+'</div><div class="fields">'+field('query','Raqam, kod yoki hudud','','type=search')+select('track','Yönaliş',['BA','MA'])+select('status','Holat',['Tekshiruvda','Tasdiqlandi','Tuzatish kerak','Rad etildi'])+'</div><div id="results"></div>')
 if(tab==='messages')html=box(table(['Mavzu','Yuborilgan','Holati','Amal'],tickets.map(x=>[esc(uzText(x.type))+'<br><small>'+esc(x.body.slice(0,80))+'</small>',date(x.time),tag(x.reply?'Yopilgan':'Oçiq'),B(x.reply?'Köriş':'Javob yoziş','reply:'+x.id)])))
 if(tab==='news')html=box('<div class="bar"><h3>Tahririyat</h3>'+B('Yangi e’lon','post','')+'</div><p>Qoralamani muallifdan boşqa Super Admin tasdiqlaydi.</p>'+table(['Sarlavha','Sana','Holat','Amal'],posts.map(p=>[esc(p.title),date(p.time),tag(p.live?'Çop etilgan':'Qoralama'),B('Oçiş','post:'+p.id)])))
 if(tab==='grading')html=box('<p>Esselar ism-familiyasiz körsatiladi. Har bir esseni kamida uç ekspert baholaydi, farq katta bölsa beş ekspert.</p>'+table(['Ariza kodi','Baholar','Amal'],data.essays.map(x=>[esc(x.code),x.marks+' ta',B('Baholaş','essay:'+x.id)])))
 if(tab==='results')html=box('<div class="bar"><h3>Hududiy natijalar</h3><div class="row">'+B('Tayyorlarini taklif qiliş','propose','')+B('Takliflarni tasdiqlaş','confirm','')+'</div></div><p>Bir mas’ul taklif qiladi, boşqasi tasdiqlaydi. Şundan keyin natija saytda çiqadi.</p>'+table(['Ariza kodi','Esse / 20','Test / 25','Jami / 45','Holat'],data.results.map(x=>[esc(x.code),x.essay??x.marks+' ta baho',x.test??'—',x.total??'—',tag(x.confirmed?'Çop etilgan':x.author?'Tasdiq kutilmoqda':x.total!==null?'Tayyor':'Kutilmoqda')])))+box('<h3>Apellyatsiyalar</h3>'+table(['Ariza kodi','Sana','Holat','Amal'],data.appeals.map(x=>[esc(x.code),date(x.time),tag(x.decision?'Yopilgan':'Oçiq'),B('Oçiş','appeal:'+x.id)])))
 if(tab==='questions')html=box('<h3>Test savollari</h3>'+table(['Bölim','Bazada','Testga kerak','Amal'],data.bank.map((b,i)=>[sections[i],b.have+' ta',b.need+' ta',b.have?B('Töliq öçiriş','clearQuestions:'+i,'danger'):'']))+'<p>'+(data.bank.every(b=>b.have>=b.need)?'Bank yetarli. Test şu savollardan tuziladi.':'Bank tölmaguniça sinov rejimida maşq savollari çiqadi, rasmiy rejimda test boşlanmaydi.')+'</p>')+box('<h3>Savol qöşiş</h3><p>Birinçi qatorda savol, keyin tört javob. Töğri javob oldiga * qöying. Savollar orasida bitta böş qator qoldiring.</p>'+form('questions','<label>Bölim<select name="section">'+sections.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select></label>'+area('text','Savollar','','required rows="12" maxlength="60000" placeholder="Savol matni?&#10;Javob A&#10;*Töğri javob&#10;Javob C&#10;Javob D"'),'Qöşiş'))+box('<h3>Esse mavzulari</h3>'+form('topics',area('text','Har qatorda bitta, jami 3 ta mavzu',data.topics.join('\n'),'required rows="4" maxlength="900"'),'Saqlaş'))
 if(tab==='users')html=box('<div class="bar"><h3>Xodimlar va ruxsatlar</h3>'+B('Xodim qöşiş','invite','')+'</div>'+table(['Login','Rol','Holat','Oxirgi kiriş','Amal'],users.map(u=>[esc(u.login),role(u.role),tag(!u.active?'Bloklangan':u.ready?'Faol':'Taklif tayyor'),date(u.last),u.id===me.id?'Siz':B('Boşqariş','access:'+u.id)])))+box('<h3>Talabgor parolini tiklaş</h3><p>Avval murojaat qilgan şaxs hisob egasi ekanini tekşiring. Eski parol bekor böladi.</p>'+form('studentReset',field('email','Talabgor e-poçtasi','','required type=email'),'Yangi parol yaratiş'))
 if(tab==='sessions')html=box(table(['Xodim','Tugaş vaqti','Amal'],data.sessions.map(s=>[esc(users.find(u=>u.id===s.user)?.login),date(s.end),s.current?'Joriy sessiya':B('Tugatiş','revoke:'+s.id)])))
 if(tab==='audit')html=box(field('query','Jurnal böyiça qidiruv','','type=search')+'<div id="results"></div>')
 if(tab==='settings')html=box(form('settings',area('notice','Boş sahifadagi xabar',c.notice,'maxlength=250')+field('email','Aloqa uçun email',c.email,'type=email')+field('deadline','Ariza qabuli tugaşi · Toşkent',c.deadline?.slice(0,16),'type=datetime-local')+check('accept','Arizalarni qabul qiliş',c.accept)+check('exam','Hududiy sinovni (esse va test) oçiş',c.exam!==false)+check('official','Rasmiy mavsum',c.official)+'<p>Rasmiy mavsumda sinov raqamlari (+99800…) yopiladi, saytdagi «sinov» yozuvlari olinadi. Yoqişdan oldin nizom, maxfiylik şartlari va savollar banki tasdiqlangan bölsin.</p>','Saqlaş'))+(c.official?'':box('<h3>Sinov ma’lumotlarini tozalaş</h3><p>Barça talabgorlar, arizalar, fayllar, ballar va murojaatlar butunlay öçiriladi. Xodimlar, yangiliklar va savollar banki qoladi. Rasmiy mavsumni yoqişdan oldin şart.</p>'+form('wipe',field('word','Tasdiqlaş uçun TOZALASH deb yozing','','required autocomplete=off'),'Tozalaş')))
 if(tab==='profile')html=box('<h3>'+esc(me.login)+' · '+role(me.role)+'</h3><p>Login va parol orqali kiriş</p>'+form('profile',field('current','Joriy parol','',pass.replace('new-password','current-password'))+field('password','Yangi parol · kamida 12 belgi','',pass),'Parolni yangilaş'))
 $('#view').innerHTML=html
 if($('#results')){filter();$('#view').oninput=filter}
}
function select(k,t,values){return `<label>${t}<select name="${k}"><option value="">Barçasi</option>${values.map(x=>'<option value="'+esc(x)+'">'+esc(uzText(x))+'</option>').join('')}</select></label>`}
function rows(xs){return table(['Ariza kodi','Hudud','Sana','Holat','Amal'],xs.map(a=>[`<b class="ticketNo">${esc(a.number)}</b><br><small>${esc(a.code)}</small>`,region[a.region],date(a.time),tag(a.status),B('Oçiş','review:'+a.id)]))}
function filter(){
 const v=k=>$('[name='+k+']')?.value.toLowerCase()||'',q=uzText(v('query'))
 if(tab==='audit')return $('#results').innerHTML=table(['Vaqt','Xodim','Amal','Obyekt'],data.audit.filter(x=>uzText(JSON.stringify(x).toLowerCase()).includes(q)).map(x=>[date(x.time),esc(x.who),esc(uzText(x.action)),esc(x.action==='Murojaat yopildi'?uzText(x.target):x.target)]))
 filtered=data.apps.filter(a=>(a.code+' '+a.number+' '+a.number.replace('-','')+' '+region[a.region]).toLowerCase().includes(q)&&(!v('track')||v('track')===a.track.toLowerCase())&&(!v('status')||v('status')===a.status.toLowerCase()))
 $('#results').innerHTML=rows(filtered)
}
function csv(arr){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+arr.map(row=>row.join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='Stipendiya.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}

document.addEventListener('click',async e=>{
 const cmd=e.target.closest('[data-cmd]')?.dataset.cmd
 if(!cmd)return
 const [k,id]=cmd.split(':'),get=key=>data[key].find(x=>x.id===id)
 if(k==='close')return dlg.close()
 if(k==='menu')return $('.side').classList.toggle('visible')
 if(k==='tab'){tab=id;render();scrollTo(0,0);return}
 if(k==='refresh')return refresh(e.target.closest('button'))
 if(k==='latest'){tab='applications';return refresh(e.target.closest('button'))}
 if(k==='login'||k==='register')return auth(k==='register')
 if(k==='logout'){const end=Motion.busy(e.target.closest('button'));try{await request('logout');location.replace('/admin')}catch(e){toast(e.message)}finally{end()}return}
 if(k==='stats')return csv([['Jami','BA','MA','Tasdiqlangan','Kutilmoqda'],[data.stats.apps,data.stats.ba,data.stats.apps-data.stats.ba,data.stats.approved,data.stats.waiting]])
 if(k==='export')return csv([['Raqam','Kod','Hudud','Kurs','Holat','Sana'],...filtered.map(a=>[a.number,a.code,region[a.region],a.course,uzText(a.status),date(a.time)])])
 if(k==='review'){
 const a=get('apps'),end=Motion.busy(e.target.closest('button'))
 try{
 const x=await request('detail',{id})
 modal('Ariza № '+esc(a.number),`<p>${esc(a.code)} · ${a.track} · ${esc(a.course)}-kurs · ${region[a.region]}</p><p>Versiya ${a.version} · ${date(a.time)} · ${esc(x.contact.phone)}${x.contact.email?' · '+esc(x.contact.email):''}</p><hr>${Object.entries(dataLabels).filter(([f])=>x.data[f]).map(([f,l])=>'<p><b>'+l+'</b> · '+esc(x.data[f])+'</p>').join('')}<div class="row">${Object.entries(fileLabels).map(([f,l])=>`<a class="btn small light" href="/api/control?action=file&id=${esc(x.data[f])}" download title="${esc(x.files[x.data[f]])}">${l}</a>`).join('')}</div><p>Ismni e’lon qilişga rozilik: ${x.publicName?'bor':'yöq'}</p><hr>${x.history.map(h=>'<p>'+date(h.time)+' · '+esc(uzText(h.status))+' '+esc(h.reason)+'</p>').join('')}${a.status==='Tekshiruvda'?form('moderate','<label>Qaror<select name="status"><option>Tasdiqlandi</option><option value="Tuzatish kerak">Tuzatiş kerak</option><option>Rad etildi</option></select></label>'+area('reason','Izoh · qaytariş yoki rad etişda majburiy','','maxlength=500'),'Qarorni tasdiqlaş',id):''}`)
 }catch(err){toast(err.message)}finally{end()}
 }
 if(k==='essay'){
  const end=Motion.busy(e.target.closest('button'))
  try{const x=await request('essay',{id});modal('Esse · '+esc(x.code),'<p><b>'+esc(uzText(x.topic))+'</b></p><pre>'+esc(x.text||'(böş)')+'</pre><hr>'+form('mark',criteria.map(([n,m],i)=>'<label>'+n+' · '+m+' ball<select name="c'+i+'">'+[0,25,50,75,100].map(p=>'<option value="'+p+'">'+p+'% · '+m*p/100+'</option>').join('')+'</select></label>'+field('r'+i,'Izoh','','required minlength=2 maxlength=300')).join('')+check('conflict','Manfaatlar töqnaşuvi yöqligini tasdiqlayman',false),'Bahoni saqlaş',id))}
  catch(err){toast(err.message)}finally{end()}
 }
 if(k==='appeal'){const x=get('appeals');modal('Apellyatsiya · '+esc(x.code),'<p>'+esc(x.body)+'</p>'+(x.decision?'<hr><p>'+esc(x.decision)+'</p>':form('decide',area('text','Asoslangan qaror','','required minlength=10 maxlength=3000'),'Qarorni saqlaş',id)))}
 if(k==='reply'){const t=get('tickets');modal(esc(uzText(t.type)),'<p>'+date(t.time)+'</p><p>'+esc(t.body)+'</p><hr>'+(t.reply?'<p>'+esc(t.reply)+'</p>':form('reply',area('reply','Talabgor kabinetiga javob'),'Javobni saqlaş',id)))}
 if(k==='post'){
 const p=id?get('posts'):{}
 modal('Yangilik', (p.live?'<h3>'+esc(p.title)+'</h3><pre>'+esc(p.body)+'</pre>':form('post',field('title','Sarlavha',p.title,'required maxlength=120 minlength=3')+area('body','Matn',p.body,'required minlength=10 maxlength=5000'),'Qoralamani saqlaş',id))+(root()&&id&&(p.live||p.author!==data.me.id)?'<hr>'+B(p.live?'Arxivlaş':'Saytda e’lon qiliş','publish:'+id):''))
 }
 if(k==='invite'||k==='access'){
 const u=id?get('users'):{rights:rights}
 modal(id?esc(u.login):'Xodim qöşiş',form(k,(id?'':login)+'<label>Rol<select name="role"><option value="admin">Admin</option><option value="super" '+(u.role==='super'?'selected':'')+'>Super Admin</option></select></label><p>Super Admin barça bölimlarga kira oladi. Admin uçun ruxsatlarni tanlang.</p>'+rights.map(p=>check(p,title[p],u.rights.includes(p))).join(''),id?'Ruxsatlarni saqlaş':'Taklif yaratiş',id)+(id?'<hr><div class="row">'+B('Kirişni tiklaş','reset:'+id)+B(u.active?'Bloklaş':'Faollaştiriş','toggle:'+id,'danger')+'</div>':''))
 }
 if(['reset','toggle','revoke','publish','propose','confirm','clearQuestions'].includes(k))modal('Amalni tasdiqlang',form(k,'<p>'+({reset:'Eski kiriş bekor qilinadi. Yangi taklif kodi yaratiladi.',toggle:'Hisob holati özgaradi va faol sessiya tugaydi.',revoke:'Xodim qayta kirişi kerak böladi.',publish:'Yangilikning saytdagi holati özgaradi.',propose:'Barça bahosi tayyor arizalar natijasi tasdiqqa yuboriladi.',confirm:'Boşqa mas’ul taklif qilgan natijalar saytda e’lon qilinadi.',clearQuestions:'Bölimdagi barça savollar qaytarib bölmaydigan tarzda öçiriladi.'})[k]+'</p>','Tasdiqlaş',id))
})
document.addEventListener('submit',async e=>{
 e.preventDefault()
 const f=e.target,d=Object.fromEntries(new FormData(f)),action=f.dataset.action
 d.id=f.dataset.id
 if(action==='register'){
 if(d.password!==d.repeat){f.querySelector('.alert').textContent='Parollar mos kelmadi';return}
 d.invite=activation.password;delete d.repeat
 }
 if(action==='moderate')d.version=data.apps.find(a=>a.id===d.id).version
 if(action==='login')d.login=d.login.trim().toLowerCase()
 if(['invite','access'].includes(action))d.rights=rights.filter(k=>d[k])
 if(action==='settings'){d.accept=!!d.accept;d.exam=!!d.exam;d.official=!!d.official;if(d.deadline)d.deadline+=':00+05:00'}
 const end=Motion.busy(e.submitter)
 try{
 const out=await request(action,d)
 if(out.change){activation=d;auth(true);return}
 const invite=out.invite,temp=out.temp;delete out.invite;delete out.temp;data=out;activation=null
 dlg.close();render()
 if(temp)modal('Talabgorning yangi paroli','<p>Parolni talabgorga xavfsiz kanal orqali bering. U faqat hozir körsatiladi. Kirgaç, kabinetda almaştirsin.</p><code>'+temp+'</code>')
 else if(invite)modal('Bir martalik taklif','<p>Xodimga login va vaqtinçalik parolni xavfsiz kanal orqali yuboring. Kod 24 soat amal qiladi va faqat hozir körsatiladi.</p><code>'+invite+'</code><a href="/admin#invite" target="_blank">Taklif sahifasi</a>')
 else toast('Muvaffaqiyatli bajarildi')
 }catch(err){f.querySelector('.alert').textContent=err.message}
 finally{end()}
})
refresh()

async function checkIncoming(){
 if(document.hidden||!data.me||!show('applications')||!$('#incoming'))return
 try{
 const r=await fetch('/api/control?action=counts')
 if(!r.ok)return
 const count=(await r.json()).total-data.stats.apps
 if(count>0&&$('#incoming'))$('#incoming').innerHTML='<div class="info bar"><b>'+count+' ta yangi ariza keldi</b>'+B('Köriş','latest')+'</div>'
 }catch{}
}
setInterval(checkIncoming,60000)
document.addEventListener('visibilitychange',checkIncoming)
