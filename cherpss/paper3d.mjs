// The Paper in 3D: a hooded mage made of parchment. Knocked out, the robe drops empty and pages fly.
import * as T from './vendor/three-r188.js';
import {Sculpt} from './toon.mjs';
import {Champion3D,ease,clamp,mix} from './champion3d.mjs';

const PAGE=['#e2b768','#d9aa58','#eac57c'],TRIM='#9a6430',HAND='#2b2028',TEAM={w:'#f6f1e6',b:'#36373f'};
// Cloth: a turned shape with folds, painted by height and fold.
function cloth(s,profile,paint,{folds=9,deep=.09,sides=36,at=[0,0,0],torn=0,vary=.025}={}){
 const g=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),sides),p=g.attributes.position,top=Math.max(...profile.map(q=>q[1])),low=Math.min(...profile.map(q=>q[1]));
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(x,z),k=(top-y)/(top-low),r=1+Math.sin(a*folds)*deep*k+Math.sin(a*(folds-4)+1)*deep*.5*k;p.setXYZ(i,x*r,y+(k>.95?Math.sin(a*folds*1.5+.6)*torn:0),z*r);}
 // The valleys of the folds are painted darker, so the cloth reads from far away.
 const tone=new T.Color(),shade=(c,n,r)=>{const a=Math.atan2(c.x,c.z),k=(top-c.y)/(top-low),v=Math.sin(a*folds);return'#'+tone.set(paint(c,n,r)).multiplyScalar(v<-.25?1-.38*Math.min(1,k+.35):1).getHexString();};
 return s.add(g,shade,{at,vary});}
function build(side){
 const team=TEAM[side],page=(c,n,r)=>PAGE[Math.floor(r()*3)],part={},even={cuts:22,depth:.06,rim:.07,shade:.74};
 // Under-robe of parchment and, over it, the shorter coat in the team's colour.
 part.hips=new Sculpt(3);cloth(part.hips,[[.98,-1.02],[1,-.98],[.82,-.55],[.58,-.05],[.42,.34]],(c,n,r)=>c.y<-.9?TRIM:page(c,n,r),{torn:.05});
 cloth(part.hips,[[.8,-.36],[.82,-.31],[.68,-.02],[.5,.36]],(c,n,r)=>Math.abs(Math.atan2(c.x,c.z))<.34?PAGE[1]:c.y<-.27?TRIM:team,{folds:7,torn:.07});
 part.hips.boulder([0,.2,.0],[.52,.1,.5],TRIM,{cuts:24,depth:.03,rim:.05});for(const s of [-1,1])part.hips.boulder([s*.3,-1.02,.72],[.2,.13,.28],HAND,{cuts:16,depth:.06,rim:.06});
 part.torso=new Sculpt(5);cloth(part.torso,[[.5,-.08],[.52,.2],[.5,.5],[.3,.72]],page,{deep:.04});
 // Shoulder cape with a parchment hem.
 cloth(part.torso,[[.86,.12],[.88,.17],[.74,.46],[.46,.74],[.24,.86]],(c,n,r)=>c.y<.25?TRIM:c.y<.36?page(c,n,r):team,{folds:8,deep:.08,torn:.06});part.torso.boulder([0,.6,.5],[.11,.11,.08],'#b06cff',{cuts:10,rim:.12});
 // Hood: a deep cowl around a dark hollow, with a drooping point.
 part.head=new Sculpt(7).boulder([0,.2,-.04],[.52,.5,.5],team,{...even,cuts:40}).taper([[0,.42,-.1],[0,.78,-.2],[.03,1.06,-.42],[.05,1.12,-.72],[.05,.94,-.94]],[.42,.29,.17,.095,.015],team,{sides:9,vary:.03});
 const rim=new T.TorusGeometry(.4,.085,7,22);part.head.add(rim,TRIM,{at:[0,.16,.33],size:[.98,1.1,1.1],vary:.03}).add(new T.SphereGeometry(1,18,12),'#120a18',{at:[0,.16,.3],size:[.37,.4,.17],smooth:true,vary:0});
 for(const[name,s,seed]of[['L',1,21],['R',-1,22]]){
  part['arm'+name]=new Sculpt(seed).boulder([0,-.18,0],[.2,.3,.2],team,even);
  const fore=part['fore'+name]=new Sculpt(seed+5);fore.taper([[0,.04,0],[0,-.2,0],[0,-.5,0]],[.17,.21,.3],(c,n,r)=>c.y<-.36?page(c,n,r):team,{sides:10,vary:.03}).boulder([0,-.58,0],[.15,.16,.15],HAND,{cuts:14,depth:.06,rim:.08});for(let k=0;k<3;k++)fore.taper([[-.08+k*.08,-.64,.05],[-.09+k*.09,-.78,.1],[-.08+k*.08,-.84,.18]],[.045,.04,.015],HAND,{sides:5});}
 // The rolled scroll it always carries.
 part.foreR.add(new T.CylinderGeometry(.12,.12,.66,12),PAGE[2],{at:[0,-.72,.16],turn:[0,0,Math.PI/2],vary:.03});for(const x of [-.4,.4])part.foreR.add(new T.CylinderGeometry(.075,.075,.16,8),TRIM,{at:[x,-.72,.16],turn:[0,0,Math.PI/2]});part.foreR.add(new T.CylinderGeometry(.135,.135,.1,12),'#8d4bd8',{at:[0,-.72,.16],turn:[0,0,Math.PI/2]});
 return part;}
