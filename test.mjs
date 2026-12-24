// End-to-end API test. Needs an EMPTY Postgres database in TEST_DATABASE_URL.
import assert from 'node:assert/strict'
import http from 'node:http'
import {randomBytes} from 'node:crypto'
import {mkdtemp} from 'node:fs/promises'
import {createRequire} from 'node:module'
const secret=randomBytes(20).toString('hex')
assert(process.env.TEST_DATABASE_URL,'TEST_DATABASE_URL kerak')
Object.assign(process.env,{DATABASE_URL:process.env.TEST_DATABASE_URL,PORTAL_SECRET:randomBytes(32).toString('hex'),STIPENDIYA_SETUP:secret,FILES_DIR:await mkdtemp('/tmp/stip-')})
const {server}=await import('./dev.mjs')
const {tx,closeDatabase,grade}=await import('./dist/api/_lib/core.js')
const {appealEnd}=await import('./dist/api/portal.js')
const {PDFDocument}=createRequire(new URL('./dist/package.json',import.meta.url))('pdf-lib')
const listen=s=>new Promise(r=>s.listen(0,'127.0.0.1',()=>r('http://127.0.0.1:'+s.address().port)))
const base=await listen(server)
const sent=[]
let gatewayError=''
const gateway=http.createServer(async(q,r)=>{let b='';for await(const c of q)b+=c;assert.equal(q.headers.authorization,'Bearer tg-test');if(!gatewayError)sent.push(JSON.parse(b));r.end(JSON.stringify(gatewayError?{ok:false,error:gatewayError}:{ok:true,result:{request_id:'1'}}))})
process.env.TELEGRAM_GATEWAY_URL=await listen(gateway)

function client(){
 let cookie='',rev
 const send=async(url,body,status,headers={})=>{
  const raw=Buffer.isBuffer(body)
  const r=await fetch(base+url,body===undefined?{headers:{cookie}}:{method:'POST',body:raw?body:JSON.stringify(body),headers:{cookie,'sec-fetch-site':'same-origin','x-portal':'1','x-control':'1','content-type':raw?'application/octet-stream':'application/json',...headers}})
  const set=r.headers.get('set-cookie');if(set)cookie=set.split(';')[0]
  const out=r.headers.get('content-type').includes('json')?await r.json():Buffer.from(await r.arrayBuffer())
  assert.equal(r.status,status,url+' '+JSON.stringify(body)?.slice(0,150)+' → '+r.status+' '+JSON.stringify(out)?.slice(0,200))
  if(out.rev!==undefined)rev=out.rev
  return out
 }
 return {send,api:(p,b,s=200)=>send('/api/v1/'+p,b,s),staff:(action,b={},s=200)=>send('/api/control',{rev,...b,action},s),status:()=>send('/api/control?action=status',undefined,200)}
}
const signIn=async(c,phone)=>{const o=await c.api('otp',{phone});await c.api('verify',{phone,code:o.code})}
const pdf=async n=>{const d=await PDFDocument.create();for(let i=0;i<n;i++)d.addPage([100,100]);return Buffer.from(await d.save())}

// Staff accounts
const root=client(),password='uzun-parol-12345'
assert.deepEqual(await root.status(),{setup:true})
await root.staff('settings',{},401)
await root.staff('login',{login:'superadmin',password:'notogri-parol-1'},401)
assert((await root.staff('login',{login:'superadmin',password:secret})).change)
await root.staff('register',{login:'superadmin',invite:secret,password:secret},422)
const view=await root.staff('register',{login:'superadmin',invite:secret,password})
assert(!JSON.stringify(view).includes(password))
await client().staff('login',{login:'superadmin',password:secret},401)
async function hire(login,rights){
 const {invite}=await root.staff('invite',{login,role:'admin',rights}),c=client()
 await c.staff('register',{login,invite,password});await client().staff('register',{login,invite,password},401)
 return c
}
const mod=await hire('mod',['applications','messages','news']),experts=[]
for(const n of ['exp1','exp2','exp3'])experts.push(await hire(n,['grading']))
const chair=await hire('rais',['results'])
await mod.status();await mod.staff('invite',{login:'x'},403);await mod.staff('settings',{},403)

