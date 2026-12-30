import type { Game } from 'creeper';
import { Euler, MathUtils, Object3D, Quaternion, Vector3 } from 'three';
import type { Chuot, TuThe } from './cheDo';
import { huongToi, theoDuong, type ChoQua } from './mayQuay';
import type PhongBan from './PhongBan';

/** Góc mở của ống kính trong phòng (độ). Màn hình dọc thì mở rộng hơn cho khỏi chỉ thấy một khe. */
const [GOC, GOC_DOC] = [62, 78];
/** Lăn hoặc chụm thì phóng to, thu nhỏ trong khoảng này (lần). */
const PHONG_TO = [0.45, 1.15] as const;
type Don = readonly [xa: number, cao: number, ngang: number];
/** Bay tới trước cửa rồi mới vào: cách cửa bao xa, cao hơn sàn bao nhiêu, lệch sang bên bao nhiêu (m). Lấy chỗ đầu tiên mà đường bay không vướng cây, mái hiên. */
const DON: readonly Don[] = [0, 3, -3, 6, -6, 9, -9].flatMap((ngang) => [6.5, 5, 8, 10, 13, 16, 3.5].flatMap((xa) => [2.6, 2, 3.4].map((cao) => [xa, cao, ngang] as const)));
/** Tầm mắt khi đi qua cửa, và phải vào sâu chừng nào mới tính là đã qua cửa (m). */
const [TAM_MAT, QUA_CUA] = [1.6, 1];
/** Lúc bay thì nhìn vào điểm ở sau cửa chừng này mét. */
const NHIN_SAU = 6;
/** Dò đường bay có vướng gì không bằng chừng này đoạn thẳng. */
const SO_DOAN = 60;
const NHAY = 0.0022;

const choDon = (cua: Vector3, ngoai: Vector3, [xa, cao, ngang]: Don) =>
  new Vector3(cua.x + ngoai.x * xa + ngoai.z * ngang, cua.y + cao - TAM_MAT, cua.z + ngoai.z * xa - ngoai.x * ngang);

/** Chỗ đứng ngay trước cửa phòng, quay mặt vào cửa. */
export const truocCua = (phong: PhongBan) => phong.object.getObjectByName('TruocCua') ?? null;

/** Đứng trong một phòng nhìn quanh. Camera đi qua cửa chứ không xuyên tường. */
export class XemPhong {
  /** Phòng đang xem. */
  dang: PhongBan | null = null;
  private readonly cho = new Vector3();
  private quay = 0;
  private doc = 0;
  private to = 1;
  /** Chỗ đón đã chọn trước cửa từng phòng, để lúc ra đi lại đường cũ. */
  private readonly don = new Map<PhongBan, Don>();

  constructor(private readonly game: Game) {}

  /** Phòng này có đặt góc nhìn bên trong không. */
  static co(phong: PhongBan): boolean {
    return !!phong.object.getObjectByName('GocNhin') && !!truocCua(phong);
  }

  /** Vào một phòng, trả về những chỗ camera phải bay qua: ra khỏi phòng cũ (nếu `oTrong`) rồi qua cửa phòng mới. `tu` là chỗ camera đang đứng. */
  vao(phong: PhongBan, oTrong: boolean, tu: Vector3): ChoQua[] {
    const qua = this.ra(oTrong);
    this.don.set(phong, this.timDon(phong, qua.length ? qua : [{ viTri: tu.clone(), huong: new Quaternion() }]));
    this.dang = phong;
    const goc = phong.object.getObjectByName('GocNhin')!;
    goc.getWorldPosition(this.cho);
    const huong = new Euler().setFromQuaternion(goc.getWorldQuaternion(new Quaternion()), 'YXZ');
    [this.quay, this.doc, this.to] = [huong.y, huong.x, 1];
    return [...qua, ...this.duongVao(phong)];
  }

  /** Rời phòng, trả về những chỗ camera phải bay qua để ra ngoài. `oTrong`: camera đã vào tới trong phòng chứ không phải đang bay dở bên ngoài. */
  ra(oTrong: boolean): ChoQua[] {
    const { dang } = this;
    this.dang = null;
    return dang && oTrong ? this.duongVao(dang).reverse() : [];
  }

  /** Giữa cửa ở tầm mắt, và hướng từ cửa ra ngoài. */
  private cua(phong: PhongBan): { cua: Vector3; ngoai: Vector3 } {
    const { y } = truocCua(phong)!.getWorldPosition(new Vector3());
    return { cua: phong.object.getWorldPosition(new Vector3()).setY(y + TAM_MAT), ngoai: phong.object.getWorldDirection(new Vector3()).setY(0).normalize() };
  }

  /** `truoc` là những chỗ camera bay qua trước khi tới đây. */
  private timDon(phong: PhongBan, truoc: readonly ChoQua[]): Don {
    const { cua, ngoai } = this.cua(phong), { physics } = this.game, may = new Object3D(), huong = new Quaternion();
    const thoang = (don: Don) => {
      const diem = [...truoc, { viTri: choDon(cua, ngoai, don), huong }, { viTri: cua.clone().addScaledVector(ngoai, QUA_CUA), huong }];
      const cu = diem[0]!.viTri.clone(), doan = new Vector3();
      for (let i = 1; i <= SO_DOAN; i++) {
        theoDuong(diem, i / SO_DOAN, may);
        const dai = doan.subVectors(may.position, cu).length();
        // Dò cả hai chiều, vì lưới chỉ chặn tia đi vào mặt trước
        if (dai > 0.001 && (physics.raycast(cu, doan.divideScalar(dai), dai) || physics.raycast(may.position, doan.negate(), dai))) return false;
        cu.copy(may.position);
      }
      return true;
    };
    return DON.find(thoang) ?? DON[0]!;
  }

  /** Từ ngoài tới sát trong cửa, luôn nhìn vào cửa. */
  private duongVao(phong: PhongBan): ChoQua[] {
    const { cua, ngoai } = this.cua(phong);
    const nhin = cua.clone().addScaledVector(ngoai, -NHIN_SAU);
    const qua = (viTri: Vector3): ChoQua => ({ viTri, huong: huongToi(viTri, nhin), nhin });
    const thang = (xa: number) => qua(cua.clone().addScaledVector(ngoai, xa));
    const sau = phong.object.getObjectByName('GocNhin')!.getWorldPosition(new Vector3()).sub(cua).dot(ngoai);
    return [qua(choDon(cua, ngoai, this.don.get(phong) ?? DON[0]!)), thang(QUA_CUA), ...(sau < -QUA_CUA * 1.5 ? [{ ...thang(-QUA_CUA), nhin: undefined }] : [])]; // qua cửa rồi thì quay sang góc nhìn trong phòng
  }

  /** Góc mở của ống kính (độ) lúc này. */
  gocMo(tiLe: number): number {
    return (tiLe < 1 ? GOC_DOC : GOC) * this.to;
  }

  capNhat({ viTri, huong }: TuThe, chuot: Chuot): void {
    // Kéo thì cảnh đi theo tay, phóng to thì xoay chậm lại
    const xoay = chuot.xoay(2.2);
    this.quay += xoay.x * NHAY * this.to;
    this.doc = MathUtils.clamp(this.doc + xoay.y * NHAY * this.to, -1.3, 1.3);
    this.to = MathUtils.clamp(this.to * Math.exp(chuot.lan() * 0.0008), ...PHONG_TO);
    viTri.copy(this.cho);
    huong.setFromEuler(new Euler(this.doc, this.quay, 0, 'YXZ'));
  }
}
