import { MathUtils, Mesh, Quaternion, Vector3, type BufferGeometry, type Material, type Object3D } from 'three';
import type { Xuong } from './nhanVat';

/** Các vòng của chân váy từ lưng xuống gấu, tính từ khớp háng: thấp hơn bao nhiêu, nửa rộng, nửa dày. */
export const VAY = { n: 28, vong: [[0.12, 0.134, 0.105], [0.08, 0.138, 0.109], [-0.03, 0.176, 0.14], [-0.2, 0.2, 0.166], [-0.38, 0.222, 0.188], [-0.575, 0.244, 0.21]] } as const;

/** Một điểm của chân váy khi buông thẳng: vòng `k`, nếp `i`. */
export function diemVay(k: number, i: number): Vector3 {
  const [y, rx, rz] = VAY.vong[k]!, goc = (i / VAY.n) * Math.PI * 2, ly = lyVay(k, i);
  return new Vector3((rx + ly) * Math.cos(goc), y, (rz + ly) * Math.sin(goc));
}

/** Nếp xếp ly lồi ra hay lõm vào bao nhiêu; càng gần gấu càng sâu. */
const lyVay = (k: number, i: number): number => (k > 1 ? (i % 2 ? 0.0045 : -0.0045) * (k - 1) * 0.75 : 0);

const XUONG_DUOI = new Vector3(0, -1, 0);
const tron = MathUtils.lerp;

/** Chân váy: mỗi khung hình tự nắn theo hai chân, sau khi Animator đã xoay các khớp. */
export class ChanVay extends Mesh {
  /** Vải trễ hơn chân một chút: ở mỗi vòng, chỗ của chân trái và chân phải lúc nãy. */
  private readonly tre = VAY.vong.map((): [number, number] => [0, 0]);
  private readonly luoi = new Float32Array(VAY.vong.length * (VAY.n + 1) * 3);
  private luc = 0;

  constructor(hinh: BufferGeometry, vatLieu: Material, private readonly xuong: Xuong, private readonly chan: readonly { dui: Object3D; goi: Object3D }[]) {
    super(hinh, vatLieu);
    this.name = 'Vay';
  }

  /** Three.js gọi ngay trước khi vẽ, tức là sau script và Animator, nên váy không chậm hơn chân một khung hình. */
  override updateMatrixWorld(force?: boolean): void {
    const nay = performance.now();
    // Một khung hình có thể gọi nhiều lần
    if (nay - this.luc > 4 && this.dangHien()) {
      this.nan(Math.min((nay - this.luc) / 1000, 0.1));
      this.luc = nay;
    }
    super.updateMatrixWorld(force);
  }

  private dangHien(): boolean {
    for (let vat: Object3D | null = this; vat; vat = vat.parent) if (!vat.visible) return false;
    return true;
  }

