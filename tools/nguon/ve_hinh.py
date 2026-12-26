import os,re
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))+'/'
K='#10222b';F='#d5e2e4';F2='#b9cdd1';Y='#f7b916';RD='#d62d12';GR='#1f9d5b';BL='#2f7fb8';OR='#d97a00';W='#ffffff'
def r(x,y,w,h,f=F,rx=3,s=K,sw=2,c='',i=''): return f'<rect{f" id={chr(34)}{i}{chr(34)}" if i else ""}{f" class={chr(34)}{c}{chr(34)}" if c else ""} x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{f}" stroke="{s}" stroke-width="{sw}"/>'
def c(x,y,q,f=F,s=K,sw=2): return f'<circle cx="{x}" cy="{y}" r="{q}" fill="{f}" stroke="{s}" stroke-width="{sw}"/>'
def l(d,s=K,sw=2,e='',f='none'): return f'<path d="{d}" fill="{f}" stroke="{s}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round" {e}/>'
def t(x,y,s,z=14,a='middle',f=K,w=600): return ''.join(f'<text x="{x}" y="{y+i*z*1.25}" font-size="{z}" text-anchor="{a}" fill="{f}" font-weight="{w}">{q}</text>' for i,q in enumerate(s.split('|')))
def g(i,b): return f'<g id="{i}">{b}</g>'
def n(k,x,y,tx=None,ty=None):
    o=f'<g data-n="{k}">'
    if tx is not None: o+=l(f'M{x} {y}L{tx} {ty}',K,1.5)+c(tx,ty,2.5,K)
    return o+f'<circle cx="{x}" cy="{y}" r="22" fill="transparent" style="fill:transparent"/><circle cx="{x}" cy="{y}" r="13" fill="{Y}" stroke="{K}" stroke-width="2"/><text x="{x}" y="{y+5}" font-size="15" font-weight="800" text-anchor="middle" fill="{K}">{k}</text></g>'
def ar(x1,y1,x2,y2,s=K,sw=3):
    import math; a=math.atan2(y2-y1,x2-x1); q=9; b=(x2-6*math.cos(a),y2-6*math.sin(a))
    p=[(x2,y2)]+[(x2-q*math.cos(a+d),y2-q*math.sin(a+d)) for d in(.5,-.5)]
    return l(f'M{x1} {y1}L{b[0]:.1f} {b[1]:.1f}',s,sw)+'<polygon points="'+' '.join(f'{u:.1f},{v:.1f}' for u,v in p)+f'" fill="{s}"/>'
def sym(id,x,y,w,h):
    s=open(R+f'assets/symbols/{id}.svg').read(); vb=re.search(r'viewBox="([^"]+)"',s)[1]; body=s[s.index('>')+1:-6]
    return f'<svg x="{x}" y="{y}" width="{w}" height="{h}" viewBox="{vb}" color="{K}">{body}</svg>'
def save(name,w,h,*b): open(R+f'assets/diagrams/{name}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">'+''.join(b)+'</svg>')
def box(x,y,w,h,s,f=F,z=14,i='',fc=K):
    k=s.count('|')+1; return g(i,r(x,y,w,h,f,6,c='f')+t(x+w/2,y+h/2+z*.36-(k-1)*z*.625,s,z,f=fc)) if i else r(x,y,w,h,f,6)+t(x+w/2,y+h/2+z*.36-(k-1)*z*.625,s,z,f=fc)

def conveyor(x,y,w): return r(x,y,w,16,'#50666e',8)+''.join(c(x+12+i*(w-24)/3,y+8,5,F2) for i in range(4))+r(x+14,y+18,8,46,F2)+r(x+w-22,y+18,8,46,F2)
def cyl(x,y,w=34,h=70): return r(x,y,w,h,'#eef4f4',4)+r(x-3,y-5,w+6,8,F2)+r(x-3,y+h-4,w+6,8,F2)
def estop(x,y): return r(x-13,y-2,26,16,'#ffd84d',3)+l(f'M{x-11} {y-2}a11 9 0 0 1 22 0z',K,2,f=RD)

