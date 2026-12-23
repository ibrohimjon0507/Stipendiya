"""Local integration environment. Synthetic data only."""
from fastapi import FastAPI,HTTPException,Request,Response,UploadFile,Depends
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from cryptography.fernet import Fernet
from pypdf import PdfReader
from pathlib import Path
from datetime import datetime, timezone, timedelta
from rules import grade,money_round
import sqlite3,os,time,json,secrets,hashlib,hmac,base64,re,io,random,sys,getpass

base=Path(__file__).resolve().parent
db=os.getenv('TEST_DB',str(base/'local.sqlite'))
key=os.environ.get('PORTAL_KEY')
if not key:raise SystemExit('PORTAL_KEY kerak. README.md ni o‘qing.')
cipher=Fernet(key.encode())
def enc(x):return cipher.encrypt(json.dumps(x,ensure_ascii=False).encode())
def dec(x):return json.loads(cipher.decrypt(x)) if x else None
def digest(x):return hmac.new(key.encode(),x.encode(),'sha256').hexdigest()
def stamp():return int(time.time())
def local():return datetime.now(timezone(timedelta(hours=5))).strftime('%d.%m.%Y %H:%M:%S')
def connect():
    c=sqlite3.connect(db,timeout=10,check_same_thread=False)
    c.row_factory=sqlite3.Row
    c.execute('PRAGMA foreign_keys=ON')
    return c
with connect() as init:init.executescript((base/'schema.sql').read_text())
init.close()
def transaction():
    c=connect()
    try:
        with c:
            c.execute('BEGIN IMMEDIATE')
            yield c
    finally:c.close()
def need(ok,msg='Ruxsat yo‘q',status=403):
    if not ok:raise HTTPException(status,msg)
def audit(c,who,action,obj=''):c.execute('INSERT INTO audit VALUES(?,?,?,?)',(stamp(),who,action,obj))
def password(login,p):return hashlib.scrypt(p.encode(),salt=digest(login).encode(),n=16384,r=8,p=1)
def totp(seed,t):
    h=hmac.digest(seed,t.to_bytes(8,'big'),'sha1')
    i=h[-1]&15
    return f'{(int.from_bytes(h[i:i+4],"big")&2147483647)%1000000:06}'
if __name__=='__main__':
    _,login,role=sys.argv
    need(role in ['staff','expert','chair'])
    pw=getpass.getpass('Parol (12+): ')
    if len(pw)<12:raise SystemExit('Parol qisqa')
    seed=secrets.token_bytes(20)
    with connect() as c:c.execute('INSERT INTO staff VALUES(?,?,?,?,0)',(login,role,password(login,pw),cipher.encrypt(seed)))
    print('TOTP:',base64.b32encode(seed).decode())
    sys.exit()
