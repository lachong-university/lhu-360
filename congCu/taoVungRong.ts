// Tìm những khoảng rỗng trong model .glb của một cơ sở (tòa nhà chỉ có vỏ, phòng chưa dựng bên trong) để freecam không bay vào.
// Chạy trong thư mục dự án:  bun congCu/taoVungRong.ts <file .glb> <file .ts ra> [tên đồ đạc]
// Đồ đạc xếp lặp lại (instancing) thì tự nhận ra. Model gộp đồ đạc vào lưới chung thì cho biết tên node hoặc vật liệu
// của chúng bằng một biểu thức, ví dụ 'Chair|Desk'.
// Khi model có thêm phòng thì chạy lại: khoảng nào có đồ đạc hoặc thông ra ngoài thì được vào.
import { Vector3 } from 'three';
import { docGlb } from './docGlb';

/** Cạnh ô lưới (m). */
const O = 0.2;
/** Cửa và khóa cửa gắn vào cả phòng chưa dựng, nên không tính là đồ đạc trong phòng. */
const LA_CUA = /Door|Lock|Entrance/;
/** Khoảng kín nhỏ hơn chừng này m³ là khe hở trong tường, bỏ. */
const NHO_NHAT = 1.5;
/** Khoảng rỗng hở ra ngoài: cứ BUOC ô xét một điểm, là rỗng khi quá nửa số tia chạm mặt sau của tường. */
const [BUOC, IT_NHAT] = [3, 10];
/** Nới ra qua bề dày tường chừng này ô. */
const NOI = 3;
/** Hộp ít ô hơn chừng này thì bỏ: freecam giữ khoảng cách với các hộp quanh nó nên cũng không lọt vào. */
const VUN = 12;

const [vao, ra, tenDo] = process.argv.slice(2);
if (!vao || !ra) throw new Error('Cách dùng: bun congCu/taoVungRong.ts <file .glb> <file .ts ra>');
const nut = await docGlb(vao);

// ---- Mọi tam giác của model
const T: number[] = [];
const haiMat: boolean[] = [];
const goc = [Infinity, Infinity, Infinity], xa = [-Infinity, -Infinity, -Infinity];
const p = new Vector3();
for (const { tamGiac, cho, haiMat: hai } of nut) for (const m of cho) for (const [phan, tg] of tamGiac.entries()) for (let i = 0; i < tg.length; i += 3) {
  if (i % 9 === 0) haiMat.push(hai[phan]!);
  p.fromArray(tg, i).applyMatrix4(m).toArray().forEach((v, k) => { T.push(v); goc[k] = Math.min(goc[k]!, v); xa[k] = Math.max(xa[k]!, v); });
}
goc.forEach((v, k) => { goc[k] = Math.floor(v) - 1; });
const [X, Y, Z] = xa.map((v, k) => Math.ceil((v + 1 - goc[k]!) / O)) as [number, number, number];
const o = (x: number, y: number, z: number) => (y * Z + z) * X + x;
const toaDo = (i: number) => [i % X, Math.floor(i / (X * Z)), Math.floor(i / X) % Z] as const;
const giua = (x: number, y: number, z: number) => [x, y, z].map((v, k) => (v + 0.5) * O + goc[k]!) as [number, number, number];

// ---- Khoảng trống liền nhau, cách mọi mặt ít nhất một ô
const dac = new Uint8Array(X * Y * Z);
for (let t = 0; t < T.length; t += 9) {
  const canh = (a: number, b: number) => Math.hypot(T[t + a]! - T[t + b]!, T[t + a + 1]! - T[t + b + 1]!, T[t + a + 2]! - T[t + b + 2]!);
  const n = Math.ceil(Math.max(canh(0, 3), canh(3, 6), canh(6, 0)) / (O * 0.6)) || 1;
  for (let u = 0; u <= n; u++) for (let v = 0; u + v <= n; v++) {
    const [x, y, z] = [0, 1, 2].map((k) => Math.floor(((T[t + k]! * u + T[t + 3 + k]! * v + T[t + 6 + k]! * (n - u - v)) / n - goc[k]!) / O)) as [number, number, number];
    dac[o(x, y, z)] = 1;
  }
}
const KE = [1, -1, X, -X, X * Z, -X * Z];
const vung = new Int32Array(dac.length);
const NGOAI = 1;
const theTich = [0];
const hang = new Int32Array(dac.length);
const trong = (i: number) => {
  const [x, y, z] = toaDo(i);
  return x > 0 && y > 0 && z > 0 && x < X - 1 && y < Y - 1 && z < Z - 1 && !dac[i] && KE.every((d) => !dac[i + d]);
};
for (let s = o(1, Y - 2, 1), lan = 0; lan <= dac.length; s = lan++) { // góc trên cùng trước, nên vùng số 1 là bên ngoài
  if (s >= dac.length || vung[s] || !trong(s)) continue;
  const so = theTich.length;
  let den = 0;
  hang[den++] = s;
  vung[s] = so;
  for (let tu = 0; tu < den; tu++) for (const d of KE) {
    const j = hang[tu]! + d;
    if (!vung[j] && trong(j)) { vung[j] = so; hang[den++] = j; }
  }
  theTich.push(den * O ** 3);
}

