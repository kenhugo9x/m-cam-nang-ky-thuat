"""Đổi ảnh gốc sang WebP và ghi mục photos vào bài học.
Chạy sau bai_hp*.py:  python3 tools/nguon/anh.py [thư mục ảnh gốc]
Không có thư mục ảnh gốc thì chỉ ghi lại mục photos từ các tệp WebP đã có."""
import io,json,os,sys
from PIL import Image,ImageCms,ImageOps
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
SRC=sys.argv[1] if len(sys.argv)>1 else None
C='https://commons.wikimedia.org/wiki/File:'
SA=lambda v:(f'CC BY-SA {v}',f'https://creativecommons.org/licenses/by-sa/{v}/')
BY=lambda v:(f'CC BY {v}',f'https://creativecommons.org/licenses/by/{v}/')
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
# --- Ảnh đợt 2: tệp gốc là x-<tên trên Commons>.img ---
'nguon-24v':('x-24V_DC_power_supply_din_mount_2.5A.jpg','24V_DC_power_supply_din_mount_2.5A.jpg','Mithilrkadam',SA('4.0'),'Bộ nguồn 24 V màu trắng, một đầu ghi L, N và tiếp địa, đầu kia ghi +V, -V'),
'may-nen-khi':('x-Air_compressor_small_2009.6.15.JPG','Air_compressor_small_2009.6.15.JPG','Yalaman2002',PD,'Máy nén khí nhỏ màu trắng bạc có hai bình chứa, đồng hồ áp suất và ống xoắn màu cam'),
'dau-cos-chay':('x-Burnt_wire_ferrule.jpg','Burnt_wire_ferrule.jpg','Phiarc',SA('4.0'),'Đầu cốt dây điện cháy đen, vỏ nhựa đã chảy mất'),
'dau-cos':('x-Wire_ferrules_with_and_without_insulation.jpg','Wire_ferrules_with_and_without_insulation.jpg','Simon A. Eugster',SA('3.0'),'Kìm bấm cốt, các đầu cốt rời và sợi cáp ba lõi nâu, vàng xanh, xanh dương'),
'contactor':('x-Contactor_DIN_IEK.jpg','Contactor_DIN_IEK.jpg','Kae',SA('3.0'),'Khởi động từ màu xám đen gắn trên một đoạn thanh ray'),
'dong-co-cat':('x-Cut-away_version_of_an_electric_motor_(1).JPG','Cut-away_version_of_an_electric_motor_(1).JPG','S.J. de Waard',BY('2.5'),'Động cơ điện được cắt vỏ, thấy trục, rô-to, cuộn dây màu đồng và quạt'),
'dong-co-3pha':('x-Electric_motor_3-phase.JPG','Electric_motor_3-phase.JPG','S.J. de Waard',BY('2.5'),'Động cơ ba pha dùng trong trường học, mặt trước có sáu cọc đấu dây'),
'cau-chi':('x-Electrical_Fuse_(aka).jpg','Electrical_Fuse_(aka).jpg','André Karwath',SA('2.5'),'Cầu chì ống thuỷ tinh, bên trong có một sợi dây rất mảnh'),
'ro-le':('x-Finder_low-power_relays.JPG','Finder_low-power_relays.JPG','Dmitry G',SA('3.0'),'Hai rơ-le cắm trên đế màu xanh, gắn trên thanh ray kim loại'),
'load-cell':('x-HBBG-50KG_load_cell.jpg','HBBG-50KG_load_cell.jpg','Daraceleste',SA('4.0'),'Cảm biến lực bằng thép không gỉ, giữa thân có nhiều vòng gấp, một đầu ra dây cáp'),
'dieu-ap':('x-Industrial_pressure_regulator.jpg','Industrial_pressure_regulator.jpg','Alnitak3',CC0,'Bộ điều áp có núm xoay màu xanh và đồng hồ kim, nối với các ống kim loại'),
'cong-tac-hanh-trinh':('x-Limit_Switches.JPG','Limit_Switches.JPG','Mixabest',SA('3.0'),'Hai công tắc hành trình màu xanh gắn trên khung máy có sàn kim loại'),
'ro-le-nhiet':('x-MAXGE_SGR2-D1321.JPG','MAXGE_SGR2-D1321.JPG','Dmitry G',SA('3.0'),'Rơ-le nhiệt màu đen, một phía có ba chân đồng'),
'mcb':('x-MCB_Circuit_breakers_for_DIN_rail.jpg','MCB_Circuit_breakers_for_DIN_rail.jpg','Santeri Viinamäki',SA('4.0'),'Một hàng áp tô mát nhỏ màu trắng, cần gạt màu đen, gắn sát nhau trong tủ điện'),
'mccb':('x-MCCB_Merlin_Gerin_compact_NS100N_(front_side).jpg','MCCB_Merlin_Gerin_compact_NS100N_(front_side).jpg','Pui108108',BY('4.0'),'Áp tô mát khối màu xám, ở giữa có cần gạt lớn màu đen'),
'cap-nhiet':('x-Mantelthermoelement.jpg','Mantelthermoelement.jpg','Saure',SA('4.0'),'Cặp nhiệt là ống thép mảnh uốn cong, đầu trên nối với dây dẫn màu xanh tím'),
'dong-co-dc-thao':('x-Motor_disassembeled.JPG','Motor_disassembeled.JPG','Jfer91',SA('3.0'),'Động cơ một chiều nhỏ đã tháo rời thành rô-to, vỏ có nam châm và nắp sau'),
'cam-bien-m18':('x-Pepperl+Fuchs_inductive_proximity_switch_3RG4113-3AG33-PF.jpg','Pepperl+Fuchs_inductive_proximity_switch_3RG4113-3AG33-PF.jpg','Lucasbosch',SA('3.0'),'Cảm biến tiệm cận thân ren kim loại, mặt trước màu xanh lá, đuôi có đầu cắm ren'),
'cam-bien-quang':('x-Photoelectric_sensor.jpg','Photoelectric_sensor.jpg','Honmingjun',SA('3.0'),'Cảm biến quang hình trụ gắn trên miếng gá, mặt trước có hai mắt tròn'),
'xi-lanh':('x-Pneumatic_cylinder.jpg','Pneumatic_cylinder.jpg','Grummelbacke',SA('4.0'),'Hai xi lanh khí nén màu bạc, cần ở bên trái, xi lanh trên có hai đầu cắm ống khí'),
'xi-lanh-tren-may':('x-Pneumatic_cylinder_2172.jpg','Pneumatic_cylinder_2172.jpg','Mixabest',SA('3.0'),'Xi lanh khí nén lắp đứng trên máy, có cảm biến và nhiều ống, dây xung quanh'),
'bo-nguon-thuy-luc':('x-Pueblo_Chemical_Agent-Destruction_Pilot_Plant_Hydraulic_Power_Unit_(8454071290).jpg','Pueblo_Chemical_Agent-Destruction_Pilot_Plant_Hydraulic_Power_Unit_(8454071290).jpg','PEO ACWA',BY('2.0'),'Bộ nguồn thủy lực lớn gồm nhiều động cơ, ống dầu và đồng hồ áp suất'),
'reed':('x-Reed_switch_(aka).jpg','Reed_switch_(aka).jpg','André Karwath',SA('2.5'),'Công tắc lưỡi gà là ống thuỷ tinh xanh lá, hai đầu có chân kim loại'),
'hai-dong-co':('x-Silniki_by_Zureks.jpg','Silniki_by_Zureks.jpg','Zureks',SA('3.0'),'Hai động cơ ba pha màu xám đã mở hộp đấu dây, một chiếc để lộ cánh quạt'),
'cuon-van':('x-Solenoid_coil_of_a_pneumatic_valve.jpg','Solenoid_coil_of_a_pneumatic_valve.jpg','Sarah Adrita',SA('4.0'),'Cuộn điện màu đen của van khí, trên thân ghi DC24V, 3W, IP 65'),
'stato-roto':('x-Stator_and_rotor_by_Zureks.JPG','Stator_and_rotor_by_Zureks.JPG','Zureks',SA('3.0'),'Động cơ ba pha tháo rời, rô-to có trục nằm bên trái, stato có cuộn dây nằm bên phải'),
'nhan-abb':('x-Typenschild-Drehstrom-Asynchronmaschine_apel.jpg','Typenschild-Drehstrom-Asynchronmaschine_apel.jpg','Denis Apel',('CC BY-SA 2.0 DE','https://creativecommons.org/licenses/by-sa/2.0/de/'),'Nhãn động cơ ABB ghi 5000 kW, 1480 vòng/phút, 10000 V, 335 A, 50 Hz, cos phi 0,89, IP 54'),
'timer-nho':('x-ZAMEL_ASP-02.JPG','ZAMEL_ASP-02.JPG','Dmitry G',SA('3.0'),'Rơ-le thời gian nhỏ màu trắng có bốn dây, và mạch điện tử bên trong'),
# --- Ảnh đợt 3 ---
'bien-tan-nho':('x-Small_variable-frequency_drive.jpg','Small_variable-frequency_drive.jpg','C J Cowie',SA('3.0'),'Biến tần nhỏ màu xám đã tháo nắp, màn hình số đỏ hiện 60.0, có nút FUNC, RUN, STOP/RESET'),
'bien-tan-siemens':('x-Siemens_VFD.jpg','Siemens_VFD.jpg','Sarah Adrita',SA('4.0'),'Biến tần Siemens trong tủ, màn hình hiện 0.00 Hz, nhãn thiết bị -15A2, các dây có nhãn -15A2:1, -15A2:2'),
'dong-co-buoc':('x-Nema_17_Stepper_Motor.jpg','Nema_17_Stepper_Motor.jpg','oomlout',SA('2.0'),'Động cơ bước thân vuông màu đen bạc, có trục ngắn và bốn dây màu'),
'encoder':('x-Rotary_encoder.jpg','Rotary_encoder.jpg','Joao Paulo Chagas',BY('4.0'),'Encoder hình trụ màu đen, trục kim loại ở mặt trước, bên cạnh là chỗ siết cáp'),
'hmi-op77b':('x-Siemens_Operator_Panel_OP77B,_voorkant.JPG','Siemens_Operator_Panel_OP77B,_voorkant.JPG','Alf van Beem',CC0,'Màn hình vận hành Siemens OP77B có phím số, phím mũi tên, phím ACK màu vàng và ENTER màu xanh'),
'banh-rang':('x-Wehr_Quintusstraße_Getriebe1.jpg','Wehr_Quintusstraße_Getriebe1.jpg','ChristianSW',SA('3.0'),'Hai bánh răng côn ăn khớp bên trái, trục vít ở giữa ăn khớp với bánh răng lớn phía trên'),
'dai-thang':('x-Multiple-V-belt_drive_001.jpg','Multiple-V-belt_drive_001.jpg','Three-quarter-ten',SA('3.0'),'Bộ truyền nhiều dây đai thang nối bánh đai nhỏ trên động cơ với bánh đai lớn'),
'vong-bi':('x-1990s_FAG_6304_RSR_single_row_deep_groove_ball_bearing_made_in_Germany_view_1.jpg','1990s_FAG_6304_RSR_single_row_deep_groove_ball_bearing_made_in_Germany_view_1.jpg','R. Henrik Nilsson',BY('4.0'),'Vòng bi nhìn thẳng, thấy vòng ngoài, vòng trong và rãnh ở giữa'),
'vit-me-bi':('x-BallScrews-with-detail-insets.jpg','BallScrews-with-detail-insets.jpg','Glenn McKechnie (Graibeard)',SA('3.0'),'Hai trục vít me bi có đai ốc ở giữa, hai ảnh nhỏ phóng to đai ốc và các viên bi'),
'mui-vit-ph2':('x-PH2_screwdriver_bit.jpg','PH2_screwdriver_bit.jpg','Santeri Viinamäki',SA('4.0'),'Mũi vít màu xám, thân lục giác, đầu bốn cạnh, có khắc chữ PH2'),
'may-ep-thuy-luc':('x-Hydraulic_press.jpg','Hydraulic_press.jpg','Cjp24',SA('3.0'),'Máy ép thủy lực màu xanh, bên phải là tủ điều khiển có nút dừng khẩn cấp màu đỏ'),
'may-ep-servo':('x-HD2-440_ton_Servo_Hydraulic_Press.jpg','HD2-440_ton_Servo_Hydraulic_Press.jpg','Sam D. Wilbur',SA('4.0'),'Máy ép lớn màu trắng và xanh dương, có màn hình trên tay treo và trụ nút bấm màu đỏ'),
'may-laser-khac':('x-Laser_Engraving_Machine.jpg','Laser_Engraving_Machine.jpg','Jason7825',PD,'Máy khắc laser Gravograph LS800 dạng tủ có nắp trong suốt đang mở'),
'laser-thung-inox':('x-Lasergravieren.JPG','Lasergravieren.JPG','clemens rainer pohl',('Cho phép dùng tự do (Copyrighted free use)',None),'Đầu laser có tam giác vàng cảnh báo, chiếu một điểm sáng lên thùng thép không gỉ'),
'galvo':('x-Laser_galvo.jpg','Laser_galvo.jpg','Autopilot',SA('4.0'),'Hai động cơ nhỏ màu đen, mỗi trục gắn một gương mỏng, đặt cạnh bộ phát laser'),
'ma-in':('x-Data_Matrix_code_and_expiration_date_on_Ryazhenka_package.jpg','Data_Matrix_code_and_expiration_date_on_Ryazhenka_package.jpg','Sokolikmawwer0',SA('3.0'),'Mã Data Matrix hình vuông và hai dòng ngày tháng tạo từ các chấm tròn'),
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
'HP02-05':[('nguon-24v','**Bộ nguồn đổi AC thành DC.** Đầu dưới có chữ L và N là nơi điện xoay chiều đi vào. Đầu trên có +V và -V là nơi điện một chiều 24 V đi ra.')],
'HP02-06':[('nguon-24v','**Bộ nguồn 24 V** gắn thanh ray, loại hay gặp trong tủ điện. Nhãn ghi vào 100-240 VAC, ra 24 V, 2,5 A.')],
'HP02-07':[('dong-co-3pha','**Động cơ 3 pha** dùng để dạy học. Ba pha nối vào U1, V1, W1. Đây là mô hình để cọc lộ ra ngoài, máy trong xưởng luôn có nắp đậy.')],
'HP02-08':[('nhan-abb','**Nhãn thật của một động cơ rất lớn.** Tập tìm: P (công suất), n (tốc độ), U₁ (điện áp), I₁ (dòng điện), f (tần số), IP (độ kín).')],
'HP03-01':[('dau-cos','**Đầu cốt** bấm vào đầu dây nhiều sợi để sợi không xoè ra. Bên trái là kìm bấm cốt.'),('dau-cos-chay','**Đầu cốt bị cháy.** Chỗ nối tiếp xúc kém thì nóng lên, nhựa chảy và dây cháy đen.')],
'HP03-02':[('dau-cos','Nhìn sợi cáp bên phải: **nâu** là dây pha, **xanh dương** là trung tính, **vàng sọc xanh lá** là tiếp địa, theo quy ước IEC.')],
'HP03-03':[('nguon-24v','**Bộ nguồn chuyển đổi 24 V.** Lỗ tròn cạnh chữ +V ADJ là núm chỉnh điện áp ra. Người mới không tự vặn.')],
'HP04-01':[('cau-chi','**Cầu chì ống.** Sợi dây mảnh ở giữa sẽ đứt khi dòng quá lớn.'),('mcb','**MCB** gắn thành hàng trong tủ điện. Mỗi cái bảo vệ một nhánh.'),('mccb','**MCCB** to hơn, chịu dòng lớn hơn, dùng cho đường cấp chính của máy.')],
'HP04-02':[('bang-nut-bam','**Bảng nút thật** với nhiều nút nhấn, đèn báo và một nút dừng khẩn cấp ở phía dưới.'),('nut-dung-khan-cap','**Nút dừng khẩn cấp** hình nấm đỏ trên nền vàng.')],
'HP04-03':[('ro-le','**Hai rơ-le cắm trên đế xanh.** Trên đế có ghi COIL (cuộn dây A1, A2), COM (chân chung), NO và NC. Cuộn dây của hai rơ-le này dùng 230 V, luôn đọc nhãn trước.')],
'HP04-04':[('contactor','**Khởi động từ** gắn trên thanh ray. Các ốc phía trên là nơi bắt dây.')],
'HP04-05':[('timer-nho','**Rơ-le thời gian loại rất nhỏ** đặt trong hộp công tắc. Hình dưới là mạch bên trong. Loại trong tủ điện máy to hơn và có núm chỉnh ở mặt trước.')],
'HP04-07':[('ro-le-nhiet','**Rơ-le nhiệt.** Ba chân đồng cắm thẳng vào phía dưới khởi động từ.')],
'HP05-01':[('dong-co-cat','**Động cơ được cắt vỏ để dạy học.** Trục ở bên trái, rô-to nằm giữa, cuộn dây màu đồng của stato bao quanh, quạt ở đuôi.'),('stato-roto','**Rô-to** (trái) và **stato** (phải) của động cơ 3 pha 0,75 kW khi tháo rời.')],
'HP05-02':[('dong-co-dc-thao','**Động cơ một chiều nhỏ** đã tháo rời. Phía trên là rô-to có cổ góp.'),('dong-co-3pha','**Động cơ 3 pha** dùng để dạy học, có sáu cọc đấu dây.')],
'HP05-03':[('nhan-abb','**Nhãn động cơ thật:** 5000 kW, 1480 vòng/phút, 10 000 V, 335 A, 50 Hz, cos φ 0,89, IP 54. Động cơ trong xưởng nhỏ hơn nhiều nhưng nhãn đọc giống hệt.')],
'HP05-05':[('hai-dong-co','**Hộp đấu dây đã mở nắp** của hai động cơ 3 pha. Các thanh nối giữa sáu cọc quyết định đấu sao hay đấu tam giác. Chỉ thợ điện mở hộp này, khi đã khoá nguồn.')],
'HP06-01':[('cam-bien-m18','**Cảm biến tiệm cận điện cảm.** Mặt xanh lá là mặt cảm nhận, thân ren để vặn vào giá đỡ.')],
'HP06-02':[('cam-bien-quang','**Cảm biến quang hình trụ.** Mặt trước có hai mắt: một mắt phát sáng, một mắt thu.')],
'HP06-03':[('reed','**Công tắc lưỡi gà** (reed) nhìn gần. Nam châm lại gần thì hai lá kim loại bên trong chạm nhau.'),('cong-tac-hanh-trinh','**Công tắc hành trình** (khối xanh) gắn trên khung máy.')],
'HP06-04':[('cap-nhiet','**Cặp nhiệt** vỏ thép mảnh, uốn cong được. Đầu nhọn là chỗ đo nhiệt độ.'),('load-cell','**Cảm biến lực** (load cell) loại 50 kg.')],
'HP06-06':[('cam-bien-m18','Đuôi cảm biến này là **đầu cắm có ren**, dùng dây có giắc, thay dây không phải tháo cảm biến.')],
'HP07-01':[('may-nen-khi','**Máy nén khí nhỏ.** Hai bình trắng bạc chứa khí, có đồng hồ áp suất và ống xoắn dẫn khí ra.')],
'HP07-02':[('dieu-ap','**Bộ điều áp** là phần có núm xoay xanh và đồng hồ kim. Đây là loại công nghiệp cho đường khí áp cao, bộ trên máy xưởng thường nhỏ hơn.')],
'HP07-03':[('xi-lanh','**Hai xi lanh khí nén.** Cần ở bên trái. Xi lanh phía trên đã gắn hai đầu cắm ống khí.'),('xi-lanh-tren-may','**Xi lanh lắp trên máy thật**, có gắn cảm biến vị trí.')],
'HP07-04':[('cuon-van','**Cuộn điện của van khí.** Trên thân ghi DC24V, 3W. Khối trong suốt bên phải là giắc cắm có đèn báo.')],
'HP07-05':[('bo-nguon-thuy-luc','**Bộ nguồn thủy lực** cỡ rất lớn trong nhà máy: động cơ, bơm, ống dầu, đồng hồ áp suất. Máy ép trong xưởng có bộ nguồn nhỏ hơn.')],
'HP13-03':[('load-cell','**Cảm biến lực** (load cell). Loại này dùng trong cân. Loại gắn trên máy ép có hình dáng khác nhưng cùng nguyên lý.')],
'HP15-01':[('xi-lanh-tren-may','**Một trạm xi lanh thật.** Dây điện, ống khí và chi tiết cơ khí nằm sát nhau, vì vậy phải khoanh nhóm lỗi trước.')],
'HP15-02':[('dong-ho-do-dong','**Đồng hồ vạn năng đang đo dòng điện.** Chú ý que đỏ đang ở lỗ 10 A. Muốn đo điện áp phải chuyển que đỏ về lỗ VΩ.')],
'HP15-03':[('cam-bien-tu-cam','**Cảm biến tiệm cận điện cảm**, mắt xích đầu tiên cần nhìn.'),('plc-s7-1200','**PLC** có hàng đèn nhỏ cho từng ngõ vào và ngõ ra.')],
'HP15-05':[('nut-dung-khan-cap','**Nút dừng khẩn cấp** phải luôn trống trải, với tay tới được.')],
'HP16-01':[('contactor','**Khởi động từ**, thiết bị KM1 trong sơ đồ.')],
'HP16-02':[('contactor','**Khởi động từ.** Tiếp điểm phụ 13-14 dùng để tự giữ nằm trên thiết bị này.')],
'HP16-04':[('bang-tai','**Băng tải** thật trong nhà xưởng.')],
'HP16-05':[('plc-s7-1200','**PLC** Siemens S7-1200.'),('xi-lanh','**Xi lanh khí nén** có hai đầu cắm ống khí, loại hai tác động.')],
'HP16-06':[('xi-lanh-tren-may','**Xi lanh trên máy thật** có gắn cảm biến vị trí.')],
'HP08-01':[('trong-tu-dien','**Bên trong một tủ điện thật.** Dây chạy trong máng nhựa có khe, thiết bị xếp thành hàng. Chỉ xem ảnh, không tự mở tủ.')],
'HP08-02':[('contactor','**Khởi động từ**, nơi hai mạch gặp nhau: cuộn dây thuộc mạch điều khiển, tiếp điểm chính thuộc mạch động lực.')],
'HP08-03':[('bien-tan-siemens','**Nhãn thật trong tủ điện.** Nhãn vàng **-15A2** là tên thiết bị. Ống nhãn trên dây ghi **-15A2:1**, **-15A2:2**: dây này cắm vào thiết bị 15A2, chân 1, chân 2.')],
'HP09-01':[('plc-s7-1200','**PLC Siemens S7-1200.** Khối lớn bên trái có CPU, hai khối nhỏ bên phải là module mở rộng.')],
'HP09-02':[('plc-s7-1200','**PLC Siemens S7-1200** gắn thêm hai module ở bên phải để có thêm ngõ vào, ngõ ra.')],
'HP09-07':[('plc-s7-1200','**Siemens S7-1200**, một trong ba dòng PLC của bài. Muốn biết đúng loại, luôn đọc mã in trên thân.')],
'HP10-01':[('bien-tan-nho','**Biến tần nhỏ** đã tháo nắp. Màn hình đang hiện 60.0. Hàng ốc phía dưới là nơi đấu dây, chỉ thợ điện mở khi đã khoá nguồn và chờ xả hết điện.')],
'HP10-02':[('bien-tan-siemens','**Biến tần Siemens trong tủ.** Màn hình hiện 0.00 Hz. Nút xanh là chạy, nút đỏ là dừng, **P** là vào thông số. Dòng cảnh báo ghi phải chờ **5 phút** cho điện xả hết.')],
'HP10-03':[('dong-co-buoc','**Động cơ bước** cỡ Nema 17, có bốn dây. Động cơ servo công nghiệp thường dài hơn và có thêm cáp encoder.')],
'HP10-04':[('encoder','**Encoder có trục.** Trục này nối với trục máy, quay theo máy. Dây tín hiệu đi ra ở bên trái.')],
'HP10-05':[('hmi-op77b','**HMI loại phím bấm** Siemens OP77B. Phím vàng **ACK** là xác nhận cảnh báo, phím xanh **ENTER** là nhập. HMI đời mới thường là màn hình cảm ứng.')],
'HP11-01':[('banh-rang','**Hai kiểu truyền động trong một ảnh.** Bên trái là cặp bánh răng côn đổi hướng quay. Ở giữa là trục vít kéo bánh răng lớn phía trên. Đây là cơ cấu ngoài trời ở một đập nước.')],
'HP11-02':[('dai-thang','**Nhiều dây đai thang chạy song song.** Bánh nhỏ ở động cơ kéo bánh lớn, nên bánh lớn quay chậm hơn. Ảnh để lộ dây đai, khi chạy phải có tấm che.')],
'HP11-03':[('vong-bi','**Vòng bi 6304** nhìn thẳng. Vòng ngoài lắp vào vỏ máy, vòng trong ôm trục, các viên bi nằm giữa.')],
'HP11-04':[('vit-me-bi','**Hai trục vít me bi.** Khối ở giữa mỗi trục là đai ốc. Ảnh nhỏ cho thấy các viên bi chạy trong rãnh.')],
'HP12-02':[('mui-vit-ph2','**Mũi vít PH2.** Chữ khắc trên thân cho biết cỡ. Mũi phải đúng loại và đúng cỡ với đầu vít.')],
'HP13-01':[('may-ep-thuy-luc','**Máy ép thủy lực** dùng để ép nhựa, bên phải là tủ điều khiển.'),('may-ep-servo','**Máy ép thủy lực dùng động cơ servo** 440 tấn. Loại này kết hợp dầu ép và servo, khác với máy ép servo dùng vít me.')],
'HP13-02':[('may-ep-thuy-luc','**Máy ép thủy lực thật**, lực kẹp 200 tấn ở áp suất 160 bar theo người chụp. Trụ kim loại sáng ở giữa phía dưới là pít-tông đẩy bàn ép lên.')],
'HP14-01':[('laser-thung-inox','**Laser đang khắc lên thùng thép không gỉ.** Đây **không phải máy CAJO**. Chú ý tam giác vàng cảnh báo tia laser. Trong xưởng phải có tấm che, không nhìn vào điểm sáng.'),('may-laser-khac','**Máy khắc laser dạng tủ** của hãng Gravograph, **không phải máy CAJO**. Nắp che là một phần bảo vệ.')],
'HP14-02':[('galvo','**Hai gương quét (galvo)**, mỗi gương gắn trên một động cơ nhỏ. Ảnh chụp trong máy chiếu laser, đầu khắc laser dùng cùng nguyên lý nhưng được đóng kín.')],
'HP14-03':[('ma-in','**Mã Data Matrix và ngày tháng** nhìn gần. Mã này được **in phun mực**, không phải khắc laser, nhưng cách nhìn chất lượng giống nhau: chấm rõ, đủ chấm, không nhoè.')],
'HP16-03':[('contactor','**Khởi động từ.** Mạch đảo chiều cần hai cái như thế này.')],
'HP16-07':[('may-ep-thuy-luc','**Máy ép thủy lực** và tủ điều khiển đứng cạnh.')],
'HP16-08':[('mui-vit-ph2','**Mũi vít PH2**, chi tiết mòn nhanh nhất trên máy bắt vít.')],
'HP16-09':[('galvo','**Hai gương quét** bên trong một máy chiếu laser, cùng nguyên lý với đầu quét của máy khắc.')],
}
def out(k): return f'assets/photos/{k}.webp'
if SRC:
    for k,(f,*_) in A.items():
        if not os.path.exists(os.path.join(SRC,f+'.img')): continue
        i=Image.open(os.path.join(SRC,f+'.img')); icc=i.info.get('icc_profile'); i=ImageOps.exif_transpose(i)
        if icc:
            try: i=ImageCms.profileToProfile(i,ImageCms.ImageCmsProfile(io.BytesIO(icc)),ImageCms.createProfile('sRGB'),outputMode='RGB')
            except ImageCms.PyCMSError: print('Hồ sơ màu không khớp kiểu ảnh, bỏ qua hồ sơ:',k)
        i=i.convert('RGB')
        i.thumbnail((800,900),Image.LANCZOS); i.save(os.path.join(R,out(k)),'WEBP',quality=76,method=6)
for id,ps in B.items():
    p=f'{R}/data/lessons/{id}.json'; d=json.load(open(p)); d['photos']=[]
    for k,cap in ps:
        _,page,who,(lic,lu),alt=A[k]; w,h=Image.open(os.path.join(R,out(k))).size
        d['photos'].append(dict(src=out(k),alt=alt,caption=cap,credit=who,license=lic,**({'licenseUrl':lu} if lu else {}),sourceUrl=C+page,w=w,h=h))
    d.pop('photoNote',None)
    json.dump(d,open(p,'w'),ensure_ascii=False,indent=1)
