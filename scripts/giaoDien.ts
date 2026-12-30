import type { Game, Script } from 'creeper';
import type { Object3D } from 'three';
import { bieuTuong, hinhCoSo, type TenHinh } from './bieuTuong';
import { NHAY, datDoNhay, doNhay, type Chuot, type TenCheDo } from './cheDo';
import { MAU } from './mauSac';
import { GIOI, type Gioi } from './nhanVat';
import type PhongBan from './PhongBan';
import { napKieu } from './kieu';
import { XemPhong } from './xemPhong';

/** Cảm ứng: cạnh ngắn màn hình từ chừng này (px) là máy tính bảng, mọi thứ to thêm chừng này lần. */
const [CANH_TABLET, TO_TABLET] = [600, 1.2];
/** Dùng chuột: cửa sổ cao hơn chừng này (px) thì mọi thứ to theo, tới chừng này lần. */
const [CAO_PC, TO_PC] = [900, 1.6];
/** Hẹp hơn chừng này (px) thì hàng chế độ xuống dòng thứ hai, bảng chọn cơ sở mở từ dưới lên. Dùng chuột thì nút có thêm phím tắt nên cần rộng hơn. */
const [RONG_TAY, RONG_CHUOT] = [640, 740];
/** Trên máy cảm ứng nhãn tên cơ sở cao chừng này (px); trong scene nó cao 20 đơn vị. */
const CAO_NHAN = 26;
/** Trên máy cảm ứng lời hướng dẫn tự mờ đi sau chừng này giây, trừ khi họ tự bấm nút để xem. */
const GIAY_GOI_Y = 5;
/** Bán kính cần điều khiển (px), và đẩy ít hơn chừng này phần thì coi như chưa đẩy. */
const [BAN_KINH, VUNG_CHET] = [44, 0.12];

/** Lời hướng dẫn: làm gì (một hình, hoặc các phím cách nhau dấu cách) thì được gì. */
export type HuongDan = readonly (({ readonly hinh: TenHinh } | { readonly phim: string }) & { readonly viec: string })[];

interface NutAo {
  readonly chu: string;
  readonly hinh: TenHinh;
  /** Phím nó bấm thay. */
  readonly phim: string;
  /** Bấm một lần là giữ luôn tới khi bấm lại. */
  readonly giu?: boolean;
}
/** Nút bên phải của từng chế độ, từ trái sang. Hai nút chung một nhóm thì thành một thanh dọc. */
const NUT: Readonly<Record<TenCheDo, readonly (readonly NutAo[])[]>> = {
  trencao: [],
  dibo: [[{ chu: 'Chạy', hinh: 'chay', phim: 'ShiftLeft', giu: true }], [{ chu: 'Nhảy', hinh: 'nhay', phim: 'Space' }]],
  freecam: [[{ chu: 'Nhanh', hinh: 'nhanh', phim: 'ShiftLeft', giu: true }], [{ chu: 'Lên', hinh: 'len', phim: 'KeyE' }, { chu: 'Xuống', hinh: 'xuong', phim: 'KeyQ' }]],
};

