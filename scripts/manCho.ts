import { bieuTuong, type TenHinh } from './bieuTuong';
import { ICON, LOGO } from './logo';
import { MAU } from './mauSac';
import { SO_30, THE_LHU30 } from './so30';
import { napKieu } from './kieu';

/** Tải lâu hơn chừng này giây thì báo là vẫn đang chạy. */
const GIAY_LAU = 8;
/** Hiện ít nhất chừng này giây, để cảnh nào mở nhanh quá cũng không chớp một cái. */
const GIAY_IT_NHAT = 0.6;
const GIAY_MO = 0.3;

const KIEU = `
.man-cho{position:absolute;inset:0;z-index:1000;display:grid;place-items:center;background:linear-gradient(#cfe1ef,${MAU.chanTroi} 45%,#f4f8fb);color:#16294a;font-family:system-ui,sans-serif;text-align:center;opacity:0;transition:opacity ${GIAY_MO}s;user-select:none;-webkit-user-select:none;touch-action:none}
.man-cho.hien{opacity:1}
.man-cho>div:first-child{display:flex;flex-direction:column;align-items:center;padding:24px}
.man-cho .o{display:grid;place-items:center;width:76px;height:76px;margin-bottom:20px;border-radius:22px;background:${MAU.mai};color:${MAU.vang};box-shadow:0 8px 24px #1f4e9e4d}
.man-cho i{display:block;width:40px;height:40px;background:currentColor}
.man-cho b{font-size:24px;font-weight:700;line-height:1.25}
.man-cho img{display:block;-webkit-user-drag:none}
.man-cho .logo{position:relative;width:min(300px,74vw,64vh)}
.man-cho .logo .truong{width:100%;height:auto}
.man-cho .logo .so{position:absolute;left:64%;top:35%;width:33%;height:auto}
.man-cho .the{height:22px;width:auto}
.man-cho .logo+.the{margin-top:min(20px,3.5vh)}
.man-cho .the+p{margin-top:min(26px,4vh)}
.man-cho .chan{position:absolute;left:0;right:0;bottom:max(20px,4vh);display:flex;align-items:center;justify-content:center;gap:14px}
.man-cho .chan .logo{width:112px;aspect-ratio:2.39}
.man-cho .chan .truong{height:100%;object-fit:cover;object-position:top}
.man-cho .chan .so{top:53.4%}
.man-cho .chan .the{height:18px;margin:0}
.man-cho p{min-height:20px;margin:6px 0 22px;font-size:15px;line-height:20px;color:#4a5f82}
.man-cho .vach{width:200px;height:5px;border-radius:3px;background:#1f4e9e26;overflow:hidden}
.man-cho .vach::before{content:'';display:block;width:40%;height:100%;border-radius:3px;background:linear-gradient(90deg,${MAU.mai} 60%,${MAU.vang} 60%);animation:man-cho 1.2s ease-in-out infinite}
.man-cho button{height:48px;padding:0 24px;border:0;border-radius:14px;background:${MAU.mai};color:#fff;font:600 16px system-ui,sans-serif;cursor:pointer}
@keyframes man-cho{from{transform:translateX(-100%)}to{transform:translateX(250%)}}
@media (min-width:600px) and (min-height:600px){.man-cho .o{width:92px;height:92px;border-radius:26px}.man-cho i{width:48px;height:48px}.man-cho b{font-size:30px}.man-cho p{font-size:17px}.man-cho .vach{width:240px}.man-cho>div:first-child .logo{width:400px}.man-cho>div:first-child .the{height:30px}}
@media (max-height:420px){.man-cho .o{width:60px;height:60px;margin-bottom:12px}.man-cho p{margin-bottom:12px}.man-cho>div:first-child{padding-bottom:64px}.man-cho>div:first-child:has(.logo){padding:12px}.man-cho .chan{bottom:14px}}
@media (prefers-reduced-motion:reduce){.man-cho .vach::before{width:100%;opacity:.6;animation:none}}
`;

const cho = (giay: number) => new Promise((xong) => setTimeout(xong, giay * 1000));
const khungHinh = () => new Promise((xong) => requestAnimationFrame(xong));

const anh = (className: string, src: string, alt = '') => Object.assign(new Image(), { className, src, alt });

