// Draws a duel in 3D. Same call as render.mjs, so the fight rules, the AI and the saves know nothing
// about it: it only reads the world. The 3D picture is copied onto the page's own canvas and the bars
// and numbers are drawn flat on top.
import * as T from './vendor/three-r188.js';
import {buildCourt,chessPiece,BENCH} from './court3d.mjs';
import {Rock3D} from './rock3d.mjs';
import {Scissors3D} from './scissors3d.mjs';
import {Paper3D,softGlow} from './paper3d.mjs';
import {Sculpt,toon,seeded} from './toon.mjs';
import {surge,RULES} from './arena.mjs';
import {spriteAtlas,extraAtlas,spritePose,spriteFrame,extraFrame,courtyard} from './art.mjs';

const W=800,H=736,TAU=Math.PI*2,UNIT=1/40,at=v=>(v-320)*UNIT;
const PITCH=.86,FOV=30;
const TEAM={w:'#f6f2ea',b:'#1f2025'},BAR={w:'#f6f2ea',b:'#c3c6cf'};
const MODELS={rock:Rock3D,scissors:Scissors3D,paper:Paper3D};
// models:false puts the painted sprites in the 3D courtyard instead, to compare.
export const options={models:true};

let gl=null,camera,stages={},actors={},fx,look={x:0,z:0,d:34},shake=0,lastClock=null,lastWorld=null,seen=new WeakSet(),benchState={key:'',seats:[]};

function start(){
 gl=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;
 camera=new T.PerspectiveCamera(FOV,W/H,1,120);fx=new Effects();}

// ---- Painted champions standing in the scene ------------------------------------------------
class Painted{
 constructor(type,side){this.type=type;this.side=side;this.group=new T.Group();this.maps={};
  this.geometry=new T.PlaneGeometry(1,1);this.material=new T.MeshBasicMaterial({transparent:true,alphaTest:.3,side:T.DoubleSide});
  this.card=new T.Mesh(this.geometry,this.material);
  // An unseen upright copy casts the shadow, so it falls on the floor like a standing figure's.
  this.caster=new T.Mesh(this.geometry,new T.MeshBasicMaterial({alphaTest:.4,colorWrite:false,depthWrite:false,side:T.DoubleSide}));this.caster.castShadow=true;
  this.group.add(this.card,this.caster);}
 map(image){let t=this.maps[image.src];if(!t){t=this.maps[image.src]=new T.Texture(image);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;}return t;}
 update(f,world,clock,dt,night){
  const[sheet,pose]=spritePose(f,world.elapsed,world),extra=sheet==='extra'&&extraAtlas(f.s),image=extra||spriteAtlas(f.s);if(!image)return;
  const r=extra?extraFrame(f.t,pose,f.s):spriteFrame(f.t,sheet==='main'?pose:0,f.s),k=r.scale*UNIT*1.12,flip=f.dx<0?-1:1,map=this.map(image);
  if(this.material.map!==map){this.material.map=this.caster.material.map=map;this.material.needsUpdate=this.caster.material.needsUpdate=true;}
  const x0=-r.anchorX*k*flip,x1=(r.w-r.anchorX)*k*flip,y1=r.anchorY*k,y0=(r.anchorY-r.h)*k,p=this.geometry.attributes.position,uv=this.geometry.attributes.uv,u0=r.x/image.width,u1=(r.x+r.w)/image.width,v1=1-r.y/image.height,v0=1-(r.y+r.h)/image.height;
  [[x0,y1,u0,v1],[x1,y1,u1,v1],[x0,y0,u0,v0],[x1,y0,u1,v0]].forEach(([x,y,u,v],i)=>{p.setXYZ(i,x,y,0);uv.setXY(i,u,v);});p.needsUpdate=uv.needsUpdate=true;this.geometry.computeBoundingSphere();
  const won=world.done&&world.result?.winner===f.s,bob=won?Math.abs(Math.sin(clock*6))*.25:world.done?0:f.moving?Math.abs(Math.sin(world.elapsed*13))*.08:Math.sin(clock*4)*.02;
  this.card.position.y=.06+bob;this.card.quaternion.copy(camera.quaternion);this.caster.rotation.set(0,0,0);this.caster.position.y=.06+bob;
  this.material.color.set(night?'#d5d9e6':'#ffffff');}
}

