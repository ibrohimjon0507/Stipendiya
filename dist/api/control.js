import {randomBytes,createHash,timingSafeEqual,scryptSync,createCipheriv,createDecipheriv} from 'node:crypto'
const id=()=>randomBytes(20).toString('hex'), hash=s=>createHash('sha256').update(String(s)).digest(), eq=(a,b)=>timingSafeEqual(hash(a),hash(b))
function check(ok,msg='Ruxsat yo‘q',code=403){if(!ok)throw Object.assign(Error(msg),{codeHTTP:code})}
function val(x,n=100,min=1){check(typeof x==='string'&&x.trim().length>=min&&x.length<=n,'Maydonni tekshiring',422);return x.trim()}
function one(x,arr){check(arr.includes(x),'Noto‘g‘ri qiymat',422);return x}
const key=()=>hash(process.env.PORTAL_SECRET),file='control/v1.bin'
function seal(db){
 const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key(),iv)
 const b=Buffer.concat([c.update(JSON.stringify(db)),c.final()])
 return Buffer.concat([iv,c.getAuthTag(),b])
}
function open(b){
 const c=createDecipheriv('aes-256-gcm',key(),b.subarray(0,12))
 c.setAuthTag(b.subarray(12,28))
 return JSON.parse(Buffer.concat([c.update(b.subarray(28)),c.final()]).toString())
}
export function initial(){return {users:[],sessions:[],apps:[],tickets:[],posts:[],audit:[],limits:[],config:{notice:'',email:'',accept:true,deadline:''},rev:0}}
const pw=(p,s)=>scryptSync(val(p,128,12),s,64).toString('hex')
const rights=['applications','messages','news','reports']
function loginName(s){check(/^[a-z][a-z0-9_.-]{2,31}$/.test(val(s,32)),'Login formati xato',422);return s}
// Oldest first so existing records keep their numbers on the first read.
function assignNumbers(apps){
 const used=new Set(apps.map(a=>a.number).filter(Boolean))
 for(const a of [...apps].reverse()){
  if(a.number)continue
  let n=hash(a.id).readUInt32BE(0)%900000
  do{
   const digits=String(100000+n)
   a.number=digits.slice(0,3)+'-'+digits.slice(3)
   n=(n+1)%900000
  }while(used.has(a.number))
  used.add(a.number)
 }
}
export function run(db,d,token='',ip='',now=Date.now()){
 const action=d.action,session=db.sessions.find(s=>s.token===hash(token).toString('hex')&&s.end>now)
 let me=db.users.find(u=>u.id===session?.user&&u.active)
 const root=()=>me?.role==='super',can=p=>root()||me.rights.includes(p)
 function log(action,target=''){db.audit.unshift({time:now,who:me?.login||'Sinov',action,target});db.audit.length=Math.min(db.audit.length,1500)}
 function find(list){const x=list.find(x=>x.id===d.id);check(x,'Yozuv topilmadi',404);return x}
 const save=(body={},cookie)=>({body,cookie,dirty:true})
 const safe=({id,login,role,active,rights,last,password})=>({id,login,role,active,rights,last,ready:!!password})
 const omit=({owner,...x})=>x
 const view=()=>({me:safe(me),rev:db.rev,config:db.config,
 apps:can('applications')?db.apps.map(omit):[],tickets:can('messages')?db.tickets.map(omit):[],posts:can('news')?db.posts:[],
 stats:{apps:db.apps.length,ba:db.apps.filter(a=>a.track==='BA').length,waiting:db.apps.filter(a=>a.status==='Tekshiruvda').length,approved:db.apps.filter(a=>a.status==='Tasdiqlandi').length,tickets:db.tickets.filter(t=>!t.reply).length},
 ...(root()?{users:db.users.map(safe),audit:db.audit,sessions:db.sessions.filter(s=>s.end>now).map(({token,...s})=>({...s,current:s.id===session?.id}))}:{})})
 if(action==='counts'||action==='public'){
 const BA=db.apps.filter(a=>a.track==='BA').length
 const counts={BA,MA:db.apps.length-BA,total:db.apps.length}
 if(action==='counts')return {body:counts}
 return {body:{...db.config,counts,posts:db.posts.filter(x=>x.live).map(({id,time,title,body})=>({id,time,title,body}))}}
 }
 assignNumbers(db.apps)
 if(action==='status')return {body:me?view():{setup:!db.users.length}}
 const owner=()=>{check(/^[a-f0-9]{64}$/.test(val(d.owner,64)));return hash(d.owner).toString('hex')}
 if(action==='mine'){const o=owner();return {body:{app:db.apps.find(a=>a.owner===o),tickets:db.tickets.filter(t=>t.owner===o)}}}
 db.sessions=db.sessions.filter(s=>s.end>now);db.limits=db.limits.filter(x=>x.time>now-600000)
 if(['register','login','apply','support'].includes(action)){
 const bucket=hash(ip+action).toString('hex')
 check(db.limits.filter(x=>x.bucket===bucket).length<(action==='support'?4:12),'10 daqiqadan keyin urinib ko‘ring',429)
 db.limits.push({time:now,bucket})
 }
 if(action==='apply'){
 check(db.config.accept&&(!db.config.deadline||Date.parse(db.config.deadline)>now),'Sinov qabuli yopilgan',409)
 const o=owner(),track=one(d.track,['BA','MA']),course=one(d.course,track==='BA'?['1','2','3']:['1']),region=one(d.region,Array.from({length:14},(_,i)=>i))
 let a=db.apps.find(x=>x.owner===o)
 if(!a){check(db.apps.length<2000,'Sinov limiti',409);a={id:id(),code:track+'-27-'+randomBytes(5).toString('hex').toUpperCase(),owner:o,track,version:0,history:[]};db.apps.unshift(a);assignNumbers(db.apps)}
 check(a.track===track&&a.version===d.version&&(!a.status||['Tuzatish kerak','Tekshiruvda'].includes(a.status)),'Kabinetni yangilang',409)
 Object.assign(a,{course,region,status:'Tekshiruvda',reason:'',time:now,version:a.version+1})
 a.history.push({time:now,status:a.status,course,region});log('Ariza yuborildi',a.code);db.rev++;return save({code:a.code,number:a.number,version:a.version})
 }
 if(action==='support'){
 const o=owner();check(db.tickets.length<2000)
 db.tickets.unshift({id:id(),owner:o,type:one(d.type,['Texnik yordam','Ariza','Rozilikni qaytarish','Boshqa']),time:now,reply:''});db.rev++;return save()
 }
 if(['login','register'].includes(action)){
 const login=loginName(d.login)
 let u=db.users.find(x=>x.login===login)
 const bucket=hash('account:'+login).toString('hex')
 check(db.limits.filter(x=>x.bucket===bucket).length<10,'10 daqiqadan keyin urinib ko‘ring',429)
 const fail=()=>{db.limits.push({time:now,bucket});log('Kirish rad etildi');return {...save({error:'Login yoki parol xato. Vaqtinchalik parol muddati tugagan bo‘lishi mumkin.'}),status:401}}
 const first=!db.users.length
 if(first||!u?.password){
 const secret=val(action==='login'?d.password:d.invite,128,12)
 const valid=first ? login==='superadmin'&&!!process.env.STIPENDIYA_SETUP&&eq(process.env.STIPENDIYA_SETUP,secret)
 : u?.active&&u.invite&&u.until>now&&eq(hash(secret).toString('hex'),u.invite)
 if(!valid){pw(secret,'empty');return fail()}
 if(action==='login')return {body:{change:true}}
 check(!eq(secret,val(d.password,128,12)),'Vaqtinchalik paroldan boshqa parol tanlang',422)
 if(first){u={id:id(),login,role:'super',rights,active:true};db.users.push(u)}
 u.salt=id();u.password=pw(d.password,u.salt);delete u.invite;delete u.until
 }else{
 if(action!=='login'||!eq(u.password,pw(d.password,u.salt))||!u.active)return fail()
 }
 db.limits=db.limits.filter(x=>x.bucket!==bucket)
 delete u.seed;delete u.step;u.last=now;me=u
 const t=id();db.sessions=db.sessions.filter(s=>s.user!==u.id)
 db.sessions.push({token:hash(t).toString('hex'),user:u.id,id:id(),end:now+14400000})
 log(action==='login'?'Kirish':'Hisob faollashdi',u.login)
 return save(view(),t)
 }
 check(me,'Qayta kiring',401)
 if(action==='logout'){db.sessions=db.sessions.filter(s=>s!==session);log('Chiqish');return save({},'')}
 check(d.rev===db.rev,'Ma’lumot o‘zgardi. Yangilang va qayta urinib ko‘ring.',409)
 let invite=''
 if(action==='moderate'){
 check(can('applications'));const a=find(db.apps)
 check(a.status==='Tekshiruvda','Qaror berilgan',409)
 a.status=one(d.status,['Tasdiqlandi','Tuzatish kerak','Rad etildi'])
 a.reason=val(d.reason,500,a.status==='Tasdiqlandi'?0:4)
 a.history.push({time:now,status:a.status,reason:a.reason});log(a.status,a.code)
 }else if(action==='reply'){
 check(can('messages'));const t=find(db.tickets);check(!t.reply);t.reply=val(d.reply,800,3);log('Murojaat yopildi',t.type)
 }else if(action==='post'){
 check(can('news'));const p=d.id?find(db.posts):{id:id()}
 check(!p.live,'Avval arxivlang',409)
 Object.assign(p,{title:val(d.title,120,3),body:val(d.body,5000,10),author:me.id,time:now,live:false})
 if(!d.id)db.posts.unshift(p);log('Qoralama',p.title)
 }else if(action==='publish'){
 check(root());let p=find(db.posts)
 check(p.live||p.author!==me.id,'Muallif o‘z e’lonini tasdiqlay olmaydi',409)
 p.live=!p.live;p.time=now;log(p.live?'E’lon qilindi':'Arxivlandi',p.title)
 }else if(action==='profile'){
 check(eq(pw(d.current,me.salt),me.password),'Eski parol noto‘g‘ri')
 const salt=id();me.password=pw(d.password,salt);me.salt=salt;log('Parol yangilandi')
 }else{
 check(root())
 if(action==='settings'){
 const email=val(d.email,120,0),deadline=val(d.deadline,40,0)
 check(!email||/^[\w.+-]+@[\w.-]+\.[A-Za-z]+$/.test(email),'Email xato',422)
 check(!deadline||Number.isFinite(Date.parse(deadline)),'Sana xato',422)
 db.config={email,deadline,notice:val(d.notice,250,0),accept:d.accept===true};log('Sozlamalar saqlandi')
 }else if(action==='revoke'){
 const s=find(db.sessions);db.sessions=db.sessions.filter(x=>x!==s);log('Sessiya tugatildi',db.users.find(x=>x.id===s.user)?.login)
 }else if(['invite','access','toggle','reset'].includes(action)){
 let u
 if(action==='invite'){
 const login=loginName(d.login);check(!db.users.some(x=>x.login===login),'Login band',409)
 u={id:id(),login,active:true};db.users.push(u)
 }else{u=find(db.users);check(me.id!==u.id,'O‘z huquqingizni o‘zgartira olmaysiz')}
 if(action==='toggle')u.active=!u.active
 if(action==='invite'||action==='access'){
 u.role=one(d.role,['admin','super']);u.rights=rights.filter(p=>d.rights.includes(p))
 }
 if(action==='invite'||action==='reset'){
 invite=id();u.invite=hash(invite).toString('hex');u.until=now+86400000;delete u.seed;delete u.password
 }
 db.sessions=db.sessions.filter(s=>s.user!==u.id)
 log(({invite:'Taklif yaratildi',access:'Ruxsatlar yangilandi',reset:'Kirish yangilandi',toggle:u.active?'Faollashtirildi':'Bloklandi'})[action],u.login)
 }else check(false)
 }
 db.rev++
 return save({...view(),invite})
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private,no-store')
 try{
 check(process.env.PORTAL_SECRET&&process.env.BLOB_READ_WRITE_TOKEN,'Xizmat sozlanmagan',503)
 const getMethod=req.method==='GET'
 check(getMethod||req.method==='POST'&&req.headers['x-control']==='1'&&req.headers['sec-fetch-site']==='same-origin')
 const d=getMethod?{action:one(req.query.action||'public',['public','status','counts'])}:req.body
 check(d&&JSON.stringify(d).length<14000,'So‘rov juda katta',413)
 const {get,put,head,BlobNotFoundError}=await import('@vercel/blob')
 // The ETag for a conditional write has to come from head(); the one on a get() response is not accepted.
 // Taken before the read, so a write in between makes the put fail instead of losing data.
 const etag=getMethod?'':(await head(file).catch(e=>{if(e instanceof BlobNotFoundError)return null;throw e}))?.etag
 const b=await get(file,{access:'private',useCache:false})
 check(getMethod||!b===!etag,'Ma’lumot o‘zgardi. Qayta urinib ko‘ring.',409)
 const db=b?open(Buffer.from(await new Response(b.stream).arrayBuffer())):initial()
 const out=run(db,d,req.cookies?.['__Host-stip']||'',req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||'local')
 if(out.dirty)await put(file,seal(db),{access:'private',addRandomSuffix:false,contentType:'application/octet-stream',allowOverwrite:!!etag,...(etag?{ifMatch:etag}:{})})
 if(out.cookie!==undefined)res.setHeader('Set-Cookie','__Host-stip='+out.cookie+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+(out.cookie?14400:0))
 return res.status(out.status||200).json(out.body)
 }catch(e){
 const conflict=e.constructor?.name==='BlobPreconditionFailedError'||/Precondition|ETag mismatch/i.test(e.message)
 if(!e.codeHTTP)console.error(e.constructor?.name,e.message)
 return res.status(e.codeHTTP||(conflict?409:503)).json({error:e.codeHTTP?e.message:conflict?'Ma’lumot o‘zgardi. Qayta urinib ko‘ring.':'Xizmat vaqtincha ishlamayapti. Sahifani yangilang.'})
 }
}