const [NEN, CHU, NHAT] = ['#fffffff2', '#16294a', '#e9effa'];
const BONG = '0 1px 2px #10203a33,0 4px 14px #10203a33';
const t = (px: number) => `calc(${px}px * var(--t))`;
const chu = (px: number, dam = 600) => `font:${dam} ${t(px)}/1.2 system-ui,sans-serif`;
// Kit có luật ".creeper-ui * { all: initial }": div thành inline, chữ không theo cha. Hai dòng đầu lấy lại, còn display thì khai ở từng cái.
const KIEU = `
.cam-ung,.cam-ung *{touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.ung *{font:inherit;color:inherit}
.co-ung [data-ten]:not([data-ten="NguonBanDo"]){display:none !important}
.cam-ung [data-ten="NguonBanDo"]{left:50% !important;top:calc(100% - 5px * var(--k)) !important;transform:translate(-50%,-100%) !important;font-size:calc(10px * var(--k)) !important}
.ung{display:block;position:absolute;inset:0;z-index:30;pointer-events:none;color:${CHU}}
.ung button{display:flex;align-items:center;justify-content:center;margin:0;padding:0;border:0;background:none;pointer-events:auto;cursor:pointer}
.ung button:hover{filter:none}
.ung button:active{filter:brightness(.92)}
.ung button *{pointer-events:none}
.ung button:focus-visible{outline:3px solid #7fb0ff;outline-offset:2px}
@media (hover:hover){.ung .lui:hover,.ung .hoi:not(.dang):hover,.ung .chon:hover{background:#fff;color:${MAU.mai}}.ung .che-do button:not(.dang):hover,.ung .nguoi button:not(.dang):hover{background:${NHAT}}.ung .luoi button:not(.dang):hover{background:#d5e1f6}.ung .dau button:hover{color:${MAU.mai}}}
.ung kbd{display:inline-block;flex:none;min-width:${t(18)};padding:${t(2)} ${t(5)};border-radius:${t(5)};background:#10203a14;${chu(11, 700)};text-align:center}
.ung .dang kbd,.ung .goi-y kbd{background:#ffffff26;color:${MAU.vang}}
.ung .che-do .dang i,.ung .luoi .dang i,.ung .nguoi .dang i{color:${MAU.vang}}
.cam-ung .ung .thanh kbd,.cam-ung .ung .nguoi kbd{display:none}
.ung i{display:block;flex:none;width:${t(22)};height:${t(22)};background:currentColor}

.ung .thanh{display:flex;position:absolute;left:${t(12)};right:${t(12)};top:${t(12)};flex-wrap:wrap;justify-content:space-between;gap:${t(8)};pointer-events:none}
.ung .noi{display:flex;gap:${t(8)};pointer-events:none}
.ung .lui,.ung .hoi,.ung .chon,.ung .che-do{height:${t(48)};border-radius:${t(14)};background:${NEN};box-shadow:${BONG}}
.ung .lui{width:${t(48)}}
.ung .hoi{gap:${t(6)};min-width:${t(48)};margin-left:auto;padding:0 ${t(12)}}
.ung .hoi.dang{background:${MAU.mai}}
.ung .hoi.dang i{color:${MAU.vang}}
.cam-ung .ung .noi{min-width:0}
.cam-ung.hep .ung .noi{max-width:calc(100% - ${t(112)})}
.cam-ung:not(.hep) .ung .thanh{flex-wrap:nowrap}
.cam-ung .ung .thanh>:not(.noi){flex-shrink:0}
.cam-ung .ung .chon{min-width:0}
.cam-ung .ung .chon span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ung .chinh{display:none}
.cam-ung .ung .chinh{display:flex}
.cam-ung .ung .chinh+.hoi{margin-left:0}
.ung .chon{gap:${t(8)};padding:0 ${t(12)} 0 ${t(14)};${chu(16, 700)};white-space:nowrap}
.ung .chon i:first-child{color:${MAU.mai}}
.ung .chon i:last-child{width:${t(18)};height:${t(18)};opacity:.6}
@media (max-width:370px),(max-width:700px) and (max-height:430px){.cam-ung .ung .chon i:last-child{display:none}}
.ung .che-do{display:flex;padding:${t(4)};gap:${t(2)};pointer-events:auto}
.ung .che-do button{height:100%;gap:${t(6)};padding:0 ${t(12)};border-radius:${t(10)};${chu(14)};white-space:nowrap}
.ung .che-do button.dang{background:${MAU.mai};color:#fff}
.hep .ung .che-do{width:100%}
.hep .ung .che-do button{flex:1;padding:0}

.ung .nguoi{display:none;position:absolute;right:${t(12)};top:${t(68)};flex-direction:column;gap:${t(2)};padding:${t(4)};border-radius:${t(14)};background:${NEN};box-shadow:${BONG};pointer-events:auto}
.hep .ung .nguoi{top:${t(124)}}
.ung.co-nguoi .nguoi{display:flex}
.ung .nguoi button{flex-direction:column;gap:${t(2)};width:${t(48)};height:${t(50)};border-radius:${t(10)};${chu(12)}}
.ung .nguoi button.dang{background:${MAU.mai};color:#fff}
.ung .nguoi kbd{align-self:center;margin:${t(2)} 0}
.ung .goi-y{display:flex;flex-wrap:wrap;justify-content:center;gap:${t(6)} ${t(16)};position:absolute;left:50%;bottom:${t(30)};transform:translateX(-50%);width:max-content;max-width:calc(100% - ${t(24)});padding:${t(8)} ${t(14)};border-radius:${t(18)};background:#10203acc;color:#fff;${chu(13, 500)};pointer-events:none;transition:opacity .25s,visibility .25s}
.co-ung:not(.cam-ung) .ung .goi-y{bottom:${t(16)}}
.ung .goi-y span{display:flex;align-items:center;gap:${t(4)};white-space:nowrap}
.ung .goi-y i{margin-right:${t(2)};color:${MAU.vang}}
.ung .goi-y kbd:last-of-type{margin-right:${t(3)}}
.cam-ung.hep .ung .can-ao~.goi-y{bottom:auto;top:${t(126)}}
.ung .goi-y.an{opacity:0;visibility:hidden}

.ung .nhay{display:none;position:absolute;right:${t(12)};top:${t(68)};width:${t(330)};align-items:center;gap:${t(12)};height:${t(56)};padding:0 ${t(16)};border-radius:${t(14)};background:${NEN};box-shadow:${BONG};${chu(14)};white-space:nowrap;pointer-events:auto}
.hep .ung .nhay{top:${t(124)};left:${t(12)};width:auto}
.cam-ung .ung.mo-nhay .nhay{display:flex}
.cam-ung .ung.mo-nhay .goi-y,.cam-ung .ung.mo-nhay .nguoi{display:none}
.ung .ray{display:block;position:relative;flex:1;height:100%;cursor:pointer}
.ung .ray::before{content:"";position:absolute;left:0;right:0;top:50%;height:${t(6)};margin-top:${t(-3)};border-radius:${t(3)};background:linear-gradient(90deg,${MAU.mai} var(--phan),#cfdaee var(--phan))}
.ung .ray b{display:block;position:absolute;left:var(--phan);top:50%;width:${t(28)};height:${t(28)};margin:${t(-14)};border-radius:50%;background:${MAU.mai};box-shadow:inset 0 0 0 ${t(3)} ${MAU.vang},${BONG};pointer-events:none}
.ung .ray:focus-visible{outline:3px solid #7fb0ff;border-radius:${t(8)}}
.ung .nhay .so{display:block;min-width:${t(30)};text-align:right;${chu(14, 700)};color:${MAU.mai}}

.ung .can-ao,.ung .nut-ao{display:none}
.cam-ung .ung .can-ao{display:block;position:absolute;left:${t(22)};bottom:${t(34)};width:${t(132)};height:${t(132)};border-radius:50%;background:#10203a40;border:2px solid #ffffffd9;box-shadow:0 0 0 1px #10203a26;pointer-events:auto}
.ung .can-ao b{display:block;position:absolute;left:50%;top:50%;width:${t(58)};height:${t(58)};margin:calc(${t(-58)} / 2);border-radius:50%;background:${MAU.mai};box-shadow:inset 0 0 0 ${t(3)} ${MAU.vang},${BONG};pointer-events:none}
.cam-ung .ung .nut-ao{display:flex;position:absolute;right:${t(18)};bottom:${t(34)};gap:${t(12)};align-items:flex-end;pointer-events:none}
.ung .nhom{display:flex;flex-direction:column;border-radius:${t(36)};background:${MAU.mai};color:#fff;box-shadow:${BONG};overflow:hidden;pointer-events:auto}
.ung .nhom button{flex-direction:column;gap:${t(3)};width:${t(72)};height:${t(72)};${chu(12)}}
.ung .nhom i{width:${t(26)};height:${t(26)};color:${MAU.vang}}
.ung .nhom button+button{border-top:1px solid #ffffff33}
.ung .nhom button.dang{background:${MAU.vang};color:${CHU}}
.ung .nhom button.dang i{color:${MAU.mai}}

.ung .chu{display:flex;flex-direction:column;gap:${t(2)};min-width:0}
.ung .ten,.ung .phu{display:block}
.ung .phong{display:none;position:absolute;left:${t(12)};top:${t(72)};width:${t(290)};max-height:calc(100% - ${t(142)});flex-direction:column;border-radius:${t(16)};background:${NEN};box-shadow:${BONG};overflow:hidden;pointer-events:auto}
.ung.xem .phong{display:flex}
.ung .dau-phong{flex:none;gap:${t(8)};height:${t(48)};padding:0 ${t(14)};${chu(16, 700)}}
.ung .dau-phong i:first-child{color:${MAU.mai}}
.ung .dau-phong i:last-child{width:${t(18)};height:${t(18)};margin-left:auto;opacity:.6;rotate:180deg}
.ung .gon .dau-phong i:last-child{rotate:none}
.ung .dem{display:block;padding:${t(3)} ${t(8)};border-radius:${t(10)};background:${NHAT};${chu(12, 700)};color:${MAU.mai}}
.ung .ds{display:flex;flex-direction:column;gap:${t(2)};min-height:0;padding:0 ${t(6)} ${t(8)};overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
.cam-ung .ung .ds,.cam-ung .ung .ds *{touch-action:pan-y}
.ung .gon .ds{display:none}
.ung .dong{display:flex;flex:none;align-items:center;justify-content:flex-start;gap:${t(10)};min-height:${t(44)};padding:${t(5)} ${t(8)};border-radius:${t(10)};text-align:left}
.ung .dong .ten{${chu(14)};line-height:1.25}
.ung .dong .phu{${chu(12, 500)};color:#53637f}
.ung .dong i:first-child{color:${MAU.mai}}
.ung div.dong i:first-child{opacity:.55}
.ung .dong i:last-child{width:${t(18)};height:${t(18)};margin-left:auto;color:${MAU.mai};opacity:.55}
.ung .dong.dang{background:${MAU.mai};color:#fff}
.ung .dong.dang .phu{color:#d5e1f6}
.ung .dong.dang i{color:${MAU.vang};opacity:1}
@media (hover:hover){.ung button.dong:not(.dang):hover{background:${NHAT}}}
.ung .muc{display:block;padding:${t(10)} ${t(8)} ${t(4)};${chu(12, 700)};color:#53637f}
.hep .ung .phong{top:${t(128)};max-height:calc(100% - ${t(200)})}
.cam-ung.hep .ung .phong{left:${t(12)};right:${t(12)};top:auto;bottom:${t(26)};width:auto;max-height:40%}
.cam-ung.hep .ung.xem .goi-y{bottom:auto;top:${t(126)}}
.cam-ung.hep .ung.xem .goi-y,.cam-ung.hep .ung.mo-nhay .phong{pointer-events:none}

.ung .chi-dan{display:block;position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none}
.ung .moc{display:block;position:absolute;left:0;top:0;opacity:1;transition:opacity .2s}
.ung .moc.an{opacity:0}
.ung .cot{display:block;position:absolute;left:${t(-1)};bottom:0;width:${t(2)};height:var(--cot);background:${MAU.mai};box-shadow:0 0 0 1px #ffffff80}
.ung .cot::after{content:"";position:absolute;left:50%;bottom:0;width:${t(8)};height:${t(8)};margin:0 0 ${t(-4)} ${t(-4)};border-radius:50%;background:${MAU.vang};box-shadow:0 0 0 ${t(2)} ${MAU.mai}}
.ung .bien{display:flex;position:absolute;left:0;bottom:var(--cot);transform:translateX(-50%);align-items:center;gap:${t(7)};width:max-content;max-width:${t(230)};padding:${t(6)} ${t(11)} ${t(8)} ${t(9)};border-radius:${t(10)};background:${MAU.mai};color:#fff;box-shadow:inset 0 ${t(-3)} ${MAU.vang},${BONG}}
.ung .bien .ten{${chu(13, 700)}}
.ung .bien .phu{${chu(11, 500)};color:#d5e1f6;font-variant-numeric:tabular-nums}
.ung .bien i{width:${t(20)};height:${t(20)};color:${MAU.vang}}
.ung .bien i:last-child{display:none}
.ung .dich .bien{background:${MAU.vang};color:${CHU};box-shadow:inset 0 ${t(-3)} ${MAU.mai},${BONG}}
.ung .dich .bien .phu{color:${CHU}}
.ung .dich .bien i{color:${MAU.mai}}
.ung .mep .cot{display:none}
.ung .mep .bien i:last-child{display:block;order:-1}
.ung .mep.phai .bien i:last-child{order:1;rotate:180deg}

.ung .bang{display:none;position:absolute;inset:0;background:#10203a59;pointer-events:auto}
.ung.mo .bang{display:block}
.co-ung .ung.mo .can-ao,.co-ung .ung.mo .nut-ao,.co-ung .ung.mo .goi-y{display:none}
.ung .to{display:block;position:absolute;left:${t(12)};top:${t(12)};width:min(${t(560)},calc(100% - ${t(24)}));padding:${t(6)} ${t(12)} ${t(12)};border-radius:${t(18)};background:#fff;box-shadow:0 8px 30px #10203a59;animation:ung-mo .18s ease-out}
.hep .ung .to{left:50%;top:auto;bottom:0;width:min(${t(560)},100%);margin-left:calc(min(${t(560)},100%) / -2);padding-bottom:${t(24)};border-radius:${t(20)} ${t(20)} 0 0}
@keyframes ung-mo{from{opacity:0;translate:0 12px}}
@media (prefers-reduced-motion:reduce){.ung .to{animation:none}}
.ung .dau{display:flex;align-items:center;justify-content:space-between;height:${t(48)};padding-left:${t(4)};${chu(17, 700)}}
.ung .dau button{width:${t(44)};height:${t(44)}}
.ung .luoi{display:grid;grid-template-columns:repeat(3,1fr);gap:${t(8)}}
.ung .luoi button{height:${t(56)};gap:${t(8)};padding:0 ${t(12)};justify-content:flex-start;border-radius:${t(12)};background:${NHAT};${chu(14)};white-space:nowrap}
.ung .luoi i{color:${MAU.mai}}
.hep .ung .luoi button{flex-direction:column;justify-content:center;height:${t(80)};gap:${t(6)};padding:0}
.hep .ung .luoi i{width:${t(26)};height:${t(26)}}
.ung .luoi button.dang{background:${MAU.mai};color:#fff}
`;

