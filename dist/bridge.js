const cloud=!window.LOCAL_SERVER&&!['localhost','127.0.0.1',''].includes(location.hostname)
function ownerKey(){
 let value=localStorage.getItem('stip27.owner')
 if(!value){value=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');localStorage.setItem('stip27.owner',value)}
 return value
}
async function bridge(action,fields={}){
 const r=await fetch('/api/control',action==='public'?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json','X-Control':'1'},body:JSON.stringify({owner:ownerKey(),action,...fields})})
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Serverga ulanish amalga oshmadi')
 const body=await r.json();if(!r.ok)throw Error(body.error);return body
}
function footerView(){
 $('footer').innerHTML=`<div class="wrap"><div class="footgrid">
 <section><a class="partyMark" href="#/" aria-label="Yangi O‘zbekiston partiyasi"></a><p>Yangi O‘zbekiston yoshlari stipendiyasi</p></section>
 <section><h3>Stipendiya</h3>${links(['about','competition','regulation','news'])}</section>
 <section><h3>Talabgorlar</h3>${links(['apply','login','results','faq'])}</section>
 <section><h3>Yordam</h3><p>Ariza yoki tanlov bo‘yicha savolingiz bormi?</p><div id="emailLink"></div><a class="help" href="#/contact">${icon('edit')}Murojaat qilish</a></section>
 </div><div class="footbase"><span>© ${new Date().getFullYear()} Yangi O‘zbekiston partiyasi</span><a href="#/privacy">Maxfiylik</a>${cloud?'<a href="/admin">Xodimlar</a>':''}<button onclick="window.scrollTo({top:0,behavior:'smooth'})">Yuqoriga <svg viewBox="0 0 24 24"><path d="M12 20V4M5 11l7-7 7 7"/></svg></button></div></div>`
 if(cloud)bridge('public').then(c=>{
 if(c.email)$('#emailLink').innerHTML='<a href="mailto:'+esc(c.email)+'">'+esc(c.email)+'</a>'
 if(c.notice){const el=document.createElement('div');el.className='bulletin';el.textContent=c.notice;$('header').after(el)}
 }).catch(()=>{})
}
footerView()
