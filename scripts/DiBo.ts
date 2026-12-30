import { Script, type Animator, type Character } from 'creeper';
import { Box3, Euler, MathUtils, Vector3, type Object3D } from 'three';
import type { CheDo, Chuot, TuThe } from './cheDo';
import { GIOI, type Gioi } from './nhanVat';
import { nhoLai } from './sangCanh';
import { giuQuanh, hopCua } from './vungCoSo';
import { matNuoc } from './vungNuoc';

const LEN = new Vector3(0, 1, 0);

/**
 * Nhân vật góc nhìn thứ ba: WASD đi, Shift chạy, Space nhảy, lăn chuột kéo camera gần/xa.
 * Con "NhanVat" chứa hai người, "nam" và "nu" (nhanVat.ts), mỗi lúc chỉ hiện một người.
 * Mỗi người có một Animator nhận `speed` (m/s) và `air`: sửa các trạng thái trong Edit states của Animator, clip nằm ở hoatHinh.ts.
 */
export default class DiBo extends Script implements CheDo {
  static fields = {
    tocDoDi: { label: 'Tốc độ đi (m/s)', min: 0, step: 0.1 },
    tocDoChay: { label: 'Tốc độ chạy (m/s)', min: 0, step: 0.1 },
    nhayCao: { label: 'Nhảy cao (m)', min: 0, step: 0.1 },
    trongLuc: { label: 'Trọng lực', min: 0, step: 1 },
    nhayChuot: { label: 'Độ nhạy chuột', min: 0.1, step: 0.1 },
    phamVi: { label: 'Ra xa cơ sở nhất (m)', min: 5, step: 5 },
    cachCamera: { label: 'Camera cách (m)', min: 1.5, step: 0.5 },
    tamMat: { label: 'Tầm mắt (m)', min: 0, step: 0.05 },
  };

  tocDoDi = 2.2;
  tocDoChay = 6.5;
  nhayCao = 1.2;
  trongLuc = 18;
  nhayChuot = 1;
  phamVi = 80;
  cachCamera = 4.5;
  tamMat = 1.3;

  _nguoi!: Character;
  _hinh!: Object3D;
  _dang!: Record<Gioi, { vat: Object3D; animator: Animator }>;
  _quay = 0;
  _doc = -0.2;
  _vanToc = new Vector3();
  _roi = 0;
  /** Tốc độ thật sau khi vướng tường, cho hoạt hình. */
  _nhip = 0;
  _tren = 0;
  _dangNhay = false;
  _cach = 0;
  _cao = 0;
  _nuoc!: (x: number, z: number) => boolean;
  /** Khối hộp vừa khít cơ sở đang tham quan. */
  _hop: Box3 | null = null;

  start() {
    const nguoi = this.game.physics.character(this.object);
    const hinh = this.object.getObjectByName('NhanVat');
    if (!nguoi || !hinh) throw new Error('DiBo cần Character Controller và một con tên "NhanVat"');
    this._nguoi = nguoi;
    this._hinh = hinh;
    this._dang = Object.fromEntries(GIOI.map((gioi) => {
      const vat = hinh.getObjectByName(gioi);
      const animator = vat && this.game.animator(vat);
      if (!animator) throw new Error(`NhanVat cần một con tên "${gioi}" có Animator`);
      return [gioi, { vat, animator }];
    })) as DiBo['_dang'];
    this.doiNguoi(this.gioi);
    this._cao = this.object.position.y;
    this._nuoc = matNuoc(this.game.sceneName);
  }

  /** Đang chơi nhân vật nào. Nhớ qua các cơ sở. */
  get gioi(): Gioi {
    return nhoLai(this.game).gioi ?? 'nam';
  }

  doiNguoi(gioi: Gioi) {
    nhoLai(this.game).gioi = gioi;
    for (const ten of GIOI) this._dang[ten].vat.visible = ten === gioi;
  }

  /** Đưa nhân vật tới chỗ của một object, quay mặt theo hướng của nó (ngược với trục Z xanh dương). */
  toi(cho: Object3D) {
    cho.getWorldPosition(this.object.position);
    this.object.position.y += 0.1;
    const nhin = cho.getWorldDirection(new Vector3()).negate();
    this._quay = Math.atan2(-nhin.x, -nhin.z);
    this._doc = -0.12;
    this._hinh.rotation.y = this._quay + Math.PI;
    this._vanToc.set(0, 0, 0);
    this._roi = 0;
    this._cao = this.object.position.y;
  }

  /** Lần đầu đi bộ trong scene này thì bắt đầu trước cổng (đang xem một phòng thì ThamQuan đưa tới cửa phòng đó); đổi qua chế độ khác rồi quay lại thì đứng nguyên chỗ cũ. */
  vao(_tu: TuThe, coSo: Object3D | null) {
    if (coSo && !this._hop) {
      this._hop = hopCua(coSo);
      this.toi(coSo.getObjectByName('ChoDung') ?? coSo);
    }
    this._cach = this.cachCamera;
  }

