// The Scissors in 3D: a lean mantis assassin, all points and edges, with two serrated sickles.
// Knocked out, it ends up on its back.
import * as T from './vendor/three-r188-2.js';
import {Sculpt,ovalZ,ovalY} from './toon.mjs';
import {Champion3D,ease,clamp,mix} from './champion3d.mjs';

const SHELL=['#178a80','#127069','#1f9f92'],DEEP='#0c4a49',GREEN='#5d8a3c',HORN='#7a4d26',CLAW='#2a211d',LIGHT='#f3f7f8',STEEL='#b3c0c7',DULL='#7f9098',TEAM={w:'#f6f2ea',b:'#33343b'};
// Steel sickle: thin diamond section, sharp outside, saw teeth inside. Runs down -y, curving to -z.
function sickle(s){const rings=[],N=15;for(let i=0;i<=N;i++){const t=i/N,a=-.12+t*1.62,R=1.16,y=-Math.sin(a)*R,z=(Math.cos(a)-1)*R+.1,ny=-Math.sin(a),nz=Math.cos(a),wide=.31*Math.pow(Math.sin(Math.PI*Math.min(1,.2+t*.8)),.75)*(1-t*.25)+.001,tooth=i>1&&i<N-2&&i%2?.075:0,thick=.034*(1-t*.8),out=wide*.42,inn=-(wide*.58-tooth);
  rings.push([[0,y+ny*out,z+nz*out],[thick,y+ny*(out*.1),z+nz*(out*.1)],[0,y+ny*inn,z+nz*inn],[-thick,y+ny*(out*.1),z+nz*(out*.1)]]);}
 s.loft(rings,(c,n,r,i,k)=>k===0||k===3?(i%5===4?STEEL:LIGHT):i%2?DULL:STEEL,{vary:.02});
 return s.taper([[0,.1,.02],[0,-.1,.06]],[.075,.09],CLAW,{sides:6});}
