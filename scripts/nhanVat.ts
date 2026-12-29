// Hai nhân vật low poly mặc áo thun Lạc Hồng, dựng bằng mã. Đứng ở gốc, nhìn về +Z, tay trái ở +X, đơn vị mét.
// Mỗi khớp là một Group mang tên riêng; các clip trong hoatHinh.ts xoay khớp, Animator của kit chọn và pha các clip.
import { BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, FrontSide, Group, Mesh, MeshLambertMaterial, SRGBColorSpace, Vector3, type Material, type Object3D } from 'three';
import { ChanVay, VAY, diemVay } from './chanVay';
import { hoatHinh } from './hoatHinh';

export const GIOI = ['nam', 'nu'] as const;
export type Gioi = (typeof GIOI)[number];

const MAU_NGUOI = {
  xanh: '#2450b8', trang: '#f3f5f9', vang: '#ecb731', den: '#202228', denNhat: '#2c2f37', da: '#eebf9b', moi: '#c9786c', toc: '#231c1a', tocNu: '#33231d',
  thatLung: '#111215', khoa: '#b9bdc4', giayNam: '#15161a', giayNu: '#f1f1ee', de: '#c9cbd0', mat: '#1d1816',
} as const;
type Mau = keyof typeof MAU_NGUOI;

/** Kích thước xương. Đùi, cẳng, cổ chân theo tỉ lệ của Mixamo thì bàn chân trong các động tác mới chạm đúng mặt đất. */
export interface Xuong {
  /** Khớp háng cao bao nhiêu khi đứng thẳng, và cách giữa người. */
  readonly hang: number;
  readonly rongHang: number;
  readonly dui: number;
  readonly cang: number;
  /** Cổ chân cao hơn đế giày. */
  readonly coChan: number;
}
export const XUONG: Readonly<Record<Gioi, Xuong>> = {
  nam: { hang: 0.92, rongHang: 0.092, dui: 0.418, cang: 0.42, coChan: 0.082 },
  nu: { hang: 0.9, rongHang: 0.078, dui: 0.409, cang: 0.411, coChan: 0.08 },
};

/** Một vòng của thân ống: cao, nửa rộng, nửa dày, màu của khúc từ đây lên vòng kế, rồi độ dời ra trước và sang bên. */
type Vong = readonly [y: number, rx: number, rz: number, mau: Mau, z?: number, x?: number];

/** Gom các mặt phẳng màu, mỗi mặt một pháp tuyến cho ra vẻ low poly. */
class Khoi {
  private readonly diem: number[] = [];
  private readonly mau: number[] = [];

  mat(mau: Mau, ...p: Vector3[]): this {
    const { r, g, b } = new Color(MAU_NGUOI[mau]);
    for (let i = 1; i + 1 < p.length; i++) for (const d of [p[0]!, p[i]!, p[i + 1]!]) {
      this.diem.push(d.x, d.y, d.z);
      this.mau.push(r, g, b);
    }
    return this;
  }

  /** Thân ống qua các vòng từ dưới lên. `mat` là các mặt được vẽ (0 ở bên trái, đếm qua phía trước), bỏ trống là vẽ hết và bịt hai đầu. */
  ong(vong: readonly Vong[], n = 10, mat?: readonly number[]): this {
    for (let k = 0; k + 1 < vong.length; k++) {
      const [duoi, tren] = [vong[k]!, vong[k + 1]!];
      for (const i of mat ?? Array.from({ length: n }, (_, j) => j)) this.mat(duoi[3], diemVong(duoi, i, n), diemVong(tren, i, n), diemVong(tren, i + 1, n), diemVong(duoi, i + 1, n));
    }
    if (mat) return this;
    const nap = (v: Vong) => Array.from({ length: n }, (_, i) => diemVong(v, i, n));
    return this.mat(vong[0]![3], ...nap(vong[0]!)).mat(vong.at(-1)![3], ...nap(vong.at(-1)!).reverse());
  }

