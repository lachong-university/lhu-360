"""Quay lại trailer LHU 360. Không sửa kit creeper và không sửa bản build: mọi thứ chạy trên một bản sao tạm.
1. python3 may.py            → tự build bản sao bằng kit ở ../creeper (cần bun), rồi mở http://127.0.0.1:8372 , bảng điều khiển trình duyệt gõ:  await sanPhim; SS=2; quayPhim()
   (theo dõi bằng `tienDo`; quay lại riêng vài cảnh: quayPhim(['cs2','thuvien']); góc máy, chữ và hiệu ứng nằm trong phim.js, bảng CANH và HIEU_UNG)
2. blender -b --factory-startup -P ghep.py -- /var/tmp/quay360/khung <đường dẫn>/Trailer_LHU360.mp4 3600
"""
import http.server,functools,re,shutil,pathlib,subprocess
DAY=pathlib.Path(__file__).resolve().parent;DUAN=DAY.parents[1];KIT=DUAN.parent/'creeper';TAM=pathlib.Path('/var/tmp/quay360');BAN=TAM/'duan';GAME=BAN/'dist'
shutil.rmtree(BAN,ignore_errors=True);shutil.copytree(DUAN,BAN,ignore=shutil.ignore_patterns('.git','dist','trailer','congCu'))
subprocess.run(['bun','server/buildCli.ts',str(BAN)],cwd=KIT,check=True)
for t in ('khung','anh'):(TAM/t).mkdir(parents=True,exist_ok=True)
for f in ('quay.js','phim.js','hinh.js'):shutil.copy(DAY/f,GAME/f)
# Thay vòng lặp vẽ của game bằng window.QUAY để phim tự điều khiển từng khung hình
MAU=re.compile(r"let (\w+)=new \w+\((\w+)\),\w+=new \w+,\w+=0;\2\.setAnimationLoop\(.*?\1\.render\((\w+),(\w+),(\w+)\.postProcessing\(\)\)\}\)",re.S);so=0
for f in (GAME/'_app').glob('index-*.js'):
    s,n=MAU.subn(r'let \1=new_POST;window.QUAY={renderer:\2,world:\3,camera:\4,game:\5,post:\1}',s0:=f.read_text())
    if n:
        lop=re.search(r'let (\w+)=(new \w+\(\w+\)),\w+=new \w+,\w+=0;\w+\.setAnimationLoop',s0)[2]
        f.write_text(s.replace('=new_POST;','='+lop+';'));so+=n
assert so==1,'Kit đã đổi vòng lặp vẽ: sửa lại MAU'
p=GAME/'index.html';p.write_text(p.read_text().replace('</head>','<script type="module" src="./quay.js"></script></head>'))
class H(http.server.SimpleHTTPRequestHandler):
    def do_POST(self):
        b=self.rfile.read(int(self.headers['Content-Length'])); m=re.fullmatch(r'/(khung|anh)/(\w+)',self.path)
        if m:(TAM/m[1]/(m[2]+'.jpg')).write_bytes(b)
        self.send_response(200 if m else 404); self.send_header('Content-Length','0'); self.end_headers()
    def end_headers(self): self.send_header('Cache-Control','no-store'); super().end_headers()
    def log_message(self,*a): pass
print('Mở http://127.0.0.1:8372')
http.server.ThreadingHTTPServer(('127.0.0.1',8372),functools.partial(H,directory=str(GAME))).serve_forever()