# 01-01 máy
save('hp01-01-cau-tao',360,330,
 r(60,40,190,14,F2),r(66,54,12,236,F2),r(232,54,12,236,F2),r(52,288,206,14,F2),
 cyl(138,58),l('M155 132v34',K,6),r(134,164,42,20,'#7d959c'),
 conveyor(84,222,142),r(138,202,34,18,'#e8a33d'),
 r(90,250,42,26,BL,4),l('M96 250v26M104 250v26M112 250v26',W,1.5),
 l('M86 60V214M224 60V214',BL,2,'stroke-dasharray="6 5"'),r(82,60,146,150,'rgba(47,127,184,.12)',2,BL,1.5),
 r(276,120,64,92,F,5),r(284,128,48,30,'#19424f',2),t(308,148,'SẴN SÀNG',8.5,f='#9fe3b9'),c(292,174,7,GR),c(312,174,7,'#fff'),estop(308,194),l('M244 170H276',K,3),
 n(1,24,120,68,130),n(2,24,264,92,264),n(3,24,226,88,230),n(4,24,170,136,174),n(5,308,96,308,120),n(6,346,240,314,204),n(7,284,40,226,74),
 t(180,322,'Mô hình một máy ép nhỏ',13,f='#4d636d'))
save('hp01-01-so-do',360,250,
 box(10,60,92,44,'Phôi|(vật liệu)','#ffe6b0',13),box(10,130,92,44,'Năng lượng|điện, khí',"#cfe4f3",13),box(132,72,96,90,'MÁY|biến đổi',Y,17),
 box(258,50,92,48,'Sản phẩm',"#c9ecd7",14),box(258,136,92,48,'Nhiệt, ồn,|phế liệu','#f3d2c9',13),
 ar(102,82,130,98),ar(102,152,130,136),ar(228,100,256,80),ar(228,134,256,154),
 t(56,36,'ĐƯA VÀO',14),t(180,36,'LÀM VIỆC',14),t(304,36,'LẤY RA',14),
 l('M304 188v32H180v-54',K,2,'stroke-dasharray="5 4"'),t(236,240,'Người và cảm biến theo dõi',13,f='#4d636d'))
# 01-02
save('hp01-02-cau-tao',360,340,
 r(110,30,160,12,F2),r(114,42,10,252,F2),r(256,42,10,252,F2),r(102,292,176,12,F2),
 cyl(172,46),l('M189 120v30',K,6),r(168,148,42,20,'#7d959c'),conveyor(124,212,130),r(172,192,34,18,'#e8a33d'),
 r(128,240,38,24,BL,4),c(182,252,9,F2),l('M166 245L182 243M166 259L182 261',K,2),l('M182 243L238 226M182 261L240 230',K,1.5),
 r(222,186,22,14,GR,3),l('M222 193H208',RD,2,'stroke-dasharray="3 3"'),
 r(12,90,76,130,F,4),r(20,98,60,28,'#19424f',2),t(50,117,'PLC',13,f='#9fe3b9'),r(20,132,28,22,W,2),r(52,132,28,22,W,2),l('M22 164H78M22 172H78M22 180H78',BL,2),l('M80 112C100 112 96 60 172 60',BL,2),l('M80 118C104 118 230 150 232 186',GR,2),
 estop(318,196),l('M318 210V292',K,3),
 n(1,300,290,264,280),n(2,30,250,34,144),n(3,140,76,172,86),n(4,148,284,172,256),n(5,300,150,238,188),n(6,50,70,50,98),n(7,342,164,324,190),
 t(180,330,'7 nhóm bộ phận của máy tự động',13,f='#4d636d'))
