// Khu phố quanh trường. Các hàm này gắn vào component trong creeper.json (mục previews),
// nên cảnh hiện ra cả khi đang sửa trong Creeper.
import { BoxGeometry, Color, Group, InstancedMesh, MathUtils, Matrix4, MeshLambertMaterial, PlaneGeometry, Mesh, Quaternion, Vector2, Vector3 } from 'three';
import { CAY, DUONG, NHA_DAN, NUOC, SUOI } from './banDo';
import { KhuonLuoi, thanhDiem } from './dungHinh';
import { MAU } from './mauSac';
import { khaiRong, type KhoiRong } from './vungRong';

export function dungNenDat(): Group {
  const nhom = new Group();
  const dat = new Mesh(new PlaneGeometry(16000, 16000).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: MAU.dat }));
  const nuoc = new KhuonLuoi(), duong = new KhuonLuoi();
  const mauNuoc = new Color(MAU.nuoc), mauDuong = new Color(MAU.duong);
  for (const { ngoai, dao } of NUOC) nuoc.vung(thanhDiem(ngoai), 0, mauNuoc, dao.map(thanhDiem));
  for (const { rong, diem } of SUOI) nuoc.dai(thanhDiem(diem), rong, 0, mauNuoc);
  for (const { rong, diem } of DUONG) duong.dai(thanhDiem(diem), rong, 0, mauDuong);
  nhom.add(dat, nuoc.luoi(2), duong.luoi(4));
  return nhom;
}

/** Mỗi hộp là 6 số trong banDo.ts. */
export function dungHop(so: readonly number[]): InstancedMesh {
  // Đáy ở y = 0
  const luoi = new InstancedMesh(new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new MeshLambertMaterial({ color: MAU.khoi }), so.length / 6);
  const maTran = new Matrix4(), viTri = new Vector3(), xoay = new Quaternion(), co = new Vector3(), LEN = new Vector3(0, 1, 0);
  for (let i = 0; i < luoi.count; i++) {
    const [x, z, w, d, h, goc] = so.slice(i * 6, i * 6 + 6) as [number, number, number, number, number, number];
    luoi.setMatrixAt(i, maTran.compose(viTri.set(x / 10, 0, z / 10), xoay.setFromAxisAngle(LEN, MathUtils.degToRad(goc)), co.set(w / 10, h / 10, d / 10)));
  }
  return luoi;
}

/** Nhà dân chỉ là khối hộp, bên trong không có gì. */
export function nhaRong(so: readonly number[]): KhoiRong[] {
  const ra: KhoiRong[] = [];
  for (let i = 0; i < so.length; i += 6) {
    const [x, z, w, d, h, goc] = so.slice(i, i + 6) as [number, number, number, number, number, number];
    const tam = new Vector2(x, z), xoay = MathUtils.degToRad(-goc);
    const diem = [[-w, -d], [w, -d], [w, d], [-w, d]].flatMap(([u, v]) => new Vector2(u! / 2, v! / 2).rotateAround(new Vector2(), xoay).add(tam).toArray());
    ra.push([0, h, ...diem].map((v) => v / 10));
  }
  return ra;
}

export const dungNhaDan = (): Group => new Group().add(khaiRong(dungHop(NHA_DAN), nhaRong(NHA_DAN)));
export const dungCayCoi = (): Group => new Group().add(dungHop(CAY));
