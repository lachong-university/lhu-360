// Tạo scripts/banDo.ts từ dữ liệu OpenStreetMap. Chạy trong thư mục dự án:
//   bun congCu/taoBanDo.ts <thư mục chứa dữ liệu tải về>
// Lần đầu tự tải về thư mục đó; xóa file trong đó để lấy dữ liệu mới.
import path from 'node:path';
import { CONG, DAT_MODEL, raScene } from '../scripts/datModel';

type Diem = [number, number];
interface PhanTu { type: string; id: number; tags?: Record<string, string>; geometry?: ({ lat: number; lon: number } | null)[]; members?: { role: string; geometry?: ({ lat: number; lon: number } | null)[] }[] }

const kho = process.argv[2];
if (!kho) throw new Error('Thiếu thư mục chứa dữ liệu: bun congCu/taoBanDo.ts <thư mục>');

// Gốc tọa độ ở giữa các cơ sở. 1 đơn vị = 1 m, x về đông, z về nam
const LAT = 10.9575, LON = 106.7955;
const KX = 111320 * Math.cos((LAT * Math.PI) / 180), KZ = 110574;
const BIEN = { x0: -2200, x1: 2100, z0: -1900, z1: 1900 };

const CO_SO: Record<string, number[]> = {
  cs1: [294557079], cs2: [978342190], cs3: [978353551, 978353552], cs4: [978353578],
  cs5: [978353565], cs6: [978353568], duoc: [978353555], lhbs: [978342176],
};

// Chỗ OpenStreetMap còn thiếu hoặc đã cũ, ước chừng bằng mắt khi so với ảnh vệ tinh. Tính từ tâm cơ sở, mét
/** Nhà của cơ sở: `bo` là thứ tự tòa không còn nữa, `them` là tòa còn thiếu (đứng trước các tòa kia), `muiTen` là chỗ mũi tên chỉ vào. */
const SUA_NHA: Record<string, { bo: number[]; them: Diem[][]; muiTen: Diem }> = {
  // Tòa chính hình chữ H của trường song ngữ
  lhbs: { bo: [5], muiTen: [-11, -11], them: [
    [[-72, -20], [50, -14.5], [49.5, -2], [-72, -9]], [[-68, 6.5], [41, 9], [41, 21.5], [-68, 21.5]],
    [[-38, -8], [-30, -8], [-30, 8], [-38, 8]], [[10, -6], [23, -6], [23, 9], [10, 9]],
  ] },
};
/** Suối cắt ngang đất của trường thì nắn cho chạy vòng ngoài hàng rào (tọa độ bản đồ): thay các điểm nằm giữa `tu` và `den`. */
const NAN_SUOI: { tu: Diem; den: Diem; diem: Diem[] }[] = [
  // Phía bắc cơ sở 2
  { tu: [737.2, 142], den: [796.6, 220.4], diem: [[724.0, 178.5], [721.5, 208.5], [722.5, 217.5], [726.5, 223.0], [735.5, 224.2], [769.5, 222.5], [782.5, 222.2]] },
];
/** Hẻm từ đường lớn vào cổng. */
const LOI_VAO: Record<string, { rong: number; diem: Diem[] }> = { cs6: { rong: 4, diem: [[36, -54], [10, -48.5]] } };
/** Nhà xưởng lớn quanh cơ sở 1 và 2 (tọa độ bản đồ): x, z, rộng, sâu, cao, góc. */
const NHA_XUONG: [number, number, number, number, number, number][] = [[762.5, 188.8, 56, 39, 8, 20], [898, 343, 50, 84, 9, -8]];
/** Bán đảo Bửu Long: chỗ nào không có nhà, đường thì là cây cối. */
const RUNG = { x0: -1350, x1: 1000, z0: -1100, z1: 650, moi: 75 };
/** Sân bay Biên Hòa: đất trống, không cây. */
const SAN_BAY = { x: 600, z: -1400 };

