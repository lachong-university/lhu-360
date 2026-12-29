import { DAT_CO_SO, DUONG, NUOC } from './banDo';

const vung = NUOC.map(({ ngoai, dao }) => {
  const xs = ngoai.filter((_, i) => i % 2 === 0), zs = ngoai.filter((_, i) => i % 2 === 1);
  return { ngoai, dao, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
});
const cau = DUONG.filter((d) => d.cau);

function trong(x: number, z: number, p: readonly number[]): boolean {
  let kq = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const [ax, az, bx, bz] = [p[i]!, p[i + 1]!, p[j]!, p[j + 1]!];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) kq = !kq;
  }
  return kq;
}

function trenCau(x: number, z: number): boolean {
  return cau.some(({ rong, diem }) => {
    for (let i = 0; i + 3 < diem.length; i += 2) {
      const [ax, az, dx, dz] = [diem[i]!, diem[i + 1]!, diem[i + 2]! - diem[i]!, diem[i + 3]! - diem[i + 1]!];
      const t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0), 1);
      if (Math.hypot(ax + dx * t - x, az + dz * t - z) < rong / 2) return true;
    }
    return false;
  });
}

/** Tâm trên bản đồ của cơ sở có scene tên này: CoSo1 là cs1, CoSoDuoc là duoc. */
const tamCua = (scene: string) => (DAT_CO_SO[scene.replace('CoSo', 'cs').toLowerCase()] ?? DAT_CO_SO[scene.replace('CoSo', '').toLowerCase()])?.tam;

/** Hàm cho biết một chỗ trong scene của cơ sở có phải mặt sông, mặt hồ không (trên cầu thì không). */
export function matNuoc(scene: string): (x: number, z: number) => boolean {
  const [tx, tz] = tamCua(scene) ?? [0, 0];
  return (xScene, zScene) => {
    const x = xScene + tx, z = zScene + tz;
    return vung.some((v) => x > v.x0 && x < v.x1 && z > v.z0 && z < v.z1 && trong(x, z, v.ngoai) && !v.dao.some((d) => trong(x, z, d))) && !trenCau(x, z);
  };
}
