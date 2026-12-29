import { Script } from 'creeper';
import { MathUtils, Vector3, type Object3D } from 'three';
import { MAU } from './mauSac';

interface Nhan {
  readonly goc: Object3D;
  readonly ten: HTMLElement;
  readonly cot: HTMLElement;
  readonly rong: number;
  /** Chiều cao cột đặt trong scene, và đang vẽ. */
  readonly caoGoc: number;
  cao: number;
  x: number;
  y: number;
  gan: number;
}

const CAO_CHU = 20;
const HO = 4;

/** Đặt trên object CoSo: nhãn nào đè lên nhãn khác thì kéo cột mũi tên của nó cao lên. */
export default class XepNhan extends Script {
  _nhan: Nhan[] = [];
  _diem = new Vector3();

  start() {
    this._nhan = this.object.children.flatMap((coSo) => {
      const goc = coSo.getObjectByName('Nhan');
      const ten = goc && this.game.find('Ten', goc), cot = goc && this.game.find('Cot', goc);
      const chu = ten && this.game.ui(ten)?.element, que = cot && this.game.ui(cot)?.element;
      if (!goc || !chu || !que) return [];
      // Nhãn xanh có gạch chân vàng, mũi tên vàng viền xanh, theo màu logo
      chu.style.boxShadow = `inset 0 -2px ${MAU.vang}`;
      const mui = this.game.find('Mui', goc), dau = mui && this.game.ui(mui)?.element;
      if (dau) { dau.style.color = MAU.vang; dau.style.webkitTextStroke = `1px ${MAU.mai}`; }
      const cao = parseFloat(que.style.height);
      return [{ goc, ten: chu, cot: que, rong: parseFloat(chu.style.width), caoGoc: cao, cao, x: 0, y: 0, gan: 0 }];
    });
  }

  update(dt: number) {
    const man = this._nhan[0]?.ten.closest<HTMLElement>('.creeper-ui');
    if (!man) return;
    // Đơn vị của canvas: cạnh ngắn màn hình là 720
    const tiLe = 720 / Math.max(Math.min(man.clientWidth, man.clientHeight), 1);
    const [rong, cao] = [man.clientWidth * tiLe, man.clientHeight * tiLe];
    const thay = this._nhan.filter((n) => {
      if (!n.goc.visible || !n.goc.parent!.visible) return false;
      const { x, y, z } = n.goc.getWorldPosition(this._diem).project(this.game.camera);
      [n.x, n.y, n.gan] = [((x + 1) / 2) * rong, ((1 - y) / 2) * cao, z];
      return z > -1 && z < 1;
    }).sort((a, b) => a.gan - b.gan);

    // Trên điện thoại nhãn to ra cho dễ bấm (giaoDien.ts)
    const to = Number(man.style.getPropertyValue('--nhan')) || 1, caoChu = CAO_CHU * to;
    const daXep: { x: number; day: number; nua: number }[] = [];
    for (const n of thay) {
      let muon = n.caoGoc;
      // Mỗi lần nhảy qua một nhãn có thể vướng nhãn khác, nên dò lại từ đầu
      for (let i = 0; i < daXep.length; i++) {
        const k = daXep[i]!, day = n.y - muon;
        if (Math.abs(k.x - n.x) >= k.nua + (n.rong * to) / 2 + HO || Math.abs(k.day - day) >= caoChu + HO) continue;
        muon = n.y - k.day + caoChu + HO + 0.01;
        i = -1;
      }
      daXep.push({ x: n.x, day: n.y - muon, nua: (n.rong * to) / 2 });
      n.cao = MathUtils.damp(n.cao, muon, 10, dt);
      n.cot.style.height = `${n.cao}px`;
      n.ten.style.transformOrigin = '0 0';
      n.ten.style.scale = String(to);
      n.ten.style.borderRadius = '5px';
      n.ten.style.top = `calc(100% - ${n.cao + 3}px)`;
    }
    // Nhãn thấp nằm trên, để cột của nhãn cao không gạch ngang chữ
    thay.sort((a, b) => a.y - a.cao - (b.y - b.cao)).forEach((n, i) => { n.ten.parentElement!.style.zIndex = String(i); });
  }
}