async function tai(ten: string, truyVan: string): Promise<PhanTu[]> {
  const file = path.join(kho!, ten);
  if (!(await Bun.file(file).exists())) {
    const tra = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST', headers: { 'User-Agent': 'map-research/1.0' }, body: new URLSearchParams({ data: truyVan }),
    });
    if (!tra.ok) throw new Error(`Overpass trả về ${tra.status}, thử lại sau`);
    await Bun.write(file, await tra.text());
  }
  return (await Bun.file(file).json()).elements;
}
const [khuVuc, song] = await Promise.all([
  tai('khuVuc.json', '[out:json][timeout:90][bbox:10.940,106.775,10.975,106.815];(way[building];way[highway];way[waterway];way[natural];way[landuse];way[leisure];way[amenity];);out geom tags;'),
  tai('song.json', '[out:json][timeout:90];rel(id:13482660,13922577);out geom;'),
]);

const doi = (g: PhanTu['geometry']): Diem[] => (g ?? []).flatMap((p) => (p ? [[(p.lon - LON) * KX, -(p.lat - LAT) * KZ] as Diem] : []));
const giong = (a: Diem, b: Diem) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5;
const mo = (p: Diem[]) => (p.length > 1 && giong(p[0]!, p.at(-1)!) ? p.slice(0, -1) : p);
const dienTich = (p: Diem[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
const trong = (x: number, z: number, p: Diem[]) => {
  let kq = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i]!, b = p[j]!;
    if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) kq = !kq;
  }
  return kq;
};

