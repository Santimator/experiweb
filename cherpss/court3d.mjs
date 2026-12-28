// The courtyard in 3D: a marble platform above the clouds, two benches and the chess pieces on them.
import * as T from './vendor/three-r188-2.js';
import {Sculpt,toon,outlineMaterial,inked,seeded} from './toon.mjs';
import {courtyard} from './art.mjs';

const PALETTE={
 day:{stone:'#efe4cf',shade:'#cdbd9f',gold:'#d9a441',cushion:'#fbf6ea',leaf:['#4f7a35','#3d6529','#6a9443'],petal:'#ffffff',sky:['#4f8fd8','#7fb4e6','#a9cfee'],cloud:'#e9eff8',sun:'#fff1d2',sunPower:2.2,fill:'#cfe2ff',ground:'#e3cfa6',fillPower:1.12},
 night:{stone:'#55565d',shade:'#393a41',gold:'#b98a3c',cushion:'#34353c',leaf:['#3b5231','#2e4427','#4b653c'],petal:'#f3efe4',sky:['#14161f','#3a3f4e','#777b86'],cloud:'#8d919c',sun:'#dfe6ff',sunPower:2.3,fill:'#8fa0c8',ground:'#6b5a45',fillPower:1.35}};

// Turned chess figures: [radius, height] outlines from the base up.
const BASE=[[0,0],[.5,0],[.52,.1],[.46,.17],[.47,.24],[.36,.31],[.27,.42]];
const TURNED={
 p:[...BASE,[.2,.62],[.19,.7],[.29,.74],[.29,.79],[.17,.83],[.25,.92],[.29,1.05],[.25,1.2],[.14,1.3],[0,1.33]],
 r:[...BASE,[.25,.85],[.27,.95],[.37,1],[.38,1.07],[.36,1.1],[.38,1.36],[.27,1.36],[.27,1.22],[0,1.22]],
 b:[...BASE,[.2,.8],[.19,.88],[.31,.92],[.31,.98],[.18,1.02],[.27,1.16],[.29,1.3],[.2,1.52],[.08,1.66],[.09,1.74],[0,1.8]],
 q:[...BASE,[.21,.9],[.2,1.02],[.33,1.06],[.33,1.13],[.2,1.18],[.26,1.38],[.36,1.62],[.28,1.62],[.2,1.68],[.08,1.78],[.1,1.88],[0,1.94]],
 k:[...BASE,[.22,.95],[.21,1.08],[.34,1.12],[.34,1.2],[.22,1.25],[.28,1.5],[.34,1.66],[.24,1.78],[0,1.82]]};