// ---- Effects --------------------------------------------------------------------------------
const flat=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide});
class Effects{
 constructor(){this.group=new T.Group();this.live=[];this.rnd=seeded(77);
  const bit=new Sculpt(5).boulder([0,0,0],[1,1,1],'#ffffff',{cuts:8,rim:0}).geometry(),N=260;
  this.bits=new T.InstancedMesh(bit,toon({}),N);this.bits.castShadow=true;this.bits.frustumCulled=false;this.grains=[];this.max=N;this.group.add(this.bits);
  this.puffs=new T.InstancedMesh(new T.SphereGeometry(1,10,8),new T.MeshLambertMaterial({transparent:true,opacity:.4,depthWrite:false}),N);this.puffs.frustumCulled=false;this.group.add(this.puffs);for(let i=0;i<N;i++)this.puffs.setColorAt(i,new T.Color('#fff'));for(let i=0;i<N;i++)this.bits.setColorAt(i,new T.Color('#fff'));}
 clear(){for(const e of this.live)this.group.remove(e.mesh);this.live=[];this.grains=[];}
 add(mesh,life,step){this.group.add(mesh);this.live.push({mesh,life,age:0,step});return mesh;}
 // Chips, dust and sparks. kind: 'chip' falls and bounces, 'dust' swells and fades, 'spark' flies straight.
 burst(x,y,z,n,{colour=['#d9a15a'],kind='chip',speed=4,size=.12,up=4,life=.8,ring=0}={}){for(let i=0;i<n&&this.grains.length<this.max;i++){const a=this.rnd()*TAU,v=speed*(.4+this.rnd()*.8);this.grains.push({kind,p:new T.Vector3(x+Math.cos(a)*ring,y,z+Math.sin(a)*ring),v:new T.Vector3(Math.cos(a)*v,up*(.4+this.rnd()*.8),Math.sin(a)*v),size:size*(.6+this.rnd()*.8),age:0,life:life*(.7+this.rnd()*.6),spin:this.rnd()*9,c:new T.Color(colour[Math.floor(this.rnd()*colour.length)])});}}
 step(dt){
  this.live=this.live.filter(e=>{e.age+=dt;const k=e.age/e.life;if(k>=1){this.group.remove(e.mesh);e.mesh.geometry.dispose();e.mesh.material.dispose();return false;}e.step(e.mesh,k);return true;});
  const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),s=new T.Vector3();
  this.grains=this.grains.filter(g=>{g.age+=dt;if(g.kind==='chip'){g.v.y-=16*dt;if(g.p.y<g.size*.6&&g.v.y<0){g.p.y=g.size*.6;g.v.y*=-.35;g.v.x*=.6;g.v.z*=.6;}}else if(g.kind==='sheet'){g.v.y=Math.max(g.v.y-9*dt,-1.1);g.v.x*=1-2*dt;g.v.z*=1-2*dt;if(g.p.y<.06){g.p.y=.06;g.v.set(0,0,0);g.spin+=0;}}else{g.v.multiplyScalar(Math.exp(-(g.kind==='dust'?4:3)*dt));}g.p.addScaledVector(g.v,dt);return g.age<g.life;});
  let bits=0,puffs=0;for(const g of this.grains){const k=g.age/g.life,soft=g.kind==='dust',z=soft?g.size*(.5+k*1.6)*(1-k*k):g.size*(1-k*k*k),into=soft?this.puffs:this.bits,i=soft?puffs++:bits++;
   // Loose sheets of paper sway down instead of dropping.
   if(g.kind==='sheet')m.compose(g.p,q.setFromEuler(e.set(Math.sin(g.age*4+g.spin)*.8,g.spin+g.age,Math.cos(g.age*3+g.spin)*.6)),s.set(z*1.3,z*.05,z));else m.compose(g.p,q.setFromEuler(e.set(g.spin*g.age,g.spin,0)),s.set(z,z,z));into.setMatrixAt(i,m);into.setColorAt(i,g.c);}
  this.bits.count=bits;this.puffs.count=puffs;for(const m of [this.bits,this.puffs]){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}}
 ring(x,z,r0,r1,colour,life,width=.16){const g=new T.RingGeometry(1-width,1,56);g.rotateX(-Math.PI/2);const m=this.add(new T.Mesh(g,flat(colour)),life,(o,k)=>{const e=1-(1-k)**3,r=r0+(r1-r0)*e;o.scale.set(r,1,r);o.material.opacity=.85*(1-k);});m.position.set(x,.05,z);m.scale.setScalar(r0||.01);}
 // A blade or fist trail: a crescent sweeping in front of the fighter.
 slash(e,rock){const r=e.r*UNIT,dir=Math.atan2(e.dx,e.dy),g=new T.RingGeometry(r*.52,r,30,1,-1.15,2.3);g.rotateX(-Math.PI/2);g.rotateY(Math.PI/2);
  const m=this.add(new T.Mesh(g,flat(rock?'#ffe2b0':'#e9fff6')),.24,(o,k)=>{o.rotation.y=dir+Math.PI+(.55-k*1.1);o.material.opacity=.7*(1-k*k);const s=.82+k*.22;o.scale.set(s,1,s);});m.position.set(at(e.x),rock?1.2:1.05,at(e.y));m.rotation.y=dir+Math.PI;}
 streak(x0,z0,x1,z1){const l=Math.hypot(x1-x0,z1-z0),turn=Math.atan2(x1-x0,z1-z0);for(const[y,w,off]of [[.7,.5,0],[1.4,.26,.3],[1.9,.16,-.3]]){const g=new T.PlaneGeometry(w,l);g.rotateX(-Math.PI/2);const m=this.add(new T.Mesh(g,flat('#a9f0dc')),.26,(o,k)=>{o.material.opacity=.6*(1-k);o.scale.x=1-k;});m.position.set((x0+x1)/2+Math.cos(turn)*off,y,(z0+z1)/2-Math.sin(turn)*off);m.rotation.y=turn;}}
 // The stomp leaves cracks in the marble for a moment.
 cracks(x,z,r){const pos=[];for(let i=0;i<11;i++){let a=i/11*TAU+this.rnd()*.4,px=x+Math.cos(a)*.5,pz=z+Math.sin(a)*.5,w=.1;const n=4+Math.floor(this.rnd()*3);for(let k=0;k<n;k++){a+=(this.rnd()-.5)*.9;const l=r/n*(.6+this.rnd()*.4),qx=px+Math.cos(a)*l,qz=pz+Math.sin(a)*l,nx=-Math.sin(a),nz=Math.cos(a),w2=w*.72;pos.push(px+nx*w,0,pz+nz*w,px-nx*w,0,pz-nz*w,qx+nx*w2,0,qz+nz*w2,px-nx*w,0,pz-nz*w,qx-nx*w2,0,qz-nz*w2,qx+nx*w2,0,qz+nz*w2);px=qx;pz=qz;w=w2;}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));const m=this.add(new T.Mesh(g,flat('#3b2a1c')),3.2,(o,k)=>{o.material.opacity=.62*Math.min(1,(1-k)*2);});m.position.y=.02;}
 // New happenings in the fight, each turned into something to look at once.
 read(world){for(const e of world.effects){if(seen.has(e))continue;seen.add(e);const x=at(e.x),z=at(e.y);
  if(e.kind==='slash'){const f=world.fighters.find(o=>Math.hypot(o.x-e.x,o.y-e.y)<30);this.slash(e,f?.t==='rock');}
  else if(e.kind==='quake'){shake=Math.max(shake,.5);this.ring(x,z,.6,e.r*UNIT,'#fff0c8',.5,.12);this.ring(x,z,.3,e.r*UNIT*.8,'#b98a4c',.65,.3);this.cracks(x,z,e.r*UNIT*.85);
   this.burst(x,.2,z,34,{ring:.9,speed:4.6,up:6.5,size:.17,life:1.2,colour:['#d9a15a','#b57f43','#8a6a48','#e9ddc4']});this.burst(x,.25,z,22,{kind:'dust',ring:1,speed:7,up:.9,size:.55,life:.75,colour:['#e6d6b8','#d8c39c']});}
  else if(e.kind==='text'&&/^\d+$/.test(e.text)){const heavy=Number(e.text)>=12;shake=Math.max(shake,heavy?.2:.07);this.burst(x,1.4,z+.2,heavy?12:6,{kind:'spark',speed:6,up:3.4,size:heavy?.13:.09,life:.32,colour:['#fff6d8','#ffd071']});const f=world.fighters.reduce((a,b)=>Math.hypot(a.x-e.x,a.y-32-e.y)<Math.hypot(b.x-e.x,b.y-32-e.y)?a:b);if(f.t==='rock')this.burst(at(f.x),1.5,at(f.y),heavy?7:3,{speed:3,up:4,size:.12,life:.8,colour:['#d9a15a','#b57f43']});}
  else if(e.kind==='pulse')this.ring(x,z,.5,2,e.color,.35,.2);
  else if(e.kind==='guard')this.burst(x,1.4,z,8,{kind:'spark',speed:5,up:3,size:.1,life:.3,colour:['#d5f2ff','#8fd0ee']});}}
}