  hop(mau: Mau, x: number, y: number, z: number, rong: number, cao: number, day: number): this {
    const p = (i: number, j: number, k: number) => new Vector3(x + (i * rong) / 2, y + (j * cao) / 2, z + (k * day) / 2);
    this.mat(mau, p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)).mat(mau, p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1));
    this.mat(mau, p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1)).mat(mau, p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1));
    return this.mat(mau, p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)).mat(mau, p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1));
  }

  /** `haiMat`: vẽ cả mặt trong, cho tóc và váy là những tấm mỏng. */
  luoi(haiMat = false): Mesh {
    const hinh = new BufferGeometry();
    hinh.setAttribute('position', new Float32BufferAttribute(this.diem, 3));
    hinh.setAttribute('color', new Float32BufferAttribute(this.mau, 3));
    hinh.computeVertexNormals();
    return new Mesh(hinh, new MeshLambertMaterial({ vertexColors: true, side: haiMat ? DoubleSide : FrontSide }));
  }
}

/** Điểm thứ i trên một vòng: hình bầu dục hơi vuông, có một mặt phẳng quay thẳng ra trước. */
function diemVong([y, rx, rz, , z = 0, x = 0]: Vong, i: number, n: number): Vector3 {
  const goc = ((i - 0.5) / n) * Math.PI * 2, bo = (v: number) => Math.sign(v) * Math.abs(v) ** 0.8;
  return new Vector3(x + rx * bo(Math.cos(goc)), y, z + rz * bo(Math.sin(goc)));
}

function khop(ten: string, cho: readonly [number, number, number], ...con: Object3D[]): Group {
  const nhom = new Group();
  nhom.name = ten;
  nhom.position.set(...cho);
  if (con.length) nhom.add(...con);
  return nhom;
}

