import type { Game } from 'creeper';
import { BackSide, DoubleSide, Fog, MathUtils, Quaternion, Vector3, type Material, type Mesh, type Object3D, type Scene } from 'three';
import type { TuThe } from './cheDo';
import { MAU } from './mauSac';

const tuThe = (): TuThe => ({ viTri: new Vector3(), huong: new Quaternion() });

/** Đưa object Camera bay êm tới chỗ chế độ hiện tại muốn, và chỉnh nắng, mặt cắt gần theo độ cao. */
export class MayQuay {
  /** Chỗ camera cần tới. */
  readonly dich = tuThe();
  /** Đã bay được bao nhiêu phần. */
  phan = 1;
  private readonly tu = tuThe();

  /** `nangGan` có bóng nét nhưng chỉ ở quanh camera, `nangXa` phủ rộng. */
  constructor(private readonly camera: Object3D, private readonly nangGan: Object3D | null, private readonly nangXa: Object3D | null) {}

  /** Chỗ camera đang đứng. */
  get hienTai(): TuThe {
    return { viTri: this.camera.position, huong: this.camera.quaternion };
  }

  /** Bay từ chỗ đang đứng. */
  bay(): void {
    this.tu.viTri.copy(this.camera.position);
    this.tu.huong.copy(this.camera.quaternion);
    this.phan = 0;
  }

  capNhat(dt: number, giay: number): void {
    const { tu, dich, camera, nangGan, nangXa } = this;
    this.phan = giay > 0 ? Math.min(this.phan + dt / giay, 1) : 1;
    const t = MathUtils.smootherstep(this.phan, 0, 1);
    camera.position.lerpVectors(tu.viTri, dich.viTri, t);
    camera.quaternion.slerpQuaternions(tu.huong, dich.huong, t);

    // Ở cao không có gì sát camera: đẩy mặt cắt gần ra xa, để các mặt nằm sát nhau ở xa khỏi đè nhầm lên nhau.
    // Nhà cao nhất chưa tới 40 m
    const { y } = camera.position;
    camera.userData.camera = { ...camera.userData.camera, near: Math.max((y - 40) * 0.1, 0.1) };
    if (nangGan && nangXa) [nangGan.visible, nangXa.visible] = [y < 90, y >= 90];
  }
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
