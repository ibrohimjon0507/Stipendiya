from decimal import Decimal as D, ROUND_HALF_UP
from datetime import date,timedelta

def money_round(n):
    return D(str(n)).quantize(D('.01'),rounding=ROUND_HALF_UP)

def grade(values,maximum):
    values=sorted(map(lambda v:D(str(v)),values))
    if len(values) not in (3,5):return None
    if min(values)<0 or max(values)>maximum:raise ValueError('Ball chegaradan tashqarida')
    if len(values)==3 and (values[-1]-values[0])*3>maximum:return None
    if len(values)==5:values=values[1:-1]
    return sum(values)/3

def ranking(items,track,final=False):
    quota={'BA':170,'MA':37}[track]*(1 if final else 2)
    rows=[]
    for item in items:
        if item['track']!=track:continue
        keys='ETLS' if final else 'ET'
        if any(item.get(k) is None for k in keys):continue
        nums=[D(str(item[k])) for k in keys]
        if any(not 0<=v<=m for v,m in zip(nums,[20,25,35,20])):raise ValueError
        score=money_round(sum(nums))
        if money_round(sum(nums[:2]))<27 or final and score<70:continue
        key=(score,nums[2],nums[0],item.get('extra',0)) if final else (score,)
        rows.append(dict(code=item['code'],score=float(score),key=key))
    rows.sort(key=lambda r:r['key'],reverse=True)
    for i,r in enumerate(rows):
        if i==0 or r['key']!=rows[i-1]['key']:rank=i+1
        r['rank']=rank
        r['passed']=rank<=quota
        r['tie']=final and ((i>0 and rows[i-1]['key']==r['key']) or (i+1<len(rows) and rows[i+1]['key']==r['key']))
        if r['tie']:r['passed']=None
    for r in rows:del r['key']
    return rows

def plans(code,holidays=(),paused=()):
    for i in range(8,18):
        d=date(2027+i//12,i%12+1,25)
        month=d.strftime('%Y-%m')
        while d.weekday()>4 or d in holidays:d-=timedelta(days=1)
        yield code,month,d.isoformat(),{'BA':1000000,'MA':1500000}[code[:2]],'HOLD' if month in paused else 'PLAN'

