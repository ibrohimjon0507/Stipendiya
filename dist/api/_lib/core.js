// Shared helpers: errors, validation, encryption, database, private files.
import {randomBytes,scrypt,createHash,createHmac,timingSafeEqual,createCipheriv,createDecipheriv} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import path from 'node:path'
import pg from 'pg'

export const id=()=>randomBytes(20).toString('hex')
export const hash=s=>createHash('sha256').update(String(s)).digest()
export const eq=(a,b)=>timingSafeEqual(hash(a),hash(b))
export function check(ok,msg='Ruxsat yo‘q',code=403){if(!ok)throw Object.assign(Error(msg),{codeHTTP:code})}
export function val(x,n=100,min=1){check(typeof x==='string'&&x.trim().length>=min&&x.length<=n,'Maydonni tekshiring',422);return x.trim()}
export function one(x,arr){check(arr.includes(x),'Noto‘g‘ri qiymat',422);return x}

export const studentPassword=(p,salt)=>new Promise((ok,no)=>scrypt(String(p),salt,64,(e,k)=>e?no(e):ok(k.toString('hex'))))
export const emailUid=e=>digest('email:'+e)
export function emailValue(x){const e=val(x,120,5).toLowerCase();check(/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(e),'E-pochta xato',422);return e}
const key=()=>hash(process.env.PORTAL_SECRET)
export const digest=s=>createHmac('sha256',key()).update(String(s)).digest('hex')
export function sealBytes(bytes){
 const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key(),iv)
 const b=Buffer.concat([c.update(bytes),c.final()])
 return Buffer.concat([iv,c.getAuthTag(),b])
}
export function openBytes(b){
 const c=createDecipheriv('aes-256-gcm',key(),b.subarray(0,12))
 c.setAuthTag(b.subarray(12,28))
 return Buffer.concat([c.update(b.subarray(28)),c.final()])
}
export const seal=x=>sealBytes(JSON.stringify(x))
export const open=b=>b?JSON.parse(openBytes(b).toString()):null