// Ngẫu nhiên cố định: chạy lại ra đúng bản đồ cũ
let hat = 20031;
const nn = () => { hat = (hat + 0x6d2b79f5) | 0; let t = Math.imul(hat ^ (hat >>> 15), 1 | hat); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const khoang = (a: number, b: number) => a + (b - a) * nn();

/** Bỏ bớt điểm lệch dưới `saiSo` mét. */
function gian(p: Diem[], saiSo: number): Diem[] {
  if (p.length < 3) return p;
  const [a, b] = [p[0]!, p.at(-1)!];
  let xa = 0, tai = 0;
  const dai = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let i = 1; i < p.length - 1; i++) {
    const q = p[i]!;
    const d = dai < 1e-6 ? Math.hypot(q[0] - a[0], q[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / dai;
    if (d > xa) { xa = d; tai = i; }
  }
  return xa > saiSo ? [...gian(p.slice(0, tai + 1), saiSo).slice(0, -1), ...gian(p.slice(tai), saiSo)] : [a, b];
}

/** Bờ nước: kỹ trong bản đồ, sơ sài ở xa. Không cắt theo khung, vì cạnh trùng nhau làm hỏng việc chia tam giác. */
function bo(p: Diem[], saiSo = 1.5): Diem[] {
  const xa = (q: Diem) => q[0] < BIEN.x0 - 600 || q[0] > BIEN.x1 + 600 || q[1] < BIEN.z0 - 600 || q[1] > BIEN.z1 + 600;
  const khuc: Diem[][] = [];
  for (const q of gian(p, saiSo)) if (khuc.length && xa(khuc.at(-1)![0]!) === xa(q)) khuc.at(-1)!.push(q); else khuc.push([q]);
  return khuc.flatMap((k) => (xa(k[0]!) ? gian(k, 12) : k));
}

/** Nối các đoạn bờ sông thành vòng kín. */
function noi(doan: Diem[][]): Diem[][] {
  const con = doan.filter((d) => d.length > 1);
  const vong: Diem[][] = [];
  while (con.length) {
    let v = con.shift()!;
    while (!giong(v[0]!, v.at(-1)!)) {
      const i = con.findIndex((d) => giong(d[0]!, v.at(-1)!) || giong(d.at(-1)!, v.at(-1)!));
      if (i < 0) break;
      const d = con.splice(i, 1)[0]!;
      v = [...v, ...(giong(d[0]!, v.at(-1)!) ? d : d.toReversed()).slice(1)];
    }
    vong.push(mo(v));
  }
  return vong;
}

// Lưới 1 m: ô nào đã có gì
const RONG = BIEN.x1 - BIEN.x0, CAO = BIEN.z1 - BIEN.z0;
const luoi = new Uint8Array(RONG * CAO);
const NUOC = 1, DUONG = 2, DAT = 3, NHA = 4, CAY = 5;
const o = (x: number, z: number) => {
  const i = Math.floor(x - BIEN.x0), j = Math.floor(z - BIEN.z0);
  return i < 0 || j < 0 || i >= RONG || j >= CAO ? 255 : luoi[j * RONG + i]!;
};
const danh = (x: number, z: number, gt: number) => {
  const i = Math.floor(x - BIEN.x0), j = Math.floor(z - BIEN.z0);
  if (i >= 0 && j >= 0 && i < RONG && j < CAO) luoi[j * RONG + i] = gt;
};
function toVung(p: Diem[], gt: number, chiOTrong = false) {
  const zs = p.map((q) => q[1]);
  for (let z = Math.max(Math.floor(Math.min(...zs)), BIEN.z0); z <= Math.min(Math.max(...zs), BIEN.z1 - 1); z++) {
    const cat: number[] = [];
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const a = p[i]!, b = p[j]!, y = z + 0.5;
      if ((a[1] > y) !== (b[1] > y)) cat.push(((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]);
    }
    cat.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cat.length; i += 2) for (let x = Math.max(cat[i]!, BIEN.x0); x < Math.min(cat[i + 1]!, BIEN.x1); x++) if (!chiOTrong || o(x, z) === 0) danh(x, z, gt);
  }
}
/** Đi dọc một đường, gọi `lam` sau mỗi `buoc` mét. */
function doc(p: Diem[], buoc: number, lam: (x: number, z: number, dx: number, dz: number) => number | void) {
  let cho = 0;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1]!, b = p[i]!, dai = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (dai < 1e-6) continue;
    const dx = (b[0] - a[0]) / dai, dz = (b[1] - a[1]) / dai;
    let s = cho;
    for (; s < dai; ) s += lam(a[0] + dx * s, a[1] + dz * s, dx, dz) ?? buoc;
    cho = s - dai;
  }
}
const toDuong = (p: Diem[], nua: number, gt: number) => doc(p, 0.8, (x, z, dx, dz) => { for (let s = -nua; s <= nua; s += 0.8) danh(x - dz * s, z + dx * s, gt); });

interface Hop { x: number; z: number; w: number; d: number; h: number; goc: number }
/** Mọi ô của hộp (thêm `le` mét) thỏa điều kiện? */
function moiO({ x, z, w, d, goc }: Hop, le: number, lam: (x: number, z: number) => boolean | void): boolean {
  const c = Math.cos(goc), s = Math.sin(goc);
  for (let u = -w / 2 - le; u <= w / 2 + le; u += 0.9) for (let v = -d / 2 - le; v <= d / 2 + le; v += 0.9) if (lam(x + u * c + v * s, z - u * s + v * c) === false) return false;
  return true;
}
const datHop = (ds: Hop[], hop: Hop, le: number, gt: number) => {
  if (!moiO(hop, le, (x, z) => o(x, z) === 0)) return false;
  moiO(hop, 0, (x, z) => danh(x, z, gt));
  ds.push(hop);
  return true;
};
/** Hộp nhỏ nhất bao quanh một nhà. */
function hopBao(p: Diem[]): Omit<Hop, 'h'> {
  let tot: Omit<Hop, 'h'> | null = null;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length]!;
    const goc = -Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(goc), s = Math.sin(goc);
    const us = p.map(([x, z]) => x * c - z * s), vs = p.map(([x, z]) => x * s + z * c);
    const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
    const u = (u0 + u1) / 2, v = (v0 + v1) / 2;
    if (!tot || (u1 - u0) * (v1 - v0) < tot.w * tot.d) tot = { x: u * c + v * s, z: -u * s + v * c, w: u1 - u0, d: v1 - v0, goc };
  });
  return tot!;
}