  /** Mỗi khung hình ở mọi chế độ, để nhân vật không treo giữa trời. Có `chuot` thì mới nghe điều khiển. */
  diChuyen(dt: number, chuot: Chuot | null) {
    const { input, _nguoi: nguoi, _vanToc: vanToc } = this;
    const muon = new Vector3();
    if (chuot) chuot.huongDi(muon);
    else this._hinh.visible = true;
    const chay = input.key('ShiftLeft') || input.key('ShiftRight');
    if (muon.lengthSq() > 0) muon.multiplyScalar(chay ? this.tocDoChay : this.tocDoDi).applyAxisAngle(LEN, this._quay);
    vanToc.lerp(muon, 1 - Math.exp(-(nguoi.grounded ? 12 : 3) * dt));

    // Vừa bước khỏi mép vẫn nhảy được
    if (chuot && input.pressed('Space') && !this._dangNhay && this._tren < 0.12) {
      this._roi = Math.sqrt(2 * this.trongLuc * this.nhayCao);
      this._dangNhay = true;
    } else if (nguoi.grounded) this._roi = -2; // giữ chân trên đất
    else this._roi -= this.trongLuc * dt;

    const { x, y, z } = this.object.position;
    const buoc = new Vector3(vanToc.x * dt, this._roi * dt, vanToc.z * dt);
    // Không ra khỏi vùng quanh cơ sở
    if (this._hop) giuQuanh(buoc.add(this.object.position), this._hop, this.phamVi).sub(new Vector3(x, y, z));
    // Tới mép nước thì đi men theo bờ
    if (this._nuoc(x + buoc.x, z + buoc.z) && !this._nuoc(x, z)) {
      if (!this._nuoc(x + buoc.x, z)) buoc.z = 0;
      else if (!this._nuoc(x, z + buoc.z)) buoc.x = 0;
      else buoc.x = buoc.z = 0;
    }
    const daDi = nguoi.move(buoc);
    // Khối va chạm của mặt đất rộng hàng km nên bộ vật lý tính lệch, đi một lúc là lún dần. Đất phẳng ở y = 0
    if (this.object.position.y < 0) {
      this.object.position.y = 0;
      nguoi.grounded = true;
    }
    if (buoc.y > 0 && daDi.y < buoc.y * 0.5) this._roi = 0; // đụng trần
    this._nhip = MathUtils.damp(this._nhip, Math.hypot(daDi.x, daDi.z) / dt, 12, dt);
    if (nguoi.grounded) {
      this._tren = 0;
      this._dangNhay = false;
    } else this._tren += dt;
    this.cuDong(dt);
  }

  private cuDong(dt: number) {
    const { _vanToc: vanToc, _hinh: hinh } = this;
    if (vanToc.length() > 0.2) {
      // Hình người nhìn về +Z, như model của Mixamo
      const lech = MathUtils.euclideanModulo(Math.atan2(vanToc.x, vanToc.z) - hinh.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
      hinh.rotation.y += lech * (1 - Math.exp(-12 * dt));
    }
    const { animator } = this._dang[this.gioi];
    animator.set('speed', this._nhip);
    animator.set('air', this._dangNhay || this._tren > 0.25);
  }

  capNhat(dt: number, { viTri, huong }: TuThe, chuot: Chuot) {
    const xoay = chuot.xoay(3.6), nhay = 0.0022 * this.nhayChuot;
    this._quay -= xoay.x * nhay;
    this._doc = MathUtils.clamp(this._doc - xoay.y * nhay, -1.45, 1.2);
    this.cachCamera = MathUtils.clamp(this.cachCamera * Math.exp(chuot.lan() * 0.001), 1.5, 25);
    huong.setFromEuler(new Euler(this._doc, this._quay, 0, 'YXZ'));
    const mat = this.object.position.clone();
    // Lên bậc thang thì camera trượt lên chứ không giật
    this._cao = this._nguoi.grounded && Math.abs(mat.y - this._cao) < 1 ? MathUtils.damp(this._cao, mat.y, 15, dt) : mat.y;
    mat.y = this._cao + this.tamMat;
    const lui = new Vector3(0, 0, 1).applyQuaternion(huong);
    const vuong = this.game.physics.raycast(mat, lui, this.cachCamera + 0.4, { ignore: this.object });
    const cho = vuong ? Math.max(vuong.distance - 0.4, 0.3) : this.cachCamera;
    // Vướng tường thì lại gần ngay, hết vướng thì lùi ra từ từ
    this._cach = cho < this._cach ? cho : MathUtils.damp(this._cach, cho, 6, dt);
    viTri.copy(mat).addScaledVector(lui, this._cach);
    // Lưng sát tường, camera sắp chui vào đầu: tạm ẩn hình người
    this._hinh.visible = this._cach > 0.9;
  }
}
