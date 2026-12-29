// Những chỗ chỉ có vỏ, bên trong chưa dựng gì: nhà dân, khối tạm của cơ sở, phòng trống trong model. Freecam không vào đó.
// Hàm dựng hình nào có chỗ như vậy thì khai vào userData bằng khaiRong, freecam tự gom lại.
import { Group, MathUtils, Vector3, type Object3D } from 'three';
import { HOP_RONG as CS1 } from './vungRongCoSo1';
import { HOP_RONG as CS2 } from './vungRongCoSo2';
import { HOP_RONG as CS3 } from './vungRongCoSo3';
import { HOP_RONG as CS4 } from './vungRongCoSo4';
import { HOP_RONG as CS5 } from './vungRongCoSo5';
import { HOP_RONG as CS6 } from './vungRongCoSo6';
import { HOP_RONG as DUOC } from './vungRongCoSoDuoc';
import { HOP_RONG as GDTC } from './vungRongCoSoGDTC';

/** Khối đứng: đáy, đỉnh, rồi x, z của từng góc trên mặt bằng, trong hệ tọa độ của object khai nó. */
export type KhoiRong = readonly number[];

export function khaiRong<T extends Object3D>(vat: T, khoi: readonly KhoiRong[]): T {
  vat.userData.rong = khoi;
  return vat;
}

/** Camera cách tường của chỗ rỗng ít nhất chừng này mét, để mặt cắt gần không khoét thủng tường. */
const CACH = 0.3;
/** Đi từng bước ngắn, bay nhanh mấy cũng không nhảy qua được tường. */
const BUOC = 0.25;

interface Khoi { readonly day: number; readonly dinh: number; readonly diem: readonly number[] }

export class VungRong {
  private readonly khoi: Khoi[] = [];
  /** Hộp bao của từng khối, đã nới thêm CACH, 6 số một khối. Loại nhanh hầu hết các khối. */
  private readonly bao: Float32Array;
  /** Trên mức này thì không còn khối nào. */
  private readonly noc: number;

  constructor(canh: Object3D) {
    canh.updateWorldMatrix(true, true);
    const p = new Vector3(), bao: number[] = [];
    canh.traverse((vat) => {
      for (const [thap, cao, ...goc] of (vat.userData.rong ?? []) as KhoiRong[]) {
        const diem: number[] = [];
        for (let i = 0; i < goc.length; i += 2) {
          p.set(goc[i]!, 0, goc[i + 1]!).applyMatrix4(vat.matrixWorld);
          diem.push(p.x, p.z);
        }
        const [day, dinh] = [thap!, cao!].map((y) => p.set(0, y, 0).applyMatrix4(vat.matrixWorld).y) as [number, number];
        const xs = diem.filter((_, i) => i % 2 === 0), zs = diem.filter((_, i) => i % 2);
        this.khoi.push({ day, dinh, diem });
        bao.push(Math.min(...xs) - CACH, day - CACH, Math.min(...zs) - CACH, Math.max(...xs) + CACH, dinh + CACH, Math.max(...zs) + CACH);
      }
    });
    this.bao = new Float32Array(bao);
    this.noc = this.khoi.reduce((cao, { dinh }) => Math.max(cao, dinh), 0) + CACH;
  }

  /** Khối rỗng đang chứa điểm này, hoặc sát nó quá. */
  private chua({ x, y, z }: Vector3): Khoi | null {
    const { bao, khoi } = this;
    for (let i = 0; i < khoi.length; i++) {
      const b = i * 6;
      if (x < bao[b]! || y < bao[b + 1]! || z < bao[b + 2]! || x > bao[b + 3]! || y > bao[b + 4]! || z > bao[b + 5]!) continue;
      const { trong, cach } = xetMatBang(khoi[i]!.diem, x, z);
      if (trong || cach < CACH) return khoi[i]!;
    }
    return null;
  }

