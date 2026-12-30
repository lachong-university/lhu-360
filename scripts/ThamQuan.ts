import { Script } from 'creeper';
import { MathUtils, Vector3, type Object3D } from 'three';
import { GiaoDien, chuThuong, type HuongDan } from './giaoDien';
import { ChiDan } from './chiDan';
import { CHE_DO, Chuot, type CheDo, type TenCheDo } from './cheDo';
import DiBo from './DiBo';
import Freecam from './Freecam';
import { MayQuay, boSocBong, datSuong } from './mayQuay';
import type { Gioi } from './nhanVat';
import PhongBan from './PhongBan';
import { TOAN_CANH, boHinh, nhoLai, sangCanh } from './sangCanh';
import TrenCao from './TrenCao';
import { XemPhong, truocCua } from './xemPhong';

const GOI_Y: Readonly<Record<TenCheDo, HuongDan>> = {
  trencao: [
    { hinh: 'chuotTrai', viec: 'Kéo để xoay' },
    { hinh: 'chuotPhai', viec: 'Kéo để dời' },
    { hinh: 'conLan', viec: 'Lăn để gần, xa' },
    { phim: '0', viec: 'Về toàn cảnh' },
  ],
  dibo: [
    { hinh: 'chuotTrai', viec: 'Bấm vào cảnh để xoay' },
    { phim: 'W A S D', viec: 'Đi' },
    { phim: 'Shift', viec: 'Chạy' },
    { phim: 'Space', viec: 'Nhảy' },
    { phim: 'G', viec: 'Đổi nam, nữ' },
    { hinh: 'conLan', viec: 'Lăn để gần, xa' },
    { phim: '0', viec: 'Về toàn cảnh' },
  ],
  freecam: [
    { hinh: 'chuotTrai', viec: 'Kéo để xoay' },
    { phim: 'W A S D', viec: 'Bay' },
    { phim: 'E Q', viec: 'Lên, xuống' },
    { phim: 'Shift', viec: 'Nhanh' },
    { hinh: 'conLan', viec: 'Lăn để đổi tốc độ' },
    { phim: '0', viec: 'Về toàn cảnh' },
  ],
};
const GOI_Y_TAY: Readonly<Record<TenCheDo, HuongDan>> = {
  trencao: [
    { hinh: 'motNgon', viec: 'Kéo để xoay' },
    { hinh: 'haiNgon', viec: 'Hai ngón: dời, phóng to' },
  ],
  dibo: [
    { hinh: 'canAo', viec: 'Đi' },
    { hinh: 'motNgon', viec: 'Kéo để xoay' },
  ],
  freecam: [
    { hinh: 'canAo', viec: 'Bay' },
    { hinh: 'motNgon', viec: 'Kéo để xoay' },
  ],
};
/** Đang ở trong một phòng (vẫn là chế độ trên cao). */
const GOI_Y_PHONG: HuongDan = [
  { hinh: 'chuotTrai', viec: 'Kéo để nhìn quanh' },
  { hinh: 'conLan', viec: 'Lăn để phóng to' },
  { phim: '2', viec: 'Thăm quan từ cửa phòng' },
  { phim: '1', viec: 'Ra ngoài' },
];
const GOI_Y_PHONG_TAY: HuongDan = [
  { hinh: 'motNgon', viec: 'Kéo để nhìn quanh' },
  { hinh: 'haiNgon', viec: 'Chụm để phóng to' },
];
/** Bay được chừng này phần chuyến vào phòng thì coi như đã qua cửa. */
const QUA_CUA = 0.6;
/** Ra khỏi phòng nhanh hơn lúc vào chừng này lần. */
const RA_NHANH = 0.5;
/** Khi đi bộ mà con trỏ đang bị khóa. */
const GOI_Y_KHOA: HuongDan = [
  { hinh: 'diChuot', viec: 'Di để xoay' },
  { phim: 'W A S D', viec: 'Đi' },
  { phim: 'Shift', viec: 'Chạy' },
  { phim: 'Space', viec: 'Nhảy' },
  { phim: 'G', viec: 'Đổi nam, nữ' },
  { hinh: 'conLan', viec: 'Lăn để gần, xa' },
  { phim: 'Esc', viec: 'Hiện con trỏ' },
  { phim: '0', viec: 'Về toàn cảnh' },
];

/**
 * Tham quan trong scene riêng của một cơ sở: nhìn từ trên cao, thăm quan (đi bộ) hoặc freecam (phím 1, 2, 3), phím 0 về toàn cảnh.
 * Nằm trong prefab KhungThamQuan. Scene cần một object CoSo có con ChoDung; tên scene là tên cơ sở bên toàn cảnh.
 */
