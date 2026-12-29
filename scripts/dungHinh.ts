import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshLambertMaterial, ShapeUtils, Vector2 } from 'three';

/** Gom nhiều mặt phẳng màu vào một lưới, để vẽ trong một lần. */
export class KhuonLuoi {
  private readonly viTri: number[] = [];
  private readonly phap: number[] = [];
  private readonly mau: number[] = [];

  tamGiac(a: readonly number[], b: readonly number[], c: readonly number[], phap: readonly number[], { r, g, b: xanh }: Color): void {
    // Mặt trước phải quay về phía pháp tuyến
    const [ux, uy, uz] = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!], [vx, vy, vz] = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
    const thuan = (uy * vz - uz * vy) * phap[0]! + (uz * vx - ux * vz) * phap[1]! + (ux * vy - uy * vx) * phap[2]! >= 0;
    for (const p of thuan ? [a, b, c] : [a, c, b]) {
      this.viTri.push(p[0]!, p[1]!, p[2]!);
      this.phap.push(phap[0]!, phap[1]!, phap[2]!);
      this.mau.push(r, g, xanh);
    }
  }

  tuGiac(a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[], phap: readonly number[], mau: Color): void {
    this.tamGiac(a, b, c, phap, mau);
    this.tamGiac(a, c, d, phap, mau);
  }

  /** Vùng nằm ngang, ngửa lên. */
  vung(ngoai: readonly Vector2[], y: number, mau: Color, lo: readonly (readonly Vector2[])[] = []): void {
    const diem = [ngoai, ...lo].flat();
    for (const [i, j, k] of ShapeUtils.triangulateShape([...ngoai], lo.map((l) => [...l])) as [number, number, number][]) {
      const [a, b, c] = [diem[i]!, diem[j]!, diem[k]!].map((p) => [p.x, y, p.y]) as [number[], number[], number[]];
      this.tamGiac(a, b, c, [0, 1, 0], mau);
    }
  }

  /** Dải rộng đều chạy theo một đường gấp khúc: đường đi, suối. */
  dai(diem: readonly Vector2[], rong: number, y: number, mau: Color): void {
    const huong = diem.slice(1).map((p, i) => p.clone().sub(diem[i]!).normalize());
    const mep = diem.map((p, i) => {
      const truoc = huong[Math.max(i - 1, 0)]!, sau = huong[Math.min(i, huong.length - 1)]!;
      const ngang = new Vector2(-truoc.y - sau.y, truoc.x + sau.x);
      if (ngang.lengthSq() < 1e-6) ngang.set(-sau.y, sau.x);
      ngang.normalize();
      // Ở khúc cua phải nới ra cho dải khỏi bị thắt lại
      return ngang.multiplyScalar(rong / 2 / Math.max(ngang.dot(new Vector2(-sau.y, sau.x)), 0.5));
    });
    for (let i = 0; i + 1 < diem.length; i++) {
      const [p, q, m, n] = [diem[i]!, diem[i + 1]!, mep[i]!, mep[i + 1]!];
      this.tuGiac([p.x + m.x, y, p.y + m.y], [q.x + n.x, y, q.y + n.y], [q.x - n.x, y, q.y - n.y], [p.x - m.x, y, p.y - m.y], [0, 1, 0], mau);
    }
  }

  /** `lop` lớn hơn thì nằm trên các mặt cùng độ cao có `lop` nhỏ hơn. */
  luoi(lop = 0): Mesh {
    const hinh = new BufferGeometry();
    hinh.setAttribute('position', new Float32BufferAttribute(this.viTri, 3));
    hinh.setAttribute('normal', new Float32BufferAttribute(this.phap, 3));
    hinh.setAttribute('color', new Float32BufferAttribute(this.mau, 3));
    return new Mesh(hinh, new MeshLambertMaterial({ vertexColors: true, polygonOffset: lop !== 0, polygonOffsetFactor: -lop, polygonOffsetUnits: -lop * 2 }));
  }
}

/** x, z, x, z… thành các điểm. */
export const thanhDiem = (so: readonly number[]): Vector2[] => Array.from({ length: so.length / 2 }, (_, i) => new Vector2(so[i * 2], so[i * 2 + 1]));
