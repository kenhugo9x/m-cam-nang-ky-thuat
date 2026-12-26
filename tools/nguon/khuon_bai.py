import os,json
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..','data','lessons'))+'/'
like=lambda x:{"type":"like","text":x}
note=lambda x,ti=None:{"type":"note","text":x,**({"title":ti} if ti else {})}
warn=lambda x:{"type":"warn","text":x}
ls=lambda *a,o=False:{"type":"list","items":list(a),**({"ordered":True} if o else {})}
tb=lambda h,*r:{"type":"table","head":h,"rows":[list(x) for x in r]}
fm=lambda f,w,c=None:{"type":"formula","formula":f,"where":w,**({"calc":c} if c else {})}
def S(do,look,choose,press,inp,exp,wrong): return dict(do=do,look=look,choose=choose,press=press,input=inp,expect=exp,ifWrong=wrong)
def Q(q,right,*wrong,ex): return dict(q=q,options=[right,*wrong],answer=0,explain=ex)
def P(*a): return [dict(n=i+1,vi=v,desc=d) for i,(v,d) in enumerate(a)]
def V(*a): return [dict(en=e,say=s,vi=v) for e,s,v in a]
def M(*a): return [dict(wrong=w,why=y,fix=f) for w,y,f in a]
NOPHOTO='Bài này chưa có ảnh chụp thật có giấy phép phù hợp. Hãy xem hình vẽ có đánh số ở mục 4. Khi có ảnh thật, ảnh sẽ được thêm vào đây kèm nguồn.'
def L(id,title,**k):
    k.setdefault('photos',[]); k.setdefault('photoNote',NOPHOTO); d=dict(id=id,title=title,**k)
    json.dump(d,open(R+id+'.json','w'),ensure_ascii=False,indent=1)
