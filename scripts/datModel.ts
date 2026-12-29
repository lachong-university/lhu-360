// Chỗ đặt model .glb của từng cơ sở, phần đất và các tòa nhà trong model, và cổng để vào.
// Toàn cảnh dựng khối theo đây (khoiCoSo.ts), và nhà dân lấn vào phần đất này thì bị bỏ đi (congCu/taoBanDo.ts).
// Dời hoặc xoay model trong scene của cơ sở thì sửa `cho` ở đây rồi chạy lại congCu/taoBanDo.ts.
export type O = readonly [x: number, z: number];

export interface ToaNha {
  /** Mặt bằng và chiều cao trong hệ tọa độ của model (m). */
  readonly diem: readonly O[];
  readonly cao: number;
  /** Nhà dân bên cạnh có sẵn trong model. */
  readonly dan?: boolean;
}

export interface DatModel {
  /** Chỗ đặt model trong scene riêng: x, z, góc xoay (độ) và tỉ lệ (không ghi là 1). */
  readonly cho: readonly [x: number, z: number, goc: number, tiLe?: number];
  /** Phần đất của model, trong hệ tọa độ của model. Không có thì theo ranh giới trên bản đồ. */
  readonly nen?: readonly O[];
  readonly toa: readonly ToaNha[];
  /** Sân banh, sân bóng: ở toàn cảnh chỉ là tấm phẳng thấp cho thấy hình dáng. */
  readonly san?: readonly (readonly O[])[];
  /** Cơ sở không có trên OpenStreetMap: tâm của nó trên bản đồ. */
  readonly tam?: O;
}