// ---- Things that follow a fighter -------------------------------------------------------------
class Actor{
 constructor(f){this.type=f.t;this.model=options.models&&!!MODELS[f.t];this.body=this.model?new MODELS[f.t](f.s):new Painted(f.t,f.s);this.group=new T.Group();this.turn=Math.atan2(f.dx,f.dy);
  const ring=new T.RingGeometry(.78,.93,48);ring.rotateX(-Math.PI/2);this.ring=new T.Mesh(ring,flat(TEAM[f.s],.95));this.ring.position.y=.03;
  const edge=new T.RingGeometry(.93,.99,48);edge.rotateX(-Math.PI/2);this.edge=new T.Mesh(edge,flat(f.s==='w'?'#3a2a1a':'#f1ede2',.9));this.edge.position.y=.03;
  const arrow=new T.BufferGeometry();arrow.setAttribute('position',new T.Float32BufferAttribute([-.2,0,1.12,.2,0,1.12,0,0,1.45],3));this.arrow=new T.Mesh(arrow,flat(f.s==='w'?'#fffaf0':'#24252b',.95));this.arrow.position.y=.035;
  this.bubble=new T.Mesh(new T.SphereGeometry(1,28,18),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:new T.Color('#9bdcff')},power:{value:0}},vertexShader:'varying float rim;void main(){vec4 v=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);rim=1.-abs(dot(n,normalize(-v.xyz)));gl_Position=projectionMatrix*v;}',fragmentShader:'uniform vec3 c;uniform float power;varying float rim;void main(){float a=smoothstep(.35,1.,rim);a=a*a+step(.86,rim)*.35;gl_FragColor=vec4(c,(a+.06)*power);\n#include <colorspace_fragment>\n}'}));
  this.aura=new T.Mesh(ring.clone(),flat('#ffcf5e',0));this.aura.position.y=.025;
  this.group.add(this.body.group,this.ring,this.edge,this.arrow,this.bubble,this.aura);this.step=0;}
 update(f,world,clock,dt,night){
  const grow=Math.min(1.6,1+(surge(world,f)-1)*.3),lost=world.done&&world.result?.winner!==f.s;
  // The dash is instant in the rules; here the body streaks across the gap in a few frames.
  const x=at(f.x),z=at(f.y);if(this.px!==undefined&&this.world===world){const jump=Math.hypot(x-this.px,z-this.pz);if(jump>.9&&dt>0){this.gap=[this.px-x,this.pz-z];fx.streak(this.px,this.pz,x,z);}}else this.gap=[0,0];this.world=world;this.px=x;this.pz=z;const close=Math.exp(-24*dt);this.gap=this.gap.map(v=>v*close);
  this.group.position.set(x+this.gap[0],0,z+this.gap[1]);
  if(lost&&!this.down){shake=Math.max(shake,.42);fx.burst(x,.4,z,16,{kind:'dust',ring:.5,speed:4,up:1.4,size:.4,life:.7,colour:['#e6d6b8']});if(f.t==='paper')fx.burst(x,1.4,z,26,{kind:'sheet',speed:2.4,up:5,size:.2,life:3.4,colour:['#fbf3dc','#f0ddb0','#d9c2ff']});}this.down=lost;
  let want=Math.atan2(f.dx,f.dy);if(world.done&&!lost)want=0;let d=(want-this.turn)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;if(!lost)this.turn+=d*(1-Math.exp(-20*dt));
  this.body.group.scale.setScalar((this.model?this.body.size??.93:1)*grow);if(this.model)this.body.group.rotation.y=this.turn;this.arrow.rotation.y=want;
  this.arrow.visible=!world.done;this.ring.visible=this.edge.visible=!lost;
  this.body.update(f,world,clock,dt,night);
  const b=this.bubble,goal=lost?0:f.guard?1:f.shield>0?.35:0;b.material.uniforms.power.value+=(goal-b.material.uniforms.power.value)*Math.min(1,dt*16);b.visible=b.material.uniforms.power.value>.02;b.scale.set(1.75*grow,1.8*grow,1.75*grow);b.position.y=1.35*grow;b.material.uniforms.c.value.set(f.guard?'#8fd8ff':'#ffd98f');
  const healing=f.buff.regen>0&&f.hp<f.startHp&&!world.done;this.aura.material.opacity=grow>1?.35+.2*Math.sin(clock*8):healing?.4+.25*Math.sin(clock*4):0;this.aura.material.color.set(grow>1?'#ffcf5e':'#7fe08f');this.aura.scale.setScalar(grow>1?1.45*grow:1.3);
  // Heavy steps raise dust.
  if(this.model&&f.t==='rock'&&f.moving&&!world.done){this.step+=dt*f.base.speed*UNIT;if(this.step>1.5){this.step=0;fx.burst(at(f.x),.15,at(f.y),3,{kind:'dust',speed:1.2,up:.6,size:.22,life:.5,colour:['#e6d6b8']});}}}
}