// Sign-in: demo number, wrong codes, Telegram
const s=client(),phone='+998000000001'
assert.deepEqual(await s.api('me'),{})
await s.api('draft',{},401)
await s.api('otp',{phone:'+79991234567'},422)
await s.api('otp',{phone},503)
process.env.TELEGRAM_GATEWAY_TOKEN='tg-test'
const otp=await s.api('otp',{phone})
await s.api('otp',{phone},429)
assert.match((await s.api('verify',{phone,code:'000000'},401)).error,/4$/)
await s.send('/api/v1/verify',{phone,code:otp.code},403,{'sec-fetch-site':'cross-site'})
await s.api('verify',{phone,code:otp.code})
await s.api('verify',{phone,code:otp.code},401)
const real=client()
assert.deepEqual(await real.api('otp',{phone:'+998 90 123-45-67'}),{telegram:true})
assert.equal(sent[0].phone_number,'+998901234567')
await real.api('verify',{phone:'+998901234567',code:sent[0].code})
assert.equal((await real.api('me')).profile.phone,'+998901234567')
gatewayError='PHONE_NUMBER_NOT_FOUND';await real.api('otp',{phone:'+998901234568'},422)
gatewayError='';await real.api('otp',{phone:'+998901234568'})
const guess=client(),gp='+998000000009';await guess.api('otp',{phone:gp})
for(let i=0;i<5;i++)await guess.api('verify',{phone:gp,code:'1'},401)
assert.equal((await guess.api('verify',{phone:gp,code:'1'},401)).error,'Yangi kod oling')

// Email registration: works from any device
const em=client(),reg={email:'Talaba@Misol.uz',phone:'+998 90 111 22 33',surname:'Namuna',name:'Talaba',password:'parol-12345',consent:'on'}
await em.api('register',{...reg,consent:undefined},422);await em.api('register',{...reg,password:'qisqa'},422);await em.api('register',{...reg,email:'xato'},422);await em.api('register',{...reg,phone:'123'},422)
await em.api('register',reg)
assert.equal((await em.api('me')).profile.email,'talaba@misol.uz')
await client().api('register',reg,409)
const other=client();await other.api('login',{email:'talaba@misol.uz',password:'boshqa-parol'},401);await other.api('login',{email:'yoq@misol.uz',password:'boshqa-parol'},401)
await other.api('login',{email:reg.email,password:reg.password});assert.equal((await other.api('me')).profile.name,'Talaba');assert((await em.api('me')).role)
await other.api('password',{current:'xato',password:'yangi-parol-1'},422);await other.api('password',{current:reg.password,password:'yangi-parol-1'})
assert.deepEqual(await em.api('me'),{})
await mod.staff('studentReset',{email:reg.email},403)
const {temp}=await root.staff('studentReset',{email:reg.email})
assert.deepEqual(await other.api('me'),{});await other.api('login',{email:reg.email,password:'yangi-parol-1'},401);await other.api('login',{email:reg.email,password:temp})
assert(!JSON.stringify((await tx(q=>q('SELECT * FROM applicants'))).map(x=>({...x,profile:x.profile.toString('latin1')}))).includes('misol'))