// --- Nước
const vungNuoc: { ngoai: Diem[]; dao: Diem[][] }[] = [];
for (const r of song) {
  const nhom = (vai: string) => noi((r.members ?? []).filter((m) => m.role === vai).map((m) => doi(m.geometry))).map((v) => bo(v)).filter((v) => v.length > 2);
  const dao = nhom('inner');
  for (const ngoai of nhom('outer')) vungNuoc.push({ ngoai, dao: dao.filter((d) => dienTich(d) > 60 && trong(d[0]![0], d[0]![1], ngoai)) });
}
for (const e of khuVuc) if (e.tags?.natural === 'water') {
  const ngoai = bo(mo(doi(e.geometry)), 0.5);
  if (ngoai.length > 2 && dienTich(ngoai) > 80) vungNuoc.push({ ngoai, dao: [] });
}
for (const { ngoai, dao } of vungNuoc) { toVung(ngoai, NUOC); for (const d of dao) toVung(d, 0); }

const BE_RONG: Record<string, number> = { primary: 14, primary_link: 8, secondary: 11, tertiary: 9, unclassified: 6, residential: 5, service: 4, pedestrian: 5, track: 3 };
const suoi: { rong: number; diem: Diem[] }[] = [];
const duong: { rong: number; cau: boolean; loai: string; diem: Diem[] }[] = [];
const venSong: Diem[][] = [];
/** Phần của một đường nằm trong bản đồ. */
const trongBien = (p: Diem[]): Diem[][] => {
  const kq: Diem[][] = [[]];
  for (const q of p) if (q[0] > BIEN.x0 && q[0] < BIEN.x1 && q[1] > BIEN.z0 && q[1] < BIEN.z1) kq.at(-1)!.push(q); else if (kq.at(-1)!.length) kq.push([]);
  return kq.filter((d) => d.length > 1);
};
for (const e of khuVuc) {
  const { highway, waterway, bridge } = e.tags ?? {};
  if (waterway === 'stream') for (const d of trongBien(doi(e.geometry))) suoi.push({ rong: 7, diem: gian(d, 1) });
  const rong = BE_RONG[highway ?? ''];
  if (rong) for (const d of trongBien(doi(e.geometry))) duong.push({ rong, cau: !!bridge && bridge !== 'no', loai: highway!, diem: gian(d, 0.4) });
  if (highway && e.tags?.name === 'Đường Ven Sông Đồng Nai') venSong.push(...trongBien(doi(e.geometry)));
}
for (const { tu, den, diem } of NAN_SUOI) for (const s of suoi) {
  const tai = (p: Diem) => s.diem.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1);
  const [a, b] = [tai(tu), tai(den)];
  if (a >= 0 && b > a) s.diem.splice(a + 1, b - a - 1, ...diem);
}
for (const s of suoi) toDuong(s.diem, s.rong / 2 + 1, NUOC);
for (const d of duong) toDuong(d.diem, d.rong / 2 + 1, DUONG);

// Chỗ trống có thật: bãi cỏ, sân, công viên. Có cây, không có nhà
const xanh = khuVuc.filter((e) => /^(grass|religious|military)$/.test(e.tags?.landuse ?? '') || /^(park|pitch)$/.test(e.tags?.leisure ?? '')).map((e) => mo(doi(e.geometry))).filter((p) => p.length > 2);