  /** Dời điểm `p` một đoạn `doan`. Chạm chỗ rỗng thì trượt dọc theo tường, mái. */
  dich(p: Vector3, doan: Vector3): Vector3 {
    if (Math.min(p.y, p.y + doan.y) > this.noc) return p.add(doan);
    const soBuoc = Math.ceil(doan.length() / BUOC);
    const buoc = doan.clone().divideScalar(soBuoc || 1), thu = new Vector3();
    for (let n = 0; n < soBuoc; n++) {
      const chan = this.chua(thu.copy(p).add(buoc));
      if (!chan) { p.copy(thu); continue; }
      const { doc } = xetMatBang(chan.diem, p.x, p.z);
      const doDoc = buoc.x * doc[0] + buoc.z * doc[1], doNgang = buoc.z * doc[0] - buoc.x * doc[1];
      const docTuong = [doDoc * doc[0], doDoc * doc[1]] as const, vuongTuong = [-doNgang * doc[1], doNgang * doc[0]] as const;
      const cach = [
        [buoc.x, 0, buoc.z], // trượt trên mái, dưới trần
        [docTuong[0], buoc.y, docTuong[1]], [vuongTuong[0], buoc.y, vuongTuong[1]],
        [docTuong[0], 0, docTuong[1]], [vuongTuong[0], 0, vuongTuong[1]],
        [0, buoc.y, 0],
      ] as const;
      const duoc = cach.find(([x, y, z]) => Math.abs(x) + Math.abs(y) + Math.abs(z) > 1e-6 && !this.chua(thu.set(p.x + x, p.y + y, p.z + z)));
      if (!duoc) break;
      p.set(p.x + duoc[0], p.y + duoc[1], p.z + duoc[2]);
    }
    return p;
  }

  /** Đang ở trong chỗ rỗng thì đưa ra chỗ trống gần nhất. */
  thoat(p: Vector3): Vector3 {
    if (!this.chua(p)) return p;
    const thu = new Vector3();
    for (let r = BUOC; r < 60; r += BUOC) {
      for (const cao of [0, r]) for (let g = 0; g < 16; g++) {
        const a = (g * Math.PI) / 8;
        if (!this.chua(thu.set(p.x + Math.cos(a) * r, p.y + cao, p.z + Math.sin(a) * r))) return p.copy(thu);
      }
    }
    return p;
  }
}

/** Điểm nằm trong mặt bằng không, cách cạnh gần nhất bao xa, và hướng của cạnh đó. */
function xetMatBang(diem: readonly number[], x: number, z: number): { trong: boolean; cach: number; doc: readonly [number, number] } {
  let trong = false, cach = Infinity, doc: readonly [number, number] = [1, 0];
  for (let i = 0, j = diem.length - 2; i < diem.length; j = i, i += 2) {
    const [ax, az, bx, bz] = [diem[j]!, diem[j + 1]!, diem[i]!, diem[i + 1]!];
    if (az > z !== bz > z && x < ax + ((z - az) * (bx - ax)) / (bz - az)) trong = !trong;
    const [dx, dz] = [bx - ax, bz - az], dai = Math.hypot(dx, dz) || 1;
    const t = MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / dai ** 2, 0, 1);
    const xa = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (xa < cach) [cach, doc] = [xa, [dx / dai, dz / dai]];
  }
  return { trong, cach, doc };
}

/** Phòng trống trong model, do congCu/taoVungRong.ts tìm ra. Đặt làm con của model để xoay, dời theo nó. */
function dung(hop: readonly number[]): Group {
  const khoi: KhoiRong[] = [];
  for (let i = 0; i < hop.length; i += 6) {
    const [x0, y0, z0, x1, y1, z1] = hop.slice(i, i + 6).map((v) => v / 10) as [number, number, number, number, number, number];
    khoi.push([y0, y1, x0, z0, x1, z0, x1, z1, x0, z1]);
  }
  return khaiRong(new Group(), khoi);
}

/** Dãy phòng học ở các tầng trên của cơ sở 4 hở ra hành lang nên công cụ không nhận ra. Có phòng thật thì bỏ hộp này. */
const PHONG_HOC_CS4 = [-96, -76, -118, 8, 93, 31];

export const rongCs1 = () => dung(CS1);
export const rongCs2 = () => dung(CS2);
export const rongCs3 = () => dung(CS3);
export const rongCs4 = () => dung([...CS4, ...PHONG_HOC_CS4]);
export const rongCs5 = () => dung(CS5);
export const rongCs6 = () => dung(CS6);
export const rongDuoc = () => dung(DUOC);
export const rongGdtc = () => dung(GDTC);
