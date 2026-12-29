import {LOGO,SO30,THE} from './hinh.js';
// ---------- Kịch bản: 60 giây, 60 hình/giây ----------
export const FPS=60,DAI=60;const W=1920,H=1080;
const [XANH,VANG,CHU]=['#1f4e9e','#f4c34d','#16294a'];
const kep=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),tron=(a,b,t)=>a+(b-a)*t,em=t=>{t=kep(t);return t*t*t*(t*(t*6-15)+10)},ra=t=>1-(1-kep(t))**4,vao=t=>kep(t)**3;
const v3=(a,b,t)=>a.map((x,i)=>tron(x,b[i],t));
// Đường cong Catmull-Rom qua các điểm
const cong=(d,t)=>{if(d.length===2)return v3(d[0],d[1],t);const n=d.length-1,s=kep(t)*n,k=Math.min(Math.floor(s),n-1),u=s-k,at=i=>d[kep(i,0,n)],[a,b,c,e]=[at(k-1),at(k),at(k+1),at(k+2)];return b.map((_,i)=>.5*(2*b[i]+(c[i]-a[i])*u+(2*a[i]-5*b[i]+4*c[i]-e[i])*u*u+(3*b[i]-a[i]-3*c[i]+e[i])*u*u*u))};
const muot=t=>tron(t,em(t),.45); // gần như đều, hơi êm ở hai đầu
const duong=(p,n,fov=[45,45],f=muot)=>t=>[cong(p,f(t)),cong(n,f(t)),tron(...fov,f(t))];
const luon=(g0,g1,r0,r1,h0,h1,nhin=[0,6,0],fov=40)=>t=>{const g=tron(g0,g1,t),r=tron(r0,r1,t);return [[nhin[0]+r*Math.sin(g),tron(h0,h1,t),nhin[2]+r*Math.cos(g)],nhin,fov]};
const M=window.M,P=(...d)=>d.map(p=>M(p));
const gocCong=(x,z)=>Math.atan2(x,z);
export const CANH=[
 {id:'mo',s:'main',t:8.6,may:duong([[2050,70,1500],[1550,190,1330],[820,620,1500],[70,850,1500]],[[300,60,300],[400,0,150],[150,0,-20],[0,0,-60]],[46,42]),xa:1},
 {id:'cs1',s:'CoSo1',t:2.9,ten:'CƠ SỞ 1',may:luon(gocCong(48,-35)-.5,gocCong(48,-35)+.2,125,98,52,40,[0,6,10]),xa:1},
 {id:'cs2',s:'CoSo2',t:2.9,ten:'CƠ SỞ 2',may:luon(gocCong(-44,77)-1.0,gocCong(-44,77)-.42,120,104,46,36,[-4,6,2]),xa:1},
 {id:'cs3',s:'CoSo3',t:2.9,ten:'CƠ SỞ 3',may:luon(gocCong(20,-66)+1.0,gocCong(20,-66)+.4,142,120,50,46,[0,4,0]),xa:1},
 {id:'cs4',s:'CoSo4',t:2.9,ten:'CƠ SỞ 4',may:luon(gocCong(-7.5,15.6)+.05,gocCong(-7.5,15.6)+.75,62,54,20,27,[-2,10,0]),xa:0},
 {id:'cs5',s:'CoSo5',t:2.9,ten:'CƠ SỞ 5',may:luon(gocCong(28,.6)-.55,gocCong(28,.6)+.12,112,94,40,44,[0,6,0]),xa:1},
 {id:'cs6',s:'CoSo6',t:2.9,ten:'CƠ SỞ 6',may:luon(gocCong(10,-50)+.3,gocCong(10,-50)+.95,122,106,46,54,[0,7,0]),xa:1},
 {id:'duoc',s:'CoSoDuoc',t:2.9,ten:'CƠ SỞ DƯỢC',may:luon(gocCong(41,-2.5)-.2,gocCong(41,-2.5)+.42,92,80,30,38,[0,5,0]),xa:1},
 {id:'gdtc',s:'CoSoGDTC',t:2.9,ten:'SÂN THỂ CHẤT',may:luon(gocCong(-39,-37)-.4,gocCong(-39,-37)+.3,112,98,48,42,[0,0,0]),xa:1},
 // Trở lại cơ sở 1, vào từng phòng
 {id:'san',s:'CoSo1',t:2.8,phong:'SÂN TRƯỜNG',may:duong(P([23.5,2.0,8.6],[15.5,2.3,8.6]),P([-20,3.6,1],[-30,4,0]),[52,52]),xa:0,nguoi:1},
 {id:'fit',s:'CoSo1',t:4.2,phong:'PHÒNG FITWAN',may:duong(P([5.2,6.1,26.2],[4.4,6.0,25.3]),P([-1,4.6,20.5],[-1.3,4.6,20.5]),[70,64]),xa:0},
 {id:'phonghoc',s:'CoSo1',t:3.4,phong:'PHÒNG MÁY',may:duong(P([-25.2,5.9,17.6],[-22.6,5.7,18.6]),P([-20,4.7,25],[-19.5,4.6,25]),[58,58]),xa:0},
 {id:'thuvien',s:'CoSo1',t:3.6,phong:'PHÒNG THƯ VIỆN',may:duong(P([-53.6,5.75,12.6],[-51.6,5.6,9.6],[-50.6,5.5,6.2]),P([-46,4.7,2],[-47,4.7,-1],[-48.5,4.7,-5]),[58,58]),xa:0},
 {id:'hoidong',s:'CoSo1',t:4.2,phong:'GIẢNG ĐƯỜNG',may:duong(P([-49.2,9.3,-1],[-49.4,8.9,5.5]),P([-49.2,8.5,14],[-49.2,8.6,14]),[56,48]),xa:0},
 {id:'daotao',s:'CoSo1',t:4,phong:'PHÒNG ĐÀO TẠO',may:duong([[-4.7,1.85,-11.4],[-7.5,1.75,-12.1]],[[-12.8,1.5,-14.2],[-12.8,1.45,-15.0]],[60,66]),xa:0},
 {id:'ket',s:'main',t:6,may:duong([[1100,420,1350],[700,620,1550]],[[250,0,100],[150,0,0]],[42,42]),xa:1},
];
// ---------- Post processing của kit (runtime/post.ts) ----------
const CHUNG={enabled:true,toneMapping:'Neutral',exposure:.22,contrast:.08,saturation:.12,temperature:.05,filter:'#ffffff',ambientOcclusion:.85,occlusionRadius:2.5,bloom:.3,bloomThreshold:1,bloomSpread:.7,vignette:.14,vignetteSoftness:.6,vignetteColor:'#1f4e9e',chromaticAberration:0,grain:0};
window.HIEU_UNG={xa:{...CHUNG,exposure:.18,occlusionRadius:14,vignette:.1},ngoai:CHUNG,san:{...CHUNG,exposure:.35,contrast:.04,occlusionRadius:1.2},trong:{...CHUNG,exposure:.5,contrast:.05,ambientOcclusion:.9,occlusionRadius:.6,bloom:.7,bloomThreshold:.85,vignette:.22,vignetteColor:'#10203a'}};
const hieuUng=c=>HIEU_UNG[c.s==='main'?'xa':c.nguoi?'san':c.phong?'trong':'ngoai'];
let tu=0;for(const c of CANH){c.tu=tu;tu=+(tu+c.t).toFixed(3)}
window.CANH=CANH;window.TONG=tu;
// ---------- Hình ----------
const nap=src=>new Promise((r,l)=>{const a=new Image();a.onload=()=>r(a);a.onerror=l;a.src=src});
const kichSvg=(s,w,h)=>'data:image/svg+xml,'+encodeURIComponent(s.replace('<svg ',`<svg width="${w}" height="${h}" `));
let logo,so30,the;window.napHinh=async()=>{[logo,so30,the]=await Promise.all([nap(LOGO),nap(kichSvg(SO30,1056,612)),nap(kichSvg(THE,1176,216))]);await Promise.all(['700 60px Ubuntu','500 30px Ubuntu'].map(f=>document.fonts.load(f)))};
const LECH=.176;
const xien=(x,a,b,w,h,mau)=>{x.fillStyle=mau;x.beginPath();x.moveTo(a+h*LECH,b);x.lineTo(a+w+h*LECH,b);x.lineTo(a+w,b+h);x.lineTo(a,b+h);x.fill()};
const bong=(x,a,b,w,h,xa=30,dam=.2)=>{const n=12;for(let i=0;i<n;i++){const r=xa*(1-i/n);x.beginPath();x.roundRect(0,0,0,0,0);xien(x,a-r,b-r+xa*.3,w+2*r,h+2*r,`rgba(16,32,58,${dam/n})`)}};
const catXien=(x,a,b,w,h)=>{x.beginPath();x.moveTo(a+h*LECH,b);x.lineTo(a+w+h*LECH,b);x.lineTo(a+w,b+h);x.lineTo(a,b+h);x.clip()};
const chu=(x,s,a,b,co,mau,dam=700,cach=0)=>{x.font=`${dam} ${co}px Ubuntu, sans-serif`;x.letterSpacing=cach+'px';x.fillStyle=mau;x.textBaseline='alphabetic';x.fillText(s,a,b);const w=x.measureText(s).width;x.letterSpacing='0px';return w};
const doRong=(x,s,co,dam=700,cach=0)=>{x.font=`${dam} ${co}px Ubuntu, sans-serif`;x.letterSpacing=cach+'px';const w=x.measureText(s).width;x.letterSpacing='0px';return w};
/** Bảng tên góc trái dưới. t: giây từ đầu cảnh, d: cảnh dài bao lâu. */
function bangTen(x,nho,to,t,d){
  const hien=ra((t-.35)/.55),an=vao((t-(d-.42))/.3);if(hien<=0||an>=1)return;
  const co=nho?62:80,cao=nho?146:140,rong=Math.max(doRong(x,to,co),nho?doRong(x,nho,28,700,3):0)+92,X=96,Y=H-96-cao;
  x.save();x.translate(-an*(rong+220),0);
  bong(x,X+22,Y,rong*hien,cao,26);xien(x,X+22,Y,rong*hien,cao,XANH);
  xien(x,X,Y,14,cao*ra((t-.25)/.4),VANG);
  x.save();catXien(x,X+22,Y,rong*hien,cao);const len=(1-ra((t-.5)/.5))*50;
  if(nho){chu(x,nho,X+76,Y+46+len*.6,28,VANG,700,3);chu(x,to,X+70,Y+120+len,co,'#fff')}else chu(x,to,X+70,Y+102+len,co,'#fff');
  x.restore();x.restore();
}
/** Hai dải xanh vàng quét chéo qua, che kín đúng lúc đổi cảnh. p: -1..0 là che dần, 0..1 là mở ra. */
function quet(x,p){
  if(p<=-1||p>=1)return;const L=H*LECH,R=W+L+40;
  const dai=(tre,mau)=>{let a,b;if(p<0){a=-L-20;b=a+R*1.02*em(kep((p+1-tre)/(1-tre)))}else{b=W+20;a=tron(-L-20,W+20,em(kep(p/(1-tre))))}if(b>a)xien(x,a,0,b-a,H,mau)};
  if(p<0){dai(0,VANG);dai(.22,XANH)}else{dai(0,VANG);dai(.22,XANH)}
}
const NHAN=[['CƠ SỞ 1',762.8,462.3],['CƠ SỞ 2',748,282],['CƠ SỞ LHBS',623.9,150],['CƠ SỞ 4',277,154.7],['SÂN THỂ CHẤT',-56,-299.6],['CƠ SỞ 6',-527.6,24.3],['CƠ SỞ 5',-710.7,32.6],['CƠ SỞ DƯỢC',-654.2,-583],['CƠ SỞ 3',-838,-649.8]];
const COT={'CƠ SỞ LHBS':150,'CƠ SỞ 2':95,'CƠ SỞ 3':150,'CƠ SỞ 5':110};
function nhan(x,t){const cam=QUAY.camera;NHAN.forEach(([ten,a,b],i)=>{const k=ra((t-4.7-i*.11)/.45);if(k<=0)return;const p=cam.position.clone().set(a,22,b).project(cam),X=(p.x+1)*W/2,Y=(1-p.y)*H/2,cot=(COT[ten]??64)*k;
  x.save();x.globalAlpha=kep(k*1.6);x.fillStyle=XANH;x.fillRect(X-1.5,Y-cot,3,cot);const w=doRong(x,ten,27)+36,h=48;x.translate(X,Y-cot);x.scale(k,k);for(let i=0;i<5;i++){const r=9-i*2;x.fillStyle='rgba(16,32,58,.055)';x.beginPath();x.roundRect(-w/2-r,-h-r+3,w+2*r,h+4+2*r,11+r);x.fill()}x.fillStyle=VANG;x.beginPath();x.roundRect(-w/2,-h,w,h+4,11);x.fill();x.fillStyle=XANH;x.beginPath();x.roundRect(-w/2,-h,w,h,11);x.fill();chu(x,ten,-w/2+18,-13,27,'#fff');x.restore()})}