// Application with real files
const upload=(c,kind,b,status=200)=>c.send('/api/v1/file?kind='+kind+'&name=Baholar.pdf',b,status)
await upload(s,'project',await pdf(3),422)
await upload(s,'grades',Buffer.from('salom'),422)
await upload(s,'grades',Buffer.from('%PDF-buzuq'),422)
const data={surname:'Namuna',name:'Talaba',father:'',email:'',track:'BA',course:'4',uni:'Sinov',major:'IT',region:'2',title:'Loyiha',category:'Olimpiada',date:'2026-05-12',award:'2-orin'}
for(const k of ['grades','proof','project'])data[k]=(await upload(s,k,await pdf(1))).id
await real.api('draft',{grades:data.grades},422)
await s.api('draft',{admin:'x'},422)
await s.api('draft',data)
const sub={data,version:0,consents:{ok0:'on',ok1:'on',ok2:'on'}}
await s.api('submit',sub,422);data.course='3'
await s.api('submit',{...sub,consents:{}},422)
const app=await s.api('submit',sub)
await s.api('submit',sub,409)
await s.api('submit',{...sub,version:1,data:{...data,track:'MA',course:'1'}},409)
assert.equal((await s.api('submit',{...sub,version:1})).number,app.number)
assert.deepEqual((await client().send('/api/control?action=public',undefined,200)).counts,{total:1,BA:1,MA:0})
assert.equal((await s.send('/api/v1/file?id='+data.grades,undefined,200)).subarray(0,5).toString(),'%PDF-')
await real.send('/api/v1/file?id='+data.grades,undefined,404)
const raw=JSON.stringify(await tx(q=>q('SELECT * FROM apps')))+JSON.stringify((await tx(q=>q('SELECT body FROM versions'))).map(x=>x.body.toString('latin1')))
assert(!raw.includes('Namuna'))

// Moderation
let list=(await mod.status()).apps
assert.equal(list.length,1)
const a=list[0]
assert.equal((await mod.staff('detail',{id:a.id})).data.name,'Talaba')
await experts[0].staff('detail',{id:a.id},403)
await experts[0].send('/api/control?action=file&id='+data.grades,undefined,403)
assert((await mod.send('/api/control?action=file&id='+data.grades,undefined,200)).length>100)
await s.api('start',{kind:'essay'},409)
await mod.staff('moderate',{id:a.id,version:1,status:'Tasdiqlandi',reason:''},409)
await mod.staff('moderate',{id:a.id,version:2,status:'Tuzatish kerak',reason:''},422)
await mod.staff('moderate',{id:a.id,version:2,status:'Tasdiqlandi',reason:''})
await s.api('submit',{...sub,version:2},409)

// Exam: keys never leave the server
await s.api('start',{kind:'test'},409)
await s.api('start',{kind:'essay'});await s.api('start',{kind:'essay'},409)
let run=(await s.api('me')).run
await s.api('answer',{kind:'essay',version:0,text:'Matn',topic:'boshqa'},422)
await s.api('answer',{kind:'essay',version:0,text:'Esse matni',topic:run.topics[1],done:true})
await s.api('start',{kind:'test'})
run=(await s.api('me')).run
assert.equal(run.questions.length,25);assert(!JSON.stringify(run).includes('key'))
const answers={};run.questions.forEach((x,i)=>{const [m,n]=x.text.match(/\d+/g).map(Number);answers[i]=x.options.indexOf(String(m*n))});answers[0]=(answers[0]+1)%4
await s.api('answer',{kind:'test',version:0,answers:{25:1},flags:{}},422)
await s.api('answer',{kind:'test',version:0,answers,flags:{}});await s.api('answer',{kind:'test',version:0,answers,flags:{}},409)
await tx(q=>q("UPDATE attempts SET expires=1 WHERE kind='test'"))
assert((await s.api('answer',{kind:'test',version:1,answers:{},flags:{}})).done)

