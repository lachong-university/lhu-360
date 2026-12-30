import type { Game } from 'creeper';
import { MathUtils, Matrix4, Vector3 } from 'three';
import { bieuTuong } from './bieuTuong';
import type { TuThe } from './cheDo';
import { the } from './giaoDien';
import type PhongBan from './PhongBan';

interface Moc {
  readonly phong: PhongBan;
  readonly cho: Vector3;
  readonly vat: HTMLElement;
  readonly bien: HTMLElement;
  readonly phu: HTMLElement;
  rong: number;
  day: number;
  cao: number;
  /** Chỗ trên màn hình, và cách camera bao xa. */
  x: number;
  y: number;
  xa: number;
  truoc: boolean;
  chu: string;
  hien: boolean;
}

/** Cột của biển cao chừng này (px), và hai biển cách nhau ít nhất chừng này. */
const [CAO_COT, HO] = [26, 6];
/** Biển không lên sát mép trên quá chừng này (px) vì ở đó có thanh nút; màn hình hẹp thì thanh nút có hai dòng. */
const [MEP_TREN, MEP_TREN_HEP] = [72, 128];
/** Phòng đang tìm mà nằm ngoài màn hình thì biển của nó dừng cách mép chừng này (px). */
const MEP = 14;

/** Biển chỉ dẫn tên phòng trên màn hình: khi thăm quan thì hiện mọi phòng kèm khoảng cách, chế độ khác chỉ hiện phòng đang chọn. */
export class ChiDan {
  /** Phòng chọn trong bảng: biển màu vàng, ra ngoài màn hình thì nằm ở mép để chỉ hướng. */
  dich: PhongBan | null = null;
  /** Đang ở trong phòng: không cần biển nào. */
  tat = false;
  private readonly lop = the('div', 'chi-dan');
  private readonly moc: readonly Moc[];
  private to = '';
  private readonly chieu = new Matrix4();
  private readonly nhin = new Matrix4();
  private readonly mot = new Vector3(1, 1, 1);
  private readonly p = new Vector3();

  constructor(private readonly game: Game, private readonly khung: HTMLElement, phong: readonly PhongBan[]) {
    this.moc = phong.filter((p) => p.coViTri).map((p) => {
      const phu = the('span', 'phu'), bien = the('div', 'bien', bieuTuong(p.hinh), the('div', 'chu', the('span', 'ten', p.ten), phu), bieuTuong('lui'));
      const vat = the('div', 'moc an', the('b', 'cot'), bien);
      this.lop.append(vat);
      return { phong: p, cho: p.object.getWorldPosition(new Vector3()), vat, bien, phu, rong: 0, day: 0, cao: CAO_COT, x: 0, y: 0, xa: 0, truoc: false, chu: '', hien: false };
    });
    khung.prepend(this.lop);
  }

