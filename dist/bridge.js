async function api(path,data){
 const r=await fetch('/api/v1/'+path,data?{method:'POST',headers:{'Content-Type':'application/json','X-Portal':'1'},body:JSON.stringify(data)}:{cache:'no-store'})
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Serverga ulaniş amalga oşmadi')
 const v=await r.json()
 if(!r.ok)throw Object.assign(Error(uzText(v.error)),{status:r.status})
 return v
}
const publicInfo=()=>fetch('/api/control?action=public',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Yangiliklarni yuklab bölmadi');return r.json()})
$('footer').innerHTML=`<div class="wrap"><div class="footgrid">
 <section><a class="partyMark" href="#/" aria-label="Yangi Özbekiston partiyasi"></a><p>Stipendiya tanlovi</p></section>
 <section><h3>Stipendiya</h3>${links(['about','competition','regulation','news'])}</section>
 <section><h3>Talabgorlar</h3>${links(['apply','register','login','results','faq'])}</section>
 <section><h3>Yordam</h3><p>Ariza yoki tanlov böyiça savolingiz bormi?</p><div id="emailLink"></div><a class="help" href="#/contact">${icon('edit')}Murojaat qiliş</a></section>
 </div><div class="footbase"><span>© ${new Date().getFullYear()} Yangi Özbekiston partiyasi</span><a href="#/privacy">Maxfiylik</a><a href="/admin">Xodimlar</a><button onclick="window.scrollTo({top:0,behavior:Motion.quiet.matches?'instant':'smooth'})">Yuqoriga <svg viewBox="0 0 24 24"><path d="M12 20V4M5 11l7-7 7 7"/></svg></button></div></div>`

// Season wording follows the Super Admin settings.
let season={official:false,accept:false,deadline:''}
function applySeason(){
 const s=season.official?(season.accept?'Qabul oçiq'+(season.deadline?' · '+new Date(season.deadline).toLocaleDateString('ru-RU',{timeZone:'Asia/Tashkent'})+' gaça':''):'Qabul yopiq'):season.accept?'Röyxatdan ötiş oçiq · sinov davri':'Qabul boşlanmagan · 2027-yil aprel (reja)'
 document.querySelectorAll('[data-season=status]').forEach(el=>el.textContent=s)
 document.querySelectorAll('[data-season=apps]').forEach(el=>el.textContent=season.official?'Arizalar':'Sinov arizalari')
}
publicInfo().then(c=>{
 season=c;applySeason()
 if(c.email)$('#emailLink').innerHTML='<a href="mailto:'+esc(c.email)+'">'+esc(c.email)+'</a>'
 if(c.notice){const el=document.createElement('div');el.className='bulletin';el.textContent=c.notice;$('header').after(el)}
}).catch(()=>{})

let countRequest=0
async function updateCounts(){
 if(document.hidden||!document.querySelector('[data-count]'))return
 const seq=++countRequest
 document.querySelectorAll('[data-count]').forEach(el=>{if(el.textContent==='…')el.classList.add('await-number')})
 try{
 const r=await fetch('/api/control?action=counts')
 if(!r.ok)throw Error()
 const counts=await r.json()
 if(seq!==countRequest)return
 document.querySelectorAll('[data-count]').forEach(el=>{Motion.count(el,counts[el.dataset.count]);el.removeAttribute('title')})
 }catch{
 if(seq!==countRequest)return
 document.querySelectorAll('[data-count]').forEach(el=>{el.classList.remove('await-number');el.textContent='—';el.title='Hisobni yangilab bölmadi'})
 }
}
setInterval(updateCounts,60000);document.addEventListener('visibilitychange',updateCounts)
function numberCard(receipt){
 if(!state.code||!state.number)return ''
 return `<section class="numberCard"><div class="bar"><span>2027 / 2028 · ${season.official?'Ariza':'Sinov arizasi'}</span><img src="/logo.svg" alt=""></div>
 <div class="nLabel">Talabgor raqami</div>
 <div class="row"><strong>${esc(state.number)}</strong>${receipt?'':'<button type="button" onclick="copyNumber()" aria-label="Raqamni nusxalaş"><svg viewBox="0 0 24 24"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/></svg> Nusxalaş</button>'}</div>
 <div class="bar nMeta"><b>${esc(state.data.track)}</b><span>${esc(uzText(state.status))}</span></div></section>`
}
async function copyNumber(){
 try{await navigator.clipboard.writeText(state.number);toast('Talabgor raqami nusxalandi')}
 catch{toast('Raqamni belgilab, nusxa oling.')}
}
