// Rút đồ đạc trong model .glb của một cơ sở thành các khối hộp để va chạm.
// Chạy trong thư mục dự án:  bun congCu/taoVaCham.ts <file .glb> <file .ts ra> [tên đồ đạc] [độ cao sàn]
// Va chạm theo đúng hình từng món thì chính xác nhưng quá nặng (một phòng máy có hơn trăm nghìn tam giác).
// Lấy đồ được xếp lặp lại (instancing), và các node có tên khớp biểu thức [tên đồ đạc], đứng trên sàn cao [độ cao sàn] của model.
// Nhà cửa thì gắn Mesh Collider như thường.
import { Matrix4, Vector3 } from 'three';
import { docGlb } from './docGlb';

/** Cạnh ô lưới, và chênh lệch độ cao được coi là bằng nhau khi gộp ô (m). */
const [O, BAC] = [0.08, 0.12];
/** Món thấp hơn chừng này thì bước qua được, bỏ (bàn phím, chuột, nẹp cửa). */
const THAP = 0.05;
/** Mặt ghế, thanh ngang sát bên phần cao thì nâng lên chừng này: nhân vật bước được bậc 0,35 m và trườn thêm chừng 0,1 m, thấp hơn là đi bộ leo được lên bàn. */
const NANG = 0.6;
/** Vật treo cao hơn chừng này thì chừa khoảng trống bên dưới, còn lại lấp kín tới sàn. */
const TREO = 1;
/** Đã va chạm đúng hình trong scene: vỏ phòng, cây, kệ lớn... */
const BO_QUA = /Room_|Door_Wall|Entrance|Tree|Planter|Shelf|Bookcase|StoneBench|Stone_Table/;

const [vao, ra, tenDo, san = '0'] = process.argv.slice(2);
if (!vao || !ra) throw new Error('Cách dùng: bun congCu/taoVaCham.ts <file .glb> <file .ts ra>');

/** Phủ lưới ô vuông lên mặt sàn, mỗi ô nhớ vật ở đó thấp và cao tới đâu, rồi gộp ô kề nhau thành hộp. */
function thanhHop(tamGiac: readonly Float32Array[], nang: number): number[][] {
  const o = new Map<string, [thap: number, cao: number]>();
  const bien = [Infinity, Infinity, -Infinity, -Infinity];
  const [a, b, c, p] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  for (const tg of tamGiac) {
    for (let i = 0; i < tg.length; i += 9) {
      a.fromArray(tg, i); b.fromArray(tg, i + 3); c.fromArray(tg, i + 6);
      const n = Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / (O / 2)) || 1;
      for (let u = 0; u <= n; u++) for (let v = 0; u + v <= n; v++) {
        p.set(0, 0, 0).addScaledVector(a, u / n).addScaledVector(b, v / n).addScaledVector(c, 1 - (u + v) / n);
        [bien[0], bien[1], bien[2], bien[3]] = [Math.min(bien[0]!, p.x), Math.min(bien[1]!, p.z), Math.max(bien[2]!, p.x), Math.max(bien[3]!, p.z)];
        const khoa = `${Math.floor(p.x / O)},${Math.floor(p.z / O)}`;
        const cu = o.get(khoa);
        if (cu) [cu[0], cu[1]] = [Math.min(cu[0], p.y), Math.max(cu[1], p.y)];
        else o.set(khoa, [p.y, p.y]);
      }
    }
  }
  const cot = new Map<string, string>();
  const benCao = (khoa: string) => {
    const [x, z] = khoa.split(',').map(Number) as [number, number];
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) if ((o.get(`${x + i},${z + j}`)?.[1] ?? 0) >= nang * 0.85) return true;
    return false;
  };
  for (const [khoa, [thap, that]] of o) {
    const cao = that >= THAP && that < nang && benCao(khoa) ? nang : that;
    const day = thap < TREO ? Math.min(0, thap) : Math.floor(thap / BAC) * BAC;
    if (cao - day >= THAP) cot.set(khoa, `${day.toFixed(3)},${(Math.ceil(cao / BAC - 0.01) * BAC).toFixed(3)}`);
  }
  const hop: number[][] = [];
  const thuTu = [...cot.keys()].map((k) => k.split(',').map(Number) as [number, number]).sort((m, n) => m[1] - n[1] || m[0] - n[0]);
  for (const [x, z] of thuTu) {
    const kieu = cot.get(`${x},${z}`);
    if (!kieu) continue;
    let w = 1, d = 1;
    while (cot.get(`${x + w},${z}`) === kieu) w++;
    while (Array.from({ length: w }, (_, i) => cot.get(`${x + i},${z + d}`)).every((k) => k === kieu)) d++;
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) cot.delete(`${x + i},${z + j}`);
    const [day, cao] = kieu.split(',').map(Number) as [number, number];
    // Ô ngoài rìa có thể thò ra khỏi vật
    hop.push([Math.max(x * O, bien[0]!), day, Math.max(z * O, bien[1]!), Math.min((x + w) * O, bien[2]!), cao, Math.min((z + d) * O, bien[3]!)]);
  }
  return hop;
}

const lam = (v: number, so = 3) => Number(v.toFixed(so));
const mon: { ten: string; hop: number[]; cho: number[] }[] = [];
let tong = 0;
const nut = await docGlb(vao);
for (const { ten, tamGiac, cho, lap } of nut) {
  if (!lap || BO_QUA.test(ten)) continue;
  const nho = Math.min(...cho.map((m) => new Vector3().setFromMatrixScale(m).y));
  const hop = thanhHop(tamGiac, NANG / nho);
  if (hop.length) mon.push({ ten, hop: hop.flat().map((v) => lam(v)), cho: cho.flatMap((m) => m.elements.map((v) => lam(v, 4))) });
  console.log(ten.padEnd(48), `${hop.length} hộp x ${cho.length}`);
  tong += hop.length * cho.length;
}

if (tenDo) {
  const datSan = new Matrix4().makeTranslation(0, Number(san), 0), veSan = datSan.clone().invert(), p = new Vector3();
  const gop = nut.filter(({ ten }) => new RegExp(tenDo).test(ten)).flatMap(({ tamGiac, cho }) => cho.flatMap((m) => {
    const the = veSan.clone().multiply(m);
    return tamGiac.map((tg) => {
      const moi = new Float32Array(tg.length);
      for (let i = 0; i < tg.length; i += 3) p.fromArray(tg, i).applyMatrix4(the).toArray(moi, i);
      return moi;
    });
  }));
  const hop = thanhHop(gop, NANG);
  mon.push({ ten: 'gop', hop: hop.flat().map((v) => lam(v)), cho: datSan.elements.map((v) => lam(v, 4)) });
  tong += hop.length;
}

await Bun.write(ra, `// Sinh từ ${vao} bằng congCu/taoVaCham.ts, đừng sửa tay: đổi model thì chạy lại.
import type { MonDo } from './vaCham';

export const DO_DAC: readonly MonDo[] = [
${mon.map((m) => `  ${JSON.stringify(m)},`).join('\n')}
];
`);
console.log({ mon: mon.length, hop: tong, tamGiac: tong * 12, kB: Math.round((await Bun.file(ra).size) / 1024) });
