// The Scissors in 3D: a mantis assassin with two scythe blades. Knocked out, it ends up on its back.
import * as T from './vendor/three-r188.js';
import {Sculpt} from './toon.mjs';
import {Champion3D,ease,clamp,mix,alongArm} from './champion3d.mjs';

const SHELL=['#1f9187','#1a7f78','#27a196'],DARK='#12514f',TEAM={w:'#f4efe6',b:'#34353c'},STEEL='#c4cdd3',CLAW='#2b2420';
function build(side){
 const team=TEAM[side],shell=(c,n,r)=>SHELL[Math.floor(r()*3)],plate={cuts:26,depth:.07,rim:.07,shade:.72},small={cuts:16,depth:.07,rim:.09,shade:.72},part={};
 part.hips=new Sculpt(3).boulder([0,0,0],[.33,.27,.3],shell,small);
 // Abdomen sweeping back, ringed like a wasp's.
 part.tail=new Sculpt(4).boulder([0,-.02,-.3],[.3,.27,.38],shell,plate).boulder([0,-.1,-.72],[.25,.22,.34],team,plate).boulder([0,-.22,-1.08],[.17,.15,.3],shell,small);
 part.torso=new Sculpt(5).boulder([0,.22,.02],[.27,.32,.25],DARK,small).boulder([0,.66,.06],[.46,.4,.36],(c,n,r)=>c.z>.18&&Math.abs(c.x)<.3?team:shell(c,n,r),{...plate,cuts:34}).boulder([0,.98,.06],[.24,.18,.22],DARK,small);
 for(const s of [-1,1])part.torso.boulder([s*.5,.82,.02],[.3,.25,.3],team,plate);
 part.head=new Sculpt(6).boulder([0,.14,.12],[.36,.3,.36],shell,{...plate,cuts:32}).boulder([0,-.04,.36],[.2,.15,.24],shell,small);
 for(const s of [-1,1])part.head.taper([[s*.12,.36,.18],[s*.2,.72,.16],[s*.34,1,-.14],[s*.46,1.08,-.56],[s*.54,.98,-.98]],[.05,.045,.036,.028,.008],'#6b4423',{sides:5}).taper([[s*.09,-.12,.52],[s*.13,-.24,.62],[s*.03,-.3,.68]],[.055,.045,.01],CLAW,{sides:5});
 const wing=new T.Shape();wing.moveTo(0,.16);wing.quadraticCurveTo(.7,.34,1.5,.02);wing.quadraticCurveTo(.8,-.26,0,-.14);
 const blade=new T.Shape();blade.moveTo(-.12,.12);blade.quadraticCurveTo(.75,.42,1.5,-.42);blade.quadraticCurveTo(.8,-.02,.22,-.14);blade.lineTo(-.12,-.12);
 const edge=new T.Shape();edge.moveTo(.22,-.14);edge.quadraticCurveTo(.8,-.02,1.5,-.42);edge.quadraticCurveTo(.8,-.13,.22,-.2);
 for(const[name,s,seed]of[['L',1,21],['R',-1,22]]){
  part['arm'+name]=new Sculpt(seed).boulder([0,-.28,0],[.15,.34,.16],shell,small);
  const fore=part['fore'+name]=new Sculpt(seed+4).boulder([0,-.28,0],[.17,.34,.18],(c,n,r)=>c.y>-.3?team:shell(c,n,r),small).boulder([0,-.62,0],[.16,.15,.17],CLAW,small);
  fore.add(alongArm(new T.ExtrudeGeometry(blade,{depth:.05,bevelEnabled:true,bevelThickness:.03,bevelSize:.02,bevelSegments:1,curveSegments:9})),STEEL,{at:[.025,-.62,0],vary:.03});
  fore.add(alongArm(new T.ExtrudeGeometry(edge,{depth:.09,bevelEnabled:false,curveSegments:9})),'#ffffff',{at:[.045,-.62,-.02],vary:0});
  part['wing'+name]=new Sculpt(seed+8).add(alongArm(new T.ExtrudeGeometry(wing,{depth:.05,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:1,curveSegments:7})).rotateY(Math.PI/2),team,{at:[0,0,0],vary:.02}).taper([[0,-.05,-.06],[0,-.7,-.08],[0,-1.4,-.03]],[.045,.04,.01],SHELL[1],{sides:5});
  part['leg'+name]=new Sculpt(seed+12).boulder([0,-.3,0],[.2,.4,.23],shell,small);
  part['shin'+name]=new Sculpt(seed+16).boulder([0,-.04,.02],[.14,.14,.15],team,small).boulder([0,-.32,0],[.115,.36,.13],shell,small);
  const foot=part['foot'+name]=new Sculpt(seed+20).boulder([0,-.03,.06],[.13,.1,.2],DARK,small);for(const k of [-1,0,1])foot.taper([[k*.07,-.03,.18],[k*.15,-.01,.34],[k*.18,-.11,.48]],[.06,.05,.012],CLAW,{sides:5});}
 return part;}
