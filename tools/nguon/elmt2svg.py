"""Đổi ký hiệu .elmt (QElectroTech) thành SVG. Hình học giữ nguyên, chỉ đổi định dạng.
Dùng: python3 -I elmt2svg.py <vào.elmt> <ra.svg>"""
import sys,math,xml.etree.ElementTree as T
W={'none':0,'thin':.6,'normal':1.2,'strong':2.4,'eleve':5}
D={'dashed':'4 2.5','dotted':'1.2 2','dashdotted':'6 2 1.2 2'}
def st(e):
    s=dict(p.split(':',1) for p in (e.get('style') or '').split(';') if ':' in p)
    w=W.get(s.get('line-weight','normal'),1.2)
    c='currentColor' if s.get('color','black')!='none' else 'none'
    f=s.get('filling','none')
    fill='none' if f=='none' else ('var(--sym-bg,#fff)' if f=='white' else 'currentColor')
    a=f'stroke="{c}" stroke-width="{w}" fill="{fill}" stroke-linecap="round" stroke-linejoin="round"'
    if s.get('line-style') in D: a+=f' stroke-dasharray="{D[s["line-style"]]}"'
    return a
def conv(path):
    r=T.parse(path).getroot(); out=[]; xs=[];ys=[]
    F=lambda e,k,d=0: float(e.get(k,d) or d)
    def b(*p):
        for x,y in p: xs.append(x);ys.append(y)
    def end(kind,x,y,dx,dy,L,a):
        n=math.hypot(dx,dy) or 1; dx/=n;dy/=n
        if kind=='none' or not kind: return
        if kind in('simple','triangle'):
            bx,by=x+dx*2*L,y+dy*2*L
            p=[(bx-dy*L,by+dx*L),(x,y),(bx+dy*L,by-dx*L)]
            b(*p); t='polygon' if kind=='triangle' else 'polyline'
            fl='currentColor' if kind=='triangle' else 'none'
            out.append(f'<{t} points="'+' '.join(f'{q[0]:.2f},{q[1]:.2f}' for q in p)+f'" stroke="currentColor" stroke-width="1.2" fill="{fl}"/>')
        elif kind=='circle':
            out.append(f'<circle cx="{x+dx*L:.2f}" cy="{y+dy*L:.2f}" r="{L}" stroke="currentColor" stroke-width="1.2" fill="none"/>')
        elif kind=='diamond':
            p=[(x,y),(x+dx*L-dy*L,y+dy*L+dx*L),(x+dx*2*L,y+dy*2*L),(x+dx*L+dy*L,y+dy*L-dx*L)]
            out.append('<polygon points="'+' '.join(f'{q[0]:.2f},{q[1]:.2f}' for q in p)+'" stroke="currentColor" stroke-width="1.2" fill="none"/>')
    for e in r.find('description'):
        t=e.tag;a=st(e)
        if t=='line':
            x1,y1,x2,y2=F(e,'x1'),F(e,'y1'),F(e,'x2'),F(e,'y2'); b((x1,y1),(x2,y2))
            out.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" {a}/>')
            end(e.get('end1'),x1,y1,x2-x1,y2-y1,F(e,'length1',1.5),a); end(e.get('end2'),x2,y2,x1-x2,y1-y2,F(e,'length2',1.5),a)
        elif t=='polygon':
            p=[];i=1
            while e.get(f'x{i}') is not None: p.append((F(e,f'x{i}'),F(e,f'y{i}')));i+=1
            b(*p); tag='polyline' if e.get('closed')=='false' else 'polygon'
            out.append(f'<{tag} points="'+' '.join(f'{x},{y}' for x,y in p)+f'" {a}/>')
        elif t=='rect':
            x,y,w,h=F(e,'x'),F(e,'y'),F(e,'width'),F(e,'height'); b((x,y),(x+w,y+h))
            out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{F(e,"rx")}" ry="{F(e,"ry")}" {a}/>')
        elif t in('circle','ellipse'):
            x,y=F(e,'x'),F(e,'y'); w=F(e,'width',F(e,'diameter')); h=F(e,'height',w) if t=='ellipse' else w
            b((x,y),(x+w,y+h)); out.append(f'<ellipse cx="{x+w/2}" cy="{y+h/2}" rx="{w/2}" ry="{h/2}" {a}/>')
        elif t=='arc' and abs(F(e,'angle'))>=360:
            x,y,w=F(e,'x'),F(e,'y'),F(e,'width'); h=F(e,'height',w); b((x,y),(x+w,y+h)); out.append(f'<ellipse cx="{x+w/2}" cy="{y+h/2}" rx="{w/2}" ry="{h/2}" {a}/>')
        elif t=='arc':
            x,y,w,h=F(e,'x'),F(e,'y'),F(e,'width'),F(e,'height',F(e,'width')); s,g=F(e,'start'),F(e,'angle')
            P=[]
            n=max(2,int(abs(g)//10)+1)
            for i in range(n+1):
                q=math.radians(s+g*i/n); P.append((x+w/2+w/2*math.cos(q),y+h/2-h/2*math.sin(q)))
            b(*P); large=1 if abs(g)>180 else 0; sw=0 if g>0 else 1
            out.append(f'<path d="M{P[0][0]:.2f} {P[0][1]:.2f}A{w/2} {h/2} 0 {large} {sw} {P[-1][0]:.2f} {P[-1][1]:.2f}" {a}/>')
        elif t=='text':
            tx=e.get('text') or ''; x,y=F(e,'x'),F(e,'y')
            sz=float(e.get('size') or (e.get('font') or 'x,9').split(',')[1] or 9)*1.33
            if not tx.strip(): continue
            b((x,y-sz*.75),(x+len(tx)*sz*.62,y))
            rot=F(e,'rotation'); tr=f' transform="rotate({rot} {x} {y})"' if rot else ''
            tx=tx.replace('&','&amp;').replace('<','&lt;')
            out.append(f'<text x="{x}" y="{y}" font-size="{sz:.1f}" font-family="sans-serif" fill="currentColor"{tr}>{tx}</text>')
    m=5; x0,y0=min(xs)-m,min(ys)-m; w,h=max(xs)-min(xs)+2*m,max(ys)-min(ys)+2*m
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.1f} {y0:.1f} {w:.1f} {h:.1f}">'+''.join(out)+'</svg>'
if __name__=='__main__': open(sys.argv[2],'w').write(conv(sys.argv[1]))
