import { Script } from 'creeper';
import { HINH_PHONG, type TenHinh } from './bieuTuong';

/**
 * Một phòng ban hay khu của cơ sở, đặt trong CoSo/PhongBan của scene. Hiện trong bảng "Phòng ban" khi nhìn từ trên cao,
 * và thành biển chỉ dẫn khi thăm quan (chiDan.ts). Thứ tự trong bảng là thứ tự trong scene.
 * Object đặt ngay trên cửa, trục Z xanh dương hướng ra ngoài để camera bay tới nhìn đúng mặt trước.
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
