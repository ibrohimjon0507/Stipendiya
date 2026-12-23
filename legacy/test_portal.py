import os,tempfile,unittest,io
from cryptography.fernet import Fernet
tmp=tempfile.TemporaryDirectory()
os.environ.update(PORTAL_KEY=Fernet.generate_key().decode(),TEST_DB=tmp.name+'/db')
from server import app,connect,digest,stamp,grade,enc
from fastapi.testclient import TestClient
from pypdf import PdfWriter
from rules import ranking,plans,money_round
def client():return TestClient(app,headers={'X-Portal':'1'})
def staff(name,role):
    c=client()
    with connect() as db:
        db.execute('INSERT INTO staff(login,role) VALUES(?,?)',(name,role))
        db.execute('INSERT INTO sessions VALUES(?,?,?,?)',(digest(name),name,role,stamp()+200))
    c.cookies.set('sid',name);return c
p='/api/v1/'
def post(c,url,d,status=200):
    r=c.post(p+url,json=d)
    assert r.status_code==status,(url,r.status_code,r.text)
    return r.json()
class Tests(unittest.TestCase):
 def test_grade(self):
    assert grade([10,16,18],20)==None
    assert str(money_round(grade([10,16,18,14,17],20)))=='15.67'
 def test_rank(self):
    rows=[dict(track='BA',code=str(i),E=15,T=21 if i<339 else 20) for i in range(343)]
    rows.extend([dict(track='BA',code='low',E=8.99,T=18),dict(track='MA',code='other',E=9,T=18)])
    assert sum(x['passed'] for x in ranking(rows,'BA'))==343
    assert len(ranking(rows,'MA'))==1
    assert ranking([dict(track='MA',code='ok',E=14,T=16,L=25,S=15)],'MA',True)[0]['score']==70
 def test_plans(self):
    a=[r for t,n in [('BA',170),('MA',37)] for i in range(n) for r in plans(t+str(i))]
    assert len(a)==2070 and sum(r[3] for r in a)==2255000000
    assert a[0][2]=='2027-09-24' and a[-1][1]=='2028-06'
 def test_portal(self):
    c=client();guest=client()
    assert 'LOCAL_SERVER' in c.get('/').text
    assert guest.get(p+'queue').status_code==403
    d=dict(phone='+998000000001')
    otp=post(c,'otp',d)
    post(c,'otp',d,429)
    post(c,'verify',dict(**d,code='bad'),401)
    post(c,'verify',{**d,**otp})
    post(c,'verify',{**d,**otp},401)
    post(c,'start',dict(kind='essay'),403)
    post(c,'draft',dict(membership='x'),422)
    data=dict(name='Test',surname='Example',track='Bakalavriat',course='4',uni='Test',major='IT',region='Test',title='Test',award='Test',category='Test',date='2026-01-01')
    for kind,n in [('project',3),('project',2),('grades',1),('proof',1)]:
        b=io.BytesIO();pdf=PdfWriter()
        for i in range(n):pdf.add_blank_page(width=100,height=100)
        pdf.write(b)
        r=c.post(p+'file/'+kind,files={'file':('a.pdf',b.getvalue(),'application/pdf')})
        if n==3:assert r.status_code==422
        else:data[kind]=r.json()['id']
    sub=dict(key='first',data=data,consents=dict(ok0='on',ok1='on',ok2='on'),version=0)
    url='applications/1/versions'
    post(c,url,sub,422);data['course']='3'
    r=post(c,url,sub);assert r==post(c,url,sub)
    code=r['code']
    data['name']='Draft';post(c,'draft',data)
    mod=staff('mod','staff')
    assert mod.get(p+'queue').json()['items'][0]['data']['name']=='Test'
    es=[staff('exp'+str(i),'expert') for i in range(3)]
    post(mod,'moderate',dict(code=code,status='Tasdiqlandi',version=1,reason=''))
    post(c,'start',dict(kind='test'),403)
    for kind in ['essay','test']:
        post(c,'start',dict(kind=kind))
        run=c.get(p+'me').json()['run']
        assert 'key' not in str(run) and len(run['questions'])==(25 if kind=='test' else 0)
        post(c,'answer',dict(kind=kind,text='sample',topic='abc',answers={},flags={},done=True,version=0))
    for e in es:
        assert e.get(p+'files/'+data['project']).status_code==403
        assert set(e.get(p+'jobs').json()[0])=={'code','topic','text'}
        mark=dict(code=code,conflict='on',**{'c'+str(i):'75%' for i in range(4)},**{'r'+str(i):'OK' for i in range(4)})
        post(e,'grade',mark);post(e,'grade',mark,409)
    chair=staff('chair','chair')
    post(chair,'publish',dict(code=code));post(chair,'publish',dict(code=code),409)
    assert guest.get(p+'results').json()==[]
    post(staff('second','chair'),'publish',dict(code=code))
    assert guest.get(p+'results').json()[0]['score']==15
    post(c,'appeal',dict(text='Tekshiruv uchun'))
if __name__=='__main__':unittest.main(verbosity=2)
