import type { Game } from 'creeper';
import { InstancedMesh, Mesh, type Object3D } from 'three';
import type { TenCheDo } from './cheDo';
import { hinhCoSo } from './bieuTuong';
import { ManCho } from './manCho';
import type { Gioi } from './nhanVat';

/** Scene toàn cảnh. Mỗi cơ sở là một scene mang tên object của nó trong scene này: CoSo1, CoSo2, ... */
export const TOAN_CANH = 'main';

/** Thứ được giữ lại khi đổi scene. */
interface NhoLai {
  /** Vào cơ sở thì bắt đầu bằng chế độ này. */
  cheDo?: TenCheDo;
  /** Cơ sở vừa xem: về toàn cảnh thì camera lùi ra từ đó. */
  coSo?: string;
  /** Hướng nhìn từ trên cao (độ), để sang scene kia vẫn nhìn về phía đó. */
  huong?: number;
  /** Nhân vật đi bộ. */
  gioi?: Gioi;
}
export const nhoLai = (game: Game): NhoLai => game.shared as NhoLai;

/** Sang scene khác. Scene cũ bị bỏ hẳn, scene mới tải model của nó sau màn hình loading. `cheNgay` là không để thấy scene cũ chút nào. */
export async function sangCanh(game: Game, ten: string, tieuDe: string, cheNgay = false): Promise<void> {
  let giaoDien: Element | null | undefined;
  game.root.traverse((vat) => { giaoDien ??= game.ui(vat)?.element.closest('.creeper-ui'); });
  const man = new ManCho(giaoDien?.parentElement ?? document.body, ten === TOAN_CANH ? null : hinhCoSo(ten), tieuDe, ten === TOAN_CANH ? 'Đang mở toàn cảnh…' : 'Đang tải cơ sở…');
  await man.hien(cheNgay);
  // Trò chơi có thể vừa bị tắt trong lúc chờ
  while (game.root.parent) {
    await game.loadScene(ten);
    if (game.sceneName === ten) break;
    await man.hong(); // kit chỉ báo lỗi ra console và để nguyên scene cũ
  }
  await man.xong();
}

/** Trả lại bộ nhớ card màn hình của cả cảnh. Gọi khi cảnh sắp bị bỏ. */
export function boHinh(goc: Object3D): void {
  goc.traverse((vat) => {
    if (vat instanceof Mesh) vat.geometry.dispose();
    if (vat instanceof InstancedMesh) vat.dispose();
  });
}
