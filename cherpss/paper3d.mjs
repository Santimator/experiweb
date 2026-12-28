// The Paper in 3D: a small mage lost inside a huge hood, dressed in loose torn pages that swing on
// their own. Knocked out, the robe falls open on the floor, empty, and the pages fly.
import * as T from './vendor/three-r188-2.js';
import {Sculpt,ovalZ,ovalY} from './toon.mjs';
import {Champion3D,ease,clamp,mix} from './champion3d.mjs';

const PAGE=['#edc67e','#e4b96c','#f3d291'],BURNT='#a8713a',ROPE='#c8923c',HAND='#33262e',BOOT='#2c2126',SHADE='#7d5228',VOID='#0d0714',TEAM={w:'#f7f3ec',b:'#36363e'},DIM={w:'#cfc6bd',b:'#25252c'};
const page=(c,n,r)=>PAGE[Math.floor(r()*3)];
// One hanging page, facing +z, from row 0 (top) down to a torn edge. rows: [half width, y, z].
// The sides turn back around the body and the lower corners curl out.
function hanging(s,rows,paint,{torn=.1,round=.5,thick=.022,seed=1,cols=4}={}){const rings=rows.map(([w,y,z],i)=>{const k=i/(rows.length-1),front=[],back=[];
  for(let j=0;j<=cols;j++){const u=j/cols*2-1,rip=i===rows.length-1?(((j*7+seed*3)%5)/4-.35)*torn:0,x=u*w,q=z-u*u*w*round+(Math.abs(u)===1?k*k*.05:0)+Math.sin(u*4.7+seed)*.028*k;front.push([x,y-rip,q]);back.unshift([x,y-rip,q-thick]);}return[...front,...back];});
 return s.loft(rings,(c,n,r,i,k)=>paint(c,n,r,i,k,i>=rows.length-2),{vary:.04});}