// Where a wound-up blow will land, painted on the floor.
let warnings=null;
function telegraphs(world,stage){warnings??=[0,1].map(()=>{const m=new T.Group();m.add(new T.Mesh(new T.BufferGeometry(),flat('#c8371f',.35)),new T.Mesh(new T.BufferGeometry(),flat('#8f1f10',.9)));m.children[0].position.y=.028;m.children[1].position.y=.032;return m;});
 world.fighters.forEach((f,i)=>{const w=warnings[i];if(w.parent!==stage)stage.add(w);w.visible=f.charge>0&&!!f.chargeDir;if(!w.visible)return;
  const swing=f.chargeKind==='swing',m=surge(world,f),r=(swing?(f.base.range+21)*m:RULES.rockStompRadius*m)*UNIT,arc=swing?2.8:TAU,from=swing?-1.4-Math.PI/2:0,key=f.chargeKind+r.toFixed(2),k=1-f.charge/(swing?RULES.rockSwingWindup:RULES.rockStompWindup);
  if(w.userData.key!==key){w.userData.key=key;w.children.forEach((c,j)=>{c.geometry.dispose();c.geometry=new T.RingGeometry(j?r-.07:.01,r,56,1,from,arc);c.geometry.rotateX(-Math.PI/2);});}
  w.position.set(at(f.x),0,at(f.y));w.rotation.y=Math.atan2(f.chargeDir[0],f.chargeDir[1]);w.children[0].material.opacity=.2+.3*k;w.children[0].scale.set(swing?1:.35+.65*k,1,swing?1:.35+.65*k);});}