const o = (x0: number, z0: number, x1: number, z1: number): O[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export const DAT_MODEL: Readonly<Record<string, DatModel>> = {
  cs1: {
    cho: [-0.09, 9.724, 72.46],
    toa: [
      { diem: o(-57.5, -10, -39, 17), cao: 11.5 }, // dãy A
      { diem: o(-39, -28, -16, -16), cao: 20 }, { diem: o(-16, -28, 25, -16), cao: 15 }, // dãy B
      { diem: o(-39, 14, 11, 28), cao: 18 }, // dãy C
      { diem: o(31.5, 15.5, 54, 29.5), cao: 12.5 }, // LMAO
      { diem: o(31, -27, 40, 14), cao: 5 }, // nhà mái xanh ở cổng
      { diem: o(42, -26, 61, 15), cao: 12.5, dan: true },
    ],
  },
  cs2: {
    cho: [-5.3, 17, 183],
    nen: [[-46.5, -52], [46.5, -52], [46.5, 47], [44, 52], [38, 55], [32, 53], [29, 48], [28, 43], [24, 40.2], [-46.5, 40.2]],
    toa: [
      { diem: [[-40.5, -11.5], [-39, -14], [3, -40.5], [18, -42], [33.5, -42], [33.5, -30.3], [18, -30.3], [17, -26], [13, -22], [8, -20.5], [3, -22.5], [1, -24.5], [-33.5, -1.5]], cao: 18.5 },
      { diem: o(34, -51.5, 38, -46.7), cao: 3.7 },
    ],
  },
  cs3: {
    cho: [0, 4, -0.4],
    nen: [[8.8, -67.2], [23, -62.8], [63.7, -39], [2.5, 52.5], [-16, 33], [-22, 38.5], [-21.5, 47], [-41.5, 67.2], [-63.7, 45.5], [-44, 25], [-31, 26], [-28.5, 21.5], [-37, 15.5], [-35.5, 7], [-28.3, -15], [-16.5, -15], [-14.5, -27], [0.5, -55.5]],
    toa: [
      { diem: [[24.5, -60.7], [60, -38], [48, -19.4], [12.3, -42]], cao: 16.5 }, // nhà học
      { diem: [[17, -3], [25.5, 1], [6, 43], [-11.5, 35], [-1, 12], [2, 13.5], [9.5, -2]], cao: 17.5 }, // ký túc xá
      { diem: [[13, -13], [34, -3], [31, 2], [8.5, -7]], cao: 6.7 }, // sảnh ký túc xá
      { diem: [[-43, 27], [-23, 46], [-41.5, 65], [-62, 46]], cao: 4.5 }, // nhà xe
      { diem: [[-27, -14], [-14.5, -10], [-22, 19.5], [-35, 16]], cao: 4.5 }, // vườn thực vật
      { diem: [[2, -56], [11, -50], [-4, -22], [-10, -26]], cao: 4.5 }, // mái che dài
      { diem: [[-7, -16.5], [-2.5, -14], [-5, -9], [-9.5, -11]], cao: 3.6 },
    ],
  },
  cs4: {
    cho: [-4, 2.3, 0],
    nen: o(-9.9, -12.2, 9.9, 9.9),
    toa: [{ diem: o(-9.8, -12, 4.3, 5.9), cao: 24.2 }, { diem: o(4.3, -12, 9.8, 9.8), cao: 4.8 }],
  },
  cs5: {
    cho: [-11.1, -2.7, 61],
    nen: o(-39.6, -30.1, 39.6, 30.1),
    toa: [
      { diem: [[-35, -25.5], [35, -25.5], [35, 24.3], [22.3, 24.3], [22.3, -13], [-22.3, -13], [-22.3, 11.7], [9.8, 11.7], [9.8, 24.3], [-35, 24.3]], cao: 19.5 },
      { diem: o(4.5, 24.5, 11.3, 29.5), cao: 3.7 },
    ],
  },
  cs6: {
    cho: [5.6, -0.3, 91, 0.75], // model vẽ to hơn tòa nhà thật 1/3
    nen: [[-55.4, -35.1], [55.5, -35.1], [55.5, 3.4], [67.4, 3.4], [67.4, 10.5], [55.5, 10.5], [55.5, 35.1], [-55.4, 35.1]],
    toa: [
      { diem: [[-52, -31], [-34, -31], [-34, 15], [8.5, 15], [8.5, 9.5], [32.5, 9.5], [32.5, -15], [52, -15], [52, 23.2], [37.5, 27.3], [8.5, 27.3], [8.5, 31], [-52, 31]], cao: 26.5 },
      { diem: o(-23, -27, 32.3, -7.8), cao: 5.2 }, // nhà che sân
    ],
  },
  duoc: {
    cho: [1.8, -5.2, 85],
    nen: [[-22.5, -33.6], [22.5, -33.6], [4, 33.6], [-22.5, 33.6]],
    toa: [
      { diem: [[-20.7, -29.4], [12.7, -29.4], [11.7, -8.3], [-6.5, -8.3], [-6.5, 26.8], [-20.7, 26.8]], cao: 16 },
      { diem: o(-7, 28.8, -2.3, 32.8), cao: 3.2 },
    ],
  },
  gdtc: {
    tam: [-56, -299.6],
    cho: [0, 0, 27.2],
    nen: o(-60.2, -45.4, 60.2, 45.2),
    san: [o(-6, -41, 53, -11.2), o(-6, -8.8, 53, 21), o(-56.5, -41, -25, 21)], // hai sân banh, sân bóng rổ và bóng chuyền
    toa: [
      { diem: o(-7, 24.8, 30.5, 35.3), cao: 4.3 }, // quán nước, chỗ để đồ
      { diem: o(-57, 24, -24.5, 35), cao: 4.1 }, // phòng học
      { diem: o(31, 26.2, 54.2, 31.5), cao: 3.5 }, { diem: o(-56.5, 39, -33.5, 44.2), cao: 3.6 }, // nhà vệ sinh
      { diem: o(-14.4, -44, -10.1, -40.5), cao: 3.1 },
    ],
  },
};

/** Đổi một điểm của model ra tọa độ trong scene riêng của cơ sở. */
export function raScene({ cho: [x, z, goc, tiLe = 1] }: DatModel, [u, v]: O): [number, number] {
  const a = (goc * Math.PI) / 180, c = Math.cos(a) * tiLe, s = Math.sin(a) * tiLe;
  return [x + u * c + v * s, z - u * s + v * c];
}

/**
 * Trước cổng từng cơ sở, trong scene riêng của nó: x, z và góc nhìn (độ). Object ChoDung đứng ở đây, và quanh đó không có nhà dân.
 * LHBS chưa có model, đứng ở cổng trên đường N4.
 */
export const CONG: Readonly<Record<string, readonly [x: number, z: number, goc: number]>> = {
  cs1: [48.0, -34.86, 162.46], cs2: [-44.2, 77.1, 3], cs3: [20, -65.7, 166.3], cs4: [-7.5, 15.6, 0],
  cs5: [28.2, 0.6, 61], cs6: [10, -50.5, 181], duoc: [41.2, -2.5, 85], lhbs: [-5, -69, 180], gdtc: [-39.3, -37.1, -152.8],
};