rows=[('Bộ xương','Khung máy'),('Tim, thức ăn','Nguồn điện, khí nén'),('Bắp thịt','Động cơ, xi lanh'),('Gân, khớp','Dây đai, bánh răng'),('Mắt, tai, da','Cảm biến'),('Bộ não','PLC, bộ điều khiển'),('Phản xạ rụt tay','Mạch an toàn')]
save('hp01-02-so-do',360,360,t(90,24,'CƠ THỂ NGƯỜI',14),t(268,24,'MÁY',14),*[box(10,38+i*45,150,36,a,'#ffe6b0')+ar(162,56+i*45,196,56+i*45)+box(198,38+i*45,152,36,b,'#cfe4f3',13.5) for i,(a,b) in enumerate(rows)])
# 01-03
save('hp01-03-cau-tao',360,330,
 r(14,30,78,56,F,4),t(53,54,'NGUỒN',13),t(53,72,'24 V DC',13),
 r(14,130,78,70,'#19424f',4),t(53,160,'PLC',18,f='#9fe3b9'),t(53,182,'bộ điều khiển',11,f=W),
 l('M53 86V130',RD,3),l('M92 150H150',OR,3),
 r(150,132,64,38,F,3),r(136,138,14,26,BL,2),t(182,156,'VAN',14),
 l('M160 132V96H262',BL,6),l('M204 132V112',BL,6),l('M204 112H238V196H262',BL,6),l('M182 214V170',BL,6),t(182,232,'khí nén vào',12,f=BL),
 r(262,80,44,134,'#eef4f4',4),r(258,74,52,10,F2),r(258,208,52,10,F2),r(265,130,38,12,'#7d959c'),l('M284 142V244',K,8),r(250,242,68,18,'#7d959c'),r(262,268,44,16,'#e8a33d'),r(236,286,96,10,F2),
 r(310,196,18,12,GR,3),l('M328 202H344V312H53V200',GR,2.5,'stroke-dasharray="7 4"'),
 n(1,24,20),n(2,24,120),n(3,140,118,150,134),n(4,226,72,226,96),n(5,334,112,306,112),n(6,226,252,250,252),n(7,336,176,322,196),
 t(150,326,'dây tín hiệu báo về',12,f=GR))
save('hp01-03-so-do',360,300,
 box(12,20,100,46,'Nút nhấn|tín hiệu',"#cfe4f3",13),box(130,20,100,46,'PLC|quyết định',Y,13),box(248,20,100,46,'Van điện từ|mở khí',"#cfe4f3",13),
 box(248,120,100,46,'Xi lanh|tạo lực','#ffe6b0',13),box(248,220,100,46,'Bàn ép|di chuyển','#ffe6b0',13),box(130,220,100,46,'Cảm biến|thấy vị trí','#c9ecd7',13),
 ar(112,43,128,43,OR),ar(230,43,246,43,OR),ar(298,66,298,118,BL,5),ar(298,166,298,218,K,5),ar(248,243,232,243,K),ar(180,220,180,68,GR),
 l('M16 128H48',OR,3),t(56,133,'điện',13,'start'),l('M16 152H48',BL,5),t(56,157,'khí nén',13,'start'),l('M16 176H48',K,5),t(56,181,'cơ khí',13,'start'),l('M16 200H48',GR,3),t(56,205,'báo về',13,'start'),
 t(172,150,'vòng|khép kín',13,'end',f='#4d636d'))
# 01-04
def station(num):
    S=[r(150,24,150,12,F2),r(288,36,10,206,F2),
     g('xl',cyl(200,40,36,66).replace('<rect','<rect class="f"',1)),g('mv-dau',l('M218 60V140',K,6)+r(196,138,44,18,'#7d959c')),
     g('mv-chot',r(244,186,8,28,RD,2,c='f')),
     g('bt',r(30,214,250,16,'#50666e',8,c='f')+''.join(c(46+i*44,222,5,F2) for i in range(6))+r(40,232,8,46,F2)+r(262,232,8,46,F2)),
     g('mv-sp',r(40,190,36,22,'#e8a33d',3)),
     g('cb1',r(196,240,44,16,GR,3,c='f')+l('M218 240V232',GR,2)),
     g('cb2',r(244,58,18,12,GR,3,c='f')),g('cb3',r(244,92,18,12,GR,3,c='f')),
     g('start',r(20,60,72,58,F,5,c='f')+c(44,96,11,GR)+c(70,96,11,RD)+t(56,78,'Start Stop',11))]
    if num: S+=[n(1,24,250,60,226),n(2,180,274,206,256),n(3,316,176,250,192),n(4,176,84,200,80),n(5,316,62,262,64),n(6,316,112,262,98),n(7,56,40,56,60),t(180,304,'Trạm ép tự động',13,f='#4d636d')]
    return S
save('hp01-04-cau-tao',360,312,*station(True))
save('hp01-04-chu-trinh',330,284,*station(False))
import math
st=['Chờ|ở vị trí gốc','Nhận|sản phẩm','Giữ chặt|sản phẩm','Ép xuống','Giữ lực','Rút lên','Đưa ra']
o=[]
for i,s in enumerate(st):
    a=-math.pi/2+i*2*math.pi/7; X,Yy=180+126*math.cos(a),168+122*math.sin(a); o.append(box(round(X-46),round(Yy-21),92,42,s,Y if i==0 else '#cfe4f3',12.5))
    a1=a+.36;a2=a+2*math.pi/7-.36; o.append(ar(180+106*math.cos(a1),168+104*math.sin(a1),180+106*math.cos(a2),168+104*math.sin(a2),K,2.5) if i not in() else '')