export function the<K extends keyof HTMLElementTagNameMap>(loai: K, lop: string, ...con: (Node | string)[]): HTMLElementTagNameMap[K] {
  const vat = document.createElement(loai);
  vat.className = lop;
  vat.append(...con);
  return vat;
}

/** Nút có hình; `ten` hiện khi rê chuột vào, và để trình đọc màn hình đọc khi nút không có chữ. */
function nutBam(lop: string, ten: string, bam: () => void, ...con: (Node | string)[]): HTMLButtonElement {
  const nut = the('button', lop, ...con);
  nut.ariaLabel = nut.title = ten;
  nut.addEventListener('click', bam);
  return nut;
}

/** "CƠ SỞ DƯỢC" thành "Cơ sở Dược". */
export const chuThuong = (chu: string) => chu.toLocaleLowerCase('vi').replace('lhbs', 'LHBS').replace('dược', 'Dược').replace(/^./u, (c) => c.toLocaleUpperCase('vi'));

/**
 * Giao diện của mọi máy, thay cho HUD của scene: nút chọn cơ sở và chế độ ở trên, lời hướng dẫn ở dưới.
 * Có nút nào, chữ gì thì lấy từ HUD của scene, và bấm ở đây là bấm hộ nút bên đó.
 * Dùng ngón tay thì thêm cần ảo bên trái, nút bên phải; dùng chuột thì thêm phím tắt. Laptop có màn hình cảm ứng đổi qua lại theo lần bấm gần nhất.
 */
