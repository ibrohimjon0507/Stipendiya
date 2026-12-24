// Staff API: accounts, moderation, question bank, essay marks, results.
import {scryptSync} from 'node:crypto'
import {id,hash,studentPassword,emailUid,emailValue,eq,check,val,one,seal,open,tx,limit,audit,loadFile,removeFiles,readDoc,writeDoc,accepting,quota,grade,round2,expire,clientIp,fail,sendPdf} from './_lib/core.js'

const pw=(p,s)=>scryptSync(val(p,128,12),s,64).toString('hex')
export const rights=['applications','messages','news','reports','grading','results']
const criteria=[4,6,6,4]
function loginName(s){check(/^[a-z][a-z0-9_.-]{2,31}$/.test(val(s,32)),'Login formati xato',422);return s}

async function counts(q){
 const [r]=await q(`SELECT count(*)::int total,(count(*) FILTER(WHERE track='BA'))::int "BA",(count(*) FILTER(WHERE track='MA'))::int "MA" FROM apps WHERE version>0`)
 return r
}
// Finished essays with their marks and test points.
async function scoreRows(q,where='',params=[]){
 return (await q(`SELECT a.uid,a.id,a.code,a.track,a.region,t.points,r.score,r.author,r.confirmed,
  ARRAY(SELECT total FROM marks m WHERE m.uid=a.uid ORDER BY created) marks,ARRAY(SELECT expert FROM marks m WHERE m.uid=a.uid) experts
  FROM apps a JOIN attempts e ON e.uid=a.uid AND e.kind='essay' AND e.done LEFT JOIN attempts t ON t.uid=a.uid AND t.kind='test' AND t.done
  LEFT JOIN results r ON r.uid=a.uid ${where} ORDER BY a.code`,params)).map(x=>{
  const essay=grade(x.marks)
  return {...x,essay,total:essay!==null&&x.points!==null?round2(essay+x.points):null}
 })
}
export async function run(q,doc,d,token='',now=Date.now()){
 const action=d.action,session=doc.sessions.find(s=>s.token===hash(token).toString('hex')&&s.end>now)
 let me=doc.users.find(u=>u.id===session?.user&&u.active)
 const root=()=>me?.role==='super',can=p=>root()||!!me?.rights.includes(p)
 const log=(what,target='')=>audit(q,me?.login||'Tizim',what,String(target||''))
 const find=list=>{const x=list.find(x=>x.id===d.id);check(x,'Yozuv topilmadi',404);return x}
 const save=(body={},cookie)=>({body,cookie,dirty:true})
 const safe=({id,login,role,active,rights,last,password})=>({id,login,role,active,rights,last,ready:!!password})
 async function view(){
  await expire(q)
  const [s]=await q(`SELECT count(*)::int apps,(count(*) FILTER(WHERE track='BA'))::int ba,(count(*) FILTER(WHERE status='Tekshiruvda'))::int waiting,(count(*) FILTER(WHERE status='Tasdiqlandi'))::int approved,
   (SELECT count(*)::int FROM tickets WHERE reply IS NULL) tickets FROM apps WHERE version>0`)
  const scored=can('grading')||can('results')?await scoreRows(q):[]
  const bank=root()?await q('SELECT section,count(*)::int n FROM questions GROUP BY section'):[]
  return {me:safe(me),rev:doc.rev,config:doc.config,stats:s,
   apps:can('applications')?(await q('SELECT id,code,number,track,course,region,status,version,submitted FROM apps WHERE version>0 ORDER BY submitted DESC')).map(({submitted,...a})=>({...a,time:+submitted})):[],
   tickets:can('messages')?(await q('SELECT * FROM tickets ORDER BY time DESC LIMIT 1000')).map(t=>({id:t.id,type:t.type,time:+t.time,body:open(t.body),reply:open(t.reply)||''})):[],
   posts:can('news')?doc.posts:[],
   essays:can('grading')?scored.filter(x=>x.essay===null&&!x.experts.includes(me.login)).map(x=>({id:x.id,code:x.code,marks:x.marks.length})):[],
   results:can('results')?scored.map(x=>({id:x.id,code:x.code,track:x.track,marks:x.marks.length,essay:x.essay===null?null:round2(x.essay),test:x.points,total:x.total,author:x.author,confirmed:!!x.confirmed})):[],
   appeals:can('results')?(await q('SELECT a.id,a.code,p.* FROM appeals p JOIN apps a USING(uid) ORDER BY p.time DESC')).map(p=>({id:p.id,code:p.code,time:+p.time,body:open(p.body),decision:open(p.decision)||''})):[],
   ...(root()?{users:doc.users.map(safe),topics:doc.topics||[],bank:quota.map((need,i)=>({need,have:bank.find(b=>b.section===i)?.n||0})),
    audit:(await q('SELECT time,who,action,target FROM audit ORDER BY id DESC LIMIT 1500')).map(a=>({...a,time:+a.time})),
    sessions:doc.sessions.filter(s=>s.end>now).map(({token,...s})=>({...s,current:s.id===session?.id}))}:{})}
 }
 if(action==='status')return {body:me?await view():{setup:!doc.users.length}}
 doc.sessions=doc.sessions.filter(s=>s.end>now);doc.limits=doc.limits.filter(x=>x.time>now-600000)
 if(['login','register'].includes(action)){
  const login=loginName(d.login),bucket=hash('account:'+login).toString('hex')
  let u=doc.users.find(x=>x.login===login)
  check(doc.limits.filter(x=>x.bucket===bucket).length<10,'10 daqiqadan keyin urinib ko‘ring',429)
  const bad=async()=>{doc.limits.push({time:now,bucket});await log('Kirish rad etildi',login);return {...save({error:'Login yoki parol xato. Vaqtinchalik parol muddati tugagan bo‘lishi mumkin.'}),status:401}}
  const first=!doc.users.length
  if(first||!u?.password){
   const secret=val(action==='login'?d.password:d.invite,128,12)
   const valid=first?login==='superadmin'&&!!process.env.STIPENDIYA_SETUP&&eq(process.env.STIPENDIYA_SETUP,secret)
    :u?.active&&u.invite&&u.until>now&&eq(hash(secret).toString('hex'),u.invite)
   if(!valid){pw(secret,'empty');return bad()}
   if(action==='login')return {body:{change:true}}
   check(!eq(secret,val(d.password,128,12)),'Vaqtinchalik paroldan boshqa parol tanlang',422)
   if(first){u={id:id(),login,role:'super',rights,active:true};doc.users.push(u)}
   u.salt=id();u.password=pw(d.password,u.salt);delete u.invite;delete u.until
  }else if(action!=='login'||!eq(u.password,pw(d.password,u.salt))||!u.active)return bad()
  doc.limits=doc.limits.filter(x=>x.bucket!==bucket)
  u.last=now;me=u
  const t=id();doc.sessions=doc.sessions.filter(s=>s.user!==u.id)
  doc.sessions.push({token:hash(t).toString('hex'),user:u.id,id:id(),end:now+14400000})
  await log(action==='login'?'Kirish':'Hisob faollashdi',u.login)
  return save(await view(),t)
 }
 check(me,'Qayta kiring',401)
 if(action==='logout'){doc.sessions=doc.sessions.filter(s=>s!==session);await log('Chiqish');return save({},'')}
 const row=async()=>{const [a]=await q('SELECT * FROM apps WHERE id=$1 AND version>0 FOR UPDATE',[val(d.id,40)]);check(a,'Yozuv topilmadi',404);return a}

 // Work on applicants' records. These rows carry their own version checks.
 if(action==='detail'){
  check(can('applications'));const a=await row()
  const [v]=await q('SELECT body FROM versions WHERE uid=$1 AND v=$2',[a.uid,a.version]),[p]=await q('SELECT profile FROM applicants WHERE uid=$1',[a.uid])
  const files=Object.fromEntries((await q('SELECT id,name FROM files WHERE uid=$1',[a.uid])).map(f=>[f.id,open(f.name)]))
  const body=open(v.body)
  await log('Ariza ochildi',a.code)
  return {body:{id:a.id,contact:open(p.profile),data:body.data,publicName:!!body.consents.ok3,files,history:(await q('SELECT time,status,reason FROM events WHERE uid=$1 ORDER BY id',[a.uid])).map(h=>({time:+h.time,status:h.status,reason:open(h.reason)||''}))}}
 }
 if(action==='essay'){
  check(can('grading'));const a=await row()
  const [x]=await q("SELECT body FROM attempts WHERE uid=$1 AND kind='essay' AND done",[a.uid]);check(x,'Esse topilmadi',404)
  const {text,topic}=open(x.body);return {body:{id:a.id,code:a.code,text,topic}}
 }
 const sqlActions={
  // Email ownership is not verified, so only a Super Admin can hand out a new password.
  async studentReset(){
   check(root());const uid=emailUid(emailValue(d.email)),temp=id().slice(0,12),salt=id()
   check(await q.n('UPDATE applicants SET salt=$2,password=$3 WHERE uid=$1',[uid,salt,await studentPassword(temp,salt)]),'Bunday talabgor topilmadi',404)
   await q('DELETE FROM sessions WHERE uid=$1',[uid]);await log('Talabgor paroli tiklandi');return {temp}
  },
  async moderate(){
   check(can('applications'));const a=await row()
   check(a.status==='Tekshiruvda'&&a.version===d.version,'Ariza o‘zgargan yoki qaror berilgan',409)
   const status=one(d.status,['Tasdiqlandi','Tuzatish kerak','Rad etildi']),reason=val(d.reason,500,status==='Tasdiqlandi'?0:4)
   await q('UPDATE apps SET status=$2,reason=$3 WHERE uid=$1',[a.uid,status,seal(reason)])
   await q('INSERT INTO events(uid,time,status,reason) VALUES($1,$2,$3,$4)',[a.uid,now,status,seal(reason)])
   await log(status,a.code)
  },
  async reply(){
   check(can('messages'))
   const [t]=await q('SELECT * FROM tickets WHERE id=$1 FOR UPDATE',[val(d.id,40)]);check(t&&!t.reply,'Javob berilgan',409)
   await q('UPDATE tickets SET reply=$2 WHERE id=$1',[t.id,seal(val(d.reply,800,3))]);await log('Murojaat yopildi',t.type)
  },
  async mark(){
   check(can('grading'));const a=await row()
   check(d.conflict==='on','Manfaatlar to‘qnashuvi yo‘qligini tasdiqlang',422)
   const [x]=await scoreRows(q,'WHERE a.uid=$1',[a.uid])
   check(x&&x.essay===null&&!x.experts.includes(me.login),'Bu esse baholangan',409)
   let total=0
   const notes=criteria.map((m,i)=>{total+=m*Number(one(d['c'+i],['0','25','50','75','100']))/100;return {level:d['c'+i],note:val(d['r'+i],300,2)}})
   await q('INSERT INTO marks VALUES($1,$2,$3,$4,$5)',[a.uid,me.login,total,seal(notes),now]);await log('Esse baholandi',a.code)
  },
  async propose(){
   check(can('results'))
   const rows=(await scoreRows(q)).filter(x=>x.total!==null&&!x.author);check(rows.length,'Tayyor natija yo‘q',409)
   for(const x of rows)await q('INSERT INTO results(uid,score,author,time) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',[x.uid,x.total,me.login,now])
   await log('Natijalar taklif qilindi',rows.length+' ta')
  },
  async confirm(){
   check(can('results'))
   const n=await q.n('UPDATE results SET confirmed=$1,time=$2 WHERE confirmed IS NULL AND author<>$1',[me.login,now])
   check(n,'Taklifni boshqa mas’ul tasdiqlashi kerak',409);await log('Natijalar e’lon qilindi',n+' ta')
  },
  async decide(){
   check(can('results'));const a=await row()
   check(await q.n('UPDATE appeals SET decision=$2 WHERE uid=$1 AND decision IS NULL',[a.uid,seal(val(d.text,3000,10))]),'Qaror berilgan',409);await log('Apellyatsiya qarori',a.code)
  },
  async questions(){
   check(root());const section=Number(one(d.section,['0','1','2','3']))
   const blocks=val(d.text,60000,10).replace(/\r/g,'').split(/\n\s*\n/).map(b=>b.split('\n').map(x=>x.trim()).filter(Boolean)).filter(b=>b.length)
   blocks.forEach((b,i)=>check(b.length===5&&b.slice(1).filter(x=>x.startsWith('*')).length===1&&b.every(x=>x.length<=600),`${i+1}-savol: 1 qator savol, 4 qator javob va bitta * belgisi kerak`,422))
   for(const [text,...o] of blocks)await q('INSERT INTO questions VALUES($1,$2,$3,$4)',[id(),section,seal({text,options:o.map(x=>x.replace(/^\*\s*/,'')),key:o.findIndex(x=>x.startsWith('*'))}),now])
   await log('Savollar qo‘shildi',blocks.length+' ta')
  },
  async clearQuestions(){check(root());await q('DELETE FROM questions WHERE section=$1',[Number(one(d.id,['0','1','2','3']))]);await log('Savollar o‘chirildi','Bo‘lim '+(Number(d.id)+1))},
 }
 if(Object.hasOwn(sqlActions,action)){const extra=await sqlActions[action]();return save({...await view(),...extra})}

 check(d.rev===doc.rev,'Ma’lumot o‘zgardi. Yangilang va qayta urinib ko‘ring.',409)
 let invite=''
 if(action==='post'){
  check(can('news'));const p=d.id?find(doc.posts):{id:id()}
  check(!p.live,'Avval arxivlang',409)
  Object.assign(p,{title:val(d.title,120,3),body:val(d.body,5000,10),author:me.id,time:now,live:false})
  if(!d.id)doc.posts.unshift(p);await log('Qoralama',p.title)
 }else if(action==='publish'){
  check(root());const p=find(doc.posts)
  check(p.live||p.author!==me.id,'Muallif o‘z e’lonini tasdiqlay olmaydi',409)
  p.live=!p.live;p.time=now;await log(p.live?'E’lon qilindi':'Arxivlandi',p.title)
 }else if(action==='profile'){
  check(eq(pw(d.current,me.salt),me.password),'Eski parol noto‘g‘ri')
  const salt=id();me.password=pw(d.password,salt);me.salt=salt;await log('Parol yangilandi')
 }else{
  check(root())
  if(action==='settings'){
   const email=val(d.email,120,0),deadline=val(d.deadline,40,0)
   check(!email||/^[\w.+-]+@[\w.-]+\.[A-Za-z]+$/.test(email),'Email xato',422)
   check(!deadline||Number.isFinite(Date.parse(deadline)),'Sana xato',422)
   if(d.official===true&&!doc.config.official)check(!(await q('SELECT 1 FROM applicants LIMIT 1')).length,'Avval sinov ma’lumotlarini tozalang',409)
   doc.config={email,deadline,notice:val(d.notice,250,0),accept:d.accept===true,exam:d.exam===true,official:d.official===true};await log('Sozlamalar saqlandi')
  }else if(action==='wipe'){
   check(!doc.config.official,'Rasmiy mavsumda tozalash taqiqlangan',409)
   check(d.word==='TOZALASH','TOZALASH so‘zini yozing',422)
   const files=(await q('SELECT id FROM files')).map(f=>f.id)
   await q('TRUNCATE appeals,results,marks,attempts,events,versions,files,tickets,sessions,otp,apps,applicants')
   await log('Sinov ma’lumotlari tozalandi');doc.rev++
   return {...save(await view()),files}
  }else if(action==='topics'){
   const t=val(d.text,900,10).split('\n').map(x=>x.trim()).filter(Boolean)
   check(t.length===3&&t.every(x=>x.length<=250),'Aynan 3 ta mavzu yozing',422);doc.topics=t;await log('Esse mavzulari saqlandi')
  }else if(action==='revoke'){
   const s=find(doc.sessions);doc.sessions=doc.sessions.filter(x=>x!==s);await log('Sessiya tugatildi',doc.users.find(x=>x.id===s.user)?.login)
  }else if(['invite','access','toggle','reset'].includes(action)){
   let u
   if(action==='invite'){
    const login=loginName(d.login);check(!doc.users.some(x=>x.login===login),'Login band',409)
    u={id:id(),login,active:true};doc.users.push(u)
   }else{u=find(doc.users);check(me.id!==u.id,'O‘z huquqingizni o‘zgartira olmaysiz')}
   if(action==='toggle')u.active=!u.active
   if(action==='invite'||action==='access'){u.role=one(d.role,['admin','super']);u.rights=rights.filter(p=>Array.isArray(d.rights)&&d.rights.includes(p))}
   if(action==='invite'||action==='reset'){invite=id();u.invite=hash(invite).toString('hex');u.until=now+86400000;delete u.password}
   doc.sessions=doc.sessions.filter(s=>s.user!==u.id)
   await log(({invite:'Taklif yaratildi',access:'Ruxsatlar yangilandi',reset:'Kirish yangilandi',toggle:u.active?'Faollashtirildi':'Bloklandi'})[action],u.login)
  }else check(false)
 }
 doc.rev++
 return save({...await view(),invite})
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private,no-store')
 const token=req.cookies?.['__Host-stip']||''
 try{
  if(req.method==='GET'){
   const action=one(req.query.action||'public',['public','status','counts','file'])
   if(action==='counts'){res.setHeader('Cache-Control','public,max-age=0,s-maxage=10');return res.status(200).json(await tx(counts))}
   if(action==='public')return res.status(200).json(await tx(async q=>{
    const d=await readDoc(q),{notice,email,deadline,official}=d.config
    return {notice,email,deadline,official:!!official,accept:accepting(d.config),counts:await counts(q),posts:d.posts.filter(x=>x.live).map(({id,time,title,body})=>({id,time,title,body}))}
   }))
   if(action==='file'){
    const fid=String(req.query.id||'')
    await tx(async q=>{
     const doc=await readDoc(q),s=doc.sessions.find(s=>s.token===hash(token).toString('hex')&&s.end>Date.now()),me=doc.users.find(u=>u.id===s?.user&&u.active)
     check(me&&(me.role==='super'||me.rights.includes('applications')))
     const [f]=await q('SELECT f.id,a.code FROM files f JOIN apps a USING(uid) WHERE f.id=$1 AND a.version>0',[fid]);check(f,'Fayl topilmadi',404)
     await audit(q,me.login,'Hujjat yuklandi',f.code)
    })
    return sendPdf(res,await loadFile(fid),'hujjat')
   }
   return res.status(200).json((await tx(async q=>run(q,await readDoc(q),{action},token))).body)
  }
  check(req.method==='POST'&&req.headers['x-control']==='1'&&req.headers['sec-fetch-site']==='same-origin')
  const d=req.body
  check(d&&typeof d==='object'&&JSON.stringify(d).length<70000,'So‘rov juda katta',413)
  check(d.action!=='status','Topilmadi',404)
  if(['login','register'].includes(d.action))await limit('staff-ip:'+clientIp(req),30,600000)
  const out=await tx(async q=>{
   const doc=await readDoc(q,true),out=await run(q,doc,d,token)
   if(out.dirty)await writeDoc(q,doc)
   return out
  })
  if(out.files)await removeFiles(out.files).catch(e=>console.error('blob-del',e.name))
  if(out.cookie!==undefined)res.setHeader('Set-Cookie','__Host-stip='+out.cookie+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+(out.cookie?14400:0))
  return res.status(out.status||200).json(out.body)
 }catch(e){return fail(res,e)}
}
