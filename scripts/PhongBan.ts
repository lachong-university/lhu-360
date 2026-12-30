import { Script } from 'creeper';
import { HINH_PHONG, type TenHinh } from './bieuTuong';

/**
 * Một phòng ban hay khu của cơ sở, đặt trong CoSo/PhongBan của scene. Hiện trong bảng "Phòng ban" khi nhìn từ trên cao,
 * và thành biển chỉ dẫn khi thăm quan (chiDan.ts). Thứ tự trong bảng là thứ tự trong scene.
 * Object đặt ngay trên cửa, trục Z xanh dương hướng ra ngoài. Hai con của nó, trục Z xanh dương đều ngược với hướng nhìn:
 * - GocNhin: chọn phòng thì camera bay qua cửa vào đây để xem nội thất (xemPhong.ts). Không có thì chỉ nhìn cửa từ bên ngoài.
 * - TruocCua: đang chọn phòng mà bấm Thăm quan thì nhân vật đứng ở đây.
 */
export default class PhongBan extends Script {
  static fields = {
    ten: { label: 'Tên phòng' },
    noi: { label: 'Ở đâu (dãy, tầng)' },
    hinh: { label: 'Biểu tượng', options: [...HINH_PHONG] },
    coViTri: { label: 'Đã đặt đúng vị trí (có chỉ dẫn)' },
  };

  ten = 'Phòng mới';
  noi = '';
  hinh: TenHinh = 'cua';
  coViTri = true;
}
