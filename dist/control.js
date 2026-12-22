const $=s=>document.querySelector(s),main=$('main'),dlg=$('dialog')
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const date=t=>t?new Date(t).toLocaleString('ru-RU',{timeZone:'Asia/Tashkent',dateStyle:'short',timeStyle:'short'}):'—'
const brand='<a class="logo" href="/"><img src="/logo.svg" alt="">Yangi O‘zbekiston<br>yoshlari</a>'
const title={home:'Umumiy ko‘rinish',applications:'Arizalar',messages:'Murojaatlar',news:'Yangiliklar',reports:'Hisobotlar',users:'Xodimlar',sessions:'Sessiyalar',audit:'Amallar jurnali',settings:'Sozlamalar',profile:'Profil'}
const paths={home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',applications:'M5 3h10l4 4v14H5zM9 10h6M9 14h6M9 18h4',messages:'M3 4h18v13H9l-6 4zM7 9h10M7 13h6',news:'M4 3h16v18H4zM8 7h8M8 11h3v5H8zM14 11h2M14 16h2',reports:'M4 20V9M11 20V4M18 20v-7',users:'M15 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21v-2q0-5 8-5t8 5v2M19 6v5m-2-2.5h5',sessions:'M2 4h20v13H2zM12 17v4M8 21h8',audit:'M3 12a9 9 0 1 0 3-7L3 8M3 3v5h5M12 6v6l4 2',settings:'M3 6h7m4 0h7M3 12h12m4 0h2M3 18h2m4 0h12M10 4v4h4V4zM15 10v4h4v-4zM5 16v4h4v-4z',logout:'M10 3H3v18h7M8 12h13m-5-5 5 5-5 5',menu:'M3 6h18M3 12h18M3 18h18'}
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]||paths.users}"/></svg>`
const B=(label,cmd,style='light')=>`<button type="button" class="btn small ${style}" data-cmd="${esc(cmd)}">${label}</button>`
const field=(key,label,value='',attrs='required')=>`<label>${label}<input name="${key}" value="${esc(value)}" ${attrs}></label>`
const area=(k,t,v='',attr='required maxlength="500"')=>`<label>${t}<textarea name="${k}" ${attr}>${esc(v)}</textarea></label>`
const check=(k,l,yes)=>`<label class="check"><input type="checkbox" name="${k}" ${yes?'checked':''}>${l}</label>`
const region='Toshkent shahri|Qoraqalpog‘iston Respublikasi|Andijon|Buxoro|Farg‘ona|Jizzax|Namangan|Navoiy|Qashqadaryo|Samarqand|Sirdaryo|Surxondaryo|Toshkent viloyati|Xorazm'.split('|')
const box=x=>'<section class="box">'+x+'</section>'
const tag=x=>`<span class="tag ${['Faol','Tasdiqlandi','Chop etilgan','Yopilgan'].includes(x)?'good':['Rad etildi','Bloklangan'].includes(x)?'bad':''}">${esc(x)}</span>`
const table=(heads,rows)=>rows.length?`<div class="list"><table><thead><tr>${heads.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map((x,i)=>`<td data-key="${heads[i]}"><span>${x}</span></td>`).join('')+'</tr>').join('')}</tbody></table></div>`:'<div class="empty">Hozircha yozuvlar yo‘q</div>'
let data={},tab='home',tm,activation,filtered=[]
const root=()=>data.me?.role==='super'
const role=x=>x==='super'?'Super Admin':'Admin'
const show=(k)=>root()||['home','profile'].includes(k)||data.me.rights.includes(k)
const rights=['applications','messages','news','reports']
const toast=t=>{clearTimeout(tm);$('#toast').textContent=t;tm=setTimeout(()=>$('#toast').textContent='',4000)}
async function request(action,body={}){
 const r=await fetch('/api/control'+(action==='status'?'?action=status':''),action==='status'?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json','X-Control':'1'},body:JSON.stringify({...body,rev:data.rev,action})})
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Server javob bermadi. Qayta urinib ko‘ring.')
 const out=await r.json()
 if(!r.ok){if(r.status===401&&data.me){data={};dlg.close();auth(false)}throw Error(out.error)}
 return out
}
function modal(t,body){dlg.innerHTML=`<div class="bar"><h3>${t}</h3><button aria-label="Yopish" data-cmd="close" style="font-size:28px">×</button></div>${body}`;if(!dlg.open)dlg.showModal()}
function form(action,body,label,id=''){return `<form data-action="${action}" data-id="${id}">${body}<p class="alert" role="alert"></p><button class="btn">${label}</button></form>`}
const pass='required type="password" minlength="12" maxlength="128" autocomplete="new-password"'
const login=field('login','Login','','required minlength="3" maxlength="32" placeholder="Login" autocomplete="username" autocapitalize="none"')
function auth(reg=false){
 const isRoot=location.pathname.includes('super')||data.setup
 if(!reg)activation=null
 const user=data.setup?'superadmin':(activation?.login||'')
 const description=reg?'Keyingi kirishlar uchun kamida 12 belgili parol tanlang.':data.setup?'Birinchi kirishda Vercel sozlamalaridagi STIPENDIYA_SETUP qiymatini parol sifatida kiriting.':'Login va parolingizni kiriting.'
 const inputs=field('login','Login',user,'required autocomplete=username autocapitalize=none '+(reg||data.setup?'readonly':''))+field('password',reg?'Yangi parol':'Parol','',reg?pass:pass.replace('new-password','current-password'))+(reg?field('repeat','Parolni takrorlang','',pass):'')+'<label class="check"><input type="checkbox" id="visiblePass">Parolni ko‘rsatish</label>'
 main.innerHTML=`<div class="entry"><section class="brand">${brand}<small>2027 / 2028</small><h1>${isRoot?'Super Admin':'Admin'}<br>paneli</h1><p>${isRoot?'Xodimlar, kirish huquqlari va platforma sozlamalari.':'Arizalarni ko‘rib chiqing, murojaatlarga javob bering va yangiliklar tayyorlang.'}</p></section><section class="auth"><a href="/">Bosh sahifa</a><h2>${reg?'Yangi parol yaratish':'Kirish'}</h2><p>${description}</p>${form(reg?'register':'login',inputs,reg?'Saqlash va kirish':'Kirish')}${reg?B('Orqaga','login'):data.setup?'<a href="https://vercel.com/rxp1/stipendiya/settings/environment-variables" target="_blank" rel="noopener">Vercel sozlamalari</a>':'<small>Yangi xodimlar birinchi kirishda taklif kodini parol o‘rniga kiritadi.</small>'}</section></div>`
 $('#visiblePass').onchange=e=>document.querySelectorAll('.auth input[name=password],.auth input[name=repeat]').forEach(x=>x.type=e.target.checked?'text':'password')
}
async function refresh(){
 try{data=await request('status');if(!data.me)return auth(false);render()}
 catch(e){main.innerHTML=box('<p>'+esc(e.message)+'</p>'+B('Qayta urinish','refresh'))}
}
function render(){
 if(!show(tab))tab='home'
 const me=data.me
 history.replaceState({},'',root()?'/super-admin':'/admin')
 main.innerHTML=`<div class="shell"><aside class="side">${brand}<small>${role(me.role).toUpperCase()}</small>${Object.keys(title).filter(show).map(k=>`<button class="${tab===k?'active':''}" data-cmd="tab:${k}">${icon(k)}${title[k]}</button>`).join('')}<button class="end" data-cmd="logout">${icon('logout')}Chiqish</button></aside><div class="content"><div class="bar top"><button class="phone" aria-label="Menyu" data-cmd="menu">${icon('menu')}</button><b>Sinov mavsumi · 2027/28</b><div class="row">${tag(role(me.role))}<button data-cmd="tab:profile">${esc(me.login)}</button>${B('Yangilash','refresh')}</div></div><div class="inside"><h2>${title[tab]}</h2><p>Toshkent vaqti · ${date(Date.now())}</p><div id="incoming" role="status"></div><div id="view"></div></div></div></div>`
 const {stats:s,config:c,apps,tickets,posts,users}=data
 let html=''
 if(['home','reports'].includes(tab)){
 html=`<div class="stats">${[['Jami arizalar',s.apps,'applications'],['Tekshiruvda',s.waiting,'audit'],['Tasdiqlangan',s.approved,'users'],['Ochiq murojaatlar',s.tickets,'messages']].map(([l,n,i])=>`<div class="stat"><div class="bar"><span>${l}</span>${icon(i)}</div><b>${n}</b></div>`).join('')}</div>`
 html+='<div class="grid">'+box('<h3>Ta’lim bosqichlari</h3><br>'+[['Bakalavriat',s.ba],['Magistratura',s.apps-s.ba]].map(([k,n])=>`<div class="bar">${k}<b>${n}</b></div><div class="progress"><div style="width:${100*n/(s.apps||1)}%"></div></div>`).join(''))+box('<h3>Sinov qabuli</h3><p>'+tag(c.accept&&(!c.deadline||Date.parse(c.deadline)>Date.now())?'Faol':'Yopilgan')+'</p><p>'+(c.deadline?'Muddat · '+date(c.deadline):'Muddat belgilanmagan')+'</p>'+(root()?B('Sozlamalar','tab:settings'):'')+(tab==='reports'?B('Hisobot CSV','stats'):'') )+'</div>'
 if(show('applications'))html+=box('<div class="bar"><h3>Oxirgi arizalar</h3>'+B('Barchasi','tab:applications')+'</div>'+rows(apps.slice(0,5)))
 if(tab==='reports'&&show('applications'))html+=box('<h3>Hududlar bo‘yicha</h3>'+table(['Hudud','BA','MA'],region.map((r,i)=>[r,...['BA','MA'].map(t=>apps.filter(a=>a.region===i&&a.track===t).length)])))
 }
 if(tab==='applications')html=box('<div class="bar"><h3>Arizalar ro‘yxati</h3>'+(show('reports')?B('CSV yuklash','export'):'')+'</div><div class="fields">'+field('query','Raqam, kod yoki hudud','','type=search')+select('track','Yo‘nalish',['BA','MA'])+select('status','Holat',['Tekshiruvda','Tasdiqlandi','Tuzatish kerak','Rad etildi'])+'</div><div id="results"></div>')
 if(tab==='messages')html=box(table(['Mavzu','Yuborilgan','Holati','Amal'],tickets.map(x=>[esc(x.type),date(x.time),tag(x.reply?'Yopilgan':'Ochiq'),B(x.reply?'Ko‘rish':'Javob yozish','reply:'+x.id)])))
 if(tab==='news')html=box('<div class="bar"><h3>Tahririyat</h3>'+B('Yangi e’lon','post','')+'</div><p>Qoralamani muallifdan boshqa Super Admin tasdiqlaydi.</p>'+table(['Sarlavha','Sana','Holat','Amal'],posts.map(p=>[esc(p.title),date(p.time),tag(p.live?'Chop etilgan':'Qoralama'),B('Ochish','post:'+p.id)])))
 if(tab==='users')html=box('<div class="bar"><h3>Xodimlar va ruxsatlar</h3>'+B('Xodim qo‘shish','invite','')+'</div>'+table(['Login','Rol','Holat','Oxirgi kirish','Amal'],users.map(u=>[esc(u.login),role(u.role),tag(!u.active?'Bloklangan':u.ready?'Faol':'Taklif tayyor'),date(u.last),u.id===me.id?'Siz':B('Boshqarish','access:'+u.id)])))
 if(tab==='sessions')html=box(table(['Xodim','Tugash vaqti','Amal'],data.sessions.map(s=>[esc(users.find(u=>u.id===s.user)?.login),date(s.end),s.current?'Joriy sessiya':B('Tugatish','revoke:'+s.id)])))
 if(tab==='audit')html=box(field('query','Jurnal bo‘yicha qidiruv','','type=search')+'<div id="results"></div>')
 if(tab==='settings')html=box(form('settings',area('notice','Bosh sahifadagi xabar',c.notice,'maxlength=250')+field('email','Aloqa uchun email',c.email,'type=email')+field('deadline','Sinov qabuli tugashi · Toshkent',c.deadline?.slice(0,16),'type=datetime-local')+check('accept','Sinov arizalarini qabul qilish',c.accept)+'<p>Rasmiy qabul yopiq. Bu sozlama faqat sinov arizalariga tegishli.</p>','Saqlash'))
 if(tab==='profile')html=box('<h3>'+esc(me.login)+' · '+role(me.role)+'</h3><p>Login va parol orqali kirish</p>'+form('profile',field('current','Joriy parol','',pass.replace('new-password','current-password'))+field('password','Yangi parol · kamida 12 belgi','',pass),'Parolni yangilash'))
 $('#view').innerHTML=html
 if($('#results')){filter();$('#view').oninput=filter}
}
function select(k,t,values){return `<label>${t}<select name="${k}"><option value="">Barchasi</option>${values.map(x=>'<option>'+x+'</option>').join('')}</select></label>`}
function rows(xs){return table(['Ariza kodi','Hudud','Sana','Holat','Amal'],xs.map(a=>[`<b class="ticketNo">${esc(a.number)}</b><br><small>${esc(a.code)}</small>`,region[a.region],date(a.time),tag(a.status),B('Ochish','review:'+a.id)]))}
function filter(){
 const v=k=>$('[name='+k+']')?.value.toLowerCase()||'',q=v('query')
 if(tab==='audit')return $('#results').innerHTML=table(['Vaqt','Xodim','Amal','Obyekt'],data.audit.filter(x=>JSON.stringify(x).toLowerCase().includes(q)).map(x=>[date(x.time),esc(x.who),esc(x.action),esc(x.target)]))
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
 if(k==='refresh')return refresh()
 if(k==='latest'){tab='applications';return refresh()}
 if(k==='login'||k==='register')return auth(k==='register')
 if(k==='logout'){try{await request('logout');location.replace('/admin')}catch(e){toast(e.message)}return}
 if(k==='stats')return csv([['Jami','BA','MA','Tasdiqlangan','Kutilmoqda'],[data.stats.apps,data.stats.ba,data.stats.apps-data.stats.ba,data.stats.approved,data.stats.waiting]])
 if(k==='export')return csv([['Raqam','Kod','Hudud','Kurs','Holat','Sana'],...filtered.map(a=>[a.number,a.code,region[a.region],a.course,a.status,date(a.time)])])
 if(k==='review'){
 const a=get('apps')
 modal('Ariza № '+esc(a.number),`<p>${esc(a.code)}</p><p>${a.track} · ${a.course}-kurs · ${region[a.region]}</p><p>Versiya ${a.version} · ${date(a.time)}</p><p>Sinov yozuvi. Shaxsiy hujjatlar uzatilmagan.</p>${a.history.map(h=>'<p>'+date(h.time)+' · '+esc(h.status)+' '+esc(h.reason)+'</p>').join('')}${a.status==='Tekshiruvda'?form('moderate','<label>Qaror<select name="status"><option>Tasdiqlandi</option><option>Tuzatish kerak</option><option>Rad etildi</option></select></label>'+area('reason','Izoh · qaytarish yoki rad etishda majburiy','','maxlength=500'),'Qarorni tasdiqlash',id):''}`)
 }
 if(k==='reply'){const t=get('tickets');modal(esc(t.type),'<p>'+date(t.time)+'</p>'+(t.reply?'<p>'+esc(t.reply)+'</p>':form('reply',area('reply','Talabgor kabinetiga javob'),'Javobni saqlash',id)))}
 if(k==='post'){
 const p=id?get('posts'):{}
 modal('Yangilik', (p.live?'<h3>'+esc(p.title)+'</h3><pre>'+esc(p.body)+'</pre>':form('post',field('title','Sarlavha',p.title,'required maxlength=120 minlength=3')+area('body','Matn',p.body,'required minlength=10 maxlength=5000'),'Qoralamani saqlash',id))+(root()&&id&&(p.live||p.author!==data.me.id)?'<hr>'+B(p.live?'Arxivlash':'Saytda e’lon qilish','publish:'+id):''))
 }
 if(k==='invite'||k==='access'){
 const u=id?get('users'):{rights:rights}
 modal(id?esc(u.login):'Xodim qo‘shish',form(k,(id?'':login)+'<label>Rol<select name="role"><option value="admin">Admin</option><option value="super" '+(u.role==='super'?'selected':'')+'>Super Admin</option></select></label><p>Super Admin barcha bo‘limlarga kira oladi. Admin uchun ruxsatlarni tanlang.</p>'+rights.map(p=>check(p,title[p],u.rights.includes(p))).join(''),id?'Ruxsatlarni saqlash':'Taklif yaratish',id)+(id?'<hr><div class="row">'+B('Kirishni tiklash','reset:'+id)+B(u.active?'Bloklash':'Faollashtirish','toggle:'+id,'danger')+'</div>':''))
 }
 if(['reset','toggle','revoke','publish'].includes(k))modal('Amalni tasdiqlang',form(k,'<p>'+({reset:'Eski kirish bekor qilinadi. Yangi taklif kodi yaratiladi.',toggle:'Hisob holati o‘zgaradi va faol sessiya tugaydi.',revoke:'Xodim qayta kirishi kerak bo‘ladi.',publish:'Yangilikning saytdagi holati o‘zgaradi.'})[k]+'</p>','Tasdiqlash',id))
})
document.addEventListener('submit',async e=>{
 e.preventDefault()
 const f=e.target,d=Object.fromEntries(new FormData(f)),action=f.dataset.action
 d.id=f.dataset.id
 if(action==='register'){
 if(d.password!==d.repeat){f.querySelector('.alert').textContent='Parollar mos kelmadi';return}
 d.invite=activation.password;delete d.repeat
 }
 if(action==='login')d.login=d.login.trim().toLowerCase()
 if(['invite','access'].includes(action))d.rights=rights.filter(k=>d[k])
 if(action==='settings'){d.accept=!!d.accept;if(d.deadline)d.deadline+=':00+05:00'}
 e.submitter.disabled=true
 try{
 const out=await request(action,d)
 if(out.change){activation=d;auth(true);return}
 const invite=out.invite;delete out.invite;data=out;activation=null
 dlg.close();render()
 if(invite)modal('Bir martalik taklif','<p>Xodimga login va vaqtinchalik parolni xavfsiz kanal orqali yuboring. Kod 24 soat amal qiladi va faqat hozir ko‘rsatiladi.</p><code>'+invite+'</code><a href="/admin#invite" target="_blank">Taklif sahifasi</a>')
 else toast('Muvaffaqiyatli bajarildi')
 }catch(err){f.querySelector('.alert').textContent=err.message}
 finally{e.submitter.disabled=false}
})
refresh()

async function checkIncoming(){
 if(document.hidden||!data.me||!show('applications')||!$('#incoming'))return
 try{
 const r=await fetch('/api/control?action=counts',{cache:'no-store'})
 if(!r.ok)return
 const count=(await r.json()).total-data.stats.apps
 if(count>0&&$('#incoming'))$('#incoming').innerHTML='<div class="info bar"><b>'+count+' ta yangi ariza keldi</b>'+B('Ko‘rish','latest')+'</div>'
 }catch{}
}
setInterval(checkIncoming,30000)
document.addEventListener('visibilitychange',checkIncoming)