/** Logo trường có số 30 nằm dưới cổ chim, và #LHU30 đi kèm. */
function logo30(ten: string): [HTMLElement, HTMLElement] {
  const logo = Object.assign(document.createElement('div'), { className: 'logo' });
  logo.append(anh('truong', LOGO, ten), anh('so', SO_30));
  return [logo, anh('the', THE_LHU30, '#LHU30')];
}

/** Màn hình loading, che hết `cha`. Có `hinh` là của một cơ sở; không có là của cả trường, hiện logo thay cho tên. */
export class ManCho {
  private readonly man = document.createElement('div');
  private readonly chu = document.createElement('p');
  private readonly vach = Object.assign(document.createElement('div'), { className: 'vach' });
  private readonly tu = performance.now();
  private lau = 0;

  constructor(cha: HTMLElement, hinh: TenHinh | null, tieuDe: string, private readonly loi: string) {
    napKieu('man-cho', KIEU);
    const giua = document.createElement('div');
    if (hinh) {
      const o = Object.assign(document.createElement('div'), { className: 'o' });
      o.append(bieuTuong(hinh));
      giua.append(o, Object.assign(document.createElement('b'), { textContent: tieuDe }));
    } else giua.append(...logo30(tieuDe));
    giua.append(this.chu, this.vach);
    this.man.className = 'man-cho';
    this.man.role = 'status';
    this.man.append(giua);
    if (hinh) {
      const chan = Object.assign(document.createElement('div'), { className: 'chan' }); // chỉ con chim và số 30, chữ bị cắt đi
      chan.append(...logo30('Đại học Lạc Hồng'));
      this.man.append(chan);
    }
    this.dangTai();
    cha.append(this.man);
  }

  private dangTai(): void {
    this.chu.textContent = this.loi;
    this.lau = window.setTimeout(() => { this.chu.textContent = 'Vẫn đang tải, chờ thêm chút nhé…'; }, GIAY_LAU * 1000);
  }

  /** `ngay` là che liền, không để thấy cảnh cũ chút nào. */
  async hien(ngay = false): Promise<void> {
    if (ngay) this.man.style.transition = 'none';
    else await khungHinh();
    this.man.classList.add('hien');
    if (!ngay) await cho(GIAY_MO);
  }

  /** Cảnh mới đã có: đợi nó vẽ được vài khung hình (model còn phải đưa lên card màn hình) rồi mờ đi. */
  async xong(): Promise<void> {
    for (let i = 0; i < 4; i++) await khungHinh();
    await cho(Math.max(GIAY_IT_NHAT - (performance.now() - this.tu) / 1000, 0));
    this.man.style.transition = '';
    this.man.classList.remove('hien');
    await cho(GIAY_MO);
    this.bo();
  }

  /** Tải hỏng: hiện nút thử lại, và đợi tới khi họ bấm. */
  async hong(): Promise<void> {
    clearTimeout(this.lau);
    const nut = Object.assign(document.createElement('button'), { textContent: 'Thử lại' });
    this.chu.textContent = 'Không tải được. Kiểm tra mạng rồi thử lại.';
    this.vach.replaceWith(nut);
    await new Promise((bam) => nut.addEventListener('click', bam, { once: true }));
    nut.replaceWith(this.vach);
    this.dangTai();
  }

  bo(): void {
    clearTimeout(this.lau);
    this.man.remove();
  }
}

// Mới vào trang của bản build: che từ lúc mã của game chạy tới khi toàn cảnh vẽ xong. Kit ghi tình trạng vào #message:
// rỗng là đã chạy, còn chữ khác là báo lỗi. Trong editor không có #message nên không hiện.
const tinhTrang = typeof document === 'undefined' ? null : document.getElementById('message');
if (tinhTrang?.textContent) {
  document.head.append(Object.assign(document.createElement('link'), { rel: 'icon', type: 'image/png', href: ICON }));
  const man = new ManCho(document.body, null, 'Đại học Lạc Hồng', 'Đang mở toàn cảnh…');
  void man.hien(true);
  new MutationObserver((_, theoDoi) => {
    theoDoi.disconnect();
    if (tinhTrang.textContent) man.bo();
    else void man.xong();
  }).observe(tinhTrang, { childList: true, characterData: true, subtree: true });
}