// The mage's scroll bolts.
const bolts=new Map();
function drawBolts(world,stage,clock){const alive=new Set(world.projectiles);for(const[p,m]of bolts)if(!alive.has(p)||m.parent!==stage){m.parent?.remove(m);m.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});bolts.delete(p);}
 for(const p of world.projectiles){let m=bolts.get(p);if(!m){m=new T.Group();const s=p.r*UNIT*2.1;const sheet=new T.Mesh(new T.PlaneGeometry(s*1.5,s*1.1),new T.MeshBasicMaterial({color:'#fff8e6',side:T.DoubleSide})),rune=new T.Mesh(new T.RingGeometry(s*.24,s*.34,18),flat('#7d45d8'));rune.position.z=.012;const back=rune.clone();back.position.z=-.012;sheet.add(rune,back);
   const glow=new T.Mesh(new T.PlaneGeometry(s*4.6,s*4.6),new T.MeshBasicMaterial({map:softGlow(),transparent:true,depthWrite:false}));glow.quaternion.copy(camera.quaternion);const pool=new T.Mesh(new T.CircleGeometry(s*1.5,24),flat('#8b4be0',.28));pool.rotation.x=-Math.PI/2;pool.position.y=-1.12;m.add(sheet,glow,pool);m.userData.sheet=sheet;bolts.set(p,m);stage.add(m);}
  m.position.set(at(p.x),1.15,at(p.y));m.userData.sheet.rotation.set(-.8+Math.sin(clock*9)*.5,Math.atan2(p.dx,p.dy)*.3,clock*9);if(fx.rnd()<.55)fx.burst(at(p.x),1.15,at(p.y),1,{kind:'dust',speed:.4,up:.4,size:p.special?.24:.14,life:.4,colour:['#c79bff','#9a5cf0']});}}