// --- Cơ sở
const nhaOsm = khuVuc.filter((e) => e.tags?.building).map((e) => ({ id: e.id, p: mo(doi(e.geometry)) })).filter(({ p }) => p.length > 2);
const giua = (p: Diem[]): Diem => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
const cuaTruong = new Set<number>();
const lam1 = (p: Diem[]) => p.map(([x, z]) => [+x.toFixed(1), +z.toFixed(1)] as Diem);
const coSo: Record<string, unknown> = {};
const cachDoan = (x: number, z: number, p: Diem[]) => Math.min(...p.map((a, i) => {
  const b = p[(i + 1) % p.length]!, dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);
}));
for (const [ma, ids] of Object.entries(CO_SO)) {
  const ranh = ids.map((id) => mo(doi(khuVuc.find((e) => e.id === id)!.geometry)));
  const nha = nhaOsm.filter(({ p }) => { const [x, z] = giua(p); return ranh.some((r) => trong(x, z, r)); }).sort((a, b) => dienTich(b.p) - dienTich(a.p));
  if (!nha.length) throw new Error(`Không thấy nhà nào trong ${ma}`);
  for (const { id } of nha) cuaTruong.add(id);
  const hop = hopBao(nha[0]!.p);
  // Chỗ đứng: trong sân, thoáng nhất
  let dung: Diem = [hop.x, hop.z], thoang = -1;
  const het = ranh.flat();
  for (let x = Math.min(...het.map((q) => q[0])); x < Math.max(...het.map((q) => q[0])); x += 2) for (let z = Math.min(...het.map((q) => q[1])); z < Math.max(...het.map((q) => q[1])); z += 2) {
    if (!ranh.some((r) => trong(x, z, r)) || nha.some(({ p }) => trong(x, z, p))) continue;
    const c = Math.min(cachDoan(x, z, ranh.find((r) => trong(x, z, r))!) + 3, ...nha.map(({ p }) => cachDoan(x, z, p)));
    if (c > thoang) { thoang = c; dung = [x, z]; }
  }
  const tam = giua(het);
  // Mũi tên: chỗ dày nhất của tòa lớn nhất, vì giữa nhà chữ U là sân
  let chi: Diem = [hop.x, hop.z], day = -1;
  const lon = nha[0]!.p;
  for (let x = Math.min(...lon.map((q) => q[0])); x < Math.max(...lon.map((q) => q[0])); x++) for (let z = Math.min(...lon.map((q) => q[1])); z < Math.max(...lon.map((q) => q[1])); z++) {
    const c = trong(x, z, lon) ? cachDoan(x, z, lon) : -1;
    if (c > day) { day = c; chi = [x, z]; }
  }
  coSo[ma] = { tam: lam1([tam])[0], muiTen: lam1([chi])[0], dung: lam1([dung])[0], ranh: ranh.map(lam1), nha: nha.map(({ p }) => lam1(gian([...p, p[0]!], 0.3).slice(0, -1))) };
  for (const r of ranh) { toVung(r, DAT); toDuong([...r, r[0]!], 4, DAT); }
}

