function mountCarousels(hero,stages){
 const host=hero.querySelector('.wrap')
 const deck=document.createElement('div')
 deck.className='deck'
 const first=document.createElement('div')
 first.append(...host.children)
 deck.append(first)
 for(const [i,name] of tracks.entries()){
  const card=document.createElement('div')
  card.innerHTML='<div class="pill">'+icon('book')+'2027/2028-öquv yili</div>'+
   '<h1>'+name+'<br><span>stipendiyasi</span></h1><p>'+
   (i?'1-kurs talabalari uçun 37 ta örin va oyiga 1 500 000 söm stipendiya rejalaştirilgan.':'1–3-kurs talabalari uçun 170 ta örin va oyiga 1 000 000 söm stipendiya rejalaştirilgan.')+
   '</p><div class="row actions">'+btn('competition/'+codes[i],'Tanlov şartlari','book')+btn('apply/'+codes[i],'Ariza topşiriş','edit','light')+'</div>'+
   '<div class="row status"><i class="dot"></i><span data-season="status">Qabul boşlanmagan · 2027-yil aprel (reja)</span></div>'
  deck.append(card)
 }
 host.append(deck)
 const slides=[...deck.children]
 const names=['Stipendiya dasturi',...tracks]
 function controls(area,container,label,titles,change){
  area.setAttribute('role','region')
  area.setAttribute('aria-label',label)
  area.setAttribute('aria-roledescription','karusel')
  const bar=document.createElement('div')
  bar.className='slide-tools'
  function add(title,html,fn){
   const b=document.createElement('button')
   b.type='button'
   b.setAttribute('aria-label',title)
   b.title=title
   b.innerHTML=html
   b.onclick=fn
   bar.append(b)
   return b
  }
  let active=0
  function move(i){
   active=(i+titles.length)%titles.length
   dots.forEach((dot,n)=>dot.setAttribute('aria-current',String(n===active)))
   change(active)
  }
  const arrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'
  add('Oldingi',arrow,()=>move(active-1)).className='back'
  const dots=titles.map((s,i)=>add((i+1)+'. '+s,'<i></i>',()=>move(i)))
  add('Keyingi',arrow,()=>move(active+1))
  container.append(bar)
  area.addEventListener('keydown',e=>{
   if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return
   e.preventDefault()
   if(!bar.contains(e.target))bar.querySelector('button').focus({preventScroll:true})
   move(active+(e.key==='ArrowRight'?1:-1))
  })
  let start
  area.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
  area.addEventListener('touchcancel',()=>start=null)
  area.addEventListener('touchend',e=>{
   if(!start)return
   const x=start.clientX-e.changedTouches[0].clientX,y=start.clientY-e.changedTouches[0].clientY
   start=null
   if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.5)move(active+(x>0?1:-1))
  },{passive:true})
  move(0)
  return {add,next:()=>move(active+1)}
 }
 let timer,playing=!Motion.quiet.matches
 function reset(){
  clearTimeout(timer)
  if(playing&&!document.hidden&&hero.isConnected)
   timer=setTimeout(()=>{if(hero.isConnected&&!document.hidden&&!hero.querySelector('a:focus, a:hover')&&hero.getBoundingClientRect().bottom>0)player.next();else reset()},8000)
 }
 const player=controls(hero,host,'Stipendiyalar',names,index=>{
  slides.forEach((el,i)=>{
   el.inert=i!==index
   el.setAttribute('aria-hidden',String(i!==index))
   el.classList.toggle('shown',i===index)
  })
  hero.dataset.slide=index
  reset()
 })
 function toggle(){
  pause.innerHTML=playing?'Ⅱ':'▶'
  pause.title=playing?'Avtomatik almaşişni töxtatiş':'Avtomatik almaşişni boşlaş'
  pause.setAttribute('aria-label',pause.title)
  deck.setAttribute('aria-live',playing?'off':'polite')
  reset()
 }
 const pause=player.add('','',()=>{playing=!playing;toggle()})
 pause.className='pause-slide'
 toggle()
 const abort=new AbortController()
 document.addEventListener('visibilitychange',reset,{signal:abort.signal})
 Motion.quiet.addEventListener('change',()=>{playing=false;toggle()},{signal:abort.signal})
 const items=[...stages.children]
 stages.classList.add('stage-deck')
 stages.setAttribute('aria-live','polite')
 items.forEach((item,i)=>item.dataset.step='0'+(i+1))
 controls(stages.parentElement,stages.parentElement,'Tanlov bosqiçlari',items.map(el=>el.querySelector('h3').textContent),i=>{
  items.forEach((el,n)=>{el.hidden=n!==i;el.classList.toggle('shown',n===i)})
 })
 return ()=>{abort.abort();clearTimeout(timer)}
}