const pieceKits={};
export function chessPiece(t,side){
 const kit=pieceKits[t+side]??=(()=>{
  const body=side==='w'?'#f3eee2':'#43444b',trim=side==='w'?'#d9a441':'#c9ccd4',s=new Sculpt(t.charCodeAt(0)+(side==='w'?0:9));
  // Rings and collars are gilded; the rest is marble.
  const paint=c=>{const r=Math.hypot(c.x,c.z);return c.y>.09&&c.y<.18||c.y>.24&&c.y<.31||(t==='p'?c.y>.71&&c.y<.81:t==='r'?c.y>.96&&c.y<1.08:t==='b'?c.y>.89&&c.y<1||c.y>1.68:t==='q'?c.y>1.03&&c.y<1.15||c.y>1.8:t==='k'?c.y>1.09&&c.y<1.22:false)&&r>.05?trim:body;};
  if(t==='n'){
   s.add(new T.LatheGeometry([...BASE,[.3,.5],[0,.52]].map(p=>new T.Vector2(...p)),18),paint,{smooth:true,vary:.02});
   const h=new T.Shape();[[-.3,0],[-.34,.3],[-.27,.62],[-.1,.9],[-.06,1.12],[.04,.98],[.2,.9],[.42,.66],[.5,.52],[.42,.42],[.28,.47],[.12,.44],[.22,.24],[.28,0]].forEach(([x,y],i)=>i?h.lineTo(x,y):h.moveTo(x,y));
   const g=new T.ExtrudeGeometry(h,{depth:.2,bevelEnabled:true,bevelThickness:.09,bevelSize:.05,bevelSegments:2});g.translate(0,0,-.1);
   s.add(g,body,{at:[0,.48,0],turn:[0,-Math.PI/2,0],vary:.03});
   for(let i=0;i<5;i++)s.boulder([0,.68+i*.17,-.33+i*.055],[.1,.12,.1],side==='w'?'#ded5c0':'#2c2d33',{cuts:9,rim:0});
  }else{
   s.add(new T.LatheGeometry(TURNED[t].map(p=>new T.Vector2(...p)),18),paint,{smooth:true,vary:.02});
   if(t==='r')for(let i=0;i<6;i++){const a=i/6*Math.PI*2;s.add(new T.BoxGeometry(.2,.2,.13),body,{at:[Math.sin(a)*.32,1.44,Math.cos(a)*.32],turn:[0,a,0]});}
   if(t==='q')for(let i=0;i<8;i++){const a=i/8*Math.PI*2;s.add(new T.ConeGeometry(.1,.3,5),body,{at:[Math.sin(a)*.34,1.74,Math.cos(a)*.34],turn:[Math.cos(a)*.3,0,-Math.sin(a)*.3]});}
   if(t==='k'){s.add(new T.BoxGeometry(.09,.38,.09),trim,{at:[0,1.98,0]});s.add(new T.BoxGeometry(.28,.09,.09),trim,{at:[0,2.02,0]});}
  }
  const a=t.charCodeAt(0);s.moss([Math.sin(a)*.42,.16,Math.cos(a)*.42],[.12,.12,.12],7,{size:.07});
  return s.geometry();})();
 return inked(kit,toon(),outlineMaterial('#1a1210',.026));}

function sky(p){const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);p.sky.forEach((s,i)=>g.addColorStop([0,.3,.75][i],s));x.fillStyle=g;x.fillRect(0,0,4,256);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}