// --- Nhà dân: nhà có thật trước, rồi lấp dọc các đường
const nhaDan: Hop[] = [];
for (const { id, p } of nhaOsm) if (!cuaTruong.has(id)) {
  const hop = hopBao(p), [x, z] = [hop.x, hop.z];
  if (hop.w < 2 || hop.d < 2 || x < BIEN.x0 || x > BIEN.x1 || z < BIEN.z0 || z > BIEN.z1 || o(x, z) === DAT || o(x, z) === NUOC) continue;
  const nho = hop.w * hop.d < 500;
  nhaDan.push({ ...hop, h: nho ? khoang(3.5, 11) : khoang(6, 11) });
  moiO({ ...hop, h: 0 }, 0.5, (u, v) => { if (o(u, v) === 0) danh(u, v, NHA); });
}
const thucTe = nhaDan.length;
const cay: Hop[] = [];
for (const d of duong) if (d.loai === 'primary' && !d.cau) doc(d.diem, 9, (x, z, dx, dz) => {
  for (const ben of [-1, 1]) {
    const r = d.rong / 2 + 3.2;
    datHop(cay, { x: x - dz * r * ben, z: z + dx * r * ben, w: khoang(3, 4.2), d: khoang(3, 4.2), h: khoang(5, 8), goc: nn() }, 0, CAY);
  }
});
for (const p of xanh) for (let i = 0; i < dienTich(p) / 260; i++) {
  const g = p[Math.floor(nn() * p.length)]!, h = p[Math.floor(nn() * p.length)]!, t = nn();
  datHop(cay, { x: g[0] + (h[0] - g[0]) * t, z: g[1] + (h[1] - g[1]) * t, w: khoang(3, 6), d: khoang(3, 6), h: khoang(4, 9), goc: nn() * 3 }, 0.5, CAY);
}
for (const p of xanh) toVung(p, DAT, true);
for (const d of duong) if (!d.cau && d.loai !== 'track') for (const ben of [-1, 1]) for (const hang of [0, 1]) doc(d.diem, 1, (x, z, dx, dz) => {
  const w = khoang(6, 12), sau = khoang(10, 17);
  if (nn() < 0.1 + hang * 0.12) return w;
  const r = (d.rong / 2 + (d.loai === 'primary' ? 7 : 2) + sau / 2 + hang * 18 + khoang(0, 1.5)) * ben;
  const hop = { x: x + dx * (w / 2) - dz * r, z: z + dz * (w / 2) + dx * r, w, d: sau, h: nn() < 0.75 ? khoang(3.2, 6) : khoang(7, 13), goc: -Math.atan2(dz, dx) };
  return datHop(nhaDan, hop, 0.3, NHA) ? w + khoang(0.3, 1.5) : 3;
});

// --- Cây: lấp chỗ còn trống, mọc thành cụm
const nhieu = (x: number, z: number) => Math.sin(x * 0.011 + 1.3) * Math.cos(z * 0.013 - 0.4) + 0.5 * Math.sin(x * 0.031 - z * 0.027);
for (let i = 0; i < 90000 && cay.length < 9000; i++) {
  const x = khoang(BIEN.x0, BIEN.x1), z = khoang(BIEN.z0, BIEN.z1);
  if (nhieu(x, z) + khoang(-0.7, 0.7) < 0) continue;
  datHop(cay, { x, z, w: khoang(3, 8), d: khoang(3, 8), h: khoang(4, 10), goc: nn() * 3 }, 0.5, CAY);
}