/** Chim Lạc Hồng và dòng chữ trên ngực áo, vẽ lại theo logo. Đứng ở gốc, nhìn về +Z. */
function logoNguc(rong: number): Mesh {
  const giay = document.createElement('canvas');
  [giay.width, giay.height] = [256, 160];
  const but = giay.getContext('2d')!;
  but.fillStyle = '#e0a722';
  // Tọa độ lấy từ logo 1080 × 613
  const chim = [[198, 300], [320, 262], [412, 236], [500, 207], [440, 180], [400, 170], [392, 140], [485, 111], [590, 178], [640, 150], [690, 80], [720, 65], [598, 118], [590, 80], [740, 34], [842, 4], [848, 22], [760, 48], [700, 185], [645, 230], [634, 325], [540, 356], [531, 327], [565, 263], [450, 312], [322, 386], [312, 367]];
  but.beginPath();
  for (const [x, y] of chim) but.lineTo((x! - 190) * 0.29 + 32, y! * 0.29 + 4);
  but.fill();
  but.fillStyle = '#1f4e9e';
  but.font = '800 21px system-ui, sans-serif';
  but.textAlign = 'center';
  but.fillText('LAC HONG UNIVERSITY', 128, 146, 250);
  const anh = new CanvasTexture(giay);
  anh.colorSpace = SRGBColorSpace;
  anh.anisotropy = 4;
  const [r, c] = [rong / 2, (rong / 2) * (160 / 256)], hinh = new BufferGeometry();
  hinh.setAttribute('position', new Float32BufferAttribute([-r, -c, 0, r, -c, 0, r, c, 0, -r, -c, 0, r, c, 0, -r, c, 0], 3));
  hinh.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
  hinh.computeVertexNormals();
  return new Mesh(hinh, new MeshLambertMaterial({ map: anh, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
}

/** Áo: dưới xanh, sọc vàng ngang ngực, trên trắng; nẹp cổ xanh ba nút, cổ áo xanh viền vàng, logo ngực trái. `goc` là độ cao của khớp thân. */
function ao(goc: number, vong: readonly Vong[], co: { y: number; rx: number; rz: number; cao: number; loe: number }, nep: number, rongLogo: number, yLogo: number): Object3D[] {
  const N = 12, ha = vong.map(([y, ...con]) => [y - goc, ...con] as unknown as Vong);
  const than = new Khoi().ong(ha, N);
  /** Mặt áo ở độ cao y: điểm giữa mặt thứ i và hướng của nó. */
  const matAo = (y: number, i: number) => {
    const k = Math.max(ha.findIndex((v) => v[0] > y) - 1, 0), [a, b] = [ha[k]!, ha[k + 1]!], t = (y - a[0]) / (b[0] - a[0]);
    const [p, q] = [i, i + 1].map((j) => diemVong(a, j, N).lerp(diemVong(b, j, N), t)) as [Vector3, Vector3];
    const len = diemVong(b, i, N).add(diemVong(b, i + 1, N)).sub(diemVong(a, i, N)).sub(diemVong(a, i + 1, N));
    return { diem: p.clone().add(q).multiplyScalar(0.5), huong: len.cross(q.clone().sub(p)).negate().normalize().multiplyScalar(-1) };
  };
  // Nẹp cổ bám theo mặt trước
  const TRUOC = N / 4, dinh = co.y - goc, day = nep - goc;
  const moc = [day, ...ha.map((v) => v[0]).filter((y) => y > day && y < dinh - 0.01), dinh - 0.005].map((y) => matAo(y, TRUOC).diem);
  for (let i = 0; i + 1 < moc.length; i++) {
    const [a, b] = [moc[i]!, moc[i + 1]!], r = 0.017, d = 0.006;
    const p = (v: Vector3, x: number, z = d) => new Vector3(x, v.y, v.z + z);
    than.mat('xanh', p(a, -r), p(a, r), p(b, r), p(b, -r)).mat('xanh', p(a, r), p(a, r, -d), p(b, r, -d), p(b, r)).mat('xanh', p(a, -r, -d), p(a, -r), p(b, -r), p(b, -r, -d));
    if (i === 0) than.mat('xanh', p(a, -r, -d), p(a, r, -d), p(a, r), p(a, -r));
  }
  for (const t of [0.16, 0.5, 0.84]) {
    const { diem } = matAo(day + (dinh - 0.03 - day) * t, TRUOC);
    than.hop('trang', 0, diem.y, diem.z + 0.008, 0.011, 0.011, 0.006);
  }
  // Cổ áo bẻ: vành loe hở ở mặt trước, mép dưới viền vàng. Vẽ hai mặt vì nhìn thấy cả bên trong
  const vanh = Array.from({ length: N - 1 }, (_, i) => (TRUOC + 1 + i) % N), { rx, rz, cao, loe } = co;
  const la: Vong[] = [[dinh - 0.012, rx + loe, rz + loe, 'vang'], [dinh - 0.004, rx + loe * 0.9, rz + loe * 0.9, 'xanh'], [dinh + cao, rx, rz, 'xanh']];
  than.ong(la, N, vanh);
  // Hai ve cổ phía trước
  for (const ben of [1, -1]) {
    const k = ben > 0 ? TRUOC : TRUOC + 1, [duoi, tren] = [diemVong(la[0]!, k, N), diemVong(la[2]!, k, N)];
    const nhon = new Vector3(ben * 0.034, dinh - 0.034, duoi.z + 0.01), giua = new Vector3(ben * 0.004, dinh + cao * 0.35, tren.z + 0.008);
    const mat = (mau: Mau, ...p: Vector3[]) => than.mat(mau, ...(ben > 0 ? p : p.reverse()));
    mat('xanh', giua, nhon, duoi, tren);
    const vien = new Vector3(0, -0.009, 0.001);
    mat('vang', nhon, nhon.clone().add(vien), duoi.clone().add(vien), duoi);
  }
  const logo = logoNguc(rongLogo), { diem, huong } = matAo(yLogo - goc, TRUOC - 1);
  logo.position.copy(diem).addScaledVector(huong, 0.004);
  logo.lookAt(diem.clone().add(huong));
  return [than.luoi(), logo];
}

/** Cánh tay từ khớp vai xuống: tay áo xanh viền vàng, rồi khuỷu, cẳng tay và bàn tay. */
function tay(ben: 'Trai' | 'Phai', cho: readonly [number, number, number], tren: number, duoi: number, day: number, tayAo: number): Group {
  const n = 8, vai = new Khoi().ong([
    [-tayAo - 0.02, day * 1.42, day * 1.5, 'vang'], [-tayAo, day * 1.44, day * 1.52, 'xanh'], [-tayAo * 0.45, day * 1.46, day * 1.56, 'xanh'],
    [-0.012, day * 1.32, day * 1.5, 'xanh'], [0.016, day * 0.98, day * 1.15, 'xanh'], [0.028, day * 0.4, day * 0.5, 'xanh'],
  ], n).ong([[-tren - 0.012, day * 0.86, day * 0.88, 'da'], [-tayAo, day, day * 1.05, 'da']], n);
  const canh = new Khoi().ong([
    [-duoi, day * 0.62, day * 0.7, 'da'], [-duoi * 0.35, day * 0.88, day * 0.95, 'da'], [0.015, day * 0.84, day * 0.88, 'da'],
  ], n);
  // Bàn tay dẹt, lòng quay vào người, ngón cái chìa ra trước
  const b = ben === 'Trai' ? 1 : -1, cao = day * 1.05;
  const ban = new Khoi().ong([[-cao * 2.5, day * 0.34, day * 0.64, 'da'], [-cao * 1.4, day * 0.42, day * 0.86, 'da'], [0.006, day * 0.55, day * 0.66, 'da']], 6);
  ban.hop('da', -b * day * 0.15, -cao * 0.95, day * 0.98, day * 0.42, day * 1.15, day * 0.42);
  return khop(`Tay${ben}`, cho, vai.luoi(), khop(`Khuyu${ben}`, [0, -tren, 0], canh.luoi(), khop(`CoTay${ben}`, [0, -duoi, 0], ban.luoi())));
}

/** Bàn chân mang giày: phần gót và mu, rồi mũi giày gập được. `day` là nửa rộng, `mui` là chỗ xa nhất. */
function banChan(ben: 'Trai' | 'Phai', x: Xuong, mau: Mau, day: number, got: number, mui: number, tren: Vong): Group {
  const GAP = 0.098, de = -x.coChan, giua = (GAP + 0.012 - got) / 2, z = GAP + 0.012 - giua;
  const sau = new Khoi().ong([[de, day * 0.94, giua * 0.98, 'de', z], [de + 0.018, day, giua, mau, z], [-0.034, day * 0.92, giua * 0.92, mau, z - 0.004], tren], 10);
  const nua = (mui - GAP + 0.03) / 2, zm = nua - 0.03;
  const truoc = new Khoi().ong([[0, day * 0.92, nua * 0.97, 'de', zm], [0.018, day * 0.98, nua, mau, zm], [0.036, day * 0.9, nua * 0.86, mau, zm - 0.006], [0.046, day * 0.6, nua * 0.5, mau, zm - 0.016]], 10);
  return khop(`Ban${ben}`, [0, -x.cang, 0], sau.luoi(), khop(`Mui${ben}`, [0, de, GAP], truoc.luoi()));
}

const vongMat = (goc: number, vong: readonly Vong[]): Vong[] => vong.map(([y, ...con]) => [y - goc, ...con] as unknown as Vong);

/** Đầu có 8 mặt, mặt số 2 phẳng và quay thẳng ra trước để đặt mắt mũi; đây là hai bên và phía sau. */
const [MAT_DAU, SAU_DAU] = [8, [4, 5, 6, 7, 0]];

/** Điểm trên mặt đầu ở độ cao y, nổi lên `day`. `i` đếm như `diemVong` nhưng lẻ được: 2.5 là chính giữa mặt trước, 2 là góc trán, 1 là góc thái dương. */
function trenDau(so: readonly Vong[], i: number, y: number, day: number): Vector3 {
  const k = Math.min(Math.max(so.findIndex((v) => v[0] > y) - 1, 0), so.length - 2), [a, b] = [so[k]!, so[k + 1]!], t = (y - a[0]) / (b[0] - a[0]), m = Math.floor(i);
  const o = (j: number) => diemVong(a, j, MAT_DAU).lerp(diemVong(b, j, MAT_DAU), t), d = o(m).lerp(o(m + 1), i - m);
  return d.addScaledVector(new Vector3(d.x, 0, d.z).normalize(), day);
}

/** Lông mày: dải thuôn về đuôi, ôm theo góc trán nên không chìm vào da. `y` là độ cao của mắt. */
function longMay(khoi: Khoi, so: readonly Vong[], y: number, nu: boolean): void {
  // [vị trí quanh đầu, giữa mày, nửa dày]
  const moc: readonly (readonly [number, number, number])[] = nu
    ? [[2.33, 0.034, 0.003], [2.17, 0.0365, 0.0032], [2, 0.037, 0.0026], [1.76, 0.0325, 0.0009]]
    : [[2.36, 0.035, 0.0045], [2.17, 0.0375, 0.005], [2, 0.038, 0.0042], [1.72, 0.0325, 0.0014]];
  for (const ben of [1, -1]) {
    const p = ([i, cao, r]: readonly [number, number, number], tren: number, day: number) => {
      const d = trenDau(so, i, y + cao + tren * r, day);
      return d.setX(d.x * ben);
    };
    const mat = (...q: Vector3[]) => khoi.mat('toc', ...(ben > 0 ? q : q.reverse()));
    for (let k = 0; k + 1 < moc.length; k++) {
      const [a, b] = [moc[k]!, moc[k + 1]!], N = 0.004, C = -0.002;
      mat(p(a, -1, N), p(b, -1, N), p(b, 1, N), p(a, 1, N));
      mat(p(a, 1, N), p(b, 1, N), p(b, 1, C), p(a, 1, C));
      mat(p(a, -1, C), p(b, -1, C), p(b, -1, N), p(a, -1, N));
    }
    const dau = moc[0]!;
    mat(p(dau, -1, -0.002), p(dau, -1, 0.004), p(dau, 1, 0.004), p(dau, 1, -0.002));
  }
}

/** Mắt, mũi, miệng. `y` là độ cao của mắt tính từ khớp đầu, `z` là mặt trước ở đó. */
function matMui(khoi: Khoi, y: number, z: number, nu: boolean): Khoi {
  for (const ben of [1, -1]) {
    khoi.hop('trang', ben * 0.036, y, z - 0.004, 0.027, nu ? 0.024 : 0.019, 0.008);
    khoi.hop('mat', ben * 0.035, y, z - 0.003, 0.016, nu ? 0.024 : 0.019, 0.008);
    khoi.hop('trang', ben * 0.035 + 0.003, y + 0.006, z - 0.002, 0.005, 0.005, 0.008); // ánh mắt
    if (nu) khoi.hop('mat', ben * 0.0375, y + 0.0145, z - 0.004, 0.032, 0.005, 0.01); // mi
  }
  const [a, b, c, d] = [new Vector3(0, y - 0.005, z), new Vector3(-0.013, y - 0.042, z), new Vector3(0.013, y - 0.042, z), new Vector3(0, y - 0.038, z + (nu ? 0.018 : 0.024))];
  khoi.mat('da', a, b, d).mat('da', a, d, c).mat('da', b, c, d);
  // Miệng cười: hai khóe nhếch lên
  const day = nu ? 0.01 : 0.008;
  for (const ben of [1, -1]) khoi.hop('moi', ben * 0.0215, y - 0.0665, z - (nu ? 0.013 : 0.01), 0.011, day * 0.8, 0.01);
  return khoi.hop('moi', 0, y - 0.0715, z - (nu ? 0.013 : 0.01), 0.034, day, 0.01);
}

function nam(): Group {
  const x = XUONG.nam, N = 10;
  // Quần tây đen, thắt lưng
  const hong = new Khoi().ong(vongMat(x.hang, [[0.84, 0.13, 0.1, 'den'], [0.9, 0.168, 0.125, 'den'], [0.985, 0.166, 0.123, 'thatLung'], [1.025, 0.164, 0.121, 'thatLung']]), 12)
    .hop('khoa', 0, 1.005 - x.hang, 0.122, 0.042, 0.03, 0.008);
  const chan = (ben: 'Trai' | 'Phai') => {
    const b = ben === 'Trai' ? 1 : -1;
    const dui = new Khoi().ong([[-x.dui, 0.066, 0.072, 'den'], [-0.2, 0.079, 0.09, 'den'], [-0.02, 0.088, 0.108, 'den'], [0.05, 0.07, 0.09, 'den']], N);
    const cang = new Khoi().ong([[-x.cang - 0.03, 0.06, 0.07, 'den', 0.004], [-0.16, 0.063, 0.071, 'den', -0.004], [0, 0.066, 0.072, 'den'], [0.03, 0.056, 0.062, 'den']], N);
    return khop(`Dui${ben}`, [b * x.rongHang, 0, 0], dui.luoi(), khop(`Goi${ben}`, [0, -x.dui, 0], cang.luoi(), banChan(ben, x, 'giayNam', 0.05, -0.09, 0.186, [0.02, 0.038, 0.05, 'giayNam', -0.018])));
  };
  const EO = 1.02;
  const than = khop('Than', [0, EO - x.hang, 0], ...ao(EO, [
    [1.0, 0.146, 0.103, 'xanh'], [1.035, 0.158, 0.114, 'xanh'], [1.09, 0.17, 0.12, 'xanh'], [1.215, 0.192, 0.13, 'vang'], [1.243, 0.195, 0.131, 'trang'],
    [1.35, 0.205, 0.128, 'trang'], [1.425, 0.2, 0.108, 'trang'], [1.463, 0.158, 0.088, 'trang'], [1.495, 0.075, 0.07, 'trang'],
  ], { y: 1.49, rx: 0.066, rz: 0.068, cao: 0.036, loe: 0.036 }, 1.31, 0.088, 1.365));
  than.add(tay('Trai', [0.206, 1.418 - EO, 0], 0.27, 0.245, 0.042, 0.19), tay('Phai', [-0.206, 1.418 - EO, 0], 0.27, 0.245, 0.042, 0.19));

  const CO = 1.5, dau = new Khoi().ong(vongMat(CO, [[1.46, 0.056, 0.058, 'da', -0.006], [1.58, 0.05, 0.054, 'da', -0.004]]), N);
  const so = vongMat(CO, [[1.545, 0.044, 0.045, 'da', 0.03], [1.572, 0.078, 0.082, 'da', 0.014], [1.63, 0.1, 0.108, 'da', 0.004], [1.72, 0.108, 0.114, 'da'], [1.79, 0.1, 0.104, 'da'], [1.82, 0.06, 0.06, 'da']]);
  dau.ong(so, MAT_DAU);
  for (const b of [1, -1]) dau.hop('da', b * 0.106, 1.665 - CO, -0.004, 0.018, 0.048, 0.03);
  matMui(dau, 1.682 - CO, 0.108, false);
  longMay(dau, so, 1.682 - CO, false);
  // Tóc ngắn rẽ ngôi: gáy và hai bên ôm sát, mái dày hất lên và chải sang một bên
  const toc = new Khoi().ong(vongMat(CO, [[1.775, 0.117, 0.124, 'toc', -0.004], [1.82, 0.112, 0.118, 'toc', -0.004], [1.85, 0.085, 0.09, 'toc', -0.004], [1.862, 0.04, 0.045, 'toc']]), MAT_DAU);
  toc.ong(vongMat(CO, [[1.6, 0.082, 0.1, 'toc', -0.016], [1.66, 0.108, 0.118, 'toc', -0.012], [1.775, 0.117, 0.124, 'toc', -0.004]]), MAT_DAU, SAU_DAU);
  const p = (px: number, py: number, pz: number) => new Vector3(px, py - CO, pz);
  const [ma, mb, mc, md] = [p(-0.058, 1.75, 0.124), p(0.056, 1.788, 0.12), p(0.05, 1.848, 0.118), p(-0.046, 1.884, 0.1)];
  toc.mat('toc', ma, mb, mc, md).mat('toc', md, mc, p(0.06, 1.858, 0), p(-0.05, 1.868, -0.03));
  toc.mat('toc', ma, md, p(-0.05, 1.868, -0.03), p(-0.108, 1.82, 0.01), p(-0.118, 1.745, 0.045)).mat('toc', mb, p(0.119, 1.765, 0.05), p(0.108, 1.82, 0.02), p(0.06, 1.858, 0), mc);
  than.add(khop('Dau', [0, CO - EO, 0], dau.luoi(), toc.luoi(true)));
  return khop('Nguoi', [0, 0, 0], khop('Hong', [0, x.hang, 0], hong.luoi(), than, chan('Trai'), chan('Phai')));
}

function nu(): Group {
  const x = XUONG.nu, N = 10;
  const chan = (ben: 'Trai' | 'Phai') => {
    const b = ben === 'Trai' ? 1 : -1;
    const dui = new Khoi().ong([[-x.dui, 0.048, 0.053, 'da'], [-0.02, 0.074, 0.088, 'da'], [0.03, 0.06, 0.07, 'da']], N);
    const cang = new Khoi().ong([[-x.cang + 0.005, 0.031, 0.035, 'da'], [-0.26, 0.037, 0.042, 'da', -0.004], [-0.12, 0.049, 0.055, 'da', -0.01], [0, 0.047, 0.051, 'da'], [0.03, 0.04, 0.044, 'da']], N);
    return khop(`Dui${ben}`, [b * x.rongHang, 0, 0], dui.luoi(), khop(`Goi${ben}`, [0, -x.dui, 0], cang.luoi(), banChan(ben, x, 'giayNu', 0.042, -0.077, 0.16, [0.018, 0.036, 0.042, 'giayNu', -0.012])));
  };
  const EO = 1.0;
  const than = khop('Than', [0, EO - x.hang, 0], ...ao(EO, [
    [0.985, 0.106, 0.078, 'xanh'], [1.025, 0.121, 0.09, 'xanh'], [1.06, 0.127, 0.094, 'xanh'], [1.165, 0.148, 0.112, 'vang'], [1.19, 0.151, 0.119, 'trang'],
    [1.25, 0.155, 0.124, 'trang'], [1.325, 0.156, 0.1, 'trang'], [1.362, 0.12, 0.076, 'trang'], [1.392, 0.06, 0.058, 'trang'],
  ], { y: 1.388, rx: 0.053, rz: 0.056, cao: 0.032, loe: 0.033 }, 1.235, 0.076, 1.275));
  than.add(tay('Trai', [0.16, 1.322 - EO, 0], 0.25, 0.225, 0.034, 0.15), tay('Phai', [-0.16, 1.322 - EO, 0], 0.25, 0.225, 0.034, 0.15));

  const CO = 1.4, dau = new Khoi().ong(vongMat(CO, [[1.36, 0.042, 0.044, 'da', -0.006], [1.48, 0.038, 0.042, 'da', -0.004]]), N);
  const so = vongMat(CO, [[1.446, 0.03, 0.034, 'da', 0.036], [1.472, 0.064, 0.07, 'da', 0.018], [1.525, 0.092, 0.1, 'da', 0.006], [1.605, 0.104, 0.11, 'da'], [1.68, 0.096, 0.1, 'da'], [1.71, 0.06, 0.06, 'da']]);
  dau.ong(so, MAT_DAU);
  matMui(dau, 1.572 - CO, 0.104, true);
  longMay(dau, so, 1.572 - CO, true);
  // Tóc dài rẽ ngôi giữa: chỏm, hai lọn ôm mặt, và phần sau lưng đung đưa riêng
  const toc = new Khoi().ong(vongMat(CO, [[1.69, 0.113, 0.117, 'tocNu', -0.008], [1.725, 0.098, 0.104, 'tocNu', -0.006], [1.75, 0.068, 0.074, 'tocNu', -0.004], [1.76, 0.03, 0.036, 'tocNu', -0.004]]), MAT_DAU);
  const quanh = vongMat(CO, [[1.48, 0.1, 0.108, 'tocNu', -0.024], [1.57, 0.114, 0.12, 'tocNu', -0.016], [1.69, 0.113, 0.117, 'tocNu', -0.008]]);
  toc.ong(quanh, MAT_DAU, SAU_DAU);
  // Mái rẽ ngôi giữa: mỗi bên một tấm phồng nhẹ, mép dưới vuốt chéo từ ngôi xuống thái dương
  const vanh: Vong = [1.69 - CO, 0.113, 0.117, 'tocNu', -0.008], mep = [[2.5, 1.681], [2.25, 1.673], [2, 1.656], [1.65, 1.625], [1.3, 1.575], [1, 1.52]] as const;
  for (const b of [1, -1]) {
    const cot = mep.map(([i, y]) => {
      const m = Math.floor(i), tren = diemVong(vanh, m, MAT_DAU).lerp(diemVong(vanh, m + 1, MAT_DAU), i - m);
      if (i === 1) return [tren, trenDau(quanh, i, (y + 1.69) / 2 - CO, 0), trenDau(quanh, i, y - CO, 0)].map((d) => d.setX(d.x * b)); // khít với tóc hai bên
      const duoi = trenDau(so, i, y - CO, 0.007);
      const giua = trenDau(so, i, (y + 1.69) / 2 - CO, 0.007 + 0.013 * Math.min((2.5 - i) * 2, 1));
      return [tren, giua, duoi].map((d) => d.setX(d.x * b));
    });
    for (let k = 0; k + 1 < cot.length; k++) for (const h of [0, 1]) toc.mat('tocNu', cot[k]![h + 1]!, cot[k + 1]![h + 1]!, cot[k + 1]![h]!, cot[k]![h]!);
    // Lọn tóc buông trước vai
    toc.ong(vongMat(CO, [[1.3, 0.012, 0.012, 'tocNu', 0.07, b * 0.108], [1.36, 0.03, 0.024, 'tocNu', 0.064, b * 0.112], [1.45, 0.024, 0.03, 'tocNu', 0.05, b * 0.098], [1.54, 0.02, 0.05, 'tocNu', 0.035, b * 0.103], [1.62, 0.012, 0.045, 'tocNu', 0.026, b * 0.1], [1.67, 0.006, 0.03, 'tocNu', 0.02, b * 0.096]]), 6);
  }
  const G = 1.56, sau = new Khoi().ong(vongMat(G, [
    [1.17, 0.05, 0.012, 'tocNu', -0.128], [1.23, 0.094, 0.028, 'tocNu', -0.13], [1.33, 0.104, 0.036, 'tocNu', -0.118], [1.43, 0.104, 0.046, 'tocNu', -0.094], [1.56, 0.098, 0.06, 'tocNu', -0.068],
  ]), N);
  than.add(khop('Dau', [0, CO - EO, 0], dau.luoi(), toc.luoi(true), khop('TocDai', [0, G - CO, 0], sau.luoi())));
  // Chân váy đen xếp ly; ChanVay tự nắn nó theo chân
  const vay = new Khoi();
  for (let k = VAY.vong.length - 1; k > 0; k--) for (let i = 0; i < VAY.n; i++) {
    const q = ([[k, i], [k - 1, i], [k - 1, i + 1], [k, i + 1]] as const).map(([kk, ii]) => diemVay(kk, ii));
    vay.mat(k > 1 && i % 2 ? 'denNhat' : 'den', ...q);
  }
  const luoi = vay.luoi(true), chanTrai = chan('Trai'), chanPhai = chan('Phai');
  const luoiVay = new ChanVay(luoi.geometry, luoi.material as Material, x, [chanTrai, chanPhai].map((dui) => ({ dui, goi: dui.children[1]! })));
  return khop('Nguoi', [0, 0, 0], khop('Hong', [0, x.hang, 0], than, chanTrai, chanPhai, luoiVay));
}

/** Animator tìm clip trong `animations` của model. */
const coClip = (gioi: Gioi, nguoi: Group): Group => Object.assign(nguoi, { animations: hoatHinh(gioi, XUONG[gioi]) });
export const dungNam = (): Group => coClip('nam', nam());
export const dungNu = (): Group => coClip('nu', nu());
