// Khối nhẹ của từng cơ sở, dựng từ mặt bằng thật. Toàn cảnh luôn dùng khối này. Khi có file .glb của cơ sở nào thì
// chỉ thay trong scene riêng của nó: gỡ component "Khối tạm" khỏi object CoSo rồi đặt model làm con của CoSo,
// và khai chỗ đặt, phần đất, các tòa nhà của model vào datModel.ts để toàn cảnh khớp với nó.
import { Color, Group, Vector2 } from 'three';
import { DAT_CO_SO } from './banDo';
import { DAT_MODEL, raScene } from './datModel';
import { KhuonLuoi } from './dungHinh';
import { MAU } from './mauSac';
import { khaiRong } from './vungRong';

const TANG = 3.6;
/** Tấm sân cao chừng này (m). Dày hơn thì mép của nó đổ bóng lấm tấm. */
const CAO_SAN = 0.1;
/** Số tầng ước lượng của cơ sở chưa có model, tòa có mặt bằng lớn trước. Đổi ở đây thì nhớ dời object Nhan của cơ sở theo. */
export const SO_TANG: Readonly<Record<string, readonly number[]>> = {
  lhbs: [4, 4, 4, 4, 4, 4, 3, 3, 3, 1, 3, 3],
};

interface Toa { readonly diem: Vector2[]; readonly tang: number; readonly cao: number; readonly dan: boolean }

function cacToa(ma: string): Toa[] {
  const model = DAT_MODEL[ma];
  if (!model) {
    const { tam, nha } = DAT_CO_SO[ma]!;
    return nha.map((matBang, i) => {
      const tang = SO_TANG[ma]![i] ?? 2;
      return { diem: matBang.map(([x, z]) => new Vector2(x - tam[0], z - tam[1])), tang, cao: tang * TANG + 1, dan: false };
    });
  }
  const tiLe = model.cho[3] ?? 1;
  return model.toa.map(({ diem, cao, dan = false }) => ({
    diem: diem.map((p) => new Vector2(...raScene(model, p))),
    tang: Math.max(Math.round((cao * tiLe - 1) / TANG), 1), cao: cao * tiLe, dan,
  }));
}

function dungKhoi(ma: string): Group {
  const { tam, ranh } = DAT_CO_SO[ma]!;
  const [tuong, kinh, mai, san, nhaDan] = [MAU.tuong, MAU.kinh, MAU.mai, MAU.san, MAU.khoi].map((m) => new Color(m)) as [Color, Color, Color, Color, Color];
  const quanhTam = (p: readonly (readonly [number, number])[]) => p.map(([x, z]) => new Vector2(x - tam[0], z - tam[1]));
  const nen = new KhuonLuoi(), sanChoi = new KhuonLuoi(), khoi = new KhuonLuoi();
  for (const r of ranh) nen.vung(quanhTam(r), 0, san);
  const vach = (luoi: KhuonLuoi, diem: readonly Vector2[], dai: readonly (readonly [number, number, Color])[]) => {
    const nguoc = diem.reduce((s, p, j) => s + p.cross(diem[(j + 1) % diem.length]!), 0) < 0 ? -1 : 1;
    diem.forEach((p, j) => {
      const q = diem[(j + 1) % diem.length]!, d = q.clone().sub(p).normalize().multiplyScalar(nguoc);
      for (const [duoi, tren, mau] of dai) luoi.tuGiac([p.x, duoi, p.y], [q.x, duoi, q.y], [q.x, tren, q.y], [p.x, tren, p.y], [d.y, 0, -d.x], mau);
    });
  };
  const model = DAT_MODEL[ma], mauSan = new Color(MAU.sanChoi);
  for (const s of model?.san ?? []) {
    const diem = s.map((p) => new Vector2(...raScene(model!, p)));
    vach(sanChoi, diem, [[0, CAO_SAN, mauSan]]);
    sanChoi.vung(diem, CAO_SAN, mauSan);
  }
  for (const { diem, tang, cao, dan } of cacToa(ma)) {
    // Mỗi tầng một dải kính, trên cùng là viền mái
    const dai: [number, number, Color][] = [];
    const moiTang = (cao - 1) / tang;
    if (dan) dai.push([0, cao, nhaDan]);
    else {
      for (let t = 0; t < tang; t++) dai.push([t * moiTang, t * moiTang + 1.1, tuong], [t * moiTang + 1.1, (t + 1) * moiTang - 0.8, kinh], [(t + 1) * moiTang - 0.8, (t + 1) * moiTang, tuong]);
      dai.push([cao - 1, cao, mai]);
    }
    vach(khoi, diem, dai);
    khoi.vung(diem, cao, dan ? nhaDan : tuong);
  }
  return khaiRong(new Group().add(nen.luoi(6), ...(model?.san ? [sanChoi.luoi(9)] : []), khoi.luoi()), cacToa(ma).map(({ diem, cao }) => [0, cao, ...diem.flatMap((p) => p.toArray())]));
}

export const khoiCs1 = () => dungKhoi('cs1');
export const khoiCs2 = () => dungKhoi('cs2');
export const khoiCs3 = () => dungKhoi('cs3');
export const khoiCs4 = () => dungKhoi('cs4');
export const khoiCs5 = () => dungKhoi('cs5');
export const khoiCs6 = () => dungKhoi('cs6');
export const khoiDuoc = () => dungKhoi('duoc');
export const khoiLhbs = () => dungKhoi('lhbs');
export const khoiGdtc = () => dungKhoi('gdtc');