// --- Cơ sở đã có model: phần đất theo model, và bỏ nhà, cây, đường lấn vào đó hoặc nhà chắn trước cổng.
// Làm sau cùng để mọi thứ khác trên bản đồ giữ nguyên chỗ
type DatRa = { tam: Diem; muiTen: Diem; dung: Diem; ranh: Diem[][]; nha: Diem[][] };
const TRUOC_CONG = 7;
const vuong: ((x: number, z: number) => boolean)[] = [];
const datModel: Diem[][] = [];
for (const [ma, model] of Object.entries(DAT_MODEL)) {
  const { tam = model.tam as Diem | undefined } = (coSo[ma] ?? {}) as Partial<DatRa>;
  if (!tam) throw new Error(`${ma} không có trên OpenStreetMap, cần khai tam trong datModel.ts`);
  const doiRa = (p: readonly (readonly [number, number])[]) => p.map((q): Diem => { const [x, z] = raScene(model, q); return [x + tam[0], z + tam[1]]; });
  if (!model.nen) continue;
  const nen = doiRa(model.nen), nha = model.toa.map(({ diem }) => lam1(doiRa(diem)));
  datModel.push(nen);
  vuong.push((x, z) => trong(x, z, nen) || cachDoan(x, z, nen) < 1);
  coSo[ma] = { muiTen: lam1([giua(nha[0]!)])[0], ...(coSo[ma] as object), tam, ranh: [lam1(nen)], nha };
}
for (const [ma, [x, z]] of Object.entries(CONG)) {
  const { tam } = coSo[ma] as DatRa, cho: Diem = [x + tam[0], z + tam[1]];
  Object.assign(coSo[ma] as DatRa, { dung: lam1([cho])[0] });
  vuong.push((u, v) => Math.hypot(u - cho[0], v - cho[1]) < TRUOC_CONG);
}
for (const [ma, { bo: cu, them, muiTen }] of Object.entries(SUA_NHA)) {
  const cs = coSo[ma] as DatRa, ra = ([x, z]: Diem): Diem => [x + cs.tam[0], z + cs.tam[1]];
  Object.assign(cs, { muiTen: lam1([ra(muiTen)])[0], nha: [...them.map((p) => lam1(p.map(ra))), ...cs.nha.filter((_, i) => !cu.includes(i))] });
}
for (const [ma, { rong, diem }] of Object.entries(LOI_VAO)) {
  const { tam } = coSo[ma] as DatRa, loi = diem.map(([x, z]): Diem => [x + tam[0], z + tam[1]]);
  duong.push({ rong, cau: false, loai: 'service', diem: loi });
  vuong.push((x, z) => cachDoan(x, z, loi) < rong / 2 + 0.5);
}
const xuong = NHA_XUONG.map(([x, z, w, d, h, goc]): Hop => ({ x, z, w, d, h, goc: (goc * Math.PI) / 180 }));
for (const { x, z, w, d, goc } of xuong) {
  const c = Math.cos(goc), t = Math.sin(goc);
  vuong.push((u, v) => Math.abs((u - x) * c - (v - z) * t) < w / 2 + 1 && Math.abs((u - x) * t + (v - z) * c) < d / 2 + 1);
}
/** Nhà nằm giữa đường ven sông và sông: ngoài đó chỉ có bờ kè. */
const ngoaiKe = ({ x, z }: Hop) => venSong.some((p) => {
  let gan: Diem = p[0]!, cach = Infinity;
  doc(p, 2, (u, v) => { const c = Math.hypot(u - x, v - z); if (c < cach) { cach = c; gan = [u, v]; } });
  if (cach > 45) return false;
  for (let s = 0; s <= 45; s += 2) if (o(x + ((x - gan[0]) / cach) * s, z + ((z - gan[1]) / cach) * s) === NUOC) return true;
  return false;
});
for (let i = 0; i < ((RUNG.x1 - RUNG.x0) * (RUNG.z1 - RUNG.z0)) / RUNG.moi; i++) {
  datHop(cay, { x: khoang(RUNG.x0, RUNG.x1), z: khoang(RUNG.z0, RUNG.z1), w: khoang(4, 9), d: khoang(4, 9), h: khoang(4, 10), goc: nn() * 3 }, 0.8, CAY);
}
const conLai = (ds: Hop[]) => ds.filter((h) => moiO(h, 0, (x, z) => !vuong.some((v) => v(x, z))));
const [nhaCon, cayCon] = [
  [...conLai(nhaDan).filter((h) => !ngoaiKe(h)), ...xuong],
  conLai(cay).filter(({ x, z }) => x < SAN_BAY.x || z > SAN_BAY.z),
];