const schema=`
CREATE TABLE IF NOT EXISTS kv(k text PRIMARY KEY,v bytea NOT NULL);
CREATE TABLE IF NOT EXISTS limits(bucket text NOT NULL,ts bigint NOT NULL);
CREATE INDEX IF NOT EXISTS limits_i ON limits(bucket,ts);
CREATE TABLE IF NOT EXISTS otp(uid text PRIMARY KEY,digest text NOT NULL,created bigint NOT NULL,tries int NOT NULL);
CREATE TABLE IF NOT EXISTS applicants(uid text PRIMARY KEY,profile bytea NOT NULL,created bigint NOT NULL,salt text,password text);
CREATE TABLE IF NOT EXISTS sessions(token text PRIMARY KEY,uid text NOT NULL REFERENCES applicants,expires bigint NOT NULL);
CREATE TABLE IF NOT EXISTS apps(uid text PRIMARY KEY REFERENCES applicants,id text UNIQUE NOT NULL,code text UNIQUE,number text UNIQUE,
 track text,course text,region int,status text,version int NOT NULL DEFAULT 0,reason bytea,draft bytea,submitted bigint);
CREATE TABLE IF NOT EXISTS versions(uid text NOT NULL REFERENCES apps,v int NOT NULL,created bigint NOT NULL,body bytea NOT NULL,PRIMARY KEY(uid,v));
CREATE TABLE IF NOT EXISTS events(id bigserial PRIMARY KEY,uid text NOT NULL REFERENCES apps,time bigint NOT NULL,status text NOT NULL,reason bytea);
CREATE INDEX IF NOT EXISTS events_i ON events(uid);
CREATE TABLE IF NOT EXISTS files(id text PRIMARY KEY,uid text NOT NULL REFERENCES applicants,kind text NOT NULL,name bytea NOT NULL,size int NOT NULL,created bigint NOT NULL);
CREATE INDEX IF NOT EXISTS files_i ON files(uid);
CREATE TABLE IF NOT EXISTS attempts(uid text NOT NULL REFERENCES apps,kind text NOT NULL,expires bigint NOT NULL,v int NOT NULL DEFAULT 0,body bytea NOT NULL,
 done boolean NOT NULL DEFAULT false,points int,PRIMARY KEY(uid,kind));
CREATE TABLE IF NOT EXISTS marks(uid text NOT NULL REFERENCES apps,expert text NOT NULL,total numeric NOT NULL,body bytea NOT NULL,created bigint NOT NULL,PRIMARY KEY(uid,expert));
CREATE TABLE IF NOT EXISTS results(uid text PRIMARY KEY REFERENCES apps,score numeric NOT NULL,author text NOT NULL,confirmed text,time bigint NOT NULL);
CREATE TABLE IF NOT EXISTS appeals(uid text PRIMARY KEY REFERENCES apps,time bigint NOT NULL,body bytea NOT NULL,decision bytea);
CREATE TABLE IF NOT EXISTS tickets(id text PRIMARY KEY,uid text NOT NULL REFERENCES applicants,type text NOT NULL,body bytea NOT NULL,time bigint NOT NULL,reply bytea);
CREATE INDEX IF NOT EXISTS tickets_i ON tickets(uid);
CREATE TABLE IF NOT EXISTS questions(id text PRIMARY KEY,section int NOT NULL,body bytea NOT NULL,time bigint NOT NULL);
CREATE TABLE IF NOT EXISTS audit(id bigserial PRIMARY KEY,time bigint NOT NULL,who text NOT NULL,action text NOT NULL,target text NOT NULL);
`
let pool,ready
export function database(){
 const url=process.env.DATABASE_URL||process.env.POSTGRES_URL
 check(url&&process.env.PORTAL_SECRET,'Xizmat sozlanmagan',503)
 pool??=new pg.Pool({connectionString:url,max:4,idleTimeoutMillis:10000,connectionTimeoutMillis:8000})
 return pool
}
async function migrate(){
 const c=await database().connect()
 try{
  await c.query('BEGIN')
  await c.query('SELECT pg_advisory_xact_lock(27028)')
  await c.query(schema)
  await c.query('COMMIT')
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}
 finally{c.release()}
}
// Runs fn inside one transaction. q returns rows; q.n returns the affected row count.
export async function tx(fn){
 ready??=migrate().catch(e=>{ready=null;throw e})
 await ready
 const c=await database().connect()
 const q=async(sql,p=[])=>(await c.query(sql,p)).rows
 q.n=async(sql,p=[])=>(await c.query(sql,p)).rowCount
 try{
  await c.query('BEGIN')
  const out=await fn(q)
  await c.query('COMMIT')
  return out
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}
 finally{c.release()}
}
export async function closeDatabase(){await pool?.end();pool=null;ready=null}
// Committed separately, so a rejected request still counts.
export async function limit(bucket,max,windowMs,now=Date.now()){
 const b=digest('limit:'+bucket)
 const n=await tx(async q=>{
  await q('SELECT pg_advisory_xact_lock(hashtext($1))',[b])
  const [r]=await q('SELECT count(*)::int n FROM limits WHERE bucket=$1 AND ts>$2',[b,now-windowMs])
  if(r.n<max)await q('INSERT INTO limits VALUES($1,$2)',[b,now])
  if(Math.random()<.02)await q('DELETE FROM limits WHERE ts<$1',[now-86400000])
  return r.n
 })
 check(n<max,'Urinishlar ko‘payib ketdi. Keyinroq urinib ko‘ring',429)
}
export const audit=(q,who,action,target='')=>q('INSERT INTO audit(time,who,action,target) VALUES($1,$2,$3,$4)',[Date.now(),who,action,target])