// ---- Khoảng có đồ đạc là phòng thật
const doDac = theTich.map(() => 0);
for (const { ten, cho, lap } of nut) {
  if (!lap || LA_CUA.test(ten)) continue;
  for (const m of cho) {
    const [x, y, z] = p.setFromMatrixPosition(m).toArray().map((v, k) => Math.floor((v - goc[k]!) / O)) as [number, number, number];
    const dem = new Map<number, number>();
    // Từ trên mặt sàn một chút, kẻo tính nhầm cho phòng ở tầng dưới
    for (let i = -3; i <= 3; i++) for (let j = 2; j <= 8; j++) for (let k = -3; k <= 3; k++) {
      const v = vung[o(x + i, y + j, z + k)];
      if (v) dem.set(v, (dem.get(v) ?? 0) + 1);
    }
    const nhieu = [...dem].sort((a, b) => b[1] - a[1])[0];
    if (nhieu) doDac[nhieu[0]]!++;
  }
}
if (tenDo) {
  const laDo = new RegExp(tenDo);
  for (const { ten, cho, chat, tamGiac } of nut) tamGiac.forEach((tg, phan) => {
    if (!laDo.test(ten) && !laDo.test(chat[phan]!)) return;
    for (const m of cho) for (let i = 0; i < tg.length; i += 9) {
      // Khoảng trống ngay trên từng mặt của món đồ
      p.set(0, 0, 0);
      for (let k = 0; k < 9; k += 3) p.add(new Vector3().fromArray(tg, i + k));
      const [x, y, z] = p.divideScalar(3).applyMatrix4(m).toArray().map((v, k) => Math.floor((v - goc[k]!) / O)) as [number, number, number];
      for (const [a, b] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]] as const) for (let j = 1; j <= 5; j++) {
        const v = vung[o(x + a, y + j, z + b)];
        if (v) { doDac[v]!++; break; }
      }
    }
  });
}
const rong = new Uint8Array(dac.length);
const laRong = theTich.map((m3, so) => so > NGOAI && m3 >= NHO_NHAT && !doDac[so]);
for (let i = 0; i < rong.length; i++) if (laRong[vung[i]!]) rong[i] = 1;

// ---- Khoảng rỗng nhưng hở ra ngoài: bắn tia, đếm mặt sau
const S = 1;
const [GX, GY, GZ] = [X, Y, Z].map((n) => Math.ceil((n * O) / S)) as [number, number, number];
const ngan: number[][] = Array.from({ length: GX * GY * GZ }, () => []);
for (let t = 0; t < T.length; t += 9) {
  const tam = (k: number, chon: typeof Math.min, le: number) => Math.floor((chon(T[t + k]!, T[t + 3 + k]!, T[t + 6 + k]!) - goc[k]!) / S + le);
  for (let y = tam(1, Math.min, -1e-6); y <= tam(1, Math.max, 1e-6); y++) for (let z = tam(2, Math.min, -1e-6); z <= tam(2, Math.max, 1e-6); z++) {
    for (let x = tam(0, Math.min, -1e-6); x <= tam(0, Math.max, 1e-6); x++) ngan[(y * GZ + z) * GX + x]!.push(t);
  }
}
/** Mặt đầu tiên tia chạm: 1 là mặt trước, -1 là mặt sau, 0 là không chạm gì. */
function ban(tu: readonly number[], h: readonly number[]): number {
  const g = tu.map((v, k) => Math.floor((v - goc[k]!) / S));
  const toi = h.map((v, k) => (v ? ((g[k]! + (v > 0 ? 1 : 0)) * S + goc[k]! - tu[k]!) / v : Infinity));
  while (g[0]! >= 0 && g[1]! >= 0 && g[2]! >= 0 && g[0]! < GX && g[1]! < GY && g[2]! < GZ) {
    const k = toi[0]! < toi[1]! ? (toi[0]! < toi[2]! ? 0 : 2) : toi[1]! < toi[2]! ? 1 : 2;
    let gan = toi[k]! + 1e-6, mat = 0;
    for (const t of ngan[(g[1]! * GZ + g[2]!) * GX + g[0]!]!) {
      const ax = T[t]!, ay = T[t + 1]!, az = T[t + 2]!;
      const bx = T[t + 3]! - ax, by = T[t + 4]! - ay, bz = T[t + 5]! - az, cx = T[t + 6]! - ax, cy = T[t + 7]! - ay, cz = T[t + 8]! - az;
      const px = h[1]! * cz - h[2]! * cy, py = h[2]! * cx - h[0]! * cz, pz = h[0]! * cy - h[1]! * cx;
      const det = bx * px + by * py + bz * pz;
      if (Math.abs(det) < 1e-9) continue;
      const sx = tu[0]! - ax, sy = tu[1]! - ay, sz = tu[2]! - az;
      const u = (sx * px + sy * py + sz * pz) / det;
      if (u < 0 || u > 1) continue;
      const qx = sy * bz - sz * by, qy = sz * bx - sx * bz, qz = sx * by - sy * bx;
      const v = (h[0]! * qx + h[1]! * qy + h[2]! * qz) / det;
      if (v < 0 || u + v > 1) continue;
      const w = (cx * qx + cy * qy + cz * qz) / det;
      if (w > 1e-4 && w < gan) { gan = w; mat = haiMat[t / 9] ? 1 : Math.sign(det); }
    }
    if (mat) return mat;
    toi[k]! += S / Math.abs(h[k]!);
    g[k]! += Math.sign(h[k]!);
  }
  return 0;
}
/** Tia tỏa đều mọi hướng. */
const tia = (n: number) => Array.from({ length: n }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963;
  return [r * Math.cos(a), y, r * Math.sin(a)];
});
const [IT, NHIEU] = [tia(12), tia(42)];
const phanSau = (tu: readonly number[], h: readonly number[][]) => h.filter((v) => ban(tu, v) < 0).length / h.length;
const ho = new Set<number>();
// Mặt vẽ cả hai phía thì không tính là mặt sau, nên model toàn mặt như vậy khỏi phải dò
const doMatSau = haiMat.some((hai) => !hai);
for (let y = 1; doMatSau && y < Y; y += BUOC) for (let z = 1; z < Z; z += BUOC) for (let x = 1; x < X; x += BUOC) {
  const i = o(x, y, z), tu = giua(x, y, z);
  // Trong nhà thì trên đầu phải có gì đó
  if (vung[i] === NGOAI && ban(tu, [0, 1, 0]) && phanSau(tu, IT) > 0.25 && phanSau(tu, NHIEU) > 0.35) ho.add(i);
}
const cuoi: number[] = [];
for (const dau of ho) {
  const cum = [dau];
  ho.delete(dau);
  for (const i of cum) for (const d of KE) if (ho.delete(i + d * BUOC)) cum.push(i + d * BUOC);
  if (cum.length < IT_NHAT || cum.reduce((s, i) => s + phanSau(giua(...toaDo(i)), NHIEU), 0) / cum.length < 0.5) continue;
  cuoi.push(cum.length);
  for (const i of cum) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (!dac[i + o(a, b, c)]) rong[i + o(a, b, c)] = 1;
}