app=FastAPI(title='Stipendiya · local',version='0.1')
api='/api/v1/'
@app.middleware('http')
async def protection(req,call):
    if req.method=='POST' and (req.headers.get('X-Portal')!='1' or req.headers.get('sec-fetch-site')=='cross-site'):return Response(status_code=403)
    res=await call(req)
    res.headers.update({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','X-Robots-Tag':'noindex','X-Request-ID':secrets.token_hex(12)})
    return res
def user(req,c,*roles):
    u=c.execute('SELECT * FROM sessions WHERE token=? AND expires>?',(digest(req.cookies.get('sid','')),stamp())).fetchone()
    if roles:need(u and u['role'] in roles)
    return u
def login(c,res,uid,role):
    t=secrets.token_urlsafe(32)
    c.execute('DELETE FROM sessions WHERE uid=? OR expires<=?',(uid,stamp()))
    c.execute('INSERT INTO sessions VALUES(?,?,?,?)',(digest(t),uid,role,stamp()+14400))
    res.set_cookie('sid',t,max_age=14400,httponly=True,samesite='strict')
    audit(c,uid,'login')
    return {'role':role}
def limit(c,req):
    ip=digest(req.client.host)
    c.execute('DELETE FROM limits WHERE ts<?',(stamp()-600,))
    need(c.execute('SELECT count(*) FROM limits WHERE ip=?',(ip,)).fetchone()[0]<30,'Keyinroq urinib ko‘ring',429)
    c.execute('INSERT INTO limits VALUES(?,?)',(ip,stamp()))
@app.post(api+'otp')
def otp(d:dict,req:Request,c=Depends(transaction)):
    limit(c,req)
    p=d.get('phone','')
    need(re.fullmatch(r'[+]99800[0-9]{7}',p),'Faqat sinov raqami',422)
    uid=digest(p)
    need(not c.execute('SELECT 1 FROM otp WHERE phone=? AND created>?',(uid,stamp()-60)).fetchone(),'60 soniya kuting',429)
    code=str(100000+secrets.randbelow(900000))
    c.execute('REPLACE INTO otp VALUES(?,?,?,5)',(uid,digest(uid+code),stamp()))
    return {'code':code}
@app.post(api+'verify')
def verify(d:dict,req:Request,res:Response,c=Depends(transaction)):
    uid=digest(d.get('phone',''))
    row=c.execute('SELECT * FROM otp WHERE phone=? AND tries>0 AND created>?',(uid,stamp()-300)).fetchone()
    need(row,'Yangi kod oling',401)
    if not hmac.compare_digest(row['digest'],digest(uid+d.get('code',''))):
        c.execute('UPDATE otp SET tries=tries-1 WHERE phone=?',(uid,));c.commit()
        raise HTTPException(401,'Kod xato')
    c.execute('DELETE FROM otp WHERE phone=?',(uid,))
    return login(c,res,uid,'student')
@app.post(api+'staff')
def staff(d:dict,req:Request,res:Response,c=Depends(transaction)):
    limit(c,req);c.commit();c.execute('BEGIN IMMEDIATE')
    who=d.get('login','')
    row=c.execute('SELECT * FROM staff WHERE login=?',(who,)).fetchone()
    t=stamp()//30
    need(row and row['last']<t and hmac.compare_digest(password(who,d.get('password','')),row['password']) and hmac.compare_digest(totp(cipher.decrypt(row['seed']),t),d.get('totp','')),'Login, parol yoki kod xato',401)
    c.execute('UPDATE staff SET last=? WHERE login=?',(t,who))
    return login(c,res,who,row['role'])
@app.post(api+'logout')
def logout(req:Request,res:Response,c=Depends(transaction)):
    c.execute('DELETE FROM sessions WHERE token=?',(digest(req.cookies.get('sid','')),));res.delete_cookie('sid');return {}
def record(c,uid,private=False):
    expire(c)
    a=c.execute('SELECT * FROM applications WHERE uid=?',(uid,)).fetchone()
    if not a:return {}
    v=c.execute('SELECT * FROM versions WHERE uid=? AND v=?',(uid,a['version'])).fetchone()
    out=dict(code=a['code'],version=a['version'],reason=dec(a['reason']),status=a['status'])
    if v:out.update(data=dec(v['body'])['data'],time=v['created'])
    if private:out.update(draft=dec(a['draft']))
    for x in c.execute('SELECT * FROM attempts WHERE uid=?',(uid,)):
        out[x['kind']+'Done']=bool(x['done'])
        if private and not x['done']:
            run=dec(x['body'])
            for q in run['questions']:q.pop('key',None)
            out['run']=dict(**run,end=x['expires']*1000,version=x['v'],now=stamp()*1000)
    p=c.execute('SELECT * FROM publications WHERE code=?',(a['code'],)).fetchone()
    if p and p['confirmed']:out['score']=p['score']
    if p and not private:out['pending']=not p['confirmed']
    appeal=c.execute('SELECT * FROM appeals WHERE uid=?',(uid,)).fetchone()
    if appeal:out['appeal']=dec(appeal['body'])
    return out
@app.get(api+'me')
def me(req:Request,c=Depends(transaction)):
    u=user(req,c)
    if not u:return {}
    return dict(role=u['role'],**(record(c,u['uid'],True) if u['role']=='student' else {}))
fields='surname name father email track course uni major region title category date award grades proof project'.split()
def validate(d,full=False):
    need(isinstance(d,dict) and set(d)<=set(fields) and all(isinstance(x,str) and len(x)<=150 for x in d.values()),'Maydonlar xato',422)
    if full:
        need(all(d.get(k,'').strip() for k in fields if k not in ['father','email']) and min(len(d[k].strip()) for k in ['surname','name'])>=2,'Majburiy maydonlar bo‘sh',422)
        need(d['course'] in {'Bakalavriat':['1','2','3'],'Magistratura':['1']}.get(d['track'],[]),'Kurs mos emas',422)
        need(not d.get('email') or re.fullmatch(r'[^@ ]+@[^@ ]+\.[^@ ]+',d['email']),'E-pochta xato',422)
def prepare(c,req):
    uid=user(req,c,'student')['uid']
    c.execute('INSERT OR IGNORE INTO applications(uid) VALUES(?)',(uid,))
    a=c.execute('SELECT * FROM applications WHERE uid=?',(uid,)).fetchone()
    need(a['status'] not in ['Tasdiqlandi','Rad etildi'],'Ariza yopilgan',409)
    return uid,a
@app.post(api+'draft')
def draft(d:dict,req:Request,c=Depends(transaction)):
    uid,a=prepare(c,req);validate(d)
    c.execute('UPDATE applications SET draft=? WHERE uid=?',(enc(d),uid));return {}
@app.post(api+'file/{kind}')
def upload(kind:str,file:UploadFile,req:Request,c=Depends(transaction)):
    uid,a=prepare(c,req);need(kind in ['grades','proof','project'])
    b=file.file.read(5242881)
    need(len(b)<=5242880 and b.startswith(b'%PDF-') and file.content_type=='application/pdf','PDF 5 MB gacha',422)
    try:
        pdf=PdfReader(io.BytesIO(b),strict=True)
        pages=len(pdf.pages)
    except Exception:raise HTTPException(422,'PDF o‘qilmadi')
    need(pages>0 and (kind!='project' or pages<=2),f'Loyiha {pages} bet. Iltimos, 2 betgacha qisqartiring.',422)
    token=secrets.token_hex(12)
    c.execute('INSERT INTO files VALUES(?,?,?,?)',(token,uid,kind,cipher.encrypt(b)))
    return {'id':token}
@app.get(api+'files/{fid}')
def download(fid:str,req:Request,c=Depends(transaction)):
    u=user(req,c,'student','staff')
    x=c.execute('SELECT * FROM files WHERE id=?',(fid,)).fetchone()
    need(x and (x['uid']==u['uid'] or u['role']=='staff' and fid in (record(c,x['uid']).get('data') or {}).values()))
    return Response(cipher.decrypt(x['body']),media_type='application/pdf',headers={'Content-Disposition':'attachment; filename=document.pdf'})
@app.post(api+'applications/1/versions')
def submit(d:dict,req:Request,c=Depends(transaction)):
    uid,a=prepare(c,req)
    validate(d.get('data'),True);body=d['data']
    need(set(d)=={'data','key','version','consents'} and set(d['consents'])<=set(['ok0','ok1','ok2','ok3']) and all(d['consents'].get('ok'+str(i))=='on' for i in range(3)),'Rozilik kerak',422)
    old=c.execute('SELECT * FROM versions WHERE nonce=?',(d['key'],)).fetchone()
    if old:
        need(old['uid']==uid and dec(old['body'])==d,'Kalit band',409)
        return dict(code=a['code'],version=old['v'],submitted_at=old['created'])
    need(d['version']==a['version'],'Arizani qayta oching',409)
    for k in ['grades','proof','project']:need(c.execute('SELECT 1 FROM files WHERE id=? AND uid=? AND kind=?',(body[k],uid,k)).fetchone(),'Ilova topilmadi',422)
    prefix='BA' if body['track']=='Bakalavriat' else 'MA'
    code=a['code'] or prefix+'-27-'+secrets.token_hex(4).upper()
    need(code.startswith(prefix),'Bosqichni o‘zgartirish mumkin emas',409)
    v=a['version']+1;t=local()
    c.execute("UPDATE applications SET version=?,code=?,status='Tekshiruvda',draft=NULL,reason=NULL WHERE uid=?",(v,code,uid))
    c.execute('INSERT INTO versions VALUES(?,?,?,?,?)',(uid,v,t,enc(d),d['key']))
    audit(c,uid,'submit',code);return dict(code=code,version=v,submitted_at=t)
@app.get(api+'queue')
def queue(req:Request,c=Depends(transaction)):
    u=user(req,c,'staff','chair')
    return dict(items=[record(c,x[0]) for x in c.execute('SELECT uid FROM applications WHERE version>0')],messages=[dec(x[0]) for x in c.execute('SELECT body FROM messages')])
@app.post(api+'moderate')
def moderate(d:dict,req:Request,c=Depends(transaction)):
    u=user(req,c,'staff');s=d['status']
    need(s=='Tasdiqlandi' or s in ['Tuzatish kerak','Rad etildi'] and d['reason'].strip())
    need(c.execute("UPDATE applications SET status=?,reason=? WHERE code=? AND version=? AND status='Tekshiruvda'",(s,enc(d['reason']),d['code'],d['version'])).rowcount,'Ariza o‘zgargan',409)
    audit(c,u['uid'],s,d['code']);return {}
@app.post(api+'contact')
def contact(d:dict,req:Request,c=Depends(transaction)):
    limit(c,req);need(set(d)=={'type','body'} and 10<=len(d['body'])<=2000)
    c.execute('INSERT INTO messages VALUES(?)',(enc(d),));return {}
@app.post(api+'news')
def news(d:dict,req:Request,c=Depends(transaction)):
    u=user(req,c,'staff');c.execute('INSERT INTO news VALUES(?,?,?)',(d['title'],d['body'],local()));audit(c,u['uid'],'news');return {}
@app.get(api+'news')
def archive(c=Depends(transaction)):return [dict(title=x[0],body=x[1],time=x[2]) for x in c.execute('SELECT * FROM news ORDER BY rowid DESC')]

def assign(c,code,n):
    c.execute("INSERT OR IGNORE INTO assignments SELECT ?,login FROM staff WHERE role='expert' ORDER BY login LIMIT ?",(code,n))
def close(c,uid,kind):
    x=c.execute('SELECT * FROM attempts WHERE uid=? AND kind=?',(uid,kind)).fetchone()
    if not x or x['done']:return
    run=dec(x['body'])
    score=sum(q['key']==run['answers'].get(str(i)) for i,q in enumerate(run['questions']))
    c.execute('UPDATE attempts SET done=1,points=? WHERE uid=? AND kind=?',(score,uid,kind))
    if kind=='essay':assign(c,c.execute('SELECT code FROM applications WHERE uid=?',(uid,)).fetchone()[0],3)
    audit(c,uid,'finish',kind)
def expire(c):
    for x in c.execute('SELECT uid,kind FROM attempts WHERE done=0 AND expires<=?',(stamp(),)).fetchall():close(c,*x)
@app.post(api+'start')
def start(d:dict,req:Request,c=Depends(transaction)):
    uid=user(req,c,'student')['uid']
    kind=d['kind'];expire(c);a=record(c,uid)
    need(a.get('status')=='Tasdiqlandi' and (kind=='essay' or kind=='test' and a.get('essayDone')))
    questions=[]
    if kind=='test':
        for i in range(25):
            m=i+11;n=3+i%7;opts=[n*m,n+m,n*m+1,n*m-m];random.SystemRandom().shuffle(opts)
            questions.append(dict(text=f'{m} ta guruhda {n} nafardan talaba bor. Jami nechta talaba bor?',options=opts,key=opts.index(m*n)))
        random.SystemRandom().shuffle(questions)
    body=dict(text='',topic='',questions=questions,answers={},flags={})
    need(c.execute('INSERT OR IGNORE INTO attempts VALUES(?,?,?,0,?,0,NULL)',(uid,kind,stamp()+(3600 if kind=='essay' else 2400),enc(body))).rowcount,'Urinish mavjud',409)
    return {}
@app.post(api+'answer')
def answer(d:dict,req:Request,c=Depends(transaction)):
    uid=user(req,c,'student')['uid'];kind=d['kind']
    x=c.execute('SELECT * FROM attempts WHERE uid=? AND kind=?',(uid,kind)).fetchone()
    need(x)
    if x['done'] or x['expires']<=stamp():
        close(c,uid,kind);return dict(done=True,version=x['v'])
    need(x['v']==d['version'],'Versiya o‘zgardi. Sahifani yangilang.',409)
    b=dec(x['body'])
    if kind=='essay':
        need(len(d['text'])<=30000 and len(d['topic'])<=200)
        b.update(text=d['text'],topic=d['topic'])
    else:
        need(all(i in map(str,range(25)) and type(j)==int and j in range(4) for i,j in d['answers'].items()))
        b.update(answers=d['answers'],flags=d['flags'])
    c.execute('UPDATE attempts SET body=?,v=v+1 WHERE uid=? AND kind=?',(enc(b),uid,kind))
    if d['done']:close(c,uid,kind)
    return dict(done=d['done'],version=x['v']+1)
@app.get(api+'jobs')
def jobs(req:Request,c=Depends(transaction)):
    uid=user(req,c,'expert')['uid'];expire(c)
    return [dict(code=x[0],text=dec(x[1])['text'],topic=dec(x[1])['topic']) for x in c.execute("""SELECT a.code,t.body FROM assignments a JOIN applications p ON p.code=a.code JOIN attempts t ON p.uid=t.uid WHERE a.expert=? AND t.kind='essay' AND t.done=1 AND NOT EXISTS (SELECT 1 FROM marks m WHERE m.expert=a.expert AND m.code=a.code)""",(uid,))]
@app.post(api+'grade')
def mark(d:dict,req:Request,c=Depends(transaction)):
    uid=user(req,c,'expert')['uid'];code=d['code']
    need(d.get('conflict')=='on' and c.execute('SELECT 1 FROM assignments WHERE code=? AND expert=?',(code,uid)).fetchone())
    total=0
    for i,m in enumerate([4,6,6,4]):
        v=d.get('c'+str(i))
        need(v in ['0%','25%','50%','75%','100%'] and d.get('r'+str(i),'').strip())
        total+=int(v[:-1])*m/100
    need(c.execute('INSERT OR IGNORE INTO marks VALUES(?,?,?,?)',(code,uid,total,enc(d))).rowcount,'Baho mavjud',409)
    scores=[r[0] for r in c.execute('SELECT total FROM marks WHERE code=?',(code,))]
    if len(scores)==3 and grade(scores,20) is None:assign(c,code,5)
    audit(c,uid,'mark',code);return {}
@app.post(api+'publish')
def publish(d:dict,req:Request,c=Depends(transaction)):
    u=user(req,c,'chair');code=d['code']
    e=grade([r[0] for r in c.execute('SELECT total FROM marks WHERE code=?',(code,))],20)
    t=c.execute("SELECT points FROM attempts JOIN applications USING(uid) WHERE code=? AND kind='test' AND done=1",(code,)).fetchone()
    need(e!=None and t,'Barcha baholar tayyor emas',409)
    score=float(money_round(e+t[0]))
    old=c.execute('SELECT * FROM publications WHERE code=?',(code,)).fetchone()
    if old:
        need(old['author']!=u['uid'] and not old['confirmed'] and old['score']==score,'Boshqa mas’ul tasdiqlashi kerak',409)
        c.execute('UPDATE publications SET confirmed=?,created=? WHERE code=?',(u['uid'],local(),code))
    else:c.execute('INSERT INTO publications VALUES(?,?,?,?,NULL)',(code,score,local(),u['uid']))
    audit(c,u['uid'],'publish',code);return {}
@app.get(api+'results')
def results(c=Depends(transaction)):return [dict(code=x[0],score=x[1],time=x[2],version=1,round='Hududiy') for x in c.execute('SELECT * FROM publications WHERE confirmed IS NOT NULL ORDER BY score DESC')]
@app.post(api+'appeal')
def appeal(d:dict,req:Request,c=Depends(transaction)):
    uid=user(req,c,'student')['uid']
    row=c.execute('SELECT created FROM publications JOIN applications USING(code) WHERE uid=? AND confirmed IS NOT NULL',(uid,)).fetchone()
    need(row and 10<=len(d['text'])<=3000)
    end=datetime.strptime(row[0],'%d.%m.%Y %H:%M:%S')
    for i in range(3):
        end+=timedelta(days=1)
        while end.weekday()>=5:end+=timedelta(days=1)
    need(datetime.strptime(local(),'%d.%m.%Y %H:%M:%S')<=end,'Muddat tugagan',409)
    need(c.execute('INSERT OR IGNORE INTO appeals VALUES(?,?,?)',(uid,stamp(),enc(d['text']))).rowcount,'Murojaat mavjud',409)
    audit(c,uid,'appeal');return {}
@app.get(api+'health')
def health(c=Depends(transaction)):
    expire(c);return {'ok':True}
@app.get('/')
@app.get('/apply')
@app.get('/competition')
@app.get('/news')
@app.get('/login')
@app.get('/results')
@app.get('/contact')
@app.get('/faq')
@app.get('/regulation')
@app.get('/about')
@app.get('/privacy')
def index():
    return HTMLResponse((base/'dist/index.html').read_text(encoding='utf-8').replace('<head>','<head><script>window.LOCAL_SERVER=true</script>'))
app.mount('/',StaticFiles(directory=base/'dist'))