export class GiaoDien {
  /** Lần bấm gần nhất là bằng ngón tay; nhớ qua các scene. */
  private static vuaCham = false;
  /** Họ đã thu gọn bảng phòng ban. Nhớ qua các scene. */
  private static gonPhong = false;
  /** Họ đã tự bật hay tắt lời hướng dẫn; null là chưa đụng tới. Nhớ qua các scene. */
  private static muonGoiY: boolean | null = null;
  /** Đang dùng ngón tay. */
  dung = false;
  private readonly man: HTMLElement | null;
  readonly khung = the('div', 'ung');
  private readonly goiY = the('div', 'goi-y an');
  private readonly nutGoiY = nutBam('hoi', 'Hướng dẫn (phím H)', () => this.doiGoiY(), bieuTuong('hoi'), the('kbd', '', 'H'));
  private readonly nutNhay = nutBam('hoi chinh', 'Chỉnh độ nhạy vuốt', () => this.moNhay(!this.khung.classList.contains('mo-nhay')), bieuTuong('chinh'));
  /** Cần ảo và các nút của chế độ đang dùng. */
  private tay: HTMLElement[] = [];
  private readonly nutCheDo = new Map<string, HTMLElement>();
  private readonly nutNguoi = new Map<Gioi, HTMLElement>();
  private readonly nutPhong = new Map<PhongBan, HTMLElement>();
  private coPhong = false;
  private gonBang: (thu: boolean) => void = () => {};
  private readonly nghe = new AbortController();
  private readonly giu = new Set<string>();
  private cho = 0;
  private ten: TenCheDo | null = null;

