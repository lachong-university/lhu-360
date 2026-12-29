import { Script } from 'creeper';
import { Box3, Euler, MathUtils, Vector3, type Object3D } from 'three';
import { BIEN } from './banDo';
import type { CheDo, Chuot, TuThe } from './cheDo';
import { giuQuanh, hopCua } from './vungCoSo';
import { VungRong } from './vungRong';

/** Camera không xuống thấp hơn mức này. */
const THAP_NHAT = 1;
/** Ở toàn cảnh: bay cao nhất chừng này mét, và cứ cao thêm chừng này mét thì nhanh thêm một lần. */
const [CAO_KHU, CAO_NHANH] = [1200, 50];
/** Chụm hai ngón cho khoảng cách giữa chúng gấp e lần thì tới 1000 lần chừng này mét. */
const CHUM = 0.03;

/**
 * Bay quanh một cơ sở: WASD, Q xuống, E lên, Shift nhanh gấp 3, lăn chuột đổi tốc độ.
 * Xuyên qua tường để vào phòng đã có model; nhà chỉ có vỏ thì chặn lại ở ngoài (vungRong.ts).
 * Không ra khỏi vùng quanh cơ sở đó; muốn sang cơ sở khác thì chọn trong danh sách.
 * Ở toàn cảnh thì bay khắp khu, không ra khỏi bản đồ, càng cao càng nhanh.
 */
export default class Freecam extends Script implements CheDo {
  static fields = {
    phamVi: { label: 'Ra xa cơ sở nhất (m)', min: 5, step: 5 },
    caoThem: { label: 'Cao hơn mái nhất (m)', min: 5, step: 5 },
    tocDo: { label: 'Tốc độ (m/s)', min: 1, step: 1 },
    nhayChuot: { label: 'Độ nhạy chuột', min: 0.1, step: 0.1 },
  };

  phamVi = 80;
  caoThem = 60;
  tocDo = 20;
  nhayChuot = 1;

  /** Khối hộp vừa khít cơ sở đang bay quanh; null là cả khu. */
  _hop: Box3 | null = null;
  _rong: VungRong | null = null;
  _viTri = new Vector3();
  _quay = 0;
  _doc = 0;
  _vanToc = new Vector3();
  _nhan = 1;

  vao(tu: TuThe, coSo: Object3D | null, vuaChon: boolean) {
    this._vanToc.set(0, 0, 0);
    this._hop = coSo && hopCua(coSo);
    this._rong ??= new VungRong(this.game.root);
    // Đang ở sẵn trong vùng thì bay tiếp từ chỗ đang nhìn
    if (!this._hop || (!vuaChon && this.giuTrongVung(tu.viTri.clone()).distanceTo(tu.viTri) < 0.01)) {
      const goc = new Euler().setFromQuaternion(tu.huong, 'YXZ');
      this._rong.thoat(this.giuTrongVung(this._viTri.copy(tu.viTri)));
      [this._quay, this._doc] = [goc.y, goc.x];
      return;
    }
    // Đứng phía nam, trên mái một chút, nhìn vào giữa cơ sở
    const { _hop: hop, _viTri: p } = this;
    const giua = hop.getCenter(new Vector3());
    this._rong.thoat(this.giuTrongVung(p.set(giua.x + 20, hop.max.y + 25, hop.max.z + this.phamVi * 0.7)));
    this._quay = Math.atan2(p.x - giua.x, p.z - giua.z);
    this._doc = -Math.atan2(p.y - giua.y, Math.hypot(p.x - giua.x, p.z - giua.z));
  }

  private giuTrongVung(p: Vector3): Vector3 {
    const { _hop: hop } = this;
    if (hop) giuQuanh(p, hop, this.phamVi);
    else p.set(MathUtils.clamp(p.x, BIEN.x0, BIEN.x1), p.y, MathUtils.clamp(p.z, BIEN.z0, BIEN.z1));
    p.y = MathUtils.clamp(p.y, THAP_NHAT, hop ? hop.max.y + this.caoThem : CAO_KHU);
    return p;
  }

  capNhat(dt: number, { viTri, huong }: TuThe, chuot: Chuot) {
    const { input } = this;
    const xoay = chuot.xoay(3.6), nhay = 0.0022 * this.nhayChuot;
    this._quay -= xoay.x * nhay;
    this._doc = MathUtils.clamp(this._doc - xoay.y * nhay, -1.55, 1.55);
    huong.setFromEuler(new Euler(this._doc, this._quay, 0, 'YXZ'));
    const chum = chuot.chum(); // chụm hai ngón thì tới lui, còn lăn chuột thì đổi tốc độ
    this._nhan = MathUtils.clamp(this._nhan * Math.exp(-chuot.lan() * 0.001), 0.05, 8);
    const muon = chuot.huongDi(new Vector3()).applyQuaternion(huong);
    muon.y += input.axis('KeyQ', 'KeyE');
    if (muon.lengthSq() > 1) muon.normalize();
    const caoNhanh = this._hop ? 1 : 1 + this._viTri.y / CAO_NHANH;
    const nhanh = (input.key('ShiftLeft') || input.key('ShiftRight') ? 3 : 1) * caoNhanh;
    this._vanToc.lerp(muon.multiplyScalar(this.tocDo * this._nhan * nhanh), 1 - Math.exp(-8 * dt));
    // Mép vùng bay tính trước, rồi mới tránh chỗ rỗng trên đường tới đó
    const toi = this._viTri.clone().addScaledVector(this._vanToc, dt).add(new Vector3(0, 0, chum * CHUM * caoNhanh).applyQuaternion(huong));
    this.giuTrongVung(toi);
    viTri.copy(this._rong!.dich(this._viTri, toi.sub(this._viTri)));
  }
}
