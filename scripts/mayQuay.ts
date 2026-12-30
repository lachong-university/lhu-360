import type { Game } from 'creeper';
import { BackSide, DoubleSide, Fog, MathUtils, Matrix4, Quaternion, Vector3, type Material, type Mesh, type Object3D, type Scene } from 'three';
import type { TuThe } from './cheDo';
import { MAU } from './mauSac';

const tuThe = (): TuThe => ({ viTri: new Vector3(), huong: new Quaternion() });

/** Một chỗ camera bay ngang. Có `nhin` thì trong lúc tới và lúc rời chỗ này, camera cứ hướng về điểm đó. */
export interface ChoQua extends TuThe {
  readonly nhin?: Vector3;
}

const LEN = new Vector3(0, 1, 0);
export const huongToi = (tu: Vector3, toi: Vector3): Quaternion => new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(tu, toi, LEN));

/** Đưa object Camera bay êm tới chỗ chế độ hiện tại muốn, và chỉnh nắng, mặt cắt gần theo độ cao. */
export class MayQuay {
  /** Chỗ camera cần tới. */
  readonly dich = tuThe();
  /** Đã bay được bao nhiêu phần. */
  phan = 1;
  /** Góc mở của ống kính (độ) đặt sẵn trên object Camera, và góc mở cần tới. */
  readonly gocSan: number;
  gocMo: number;
  private readonly tu = tuThe();
  private tuGoc: number;
  private goc: number;
  private qua: readonly ChoQua[] = [];

  /** `nangGan` có bóng nét nhưng chỉ ở quanh camera, `nangXa` phủ rộng. */
  constructor(private readonly camera: Object3D, private readonly nangGan: Object3D | null, private readonly nangXa: Object3D | null) {
    const { fov } = (camera.userData.camera ?? {}) as { fov?: number };
    this.gocSan = this.gocMo = this.tuGoc = this.goc = fov ?? 50;
  }

  /** Chỗ camera đang đứng. */
  get hienTai(): TuThe {
    return { viTri: this.camera.position, huong: this.camera.quaternion };
  }

  /** Bay từ chỗ đang đứng, lần lượt ngang những chỗ trong `qua` rồi mới tới đích. */
  bay(qua: readonly ChoQua[] = []): void {
    this.tu.viTri.copy(this.camera.position);
    this.tu.huong.copy(this.camera.quaternion);
    this.tuGoc = this.goc;
    this.qua = qua;
    this.phan = 0;
  }

  capNhat(dt: number, giay: number): void {
    const { tu, dich, camera, nangGan, nangXa } = this;
    this.phan = giay > 0 ? Math.min(this.phan + dt / giay, 1) : 1;
    const t = MathUtils.smootherstep(this.phan, 0, 1);
    if (this.qua.length && this.phan < 1) theoDuong([tu, ...this.qua, dich], t, camera);
    else {
      camera.position.lerpVectors(tu.viTri, dich.viTri, t);
      camera.quaternion.slerpQuaternions(tu.huong, dich.huong, t);
    }
    this.goc = MathUtils.lerp(this.tuGoc, this.gocMo, t);

    // Ở cao không có gì sát camera: đẩy mặt cắt gần ra xa, để các mặt nằm sát nhau ở xa khỏi đè nhầm lên nhau.
    // Nhà cao nhất chưa tới 40 m
    const { y } = camera.position;
    camera.userData.camera = { ...camera.userData.camera, fov: this.goc, near: Math.max((y - 40) * 0.1, 0.1) };
    if (nangGan && nangXa) [nangGan.visible, nangXa.visible] = [y < 90, y >= 90];
  }
}

/** Đặt `vat` vào chỗ thứ `t` (0 tới 1) trên đường cong đi qua các điểm. Đoạn dài đi nhanh, đoạn ngắn đi chậm, chỗ nối không khựng. */
export function theoDuong(diem: readonly ChoQua[], t: number, vat: Object3D): void {
  const giay = diem.slice(1).map((d, i) => Math.max(Math.sqrt(d.viTri.distanceTo(diem[i]!.viTri)), 0.05));
  let con = t * giay.reduce((a, b) => a + b, 0), i = 0;
  while (i < giay.length - 1 && con > giay[i]!) con -= giay[i++]!;
  const dai = giay[i]!, u = Math.min(con / dai, 1), a = diem[i]!, b = diem[i + 1]!;
  /** Vận tốc khi đi ngang điểm thứ `k`, nghiêng về đoạn ngắn hơn. */
  const vanToc = (k: number) => {
    const doan = (j: number) => diem[j + 1]!.viTri.clone().sub(diem[j]!.viTri).divideScalar(giay[j]!);
    if (k === 0) return doan(0);
    if (k === diem.length - 1) return doan(k - 1);
    return doan(k - 1).multiplyScalar(giay[k]!).addScaledVector(doan(k), giay[k - 1]!).divideScalar(giay[k - 1]! + giay[k]!);
  };
  const u2 = u * u, u3 = u2 * u;
  vat.position.set(0, 0, 0)
    .addScaledVector(a.viTri, 2 * u3 - 3 * u2 + 1).addScaledVector(vanToc(i), (u3 - 2 * u2 + u) * dai)
    .addScaledVector(b.viTri, 3 * u2 - 2 * u3).addScaledVector(vanToc(i + 1), (u3 - u2) * dai);
  const huong = ({ nhin, huong }: ChoQua) => (nhin ? huongToi(vat.position, nhin) : huong);
  vat.quaternion.slerpQuaternions(huong(a), huong(b), MathUtils.smoothstep(u, 0, 1));
}

/** Sương mù màu chân trời; null là bỏ. */
export function datSuong(game: Game, suong: readonly [tu: number, den: number] | null): Fog | null {
  const canh = game.root.parent as Scene | null;
  if (!canh?.isScene) return null;
  const moi = suong && new Fog(MAU.chanTroi, ...suong);
  canh.fog = moi;
  return moi;
}

/** Mặt vẽ cả hai phía thì tự đổ bóng lên mình thành sọc. Cho nó đổ bóng bằng mặt sau, như các mặt vẽ một phía. */
export function boSocBong(vat: Object3D): void {
  vat.traverse((con) => {
    for (const chat of [(con as Mesh).material ?? []].flat() as Material[]) if (chat.side === DoubleSide) chat.shadowSide = BackSide;
  });
}