// Rook cover standing on the floor.
const covers=new Map();
function drawCover(world,stage){const alive=new Set(world.obstacles);for(const[o,m]of covers)if(!alive.has(o)||m.parent!==stage){m.parent?.remove(m);covers.delete(o);}
 for(const o of world.obstacles)if(!covers.has(o)){const m=chessPiece('r',o.s);m.scale.setScalar(1.25);m.position.set(at(o.x+o.w/2),0,at(o.y+o.h/2));covers.set(o,m);stage.add(m);}}

// ---- Benches ----------------------------------------------------------------------------------
// The pieces at stake stand large in the middle; helpers line up on both sides (as in render.mjs).
function seatPieces(support,stage){const list=['w','b'].flatMap(s=>(support?.[s]??[]).map(p=>({...p,s}))),key=JSON.stringify(list.map(p=>[p.s,p.t,p.i,p.attacker]))+support?.centre;
 if(benchState.key!==key){benchState.seats.forEach(q=>q.mesh.parent?.remove(q.mesh));benchState={key,seats:[]};
  for(const s of ['w','b']){const mine=list.filter(p=>p.s===s),risk=p=>p.attacker||p.i!==undefined&&p.i===support?.centre,stake=mine.filter(risk),helpers=mine.filter(p=>!risk(p)),x=(s==='w'?-1:1)*BENCH.x;
   const add=(p,z,big)=>{const mesh=chessPiece(p.t,s),size=big?BENCH.scaleBig:BENCH.scaleSmall;mesh.scale.setScalar(size);mesh.rotation.y=(s==='w'?1:-1)*(p.t==='n'?.9:.5);mesh.position.set(x,BENCH.top,z);benchState.seats.push({mesh,p,s,z,size,turn:mesh.rotation.y,big,phase:benchState.seats.length*1.3});};
   const gap=Math.min(1.5,5/Math.max(1,Math.ceil(helpers.length/2))),half=Math.max(0,stake.length-1)*.8;stake.forEach((p,i)=>add(p,-half+i*1.6,true));
   helpers.forEach((p,i)=>{const k=Math.floor(i/2)+(stake.length?1.05:.5);add(p,(i%2?1:-1)*(k*gap+half),false);});}}
 for(const q of benchState.seats)if(q.mesh.parent!==stage)stage.add(q.mesh);}