function build(side){
 const team=TEAM[side],shell=(c,n,r)=>SHELL[Math.floor(r()*3)],part={},spike=(s,from,mid,to,w,col)=>s.taper([from,mid,to],[w,w*.62,.004],col,{sides:4,vary:.05});
 // Hips and a pointed abdomen under the wings.
 part.hips=new Sculpt(3).loft([ovalY(0,-.16,0,.1,.1,6),ovalY(0,-.04,0,.23,.19,6),ovalY(0,.1,0,.17,.15,6),ovalY(0,.2,.02,.13,.12,6)],shell);
 part.tail=new Sculpt(4).taper([[0,.04,-.06],[0,.02,-.3],[0,-.05,-.62],[0,-.17,-.94],[0,-.33,-1.28]],[.12,.2,.17,.1,.004],(c,n,r)=>Math.floor(-c.z*7)%2?GREEN:shell(c,n,r),{sides:6});
 // Wasp waist opening into a V-shaped chest.
 part.torso=new Sculpt(5).loft([ovalY(0,-.02,0,.12,.11,8,.5),ovalY(0,.22,.02,.15,.14,8,.5),ovalY(0,.56,.04,.34,.23,8,.5),ovalY(0,.78,.03,.38,.22,8,.5),ovalY(0,.94,.03,.22,.16,8,.5),ovalY(0,1.12,.08,.1,.1,8,.5)],(c,n,r,i,k)=>(k===7||k===0||k===6)&&i<4?team:shell(c,n,r));
 for(const x of [-1,1])spike(part.torso,[x*.1,.98,-.1],[x*.16,1.1,-.26],[x*.2,1.18,-.5],.075,SHELL[0]);
 // Wedge head: broad at the eyes, ending in a beak, with swept-back crests.
 const wedge=(co)=>[1-Math.max(0,-co)*.35,0,0];
 part.head=new Sculpt(6).loft([ovalZ(0,.24,-.36,.06,.05,8,wedge),ovalZ(0,.22,-.16,.27,.17,8,wedge),ovalZ(0,.18,.1,.37,.2,8,wedge),ovalZ(0,.09,.34,.23,.15,8,wedge),ovalZ(0,-.03,.56,.1,.075,8,wedge),ovalZ(0,-.12,.72,.012,.01,8)],(c,n,r,i,k)=>(k===0||k===7)&&i<4?team:c.y<.05?DEEP:shell(c,n,r));
 for(const x of [-1,1]){part.head.taper([[x*.1,.17,.5],[x*.21,.39,.2],[x*.26,.5,-.18],[x*.24,.58,-.66]],[.035,.07,.06,.004],team,{sides:4});
  part.head.taper([[x*.12,.36,.08],[x*.17,.66,-.02],[x*.3,.9,-.3],[x*.44,.98,-.72],[x*.55,.9,-1.14],[x*.62,.7,-1.46]],[.052,.045,.038,.03,.019,.003],HORN,{sides:5});
  spike(part.head,[x*.09,-.05,.52],[x*.13,-.18,.62],[x*.03,-.27,.72],.035,CLAW);}
 for(const[name,s,seed]of[['L',1,21],['R',-1,22]]){
  // Pointed pauldron, thin arm, elbow blade, saw-edged forearm.
  part['arm'+name]=new Sculpt(seed).taper([[0,.03,0],[0,-.12,0],[0,-.52,0]],[.07,.1,.06],shell,{sides:5}).loft([ovalY(s*-.06,.13,0,.1,.13,6),ovalY(s*.05,.1,0,.2,.2,6),ovalY(s*.16,-.02,-.01,.2,.19,6),ovalY(s*.24,-.18,-.02,.06,.1,6)],(c,n,r,i)=>i>=2?SHELL[2]:team);
  spike(part['arm'+name],[s*.12,.1,-.04],[s*.3,.26,-.12],[s*.52,.36,-.28],.085,team);spike(part['arm'+name],[0,-.48,0],[0,-.46,-.17],[0,-.36,-.38],.06,SHELL[1]);
  part['fore'+name]=new Sculpt(seed+4).taper([[0,.02,0],[0,-.16,.01],[0,-.5,0]],[.06,.105,.055],(c,n,r)=>c.y>-.18?team:shell(c,n,r),{sides:5});
  for(let k=0;k<3;k++)spike(part['fore'+name],[s*.05,-.12-k*.13,-.03],[s*.12,-.13-k*.13,-.07],[s*.21,-.08-k*.13,-.13],.036,SHELL[2]);
  part['fore'+name].taper([[0,-.48,0],[0,-.56,0],[0,-.66,.01]],[.055,.085,.06],CLAW,{sides:6});
  part['blade'+name]=sickle(new Sculpt(seed+30));
  // Long leaf-shaped wing case with a raised middle rib and a needle tip.
  const leaf=[[0,.05],[-.25,.17],[-.6,.24],[-.95,.22],[-1.3,.13],[-1.7,.002]].map(([y,w],i)=>{const z=-.05-Math.sin(i/5*Math.PI)*.12;return[[s*w*.15,y,z-.055],[s*w,y,z+.01],[s*w*.15,y,z+.02],[-s*w*.55,y,z]];});
  part['wing'+name]=new Sculpt(seed+8).loft(leaf,(c,n,r,i,k)=>k===2||k===1?GREEN:i>3?SHELL[2]:team,{vary:.03});
  part['leg'+name]=new Sculpt(seed+12).taper([[0,.06,0],[0,-.14,.03],[0,-.4,.02],[0,-.62,0]],[.09,.165,.12,.06],shell,{sides:6});spike(part['leg'+name],[s*.1,-.1,0],[s*.19,-.12,-.03],[s*.27,.04,-.1],.05,team);
  part['shin'+name]=new Sculpt(seed+16).taper([[0,.03,0],[0,-.16,-.02],[0,-.66,0]],[.065,.095,.04],shell,{sides:5});spike(part['shin'+name],[0,-.02,.03],[0,.05,.15],[0,.2,.27],.065,team);
  const foot=part['foot'+name]=new Sculpt(seed+20);for(const k of [-1,0,1])foot.taper([[0,.02,0],[k*.09,0,.17],[k*.17,.03,.33],[k*.21,-.1,.54]],[.05,.055,.04,.003],(c)=>c.z>.24?CLAW:SHELL[1],{sides:4});spike(foot,[0,.02,-.02],[0,.02,-.14],[0,-.08,-.3],.04,CLAW);}
 return part;}
