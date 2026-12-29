// Bộ quay trailer: tự bước đồng hồ, tự đặt camera, chép từng khung hình.
const W=1920,H=1080; window.SS=1;
const cho=ms=>new Promise(r=>setTimeout(r,ms));
window.san=(async()=>{while(!window.QUAY)await cho(100);const {renderer}=QUAY;renderer.setPixelRatio(1);return true})();
const DIEU=['ThamQuan','ToanCanh','TrenCao','Freecam','DiBo','NoiThat','XepNhan'];
window.mo=async(ten)=>{await san;const {game,camera}=QUAY;game.shared.coSo=ten==='main'?undefined:ten;game.shared.cheDo='trencao';
  for(const r of game.running) if(DIEU.includes(r.type)) r.script.enabled=false;
  await game.loadScene(ten);
  for(const r of game.running) if(r.type==='NoiThat') r.script.enabled=false;
  for(let i=0;i<3;i++)game.update(1/60);
  for(const r of game.running) if(DIEU.includes(r.type)) r.script.enabled=false;
  game.cameraObject=null; const n=game.find('DieuKhien/NguoiChoi')??game.find('NguoiChoi'); window.nguoi=n??null; if(n)n.visible=false;
  window.canh=ten; return ten};
const V=()=>new QUAY.camera.position.constructor();
window.dat=(cho,nhin,fov=45,nghieng=0)=>{const {camera}=QUAY;camera.position.set(...cho);camera.up.set(0,1,0);camera.lookAt(...nhin);if(nghieng)camera.rotateZ(nghieng);camera.fov=fov;camera.aspect=W/H;camera.near=cho[1]>45?Math.max((cho[1]-40)*.1,.1):.1;camera.far=6000;camera.updateProjectionMatrix();camera.updateMatrixWorld(true)};
window.nang=(xa)=>{const r=QUAY.game.root;let g,x;r.traverse(o=>{if(o.name==='NangGan')g=o;if(o.name==='NangXa')x=o});if(g){g.visible=!xa;if(x)x.visible=!!xa}};
const giay=Object.assign(document.createElement('canvas'),{width:W,height:H}),but=giay.getContext('2d');
window.ve=(dt)=>{const {renderer,world,camera,game}=QUAY;const w=W*SS,h=H*SS;if(renderer.domElement.width!==w)renderer.setSize(w,h,false);
  const p=[camera.position.clone(),camera.quaternion.clone(),camera.fov,camera.near];
  game.update(dt);camera.position.copy(p[0]);camera.quaternion.copy(p[1]);camera.fov=p[2];camera.near=p[3];camera.aspect=W/H;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  QUAY.post.render(world,camera,window.HIEU??null);but.imageSmoothingQuality='high';but.drawImage(renderer.domElement,0,0,W,H);return but};
window.luu=async(ten,loai='anh',q=.92)=>{const b=await new Promise(r=>giay.toBlob(r,'image/jpeg',q));await fetch(`/${loai}/${ten}`,{method:'POST',body:b});return b.size};
window.giayVe=giay;

window.M=([u,y,v],c=[-0.09,9.724,72.46])=>{const a=c[2]*Math.PI/180,C=Math.cos(a),S=Math.sin(a);return [c[0]+u*C+v*S,y,c[1]-u*S+v*C]};
await import('./phim.js?'+Date.now());
