// Đọc hình trong file .glb (không nén, nén Draco hoặc Meshopt), dùng chung cho các công cụ ở đây.
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { Matrix4, Quaternion, Vector3 } from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export interface Nut {
  readonly ten: string;
  /** Các tam giác của từng phần, 9 số một tam giác, trong hệ tọa độ của nút. */
  readonly tamGiac: readonly Float32Array[];
  /** Tên vật liệu của từng phần. */
  readonly chat: readonly string[];
  /** Phần nào vẽ cả hai mặt: không phân biệt được trong với ngoài nhà bằng mặt sau. */
  readonly haiMat: readonly boolean[];
  /** Mọi chỗ nó được đặt, trong hệ tọa độ của model. */
  readonly cho: readonly Matrix4[];
  /** Xếp lặp lại (instancing): đồ đạc, cây, vỏ phòng học. */
  readonly lap: boolean;
}

const libs = join(import.meta.dir, '../../creeper/node_modules/three/examples/jsm/libs/draco/gltf/draco_decoder.js');

export async function docGlb(file: string): Promise<Nut[]> {
  const tep = Buffer.from(await Bun.file(file).arrayBuffer());
  const dai = tep.readUInt32LE(12);
  const gltf = JSON.parse(tep.toString('utf8', 20, 20 + dai));
  const khoi = tep.subarray(20 + dai + 8);
  await MeshoptDecoder.ready;
  const daGiai = new Map<number, Buffer>();
  const doanBo = (i: number): Buffer => {
    const { byteOffset = 0, byteLength, extensions } = gltf.bufferViews[i];
    const nen = extensions?.EXT_meshopt_compression;
    if (!nen) return khoi.subarray(byteOffset, byteOffset + byteLength);
    if (!daGiai.has(i)) {
      const ra = new Uint8Array(nen.count * nen.byteStride), tu = nen.byteOffset ?? 0;
      MeshoptDecoder.decodeGltfBuffer(ra, nen.count, nen.byteStride, khoi.subarray(tu, tu + nen.byteLength), nen.mode, nen.filter);
      daGiai.set(i, Buffer.from(ra.buffer));
    }
    return daGiai.get(i)!;
  };
  /** Các số của một accessor; số nguyên đã chuẩn hóa thì đổi về -1..1. */
  const docAccessor = (i: number): number[][] => {
    const { bufferView, byteOffset = 0, componentType, count, type, normalized } = gltf.accessors[i];
    const [co, doc, chia] = ({
      5120: [1, 'readInt8', 127], 5121: [1, 'readUInt8', 255], 5122: [2, 'readInt16LE', 32767], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 1], 5126: [4, 'readFloatLE', 1],
    } as const)[componentType as 5120];
    const moi = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[type as 'VEC3'], du = doanBo(bufferView), buoc = gltf.bufferViews[bufferView].byteStride ?? moi * co;
    return Array.from({ length: count }, (_, n) => Array.from({ length: moi }, (_, k) => du[doc](byteOffset + n * buoc + k * co) / (normalized ? chia : 1)));
  };
  // Bộ giải nén của three.js là script cho trình duyệt, không phải module
  const draco = await new Function('require', '__dirname', `${await Bun.file(libs).text()}; return DracoDecoderModule;`)(createRequire(libs), dirname(libs))();

  /** Các đỉnh theo từng tam giác, của một phần model. */
  const docTamGiac = (phan: { mode?: number; indices?: number; attributes: { POSITION: number }; extensions?: { KHR_draco_mesh_compression?: { bufferView: number; attributes: { POSITION: number } } } }): Float32Array => {
    const nen = phan.extensions?.KHR_draco_mesh_compression;
    if ((phan.mode ?? 4) !== 4) return new Float32Array();
    if (!nen) {
      const dinh = docAccessor(phan.attributes.POSITION);
      return Float32Array.from((phan.indices === undefined ? dinh.map((_, i) => i) : docAccessor(phan.indices).flat()).flatMap((i) => dinh[i]!));
    }
    const giai = new draco.Decoder(), du = doanBo(nen.bufferView), luoi = new draco.Mesh();
    if (!giai.DecodeArrayToMesh(new Int8Array(du), du.length, luoi).ok()) throw new Error('không giải nén được');
    const so = new draco.DracoFloat32Array(), mat = new draco.DracoInt32Array();
    giai.GetAttributeFloatForAllPoints(luoi, giai.GetAttributeByUniqueId(luoi, nen.attributes.POSITION), so);
    const kq = new Float32Array(luoi.num_faces() * 9);
    for (let f = 0; f < luoi.num_faces(); f++) {
      giai.GetFaceFromMesh(luoi, f, mat);
      for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) kq[f * 9 + c * 3 + k] = so.GetValue(mat.GetValue(c) * 3 + k);
    }
    return kq;
  };
  const docSo = (i: number | undefined) => (i === undefined ? null : docAccessor(i));
  const ghep = (t: readonly number[] = [0, 0, 0], r: readonly number[] = [0, 0, 0, 1], s: readonly number[] = [1, 1, 1]) =>
    new Matrix4().compose(new Vector3().fromArray(t), new Quaternion().fromArray(r), new Vector3().fromArray(s));

  const ra: Nut[] = [];
  const duyet = (i: number, cha: Matrix4) => {
    const nut = gltf.nodes[i];
    const the = cha.clone().multiply(nut.matrix ? new Matrix4().fromArray(nut.matrix) : ghep(nut.translation, nut.rotation, nut.scale));
    if (nut.mesh !== undefined) {
      const lap = nut.extensions?.EXT_mesh_gpu_instancing?.attributes;
      const dat = docSo(lap?.TRANSLATION), xoay = docSo(lap?.ROTATION), co = docSo(lap?.SCALE);
      const so = (dat ?? xoay ?? co)?.length ?? 1;
      ra.push({
        ten: nut.name, lap: !!lap, tamGiac: gltf.meshes[nut.mesh].primitives.map(docTamGiac),
        chat: gltf.meshes[nut.mesh].primitives.map((q: { material?: number }) => gltf.materials?.[q.material ?? -1]?.name ?? ''),
        haiMat: gltf.meshes[nut.mesh].primitives.map((q: { material?: number }) => !!gltf.materials?.[q.material ?? -1]?.doubleSided),
        cho: Array.from({ length: so }, (_, n) => the.clone().multiply(ghep(dat?.[n], xoay?.[n], co?.[n]))),
      });
    }
    for (const con of nut.children ?? []) duyet(con, the);
  };
  for (const i of gltf.scenes[gltf.scene ?? 0].nodes) duyet(i, new Matrix4());
  return ra;
}