function nguon(x,k){x.save();x.globalAlpha=.75*k;x.textAlign='right';x.font='500 19px Ubuntu';x.fillStyle=CHU;x.fillText('Bản đồ © OpenStreetMap contributors',W-32,H-28);x.restore()}
function moDau(x,t){
  const an=vao((t-4.0)/.45);if(an<1&&t>.5){const X=150,Y=330,h=250,k=ra((t-.6)/.7);
    x.save();x.translate(-an*1500,0);
    const w=doRong(x,'LHU 360',200)+150;
    bong(x,X+34,Y,w*k,h,40);xien(x,X+34,Y,w*k,h,XANH);
    xien(x,X,Y,20,h*ra((t-.5)/.5),VANG);
    x.save();catXien(x,X+34,Y,w*k,h);const len=(1-ra((t-.85)/.7))*120;const a=chu(x,'LHU ',X+110,Y+196+len,200,'#fff');chu(x,'360',X+110+a,Y+196+len*1.6,200,VANG);x.restore();
    const p=ra((t-1.25)/.6);x.save();x.globalAlpha=p;xien(x,X-22,Y+h+20,doRong(x,'Tham quan Đại học Lạc Hồng trong không gian 3D',40,500)+76,74,'rgba(255,255,255,.94)');chu(x,'Tham quan Đại học Lạc Hồng trong không gian 3D',X+20+(1-p)*40,Y+h+71,40,CHU,500);x.restore();
    x.restore()}
  nhan(x,t);nguon(x,kep((t-.3)/.5));
  const s=1-kep(t/.5);if(s>0){x.fillStyle=`rgba(219,232,241,${s})`;x.fillRect(0,0,W,H)}
}
function ketThuc(x,t){
  const k=em((t-.35)/1.0);x.fillStyle=`rgba(236,243,249,${.93*k})`;x.fillRect(0,0,W,H);
  const w=860,h=w*460/720,X=(W-w)/2,Y=120,p=ra((t-.75)/.9);
  if(p>0){x.save();x.globalAlpha=kep(p*1.3);const z=tron(.9,1,p)*(1+.012*kep((t-1.5)/5));x.translate(W/2,Y+h/2);x.scale(z,z);x.translate(-W/2,-Y-h/2);x.drawImage(logo,X,Y,w,h);
    const q=ra((t-1.35)/.6);if(q>0){const sw=w*.33,sh=sw*204/352;x.globalAlpha=q;x.drawImage(so30,X+w*.64+(1-q)*70,Y+h*.35,sw,sh)}x.restore()}
  const r=ra((t-1.9)/.6);if(r>0){const tw=360,th=tw*72/392;x.save();x.globalAlpha=r;x.drawImage(the,(W-tw)/2,Y+h+58+(1-r)*36,tw,th);x.restore()}
  const u=ra((t-2.4)/.6);if(u>0){x.save();x.globalAlpha=u;x.textAlign='center';x.font='500 38px Ubuntu';x.fillStyle=CHU;x.fillText('Tham quan Đại học Lạc Hồng trong không gian 3D',W/2,Y+h+222+(1-u)*24);x.restore();nguon(x,u)}
}
function hoaTiet(x,canh,t){
  if(canh.id==='mo')moDau(x,t);else if(canh.id==='ket')ketThuc(x,t);else{const g=x.createLinearGradient(0,H-380,0,H);g.addColorStop(0,'rgba(16,32,58,0)');g.addColorStop(1,'rgba(16,32,58,.28)');x.fillStyle=g;x.fillRect(0,H-380,W,380);bangTen(x,canh.phong?'CƠ SỞ 1':null,canh.ten??canh.phong,t,canh.t)}
  const i=CANH.indexOf(canh),Q=.4,truoc=CANH[i-1],sau=CANH[i+1],coQuet=(a,b)=>a&&b&&(a.s!==b.s);
  if(coQuet(truoc,canh)&&t<Q)quet(x,Math.max(t/Q,1e-6));
  if(coQuet(canh,sau)&&t>canh.t-Q)quet(x,Math.min((t-canh.t)/Q,-1e-6));
}
// ---------- Người đi trong sân ----------
let dien=null;
function dungNguoi(canh){const {game}=QUAY;if(!nguoi)return;nguoi.visible=!!canh.nguoi;dien=null;if(!canh.nguoi)return;const nam=game.find('nam',nguoi)??nguoi.getObjectByName('nam'),nu=nguoi.getObjectByName('nu');nam.visible=nu.visible=true;nguoi.traverse(o=>{if(o===nam.parent)o.visible=true});dien=[[nam,.55],[nu,-.55]];for(const [o] of dien){const a=game.animator(o);a?.set('speed',1.75);a?.set('air',false)}}
function diNguoi(t){if(!dien)return;const a=M([15-t*1.55,0,7.2]),b=M([14-t*1.55,0,7.2]);const g=Math.atan2(b[0]-a[0],b[2]-a[2]);nguoi.position.set(a[0],DAT_SAN,a[2]);nguoi.rotation.set(0,g,0);const cha=dien[0][0].parent;cha.position.set(0,0,0);cha.rotation.set(0,0,0);for(const [o,x] of dien){o.position.set(x,0,x>0?0:.25);o.rotation.set(0,0,0)}nguoi.updateMatrixWorld(true)}
window.DAT_SAN=.02;
// ---------- Quay ----------
let dangO=null;
async function vaoCanh(canh){if(window.canh!==canh.s)await mo(canh.s);nang(canh.xa);dungNguoi(canh);dangO=canh;for(let i=0;i<2;i++)khung(canh,0,1/60)}
function khung(canh,t,dt){dat(...canh.may(t/canh.t));diNguoi(t);nang(canh.xa);window.HIEU=window.TAT?null:hieuUng(canh);const x=ve(dt);nang(canh.xa);hoaTiet(x,canh,t);return x}
window.xemThu=async(ten,ds,cot=3)=>{const w=640,h=360,g=Object.assign(document.createElement('canvas'),{width:w*cot,height:h*Math.ceil(ds.length/cot)}),x=g.getContext('2d');let i=0;for(const [id,t] of ds){const c=CANH.find(c=>c.id===id);if(dangO!==c)await vaoCanh(c);khung(c,t<0?c.t+t:t,1/60);x.drawImage(giayVe,i%cot*w,(i/cot|0)*h,w,h);i++}const b=await new Promise(r=>g.toBlob(r,'image/jpeg',.9));await fetch('/anh/'+ten,{method:'POST',body:b});return ten};
window.motKhung=async(ten,id,t)=>{const c=CANH.find(c=>c.id===id);if(dangO!==c)await vaoCanh(c);khung(c,t,1/60);await luu(ten)};
window.tienDo={xong:0,loi:null,canh:''};
window.quayPhim=async(ids)=>{tienDo.dang=true;try{for(const c of CANH){if(ids&&!ids.includes(c.id))continue;tienDo.canh=c.id;dangO=null;await vaoCanh(c);const a=Math.round(c.tu*FPS),b=Math.round((c.tu+c.t)*FPS);let cho=[];for(let f=a;f<b;f++){khung(c,f/FPS-c.tu,1/FPS);cho.push(luu(String(f).padStart(5,'0'),'khung',.95));if(cho.length>=4){await Promise.all(cho);cho=[]}tienDo.xong++}await Promise.all(cho)}}catch(e){tienDo.loi=String(e.stack??e)}tienDo.dang=false};
window.sanPhim=(async()=>{await san;await napHinh();return true})();
