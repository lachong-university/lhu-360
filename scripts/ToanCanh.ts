import { Script } from 'creeper';
import type { Object3D } from 'three';
import { GiaoDien, chuThuong, type HuongDan } from './giaoDien';
import { Chuot, type TenCheDo } from './cheDo';
import Freecam from './Freecam';
import { MayQuay, datSuong } from './mayQuay';
import { boHinh, nhoLai, sangCanh } from './sangCanh';
import TrenCao from './TrenCao';

/** Bay được chừng này phần đường tới cơ sở thì bắt đầu đổi scene. */
const DOI_CANH = 0.8;

const GOI_Y = {
  trencao: [
    { hinh: 'tro', viec: 'Bấm tên cơ sở để vào' },
    { hinh: 'chuotTrai', viec: 'Kéo để xoay' },
    { hinh: 'chuotPhai', viec: 'Kéo để dời' },
    { hinh: 'conLan', viec: 'Lăn để gần, xa' },
  ],
  freecam: [
    { hinh: 'tro', viec: 'Bấm tên cơ sở để vào' },
    { hinh: 'chuotTrai', viec: 'Kéo để xoay' },
    { phim: 'W A S D', viec: 'Bay' },
    { phim: 'E Q', viec: 'Lên, xuống' },
    { phim: 'Shift', viec: 'Nhanh' },
    { hinh: 'conLan', viec: 'Lăn để đổi tốc độ' },
  ],
} satisfies Record<string, HuongDan>;

const GOI_Y_TAY = {
  trencao: [
    { hinh: 'ghim', viec: 'Bấm tên để vào' },
    { hinh: 'motNgon', viec: 'Xoay' },
    { hinh: 'haiNgon', viec: 'Phóng to' },
  ],
  freecam: [
    { hinh: 'canAo', viec: 'Bay' },
    { hinh: 'motNgon', viec: 'Kéo để xoay' },
  ],
} satisfies Record<keyof typeof GOI_Y, HuongDan>;

/** Scene toàn cảnh: nhìn cả khu từ trên cao, hoặc freecam (phím 1, 2). Đi bộ chỉ có trong cơ sở. Chọn cơ sở nào thì bay tới rồi sang scene riêng của nó. */
export default class ToanCanh extends Script {
  static fields = {
    giayBay: { label: 'Thời gian bay (giây)', min: 0, step: 0.1 },
    suongTu: { label: 'Sương mù từ (m)', min: 0, step: 100 },
    suongDen: { label: 'Sương mù đến (m)', min: 1, step: 100 },
  };

  giayBay = 1.8;
  suongTu = 1500;
  suongDen = 4500;

  _trenCao!: TrenCao;
  _freecam!: Freecam;
  _ten: keyof typeof GOI_Y = 'trencao';
  _may!: MayQuay;
  _chuot!: Chuot;
  _giaoDien: GiaoDien | null = null;
  /** Màn hình đang dựng dọc. */
  _dungDoc = false;
  _daMo = false;
  _toi: { coSo: Object3D; dangDoi: boolean } | null = null;

  start() {
    const { game } = this;
    this._chuot = new Chuot(this.input);
    const camera = game.find('Camera'), trenCao = game.getScript(this.object, TrenCao), freecam = game.getScript(this.object, Freecam);
    if (!camera || !trenCao || !freecam) throw new Error('ToanCanh cần một object Camera, và TrenCao, Freecam trên cùng object');
    [this._trenCao, this._freecam] = [trenCao, freecam];
    this._may = new MayQuay(camera, null, null);
    this._chuot.bat();
    const hud = game.find('HUD');
    if (hud) this._giaoDien = new GiaoDien(game, hud, this.input, this._chuot, () => { if (this._daMo) this.doi(this._ten); });
    datSuong(game, [this.suongTu, this.suongDen]);
  }

  destroy() {
    this._giaoDien?.tat();
    this._chuot.tat();
    datSuong(this.game, null);
    boHinh(this.game.root);
  }

  update(dt: number) {
    if (dt <= 0) return;
    const { _may: may, _trenCao: trenCao } = this;
    if (!this._daMo) {
      this._daMo = true;
      this.mo();
    }
    // Xoay điện thoại thì xếp lại cho vừa khung mới
    const dungDoc = this.game.camera.aspect < 1;
    if (dungDoc !== this._dungDoc) {
      this._dungDoc = dungDoc;
      if (this._ten === 'trencao') this.chuyen('trencao');
    }
    if (this.input.pressed('Digit1')) this.chuyen('trencao');
    // Trong cơ sở freecam là phím 3, nên ở đây phím 3 cũng được
    if (this.input.pressed('Digit2') || this.input.pressed('Digit3')) this.chuyen('freecam');
    (this._ten === 'freecam' ? this._freecam : trenCao).capNhat(dt, may.dich, this._chuot);
    may.capNhat(dt, this.giayBay);

    const { _toi: toi } = this;
    if (!toi || toi.dangDoi || may.phan < DOI_CANH) return;
    toi.dangDoi = true;
    const { name } = toi.coSo;
    nhoLai(this.game).coSo = name;
    void sangCanh(this.game, name, chuThuong(this.game.ui(this.game.find(`HUD/DanhSach/${name}`)!)?.text ?? name));
  }

  /** Vừa ở một cơ sở ra thì lùi dần từ đó, còn không thì thấy toàn cảnh ngay. */
  private mo() {
    const { _may: may, _trenCao: trenCao } = this;
    const coSo = this.coSoTen(nhoLai(this.game).coSo);
    if (coSo) {
      trenCao.vao(may.hienTai, coSo);
      trenCao.capNhat(0, may.hienTai, this._chuot);
      may.bay();
    }
    trenCao.vao(may.hienTai, null);
    this._dungDoc = this.game.camera.aspect < 1;
    this.doi('trencao');
  }

  private coSoTen(ten: string | undefined): Object3D | null {
    return ten ? this.game.find(`CoSo/${ten}`) : null;
  }

  chuyen(ten: TenCheDo) {
    if (this._toi || ten === 'dibo' || (ten === this._ten && ten !== 'trencao')) return;
    this._may.bay();
    if (ten === 'freecam') this._freecam.vao(this._may.hienTai, null, false);
    else this._trenCao.vao(this._may.hienTai, null);
    this.doi(ten);
  }

  private doi(ten: keyof typeof GOI_Y) {
    if (ten !== this._ten) this._chuot.bo();
    this._ten = ten;
    this._giaoDien?.cheDo(ten, GOI_Y_TAY[ten], GOI_Y[ten]);
  }

  toiCoSo(ten: string) {
    const coSo = this.coSoTen(ten);
    if (!coSo || this._toi) return;
    this._toi = { coSo, dangDoi: false };
    nhoLai(this.game).cheDo = 'trencao';
    this._may.bay();
    this._trenCao.vao(this._may.hienTai, coSo);
    this.doi('trencao');
  }
}