export default class ThamQuan extends Script {
  static fields = {
    giayBay: { label: 'Thời gian bay (giây)', min: 0, step: 0.1 },
    giayVaoPhong: { label: 'Thời gian bay vào phòng (giây)', min: 0, step: 0.1 },
  };

  giayBay = 1.2;
  giayVaoPhong = 5;

  _ten: TenCheDo | null = null;
  _cheDo!: Record<TenCheDo, CheDo>;
  _diBo!: DiBo;
  _coSo!: Object3D;
  _may!: MayQuay;
  _chuot!: Chuot;
  _giaoDien: GiaoDien | null = null;
  _chiDan: ChiDan | null = null;
  _trenCao!: TrenCao;
  _xem!: XemPhong;
  /** Chuyến bay đang chạy dài chừng này giây. */
  _giay = 0;
  _dangDi = false;
  /** Con trỏ đang bị khóa. Chỉ khi đi bộ. */
  _khoa = false;

  start() {
    const { game, object } = this;
    this._chuot = new Chuot(this.input);
    // Creeper chạy scene đang mở trong editor. Chưa qua scene nào thì là vừa vào game: luôn bắt đầu ở toàn cảnh
    if (!nhoLai(game).coSo) {
      this._dangDi = true;
      void sangCanh(game, TOAN_CANH, 'Đại học Lạc Hồng', true);
      return;
    }
    const coSo = game.find('CoSo'), camera = game.find('Camera', object), nguoi = game.find('NguoiChoi', object);
    const diBo = nguoi && game.getScript(nguoi, DiBo);
    const trencao = game.getScript(object, TrenCao), freecam = game.getScript(object, Freecam);
    if (!coSo || !camera || !diBo || !trencao || !freecam) throw new Error('ThamQuan cần object CoSo trong scene; Camera, NguoiChoi có DiBo ở bên trong; TrenCao và Freecam trên cùng object');
    this._coSo = coSo;
    boSocBong(coSo);
    this._diBo = diBo;
    this._trenCao = trencao;
    this._xem = new XemPhong(game);
    this._cheDo = { trencao, dibo: diBo, freecam };
    this._may = new MayQuay(camera, game.find('NangGan', object), game.find('NangXa', object));
    this._chuot.bat();
    // Chỉ khu phố dùng sương này, và nó tự tính theo khoảng cách tới cơ sở (khuPho.ts). Model thì luôn rõ
    datSuong(game, [1e5, 2e5]);
    const hud = game.find('HUD', object);
    if (hud) this._giaoDien = new GiaoDien(game, hud, this.input, this._chuot, () => { if (this._ten) this.veHud(); });
    if (this._giaoDien) {
      const phong: PhongBan[] = [];
      coSo.traverse((vat) => { const p = game.getScript(vat, PhongBan); if (p) phong.push(p); });
      this._giaoDien.themPhong(phong, (p) => this.chonPhong(p));
      this._chiDan = new ChiDan(game, this._giaoDien.khung, phong);
    }
    this._giaoDien?.themNguoi((gioi) => this.doiNguoi(gioi));
    this._giaoDien?.dangChonNguoi(diBo.gioi);
  }

  destroy() {
    this._giaoDien?.tat();
    this._chuot.tat();
    datSuong(this.game, null);
    boHinh(this.game.root);
  }

  update(dt: number) {
    if (dt <= 0 || !this._may) return;
    const { input, _may: may } = this;
    if (!this._ten) {
      const nho = nhoLai(this.game);
      this.chuyen(nho.cheDo ?? 'trencao');
      may.phan = 1; // scene vừa mở thì đứng sẵn ở đích
    }
    CHE_DO.forEach((ten, i) => { if (input.pressed(`Digit${i + 1}`)) this.chuyen(ten); });
    if (input.pressed('Digit0')) this.veToanCanh();
    if (this._ten === 'dibo' && input.pressed('KeyG')) this.doiNguoi(this._diBo.gioi === 'nam' ? 'nu' : 'nam');
    this._diBo.diChuyen(dt, this._ten === 'dibo' ? this._chuot : null);
    const { _xem: xem } = this;
    if (xem.dang) xem.capNhat(may.dich, this._chuot);
    else this._cheDo[this._ten!].capNhat(dt, may.dich, this._chuot);
    may.gocMo = xem.dang ? xem.gocMo(this.game.camera.aspect) : may.gocSan;
    may.capNhat(dt, this._giay);
    if (this._chiDan) this._chiDan.tat = !!xem.dang && may.phan > 0.5;
    this._chiDan?.capNhat(dt, may.hienTai, this._ten === 'dibo' ? this._diBo.object.position : null);
    if (input.mouseCaptured !== this._khoa) this.veHud();
  }

