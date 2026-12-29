// Đọc các file FBX của Mixamo (tải kèm "In Place") trong thư mục này rồi ghi scripts/dongTac.ts:
// góc xoay của từng khớp trong nhanVat.ts theo thời gian, dùng chung cho nam và nữ.
// Chạy: bun congCu/taoDongTac.ts
// Thêm động tác: bỏ file FBX vào đây, thêm tên vào CLIP, chạy lại.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { AnimationMixer, Quaternion, Vector3, type AnimationClip, type Group, type Object3D } from '../../creeper/node_modules/three';
import { FBXLoader } from '../../creeper/node_modules/three/examples/jsm/loaders/FBXLoader.js';

const CLIP = ['Walking', 'Running'];

/** Khớp của ta → xương Mixamo, khớp cha, và xương kế tiếp nếu là khúc tay chân (của ta luôn thẳng xuống lúc nghỉ). */
const KHOP: readonly (readonly [ten: string, xuong: string, cha: string | null, ke?: string])[] = [
  ['Hong', 'Hips', null], ['Than', 'Spine2', 'Hong'], ['Dau', 'Head', 'Than'],
  ...(['Trai', 'Phai'] as const).flatMap((ben) => {
    const b = ben === 'Trai' ? 'Left' : 'Right';
    return [
      [`Tay${ben}`, `${b}Arm`, 'Than', `${b}ForeArm`], [`Khuyu${ben}`, `${b}ForeArm`, `Tay${ben}`, `${b}Hand`], [`CoTay${ben}`, `${b}Hand`, `Khuyu${ben}`, `${b}HandMiddle1`],
      [`Dui${ben}`, `${b}UpLeg`, 'Hong', `${b}Leg`], [`Goi${ben}`, `${b}Leg`, `Dui${ben}`, `${b}Foot`], [`Ban${ben}`, `${b}Foot`, `Goi${ben}`], [`Mui${ben}`, `${b}ToeBase`, `Ban${ben}`],
    ] as [string, string, string, string?][];
  }),
];

const tron = (v: number, so = 4) => Number(v.toFixed(so)) || 0;

function doc(ten: string) {
  const b = readFileSync(path.join(import.meta.dirname, `${ten}.fbx`));
  const goc = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, '') as Group;
  const clip = goc.animations.reduce((a: AnimationClip, c: AnimationClip) => (c.tracks.length > a.tracks.length ? c : a));
  const xuong = (x: string): Object3D => goc.getObjectByName(`mixamorig${x}`)!;
  const cho = (x: string) => xuong(x).getWorldPosition(new Vector3()), xoay = (x: string) => xuong(x).getWorldQuaternion(new Quaternion());
  const hang = () => cho('LeftUpLeg').add(cho('RightUpLeg')).multiplyScalar(0.5);

  // Lúc nghỉ: từ hướng xương của ta tới hướng xương Mixamo
  goc.updateMatrixWorld(true);
  const nghi = new Map(KHOP.map(([ta, x, , ke]) => {
    const huong = ke ? cho(ke).sub(cho(x)).normalize() : null;
    return [ta, { nguoc: xoay(x).invert(), chinh: huong ? new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), huong) : new Quaternion() }];
  }));
  const cao = hang().y;

  const mixer = new AnimationMixer(goc);
  mixer.clipAction(clip).play();
  const buoc = Math.round(clip.duration * 30), khop: Record<string, number[]> = {}, hong: number[] = [];
  const truoc = new Map<string, Quaternion>(), chan: { y: number; z: number }[][] = [[], []];
  for (let i = 0; i <= buoc; i++) {
    // Khung cuối trùng khung đầu, để lặp không giật
    mixer.setTime(i === buoc ? 0 : (i / buoc) * clip.duration);
    goc.updateMatrixWorld(true);
    const that = new Map<string, Quaternion>();
    for (const [ta, x, cha] of KHOP) {
      const { nguoc, chinh } = nghi.get(ta)!;
      const q = xoay(x).multiply(nguoc).multiply(chinh);
      that.set(ta, q);
      const rieng = cha ? that.get(cha)!.clone().invert().multiply(q) : q.clone(), cu = truoc.get(ta);
      if (cu && cu.dot(rieng) < 0) rieng.set(-rieng.x, -rieng.y, -rieng.z, -rieng.w);
      truoc.set(ta, rieng);
      (khop[ta] ??= []).push(...rieng.toArray().map((v) => tron(v)));
    }
    hong.push(...hang().divideScalar(cao).toArray().map((v) => tron(v)));
    ['Left', 'Right'].forEach((b, j) => chan[j]!.push({ y: cho(`${b}ToeBase`).y / cao, z: cho(`${b}ToeBase`).z / cao }));
  }
  // Bàn chân đang chạm đất trôi ngược bao nhanh: đó là tốc độ đi tới của động tác
  const dt = clip.duration / buoc, troi = chan.flatMap((c) => c.slice(1).flatMap((p, i) => (Math.max(p.y, c[i]!.y) < 0.03 ? [(c[i]!.z - p.z) / dt] : []))).sort((a, b) => a - b);
  return { dai: tron(clip.duration), tocDo: tron(troi[Math.floor(troi.length / 2)] ?? 0, 3), hong, khop };
}

const ra = Object.fromEntries(CLIP.map((ten) => [ten, doc(ten)]));
for (const [ten, c] of Object.entries(ra)) console.log(ten, `${c.dai}s`, `${c.tocDo} lần chiều dài chân mỗi giây`, 'háng cao', Math.min(...c.hong.filter((_, i) => i % 3 === 1)), Math.max(...c.hong.filter((_, i) => i % 3 === 1)));
const dong = (v: number[]) => `[${v.join(',')}]`;
writeFileSync(path.join(import.meta.dirname, '../scripts/dongTac.ts'), `// Sinh bởi congCu/taoDongTac.ts từ các file FBX của Mixamo, đừng sửa tay.
export interface DongTac {
  /** Giây. */
  readonly dai: number;
  /** Tốc độ đi tới mà bàn chân không trượt, tính bằng chiều dài chân mỗi giây. */
  readonly tocDo: number;
  /** Chỗ của khớp háng (x, y, z), chiều dài chân là 1. */
  readonly hong: readonly number[];
  /** Góc xoay (quaternion x, y, z, w) của từng khớp trong nhanVat.ts, các khung cách đều. */
  readonly khop: Readonly<Record<string, readonly number[]>>;
}

export const DONG_TAC: Readonly<Record<${CLIP.map((c) => `'${c}'`).join(' | ')}, DongTac>> = {
${Object.entries(ra).map(([ten, c]) => `  ${ten}: {
    dai: ${c.dai}, tocDo: ${c.tocDo},
    hong: ${dong(c.hong)},
    khop: {
${Object.entries(c.khop).map(([k, v]) => `      ${k}: ${dong(v)},`).join('\n')}
    },
  },`).join('\n')}
};
`);
