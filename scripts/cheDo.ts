import type { Script } from 'creeper';
import type { Object3D, Quaternion, Vector3 } from 'three';

export const CHE_DO = ['trencao', 'dibo', 'freecam'] as const;
export type TenCheDo = (typeof CHE_DO)[number];

/** Camera đứng đâu, nhìn hướng nào. */
export interface TuThe {
  readonly viTri: Vector3;
  readonly huong: Quaternion;
}

/** Độ nhạy khi vuốt để xoay, người dùng tự chỉnh trên máy cảm ứng (giaoDien.ts). Nhớ trong trình duyệt. */
export const NHAY = { it: 0.5, nhieu: 3, buoc: 0.1 } as const;
const KHO_NHAY = '360lhu.doNhayVuot';
const giuNhay = (so: number) => (so >= NHAY.it && so <= NHAY.nhieu ? so : 1);
let nhayVuot = 1;
try { nhayVuot = giuNhay(Number(localStorage.getItem(KHO_NHAY))); } catch { /* trình duyệt cấm lưu */ }
export const doNhay = (): number => nhayVuot;
export function datDoNhay(so: number): void {
  nhayVuot = giuNhay(so);
  try { localStorage.setItem(KHO_NHAY, String(nhayVuot)); } catch { /* trình duyệt cấm lưu */ }
}

/** Một cách tham quan. ThamQuan gọi, và bay camera từ chế độ này sang chế độ kia. */
export interface CheDo {
  /**
   * Bắt đầu ở một cơ sở; null là cả khu, chỉ có khi nhìn từ trên cao. `tu` là chỗ camera đang đứng.
   * `vuaChon`: vừa tới cơ sở này, nên phải đưa họ vào chỗ bắt đầu của nó.
   */
  vao(tu: TuThe, coSo: Object3D | null, vuaChon: boolean): void;
  /** Mỗi khung hình khi đang chạy: ghi chỗ của camera vào `tuThe`. */
  capNhat(dt: number, tuThe: TuThe, chuot: Chuot): void;
}

/**
 * Chuột và ngón tay trên cảnh. Chỉ đi bộ mới khóa con trỏ (ThamQuan.ts); hai chế độ kia con trỏ luôn hiện, giữ và kéo mới xoay camera.
 * Cảm ứng: một ngón xoay, hai ngón dời, chụm để gần / xa; cần ảo do giaoDien.ts đẩy.
 */
export class Chuot {
  /** Đang giữ chuột, bắt đầu từ trên cảnh chứ không phải từ một nút. Ngón tay không tính. */
  keo = false;
  /** Cần điều khiển ảo, -1 đến 1: x sang phải, y về phía mình. */
  readonly can = { x: 0, y: 0 };
  private readonly ngon = new Map<number, { x: number; y: number }>();
  private readonly xoayTay = { x: 0, y: 0 };
  private readonly doiTay = { x: 0, y: 0 };
  private tong = 0;
  private tongChum = 0;
  private dung: AbortController | null = null;

  constructor(private readonly input: Script['input']) {}

  bat(): void {
    this.dung = new AbortController();
    const { signal } = this.dung, { ngon } = this;
    const trenCanh = (e: Event) => e.target instanceof HTMLCanvasElement;
    window.addEventListener('wheel', (e) => { if (trenCanh(e)) this.tong += e.deltaY * (e.deltaMode === 1 ? 33 : 1); }, { signal, passive: true });
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') this.keo = trenCanh(e);
      else if (trenCanh(e)) ngon.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }, { signal });
    window.addEventListener('pointermove', (e) => this.diNgon(e), { signal });
    window.addEventListener('contextmenu', (e) => { if (trenCanh(e)) e.preventDefault(); }, { signal }); // kéo chuột phải không bật menu
    for (const het of ['pointerup', 'pointercancel'] as const) window.addEventListener(het, (e) => { if (!ngon.delete(e.pointerId)) this.keo = false; }, { signal });
    window.addEventListener('blur', () => { this.keo = false; ngon.clear(); }, { signal });
  }

  tat(): void {
    this.dung?.abort();
    this.dung = null;
    this.keo = false;
    this.ngon.clear();
  }

  private diNgon(e: PointerEvent): void {
    const { ngon } = this, cho = ngon.get(e.pointerId);
    if (!cho) return;
    const [a, b] = [...ngon.values()], x = e.clientX - cho.x, y = e.clientY - cho.y;
    const cach = () => Math.max(Math.hypot(a!.x - b!.x, a!.y - b!.y), 20);
    const truoc = b ? cach() : 0;
    [cho.x, cho.y] = [e.clientX, e.clientY];
    if (!b) {
      this.xoayTay.x += x;
      this.xoayTay.y += y;
    } else if (cho === a || cho === b) {
      this.doiTay.x += x / 2;
      this.doiTay.y += y / 2;
      this.tongChum += Math.log(truoc / cach()) * 1000; // cùng thước với con lăn, nên chụm bao nhiêu thì xa gần bấy nhiêu
    }
  }

  /** Quãng đã kéo để xoay trong khung hình này (px). `nhayTay` là ngón tay xoay nhanh gấp mấy lần chuột, nhân thêm độ nhạy họ tự chỉnh; `chiTrai` là chuột phải và giữa để dành cho `doi`. */
  xoay(nhayTay: number, chiTrai = false): { x: number; y: number } {
    const { x, y } = lay(this.xoayTay), { input } = this, tay = nhayTay * nhayVuot;
    const chuot = input.mouseCaptured || (this.keo && !(chiTrai && (input.button(1) || input.button(2))));
    return { x: x * tay + (chuot ? input.movement.x : 0), y: y * tay + (chuot ? input.movement.y : 0) };
  }

  /** Quãng đã kéo để dời trong khung hình này (px). */
  doi(): { x: number; y: number } {
    const { x, y } = lay(this.doiTay), { input } = this;
    const chuot = this.keo && !input.button(0) && (input.button(1) || input.button(2));
    return { x: x + (chuot ? input.movement.x : 0), y: y + (chuot ? input.movement.y : 0) };
  }

  /** Hướng đi từ WASD hoặc cần ảo, dài nhất là 1. */
  huongDi(ra: Vector3): Vector3 {
    const { can, input } = this;
    ra.set(input.axis('KeyA', 'KeyD') + can.x, 0, input.axis('KeyW', 'KeyS') + can.y);
    return ra.lengthSq() > 1 ? ra.normalize() : ra;
  }

  /** Quãng đã lăn và chụm từ lần hỏi trước. */
  lan(): number {
    const { tong } = this;
    this.tong = 0;
    return tong + this.chum();
  }

  /** Chỉ phần chụm hai ngón. */
  chum(): number {
    const { tongChum } = this;
    this.tongChum = 0;
    return tongChum;
  }

  /** Bỏ những gì đã kéo dở, khi đổi chế độ. */
  bo(): void {
    lay(this.xoayTay);
    lay(this.doiTay);
    this.lan();
  }
}

/** Lấy số đã cộng dồn rồi đưa về 0. */
function lay(so: { x: number; y: number }): { x: number; y: number } {
  const { x, y } = so;
  so.x = so.y = 0;
  return { x, y };
}
