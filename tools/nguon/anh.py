"""Đổi ảnh gốc sang WebP và ghi mục photos vào bài học.
Chạy sau bai_hp*.py:  python3 tools/nguon/anh.py [thư mục ảnh gốc]
Không có thư mục ảnh gốc thì chỉ ghi lại mục photos từ các tệp WebP đã có."""
import io,json,os,sys
from PIL import Image,ImageCms,ImageOps
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
SRC=sys.argv[1] if len(sys.argv)>1 else None
C='https://commons.wikimedia.org/wiki/File:'
SA=lambda v:(f'CC BY-SA {v}',f'https://creativecommons.org/licenses/by-sa/{v}/')
PD=('Phạm vi công cộng',None)
CC0=('CC0 1.0','https://creativecommons.org/publicdomain/zero/1.0/')
A={ # tên: (tệp gốc, trang nguồn, tác giả, giấy phép, mô tả ảnh)
'bang-tai':('00','Conveyor_system_in_a_factory.jpg','falco (Pixabay)',CC0,'Băng tải màu xanh dương uốn cong trong nhà xưởng, có đoạn dùng con lăn và đoạn dùng dây băng'),
'trong-tu-dien':('01','Typical_contents_of_a_control_panel_for_automated_equipment.jpg','Bridgeland Copyright',SA('3.0'),'Bên trong tủ điện: ba thiết bị đóng cắt có nút ON, OFF, nhiều dây điện và máng nhựa'),
'plc-s7-1200':('04','Simatic_S7-1200.JPG','UlrichAAB',SA('3.0'),'PLC Siemens S7-1200 màu xám, bên phải gắn thêm hai khối mở rộng'),
'cam-bien-tu-cam':('05','Inductive_proximity_sensor.jpg','Ekbsensor',SA('4.0'),'Cảm biến hình trụ bằng kim loại có ren, hai đai ốc và dây cáp ở đuôi'),
'nut-dung-khan-cap':('06','Emergency_stop_button.jpg','Cjp24',SA('3.0'),'Nút dừng khẩn cấp màu đỏ hình nấm trên nền vàng, cạnh hai nút JOG và công tắc nguồn'),
'bang-nut-bam':('07','00-bma-automation-operator-panel-with-pushbuttons.JPG','Elmschrat',SA('3.0'),'Tủ điều khiển màu xám, mặt cửa có hai đồng hồ kim, nhiều nút, đèn và một nút dừng khẩn cấp'),
'pin-aa':('08','1.5V_AA_battery.jpg','Achiahe',SA('3.0'),'Một viên pin AA màu đen, đầu có núm kim loại nhô lên'),
'pin-9v':('09','9V_battery.jpg','Rmacker',PD,'Viên pin vuông 9 V, hai cực kim loại nằm cùng một đầu'),
'day-dong':('10','Stripped_wire.jpg','Scott Ehardt',PD,'Dây điện đã tuốt vỏ, lộ ra nhiều sợi đồng nhỏ xoắn lại'),
'dien-tro-220':('11','220_ohms_5%25_axial_resistor.jpg','oomlout',SA('2.0'),'Điện trở nhỏ có vòng màu đỏ, đỏ, nâu và vàng kim'),
'dong-ho-do-dong':('12','Multimeter_Strommessung.JPG','wdwd',SA('3.0'),'Đồng hồ vạn năng Fluke 179 màu vàng, màn hình hiện 4,572 A DC'),
}
B={
'HP01-01':[('bang-tai','**Băng tải** trong nhà xưởng. Hàng nằm trên đó và tự đi theo đường cong, không cần người khiêng.')],
'HP01-02':[('trong-tu-dien','**Bên trong một tủ điện** của máy tự động. Ba khối đen là thiết bị đóng cắt điện, có nút ON (đóng) và OFF (cắt). Chỉ xem ảnh, không tự mở tủ điện.')],
'HP01-03':[('plc-s7-1200','**PLC** Siemens S7-1200, bộ não của nhiều máy. Khối lớn bên trái là khối chính, hai khối nhỏ bên phải là khối mở rộng để nối thêm dây.')],
'HP01-04':[('cam-bien-tu-cam','**Cảm biến tiệm cận điện cảm**, loại phát hiện vật kim loại ở gần mà không cần chạm. Hai đai ốc dùng để bắt cảm biến vào máy.')],
'HP01-05':[('bang-nut-bam','**Bảng nút bấm** của người vận hành. Nút đỏ hình nấm trên nền vàng ở phía dưới là nút dừng khẩn cấp.'),('nut-dung-khan-cap','**Nút dừng khẩn cấp** nhìn gần. Đây là máy kéo thử vật liệu trong phòng thí nghiệm.')],
'HP02-01':[('pin-aa','**Pin AA**, điện áp 1,5 V. Đầu có núm nhô lên là cực dương (+), đầu phẳng là cực âm (–).'),('pin-9v','**Pin 9 V**. Hai cực nằm cùng một đầu. Đừng để đồng xu hay chìa khoá chạm vào cả hai cực vì sẽ gây chập.')],
'HP02-02':[('day-dong','**Dây điện đã tuốt vỏ.** Phần màu đồng là lõi cho điện đi qua, phần nhựa bên ngoài giữ điện không rò ra.'),('dien-tro-220','**Điện trở 220 Ω** ngoài đời. Các vòng màu cho biết giá trị.')],
'HP02-03':[('dong-ho-do-dong','**Đồng hồ vạn năng đang đo dòng điện một chiều.** Màn hình hiện 4,572 A. Dây đỏ cắm ở lỗ 10 A, dây đen ở lỗ COM.'),('dien-tro-220','**Điện trở 220 Ω** giống loại trong bộ thí nghiệm: đỏ, đỏ, nâu, vàng kim.')],
}
def out(k): return f'assets/photos/{k}.webp'
if SRC:
    for k,(f,*_) in A.items():
        i=Image.open(os.path.join(SRC,f+'.img')); icc=i.info.get('icc_profile'); i=ImageOps.exif_transpose(i).convert('RGB')
        if icc: i=ImageCms.profileToProfile(i,ImageCms.ImageCmsProfile(io.BytesIO(icc)),ImageCms.createProfile('sRGB'))
        i.thumbnail((800,900),Image.LANCZOS); i.save(os.path.join(R,out(k)),'WEBP',quality=76,method=6)
for id,ps in B.items():
    p=f'{R}/data/lessons/{id}.json'; d=json.load(open(p)); d['photos']=[]
    for k,cap in ps:
        _,page,who,(lic,lu),alt=A[k]; w,h=Image.open(os.path.join(R,out(k))).size
        d['photos'].append(dict(src=out(k),alt=alt,caption=cap,credit=who,license=lic,**({'licenseUrl':lu} if lu else {}),sourceUrl=C+page,w=w,h=h))
    d.pop('photoNote',None)
    json.dump(d,open(p,'w'),ensure_ascii=False,indent=1)