const SKIRT=[0,.78,1.62,2.5,-2.5,-1.62,-.78];
function build(side){
 const team=TEAM[side],dim=DIM[side],part={},leaf=(tone,edge)=>(c,n,r,i,k,low)=>k>=5&&k<9?SHADE:low&&(k%2?r()<.8:r()<.3)?edge:tone;
 part.hips=new Sculpt(3).loft([ovalY(0,-.3,0,.36,.33,8),ovalY(0,-.08,0,.27,.24,8),ovalY(0,.12,0,.25,.21,8)],dim);
 // Rope belt with a knot and two ends.
 for(let i=0;i<14;i++){const a=i/14*Math.PI*2,b=(i+1.25)/14*Math.PI*2;part.hips.taper([[Math.sin(a)*.3,.07,Math.cos(a)*.27],[Math.sin(b)*.3,.13,Math.cos(b)*.27]],[.045,.045],i%2?ROPE:'#a87526',{sides:5});}
 part.hips.boulder([.06,.08,.31],[.075,.07,.06],ROPE,{cuts:10,rim:0}).taper([[.05,.05,.33],[.02,-.12,.42],[.04,-.27,.47]],[.03,.026,.03],ROPE,{sides:5}).taper([[.08,.05,.33],[.15,-.09,.41],[.16,-.2,.45]],[.03,.026,.03],ROPE,{sides:5});
 // Skirt: eight separate pages of different lengths. The front one is the robe in the team's colour.
 SKIRT.forEach((a,i)=>{const front=i===0,long=[-.5,-.46,-.54,-.5,-.56,-.48,-.5][i],wide=[.26,.3,.34,.36,.36,.34,.3][i],low=i===0?-.05:i%2?.03:0;
  hanging(part['skirt'+i]=new Sculpt(40+i),[[.13,.1,.25+low],[.19,-.06,.31+low],[wide*.82,long*.58,.52+low],[wide,long,.76+low]],leaf(front?team:PAGE[[0,2,0,1,2,1,0][i]],front?PAGE[0]:BURNT),{torn:front?.05:.13,seed:i+2,round:.4});});
 // Slim body, crossed collar.
 part.torso=new Sculpt(5).loft([ovalY(0,.02,0,.24,.2,8),ovalY(0,.3,.01,.29,.23,8),ovalY(0,.54,0,.3,.22,8),ovalY(0,.7,0,.15,.14,8)],(c,n,r,i,k)=>k%3?team:dim);
 for(const s of [-1,1])part.torso.loft([[-.05,.05],[.05,.26],[.15,.46]].map(([x,y],i)=>[[s*(x-.055),y,.235-i*.012],[s*(x+.055),y,.225-i*.02],[s*(x+.055),y,.2-i*.02],[s*(x-.055),y,.2-i*.012]]),page);
 // A torn page over each shoulder, and one long cape down the back.
 for(const[a,seed]of [[1.25,1],[-1.25,2]]){const one=new Sculpt(60+seed);hanging(one,[[.12,.6,.14],[.24,.54,.34],[.27,.4,.47],[.24,.26,.55]],leaf(team,PAGE[0]),{torn:.12,seed,round:.4});merge(part.torso,one,a);}
 hanging(part.cape=new Sculpt(70),[[.16,.06,.06],[.34,-.14,.2],[.42,-.5,.33],[.5,-.86,.5],[.56,-1.12,.68]],(c,n,r,i,k,low)=>k>=7&&k<13?dim:low?(k%2?PAGE[0]:PAGE[1]):i===2&&k%2&&r()<.6?PAGE[0]:team,{torn:.2,seed:3,round:.55,cols:6});
 // Hood: one skin from the drooping tip to the brim, over the brim and back into the dark.
 const N=12,brow=co=>[1-Math.max(0,co)**3*.42-Math.max(0,-co)*.14,0,0],peak=(co)=>[1-Math.max(0,co)**2*.5-Math.max(0,-co)*.2,0,Math.max(0,co)**2*.2-Math.max(0,-co)*.1];
 part.head=new Sculpt(7).loft([ovalZ(.1,.36,-1.02,.012,.012,N),ovalZ(.08,.54,-.94,.07,.08,N),ovalZ(.05,.74,-.74,.13,.14,N),ovalZ(.02,.74,-.5,.25,.25,N,brow),ovalZ(0,.56,-.24,.42,.42,N,brow),ovalZ(0,.42,.06,.54,.52,N,brow),ovalZ(0,.37,.3,.57,.54,N,brow),ovalZ(0,.34,.52,.52,.56,N,peak),ovalZ(0,.33,.53,.43,.45,N,peak),ovalZ(0,.33,.3,.4,.4,N),ovalZ(0,.33,.1,.3,.3,N)],
  (c,n,r,i,k,half)=>i>=8?VOID:i===7?BURNT:i===6?page(c,n,r):i===5?(half?page(c,n,r):team):(k===3||k===8||i===3&&k%4===1)?dim:team,{vary:.03});
 for(const[name,s,seed]of[['L',1,21],['R',-1,22]]){
  part['arm'+name]=new Sculpt(seed).loft([ovalY(0,.06,0,.1,.1,8),ovalY(0,-.06,0,.15,.14,8),ovalY(0,-.42,0,.13,.13,8)],(c,n,r,i,k)=>k===4?dim:team);
  // Bell sleeve: flares to a wide torn cuff, longer underneath, dark inside.
  const cuff=(y,w,drop)=>ovalY(0,y,0,w,w*1.05,10).map(([x,q,z],i)=>[x,q-Math.max(0,-z/w)*drop-(i%2)*.035,z-Math.max(0,-z/w)*drop*.35]);
  const fore=part['fore'+name]=new Sculpt(seed+5).loft([ovalY(0,.05,0,.1,.1,10),ovalY(0,-.1,0,.155,.15,10),cuff(-.28,.22,.1),cuff(-.42,.31,.2),cuff(-.41,.27,.18),ovalY(0,-.2,0,.12,.12,10)],(c,n,r,i,k,half)=>i>=4?VOID:i===3?BURNT:i===2?(half?team:PAGE[0]):team);
  fore.taper([[0,-.15,0],[0,-.46,0],[0,-.54,0]],[.07,.06,.085],HAND,{sides:6}).boulder([0,-.6,.01],[.095,.09,.08],HAND,{cuts:14,depth:.05,rim:0});
  for(let k=0;k<4;k++)fore.taper([[-.075+k*.05,-.65,.03],[-.09+k*.06,-.76,.07],[-.085+k*.057,-.8,.15]],[.03,.028,.012],HAND,{sides:5});
  part['leg'+name]=new Sculpt(seed+10).taper([[0,.02,0],[0,-.34,.01],[0,-.7,0]],[.14,.11,.095],BOOT,{sides:7}).loft([ovalZ(0,-.81,-.15,.085,.08,8),ovalZ(0,-.78,-.02,.14,.14,8),ovalZ(0,-.82,.2,.15,.105,8),ovalZ(0,-.84,.42,.1,.07,8)],(c,n)=>c.y<-.88?'#150f12':BOOT).taper([[0,-.6,0],[0,-.68,0]],[.13,.13],'#4a3a3e',{sides:8});}
 // The rolled scroll: a tube with flared ends and a spiral showing at each.
 part.scroll=new Sculpt(90).loft([ovalY(0,-.42,0,.15,.15,10),ovalY(0,-.3,0,.115,.115,10),ovalY(0,0,0,.095,.095,10),ovalY(0,.3,0,.115,.115,10),ovalY(0,.42,0,.15,.15,10)],(c,n,r,i)=>i<0||i>=4?BURNT:page(c,n,r));for(const y of [-.43,.43])part.scroll.add(new T.TorusGeometry(.085,.017,5,14),'#6d421c',{at:[0,y,0],turn:[Math.PI/2,0,0]}).add(new T.SphereGeometry(.035,8,6),'#6d421c',{at:[0,y,0]});part.scroll.add(new T.CylinderGeometry(.106,.106,.07,10),'#8d4bd8');
 return part;}