/** Những khúc của một đường nằm ngoài phần đất đó. */
const ngoaiDat = (p: Diem[]): Diem[][] => datModel.reduce<Diem[][]>((khuc, dat) => khuc.flatMap((k) => {
  const ra: Diem[][] = [];
  let doan: Diem[] = [];
  for (let i = 1; i < k.length; i++) {
    const [a, b] = [k[i - 1]!, k[i]!], [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const cat = dat.flatMap((c, j) => {
      const d = dat[(j + 1) % dat.length]!, [ex, ez] = [d[0] - c[0], d[1] - c[1]], det = dx * ez - dz * ex;
      const [t, u] = [((c[0] - a[0]) * ez - (c[1] - a[1]) * ex) / det, ((c[0] - a[0]) * dz - (c[1] - a[1]) * dx) / det];
      return t > 0 && t < 1 && u >= 0 && u <= 1 ? [t] : [];
    });
    const moc = [0, ...cat.sort((x, y) => x - y), 1].map((t): Diem => [a[0] + dx * t, a[1] + dz * t]);
    for (let j = 1; j < moc.length; j++) {
      const [u, v] = [moc[j - 1]!, moc[j]!];
      if (!trong((u[0] + v[0]) / 2, (u[1] + v[1]) / 2, dat)) { if (!doan.length) doan.push(u); doan.push(v); }
      else if (doan.length) { ra.push(doan); doan = []; }
    }
  }
  if (doan.length) ra.push(doan);
  return ra;
}), [p]);
const duongCon = duong.flatMap((d) => (d.cau ? [d] : ngoaiDat(d.diem).map((diem) => ({ ...d, diem }))));

// --- Ghi file. Hộp: x, z, rộng, sâu, cao tính bằng dm và góc tính bằng độ
const dm = (v: number) => Math.round(v * 10);
const hopSo = (ds: Hop[]) => `[${ds.flatMap((h) => [dm(h.x), dm(h.z), dm(h.w), dm(h.d), dm(h.h), Math.round((h.goc * 180) / Math.PI)]).join(',')}]`;
const phang = (p: Diem[]) => p.flat().map((v) => +v.toFixed(1));
const ra = `// File tự sinh bởi congCu/taoBanDo.ts, đừng sửa tay.
// Dữ liệu bản đồ © OpenStreetMap contributors (giấy phép ODbL). Phần nhà và cây lấp chỗ trống là ngẫu nhiên.
// 1 đơn vị = 1 m, x về đông, z về nam.
export type Diem = readonly [number, number];
export interface DatCoSo {
  readonly tam: Diem;
  /** Trên mái tòa nhà lớn nhất: chỗ mũi tên chỉ vào. */
  readonly muiTen: Diem;
  /** Trước cổng: chỗ nhân vật đứng khi tới cơ sở. */
  readonly dung: Diem;
  /** Ranh giới trên bản đồ, hoặc phần đất của model. */
  readonly ranh: readonly (readonly Diem[])[];
  /** Mặt bằng các tòa nhà, lớn trước. */
  readonly nha: readonly (readonly Diem[])[];
}
export const BIEN = ${JSON.stringify(BIEN)} as const;
export const DAT_CO_SO: Readonly<Record<string, DatCoSo>> = ${JSON.stringify(coSo)};
/** Điểm viết liền x, z, x, z… */
export const NUOC: readonly { readonly ngoai: readonly number[]; readonly dao: readonly (readonly number[])[] }[] = ${JSON.stringify(vungNuoc.map((v) => ({ ngoai: phang(v.ngoai), dao: v.dao.map(phang) })))};
export const SUOI: readonly { readonly rong: number; readonly diem: readonly number[] }[] = ${JSON.stringify(suoi.map((s) => ({ rong: s.rong, diem: phang(s.diem) })))};
export const DUONG: readonly { readonly rong: number; readonly cau: boolean; readonly diem: readonly number[] }[] = ${JSON.stringify(duongCon.map((d) => ({ rong: d.rong, cau: d.cau, diem: phang(d.diem) })))};
/** Mỗi hộp 6 số: x, z, rộng, sâu, cao (dm) và góc (độ). */
export const NHA_DAN: readonly number[] = ${hopSo(nhaCon)};
export const CAY: readonly number[] = ${hopSo(cayCon)};
`;
await Bun.write('scripts/banDo.ts', ra);
console.log({ nhaThat: thucTe, nhaDan: nhaCon.length, cay: cayCon.length, boVuongCoSo: nhaDan.length - nhaCon.length + cay.length - cayCon.length, duong: duongCon.length, vungNuoc: vungNuoc.length, kB: Math.round(ra.length / 1024) });
for (const [ma, c] of Object.entries(coSo)) console.log(ma, JSON.stringify({ ...(c as object), ranh: undefined, nha: (c as { nha: Diem[][] }).nha.map((p) => Math.round(dienTich(p))) }));