  /** Mỗi vòng là đường căng quanh eo và hai chân ở độ cao đó, nên chân đưa tới đâu vải theo tới đó và không lòi ra. */
  private nan(dt: number): void {
    const { xuong: x, luoi } = this, theo = 1 - Math.exp(-9 * dt);
    const doc = (d: Vector3) => ({ x: d.x / Math.max(-d.y, 0.2), z: MathUtils.clamp(d.z / Math.max(-d.y, 0.05), -1.75, 1.75) });
    const chan = this.chan.map(({ dui, goi }, b) => {
      const huong = XUONG_DUOI.clone().applyQuaternion(dui.quaternion), cang = XUONG_DUOI.clone().applyQuaternion(new Quaternion().multiplyQuaternions(dui.quaternion, goi.quaternion));
      const goiChan = huong.clone().multiplyScalar(x.dui).setX(huong.x * x.dui + (b ? -1 : 1) * x.rongHang), coChan = goiChan.clone().addScaledVector(cang, x.cang);
      // Vải vắt qua gối, bắp chân và cổ chân nếu chúng nhô ra xa hơn, rồi buông thẳng xuống
      const vat = [goiChan, goiChan.clone().lerp(coChan, 0.5), coChan].map((p, i) => ({ sau: -p.y, z: p.z - (p.z < 0 ? i * 0.045 : 0) }));
      return { x: (b ? -1 : 1) * x.rongHang, gap: x.dui * Math.max(-huong.y, 0), dui: doc(huong), cang: doc(cang), vat, goiChan, coChan };
    });
    VAY.vong.forEach(([y, rx, rz], k) => {
      const sau = Math.max(-y, 0), r = tron(0.1, 0.078, Math.min(sau / 0.45, 1));
      const quanh: [x: number, z: number, rx: number, rz: number][] = [[0, 0, rx, rz]];
      if (y < 0) chan.forEach((c, b) => {
        /** Chân ở độ sâu `s` dưới háng thì lệch bao nhiêu. */
        const lech = (s: number, truc: 'x' | 'z') => c.dui[truc] * Math.min(s, c.gap) + c.cang[truc] * Math.max(s - c.gap, 0);
        const cho = c.x + lech(sau, 'x'), z = [-0.09, 0, 0.09].map((l) => lech(Math.max(sau + l, 0), 'z'));
        this.tre[k]![b]! += (z[1]! - this.tre[k]![b]!) * theo;
        z.push(...c.vat.map((p) => p.z * MathUtils.smoothstep(sau - p.sau, -0.12, 0)));
        for (const dua of [Math.max(...z), Math.min(...z), this.tre[k]![b]!]) quanh.push([cho, dua, r, r]);
      });
      for (let i = 0; i <= VAY.n; i++) {
        const a = (i / VAY.n) * Math.PI * 2, [c, s] = [Math.cos(a), Math.sin(a)];
        // Điểm xa nhất về hướng này, pha đều giữa các chỗ gần bằng nhau để vải không gấp khúc
        const xa = quanh.map(([cx, cz, qx, qz]) => (cx + qx * c) * c + (cz + qz * s) * s), nhat = Math.max(...xa);
        let [tong, px, pz] = [0, 0, 0];
        quanh.forEach(([cx, cz, qx, qz], j) => {
          const nang = Math.exp((xa[j]! - nhat) * 70);
          tong += nang;
          px += (cx + qx * c) * nang;
          pz += (cz + qz * s) * nang;
        });
        const o = (k * (VAY.n + 1) + i) * 3, ly = lyVay(k, i);
        // Vải không giãn: đưa ra xa bao nhiêu thì gấu nhấc lên bấy nhiêu
        const dai = sau + 0.03, xaEo = Math.abs(pz / tong) - Math.abs(rz * s), ra = MathUtils.clamp(xaEo, 0, dai * 0.86);
        const X = px / tong + ly * c, Z = pz / tong - Math.sign(pz) * Math.max(xaEo - ra, 0) + ly * s;
        let Y = y < 0 ? -Math.min(Math.sqrt(dai * dai - ra * ra), sau) : y;
        // Cẳng chân hất ra sau thì vải nằm trên bắp chân, bàn chân thò ra dưới gấu
        if (k > 2 && Z < -0.1) for (const { goiChan: g, coChan: h } of chan) {
          const t = (Z - g.z) / Math.min(h.z - g.z, -0.05);
          if (t <= 0 || t >= 1.15) continue;
          const tren = tron(g.y, h.y, t) + 0.07, gan = 1 - MathUtils.smoothstep(Math.abs(X - tron(g.x, h.x, t)), 0.07, 0.17);
          if (tren > Y) Y = tron(Y, tren, gan);
        }
        luoi[o] = X;
        luoi[o + 1] = Y;
        luoi[o + 2] = Z;
      }
    });
    const cho = this.geometry.getAttribute('position');
    let so = 0;
    for (let k = VAY.vong.length - 1; k > 0; k--) for (let i = 0; i < VAY.n; i++) {
      for (const [kk, ii] of [[k, i], [k - 1, i], [k - 1, i + 1], [k, i], [k - 1, i + 1], [k, i + 1]] as const) {
        const o = (kk * (VAY.n + 1) + ii) * 3;
        cho.setXYZ(so++, luoi[o]!, luoi[o + 1]!, luoi[o + 2]!);
      }
    }
    cho.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }
}
