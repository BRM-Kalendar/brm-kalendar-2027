"""Publish shared, time-limited labels without changing event identities or sync v8."""
import datetime as dt,json,sys
from pathlib import Path
FIELDS=('date','c','k','t','p','type','surface','elev','actual','time','end','page','route','reg','clubName','note','cancelled','status','lrmDistance','lrmElev','lrmLimit')
def cancelled(e): return e.get('cancelled') is True or str(e.get('status','')).lower() in ('cancelled','canceled')
def stamp(s):
 try:return dt.datetime.fromisoformat(s.replace('Z','+00:00'))
 except (ValueError,AttributeError,TypeError):return dt.datetime.min.replace(tzinfo=dt.timezone.utc)
def compare(old,new):
 checks=('checkedAt','lrmCheckedAt')
 if all(new.get(k)==old.get(k) for k in checks) and new['events']==old['events']:
  new['changes']=old.get('changes',{})
  return new
 checked=max((new.get(k) for k in checks),key=stamp)
 now=stamp(checked)
 if now.year<2000: raise ValueError('Missing successful calendar check')
 aliases=new.get('idAliases',{})
 def resolve(i):
  seen=set()
  while i in aliases and i not in seen:seen.add(i);i=aliases[i]
  return i
 prev={e['id']:e for e in old['events']}
 for e in old['events']:prev.setdefault(resolve(e['id']),e)
 history={resolve(k):v for k,v in old.get('changes',{}).items() if isinstance(v,dict) and stamp(v.get('at'))>now-dt.timedelta(days=14)}
 out={}
 for e in new['events']:
  i=e['id'];p=prev.get(i);kind=None;fields=[]
  if cancelled(e):
   if not p or not cancelled(p):kind='cancelled'
  elif p is None:kind='new'
  else:
   fields=[k for k in FIELDS if p.get(k)!=e.get(k)]
   if fields:kind='changed'
  if kind:
   out[i]={'kind':kind,'at':checked,'fields':fields}
   if kind=='changed':
    out[i]['before']={k:p.get(k) for k in fields}
    out[i]['after']={k:e.get(k) for k in fields}
  elif i in history:out[i]=history[i]
 new['changes']=out
 return new
if __name__=='__main__':
 a,b=map(Path,sys.argv[1:]); old=json.loads(a.read_text());new=json.loads(b.read_text()); b.write_text(json.dumps(compare(old,new),ensure_ascii=False,indent=2)+'\n');print('BRM change labels:',len(new['changes']))