function liveBenches(world,clock){for(const q of benchState.seats){const helped=world.aid?.[q.s]?.[q.p.t],active=!world.done&&helped!==undefined&&world.elapsed-helped<.6,won=world.done&&world.result?.winner===q.s,lost=world.done&&!won,m=q.mesh,inward=q.s==='w'?-1:1;
  const hop=won?Math.abs(Math.sin(clock*7+q.phase))*.55:active?Math.abs(Math.sin(clock*11))*.28:0;m.position.y=BENCH.top+hop;
  const lean=lost?.32:Math.sin(clock*1.7+q.phase)*.015;m.rotation.set(0,q.turn,lost?inward*-lean:lean);m.scale.set(q.size,q.size*(lost?.9:1+hop*.12),q.size);
  m.userData.body.material.emissive.set(active?'#33260c':q.big&&!lost?'#1c160a':'#000000');}}

// ---- Camera -----------------------------------------------------------------------------------
// Never turns, so "up" on the keys is always up on screen. It only eases in when the two are close.
function frameShot(world,dt,cut){const[a,b]=world.fighters,x=(at(a.x)+at(b.x))/2,z=(at(a.y)+at(b.y))/2,dx=Math.abs(a.x-b.x)*UNIT,dz=Math.abs(a.y-b.y)*UNIT;
 let goal={x:x*.86,z:z*.8,d:Math.max(18.5,Math.min(34,Math.max((dx+6)/.58,(dz*.76+6.4)/.53)))},rate=1.9;
 if(world.done){const w=world.fighters.find(f=>f.s===world.result?.winner);if(w){goal={x:at(w.x)*.75+x*.25,z:at(w.y)*.75+z*.25,d:16};rate=2.6;}}
 else if(world.countdown>1.4)goal={x:0,z:0,d:35};
 if(cut)look={...goal};const k=1-Math.exp(-rate*dt);for(const n of ['x','z','d'])look[n]+=(goal[n]-look[n])*k;
 shake=Math.max(0,shake-dt*1.5);const s=shake*shake*1.1,j=lastClock*60;
 camera.position.set(look.x+Math.sin(j*1.1)*s,1+Math.sin(PITCH)*look.d+Math.sin(j*1.7)*s,look.z+Math.cos(PITCH)*look.d);camera.rotation.set(-PITCH,0,0);camera.updateMatrixWorld();}

