import { Script } from 'creeper';
import { Box3, MathUtils, Quaternion, Vector3, type Object3D } from 'three';
import type { CheDo, Chuot, TuThe } from './cheDo';
import { BIEN } from './banDo';
import { CONG } from './datModel';
import { nhoLai } from './sangCanh';
import { giuQuanh, hopCua } from './vungCoSo';

const LEN = new Vector3(0, 1, 0);
const PHAI = new Vector3(1, 0, 0);
const NGHIENG = new Quaternion();
/** Toàn cảnh trên điện thoại: hai góc nhìn này cho cả 9 nhãn cơ sở lọt khung mà không nằm sau nút. */
const DUNG_DOC = { x: -150, z: -50, xa: 2300, doc: 35, huong: 60 };
const NAM_NGANG = { x: 0, z: -50, xa: 1500, doc: 22, huong: 20 };

/** Chọn một phòng trong bảng thì đứng cách nó chừng này mét, chúi chừng này độ. */
const [XA_PHONG, DOC_PHONG] = [70, 26];

/** Hướng nhìn thẳng vào cổng của một cơ sở (độ): theo ChoDung trong scene riêng của nó, còn ở toàn cảnh thì theo datModel.ts. */
function huongCong(coSo: Object3D): number | null {
  const ra = coSo.getObjectByName('ChoDung')?.getWorldDirection(new Vector3());
  if (ra) return MathUtils.radToDeg(Math.atan2(ra.x, ra.z));
  return CONG[coSo.name.replace('CoSo', 'cs').toLowerCase()]?.[2] ?? CONG[coSo.name.replace('CoSo', '').toLowerCase()]?.[2] ?? null;
}

/** Nhìn từ trên cao: kéo để xoay quanh một điểm trên mặt đất, chuột phải (hoặc hai ngón) để dời điểm đó, lăn (hoặc chụm) để tới gần. */
export default class TrenCao extends Script implements CheDo {
  static fields = {
    tam: { label: 'Tâm toàn cảnh' },
    xa: { label: 'Cách tâm (m)', min: 60, step: 10 },
    doc: { label: 'Độ chúi (độ)', min: 8, max: 89, step: 1 },
    huong: { label: 'Hướng (độ)', step: 1 },
    xaCoSo: { label: 'Cách cơ sở (lần bề rộng)', min: 0.5, step: 0.1 },
    xaCoSoNhat: { label: 'Cách cơ sở nhất (m)', min: 60, step: 10 },
  };

  tam = new Vector3(70, 0, 30);
  xa = 1450;
  doc = 30;
  huong = 10;
  xaCoSo = 1.1;
  xaCoSoNhat = 380;

  _tam = new Vector3();
  _xa = 0;
  _doc = 0;
  _huong = 0;
  /** Khối hộp của cơ sở đang nhìn; null là cả khu. */
  _hop: Box3 | null = null;
  /** Đích mà các số trên trượt tới, để tay kéo khỏi giật. */
  _dich = { tam: new Vector3(), xa: 0, doc: 0, huong: 0 };

  vao(_tu: TuThe, coSo: Object3D | null) {
    const { _dich: dich } = this;
    this._hop = coSo && hopCua(coSo);
    if (this._hop) {
      const cong = huongCong(coSo!), trongScene = !!coSo!.getObjectByName('ChoDung');
      if (this._xa) {
        if (!trongScene && cong !== null) this.quayToi(cong); // từ toàn cảnh bay tới: xoay dần về phía cổng
      } else dich.huong = (trongScene ? cong : nhoLai(this.game).huong) ?? this.huong; // vừa vào cơ sở thì nhìn vào cổng, vừa từ cơ sở ra thì giữ hướng cũ
      this._hop.getCenter(dich.tam).setY(0);
      const { min, max } = this._hop;
      const rong = Math.max(Math.hypot(max.x - min.x, max.z - min.z), 90);
      dich.xa = Math.min(rong * this.xaCoSo * Math.max(1.3 / this.game.camera.aspect, 1), this.xaCoSoNhat);
      dich.doc = 32;
    } else {
      dich.tam.copy(this.tam);
      const { aspect } = this.game.camera;
      // Màn hình hẹp hơn 16:9 thì lùi ra cho đủ các cơ sở
      dich.xa = Math.min(this.xa * Math.max(1.75 / aspect, 1), 2600);
      [dich.doc, dich.huong] = [this.doc, this.huong];
      const vua = aspect < 0.9 ? DUNG_DOC : innerHeight < 500 ? NAM_NGANG : null;
      if (vua) {
        [dich.xa, dich.doc, dich.huong] = [vua.xa, vua.doc, vua.huong];
        dich.tam.set(vua.x, 0, vua.z);
      }
    }
    this._tam.copy(dich.tam);
    [this._xa, this._doc, this._huong] = [dich.xa, dich.doc, dich.huong];
  }

  /** Bay tới nhìn một chỗ từ phía `huong` (độ). */
  nhin(cho: Vector3, huong: number) {
    const { _dich: dich } = this;
    dich.tam.copy(cho);
    [dich.xa, dich.doc] = [XA_PHONG * Math.max(1.3 / this.game.camera.aspect, 1), DOC_PHONG];
    this.quayToi(huong);
  }

  /** Đổi hướng nhìn, quay theo chiều gần hơn. */
  private quayToi(huong: number) {
    this._dich.huong += MathUtils.euclideanModulo(huong - this._dich.huong + 180, 360) - 180;
  }

  capNhat(dt: number, { viTri, huong }: TuThe, chuot: Chuot) {
    const { _dich: dich } = this;
    const xoay = chuot.xoay(2.2, true), doi = chuot.doi();
    dich.huong -= xoay.x * 0.25;
    dich.doc += xoay.y * 0.2;
    const m = dich.xa * 0.0012;
    dich.tam.add(new Vector3(-doi.x * m, 0, -doi.y * m * 1.5).applyAxisAngle(LEN, MathUtils.degToRad(dich.huong)));
    dich.xa = MathUtils.clamp(dich.xa * Math.exp(chuot.lan() * 0.001), 60, this._hop ? this.xaCoSoNhat : 2600);
    dich.doc = MathUtils.clamp(dich.doc, 8, 89);
    dich.tam.x = MathUtils.clamp(dich.tam.x, BIEN.x0, BIEN.x1);
    dich.tam.z = MathUtils.clamp(dich.tam.z, BIEN.z0, BIEN.z1);

    if (this._hop) giuQuanh(dich.tam, this._hop, 40);
    nhoLai(this.game).huong = dich.huong;

    const k = 1 - Math.exp(-12 * dt);
    this._tam.lerp(dich.tam, k);
    this._xa += (dich.xa - this._xa) * k;
    this._doc += (dich.doc - this._doc) * k;
    this._huong += (dich.huong - this._huong) * k;
    const doc = MathUtils.degToRad(this._doc), quay = MathUtils.degToRad(this._huong);
    huong.setFromAxisAngle(LEN, quay).multiply(NGHIENG.setFromAxisAngle(PHAI, -doc));
    viTri.set(0, 0, this._xa).applyQuaternion(huong).add(this._tam);
  }
}