  /** `doi` được gọi mỗi khi chuyển giữa chuột và ngón tay, để viết lại lời hướng dẫn. */
  constructor(private readonly game: Game, private readonly hud: Object3D, private readonly input: Script['input'], private readonly chuot: Chuot, private readonly doi: () => void) {
    for (const vat of hud.children) { const ui = game.ui(vat); if (ui) ui.element.dataset.ten = vat.name; }
    this.man = game.ui(hud.children[0]!)?.element.closest<HTMLElement>('.creeper-ui') ?? null;
    napKieu('giao-dien', KIEU);
    this.khung.append(this.thanhTren(), this.goiY, thanhNhay(), this.bangChon());
    this.man?.append(this.khung);
    this.man?.classList.add('co-ung');
    this.khung.addEventListener('mousedown', (e) => e.preventDefault()); // nút không giành bàn phím của cảnh, kẻo Space bấm lại nút

    const { signal } = this.nghe, chinhLaTay = matchMedia('(pointer: coarse)');
    window.addEventListener('resize', () => this.doKich(), { signal });
    window.addEventListener('blur', () => this.nhaHet(), { signal });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') this.moBang(false);
      if (e.code === 'KeyH' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) this.doiGoiY();
    }, { signal });
    window.addEventListener('pointerdown', (e) => {
      GiaoDien.vuaCham = e.pointerType === 'touch';
      this.datDung(chinhLaTay.matches || GiaoDien.vuaCham);
    }, { signal, capture: true });
    this.doKich();
    this.datDung(chinhLaTay.matches || GiaoDien.vuaCham);
  }

  tat(): void {
    this.nghe.abort();
    clearTimeout(this.cho);
    this.nhaHet();
    this.khung.remove();
    this.man?.classList.remove('co-ung', 'cam-ung', 'hep');
    this.man?.style.removeProperty('--nhan');
  }

  /** Đổi sang bộ nút của một chế độ, và hiện lời hướng dẫn: `tay` cho ngón tay, `chuot` cho chuột và bàn phím. */
  cheDo(ten: TenCheDo, tay: HuongDan, chuot: HuongDan): void {
    if (ten !== this.ten) {
      this.ten = ten;
      this.khung.classList.toggle('co-nguoi', ten === 'dibo' && this.nutNguoi.size > 0);
      this.ve();
    }
    // Cần ảo của freecam chiếm chỗ của bảng phòng ban
    this.khung.classList.toggle('xem', this.coPhong && (ten === 'trencao' || (ten === 'freecam' && !this.dung)));
    for (const [cua, nut] of this.nutCheDo) {
      nut.classList.toggle('dang', cua === ten);
      nut.ariaPressed = String(cua === ten);
    }
    this.goiY.replaceChildren(...(this.dung ? tay : chuot).map(({ viec, ...cach }) => the('span', '',
      ...('hinh' in cach ? [bieuTuong(cach.hinh)] : cach.phim.split(' ').map((phim) => the('kbd', '', phim))), viec)));
    const { muonGoiY } = GiaoDien;
    this.hienGoiY(muonGoiY ?? true);
    if (this.dung && muonGoiY === null) this.cho = window.setTimeout(() => this.hienGoiY(false), GIAY_GOI_Y * 1000);
  }

  private hienGoiY(hien: boolean): void {
    clearTimeout(this.cho);
    this.goiY.classList.toggle('an', !hien);
    this.nutGoiY.classList.toggle('dang', hien);
    this.nutGoiY.ariaPressed = String(hien);
  }

  private doiGoiY(): void {
    this.moNhay(false); // hai thứ chung một chỗ
    this.hienGoiY(GiaoDien.muonGoiY = this.goiY.classList.contains('an'));
  }

  /** Thêm bảng phòng ban của cơ sở, hiện khi không thăm quan. Phòng nào đã có vị trí thì bấm được. Cơ sở chưa có phòng nào thì không có bảng. */
  themPhong(phong: readonly PhongBan[], chon: (phong: PhongBan) => void): void {
    if (!phong.length) return;
    this.coPhong = true;
    const dong = (p: PhongBan) => [bieuTuong(p.hinh), the('div', 'chu', the('span', 'ten', p.ten), ...(p.noi ? [the('span', 'phu', p.noi)] : []))];
    const [co, chua] = [phong.filter((p) => p.coViTri), phong.filter((p) => !p.coViTri)];
    const ds = the('div', 'ds', ...co.map((p) => {
      const nut = nutBam('dong', `${XemPhong.co(p) ? 'Vào xem' : 'Xem vị trí'} ${p.ten}`, () => chon(p), ...dong(p), bieuTuong('ghim'));
      this.nutPhong.set(p, nut);
      return nut;
    }));
    if (co.length && chua.length) ds.append(the('div', 'muc', 'Phòng khác'));
    ds.append(...chua.map((p) => the('div', 'dong', ...dong(p))));
    const bang = the('div', 'phong');
    const gon = (thu: boolean) => {
      bang.classList.toggle('gon', thu);
      dau.ariaExpanded = String(!thu);
    };
    this.gonBang = gon;
    const dau = nutBam('dau-phong', 'Thu gọn, mở bảng phòng ban', () => gon(GiaoDien.gonPhong = !bang.classList.contains('gon')), bieuTuong('cua'), the('span', '', 'Phòng ban'), the('span', 'dem', String(phong.length)), bieuTuong('mo'));
    bang.append(dau, ds);
    gon(GiaoDien.gonPhong);
    this.khung.insertBefore(bang, this.goiY);
  }

  dangChonPhong(phong: PhongBan | null): void {
    for (const [cua, nut] of this.nutPhong) {
      nut.classList.toggle('dang', cua === phong);
      nut.ariaPressed = String(cua === phong);
    }
    // Điện thoại dựng dọc: bảng che mất phòng đang xem nên tự thu lại, ra ngoài thì trả về như người dùng để
    this.gonBang(GiaoDien.gonPhong || (phong !== null && XemPhong.co(phong) && this.dung && !!this.man?.classList.contains('hep')));
  }

  /** Thêm chỗ chọn nhân vật, chỉ hiện khi đi bộ. */
  themNguoi(chon: (gioi: Gioi) => void): void {
    const hang = the('div', 'nguoi');
    for (const gioi of GIOI) {
      const goi = gioi === 'nam' ? 'Nam' : 'Nữ', nut = nutBam('', `Nhân vật ${goi.toLocaleLowerCase('vi')} (phím G)`, () => chon(gioi), bieuTuong(gioi), the('span', '', goi));
      this.nutNguoi.set(gioi, nut);
      hang.append(nut);
    }
    hang.append(the('kbd', '', 'G'));
    this.khung.insertBefore(hang, this.goiY);
  }

  dangChonNguoi(gioi: Gioi): void {
    for (const [cua, nut] of this.nutNguoi) {
      nut.classList.toggle('dang', cua === gioi);
      nut.ariaPressed = String(cua === gioi);
    }
  }

  private datDung(dung: boolean): void {
    if (dung === this.dung) return;
    this.dung = dung;
    this.man?.classList.toggle('cam-ung', dung);
    this.nhaHet();
    this.moBang(false);
    this.doKich();
    this.doi();
  }

  private doKich(): void {
    const { man } = this;
    if (!man) return;
    const ngan = Math.max(Math.min(man.clientWidth, man.clientHeight), 1), to = this.dung ? (ngan >= CANH_TABLET ? TO_TABLET : 1) : Math.min(Math.max(ngan / CAO_PC, 1), TO_PC);
    man.style.setProperty('--t', String(to));
    // Nhãn cơ sở và dòng nguồn bản đồ nằm trong canvas của kit, bị co theo cạnh ngắn màn hình
    man.style.setProperty('--k', String((720 / ngan) * to));
    man.style.setProperty('--nhan', this.dung ? String((CAO_NHAN / 20) * (720 / ngan) * to) : '1');
    man.classList.toggle('hep', man.clientWidth / to < (this.dung ? RONG_TAY : RONG_CHUOT));
  }

  /** Các nút con của một object trong HUD: tên, chữ, và cách bấm nó. */
  private nutTrong(ten: string): { ten: string; chu: string; bam: () => void }[] {
    return (this.game.find(ten, this.hud)?.children ?? []).flatMap((vat) => {
      const ui = this.game.ui(vat);
      return ui ? [{ ten: vat.name, chu: ui.text, bam: () => ui.element.click() }] : [];
    });
  }

  private thanhTren(): HTMLElement {
    const { game, hud } = this, veToanCanh = game.find('QuayLai', hud), noi = the('div', 'noi'), cheDo = the('div', 'che-do');
    if (veToanCanh) noi.append(nutBam('lui', 'Về toàn cảnh (phím 0)', () => game.ui(veToanCanh)?.element.click(), bieuTuong('lui')));
    const dangO = this.nutTrong('DanhSach').find((n) => n.ten === game.sceneName), tenNoi = dangO ? chuThuong(dangO.chu) : 'Chọn cơ sở';
    noi.append(nutBam('chon', `${tenNoi}, chọn cơ sở khác`, () => this.moBang(true), bieuTuong('ghim'), the('span', '', tenNoi), bieuTuong('mo')));
    for (const { ten, chu, bam } of this.nutTrong('CheDo')) {
      const [, phim, goi] = /^(?:(\d)\s+)?(.*)$/.exec(chu)!; // số đứng trước là phím bấm
      const nut = nutBam('', goi!, bam, bieuTuong(ten as TenCheDo), the('span', '', goi!), ...(phim ? [the('kbd', '', phim)] : []));
      this.nutCheDo.set(ten, nut);
      cheDo.append(nut);
    }
    return the('div', 'thanh', noi, this.nutNhay, this.nutGoiY, cheDo);
  }

  private bangChon(): HTMLElement {
    const luoi = the('div', 'luoi', ...this.nutTrong('DanhSach').map(({ ten, chu, bam }) => {
      const goi = chuThuong(chu);
      return nutBam(ten === this.game.sceneName ? 'dang' : '', goi, () => { this.moBang(false); bam(); }, bieuTuong(hinhCoSo(ten)), the('span', '', goi));
    }));
    const dau = the('div', 'dau', the('span', '', 'Chọn cơ sở'), nutBam('', 'Đóng', () => this.moBang(false), bieuTuong('dong')));
    const bang = the('div', 'bang', the('div', 'to', dau, luoi));
    bang.addEventListener('click', (e) => { if (e.target === bang) this.moBang(false); }); // chạm ra ngoài thì đóng
    return bang;
  }

  private moBang(mo: boolean): void {
    if (mo) this.nhaHet();
    this.khung.classList.toggle('mo', mo);
  }

  /** Thanh độ nhạy ở lại tới khi bấm nút lần nữa, để vừa chỉnh vừa vuốt thử trên cảnh. */
  private moNhay(mo: boolean): void {
    this.khung.classList.toggle('mo-nhay', mo);
    this.nutNhay.classList.toggle('dang', mo);
    this.nutNhay.ariaPressed = String(mo);
  }

  private nhaHet(): void {
    for (const phim of this.giu) this.input.release(phim);
    this.giu.clear();
    this.chuot.can.x = this.chuot.can.y = 0;
    for (const nut of this.khung.querySelectorAll('.nut-ao .dang')) nut.classList.remove('dang');
  }

  private ve(): void {
    this.nhaHet();
    for (const vat of this.tay) vat.remove();
    const nhom = this.ten ? NUT[this.ten] : [];
    this.tay = nhom.length ? [this.canAo(), the('div', 'nut-ao', ...nhom.map((cac) => the('div', 'nhom', ...cac.map((n) => this.nut(n)))))] : [];
    this.khung.prepend(...this.tay);
  }

  private nut({ chu, hinh, phim, giu: giuLuon }: NutAo): HTMLElement {
    const nut = the('button', '', bieuTuong(hinh), the('span', '', chu));
    const dat = (bam: boolean) => {
      nut.classList.toggle('dang', bam);
      if (bam) { this.giu.add(phim); this.input.press(phim); } else { this.giu.delete(phim); this.input.release(phim); }
    };
    nut.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      giuNgon(nut, e.pointerId);
      dat(giuLuon ? !this.giu.has(phim) : true);
    });
    if (!giuLuon) for (const het of ['pointerup', 'pointercancel'] as const) nut.addEventListener(het, () => dat(false));
    return nut;
  }

  private canAo(): HTMLElement {
    const num = the('b', ''), de = the('div', 'can-ao', num), { can } = this.chuot;
    let ngon: number | null = null;
    const keo = (e: PointerEvent) => {
      if (e.pointerId !== ngon) return;
      const o = de.getBoundingClientRect(), dai = BAN_KINH * (o.width / 132);
      let x = (e.clientX - o.left - o.width / 2) / dai, y = (e.clientY - o.top - o.height / 2) / dai;
      const xa = Math.hypot(x, y);
      if (xa > 1) [x, y] = [x / xa, y / xa];
      num.style.transform = `translate(${x * dai}px, ${y * dai}px)`;
      [can.x, can.y] = xa < VUNG_CHET ? [0, 0] : [x, y];
    };
    const tha = (e: PointerEvent) => {
      if (e.pointerId !== ngon) return;
      ngon = null;
      num.style.transform = '';
      can.x = can.y = 0;
    };
    de.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (ngon !== null) return;
      ngon = e.pointerId;
      giuNgon(de, ngon);
      keo(e);
    });
    de.addEventListener('pointermove', keo);
    de.addEventListener('pointerup', tha);
    de.addEventListener('pointercancel', tha);
    return de;
  }
}