const RIG={hips:[null,0,1.08,0],tail:['hips',0,0,-.1],torso:['hips',0,.12,.02],wingL:['torso',.2,.98,-.24],wingR:['torso',-.2,.98,-.24],head:['torso',0,1.12,.14],armL:['torso',.6,.78,.06],armR:['torso',-.6,.78,.06],foreL:['armL',0,-.58,0],foreR:['armR',0,-.58,0],legL:['hips',.26,-.04,0],legR:['hips',-.26,-.04,0],shinL:['legL',0,-.64,0],shinR:['legR',0,-.64,0],footL:['shinL',0,-.64,0],footR:['shinR',0,-.64,0]};

export class Scissors3D extends Champion3D{
 constructor(side){super('scissors',side,RIG,build);this.barHeight=3.7;this.size=1.02;this.strideRate=.082;
  const eye=new T.MeshBasicMaterial({color:'#ffab1a'}),dark=new T.MeshBasicMaterial({color:'#4a1c05'}),shine=new T.MeshBasicMaterial({color:'#fff3c4'});this.eye=eye;
  for(const s of [-1,1]){const m=new T.Mesh(new T.SphereGeometry(1,14,10),eye);m.position.set(s*.27,.2,.28);m.scale.set(.13,.17,.15);const slit=new T.Mesh(m.geometry,dark);slit.scale.set(.3,.62,.5);slit.position.set(s*.42,0,.68);const dot=new T.Mesh(m.geometry,shine);dot.scale.setScalar(.2);dot.position.set(s*.4,.55,.72);m.add(slit,dot);this.parts.head.add(m);}}
 // Legs bend backwards like an insect's; each foot is turned back so it stays flat.
 legs(p,l,r){p.legL=[-.78+l[0],0,.2];p.shinL=[1.42+l[1],0,0];p.legR=[-.78+r[0],0,-.2];p.shinR=[1.42+r[1],0,0];p.footL=[-(p.legL[0]+p.shinL[0]+p.hips[0])*.95,0,-.1];p.footR=[-(p.legR[0]+p.shinR[0]+p.hips[0])*.95,0,.1];}
 target(f,world,clock){
  const p=this.pose(),quick=Math.sin(clock*4.3),w=this.weight,s=Math.sin(this.stride),c=Math.cos(this.stride);let lift=0;
  p.torso=[.5+quick*.02+w*.14,s*.14*w,0];p.head=[-.42-w*.1+quick*.02,Math.sin(clock*1.3)*.14*(1-w),0];p.tail=[.12+quick*.05-w*.16,-s*.2*w,0];
  p.armL=[-.55+s*.3*w,0,.42];p.armR=[-.55-s*.3*w,0,-.42];p.foreL=[-1.5+quick*.05,0,-.35];p.foreR=[-1.5-quick*.05,0,.35];
  p.wingL=[.35+w*.16,0,.13];p.wingR=[.35+w*.16,0,-.13];
  this.legs(p,[-s*.75*w,Math.max(0,c)*.8*w],[s*.75*w,Math.max(0,-c)*.8*w]);lift=-.02+Math.abs(c)*.09*w;
  if(world.done&&world.result?.winner===f.s){const b=Math.abs(Math.sin(clock*6));p.torso=[-.08,Math.sin(clock*3)*.25,0];p.head=[-.15,0,0];p.armL=[-2.7,0,.5];p.armR=[-2.7,0,-.5];p.foreL=[-.35-b*.5,0,-.5];p.foreR=[-.35-b*.5,0,.5];p.wingL=[.9,0,.8+b*.2];p.wingR=[.9,0,-.8-b*.2];this.legs(p,[.2*b,-.3*b],[.2*b,-.3*b]);return{p,lift:.12+b*.28,speed:14};}
  if(f.guard){p.torso[0]=.3;p.armL=[-1.35,0,-.12];p.armR=[-1.35,0,.12];p.foreL=[-1.05,0,-.95];p.foreR=[-1.05,0,.95];p.head[0]=-.1;this.legs(p,[-.15,.3],[.1,.25]);return{p,lift:-.16,speed:26};}
  const dash=this.specialAge(f);if(dash<.34){const k=ease(clamp((dash-.12)/.22));p.torso=[mix(1.15,.5,k),0,0];p.head=[mix(-.95,-.42,k),0,0];p.armL=[mix(-1.2,-.55,k),0,mix(-.1,.42,k)];p.armR=[mix(-1.2,-.55,k),0,mix(.1,-.42,k)];p.foreL=[mix(-.15,-1.5,k),0,mix(-.5,-.35,k)];p.foreR=[mix(-.15,-1.5,k),0,mix(.5,.35,k)];p.wingL=[1.3,0,.9];p.wingR=[1.3,0,-.9];this.legs(p,[mix(-.7,0,k),0],[mix(1.35,0,k),mix(-.7,0,k)]);return{p,lift:mix(-.12,0,k),speed:60};}
  // Quick slashes with alternating blades, swept across the front.
  const cut=this.attackAge(f);if(cut<.27){const d=this.hand,near=d>0?'L':'R',far=d>0?'R':'L',k=ease(clamp(cut/.1)),back=ease(clamp((cut-.14)/.13));
   p.torso=[.62,mix(d*.5,-d*.65,k)*(1-back),0];p.head[1]=-p.torso[1]*.7;p['arm'+near]=[mix(-1.5,-.55,back),0,mix(mix(d*1.25,-d*.75,k),d*.42,back)];p['fore'+near]=[mix(-.15,-1.5,back),0,mix(-d*.25,-d*.35,back)];p['arm'+far]=[-.2,0,-d*.75];p.wingL[2]+=.25;p.wingR[2]-=.25;return{p,lift,speed:55};}
  if(f.flash>0){p.torso=[-.15,0,.2];p.head=[.4,0,0];p.armL[2]=.95;p.armR[2]=-.95;return{p,lift,speed:36};}
  return{p,lift,speed:15};}
 fall(){this.eye.color.set('#7a5a2a');this.vy=6.5;}
 // Flips over, lands on its shell and twitches a couple of times.
 lie(dt,clock){const t=this.fallen.t,turn=ease(clamp(t/.45)),kick=t>.5?Math.max(0,1-(t-.5)/1.7)*Math.sin(t*22)*.28:0;this.body.rotation.x=-Math.PI*.53*turn;this.body.position.set(0,Math.sin(Math.PI*clamp(t/.45))*1.1+.46*turn,.95*turn);
  const p=this.pose();p.torso=[.1,0,0];p.head=[-.35,.35,0];p.armL=[-1.1+kick,0,.85];p.armR=[-1.25-kick,0,-.75];p.foreL=[-1.7,0,.2];p.foreR=[-1.5,0,-.2];p.wingL=[.12,0,.5];p.wingR=[.12,0,-.5];p.legL=[-1.7+kick,0,.32];p.legR=[-1.5-kick,0,-.32];p.shinL=[1.9,0,0];p.shinR=[2.05+kick,0,0];p.footL=p.footR=[.5,0,0];this.blend(p,0,1-Math.exp(-14*dt));}
 stand(){super.stand();this.eye?.color.set('#ffab1a');}
}