const RIG={hips:[null,0,1.08,0],torso:['hips',0,.36,0],head:['torso',0,.86,.06],armL:['torso',.48,.58,.08],armR:['torso',-.48,.58,.08],foreL:['armL',0,-.42,0],foreR:['armR',0,-.42,0]};

let halo=null;export function softGlow(){if(halo)return halo;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,8,64,64,64);g.addColorStop(0,'rgba(150,70,255,.95)');g.addColorStop(.45,'rgba(150,80,255,.45)');g.addColorStop(1,'rgba(150,80,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);halo=new T.CanvasTexture(c);halo.colorSpace=T.SRGBColorSpace;return halo;}
// The page it reads from: runes drawn once, used for every spell.
let runes=null;function runePage(){if(runes)return runes;const c=document.createElement('canvas');c.width=256;c.height=192;const x=c.getContext('2d');x.fillStyle='#f6e3b4';x.fillRect(0,0,256,192);x.strokeStyle='#b98744';x.lineWidth=8;x.strokeRect(4,4,248,184);x.strokeStyle=x.fillStyle='#7b34d6';x.lineWidth=7;x.beginPath();x.arc(128,96,54,0,7);x.moveTo(166,96);x.arc(128,96,38,0,7);x.stroke();x.lineWidth=6;x.beginPath();for(let i=0;i<=5;i++){const a=i*Math.PI*.8-Math.PI/2;x[i?'lineTo':'moveTo'](128+Math.cos(a)*38,96+Math.sin(a)*38);}x.stroke();for(const px of [28,212])for(let i=0;i<5;i++)x.fillRect(px,34+i*28,i%2?18:12,9);
 runes=new T.CanvasTexture(c);runes.colorSpace=T.SRGBColorSpace;return runes;}

export class Paper3D extends Champion3D{
 constructor(side){super('paper',side,RIG,build);this.barHeight=3.75;this.size=1;
  this.eye=new T.MeshBasicMaterial({color:'#c98bff'});const core=new T.MeshBasicMaterial({color:'#ffffff'});
  for(const s of [-1,1]){const m=new T.Mesh(new T.SphereGeometry(1,12,8),this.eye);m.position.set(s*.15,.18,.47);m.scale.set(.085,.115,.04);m.rotation.z=s*.3;const dot=new T.Mesh(m.geometry,core);dot.scale.set(.45,.55,1.2);dot.position.z=.2;m.add(dot);this.parts.head.add(m);}
  // Open scroll and its glow, unrolled while casting or guarding.
  this.sheet=new T.Group();const page=new T.Mesh(new T.PlaneGeometry(1.35,1),new T.MeshBasicMaterial({map:runePage(),side:T.DoubleSide}));this.sheet.add(page);const roll=new T.CylinderGeometry(.09,.09,1.1,10),wood=new T.MeshBasicMaterial({color:'#a06a34'});for(const x of [-.7,.7]){const r=new T.Mesh(roll,wood);r.position.x=x;this.sheet.add(r);}
  this.glow=new T.Mesh(new T.PlaneGeometry(3.2,2.8),new T.MeshBasicMaterial({map:softGlow(),transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));this.glow.position.z=-.05;this.sheet.add(this.glow);this.sheet.position.set(0,.42,1.05);this.sheet.visible=false;this.joints.torso.add(this.sheet);this.open=0;}
 target(f,world,clock){
  const p=this.pose(),float=Math.sin(clock*2.4),w=this.weight,s=Math.sin(this.stride*1.3);let lift=.06+float*.05,open=0,speed=12;
  p.hips=[.1*w,s*.1*w,s*.05*w];p.torso=[.1+.16*w,0,0];p.head=[-.02-float*.03,Math.sin(clock*1.1)*.16*(1-w),-s*.05*w];p.armL=[-.42+float*.05-s*.25*w,0,.34];p.armR=[-.5-float*.05+s*.25*w,0,-.3];p.foreL=[-.75,0,-.2];p.foreR=[-1.05,0,.2];
  const shot=this.attackAge(f),big=this.specialAge(f);
  if(world.done&&world.result?.winner===f.s){const b=Math.abs(Math.sin(clock*4));p.torso=[-.12,0,0];p.head=[-.22,0,0];p.hips=[0,Math.sin(clock*2)*.3,0];p.armL=[-2.5-b*.3,0,.55];p.armR=[-2.5-b*.3,0,-.55];p.foreL=[-.4,0,0];p.foreR=[-.4,0,0];lift=.25+b*.35;}
  else if(f.guard){p.torso[0]=.2;p.armL=[-1.25,0,.18];p.armR=[-1.25,0,-.18];p.foreL=[-.35,0,-.1];p.foreR=[-.35,0,.1];p.head[0]=.12;open=1;lift=-.04;speed=24;}
  else if(big<.5){const k=ease(clamp((big-.1)/.4));p.torso=[mix(-.22,.1,k),0,0];p.armL=[-1.5,0,.3];p.armR=[-1.5,0,-.3];p.foreL=[-.15,0,0];p.foreR=[-.15,0,0];p.head[0]=-.1;open=1.35;lift=mix(.4,.06,k);speed=34;}
  else if(shot<.34){const k=ease(clamp((shot-.08)/.26));p.torso=[mix(.32,.1,k),mix(-.35,0,k),0];p.armL=[mix(-1.6,-.42,k),0,mix(.05,.34,k)];p.foreL=[mix(-.05,-.75,k),0,0];p.armR=[-1.1,0,-.35];p.foreR=[-.9,0,.3];open=.85*(1-k);speed=36;}
  else if(f.flash>0){p.torso=[-.3,0,.2];p.head=[.35,0,0];p.armL[2]=.95;p.armR[2]=-.95;speed=34;}
  this.goal=open;return{p,lift,speed};}
 update(f,world,clock,dt){super.update(f,world,clock,dt);const goal=this.fallen?0:this.goal??0;this.open+=(goal-this.open)*Math.min(1,dt*22);const k=Math.max(.001,this.open);this.sheet.visible=k>.06;this.sheet.scale.set(k,Math.min(1.2,.45+k*.6),1);this.glow.material.opacity=Math.min(.9,k*.8)*(.8+.2*Math.sin(clock*22));this.sheet.rotation.x=f.guard?-.1:-.55;}
 fall(){this.eye.color.set('#c98bff');}
 lie(dt,clock){const t=this.fallen.t,k=ease(clamp(t/.5)),p=this.pose();
  // The light in the hood goes out, then there is nobody inside.
  this.eye.color.set('#c98bff').multiplyScalar(clamp(1-t*1.6,.04,1));p.hips=[0,.3*k,0];p.torso=[.25,0,.12];p.head=[.55,.3,.35];p.armL=[-.2,0,1.25];p.armR=[-.3,0,-1.3];p.foreL=[-.1,0,.2];p.foreR=[-.1,0,-.2];this.blend(p,0,1-Math.exp(-12*dt));
  this.body.scale.set(1+.32*k,1-.76*k,1+.32*k);this.joints.torso.position.y=.36;}
 stand(){super.stand();this.eye?.color.set('#c98bff');}
}