const blobName=fid=>'files/'+one(fid,[/^[a-f0-9]{40}$/.test(fid)?fid:null])+'.bin'
export async function storeFile(fid,bytes){
 const name=blobName(fid),data=sealBytes(bytes)
 if(process.env.FILES_DIR){const p=path.join(process.env.FILES_DIR,name);await mkdir(path.dirname(p),{recursive:true});return writeFile(p,data)}
 const {put}=await import('@vercel/blob')
 await put(name,data,{access:'private',addRandomSuffix:false,contentType:'application/octet-stream'})
}
export async function loadFile(fid){
 const name=blobName(fid)
 if(process.env.FILES_DIR)return openBytes(await readFile(path.join(process.env.FILES_DIR,name)))
 const {get}=await import('@vercel/blob')
 const b=await get(name,{access:'private'})
 check(b?.stream,'Fayl topilmadi',404)
 return openBytes(Buffer.from(await new Response(b.stream).arrayBuffer()))
}

export async function removeFiles(ids){
 if(!ids.length||process.env.FILES_DIR)return
 const {del}=await import('@vercel/blob')
 for(let i=0;i<ids.length;i+=500)await del(ids.slice(i,i+500).map(blobName))
}

// The staff record: accounts, sessions, news and settings. Few writers, so one locked row is enough.
export const initial=()=>({users:[],sessions:[],posts:[],limits:[],rev:0,topics:[],config:{notice:'',email:'',accept:true,deadline:'',official:false,exam:true}})
export async function readDoc(q,lock=false){
 if(lock)await q("INSERT INTO kv VALUES('staff',$1) ON CONFLICT DO NOTHING",[seal(initial())])
 const [r]=await q("SELECT v FROM kv WHERE k='staff'"+(lock?' FOR UPDATE':''))
 return r?open(r.v):initial()
}
export const writeDoc=(q,doc)=>q("UPDATE kv SET v=$1 WHERE k='staff'",[seal(doc)])
export const accepting=(c,now=Date.now())=>!!c.accept&&(!c.deadline||Date.parse(c.deadline)>now)

export const quota=[8,4,5,8]
export const demoTopics=['Talabalar uchun kutubxonani qanday yaxshilash mumkin?','Hududlarda raqamli savodxonlikni oshirish','Suvni tejashga qaratilgan mahalliy tashabbus']
// Three marks within a third of the scale, or five with the extremes dropped.
export function grade(values,max=20){
 const v=values.map(Number).sort((a,b)=>a-b)
 if(v.length===3&&(v[2]-v[0])*3<=max)return (v[0]+v[1]+v[2])/3
 if(v.length>=5){const m=v.slice(0,5).slice(1,-1);return (m[0]+m[1]+m[2])/3}
 return null
}
export const round2=n=>Math.round((n+1e-9)*100)/100
export async function closeAttempt(q,row){
 const run=open(row.body)
 const points=row.kind==='test'?run.questions.filter((x,i)=>x.key===run.answers[i]).length:null
 await q('UPDATE attempts SET done=true,points=$3 WHERE uid=$1 AND kind=$2 AND NOT done',[row.uid,row.kind,points])
}
export async function expire(q,uid){
 const rows=await q('SELECT * FROM attempts WHERE NOT done AND expires<$1'+(uid?' AND uid=$2':'')+' FOR UPDATE',uid?[Date.now()-5000,uid]:[Date.now()-5000])
 for(const r of rows)await closeAttempt(q,r)
}
export const clientIp=req=>String(req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||'local').split(',')[0].trim()
export function fail(res,e){
 if(!e.codeHTTP)console.error(e.code||e.name,e.message)
 return res.status(e.codeHTTP||503).json({error:e.codeHTTP?e.message:'Xizmat vaqtincha ishlamayapti. Sahifani yangilang.'})
}
export function sendPdf(res,bytes,name){
 res.setHeader('Content-Type','application/pdf')
 res.setHeader('Content-Disposition','attachment; filename="'+name+'.pdf"')
 res.setHeader('X-Content-Type-Options','nosniff')
 return res.status(200).send(bytes)
}
