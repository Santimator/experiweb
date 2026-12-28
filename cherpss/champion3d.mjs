// What the three 3D champions share: a skeleton of stiff parts whose pose is computed from the fight
// itself (arena.mjs), so what you see is always what the rules are doing.
import * as T from './vendor/three-r188-2.js';
import {toon,outlineMaterial} from './toon.mjs';
export const ease=t=>t*t*(3-2*t),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
// A crescent blade or any flat cut-out: x runs down the arm (-y), y runs forward (+z).
export function alongArm(geometry){return geometry.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0,-1,0),new T.Vector3(0,0,1),new T.Vector3(-1,0,0)));}
const kits={};
export class Champion3D{
 // rig: {joint:[parent,x,y,z]}, parents first. build(side): {joint:Sculpt}.
 constructor(name,side,rig,build){
  this.side=side;this.group=new T.Group();this.body=new T.Group();this.group.add(this.body);this.rig=rig;this.names=Object.keys(rig);this.joints={};this.parts={};this.now={};
  this.material=toon();const ink=outlineMaterial(),shapes=kits[name+side]??=Object.fromEntries(Object.entries(build(side)).map(([k,s])=>[k,s.geometry()]));
  for(const n of this.names){const[parent,x,y,z]=rig[n],joint=new T.Group();joint.position.set(x,y,z);(parent?this.joints[parent]:this.body).add(joint);this.joints[n]=joint;this.now[n]=[0,0,0];
   const part=new T.Group();if(shapes[n]){const m=new T.Mesh(shapes[n],this.material);m.castShadow=m.receiveShadow=true;part.add(m,new T.Mesh(shapes[n],ink));}joint.add(part);this.parts[n]=part;}
  this.root=this.names[0];this.lift=0;this.stride=0;this.weight=0;this.hand=1;this.fallen=null;this.last=null;this.strideRate=.052;}
 pose(){return Object.fromEntries(this.names.map(n=>[n,[0,0,0]]));}
 attackAge(f){return f.cd>0?f.base.attackCd*(1-f.buff.attackSpeed)-f.cd:9;}
 specialAge(f){return f.specialCd>0?f.base.specialCd*f.buff.cooldown-f.specialCd:99;}
 update(f,world,clock,dt){
  if(this.world!==world){this.world=world;this.stand();this.fallen=null;this.last=null;this.weight=0;}
  if(world.done&&world.result?.winner!==f.s){if(!this.fallen){this.fallen={t:0};this.material.emissive.set('#000000');this.fall(f);}this.fallen.t+=dt;this.lie(dt,clock);return;}
  // Strides follow the ground actually covered, so the feet never skate.
  const moved=this.last?Math.hypot(f.x-this.last[0],f.y-this.last[1]):0;this.last=[f.x,f.y];
  this.stride+=Math.min(moved,12)*this.strideRate;this.weight+=((f.moving&&moved>.05?1:0)-this.weight)*Math.min(1,dt*9);
  const age=this.attackAge(f);if(age<(this.lastAge??9)&&age<.12)this.hand*=-1;this.lastAge=age;
  const{p,lift=0,speed=11}=this.target(f,world,clock);this.blend(p,lift,1-Math.exp(-speed*dt));
  this.material.emissive.set(f.flash>.08?'#7a5a48':'#000000');}
 blend(p,lift,k){for(const n of this.names){const a=this.now[n],b=p[n];for(let i=0;i<3;i++)a[i]+=(b[i]-a[i])*k;this.joints[n].rotation.set(...a);}this.lift+=(lift-this.lift)*k;this.joints[this.root].position.y=this.rig[this.root][2]+this.lift;}
 stand(){this.body.position.set(0,0,0);this.body.rotation.set(0,0,0);this.body.scale.set(1,1,1);this.lift=0;}
}
