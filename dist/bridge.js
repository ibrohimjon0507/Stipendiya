function ownerKey(){
 let value=localStorage.getItem('stip27.owner')
 if(!value){value=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');localStorage.setItem('stip27.owner',value)}
 return value
}
async function bridge(action,fields={}){
 const r=await fetch('/api/control',action==='public'?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json','X-Control':'1'},body:JSON.stringify({owner:ownerKey(),action,...fields})})
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Serverga ulaniş amalga oşmadi')
 const body=await r.json();if(!r.ok)throw Error(uzText(body.error));return body
}
function footerView(){
 $('footer').innerHTML=`<div class="wrap"><div class="footgrid">
 <section><a class="partyMark" href="#/" aria-label="Yangi Özbekiston partiyasi"></a><p>Stipendiya tanlovi</p></section>
 <section><h3>Stipendiya</h3>${links(['about','competition','regulation','news'])}</section>
 <section><h3>Talabgorlar</h3>${links(['apply','login','results','faq'])}</section>
 <section><h3>Yordam</h3><p>Ariza yoki tanlov böyiça savolingiz bormi?</p><div id="emailLink"></div><a class="help" href="#/contact">${icon('edit')}Murojaat qiliş</a></section>
 </div><div class="footbase"><span>© ${new Date().getFullYear()} Yangi Özbekiston partiyasi</span><a href="#/privacy">Maxfiylik</a>${cloud?'<a href="/admin">Xodimlar</a>':''}<button onclick="window.scrollTo({top:0,behavior:Motion.quiet.matches?'instant':'smooth'})">Yuqoriga <svg viewBox="0 0 24 24"><path d="M12 20V4M5 11l7-7 7 7"/></svg></button></div></div>`
 if(cloud)bridge('public').then(c=>{
 if(c.email)$('#emailLink').innerHTML='<a href="mailto:'+esc(c.email)+'">'+esc(c.email)+'</a>'
 if(c.notice){const el=document.createElement('div');el.className='bulletin';el.textContent=c.notice;$('header').after(el)}
 }).catch(()=>{})
}
footerView()

let countRequest=0
async function updateCounts(){
 if(document.hidden||!document.querySelector('[data-count]'))return
 const seq=++countRequest
 document.querySelectorAll('[data-count]').forEach(el=>{if(el.textContent==='…')el.classList.add('await-number')})
 try{
 const r=await fetch('/api/control?action=counts',{cache:'no-store'})
 if(!r.ok)throw Error()
 const counts=await r.json()
 if(seq!==countRequest)return
 document.querySelectorAll('[data-count]').forEach(el=>{Motion.count(el,counts[el.dataset.count]);el.removeAttribute('title')})
 }catch{
 if(seq!==countRequest)return
 document.querySelectorAll('[data-count]').forEach(el=>{el.classList.remove('await-number');el.textContent='—';el.title='Hisobni yangilab bölmadi'})
 }
}
if(cloud){setInterval(updateCounts,30000);document.addEventListener('visibilitychange',updateCounts)}
function numberCard(receipt){
 if(!state.code||!state.number)return ''
 return `<section class="numberCard"><div class="bar"><span>2027 / 2028 · Sinov arizasi</span><img src="/logo.svg" alt=""></div>
 <div class="nLabel">Talabgor raqami</div>
 <div class="row"><strong>${esc(state.number)}</strong>${receipt?'':'<button type="button" onclick="copyNumber()" aria-label="Raqamni nusxalaş"><svg viewBox="0 0 24 24"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/></svg> Nusxalaş</button>'}</div>
 <div class="bar nMeta"><b>${esc(state.data.track)}</b><span>${esc(uzText(state.status))}</span></div></section>`
}
async function copyNumber(){
 try{await navigator.clipboard.writeText(state.number);toast('Talabgor raqami nusxalandi')}
 catch{toast('Raqamni belgilab, nusxa oling.')}
}