// Marks, two-person results, appeal
const mark={id:a.id,conflict:'on',c0:'75',c1:'75',c2:'75',c3:'75',r0:'ok',r1:'ok',r2:'ok',r3:'ok'}
await mod.staff('mark',mark,403)
await chair.staff('propose',{},409)
assert.equal((await experts[0].staff('essay',{id:a.id})).text,'Esse matni')
for(const e of experts){assert.equal((await e.status()).essays.length,1);await e.staff('mark',mark);await e.staff('mark',mark,409)}
await chair.staff('propose')
await chair.staff('confirm',{},409)
assert.deepEqual(await client().api('results'),[])
await root.staff('confirm')
assert.equal((await client().api('results'))[0].score,39)
assert.equal((await s.api('me')).score,39)
await real.api('appeal',{text:'Qayta tekshiring'},409)
await s.api('appeal',{text:'Qayta tekshiring'});await s.api('appeal',{text:'Qayta tekshiring'},409)
await chair.staff('decide',{id:a.id,text:'Ball o‘zgarmadi'})
assert.equal((await s.api('me')).decision,'Ball o‘zgarmadi')

// Messages, news, question bank, official mode
await s.api('contact',{type:'Ariza',body:'Savolim bor edi'})
const t=(await mod.status()).tickets[0];await mod.staff('reply',{id:t.id,reply:'Javob'})
assert.equal((await s.api('me')).tickets[0].reply,'Javob')
await mod.status();await mod.staff('post',{title:'Yangilik',body:'Sinov yangiligi'})
await mod.status();const post=(await root.status()).posts[0];await mod.status();await mod.staff('publish',{id:post.id},403);await root.staff('publish',{id:post.id})
assert.equal((await client().send('/api/control?action=public',undefined,200)).posts.length,1)
await root.staff('questions',{section:'0',text:'Savol?\n*Ha\nYo‘q\nBalki'},422)
for(const [i,n] of [8,4,5,8].entries())await root.staff('questions',{section:String(i),text:Array.from({length:n+2},(_,j)=>`B${i} savol ${j}?\nxato1\n*togri\nxato2\nxato3`).join('\n\n')})
await root.staff('topics',{text:'Bir\nIkki'},422);await root.staff('topics',{text:'Birinchi mavzu\nIkkinchi mavzu\nUchinchi mavzu'})
await tx(q=>q('DELETE FROM attempts'))
await s.api('start',{kind:'essay'});run=(await s.api('me')).run;assert.equal(run.topics[2],'Uchinchi mavzu')
await s.api('answer',{kind:'essay',version:0,text:'',topic:run.topics[0],done:true});await s.api('start',{kind:'test'})
const picked=(await s.api('me')).run.questions.map(x=>x.text[1])
assert.deepEqual([0,1,2,3].map(i=>picked.filter(x=>x===String(i)).length),[8,4,5,8])
const official={email:'',deadline:'',notice:'',accept:false,official:true,exam:false}
await root.staff('settings',official,409)
await root.staff('wipe',{word:'ha'},422);await root.staff('wipe',{word:'TOZALASH'})
assert.equal((await root.status()).stats.apps,0);assert.deepEqual(await s.api('me'),{})
await root.staff('settings',official);await root.staff('wipe',{word:'TOZALASH'},409)
await client().api('otp',{phone:'+998000000005'},422)
await real.api('draft',{},401)
await root.staff('toggle',{id:(await root.status()).users.find(u=>u.login==='mod').id});assert(!(await mod.status()).me)

// Simultaneous submits produce one version
await root.staff('settings',{email:'',deadline:'',notice:'',accept:true,official:false,exam:true})
const twice=client();await signIn(twice,'+998000000002')
const d2={...data};for(const k of ['grades','proof','project'])d2[k]=(await upload(twice,k,await pdf(1))).id
const rs=await Promise.allSettled([1,2,3].map(()=>twice.api('submit',{...sub,data:d2})))
assert.equal(rs.filter(r=>r.status==='fulfilled').length,1)
assert.equal(grade([10,16,18]),null);assert.equal(grade([10,16,18,14,17]).toFixed(2),'15.67')
assert.equal(new Date(appealEnd(Date.parse('2027-05-14T10:00:00+05:00'))).toISOString(),'2027-05-19T18:59:59.999Z')
console.log('Barcha tekshiruvlar o‘tdi')
server.close();gateway.close();await closeDatabase();process.exit(0)
