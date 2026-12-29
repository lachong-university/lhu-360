// Khu phố quanh từng cơ sở, cho scene riêng của nó: cắt nguyên nhà dân, cây, đường, nước từ bản đồ của toàn cảnh.
// Không có các cơ sở khác: mỗi scene chỉ có cơ sở của nó.
// Gốc tọa độ là tâm cơ sở. Gắn vào component trong creeper.json (mục previews).
import { Box3, CircleGeometry, Color, Group, Mesh, MeshLambertMaterial, Vector2, Vector3 } from 'three';
import { CAY, DAT_CO_SO, DUONG, NHA_DAN, NUOC, SUOI } from './banDo';
import { DAT_MODEL } from './datModel';
import { KhuonLuoi, thanhDiem } from './dungHinh';
import { MAU } from './mauSac';
import { dungHop, nhaRong } from './thanhPho';
import { cachHop } from './vungCoSo';
import { khaiRong } from './vungRong';

/** Cắt mọi thứ cách cơ sở không quá chừng này mét. */
export const BAN_KINH = 200;
/** Từ đây ra tới BAN_KINH thì mờ dần vào màu chân trời, để không thấy mép cắt. */
const BAT_DAU_MO = 145;
/** Cắt dư ra ngoài chỗ đã mờ hẳn, cho mép của nhà và đường không lộ. */
const DU = 20;
/** Mặt đất và nước thấp hơn sân trường một chút, để chỗ nào chồng lên nhau thì sân trường nằm trên. */
const [CAO_DAT, CAO_NUOC, CAO_DUONG] = [-0.07, -0.05, -0.03];
/** Đường dài thì chẻ ra từng khúc rồi mới xét gần xa. */
const KHUC = 20;

/** Sương tính theo khoảng cách tới cơ sở chứ không theo camera. Chỉ có khi scene bật sương, nên lúc sửa trong Creeper vẫn thấy rõ hết. */
function moDan(nhom: Group, { min, max }: Box3): Group {
  const hop = `vec4(${[min.x, min.z, max.x, max.z].map((v) => v.toFixed(2)).join(', ')})`;
  nhom.traverse((vat) => {
    if (!(vat instanceof Mesh)) return;
    const chat = vat.material as MeshLambertMaterial;
    chat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <fog_vertex>', `#ifdef USE_FOG
  vec4 choDat = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    choDat = instanceMatrix * choDat;
  #endif
  choDat = modelMatrix * choDat;
  vec4 hopCoSo = ${hop};
  vFogDepth = distance(choDat.xz, clamp(choDat.xz, hopCoSo.xy, hopCoSo.zw));
#endif`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(${BAT_DAU_MO.toFixed(1)}, ${BAN_KINH.toFixed(1)}, vFogDepth));
#endif`);
    };
    chat.customProgramCacheKey = () => `moDan ${hop}`;
  });
  return nhom;
}

function dung(ma: string): Group {
  const { tam, nha, ranh } = DAT_CO_SO[ma]!;
  const goc = new Vector2(...tam);
  const hop = new Box3().setFromPoints((DAT_MODEL[ma]?.nen ? ranh : nha).flat().map(([x, z]) => new Vector3(x - goc.x, 0, z - goc.y)));
  const gan = (x: number, z: number) => cachHop(hop, x, z) <= BAN_KINH + DU;

  const locHop = (so: readonly number[]) => {
    const ra: number[] = [];
    for (let i = 0; i < so.length; i += 6) {
      const [x, z] = [so[i]! / 10 - goc.x, so[i + 1]! / 10 - goc.y];
      if (gan(x, z)) ra.push(x * 10, z * 10, ...so.slice(i + 2, i + 6));
    }
    return ra;
  };
  const doi = (so: readonly number[]) => thanhDiem(so).map((p) => p.sub(goc));
  /** Những đoạn liền nhau của một đường còn nằm trong bán kính. */
  const catDuong = (so: readonly number[]) => {
    const ra: Vector2[][] = [];
    let doan: Vector2[] = [];
    const diem = doi(so).flatMap((p, i, ds) => {
      const q = ds[i + 1];
      if (!q) return [p];
      const n = Math.max(Math.ceil(p.distanceTo(q) / KHUC), 1);
      return Array.from({ length: n }, (_, k) => p.clone().lerp(q, k / n));
    });
    for (const p of diem) {
      if (gan(p.x, p.y)) doan.push(p);
      else if (doan.length) ra.push(doan.splice(0));
    }
    if (doan.length) ra.push(doan);
    return ra.filter((d) => d.length > 1);
  };

  const nuoc = new KhuonLuoi(), duong = new KhuonLuoi();
  const mauNuoc = new Color(MAU.nuoc), mauDuong = new Color(MAU.duong);
  for (const { ngoai, dao } of NUOC) {
    const bo = doi(ngoai);
    const vien = new Box3().setFromPoints(bo.map(({ x, y }) => new Vector3(x, 0, y)));
    if (vien.intersectsBox(hop.clone().expandByScalar(BAN_KINH + DU))) nuoc.vung(bo, CAO_NUOC, mauNuoc, dao.map(doi));
  }
  for (const { rong, diem } of SUOI) for (const doan of catDuong(diem)) nuoc.dai(doan, rong, CAO_NUOC, mauNuoc);
  for (const { rong, diem } of DUONG) for (const doan of catDuong(diem)) duong.dai(doan, rong, CAO_DUONG, mauDuong);

  const dat = new Mesh(new CircleGeometry(1200, 48).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: MAU.dat }));
  dat.position.y = CAO_DAT;
  const nhaDan = locHop(NHA_DAN);
  const nhom = new Group().add(dat, nuoc.luoi(2), duong.luoi(4), khaiRong(dungHop(nhaDan), nhaRong(nhaDan)), dungHop(locHop(CAY)));
  return moDan(nhom, hop);
}

export const khuCs1 = () => dung('cs1');
export const khuCs2 = () => dung('cs2');
export const khuCs3 = () => dung('cs3');
export const khuCs4 = () => dung('cs4');
export const khuCs5 = () => dung('cs5');
export const khuCs6 = () => dung('cs6');
export const khuDuoc = () => dung('duoc');
export const khuLhbs = () => dung('lhbs');
export const khuGdtc = () => dung('gdtc');