save('hp01-04-so-do',360,320,*o,t(180,160,'MỘT|CHU TRÌNH',16))
# 01-05
save('hp01-05-cau-tao',360,300,
 r(120,70,150,170,F,4),r(134,96,82,112,'rgba(47,127,184,.18)',3,BL),l('M175 96V208',BL,2),r(178,146,8,18,K,2),
 r(228,96,32,40,'#19424f',2),c(236,152,6,GR),c(252,152,6,W),estop(244,176),
 r(150,50,10,20,F2),r(148,38,14,12,GR,2),r(148,26,14,12,Y,2),r(148,14,14,12,RD,2),
 r(290,84,56,156,F2,3),l('M318 100l-9 20h8l-5 18 15-23h-8l6-15z',K,1.5,f=Y),r(292,160,10,18,'#8a5d00',2),l('M294 160v-5a3 3 0 0 1 6 0v5',K,2),
 r(20,210,60,30,'#fff',3),t(50,229,'PHIẾU',12),
 r(10,240,340,8,'#50666e',0),
 n(1,206,266,240,140),n(2,196,26,162,32),n(3,100,150,140,152),n(4,262,266,244,184),n(5,318,64,318,84),n(6,338,266,298,176),n(7,28,186,40,210),
 t(150,292,'Khu vực quanh một máy',13,f='#4d636d'))
save('hp01-05-so-do',360,390,
 box(110,10,140,40,'Máy báo lỗi','#f3d2c9'),ar(180,50,180,72),box(90,74,180,46,'Người vận hành|dừng máy, đọc báo lỗi','#cfe4f3',13.5),ar(180,120,180,142),
 l('M180 144L288 188L180 232L72 188Z',K,2,f='#ffe6b0'),t(180,184,'Có trong hướng dẫn|vận hành không?',13),
 ar(72,188,72,268),t(50,222,'Có',14),ar(288,188,288,268),t(318,222,'Không',14),
 box(8,270,150,50,'Làm đúng hướng dẫn|rồi chạy lại','#c9ecd7',13.5),box(196,270,156,50,'Gọi kỹ thuật viên|giữ nguyên hiện trường',Y,12),
 ar(274,320,274,340),box(196,342,156,40,'Khoá nguồn, sửa, ghi lại','#c9ecd7',12))
# 02-01
def bulb(x,y,on=1): return (c(x,y,24,'#ffe98a')+''.join(l(f'M{x+30*math.cos(a):.0f} {y+30*math.sin(a):.0f}L{x+39*math.cos(a):.0f} {y+39*math.sin(a):.0f}',OR,2.5) for a in [i*math.pi/4 for i in range(5,12)]) if on else c(x,y,24,'#eef4f4'))+l(f'M{x-8} {y+20}L{x-5} {y}L{x} {y+8}L{x+5} {y}L{x+8} {y+20}',K,2)+r(x-10,y+22,20,14,F2,2)
save('hp02-01-cau-tao',360,280,
 r(24,110,62,120,'#50666e',5),r(24,110,62,34,OR,5),r(45,100,20,10,F2,2),t(55,134,'+',24,f=W),t(55,216,'–',26,f=W),t(55,180,'1,5 V',15,f=W),
 l('M55 100V40H160',RD,4),l('M206 40H300V84',RD,4),c(160,40,5,K),c(206,40,5,K),l('M160 40L206 36',K,5),
 bulb(300,120),l('M300 158V254H55V230',BL,4),
 n(1,106,96,68,104),n(2,116,206,74,218),n(3,16,166,28,166),n(4,250,20,250,38),n(5,346,166,316,136),n(6,182,64,182,34),
 t(190,240,'dòng điện đi thành vòng kín',12,f='#4d636d'))
def tankw(x,h,lab,j): 
    top=150-h; return r(x,40,70,150,'none',2)+r(x+1,190-h-0,68,h-1,'#8cc3e6',0,'none',0)+r(x+70,170,26,12,F2,0)+''.join(l(f'M{x+96} {176}q{j} 4 {j+6} 40',BL,3) for _ in [0])+t(x+35,214,lab,13)
