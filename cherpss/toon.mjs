// Shared look for the 3D arena: stepped "comic" light, dark outlines and hand-chiselled shapes.
// Everything is modelled in code, so there are no model files to download.
import * as T from './vendor/three-r188-2.js';

// Seeded random numbers, so every rock and leaf is the same on every visit.
export function seeded(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

const steps=new T.DataTexture(new Uint8Array([88,120,205,255]),4,1,T.RedFormat);
steps.minFilter=steps.magFilter=T.NearestFilter;steps.needsUpdate=true;
export const toon=(options={})=>new T.MeshToonMaterial({gradientMap:steps,vertexColors:true,...options});

// Outlines: the same shape again, slightly inflated and seen from the inside.
export const outlineMaterial=(color='#1d130d',width=.034)=>new T.ShaderMaterial({side:T.BackSide,uniforms:{ink:{value:new T.Color(color)},width:{value:width}},
 vertexShader:'attribute vec3 hull;uniform float width;void main(){vec4 v=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*hull);v.xyz+=n*width*(-v.z)/40.;gl_Position=projectionMatrix*v;}',
 fragmentShader:'uniform vec3 ink;void main(){gl_FragColor=vec4(ink,1.);\n#include <colorspace_fragment>\n}'});

const tint=new T.Color();
// Collects many small shapes into one mesh (one draw call), with colours painted per face.
export class Sculpt{
 constructor(seed=1){this.rnd=seeded(seed);this.position=[];this.normal=[];this.colour=[];this.hull=[];}
 // paint: a colour, or (centre,normal,rnd)=>colour. The centre is given in the part's own space.
 add(geometry,paint,{at=[0,0,0],turn=[0,0,0],size=[1,1,1],smooth=false,vary=.07,hullFrom=null}={}){
  const g=geometry.index?geometry.toNonIndexed():geometry;
  const m=new T.Matrix4().compose(new T.Vector3(...at),new T.Quaternion().setFromEuler(new T.Euler(...turn)),new T.Vector3(...(Array.isArray(size)?size:[size,size,size])));
  if(smooth&&!g.attributes.normal)g.computeVertexNormals();
  g.applyMatrix4(m);const p=g.attributes.position,given=g.attributes.normal,hulls=new Map(),faces=[];
  const v=[new T.Vector3(),new T.Vector3(),new T.Vector3()],e=new T.Vector3(),f=new T.Vector3();
  const key=q=>`${Math.round(q.x*500)},${Math.round(q.y*500)},${Math.round(q.z*500)}`;
  for(let i=0;i<p.count;i+=3){v.forEach((q,k)=>q.fromBufferAttribute(p,i+k));const n=e.subVectors(v[1],v[0]).cross(f.subVectors(v[2],v[0])).clone();faces.push(n);
   for(const q of v){const k=key(q);if(!hulls.has(k))hulls.set(k,new T.Vector3());hulls.get(k).add(n);}}
  for(let i=0;i<p.count;i+=3){v.forEach((q,k)=>q.fromBufferAttribute(p,i+k));const n=faces[i/3].normalize(),c=e.copy(v[0]).add(v[1]).add(v[2]).divideScalar(3);
   tint.set(typeof paint==='function'?paint(c,n,this.rnd,i/3):paint);const k=1+(this.rnd()-.5)*2*vary;tint.multiplyScalar(k);
   for(let j=0;j<3;j++){const q=v[j],h=hullFrom?f.set(q.x-hullFrom[0],q.y-hullFrom[1],q.z-hullFrom[2]):hulls.get(key(q));const l=h.length()||1;this.position.push(q.x,q.y,q.z);this.hull.push(h.x/l,h.y/l,h.z/l);
    if(smooth)this.normal.push(given.getX(i+j),given.getY(i+j),given.getZ(i+j));else this.normal.push(n.x,n.y,n.z);this.colour.push(tint.r,tint.g,tint.b);}}
  return this;}
 // A boulder: flat facets struck around a ball, each with a darker worn rim so the cracks read.
 // paint gets the middle of the whole facet, so paint bands follow the stones.
 boulder(at,size,paint,{cuts=30,depth=.16,rim=.09,shade=.62,turn}={}){
  const planes=[],golden=Math.PI*(3-Math.sqrt(5)),V=T.Vector3;
  for(let i=0;i<cuts;i++){const y=1-(i+.5)/cuts*2,r=Math.sqrt(1-y*y),a=i*golden,j=()=>(this.rnd()-.5)*.55;planes.push([new V(Math.cos(a)*r+j(),y+j(),Math.sin(a)*r+j()).normalize(),1-depth*this.rnd()]);}
  for(const[n,d]of planes){const u=new V(Math.abs(n.y)<.9?0:1,Math.abs(n.y)<.9?1:0,0).cross(n).normalize(),w=new V().crossVectors(n,u);
   let poly=[[-2,-2],[2,-2],[2,2],[-2,2]].map(([a,b])=>n.clone().multiplyScalar(d).addScaledVector(u,a).addScaledVector(w,b));
   for(const[m,e]of planes){if(m===n||!poly.length)continue;const out=[];for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],dp=p.dot(m)-e,dq=q.dot(m)-e;if(dp<=1e-9)out.push(p);if(dp*dq<0&&Math.abs(dp-dq)>1e-9)out.push(p.clone().lerp(q,dp/(dp-dq)));}poly=out;}
   if(poly.length<3)continue;const c=poly.reduce((t,p)=>t.add(p),new V()).divideScalar(poly.length),small=poly.map(p=>{const l=p.distanceTo(c);return p.clone().lerp(c,Math.min(.45,rim/Math.max(l,.01)));});
   const base=new T.Color(),shape=(tris,k)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(tris.flatMap(p=>[p.x,p.y,p.z]),3));this.add(g,'#'+base.clone().multiplyScalar(k).getHexString(),{at,size,turn,vary:0,hullFrom:at});};
   const s=Array.isArray(size)?size:[size,size,size],where=new V(c.x*s[0]+at[0],c.y*s[1]+at[1],c.z*s[2]+at[2]);base.set(typeof paint==='function'?paint(where,n,this.rnd):paint).multiplyScalar(.95+this.rnd()*.1);
   const face=[],ring=[];for(let i=0;i<poly.length;i++){const j=(i+1)%poly.length;if(i>0&&i<poly.length-1)face.push(small[0],small[i],small[i+1]);if(rim)ring.push(poly[i],poly[j],small[j],poly[i],small[j],small[i]);}
   shape(face,1);if(rim)shape(ring,shade);}
  return this;}
 // A clump of moss leaves over an area.
 moss(centre,spread,count,{size=.13,colours=['#4d7a1f','#639427','#3c6419']}={}){
  for(let i=0;i<count;i++){const a=this.rnd()*Math.PI*2,r=Math.sqrt(this.rnd()),s=size*(.7+this.rnd()*.7);
   this.add(new T.ConeGeometry(1,1.7,4),colours[Math.floor(this.rnd()*colours.length)],{at:[centre[0]+Math.cos(a)*r*spread[0],centre[1]+(this.rnd()-.5)*spread[1]+(1-r*r)*spread[1]*.6,centre[2]+Math.sin(a)*r*spread[2]],turn:[(this.rnd()-.5)*1.3+Math.sin(a)*r*.8,this.rnd()*6,(this.rnd()-.5)*1.3-Math.cos(a)*r*.8],size:[s,s,s]});}
  return this;}
 // A horn, tail or finger: rings along a list of points, tapering to the last radius.
 taper(points,radii,paint,{sides=7,vary}={}){
  const pos=[],curve=points.map(p=>new T.Vector3(...p)),rings=curve.map((p,i)=>{const d=new T.Vector3().subVectors(curve[Math.min(i+1,curve.length-1)],curve[Math.max(i-1,0)]).normalize();
   const u=new T.Vector3(0,0,1);if(Math.abs(d.z)>.9)u.set(1,0,0);const a=new T.Vector3().crossVectors(d,u).normalize(),b=new T.Vector3().crossVectors(d,a);
   return Array.from({length:sides},(_,k)=>{const t=k/sides*Math.PI*2;return p.clone().addScaledVector(a,Math.cos(t)*radii[i]).addScaledVector(b,Math.sin(t)*radii[i]);});});
  const tri=(a,b,c)=>pos.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
  for(let i=0;i<rings.length-1;i++)for(let k=0;k<sides;k++){const n=(k+1)%sides;tri(rings[i][k],rings[i][n],rings[i+1][n]);tri(rings[i][k],rings[i+1][n],rings[i+1][k]);}
  for(let k=0;k<sides;k++){tri(curve[0],rings[0][(k+1)%sides],rings[0][k]);tri(curve.at(-1),rings.at(-1)[k],rings.at(-1)[(k+1)%sides]);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));return this.add(g,paint,{vary});}
 // Skin stretched over a row of rings (each ring a list of points): blades, cloth, hoods, limbs.
 // paint may also use (centre,normal,rnd,ring,side,half) to colour by position on the skin.
 loft(rings,paint,options={}){
  const pos=[],where=[],tri=(a,b,c,w)=>{pos.push(...a,...b,...c);where.push(w);},n=rings[0].length,last=rings.length-1,middle=r=>r.reduce((t,p)=>[t[0]+p[0]/n,t[1]+p[1]/n,t[2]+p[2]/n],[0,0,0]);
  for(let i=0;i<last;i++)for(let k=0;k<n;k++){const m=(k+1)%n,a=rings[i][k],b=rings[i][m],c=rings[i+1][m],d=rings[i+1][k];tri(a,b,c,[i,k,0]);tri(a,c,d,[i,k,1]);}
  const a=middle(rings[0]),z=middle(rings[last]);for(let k=0;k<n;k++){const m=(k+1)%n;tri(a,rings[0][m],rings[0][k],[-1,k,0]);tri(z,rings[last][k],rings[last][m],[last,k,0]);}
  // Whatever order the rings came in, the skin must face outwards.
  let volume=0;for(let i=0;i<pos.length;i+=9){const[ax,ay,az,bx,by,bz,cx,cy,cz]=pos.slice(i,i+9);volume+=ax*(by*cz-bz*cy)+ay*(bz*cx-bx*cz)+az*(bx*cy-by*cx);}
  if(volume<0)for(let i=0;i<pos.length;i+=9)for(let k=0;k<3;k++){const t=pos[i+3+k];pos[i+3+k]=pos[i+6+k];pos[i+6+k]=t;}
  // Drop slivers with no area (where rings close to a point).
  const keepPos=[],keep=[];for(let i=0;i<where.length;i++){const q=pos.slice(i*9,i*9+9),u=[q[3]-q[0],q[4]-q[1],q[5]-q[2]],v=[q[6]-q[0],q[7]-q[1],q[8]-q[2]];if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-7){keepPos.push(...q);keep.push(where[i]);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(keepPos,3));
  return this.add(g,typeof paint==='function'?(c,m,r,i)=>paint(c,m,r,...keep[i]):paint,options);}
 geometry(){const g=new T.BufferGeometry();for(const[name,data]of[['position',this.position],['normal',this.normal],['color',this.colour],['hull',this.hull]])g.setAttribute(name,new T.Float32BufferAttribute(data,3));g.computeBoundingSphere();return g;}
 mesh(material,ink){return inked(this.geometry(),material,ink);}
}
// Rings for loft(): an oval lying across z (heads, hoods) or across y (bodies, sleeves).
export const ovalZ=(x,y,z,w,h,n=8,shape=()=>[1,0,0])=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2,[k,up,out]=shape(Math.cos(a),Math.sin(a));return[x+Math.sin(a)*w*k,y+Math.cos(a)*h+up,z+out];});
export const ovalY=(x,y,z,w,d,n=8,start=0)=>Array.from({length:n},(_,i)=>{const a=(i+start)/n*Math.PI*2;return[x+Math.sin(a)*w,y,z+Math.cos(a)*d];});
// A mesh plus its outline, as one group.
export function inked(geometry,material,ink){const group=new T.Group(),body=new T.Mesh(geometry,material);body.castShadow=body.receiveShadow=true;group.add(body);if(ink)group.add(new T.Mesh(geometry,ink));group.userData.body=body;return group;}
