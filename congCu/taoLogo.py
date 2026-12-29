"""Tách nền trắng của congCu/logo.png và ghi scripts/logo.ts (ảnh nằm luôn trong mã để màn hình loading có ngay).
Chạy trong thư mục dự án:  python3 congCu/taoLogo.py   (cần Pillow)"""
import base64, io
from PIL import Image

goc = Image.open('congCu/logo.png').convert('RGB')
W, H = goc.size
CHIM = 400  # trên dòng này là chim, dưới là chữ


def tach(im):
    """Màu gốc in trên nền trắng: suy ra độ trong từ kênh tối nhất của từng màu mực."""
    ra = Image.new('RGBA', im.size)
    vao, den = im.load(), ra.load()
    for y in range(im.height):
        for x in range(im.width):
            c = vao[x, y]
            i = min(range(3), key=lambda k: c[k])
            muc = 78 if y < CHIM else 45  # kênh tối nhất của mực: vàng ở chim, xanh và đỏ mận ở chữ
            a = min(1, (255 - c[i]) / (255 - muc))
            if a < 0.02:
                continue
            den[x, y] = tuple(max(0, min(255, round((v - 255 * (1 - a)) / a))) for v in c) + (round(a * 255),)
    return ra


def ma(im, loai, **k):
    b = io.BytesIO()
    im.save(b, loai, **k)
    return f'data:image/{loai.lower()};base64,' + base64.b64encode(b.getvalue()).decode()


logo = tach(goc)
logo = logo.crop(logo.getbbox())
chim = tach(goc).crop((0, 0, W, CHIM))
chim = chim.crop(chim.getbbox())
canh = max(chim.size)
vuong = Image.new('RGBA', (canh, canh))
vuong.paste(chim, ((canh - chim.width) // 2, (canh - chim.height) // 2))
to = logo.resize((720, round(720 * logo.height / logo.width)), Image.LANCZOS)
anh = {
    'LOGO': (ma(to, 'WEBP', quality=88, method=6), f'Logo đầy đủ của trường, {to.width} × {to.height}.'),
    'ICON': (ma(vuong.resize((96, 96), Image.LANCZOS), 'PNG', optimize=True), 'Icon của trang, 96 × 96.'),
}
with open('scripts/logo.ts', 'w') as f:
    f.write('// Sinh tự động từ congCu/logo.png bằng congCu/taoLogo.py, đừng sửa tay.\n')
    for ten, (du, chu) in anh.items():
        f.write(f"/** {chu} */\nexport const {ten} = '{du}';\n")
        print(ten, chu, round(len(du) / 1024, 1), 'kB')