/** Thanh kéo chỉnh độ nhạy khi vuốt; chạm đâu trên thanh thì nhảy tới đó. */
function thanhNhay(): HTMLElement {
  const ray = the('div', 'ray', the('b', '')), so = the('span', 'so'), { it, nhieu, buoc } = NHAY;
  const ve = () => {
    const chu = `${doNhay().toFixed(1).replace('.', ',')}×`;
    ray.style.setProperty('--phan', `${((doNhay() - it) / (nhieu - it)) * 100}%`);
    ray.ariaValueNow = String(doNhay());
    ray.ariaValueText = so.textContent = chu;
  };
  const dat = (gia: number) => {
    datDoNhay(Math.min(Math.max(Math.round(gia / buoc) * buoc, it), nhieu));
    ve();
  };
  const keo = (e: PointerEvent) => {
    const o = ray.getBoundingClientRect();
    dat(it + ((e.clientX - o.left) / o.width) * (nhieu - it));
  };
  [ray.role, ray.ariaLabel, ray.tabIndex, ray.ariaValueMin, ray.ariaValueMax] = ['slider', 'Độ nhạy vuốt', 0, String(it), String(nhieu)];
  ray.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    giuNgon(ray, e.pointerId);
    keo(e);
  });
  ray.addEventListener('pointermove', (e) => { if (ray.hasPointerCapture(e.pointerId)) keo(e); });
  ray.addEventListener('keydown', (e) => {
    const huong = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (huong) dat(doNhay() + huong * buoc);
  });
  ve();
  return the('div', 'nhay', the('span', '', 'Độ nhạy vuốt'), ray, so);
}

/** Trượt ngón ra ngoài vẫn tính là của nút đó. */
function giuNgon(nut: Element, ngon: number): void {
  try { nut.setPointerCapture(ngon); } catch { /* ngón tay vừa nhấc lên */ }
}
