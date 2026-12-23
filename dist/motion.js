const Motion=(()=>{
 const root=document.documentElement
 const quiet=matchMedia('(prefers-reduced-motion: reduce)')
 const splash=document.querySelector('main .starting')
 if(splash){
  const main=splash.parentElement
  const started=performance.now()
  document.body.append(splash)
  const watch=new MutationObserver(()=>{
   if(!main.children.length)return
   watch.disconnect()
   setTimeout(()=>{
    splash.classList.add('depart')
    setTimeout(()=>splash.remove(),quiet.matches?0:240)
   },quiet.matches?0:Math.max(0,520-performance.now()+started))
  })
  watch.observe(main,{childList:true})
 }
 const rail=document.createElement('div')
 rail.className='load-line'
 rail.setAttribute('aria-hidden','true')
 document.body.append(rail)
 let tasks=0,version=0
 function busy(button){
  tasks++
  root.classList.add('pending')
  if(button){button.disabled=true;button.setAttribute('aria-busy','true')}
  let done=false
  return ()=>{
   if(done)return
   done=true
   if(button){button.disabled=false;button.removeAttribute('aria-busy')}
   if(--tasks===0)root.classList.remove('pending')
  }
 }
 function skeleton(label){
  const main=document.querySelector('main')
  if(document.querySelector('.starting:not(.depart)'))return
  main.innerHTML='<div class="wrap pending-page" role="status"><div class="pending-title"><span class="orbit"><img src="/logo.svg" alt=""></span><span></span></div><div aria-hidden="true">'+
   '<div class="placeholder-card"><i></i><i></i><i></i><i></i></div>'.repeat(2)+'</div></div>'
  main.querySelector('.pending-title span:last-child').textContent=label+' · Yuklanmoqda…'
 }
 const reveal='IntersectionObserver' in window?new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(!isIntersecting)continue
   reveal.unobserve(target)
   if(!quiet.matches)target.classList.add('reveal-now')
  }
 },{threshold:0.04}):null
 function prepare(){
  reveal?.disconnect()
  if(quiet.matches)return
  const photo=document.querySelector('.hero .photo')
  if(photo){
   const img=new Image()
   img.src='/yoshlar.webp?v=6'
   if(!img.complete)photo.classList.add('wait-image')
   const settle=()=>{photo.classList.remove('wait-image');if(img.naturalWidth)photo.classList.add('ready')}
   if(img.decode)img.decode().then(settle,settle)
   else if(img.complete)settle()
   else img.onload=img.onerror=settle
  }
  document.querySelectorAll('main .section h2,.track,.steps:not(.stage-deck)>div,.band,.faqs details,.footgrid section').forEach(el=>{
   if(el.matches('.track,.steps>div,.footgrid section'))el.style.setProperty('--lag',Array.from(el.parentNode.children).indexOf(el)*65+'ms')
   if(!el.classList.contains('reveal-now'))reveal?.observe(el)
  })
 }
 function count(el,value){
  const text=value.toLocaleString('ru-RU')
  if(el.textContent===text)return
  el.classList.remove('await-number')
  el.textContent=text
  if(!quiet.matches){
   el.classList.add('count-changed')
   el.addEventListener('animationend',()=>el.classList.remove('count-changed'),{once:true})
  }
 }
 document.addEventListener('pointerdown',event=>{
  const btn=event.target.closest('.btn')
  if(!btn||quiet.matches||event.button!==0||btn.disabled)return
  const b=btn.getBoundingClientRect(),size=Math.hypot(b.width,b.height)*2
  const dot=document.createElement('span')
  dot.className='tap-dot'
  dot.setAttribute('aria-hidden','true')
  Object.assign(dot.style,{width:size+'px',height:size+'px',left:event.clientX-b.left-size/2+'px',top:event.clientY-b.top-size/2+'px'})
  btn.append(dot)
  setTimeout(()=>dot.remove(),500)
 })
 return {busy,skeleton,prepare,count,begin:()=>++version,current:v=>v===version,quiet}
})()
