// Các clip cho Animator của hai nhân vật: Walking và Running lấy từ Mixamo (dongTac.ts), Idle và Jump đặt bằng tay ở đây.
import { AnimationClip, Euler, MathUtils, Quaternion, QuaternionKeyframeTrack, VectorKeyframeTrack } from 'three';
import { DONG_TAC } from './dongTac';
import type { Gioi, Xuong } from './nhanVat';

type Goc = readonly [x: number, y: number, z: number];
interface TuThe { readonly luc: number; readonly khop: Readonly<Record<string, Goc>>; readonly hong: Goc }

const BEN = [['Trai', 1], ['Phai', -1]] as const;
const KHOP = Object.keys(DONG_TAC.Walking.khop);
const xoay = (g: Goc) => new Quaternion().setFromEuler(new Euler(...g));
const cachDeu = (n: number, dai: number) => Array.from({ length: n }, (_, i) => (i / (n - 1)) * dai);

/** Động tác Mixamo. `dang`: tay nữ dang thêm một chút để không chạm váy. */
function tuMixamo(ten: keyof typeof DONG_TAC, x: Xuong, dang: number): AnimationClip {
  const { dai, hong, khop } = DONG_TAC[ten], luc = cachDeu(hong.length / 3, dai);
  return new AnimationClip(ten, dai, [
    new VectorKeyframeTrack('Hong.position', luc, hong.map((v) => v * x.hang)),
    ...Object.entries(khop).map(([k, v]) => {
      const ben = BEN.find(([b]) => k === `Tay${b}`);
      const them = ben && dang ? xoay([0, 0, ben[1] * dang]) : null;
      return new QuaternionKeyframeTrack(`${k}.quaternion`, luc, them ? luc.flatMap((_, i) => them.clone().multiply(new Quaternion().fromArray(v, i * 4)).toArray()) : [...v]);
    }),
  ]);
}

function tuTuThe(ten: string, dai: number, khung: readonly TuThe[]): AnimationClip {
  const luc = khung.map((k) => k.luc);
  return new AnimationClip(ten, dai, [
    new VectorKeyframeTrack('Hong.position', luc, khung.flatMap((k) => k.hong)),
    ...KHOP.map((ten) => new QuaternionKeyframeTrack(`${ten}.quaternion`, luc, khung.flatMap((k) => xoay(k.khop[ten] ?? [0, 0, 0]).toArray()))),
  ]);
}

/** Đứng thở. Nam đứng vững hai chân; nữ dồn về một chân, chân kia chùng gối. */
function dung(gioi: Gioi, x: Xuong): AnimationClip {
  const nu = gioi === 'nu', DAI = 5.4, nghieng = nu ? 0.05 : 0;
  const luc = (t: number): TuThe => {
    const tho = Math.sin((t / DAI) * Math.PI * 2), khop: Record<string, Goc> = { Hong: [0, 0, nghieng], Than: [tho * 0.012, 0, -nghieng * 1.25], Dau: [-tho * 0.008, 0, nghieng * 0.25] };
    let cao = 0;
    for (const [ben, b] of BEN) {
      const dui = nu && b < 0 ? 0.16 : 0, goi = dui * 1.9;
      khop[`Dui${ben}`] = [-dui, b * (nu ? 0.05 : 0.2), -nghieng + (nu ? 0 : b * 0.035)];
      khop[`Goi${ben}`] = [goi, 0, 0];
      khop[`Ban${ben}`] = [dui - goi, 0, 0];
      khop[`Tay${ben}`] = [-tho * 0.012, 0, b * ((nu ? 0.13 : 0.15) + tho * 0.012)];
      khop[`Khuyu${ben}`] = [-0.16, 0, b * (nu ? 0.1 : -0.03)];
      cao = Math.max(cao, x.dui * Math.cos(dui) + x.cang * Math.cos(dui - goi) + x.coChan - b * x.rongHang * Math.sin(nghieng));
    }
    return { luc: t, khop, hong: [nu ? 0.018 : 0, cao, 0] };
  };
  return tuTuThe('Idle', DAI, cachDeu(9, DAI).map(luc));
}

/** Bật lên, co một gối, rồi duỗi chân chờ chạm đất. Rơi lâu hơn thì giữ tư thế cuối. */
function nhay(x: Xuong): AnimationClip {
  const luc = (t: number, trai: readonly [dui: number, goi: number, mui: number], phai: readonly [number, number, number], tay: number, nga: number): TuThe => {
    const khop: Record<string, Goc> = { Than: [nga, 0, 0], Dau: [-nga * 0.7, 0, 0] };
    for (const [ben, b] of BEN) {
      const [dui, goi, mui] = b > 0 ? trai : phai;
      khop[`Dui${ben}`] = [-dui, b * 0.06, b * 0.03];
      khop[`Goi${ben}`] = [goi, 0, 0];
      khop[`Ban${ben}`] = [mui, 0, 0];
      khop[`Tay${ben}`] = [-0.35 * tay, 0, b * (0.15 + 0.55 * tay)];
      khop[`Khuyu${ben}`] = [-0.2 - 0.5 * tay, 0, 0];
    }
    return { luc: t, khop, hong: [0, x.hang, 0] };
  };
  return tuTuThe('Jump', 0.72, [
    luc(0, [0.1, 0.15, 0.55], [-0.12, 0.1, 0.6], 0.3, 0.06),
    luc(0.2, [0.8, 1.1, 0.4], [0.02, 0.6, 0.5], 1, 0.1),
    luc(0.5, [0.55, 0.8, 0.2], [0.12, 0.45, 0.35], 0.9, 0.06),
    luc(0.72, [0.3, 0.42, 0.08], [0.16, 0.34, 0.12], 0.5, 0.08),
  ]);
}

/** Tóc dài hất ra sau và nhún theo từng bước. */
function toc(clip: AnimationClip, lui: number, nhun: number): AnimationClip {
  const luc = cachDeu(9, clip.duration);
  clip.tracks.push(new QuaternionKeyframeTrack('TocDai.quaternion', luc, luc.flatMap((t) => {
    const pha = (t / clip.duration) * Math.PI * 2;
    return xoay([lui + nhun * Math.sin(pha * 2), 0, nhun * 0.8 * Math.cos(pha)]).toArray();
  })));
  return clip;
}

export function hoatHinh(gioi: Gioi, x: Xuong): AnimationClip[] {
  const nu = gioi === 'nu', dang = nu ? MathUtils.degToRad(6) : 0;
  const clip = [dung(gioi, x), tuMixamo('Walking', x, dang), tuMixamo('Running', x, dang), nhay(x)];
  if (nu) ([[0.005, 0.004], [0.1, 0.025], [0.3, 0.05], [-0.1, 0]] as const).forEach(([lui, nhun], i) => toc(clip[i]!, lui, nhun));
  return clip;
}
