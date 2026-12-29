import { Script } from 'creeper';
import { CHE_DO } from './cheDo';
import ThamQuan from './ThamQuan';
import ToanCanh from './ToanCanh';

/** Nút trên màn hình và nhãn cơ sở. Dùng được ở cả toàn cảnh lẫn scene của cơ sở. */
export default class NutBam extends Script {
  static fields = {
    viec: { label: 'Việc', options: [...CHE_DO, 'coso', 'danhsach', 'toancanh'] },
    coSo: { label: 'Tên scene cơ sở' },
  };

  viec = 'coso';
  coSo = '';

  onClick() {
    const { game, viec } = this;
    if (viec === 'danhsach') {
      const danhSach = this.object.parent && game.find('DanhSach', this.object.parent);
      if (danhSach) danhSach.visible = !danhSach.visible;
      return;
    }
    const dieuKhien = game.find('DieuKhien');
    if (!dieuKhien) return;
    const thamQuan = game.getScript(dieuKhien, ThamQuan);
    const noi = thamQuan ?? game.getScript(dieuKhien, ToanCanh);
    const cheDo = CHE_DO.find((ten) => ten === viec);
    if (cheDo) noi?.chuyen(cheDo);
    else if (viec === 'coso') noi?.toiCoSo(this.coSo);
    else thamQuan?.veToanCanh();
  }
}