save('hp02-01-so-do',360,290,t(88,24,'Điện áp thấp',14),t(268,24,'Điện áp cao',14),
 tankw(30,40,'mực nước thấp',10),tankw(210,130,'mực nước cao',42),
 l('M20 170V152M14 158L20 150L26 158',K,2),l('M200 170V64M194 72L200 62L206 72',K,2),
 t(180,250,'Mực nước càng cao, nước phun càng mạnh.|Điện áp càng cao, lực đẩy điện càng mạnh.',13.5))
# 02-02
save('hp02-02-cau-tao',360,300,
 r(20,60,320,84,'#c8452f',42),r(60,76,290,52,'#e9b27b',0,K,2),l('M60 76a14 26 0 0 0 0 52',K,2,f='#f4cda3'),
 *[c(90+i*52+(8 if i%2 else 0),92+(i%3)*11,7,BL)+t(90+i*52+(8 if i%2 else 0),97+(i%3)*11,'–',14,f=W) for i in range(5)],
 ar(250,166,130,166,BL),t(190,186,'hạt điện (electron) trôi',12.5,f=BL),
 ar(110,44,250,44,RD),t(180,34,'chiều dòng điện quy ước',12.5,f=RD),
 l('M20 246H96',K,4),r(96,228,84,36,'#f0dcb4',8),l('M112 228V264',RD,7),l('M130 228V264',RD,7),l('M148 228V264','#7a4a1e',7),l('M168 228V264','#c9a227',5),l('M180 246H250',K,4),
 n(1,316,166,316,128),n(2,40,166,40,134),n(3,78,196,90,100),n(4,278,40,252,44),n(5,140,286,140,264),t(258,236,'điện trở',13,'start'),t(258,254,'cản dòng điện',13,'start'))
save('hp02-02-so-do',360,250,
 l('M60 100V40H300V90M300 150V206H60V140',K,3),sym('ac',0,0,1,1) if 0 else '',
 l('M36 100H84M46 112H74M36 124H84M46 136H74',K,3),t(26,106,'+',18),t(26,142,'–',18),
 c(180,40,22,W),t(180,46,'A',18),r(284,90,32,60,W,0),t(270,126,'R',16,'end'),t(330,126,'',12),
 ar(100,40,140,40,RD),t(120,28,'I',16,f=RD),ar(260,206,220,206,RD),t(240,196,'I',16,f=RD),
 t(180,92,'Ampe kế (A)|mắc nối tiếp',13),t(180,236,'Dòng điện ở mọi điểm trong vòng này bằng nhau',13,f='#4d636d'))
# 02-03
save('hp02-03-cau-tao',360,250,
 r(20,50,96,120,F,5),t(68,78,'NGUỒN DC',13),r(34,88,68,30,'#19424f',2),t(68,109,'5.0 V',15,f='#9fe3b9'),c(50,146,8,RD),c(86,146,8,K),
 l('M50 146V206H180V180',RD,3),l('M86 146V190H140V60H180V74',K,3) if 0 else '',
 l('M86 154V226H316V120',K,3),r(168,60,24,120,'#f0dcb4',8),l('M168 84H192',RD,7),l('M168 104H192',RD,7),l('M168 124H192','#7a4a1e',7),l('M168 156H192','#c9a227',5),
 l('M180 60V36H230',RD,3),r(230,26,100,94,'#f2c230',6),r(242,36,76,32,'#dfe9dc',2),t(280,59,'22.7 mA',16),c(280,92,14,F2),l('M280 92L288 82',K,3),l('M316 120V120',K,3),
 n(1,20,34,30,52),n(2,122,96,102,104),n(3,146,76,168,90),n(4,346,146,322,116),n(5,260,206,260,226))
save('hp02-03-so-do',360,280,
 l('M180 20L320 250H40Z',K,3,f='#fff'),l('M105 142H255M180 142V250',K,3),t(180,112,'U',52,f=RD),t(122,222,'I',46,f=BL),t(238,222,'R',46,f='#8a5d00'),
 t(76,60,'U = I × R',17,f=RD),t(76,84,'(vôn)',12.5),t(292,60,'I = U : R',17,f=BL),t(292,84,'(ampe)',12.5),t(180,272,'R = U : I  (ôm)',16,f='#8a5d00'))
