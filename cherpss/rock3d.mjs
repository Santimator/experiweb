// The Rock in 3D: a golem of separate boulders. Knocked out, it falls apart.
import * as T from './vendor/three-r188-2.js';
import {Sculpt,seeded} from './toon.mjs';
import {Champion3D,ease,clamp,mix} from './champion3d.mjs';
import {RULES} from './arena.mjs';

const STONE=['#d9a15a','#cd9350','#e2b06c','#bf8443'],TEAM={w:'#f4efe6',b:'#3b3c42'};

function build(side){
 const team=TEAM[side],stone=(c,n,r)=>STONE[Math.floor(r()*STONE.length)];
 // Team paint: a rough-edged band around a boulder.
 const band=(axis,from,to)=>(c,n,r)=>{const v=c[axis]+(r()-.5)*.07;return v>from&&v<to?team:stone(c,n,r);};
 const part={};
 part.hips=new Sculpt(3).boulder([0,-.02,0],[.55,.36,.44],stone);
 part.torso=new Sculpt(7).boulder([0,.28,.02],[.6,.42,.5],stone)
  .boulder([0,.92,.12],[1.02,.62,.74],band('y',.72,1.08),{cuts:52,rim:.06})
  .boulder([-.55,1.22,-.05],[.5,.4,.52],stone).boulder([.55,1.22,-.05],[.5,.4,.52],stone)
  .boulder([0,1.2,-.35],[.7,.42,.5],stone).moss([0,1.5,-.3],[.78,.2,.42],64,{size:.15}).moss([0,.62,.72],[.5,.06,.1],14,{size:.08});
 part.head=new Sculpt(11).boulder([0,.1,.1],[.44,.4,.42],(c,n,r)=>Math.abs(c.x+(r()-.5)*.05)<.17&&c.y>.16?team:stone(c,n,r),{cuts:36,rim:.08})
  .boulder([0,-.17,.22],[.34,.2,.32],stone).boulder([0,.2,.4],[.36,.1,.14],stone);
 for(const s of [-1,1])part.head.taper([[s*.28,.3,.02],[s*.5,.42,.02],[s*.62,.64,.06],[s*.58,.9,.16],[s*.48,1.05,.24]],[.17,.155,.125,.075,.012],(c,n,r)=>c.y>.75?'#8a5a2a':stone(c,n,r));
 for(const[name,s,seed]of[['L',1,21],['R',-1,22]]){
  part['arm'+name]=new Sculpt(seed).boulder([s*.12,0,0],[.52,.5,.5],(c,n,r)=>c.y+(r()-.5)*.1>.02?team:stone(c,n,r)).boulder([s*.14,-.46,0],[.3,.34,.3],stone).moss([s*.16,.42,-.06],[.3,.1,.28],18,{size:.12});
  const fore=part['fore'+name]=new Sculpt(seed+10).boulder([0,-.36,.02],[.54,.56,.52],band('y',-.52,-.14),{cuts:40,rim:.07}).boulder([0,-.92,.06],[.46,.36,.44],stone).moss([s*.34,-.02,-.12],[.2,.1,.24],14,{size:.11});
  for(let k=0;k<4;k++)fore.boulder([-.27+k*.18,-1.08,.33],[.115,.2,.17],stone,{cuts:12,rim:.1,shade:.72});fore.boulder([-s*.4,-.9,.24],[.14,.22,.16],stone,{cuts:12,rim:.1,shade:.72});
  part['leg'+name]=new Sculpt(seed+20).boulder([0,-.24,.03],[.4,.44,.42],stone).moss([s*.14,.04,.2],[.2,.08,.14],10,{size:.1});
  const shin=part['shin'+name]=new Sculpt(seed+30).boulder([0,-.12,0],[.34,.34,.34],stone).boulder([0,-.4,.12],[.4,.2,.5],stone);
  for(let k=0;k<3;k++)shin.boulder([-.22+k*.22,-.46,.5],[.14,.13,.18],stone,{cuts:12,rim:.1,shade:.72});
 }
 return part;
}