// Benches and platform sizes, in arena units (the fighting floor is 16 across).
export const BENCH={x:9.6,top:.86,scaleBig:1.75,scaleSmall:1.25};
export function buildCourt(night){
 const p=PALETTE[night?'night':'day'],root=new T.Group(),scene=new T.Scene();scene.background=sky(p);scene.add(root);
 const ink=outlineMaterial(night?'#0e0d10':'#3a2a1a',.03),rnd=seeded(night?5:4);
 // The painted floor itself, cropped from the courtyard picture.
 const image=courtyard(night),floorTexture=new T.Texture(image);floorTexture.colorSpace=T.SRGBColorSpace;floorTexture.anisotropy=8;floorTexture.needsUpdate=true;
 const plane=new T.PlaneGeometry(16.2,16.35),uv=plane.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(76+uv.getX(i)*648)/800,1-(40+(1-uv.getY(i))*654)/736);
 const floor=new T.Mesh(plane,new T.MeshLambertMaterial({map:floorTexture}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;root.add(floor);
 // Platform: a wide step under the floor, trimmed in gold.
 const slab=new Sculpt(2),box=(w,h,d,x,y,z,c)=>slab.add(new T.BoxGeometry(w,h,d),c,{at:[x,y,z],vary:.015});
 box(23.6,.7,18.4,0,-.4,0,p.stone);box(24,.16,18.8,0,-.62,0,p.gold);box(24.6,1.1,19.4,0,-1.25,0,p.shade);box(24.9,.14,19.7,0,-1.75,0,p.gold);box(25.4,5,20.2,0,-4.3,0,p.shade);
 // Benches: a gilded frame with a row of tufted cushions.
 for(const s of [-1,1]){const x=s*BENCH.x;box(1.9,.5,12.4,x,.2,0,p.gold);box(1.62,.2,12,x,.5,0,p.shade);
  for(const z of [-6.35,6.35]){box(2.15,1,.42,x,.45,z,p.gold);slab.add(new T.SphereGeometry(.3,10,8),p.gold,{at:[x,1.15,z],smooth:true});}
  for(let i=0;i<8;i++)slab.add(new T.SphereGeometry(1,12,8),p.cushion,{at:[x,.58,-5.11+i*1.46],size:[.8,.36,.75],smooth:true,vary:.02});}
 // Columns along the back, out of the way of the fight.
 for(const x of [-11,-6.6,6.6,11]){const z=-10.6;box(1.7,.5,1.7,x,-.1,z,p.stone);const shaft=new T.CylinderGeometry(.56,.64,6.4,14);slab.add(shaft,p.stone,{at:[x,3.3,z],vary:.06});slab.add(new T.CylinderGeometry(.7,.6,.22,16),p.gold,{at:[x,6.5,z]});slab.add(new T.CylinderGeometry(.72,.72,.2,16),p.gold,{at:[x,.25,z]});box(1.8,.45,1.8,x,6.85,z,p.stone);}
 for(const s of [-1,1]){box(6.4,.75,1.9,s*8.8,7.4,-10.6,p.stone);box(6.7,.18,2.1,s*8.8,7.85,-10.6,p.gold);}
 // Low balustrade between the columns.
 box(11.4,.22,.7,0,.02,-10.4,p.stone);box(11.4,.2,.6,0,1.25,-10.4,p.stone);for(let i=0;i<13;i++)slab.add(new T.LatheGeometry([[.1,0],[.2,.25],[.09,.65],[.13,1.05]].map(q=>new T.Vector2(...q)),8),p.stone,{at:[-5.4+i*.9,.13,-10.4]});
 root.add(slab.mesh(toon(),ink));
 // Flowering bushes on the corners and around the columns.
 const green=new Sculpt(night?31:30),bush=(x,y,z,r,n)=>{for(let i=0;i<n;i++){const a=rnd()*6.28,d=Math.sqrt(rnd())*r,s=.34+rnd()*.34;green.boulder([x+Math.cos(a)*d,y+.15+rnd()*.5*(1.2-d/r),z+Math.sin(a)*d*.7],[s,s*.85,s],p.leaf[Math.floor(rnd()*3)],{cuts:14,rim:0,depth:.25});}
  for(let i=0;i<n*.7;i++){const a=rnd()*6.28,d=Math.sqrt(rnd())*r*1.05,fx=x+Math.cos(a)*d,fy=y+.75+rnd()*.3-d/r*.35,fz=z+Math.sin(a)*d*.7+.2;for(let k=0;k<5;k++){const b=k/5*6.28;green.add(new T.SphereGeometry(1,5,4),p.petal,{at:[fx+Math.cos(b)*.12,fy+Math.sin(b)*.09,fz+Math.sin(b)*.07],size:[.1,.07,.1],vary:.02});}green.add(new T.SphereGeometry(.07,5,4),'#f0bd3f',{at:[fx,fy+.05,fz+.04]});}};
 for(const s of [-1,1]){bush(s*11,-.05,-9.2,1.5,16);bush(s*6.7,-.05,-9.7,1.1,10);bush(s*11.1,-.1,8.6,1.15,13);bush(s*8.6,-.1,-9.9,1,7);}
 root.add(green.mesh(toon(),ink));
 // Clouds below and behind.
 const puff=new Sculpt(8);for(let i=0;i<26;i++){const back=i<12,x=back?-26+i*4.7:(i%2?-1:1)*(15+rnd()*7),y=back?-6-rnd()*3:-5-rnd()*2,z=back?-17-rnd()*7:-8+rnd()*20;for(let k=0;k<5;k++){const s=1.3+rnd()*1.7;puff.add(new T.SphereGeometry(1,12,8),p.cloud,{at:[x+(rnd()-.5)*5,y+(rnd()-.3)*1.5,z+(rnd()-.5)*2],size:[s*1.35,s*.85,s],smooth:true,vary:.02});}}
 const clouds=new T.Mesh(puff.geometry(),toon({emissive:p.cloud,emissiveIntensity:night?.05:.04}));root.add(clouds);
 // One sun with shadows, plus soft light from the sky.
 const sun=new T.DirectionalLight(p.sun,p.sunPower);sun.position.set(-9,19,9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=2;sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:2,far:45});// A cool light from behind picks out every edge.
 const rim=new T.DirectionalLight('#dbe8ff',night?.8:.65);rim.position.set(7,6,-13);scene.add(rim,sun,new T.HemisphereLight(p.fill,p.ground,p.fillPower));
 return{scene,clouds};}
