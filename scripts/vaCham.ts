// Khối va chạm vô hình của đồ đạc trong model. Gắn vào component trong creeper.json (mục previews), đi cùng một Mesh Collider.
import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { DO_DAC as CS1 } from './vaChamCoSo1';
import { DO_DAC as CS4 } from './vaChamCoSo4';
import { DO_DAC as GDTC } from './vaChamCoSoGDTC';

/** Một kiểu đồ: mỗi hộp 6 số (góc thấp nhất, góc cao nhất), mỗi bản 16 số của ma trận trong model. */
export interface MonDo {
  readonly ten: string;
  readonly hop: readonly number[];
  readonly cho: readonly number[];
}

function dung(doDac: readonly MonDo[]): Group {
  const mau = new BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5);
  const goc = mau.getAttribute('position'), mat = [...mau.index!.array];
  const viTri: number[] = [], chiSo: number[] = [];
  const maTran = new Matrix4(), p = new Vector3();
  for (const { hop, cho } of doDac) {
    for (let c = 0; c < cho.length; c += 16) {
      maTran.fromArray(cho, c);
      for (let h = 0; h < hop.length; h += 6) {
        const [x0, y0, z0, x1, y1, z1] = hop.slice(h, h + 6) as [number, number, number, number, number, number];
        chiSo.push(...mat.map((i) => i + viTri.length / 3));
        for (let i = 0; i < goc.count; i++) {
          p.fromBufferAttribute(goc, i);
          viTri.push(...p.set(x0 + p.x * (x1 - x0), y0 + p.y * (y1 - y0), z0 + p.z * (z1 - z0)).applyMatrix4(maTran).toArray());
        }
      }
    }
  }
  const hinh = new BufferGeometry().setIndex(chiSo);
  hinh.setAttribute('position', new Float32BufferAttribute(viTri, 3));
  return new Group().add(new Mesh(hinh, new MeshBasicMaterial({ visible: false })));
}

export const vaChamCs1 = () => dung(CS1);
export const vaChamCs4 = () => dung(CS4);
export const vaChamGdtc = () => dung(GDTC);