  /** `may` là chỗ camera của khung hình này. `nguoi` là chỗ nhân vật khi đang thăm quan, null ở chế độ khác. */
  capNhat(dt: number, may: TuThe, nguoi: Vector3 | null): void {
    const canh = this.khung.closest('.creeper-ui')?.parentElement?.querySelector('canvas')?.getBoundingClientRect();
    if (!canh || !this.moc.length) return;
    const goc = this.khung.getBoundingClientRect(), { chieu, nhin, p } = this;
    const to = Number(getComputedStyle(this.khung).getPropertyValue('--t')) || 1, hep = this.khung.closest('.hep') !== null;
    const mepTren = (hep ? MEP_TREN_HEP : MEP_TREN) * to, ho = HO * to;
    nhin.compose(may.viTri, may.huong, this.mot).invert();
    chieu.copy(this.game.camera.projectionMatrix);

    const thay: Moc[] = [];
    for (const m of this.moc) {
      const laDich = m.phong === this.dich;
      if (this.tat || (!nguoi && !laDich)) { this.an(m); continue; }
      const cach = nguoi ? `${Math.round(Math.hypot(m.cho.x - nguoi.x, m.cho.z - nguoi.z))} m` : '';
      this.viet(m, [m.phong.noi, cach].filter(Boolean).join(' · '));
      p.copy(m.cho).applyMatrix4(nhin);
      m.truoc = p.z < -0.2;
      m.xa = p.length();
      p.applyMatrix4(chieu);
      m.x = ((p.x + 1) / 2) * canh.width + canh.left - goc.left;
      m.y = ((1 - p.y) / 2) * canh.height + canh.top - goc.top;
      thay.push(m);
    }
    if (this.to !== `${to} ${hep}`) {
      this.to = `${to} ${hep}`;
      for (const m of this.moc) m.rong = 0;
    }
    // Đo hết rồi mới ghi, để trình duyệt chỉ tính bố cục một lần
    for (const m of thay) if (!m.rong) [m.rong, m.day] = [m.bien.offsetWidth, m.bien.offsetHeight];

    const daXep: { x: number; tren: number; duoi: number; nua: number }[] = [];
    // Chỗ chọn nhân vật nằm đè lên biển, nên chừa ra
    const chon = this.khung.querySelector('.nguoi')?.getBoundingClientRect();
    if (chon?.width) daXep.push({ x: chon.left + chon.width / 2 - goc.left, tren: chon.top - goc.top, duoi: chon.bottom - goc.top, nua: chon.width / 2 });
    // Phòng đang tìm giữ chỗ trước, rồi tới phòng gần
    thay.sort((a, b) => Number(b.phong === this.dich) - Number(a.phong === this.dich) || a.xa - b.xa).forEach((m, thu) => {
      const laDich = m.phong === this.dich, nua = m.rong / 2;
      m.vat.classList.toggle('dich', laDich);
      const ngoai = !m.truoc || m.x < 0 || m.x > goc.width || m.y < 0 || m.y > goc.height;
      if (ngoai && !(laDich && nguoi)) return this.an(m);
      if (ngoai) {
        // Ở sau lưng thì hình chiếu bị lật ngược
        const phai = m.truoc ? m.x > goc.width / 2 : m.x < goc.width / 2;
        const x = phai ? goc.width - nua - MEP * to : nua + MEP * to, y = goc.height * 0.42 + m.day / 2;
        m.vat.classList.toggle('phai', phai);
        this.dat(m, x, y, 0, thay.length - thu, true);
        daXep.push({ x, tren: y - m.day, duoi: y, nua });
        return;
      }
      let cot = CAO_COT * to;
      // Mỗi lần nhảy qua một biển có thể vướng biển khác, nên dò lại từ đầu
      for (let i = 0; i < daXep.length; i++) {
        const k = daXep[i]!, duoi = m.y - cot;
        if (Math.abs(k.x - m.x) >= k.nua + nua + ho || duoi - m.day >= k.duoi + ho || duoi <= k.tren - ho) continue;
        cot = m.y - k.tren + ho + 0.01;
        i = -1;
      }
      // Hết chỗ phía trên: phòng xa nhường phòng gần
      if (m.y - cot - m.day < mepTren && !laDich) return this.an(m);
      daXep.push({ x: m.x, tren: m.y - cot - m.day, duoi: m.y - cot, nua });
      m.cao = m.hien ? MathUtils.damp(m.cao, cot, 10, dt) : cot;
      this.dat(m, m.x, m.y, m.cao, thay.length - thu, false);
    });
  }

  private viet(m: Moc, chu: string): void {
    if (m.chu === chu) return;
    if (m.chu.length !== chu.length) m.rong = 0;
    m.phu.textContent = m.chu = chu;
  }

  private dat(m: Moc, x: number, y: number, cot: number, lop: number, oMep: boolean): void {
    m.hien = true;
    m.vat.classList.remove('an');
    // Ở mép thì biển có thêm mũi tên, phải đo lại
    if (m.vat.classList.contains('mep') !== oMep) {
      m.vat.classList.toggle('mep', oMep);
      m.rong = 0;
    }
    m.vat.style.zIndex = String(lop);
    m.vat.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    m.vat.style.setProperty('--cot', `${cot.toFixed(1)}px`);
  }

  private an(m: Moc): void {
    if (!m.hien) return;
    m.hien = false;
    m.vat.classList.add('an');
  }
}
