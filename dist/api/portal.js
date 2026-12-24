// Applicant API. Every path under /api/v1/ is rewritten here with ?path=.
import {randomInt,randomBytes} from 'node:crypto'
import {id,digest,studentPassword,emailUid,emailValue,eq,check,val,one,seal,open,tx,limit,audit,storeFile,loadFile,readDoc,accepting,quota,demoTopics,closeAttempt,expire,clientIp,fail,sendPdf} from './_lib/core.js'
import {sendCode} from './_lib/telegram.js'

const COOKIE='__Host-stud',DAY=86400000,MAX_FILE=4*1024*1024
const kinds=['grades','proof','project']
const fields=['surname','name','father','email','track','course','uni','major','region','title','category','date','award',...kinds]
const optional=['father','email']
const demo=p=>/^\+99800\d{7}$/.test(p)

async function session(q,req){
 const t=req.cookies?.[COOKIE]
 if(!t)return null
 const [s]=await q('SELECT s.uid,a.profile FROM sessions s JOIN applicants a USING(uid) WHERE token=$1 AND expires>$2',[digest(t),Date.now()])
 return s||null
}
async function need(q,req){const s=await session(q,req);check(s,'Qayta kiring',401);return s.uid}

async function openSession(q,uid){
 const now=Date.now(),t=randomBytes(32).toString('hex')
 await q('DELETE FROM sessions WHERE uid=$1 AND token NOT IN (SELECT token FROM sessions WHERE uid=$1 ORDER BY expires DESC LIMIT 4) OR expires<$2',[uid,now])
 await q('INSERT INTO sessions VALUES($1,$2,$3)',[digest(t),uid,now+DAY/2])
 return t
}
const setCookie=(res,t)=>res.setHeader('Set-Cookie',`${COOKIE}=${t}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DAY/2000}`)
const newPassword=p=>{check(typeof p==='string'&&p.length>=8&&p.length<=128,'Parol kamida 8 belgi bo‘lsin',422);return p}
async function register(req,res){
 const d=req.body,email=emailValue(d.email),phone=String(d.phone||'').replace(/[\s()-]/g,'')
 const profile={email,phone,surname:val(d.surname,100,2),name:val(d.name,100,2)}
 check(/^\+998\d{9}$/.test(phone),'Raqamni +998 bilan to‘liq kiriting',422)
 check(d.consent==='on','Shaxsiy ma’lumotlarga ishlov berishga rozilik kerak',422)
 newPassword(d.password)
 await limit('register-ip:'+clientIp(req),30,3600000)
 const uid=emailUid(email),salt=id(),password=await studentPassword(d.password,salt)
 const t=await tx(async q=>{
  check(accepting((await readDoc(q)).config),'Ro‘yxatdan o‘tish hozir yopiq',409)
  check(await q.n('INSERT INTO applicants VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',[uid,seal(profile),Date.now(),salt,password]),'Bu e-pochta ro‘yxatdan o‘tgan. Kirish sahifasidan foydalaning',409)
  return openSession(q,uid)
 })
 setCookie(res,t)
 return {}
}
async function login(req,res){
 const email=emailValue(req.body.email),uid=emailUid(email)
 check(typeof req.body.password==='string'&&req.body.password.length<=128,'Parolni kiriting',422)
 await limit('login-ip:'+clientIp(req),100,600000)
 await limit('login:'+uid,10,600000)
 const [a]=await tx(q=>q('SELECT salt,password FROM applicants WHERE uid=$1',[uid]))
 const given=await studentPassword(req.body.password,a?.salt||'none')
 check(a?.password&&eq(given,a.password),'E-pochta yoki parol xato',401)
 setCookie(res,await tx(q=>openSession(q,uid)))
 return {}
}
async function sendOtp(req){
 const phone=String(req.body.phone||'').replace(/[\s()-]/g,''),now=Date.now()
 check(/^\+998\d{9}$/.test(phone),'Raqamni +998 bilan to‘liq kiriting',422)
 const config=(await tx(q=>readDoc(q))).config,test=demo(phone),token=process.env.TELEGRAM_GATEWAY_TOKEN
 check(!test||!config.official,'Sinov raqamlari yopilgan',422)
 check(token,'Telegram orqali kod yuborish hali ulanmagan',503)
 await limit('otp-ip:'+clientIp(req),30,600000)
 const uid=digest('phone:'+phone)
 if(!test){await limit('otp-day:'+uid,6,DAY);await limit('otp-all',Number(process.env.OTP_DAILY_LIMIT)||2000,DAY)}
 const code=String(randomInt(100000,1000000))
 await tx(async q=>{
  const n=await q.n(`INSERT INTO otp VALUES($1,$2,$3,5) ON CONFLICT(uid) DO UPDATE SET digest=$2,created=$3,tries=5 WHERE otp.created<$4`,[uid,digest(uid+code),now,now-60000])
  check(n,'Yangi kodni 60 soniyadan keyin so‘rang',429)
 })
 if(test)return {demo:true,code}
 try{await sendCode(token,phone,code)}
 catch(e){await tx(q=>q('DELETE FROM otp WHERE uid=$1',[uid]));throw e}
 return {telegram:true}
}
async function verify(req,res){
 const phone=String(req.body.phone||'').replace(/[\s()-]/g,''),uid=digest('phone:'+phone),now=Date.now()
 await limit('verify-ip:'+clientIp(req),60,600000)
 const out=await tx(async q=>{
  const [o]=await q('SELECT * FROM otp WHERE uid=$1 AND tries>0 AND created>$2 FOR UPDATE',[uid,now-300000])
  check(o,'Yangi kod oling',401)
  // Returned, not thrown: the used try has to be committed.
  if(!eq(o.digest,digest(uid+String(req.body.code||'')))){await q('UPDATE otp SET tries=tries-1 WHERE uid=$1',[uid]);return {left:o.tries-1}}
  await q('DELETE FROM otp WHERE uid=$1',[uid])
  await q('INSERT INTO applicants(uid,profile,created) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[uid,seal({phone}),now])
  return {t:await openSession(q,uid)}
 })
 check(out.t,'Kod xato. Qolgan urinishlar — '+out.left,401)
 setCookie(res,out.t)
 return {}
}
async function record(q,uid){
 await expire(q,uid)
 const [a]=await q('SELECT * FROM apps WHERE uid=$1',[uid])
 const tickets=(await q('SELECT * FROM tickets WHERE uid=$1 ORDER BY time DESC',[uid])).map(t=>({type:t.type,body:open(t.body),time:+t.time,reply:open(t.reply)||''}))
 if(!a)return {tickets}
 const out={code:a.code,number:a.number,version:a.version,status:a.status,reason:open(a.reason)||'',draft:open(a.draft),time:+a.submitted,tickets}
 if(a.version){const [v]=await q('SELECT body FROM versions WHERE uid=$1 AND v=$2',[uid,a.version]);out.data=open(v.body).data}
 out.files=Object.fromEntries((await q('SELECT id,name FROM files WHERE uid=$1',[uid])).map(f=>[f.id,open(f.name)]))
 for(const x of await q('SELECT * FROM attempts WHERE uid=$1',[uid])){
  out[x.kind+'Done']=x.done
  if(x.done)continue
  const run=open(x.body)
  run.questions=run.questions.map(({text,options})=>({text,options}))
  out.run={...run,kind:x.kind,end:+x.expires,version:x.v,now:Date.now()}
 }
 const [r]=await q('SELECT * FROM results WHERE uid=$1 AND confirmed IS NOT NULL',[uid])
 if(r)out.score=Number(r.score)
 const [p]=await q('SELECT * FROM appeals WHERE uid=$1',[uid])
 if(p){out.appeal=open(p.body);out.decision=open(p.decision)||''}
 return out
}
function clean(d,full){
 check(d&&typeof d==='object'&&!Array.isArray(d)&&Object.keys(d).every(k=>fields.includes(k)&&typeof d[k]==='string'&&d[k].length<=150),'Maydonlar xato',422)
 d=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,v.trim()]))
 if(!full)return d
 check(fields.every(k=>optional.includes(k)||d[k]),'Majburiy maydonlar bo‘sh',422)
 check(d.surname.length>1&&d.name.length>1,'Ism va familiyani to‘liq yozing',422)
 one(d.track,['BA','MA'])
 check((d.track==='BA'?['1','2','3']:['1']).includes(d.course),'Kurs mos emas',422)
 check(/^([0-9]|1[0-3])$/.test(d.region),'Hududni tanlang',422)
 check(/^\d{4}-\d\d-\d\d$/.test(d.date)&&Number.isFinite(Date.parse(d.date)),'Sana xato',422)
 check(!d.email||/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email),'E-pochta xato',422)
 return d
}
async function editable(q,req){
 const uid=await need(q,req)
 check(accepting((await readDoc(q)).config),'Ariza qabuli yopilgan',409)
 await q('INSERT INTO apps(uid,id) VALUES($1,$2) ON CONFLICT DO NOTHING',[uid,id()])
 const [a]=await q('SELECT * FROM apps WHERE uid=$1 FOR UPDATE',[uid])
 check(!['Tasdiqlandi','Rad etildi'].includes(a.status),'Ariza yopilgan',409)
 return a
}
async function upload(req){
 const kind=one(req.query.kind,kinds),b=req.body
 check(Buffer.isBuffer(b)&&b.length<=MAX_FILE&&b.subarray(0,5).toString()==='%PDF-','4 MB gacha PDF fayl tanlang',422)
 const uid=await tx(async q=>(await editable(q,req)).uid)
 await limit('file:'+uid,40,DAY)
 let pages
 try{const {PDFDocument}=await import('pdf-lib');pages=(await PDFDocument.load(b,{updateMetadata:false})).getPageCount()}
 catch{check(false,'PDF o‘qilmadi. Parolsiz faylni tanlang',422)}
 check(pages>0&&(kind!=='project'||pages<=2),`Loyiha ${pages} bet. Iltimos, 2 betgacha qisqartiring`,422)
 const fid=id()
 let name='hujjat.pdf'
 try{name=decodeURIComponent(String(req.query.name||name)).slice(0,120)}catch{}
 await storeFile(fid,b)
 await tx(q=>q('INSERT INTO files VALUES($1,$2,$3,$4,$5,$6)',[fid,uid,kind,seal(name),b.length,Date.now()]))
 return {id:fid,name}
}
async function owns(q,uid,data){
 for(const k of kinds)if(data[k]){
  const [f]=await q('SELECT 1 FROM files WHERE id=$1 AND uid=$2 AND kind=$3',[data[k],uid,k])
  check(f,'Ilova topilmadi',422)
 }
}
async function freshNumber(q){
 for(;;){
  const s=String(randomInt(100000,1000000)),n=s.slice(0,3)+'-'+s.slice(3)
  if(!(await q('SELECT 1 FROM apps WHERE number=$1',[n])).length)return n
 }
}
async function submit(q,req){
 const a=await editable(q,req),d=req.body,data=clean(d.data,true),now=Date.now()
 check(['ok0','ok1','ok2'].every(k=>d.consents?.[k]==='on'),'Rozilik kerak',422)
 check(d.version===a.version,'Ariza boshqa oynada o‘zgargan. Sahifani yangilang',409)
 check(!a.track||a.track===data.track,'Bosqichni o‘zgartirish mumkin emas',409)
 await owns(q,a.uid,data)
 const code=a.code||data.track+'-27-'+randomBytes(5).toString('hex').toUpperCase(),number=a.number||await freshNumber(q),v=a.version+1
 await q(`UPDATE apps SET code=$2,number=$3,track=$4,course=$5,region=$6,status='Tekshiruvda',version=$7,reason=NULL,draft=NULL,submitted=$8 WHERE uid=$1`,[a.uid,code,number,data.track,data.course,+data.region,v,now])
 const consents=Object.fromEntries(['ok0','ok1','ok2','ok3'].map(k=>[k,d.consents[k]==='on']))
 await q('INSERT INTO versions VALUES($1,$2,$3,$4)',[a.uid,v,now,seal({data,consents})])
 await q("INSERT INTO events(uid,time,status) VALUES($1,$2,'Tekshiruvda')",[a.uid,now])
 await audit(q,'Talabgor','Ariza yuborildi',code)
 return {code,number,version:v}
}
const shuffle=xs=>{for(let i=xs.length-1;i>0;i--){const j=randomInt(i+1);[xs[i],xs[j]]=[xs[j],xs[i]]}return xs}
async function buildTest(q,official){
 const bank=(await q('SELECT section,body FROM questions')).map(r=>({section:r.section,...open(r.body)}))
 const enough=quota.every((n,s)=>bank.filter(x=>x.section===s).length>=n)
 check(enough||!official,'Savollar banki to‘liq emas. Kotibiyatga murojaat qiling',409)
 const picked=enough?quota.flatMap((n,s)=>shuffle(bank.filter(x=>x.section===s)).slice(0,n)):Array.from({length:25},(_,i)=>{
  const m=i+11,n=3+i%7
  return {text:`Mashq. ${m} ta guruhda ${n} nafardan talaba bor. Jami nechta talaba bor?`,options:[n*m,n+m,n*m+1,n*m-m].map(String),key:0}
 })
 return shuffle(picked).map(({text,options,key})=>{const order=shuffle([0,1,2,3]);return {text,options:order.map(i=>options[i]),key:order.indexOf(key)}})
}
async function start(q,req){
 const uid=await need(q,req),kind=one(req.body.kind,['essay','test']),doc=await readDoc(q)
 await expire(q,uid)
 const [a]=await q('SELECT status FROM apps WHERE uid=$1 FOR UPDATE',[uid])
 check(a?.status==='Tasdiqlandi','Ariza hali tasdiqlanmagan',409)
 check(doc.config.exam!==false,'Hududiy sinov hozir yopiq',409)
 if(kind==='test')check((await q("SELECT 1 FROM attempts WHERE uid=$1 AND kind='essay' AND done",[uid])).length,'Avval esseni yakunlang',409)
 const own=doc.topics?.length===3
 check(own||!doc.config.official,'Esse mavzulari kiritilmagan. Kotibiyatga murojaat qiling',409)
 const topics=own?doc.topics:demoTopics
 const body={text:'',topic:topics[0],topics,questions:kind==='test'?await buildTest(q,doc.config.official):[],answers:{},flags:{}}
 const n=await q.n('INSERT INTO attempts(uid,kind,expires,body) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',[uid,kind,Date.now()+(kind==='essay'?3600000:2400000),seal(body)])
 check(n,'Urinish mavjud',409)
 return {}
}
async function answer(q,req){
 const uid=await need(q,req),d=req.body,kind=one(d.kind,['essay','test'])
 await expire(q,uid)
 const [x]=await q('SELECT * FROM attempts WHERE uid=$1 AND kind=$2 FOR UPDATE',[uid,kind])
 check(x,'Sinov boshlanmagan',409)
 if(x.done)return {done:true,version:x.v}
 check(x.v===d.version,'Sinov boshqa oynada ochilgan. Sahifani yangilang',409)
 const b=open(x.body)
 if(kind==='essay'){
  check(typeof d.text==='string'&&d.text.length<=30000,'Matn juda uzun',422)
  b.text=d.text;b.topic=one(d.topic,b.topics)
 }else{
  const ok=(o,f)=>o&&typeof o==='object'&&Object.entries(o).every(([i,v])=>/^(1?\d|2[0-4])$/.test(i)&&f(v))
  check(ok(d.answers,v=>[0,1,2,3].includes(v))&&ok(d.flags,v=>typeof v==='boolean'),'Javob xato',422)
  b.answers=d.answers;b.flags=d.flags
 }
 const body=seal(b)
 await q('UPDATE attempts SET body=$3,v=v+1 WHERE uid=$1 AND kind=$2',[uid,kind,body])
 if(d.done===true)await closeAttempt(q,{...x,body})
 return {done:d.done===true,version:x.v+1}
}
export function appealEnd(t){
 // Three working days, counted on the Tashkent calendar.
 const d=new Date(+t+5*3600000)
 for(let i=0;i<3;){d.setUTCDate(d.getUTCDate()+1);if(d.getUTCDay()%6)i++}
 return d.setUTCHours(23,59,59,999)-5*3600000
}
async function appeal(q,req){
 const uid=await need(q,req),text=val(req.body.text,3000,10)
 const [r]=await q('SELECT time FROM results WHERE uid=$1 AND confirmed IS NOT NULL',[uid])
 check(r,'Natija hali e’lon qilinmagan',409)
 check(Date.now()<=appealEnd(r.time),'Apellyatsiya muddati tugagan',409)
 check(await q.n('INSERT INTO appeals(uid,time,body) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[uid,Date.now(),seal(text)]),'Murojaat mavjud',409)
 return {}
}
const get={
 config:async q=>{const c=(await readDoc(q)).config;return {official:!!c.official,accept:accepting(c),deadline:c.deadline,exam:c.exam!==false,telegram:!!process.env.TELEGRAM_GATEWAY_TOKEN}},
 me:async(q,req)=>{const s=await session(q,req);if(!s)return {};const p=open(s.profile);return {role:'student',profile:p,...await record(q,s.uid)}},
 results:async q=>(await q('SELECT code,score,r.time FROM results r JOIN apps USING(uid) WHERE confirmed IS NOT NULL ORDER BY score DESC,code')).map(x=>({code:x.code,score:Number(x.score),time:+x.time,round:'Hududiy'})),
}
const post={
 logout:async(q,req)=>{await q('DELETE FROM sessions WHERE token=$1',[digest(req.cookies?.[COOKIE]||'')]);return {}},
 draft:async(q,req)=>{const a=await editable(q,req),d=clean(req.body);await owns(q,a.uid,d);await q('UPDATE apps SET draft=$2 WHERE uid=$1',[a.uid,seal(d)]);return {}},
 submit,start,answer,appeal,
 contact:async(q,req)=>{
  const uid=await need(q,req)
  const [n]=await q('SELECT count(*)::int n FROM tickets WHERE uid=$1 AND time>$2',[uid,Date.now()-DAY])
  check(n.n<5,'Bir kunda 5 tagacha murojaat yuboriladi',429)
  await q('INSERT INTO tickets VALUES($1,$2,$3,$4,$5)',[id(),uid,one(req.body.type,['Texnik yordam','Ariza','Rozilikni qaytarish','Boshqa']),seal(val(req.body.body,2000,10)),Date.now()])
  return {}
 },
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private,no-store')
 try{
  const p=String(req.query.path||''),site=req.headers['sec-fetch-site']
  if(req.method==='GET'){
   if(p==='file'){
    const fid=String(req.query.id||'')
    await tx(async q=>{const uid=await need(q,req);check((await q('SELECT 1 FROM files WHERE id=$1 AND uid=$2',[fid,uid])).length,'Fayl topilmadi',404)})
    return sendPdf(res,await loadFile(fid),'hujjat')
   }
   check(Object.hasOwn(get,p),'Topilmadi',404)
   return res.status(200).json(await tx(q=>get[p](q,req)))
  }
  check(req.method==='POST'&&req.headers['x-portal']==='1'&&site==='same-origin')
  if(p==='file')return res.status(200).json(await upload(req))
  check(req.body&&typeof req.body==='object'&&!Buffer.isBuffer(req.body),'So‘rov xato',422)
  if(p==='register')return res.status(200).json(await register(req,res))
  if(p==='login')return res.status(200).json(await login(req,res))
  if(p==='password'){
   newPassword(req.body.password)
   const uid=await tx(q=>need(q,req));await limit('password:'+uid,10,600000)
   const [a]=await tx(q=>q('SELECT salt,password FROM applicants WHERE uid=$1',[uid]))
   check(a.password&&eq(await studentPassword(String(req.body.current||'').slice(0,128),a.salt),a.password),'Joriy parol noto‘g‘ri',422)
   const salt=id(),password=await studentPassword(req.body.password,salt)
   await tx(async q=>{await q('UPDATE applicants SET salt=$2,password=$3 WHERE uid=$1',[uid,salt,password]);await q('DELETE FROM sessions WHERE uid=$1 AND token<>$2',[uid,digest(req.cookies[COOKIE])])})
   return res.status(200).json({})
  }
  if(p==='otp')return res.status(200).json(await sendOtp(req))
  if(p==='verify')return res.status(200).json(await verify(req,res))
  check(Object.hasOwn(post,p),'Topilmadi',404)
  const out=await tx(q=>post[p](q,req))
  if(p==='logout')res.setHeader('Set-Cookie',COOKIE+'=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0')
  return res.status(200).json(out)
 }catch(e){return fail(res,e)}
}