// Puts a finished piece into another one, turned around the body.
function merge(into,one,a){const c=Math.cos(a),s=Math.sin(a);for(const k of ['position','normal','hull'])for(let i=0;i<one[k].length;i+=3){const x=one[k][i],z=one[k][i+2];into[k].push(x*c+z*s,one[k][i+1],z*c-x*s);}into.colour.push(...one.colour);}
const RIG={hips:[null,0,1.0,0],...Object.fromEntries(SKIRT.map((a,i)=>['skirt'+i,['hips',0,0,0]])),torso:['hips',0,.1,0],cape:['torso',0,.5,-.02],head:['torso',0,.62,.02],armL:['torso',.31,.52,0],armR:['torso',-.31,.52,0],foreL:['armL',0,-.38,0],foreR:['armR',0,-.38,0],scroll:['foreR',0,-.68,.1],legL:['hips',.17,-.1,0],legR:['hips',-.17,-.1,0]};

let halo=null;export function softGlow(){if(halo)return halo;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,8,64,64,64);g.addColorStop(0,'rgba(150,70,255,.95)');g.addColorStop(.45,'rgba(150,80,255,.45)');g.addColorStop(1,'rgba(150,80,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);halo=new T.CanvasTexture(c);halo.colorSpace=T.SRGBColorSpace;return halo;}
// The page it reads from: runes drawn once, used for every spell.
let runes=null;function runePage(){if(runes)return runes;const c=document.createElement('canvas');c.width=192;c.height=288;const x=c.getContext('2d');x.fillStyle='#f8e6b8';x.fillRect(0,0,192,288);x.strokeStyle='#c08f4a';x.lineWidth=7;x.strokeRect(3,3,186,282);x.strokeStyle=x.fillStyle='#8a3df0';x.lineWidth=7;x.beginPath();x.arc(96,120,58,0,7);x.moveTo(136,120);x.arc(96,120,40,0,7);x.stroke();x.lineWidth=6;x.beginPath();for(let i=0;i<=5;i++){const a=i*Math.PI*.8-Math.PI/2;x[i?'lineTo':'moveTo'](96+Math.cos(a)*40,120+Math.sin(a)*40);}x.stroke();for(let i=0;i<4;i++)x.fillRect(32,206+i*17,[128,96,118,70][i],8);x.fillRect(40,30,112,8);
 runes=new T.CanvasTexture(c);runes.colorSpace=T.SRGBColorSpace;return runes;}

export class Paper3D extends Champion3D{
 constructor(side){super('paper',side,RIG,build);this.barHeight=4.1;this.size=1.42;
  this.joints.cape.rotation.order='YXZ';this.now.cape=[0,Math.PI,0];SKIRT.forEach((a,i)=>{this.joints['skirt'+i].rotation.order='YXZ';this.now['skirt'+i]=[0,a,0];});
  // Tall glowing eyes, deep inside the hood.
  this.eye=new T.MeshBasicMaterial({color:'#b565ff'});const core=new T.MeshBasicMaterial({color:'#ffffff'}),oval=new T.SphereGeometry(1,12,10);
  for(const s of [-1,1]){const m=new T.Mesh(oval,this.eye);m.position.set(s*.15,.31,.47);m.scale.set(.082,.135,.03);m.rotation.z=-s*.12;const dot=new T.Mesh(oval,core);dot.scale.set(.56,.68,1.2);dot.position.z=.2;m.add(dot);this.parts.head.add(m);}
  // Open scroll and its glow, unrolled while casting or guarding.
  this.sheet=new T.Group();const bent=new T.PlaneGeometry(.95,1.35,1,8),q=bent.attributes.position;for(let i=0;i<q.count;i++)q.setZ(i,Math.cos(q.getY(i)*2.1)*.16-.1);const sheet=new T.Mesh(bent,new T.MeshBasicMaterial({map:runePage(),side:T.DoubleSide}));sheet.castShadow=true;this.sheet.add(sheet);
  const roll=new Sculpt(95);for(const y of [-.68,.68]){roll.add(new T.CylinderGeometry(.1,.1,1.06,10),PAGE[1],{at:[0,y,-.06],turn:[0,0,Math.PI/2]});for(const x of [-.57,.57])roll.add(new T.CylinderGeometry(.06,.075,.12,8),ROPE,{at:[x,y,-.06],turn:[0,0,Math.PI/2]});}this.sheet.add(roll.mesh(this.material,null));
  this.glow=new T.Mesh(new T.PlaneGeometry(2.9,3.2),new T.MeshBasicMaterial({map:softGlow(),transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));this.glow.position.z=-.12;this.sheet.add(this.glow);this.sheet.position.set(0,.45,.98);this.sheet.visible=false;this.joints.torso.add(this.sheet);this.open=0;}
 // Every page of the skirt swings with its own delay, opens with speed and settles with the breath.
 cloth(p,clock,w,open=0){p.cape=[.05-Math.sin(clock*1.9)*.05-w*(.55+Math.sin(this.stride*2)*.12)-open*.9+p.torso[0],Math.PI+Math.sin(clock*1.4)*.06,Math.sin(this.stride*1.25)*.12*w];SKIRT.forEach((a,i)=>{const flow=Math.sin(clock*2.2+i*1.9)*.045+Math.sin(this.stride*2+i*1.3)*.11*w,behind=Math.cos(a);p['skirt'+i]=[-.02-flow-(behind<0?.42*w*-behind:-.2*w*behind)-open*(.8+.2*Math.sin(i*2.4)),a,0];});}
 target(f,world,clock){
  const p=this.pose(),breath=Math.sin(clock*2.4),w=this.weight,s=Math.sin(this.stride*1.25);let lift=breath*.012,open=0,flare=0,speed=12;
  p.hips=[.04*w,s*.12*w,0];p.torso=[.1+.2*w,-.1*(1-w),0];p.head=[-.2-.12*w-breath*.02,.12*(1-w)+Math.sin(clock*1.1)*.14*(1-w),-s*.05*w];
  p.armL=[-.3+breath*.04-s*.3*w,0,.72];p.foreL=[-.95,0,-.35];p.armR=[-.62-breath*.03+s*.2*w,0,-.42];p.foreR=[-1.5,0,.35];p.scroll=[.5,0,-.25];
  p.legL=[-.3+s*.62*w,.25,.26];p.legR=[.22-s*.62*w,-.35,-.28];
  const shot=this.attackAge(f),big=this.specialAge(f);
  if(world.done&&world.result?.winner===f.s){const b=Math.abs(Math.sin(clock*4));p.torso=[-.08,0,0];p.head=[-.28,Math.sin(clock*2)*.2,0];p.armR=[-2.7,0,-.35];p.foreR=[-.3,0,.1];p.scroll=[1.5,0,0];p.armL=[-.5,0,1+b*.3];p.foreL=[-.8,0,0];lift=.04+b*.24;flare=b*.35;}
  else if(f.guard){p.torso[0]=.16;p.armL=[-1.15,0,.22];p.armR=[-1.15,0,-.22];p.foreL=[-.45,0,-.2];p.foreR=[-.45,0,.2];p.head[0]=-.05;open=1;lift=-.05;speed=24;}
  else if(big<.55){const k=ease(clamp((big-.14)/.41));p.torso=[mix(-.2,.1,k),0,0];p.head[0]=mix(-.34,-.2,k);p.armL=[mix(-1.65,-.3,k),0,mix(.5,.72,k)];p.armR=[mix(-1.65,-.62,k),0,mix(-.5,-.42,k)];p.foreL=[mix(-.25,-.95,k),0,mix(-.3,-.35,k)];p.foreR=[mix(-.25,-1.5,k),0,mix(.3,.35,k)];open=1.3*(1-k*k);flare=.85*(1-k);lift=.42*(1-k);speed=34;}
  else if(shot<.34){const k=ease(clamp((shot-.08)/.26));p.torso=[mix(.3,.1,k),mix(-.45,-.1,k),0];p.armL=[mix(-1.55,-.3,k),0,mix(.05,.72,k)];p.foreL=[mix(-.1,-.95,k),0,mix(0,-.35,k)];p.armR=[mix(-1,-.62,k),0,-.42];open=.7*(1-k);flare=.22*(1-k);speed=36;}
  else if(f.flash>0){p.torso=[-.3,0,.2];p.head=[.3,0,0];p.armL[2]=1.2;p.armR[2]=-1.1;flare=.35;speed=34;}
  this.cloth(p,clock,w,flare);this.goal=open;return{p,lift,speed};}
 update(f,world,clock,dt){super.update(f,world,clock,dt);const goal=this.fallen?0:this.goal??0;this.open+=(goal-this.open)*Math.min(1,dt*22);const k=Math.max(.001,this.open);this.sheet.visible=k>.06;this.parts.scroll.visible=k<.35;this.sheet.scale.set(Math.min(1.15,.55+k*.5),k,1);this.glow.material.opacity=Math.min(.85,k*.75)*(.8+.2*Math.sin(clock*22));this.sheet.rotation.x=f.guard?-.18:-.5;}
 fall(){}
 lie(dt,clock){const t=this.fallen.t,k=ease(clamp(t/.55)),p=this.pose();
  // The eyes go out, the legs are gone and the pages open flat like a flower.
  this.eye.color.set('#b565ff').multiplyScalar(clamp(1-t*1.6,.03,1));for(const n of ['legL','legR'])this.parts[n].scale.setScalar(Math.max(.001,1-k*1.4));
  this.cloth(p,0,0,0);SKIRT.forEach((a,i)=>p['skirt'+i][0]=-.98-.1*Math.sin(i*2.4));p.torso=[.5,0,.1];p.cape=[-.75,Math.PI+.3,0];p.head=[.35,.35,.4];p.armL=[-.3,0,1.35];p.armR=[-.4,0,-1.4];p.foreL=[-.2,0,.15];p.foreR=[-.2,0,-.15];p.scroll=[1.5,0,0];this.blend(p,-.78*k,1-Math.exp(-12*dt));}
 stand(){super.stand();this.eye?.color.set('#b565ff');for(const n of ['legL','legR'])this.parts[n]?.scale.setScalar(1);}
}