const RIG={hips:[null,0,1.13,0],tail:['hips',0,.02,-.08],torso:['hips',0,.16,.02],wingL:['torso',.13,.9,-.2],wingR:['torso',-.13,.9,-.2],head:['torso',0,1.06,.16],armL:['torso',.42,.8,.05],armR:['torso',-.42,.8,.05],foreL:['armL',0,-.52,0],foreR:['armR',0,-.52,0],bladeL:['foreL',0,-.6,0],bladeR:['foreR',0,-.6,0],legL:['hips',.16,-.05,0],legR:['hips',-.16,-.05,0],shinL:['legL',0,-.62,0],shinR:['legR',0,-.62,0],footL:['shinL',0,-.66,0],footR:['shinR',0,-.66,0]};

export class Scissors3D extends Champion3D{
 constructor(side){super('scissors',side,RIG,build);this.barHeight=4.1;this.size=1.34;this.strideRate=.082;
  // Slanted almond eyes tucked under the crests.
  const eye=new T.MeshBasicMaterial({color:'#ffab1a'}),dark=new T.MeshBasicMaterial({color:'#3a1604'}),shine=new T.MeshBasicMaterial({color:'#fff3c4'}),almond=new T.OctahedronGeometry(1,2);this.eye=eye;
  for(const s of [-1,1]){const m=new T.Mesh(almond,eye);m.position.set(s*.315,.215,.21);m.scale.set(.125,.15,.235);m.rotation.set(.35,s*.45,-s*.3);const slit=new T.Mesh(almond,dark);slit.scale.set(.5,.8,.24);slit.position.set(s*.56,.02,.36);const dot=new T.Mesh(almond,shine);dot.scale.set(.3,.25,.14);dot.position.set(s*.74,.42,.42);m.add(slit,dot);this.parts.head.add(m);}}
 // One leg forward, one back; each foot is turned back so it stays flat.
 legs(p,l,r){p.legL=[-1.02+l[0],0,.3];p.shinL=[1.38+l[1],0,-.12];p.legR=[-.5+r[0],0,-.3];p.shinR=[1.3+r[1],0,.12];p.footL=[-(p.legL[0]+p.shinL[0]+p.hips[0]),.15,-.15];p.footR=[-(p.legR[0]+p.shinR[0]+p.hips[0]),-.25,.15];}
 target(f,world,clock){
  const p=this.pose(),quick=Math.sin(clock*4.3),w=this.weight,s=Math.sin(this.stride),c=Math.cos(this.stride);let lift=0;
  p.torso=[.55+quick*.02+w*.18,.12*(1-w)+s*.16*w,0];p.head=[-.5-w*.14+quick*.02,-.1*(1-w)+Math.sin(clock*1.3)*.14*(1-w),0];p.tail=[-.1+quick*.05-w*.1,-s*.2*w,0];
  // Hands high and forward, sickles hanging ready.
  p.armL=[-.5+s*.3*w,0,.62];p.armR=[-.35-s*.3*w,0,-.7];p.foreL=[-1.75+quick*.05,0,-.45];p.foreR=[-1.6-quick*.05,0,.5];p.bladeL=[1.05+quick*.06,0,0];p.bladeR=[.95-quick*.06,0,0];
  p.wingL=[.28+w*.35+quick*.02,0,.16+w*.1];p.wingR=[.28+w*.35-quick*.02,0,-.16-w*.1];
  this.legs(p,[-s*.8*w+.24*w,Math.max(0,c)*.8*w],[s*.8*w-.24*w,Math.max(0,-c)*.8*w]);lift=-.02+Math.abs(c)*.1*w;
  if(world.done&&world.result?.winner===f.s){const b=Math.abs(Math.sin(clock*6));p.torso=[-.05,Math.sin(clock*3)*.25,0];p.head=[-.15,0,0];p.armL=[-2.6,0,.55];p.armR=[-2.6,0,-.55];p.foreL=[-.5-b*.2,0,-.9];p.foreR=[-.5-b*.2,0,.9];p.bladeL=[.35,0,-.5];p.bladeR=[.35,0,.5];p.wingL=[.8,0,.75+b*.2];p.wingR=[.8,0,-.75-b*.2];this.legs(p,[.2*b,-.3*b],[.2*b,-.3*b]);return{p,lift:.06+b*.28,speed:14};}
  if(f.guard){p.torso[0]=.35;p.armL=[-1.15,0,-.05];p.armR=[-1.15,0,.05];p.foreL=[-1.35,0,-.75];p.foreR=[-1.35,0,.75];p.bladeL=[.75,0,-.35];p.bladeR=[.75,0,.35];p.head[0]=-.2;this.legs(p,[-.12,.26],[-.1,.25]);return{p,lift:-.14,speed:26};}
  const dash=this.specialAge(f);if(dash<.34){const k=ease(clamp((dash-.12)/.22)),q=(a,b)=>mix(a,b,k);p.torso=[q(1.2,.55),0,0];p.head=[q(-1.05,-.5),0,0];p.armL=[q(-1.45,-.5),0,q(.12,.62)];p.armR=[q(-1.45,-.35),0,q(-.12,-.7)];p.foreL=[q(-.2,-1.75),0,q(-.25,-.45)];p.foreR=[q(-.2,-1.6),0,q(.25,.5)];p.bladeL=[q(.15,1.05),0,0];p.bladeR=[q(.15,.95),0,0];p.wingL=[1.25,0,.75];p.wingR=[1.25,0,-.75];this.legs(p,[q(-.35,0),q(-.1,0)],[q(1.2,0),q(-.75,0)]);return{p,lift:q(-.16,0),speed:60};}
  // Quick slashes with alternating sickles, swept wide across the front.
  const cut=this.attackAge(f);if(cut<.27){const d=this.hand,near=d>0?'L':'R',far=d>0?'R':'L',k=ease(clamp(cut/.1)),back=ease(clamp((cut-.14)/.13)),home=d>0?[-.5,.62,-1.75,-.45,1.05]:[-.35,-.7,-1.6,.5,.95];
   p.torso=[.7,mix(d*.6,-d*.75,k)*(1-back),0];p.head[1]=-p.torso[1]*.7;p['arm'+near]=[mix(-1.55,home[0],back),0,mix(mix(d*1.35,-d*.7,k),home[1],back)];p['fore'+near]=[mix(-.2,home[2],back),0,mix(-d*.2,home[3],back)];p['blade'+near]=[mix(.1,home[4],back),0,mix(-d*.35,0,back)];p['arm'+far]=[.1,0,-d*.95];p['fore'+far]=[-1.2,0,d*.2];p.wingL[2]+=.3;p.wingR[2]-=.3;return{p,lift,speed:55};}
  if(f.flash>0){p.torso=[-.15,0,.2];p.head=[.4,0,0];p.armL[2]=1.1;p.armR[2]=-1.1;return{p,lift,speed:36};}
  return{p,lift,speed:15};}
 fall(){this.eye.color.set('#7a5a2a');}
 // Flips over, lands on its wings and twitches a couple of times.
 lie(dt,clock){const t=this.fallen.t,turn=ease(clamp(t/.45)),kick=t>.5?Math.max(0,1-(t-.5)/1.7)*Math.sin(t*22)*.28:0;this.body.rotation.x=-Math.PI*.5*turn;this.body.position.set(0,Math.sin(Math.PI*clamp(t/.45))*1.1+.34*turn,1*turn);
  const p=this.pose();p.torso=[.1,0,0];p.head=[-.3,.5,0];p.armL=[-.9+kick,0,1.05];p.armR=[-1.1-kick,0,-.95];p.foreL=[-1.5,0,.2];p.foreR=[-1.3,0,-.2];p.bladeL=[.3,0,.5];p.bladeR=[.4,0,-.5];p.wingL=[.05,0,.55];p.wingR=[.05,0,-.55];p.legL=[-1.7+kick,0,.32];p.legR=[-1.4-kick,0,-.42];p.shinL=[1.9,0,0];p.shinR=[2.1+kick,0,0];p.footL=p.footR=[.6,0,0];this.blend(p,0,1-Math.exp(-14*dt));}
 stand(){super.stand();this.eye?.color.set('#ffab1a');}
}