// Where each joint hangs from, relative to its parent (the golem faces +z; +y is up).
const RIG={hips:[null,0,1.02,0],torso:['hips',0,.1,0],head:['torso',0,1.12,.72],armL:['torso',1.08,1.06,.08],armR:['torso',-1.08,1.06,.08],foreL:['armL',.14,-.66,0],foreR:['armR',-.14,-.66,0],legL:['hips',.46,-.02,0],legR:['hips',-.46,-.02,0],shinL:['legL',.04,-.5,.04],shinR:['legR',-.04,-.5,.04]};


export class Rock3D extends Champion3D{
 constructor(side){super('rock',side,RIG,build);this.barHeight=4.3;
  // Ember eyes, slanted under the brow.
  this.eyes=new T.MeshBasicMaterial({color:'#ff8a1e'});const core=new T.MeshBasicMaterial({color:'#ffe08a'});
  for(const s of [-1,1]){const eye=new T.Mesh(new T.SphereGeometry(1,10,8),this.eyes);eye.position.set(s*.17,.09,.5);eye.scale.set(.145,.075,.06);eye.rotation.z=s*.38;const glow=new T.Mesh(eye.geometry,core);glow.scale.set(.4,.5,1.1);glow.position.z=.15;eye.add(glow);this.parts.head.add(eye);}}
 // Joint angles for this moment of the fight: [forward/back, twist, sideways].
 target(f,world,clock){
  const breath=Math.sin(clock*2.1),p={hips:[0,0,0],torso:[.3+breath*.025,0,0],head:[-.22-breath*.02,0,0],armL:[-.18,0,.2+breath*.02],armR:[-.18,0,-.2-breath*.02],foreL:[-.42,0,-.1],foreR:[-.42,0,.1],legL:[-.22,.18,.13],legR:[-.22,-.18,-.13],shinL:[.32,0,0],shinR:[.32,0,0]};
  let lift=0,speed=11;
  // Heavy walk: hips roll over the planted foot and the arms swing against the legs.
  const w=this.weight,s=Math.sin(this.stride),c=Math.cos(this.stride);
  p.legL[0]+=-s*.62*w;p.legR[0]+=s*.62*w;p.shinL[0]+=Math.max(0,c)*.75*w;p.shinR[0]+=Math.max(0,-c)*.75*w;
  p.armL[0]+=s*.5*w;p.armR[0]+=-s*.5*w;p.torso[1]+=s*.2*w;p.torso[2]+=c*.08*w;p.torso[0]+=.12*w;p.head[1]-=s*.16*w;lift+=Math.abs(c)*.09*w;
  if(world.done&&world.result?.winner===f.s){const b=Math.abs(Math.sin(clock*5));p.torso[0]=-.12;p.head[0]=-.3;p.armL=[-2.75-b*.2,0,.42];p.armR=[-2.75-b*.2,0,-.42];p.foreL=[-.7+b*.5,0,0];p.foreR=[-.7+b*.5,0,0];return{p,lift:b*.22,speed:13};}
  if(f.guard){p.torso[0]=.42;p.armL=[-1.15,0,-.42];p.armR=[-1.15,0,.42];p.foreL=[-1.25,0,-.35];p.foreR=[-1.25,0,.35];p.head[0]=.12;return{p,lift:-.12,speed:20};}
  const stompAge=this.specialAge(f),windup=RULES.rockStompWindup;
  if(f.specialCd>0&&stompAge<windup+.55){
   if(f.charge>0&&f.chargeKind==='stomp'||stompAge<windup){const k=ease(clamp(stompAge/windup));p.torso[0]=mix(.3,-.42,k);p.head[0]=-.1;p.armL=[mix(-.2,-3,k),0,.3];p.armR=[mix(-.2,-3,k),0,-.3];p.foreL=[-.5,0,0];p.foreR=[-.5,0,0];return{p,lift:.3*k,speed:26};}
   const k=ease(clamp((stompAge-windup-.18)/.37));p.torso[0]=mix(1.0,.3,k);p.head[0]=mix(-.7,-.22,k);p.armL=[mix(-1.05,-.18,k),0,mix(.05,.2,k)];p.armR=[mix(-1.05,-.18,k),0,mix(-.05,-.2,k)];p.foreL=[mix(-.1,-.42,k),0,0];p.foreR=[mix(-.1,-.42,k),0,0];
   p.legL[0]=mix(-.95,-.22,k);p.legR[0]=mix(-.95,-.22,k);p.shinL[0]=mix(1.25,.32,k);p.shinR[0]=mix(1.25,.32,k);return{p,lift:mix(-.34,0,k),speed:k?12:45};}
  const swingAge=this.attackAge(f);
  if(f.cd>0&&swingAge<.5){const near=this.hand>0?'L':'R',far=this.hand>0?'R':'L',d=this.hand;
   if(swingAge<RULES.rockSwingWindup){p.torso[1]=d*-.55;p['arm'+near]=[.75,0,d*.55];p['fore'+near]=[-1.5,0,0];return{p,lift,speed:55};}
   const k=ease(clamp((swingAge-.2)/.3));p.torso=[mix(.5,.3,k),mix(d*.85*-1,0,k),0];p.torso[1]=mix(-d*.95,0,k);p.head[1]=mix(d*.6,0,k);
   p['arm'+near]=[mix(-1.72,-.18,k),mix(-d*.25,0,k),mix(-d*.12,d*.2,k)];p['fore'+near]=[mix(-.05,-.42,k),0,0];p['arm'+far]=[mix(.55,-.18,k),0,-d*.35];p['fore'+far]=[mix(-1.1,-.42,k),0,0];
   p['leg'+far][0]-=.4*(1-k);p['leg'+near][0]+=.45*(1-k);return{p,lift:lift-.06*(1-k),speed:k?13:42};}
  if(f.flash>0){p.torso[0]=-.28;p.torso[2]=.16;p.head[0]=.35;p.armL[2]=.75;p.armR[2]=-.75;speed=34;}
  return{p,lift,speed};
 }
 // Knocked out: the magic goes and the boulders simply fall.
 fall(f){this.rubble=[];this.group.updateMatrixWorld(true);const rnd=seeded(Math.round(f.x*7+f.y)),inverse=new T.Matrix4().copy(this.body.matrixWorld).invert(),foe=this.world.fighters.find(x=>x!==f),away=Math.atan2(f.x-foe.x,f.y-foe.y)-this.group.rotation.y;
  this.eyes.color.set('#3a2412');
  for(const name of this.names){const part=this.parts[name],m=new T.Matrix4().multiplyMatrices(inverse,part.matrixWorld);this.body.add(part);m.decompose(part.position,part.quaternion,part.scale);
   const a=away+(rnd()-.5)*2.4,v=1.2+rnd()*2.4,centre=part.children[0].geometry.boundingSphere.center,size=part.children[0].geometry.boundingSphere.radius;
   this.rubble.push({part,centre,rest:size*(name==='torso'?.52:.44),v:new T.Vector3(Math.sin(a)*v,1.6+rnd()*3,Math.cos(a)*v),spin:new T.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).normalize(),rate:2+rnd()*5});}
 }
 lie(dt){dt=Math.min(dt,.03);const q=new T.Quaternion(),mid=new T.Vector3(),after=new T.Vector3();
  for(const r of this.rubble){if(r.still)continue;mid.copy(r.centre).applyQuaternion(r.part.quaternion);r.v.y-=17*dt;r.part.position.addScaledVector(r.v,dt);
   // Spin about the boulder's own middle.
   r.part.quaternion.premultiply(q.setFromAxisAngle(r.spin,r.rate*dt));after.copy(r.centre).applyQuaternion(r.part.quaternion);r.part.position.add(mid).sub(after);
   const low=r.part.position.y+after.y-r.rest;if(low<0){r.part.position.y-=low;if(r.v.y<-1.6){r.v.y*=-.3;}else r.v.y=0;r.v.x*=.72;r.v.z*=.72;r.rate*=.6;if(Math.abs(r.v.x)+Math.abs(r.v.z)<.04&&r.v.y===0)r.still=true;}}
 }
 stand(){super.stand();this.eyes.color.set('#ff8a1e');if(this.rubble)for(const name of this.names){const part=this.parts[name];part.position.set(0,0,0);part.quaternion.identity();part.scale.set(1,1,1);this.joints[name].add(part);}this.rubble=null;}
}
