/** Biểu tượng của giao diện: nét vẽ trong khung 24 × 24. Hình người, drone, quả bóng, con trỏ, bàn tay theo bộ Tabler Icons (giấy phép MIT). */
const HINH = {
  lui: 'M15 5l-7 7 7 7',
  mo: 'M7 10l5 5 5-5',
  dong: 'M6 6l12 12M18 6L6 18',
  ghim: 'M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  hoi: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 17v.01M12 13.5a1.5 1.5 0 0 1 1-1.5 2.6 2.6 0 1 0-3-4',
  chinh: 'M4 8h8M18 8h2M12 8a3 3 0 1 0 6 0 3 3 0 1 0-6 0M4 16h2M12 16h8M6 16a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  // Chế độ
  trencao: 'M9 4L3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4zM9 4v13.5M15 6.5V20',
  dibo: 'M12 4a1 1 0 1 0 2 0 1 1 0 1 0-2 0M7 21l3-4M16 21l-2-4-3-3 1-6M6 12l2-3 4-1 3 3 3 1',
  freecam: 'M10 10h4v4h-4zM10 10L6.5 6.5M9.96 6A3.5 3.5 0 1 0 6 9.96M14 10l3.5-3.5M18 9.96A3.5 3.5 0 1 0 14.04 6M14 14l3.5 3.5M14.04 18A3.5 3.5 0 1 0 18 14.04M10 14l-3.5 3.5M6 14.04A3.5 3.5 0 1 0 9.96 18',
  // Nhân vật
  nam: 'M12 2.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM7.5 14v-2a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v2M10 10.5V21M14 10.5V21M12 15.5V21',
  nu: 'M12 2.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM7 14l1.8-3a2 2 0 0 1 1.7-1h3a2 2 0 0 1 1.7 1l1.8 3M10.5 10.5L7.5 17.5h9l-3-7M10.5 17.5V21M13.5 17.5V21',
  // Nút bấm
  chay: 'M12 4a1 1 0 1 0 2 0 1 1 0 1 0-2 0M4 17l5 1 .75-1.5M15 21v-4l-4-3 1-6M7 12V9l5-1 3 3 3 1',
  nhay: 'M12 16V4M6.5 9.5L12 4l5.5 5.5M5 20h14',
  nhanh: 'M13 3L5 14h6l-1 7 8-11h-6l1-7z',
  len: 'M5 15l7-7 7 7',
  xuong: 'M5 9l7 7 7-7',
  // Hướng dẫn: chuột
  tro: 'M7.9 17.56a1.2 1.2 0 0 0 2.23.31l2.09-3.09 4.9 4.9a1.07 1.07 0 0 0 1.51 0l1.05-1.04a1.07 1.07 0 0 0 0-1.51l-4.9-4.91 3.1-2.09a1.2 1.2 0 0 0-.3-2.23L4 4z',
  chuotTrai: 'M12 3a6 6 0 0 1 6 6v6a6 6 0 0 1-12 0V9a6 6 0 0 1 6-6zM6 10h12M12 3v7',
  chuotPhai: 'M12 3a6 6 0 0 1 6 6v6a6 6 0 0 1-12 0V9a6 6 0 0 1 6-6zM6 10h12M12 3v7',
  conLan: 'M8 3a5 5 0 0 1 5 5v8a5 5 0 0 1-10 0V8a5 5 0 0 1 5-5zM8 7.5v3.5M17 8.5L19.5 6 22 8.5M17 15.5l2.5 2.5 2.5-2.5',
  diChuot: 'M12 5a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V9a4 4 0 0 1 4-4zM12 8.5v2M4.5 9.5L2 12l2.5 2.5M19.5 9.5L22 12l-2.5 2.5',
  // Hướng dẫn: ngón tay
  motNgon: 'M8 13V4.5a1.5 1.5 0 0 1 3 0V12M11 11.5v-2a1.5 1.5 0 0 1 3 0V12M14 10.5a1.5 1.5 0 0 1 3 0V12M17 11.5a1.5 1.5 0 0 1 3 0V16a6 6 0 0 1-6 6h-2a7 6 0 0 1-5-3l-2.7-5.25a1.7 1.7 0 0 1 2.75-2L8 13',
  haiNgon: 'M14 10l6-6M15 4h5v5M10 14l-6 6M4 15v5h5',
  canAo: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0',
  // Cơ sở
  toaNha: 'M3 21h18M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M10 7.5h.01M14 7.5h.01M10 11.5h.01M14 11.5h.01M10.5 21v-5h3v5',
  duoc: 'M9 3h6M10 3v6L5.5 19.5A1 1 0 0 0 6.4 21h11.2a1 1 0 0 0 .9-1.5L14 9V3M7.8 15h8.4',
  truong: 'M22 9L12 5 2 9l10 4 10-4zM22 9v6M6 10.8V16c0 1.6 2.7 3 6 3s6-1.4 6-3v-5.2',
  // Phòng ban
  cua: 'M14 12v.01M3 21h18M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16',
  vanPhong: 'M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M12 12v.01M3 13a20 20 0 0 0 18 0',
  sach: 'M3 19a9 9 0 0 1 9 0 9 9 0 0 1 9 0M3 6a9 9 0 0 1 9 0 9 9 0 0 1 9 0M3 6v13M12 6v13M21 6v13',
  mayTinh: 'M3 5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM7 20h10M9 16v4M15 16v4',
  yTe: 'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z',
  hop: 'M5 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M21 21v-2a4 4 0 0 0-3-3.9',
  quayPhim: 'M15 10l4.6-2.3A1 1 0 0 1 21 8.6v6.8a1 1 0 0 1-1.4.9L15 14zM3 8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  xe: 'M5 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0M15 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0M5 17H3v-6l2-5h9l4 5h1a2 2 0 0 1 2 2v4h-2M9 17h6M3 11h15M12 11V6',
  cay: 'M12 13l-2-2M12 12l2-2M12 21V8M9.8 16a3 3 0 0 1-2.7-4.4A3 3 0 0 1 8 6.2a4 4 0 0 1 8 0 3 3 0 0 1 .9 5.4A3 3 0 0 1 14.2 16z',
  nhaO: 'M3 12l9-9 9 9M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7',
  san: 'M5 21V4h13l-3 4 3 4H5',
  bong: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7l4.76 3.45L15 16H9l-1.76-5.55zM12 7V3M15 16l2.5 3M16.76 10.45L20.5 9M9.06 16.05L6.5 19M7.24 10.45L3.5 9',
} as const;
export type TenHinh = keyof typeof HINH;
/** Biểu tượng chọn được cho một phòng ban. */
export const HINH_PHONG = ['cua', 'vanPhong', 'truong', 'sach', 'mayTinh', 'yTe', 'hop', 'quayPhim', 'duoc', 'xe', 'cay', 'nhaO', 'san', 'bong', 'nam'] as const satisfies readonly TenHinh[];
/** Phần tô đặc của vài biểu tượng: nút chuột phải bấm, núm của cần ảo. */
const TO: { readonly [ten in TenHinh]?: string } = {
  chuotTrai: 'M12 3v7H6V9a6 6 0 0 1 6-6z',
  chuotPhai: 'M12 3v7h6V9a6 6 0 0 0-6-6z',
  canAo: 'M8.5 12a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0',
};

/** Một biểu tượng cùng màu với chữ. Kit xóa kiểu của mọi thứ trong lớp giao diện, kể cả nét của svg, nên phải dùng nó làm mặt nạ. */
export function bieuTuong(ten: TenHinh): HTMLElement {
  const hinh = document.createElement('i');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${TO[ten] ?? ''}"/><path d="${HINH[ten]}" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const mat = `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / contain no-repeat`;
  hinh.style.setProperty('-webkit-mask', mat);
  hinh.style.setProperty('mask', mat);
  return hinh;
}

/** Biểu tượng của một cơ sở theo tên scene; cơ sở nào không có ở đây thì dùng hình tòa nhà. */
const HINH_CO_SO: Readonly<Record<string, TenHinh>> = { CoSoDuoc: 'duoc', CoSoLHBS: 'truong', CoSoGDTC: 'bong' };
export const hinhCoSo = (ten: string): TenHinh => HINH_CO_SO[ten] ?? 'toaNha';