  chuyen(ten: TenCheDo) {
    if (this._dangDi) return;
    if (ten === 'dibo' && !this._giaoDien?.dung) this.khoaChuot();
    else this.input.releaseMouse();
    if (ten === this._ten && ten !== 'trencao') return;
    const vuaToi = this._ten === null;
    this._ten = ten;
    this._chuot.bo();
    const trongPhong = this._xem.dang !== null, duongRa = this._xem.ra(this._may.phan > QUA_CUA);
    // Sang thăm quan thì chỉ bay ra tới cửa, nhân vật đứng ở đó
    this._may.bay(ten === 'trencao' ? duongRa : ten === 'dibo' ? duongRa.slice(0, -1) : []);
    this._giay = trongPhong && ten === 'trencao' ? this.giayVaoPhong * RA_NHANH : this.giayBay;
    this._cheDo[ten].vao(this._may.hienTai, this._coSo, vuaToi);
    const chon = this._chiDan?.dich, cua = chon && truocCua(chon);
    if (ten === 'dibo' && cua) {
      this._diBo.toi(cua);
      this.datPhong(null);
    } else if (trongPhong && ten === 'trencao') this.datPhong(null);
    this.veHud();
  }

  private datPhong(phong: PhongBan | null) {
    if (this._chiDan) this._chiDan.dich = phong;
    this._giaoDien?.dangChonPhong(phong);
  }

  /** Bấm một phòng trong bảng: bay từ từ qua cửa vào xem bên trong. Bấm lần nữa là ra. Phòng chưa đặt góc nhìn thì chỉ nhìn cửa từ trên cao. */
  private chonPhong(phong: PhongBan) {
    if (!this._chiDan || this._dangDi) return;
    const vaoDuoc = XemPhong.co(phong), thoi = this._chiDan.dich === phong && (!vaoDuoc || this._xem.dang === phong);
    if (vaoDuoc && !thoi) {
      // Đang ở phòng khác thì đường dài hơn: ra cửa bên này rồi vào cửa bên kia
      const oTrong = this._xem.dang !== null && this._may.phan > QUA_CUA;
      this._giay = this.giayVaoPhong * (oTrong ? 1.3 : 1);
      this._ten = 'trencao';
      this._chuot.bo();
      this._may.bay(this._xem.vao(phong, oTrong, this._may.hienTai.viTri));
      this.datPhong(phong);
      this.veHud();
      return;
    }
    if (thoi && this._xem.dang) return this.chuyen('trencao');
    this.datPhong(thoi ? null : phong);
    if (this._xem.dang || thoi || this._ten !== 'trencao') this.chuyen('trencao');
    if (thoi) return;
    const ra = phong.object.getWorldDirection(new Vector3());
    this._trenCao.nhin(phong.object.getWorldPosition(new Vector3()), MathUtils.radToDeg(Math.atan2(ra.x, ra.z)));
  }

  private doiNguoi(gioi: Gioi) {
    this._diBo.doiNguoi(gioi);
    this._giaoDien?.dangChonNguoi(gioi);
  }

  /** Khóa con trỏ để di chuột là xoay. Trình duyệt chỉ cho khóa ngay sau khi bấm; chưa được thì cú bấm tới vào cảnh sẽ khóa. */
  private khoaChuot() {
    this.input.captureMouse();
    const nut = this.game.find('HUD/DanhSach', this.object);
    const canh = nut && this.game.ui(nut)?.element.closest('.creeper-ui')?.parentElement?.querySelector('canvas');
    if (canh && !this.input.mouseCaptured) (canh.requestPointerLock() as Promise<void> | undefined)?.catch(() => {});
  }

  /** Sang scene của cơ sở khác, giữ nguyên chế độ đang dùng. */
  toiCoSo(ten: string) {
    if (ten === this.game.sceneName) this.chuyen('trencao');
    else this.di(ten, chuThuong(this.tenCoSo(ten)));
  }

  veToanCanh() {
    this.di(TOAN_CANH, 'Đại học Lạc Hồng');
  }

  private di(scene: string, chu: string) {
    if (this._dangDi) return;
    this._dangDi = true;
    const nho = nhoLai(this.game);
    nho.cheDo = this._ten ?? undefined;
    nho.coSo = this.game.sceneName;
    this.input.releaseMouse();
    void sangCanh(this.game, scene, chu);
  }

  /** Tên hiện trên nút của cơ sở trong danh sách. */
  private tenCoSo(ten: string): string {
    const nut = this.game.find(`HUD/DanhSach/${ten}`, this.object);
    return (nut && this.game.ui(nut)?.text) || ten;
  }

  private veHud() {
    this._khoa = this.input.mouseCaptured;
    if (this._xem.dang) this._giaoDien?.cheDo(this._ten!, GOI_Y_PHONG_TAY, GOI_Y_PHONG);
    else this._giaoDien?.cheDo(this._ten!, GOI_Y_TAY[this._ten!], this._khoa ? GOI_Y_KHOA : GOI_Y[this._ten!]);
  }
}