// ---- Flat overlay -----------------------------------------------------------------------------
const spot=new T.Vector3();function toScreen(x,y,z){spot.set(x,y,z).project(camera);return[(spot.x+1)/2*W,(1-spot.y)/2*H];}
function overlay(c,world){c.textAlign='center';c.lineJoin='round';
 if(!world.done)for(const f of world.fighters){const grow=Math.min(1.6,1+(surge(world,f)-1)*.3),[x,y]=toScreen(at(f.x),(actors[f.s].body.barHeight??3.5)*grow,at(f.y)),w=74,box=(yy,h,k,col)=>{c.fillStyle='#17100bdd';c.beginPath();c.roundRect(x-w/2-2,yy-2,w+4,h+4,4);c.fill();c.fillStyle=col;c.beginPath();c.roundRect(x-w/2,yy,Math.max(0,w*k),h,2);c.fill();};box(y,7,f.hp/f.maxHp,BAR[f.s]);box(y+11,2.5,f.stamina/100,'#7fc4e8');}
 for(const e of world.effects)if(e.kind==='text'){const age=1-e.life/e.total,[x,y]=toScreen(at(e.x),2.9,at(e.y+32)),n=Number(e.text),size=n>=12?32:n?24:20;c.globalAlpha=Math.min(1,(1-age)*2);c.font=`800 ${size*(1+.35*Math.max(0,1-age*6))}px system-ui`;c.lineWidth=5;c.strokeStyle='#1d130d';c.strokeText(e.text,x+22,y-age*34);c.fillStyle=e.color;c.fillText(e.text,x+22,y-age*34);c.globalAlpha=1;}
 if(world.countdown>0){const n=world.countdown>.5?String(Math.ceil(world.countdown-.4)):'FIGHT';c.font='800 96px system-ui';c.lineWidth=12;c.strokeStyle='#1d130d';c.strokeText(n,W/2,H*.36);c.fillStyle='#ffe4b0';c.fillText(n,W/2,H*.36);}}

export function drawArena(c,world,support,clock=performance.now()/1000){
 if(!gl)start();
 const night=!!world.night,key=night?'night':'day';if(!courtyard(night)){c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);c.fillStyle='#1a0a00';c.fillRect(0,0,W,H);return;}
 const court=stages[key]??=buildCourt(night),stage=court.scene;if(fx.group.parent!==stage)stage.add(fx.group);
 const dt=lastClock===null?0:Math.max(0,Math.min(.1,clock-lastClock));lastClock=clock;
 const fresh=lastWorld!==world;if(fresh){lastWorld=world;fx.clear();shake=0;}
 // Sharp on any screen: draw at the size the canvas really has.
 const ratio=Math.min(2,globalThis.devicePixelRatio||1),wide=Math.round(Math.min(1500,Math.max(480,(c.canvas.clientWidth||W)*ratio))),tall=Math.round(wide*H/W);
 if(c.canvas.width!==wide||c.canvas.height!==tall){c.canvas.width=wide;c.canvas.height=tall;}
 if(gl.domElement.width!==wide||gl.domElement.height!==tall)gl.setSize(wide,tall,false);
 frameShot(world,dt,fresh);
 for(const f of world.fighters){const id=f.s;let a=actors[id];if(!a||a.type!==f.t||a.model!==(options.models&&!!MODELS[f.t])){a?.group.parent?.remove(a.group);a=actors[id]=new Actor(f);}if(a.group.parent!==stage)stage.add(a.group);a.update(f,world,clock,dt,night);}
 seatPieces(support,stage);liveBenches(world,clock);telegraphs(world,stage);drawCover(world,stage);drawBolts(world,stage,clock);fx.read(world);fx.step(dt);
 court.clouds.position.x=Math.sin(clock*.05)*1.5;
 gl.render(stage,camera);
 c.setTransform(1,0,0,1,0,0);c.drawImage(gl.domElement,0,0);c.setTransform(wide/W,0,0,tall/H,0,0);overlay(c,world);}
export const stats=()=>gl&&{calls:gl.info.render.calls,triangles:gl.info.render.triangles};
// Build both courtyards and all champions ahead of time, so the first duel starts without a hitch.
export function prepare(){if(!gl)start();for(const night of [false,true])if(courtyard(night)){const court=stages[night?'night':'day']??=buildCourt(night);gl.compile(court.scene,camera);}for(const M of Object.values(MODELS))for(const s of ['w','b'])new M(s);}