// ---- Nới qua tường, không lấn vào khoảng được đi
let bien = [...rong.keys()].filter((i) => rong[i]);
for (let n = 0; n < NOI; n++) {
  const moi: number[] = [];
  for (const i of bien) for (const d of KE) if (!rong[i + d] && !vung[i + d]) { rong[i + d] = 1; moi.push(i + d); }
  bien = moi;
}

// ---- Gộp ô thành hộp. Hộp được trùm lên tường, và lên ô đã gộp, miễn là không lấn vào khoảng đi được
const tong = rong.reduce((s, v) => s + v, 0) * O ** 3;
const DI_DUOC = 0, TUONG = 1, RONG = 2, DA_GOP = 3;
const loai = rong.map((v, i) => (v ? RONG : vung[i] ? DI_DUOC : TUONG));
const hop: number[] = [];
for (let i = 0; i < rong.length; i++) {
  if (loai[i] !== RONG) continue;
  const [x, y, z] = toaDo(i);
  let w = 1, d = 1, h = 1;
  const day = (n: number, xet: (k: number) => number) => {
    let moi = 0;
    for (let k = 0; k < n; k++) {
      const l = loai[xet(k)];
      if (l === DI_DUOC) return false;
      if (l === RONG) moi++;
    }
    return moi > n * 0.3;
  };
  while (loai[o(x + w, y, z)] === RONG) w++;
  while (day(w, (k) => o(x + k, y, z + d))) d++;
  while (day(w * d, (k) => o(x + (k % w), y + h, z + Math.floor(k / w)))) h++;
  for (let b = 0; b < h; b++) for (let c = 0; c < d; c++) loai.fill(DA_GOP, o(x, y + b, z + c), o(x, y + b, z + c) + w);
  if (w * d * h < VUN) continue;
  hop.push(...[x, y, z, x + w, y + h, z + d].map((v, k) => Math.round((v * O + goc[k % 3]!) * 10)));
}

await Bun.write(ra, `// Sinh tự động từ ${vao} bằng congCu/taoVungRong.ts, đừng sửa tay.
/** Những khoảng rỗng trong model. Mỗi hộp 6 số, góc thấp nhất rồi góc cao nhất, đơn vị 0,1 m, trong hệ tọa độ của model. */
export const HOP_RONG: readonly number[] = ${JSON.stringify(hop)};
`);
console.log({ khoangKin: laRong.filter(Boolean).length, coDoDac: doDac.slice(NGOAI + 1).filter(Boolean).length, hoRaNgoai: cuoi, m3: Math.round(tong), hop: hop.length / 6, kB: Math.round(Bun.file(ra).size / 1024) });
