import { Box3, MathUtils, Vector3, type Object3D } from 'three';

/** Khối hộp vừa khít một cơ sở, tính từ hình đang gắn trên nó. */
export const hopCua = (coSo: Object3D): Box3 => new Box3().setFromObject(coSo);

/** Khoảng cách trên mặt đất từ một điểm tới khối hộp; 0 khi ở trong. */
export const cachHop = ({ min, max }: Box3, x: number, z: number): number =>
  Math.hypot(x - MathUtils.clamp(x, min.x, max.x), z - MathUtils.clamp(z, min.z, max.z));

/** Kéo điểm về cách khối hộp không quá `phamVi`. Chỉ đổi x và z, nên chạm mép thì trượt dọc theo mép. */
export function giuQuanh(p: Vector3, hop: Box3, phamVi: number): Vector3 {
  const xa = cachHop(hop, p.x, p.z);
  if (xa <= phamVi) return p;
  const x = MathUtils.clamp(p.x, hop.min.x, hop.max.x), z = MathUtils.clamp(p.z, hop.min.z, hop.max.z);
  p.x = x + ((p.x - x) * phamVi) / xa;
  p.z = z + ((p.z - z) * phamVi) / xa;
  return p;
}
