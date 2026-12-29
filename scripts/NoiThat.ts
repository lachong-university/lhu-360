import { Script } from 'creeper';
import { InstancedMesh, Matrix4, Sphere, Vector3 } from 'three';

interface DoDac {
  readonly luoi: InstancedMesh;
  /** Ma trận của mọi món, và tâm của từng món trong thế giới. */
  readonly du: Float32Array;
  readonly tam: readonly Vector3[];
  /** Vỏ phòng: sàn, tường. Thấy được từ xa hơn và từ tầng khác. */
  readonly laPhong: boolean;
}

/** Sàn nhà che mất các tầng khác, nên cách theo chiều cao tính nặng hơn chừng này lần. */
const KHAC_TANG = 3;
/** Camera đi được chừng này mét thì xét lại món nào ở gần. */
const BUOC = 2;

/**
 * Đặt trên object có model của cơ sở. Bàn ghế trong phòng chiếm phần lớn số tam giác mà đứng xa không thấy,
 * nên chỉ vẽ những món ở gần camera. Chỉ xét đồ được xếp lặp lại (instancing) trong file .glb.
 */
export default class NoiThat extends Script {
  static fields = {
    tam: { label: 'Vẽ đồ trong phòng trong vòng (m)', min: 5, step: 5 },
    tamPhong: { label: 'Vẽ sàn và tường phòng trong vòng (m)', min: 5, step: 5 },
    phong: { label: 'Là sàn, tường (tên có chữ)' },
    luonVe: { label: 'Luôn vẽ (tên có chữ)' },
  };

  tam = 18;
  tamPhong = 70;
  phong = 'Room_, Door_Wall, Entrance';
  luonVe = 'Tree, Balcony, SideRail, StoneBench, Glass_Door';

  _do: DoDac[] = [];
  _cho = new Vector3(Infinity, 0, 0);

  start() {
    const co = (danhSach: string) => {
      const chu = danhSach.split(',').map((c) => c.trim()).filter(Boolean);
      // File .glb có nhiều vật liệu thì tên nằm ở nhóm bên trên
      return (vat: InstancedMesh) => chu.some((c) => vat.name.includes(c) || vat.parent!.name.includes(c));
    };
    const luonVe = co(this.luonVe), phong = co(this.phong);
    const maTran = new Matrix4(), cau = new Sphere();
    this.object.updateWorldMatrix(true, true);
    this.object.traverse((vat) => {
      if (!(vat instanceof InstancedMesh)) return;
      const laPhong = phong(vat);
      if (!laPhong && luonVe(vat)) return;
      if (!laPhong) vat.castShadow = false; // trong nhà đã khuất nắng
      if (!vat.geometry.boundingSphere) vat.geometry.computeBoundingSphere();
      const tam = Array.from({ length: vat.count }, (_, i) => {
        vat.getMatrixAt(i, maTran);
        return cau.copy(vat.geometry.boundingSphere!).applyMatrix4(maTran).applyMatrix4(vat.matrixWorld).center.clone();
      });
      // Bản riêng, vì model được dùng lại khi vào cơ sở lần nữa
      this._do.push({ luoi: vat, du: Float32Array.from(vat.instanceMatrix.array), tam, laPhong });
    });
  }

  update() {
    const cho = this.game.cameraObject?.position;
    if (!cho || cho.distanceTo(this._cho) < BUOC) return;
    this._cho.copy(cho);
    for (const { luoi, du, tam, laPhong } of this._do) {
      const [xa, khacTang] = laPhong ? [this.tamPhong, 1] : [this.tam, KHAC_TANG];
      let n = 0;
      tam.forEach((p, i) => { if (Math.hypot(p.x - cho.x, (p.y - cho.y) * khacTang, p.z - cho.z) < xa) luoi.instanceMatrix.array.set(du.subarray(i * 16, i * 16 + 16), n++ * 16); });
      if (n === 0 && !luoi.visible) continue;
      luoi.count = n;
      luoi.visible = n > 0;
      luoi.instanceMatrix.needsUpdate = true;
      if (n) luoi.computeBoundingSphere();
    }
  }
}
