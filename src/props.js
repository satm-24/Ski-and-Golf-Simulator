/* Lifts, buildings and signs, placed from map data */
function merge(parts){/* parts: [geometry, colour, matrix?] into one vertex-coloured mesh */
  const P=[],N=[],C=[],I=[];for(const[g0,col,m]of parts){const g=m?g0.clone().applyMatrix4(m):g0,b=P.length/3,p=g.attributes.position,n=g.attributes.normal,c=lc(col),ix=g.index;
    for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(c.r,c.g,c.b)}
    if(ix)for(let i=0;i<ix.count;i++)I.push(b+ix.getX(i));else for(let i=0;i<p.count;i++)I.push(b+i)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);return g}
const mat4=(x,y,z,rx=0,ry=0,rz=0,s=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(s,s,s));
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),cyl=(a,b,h,s=8)=>new THREE.CylinderGeometry(a,b,h,s);
/* a seated rider seen from the snow */
const seated=(x,col,hel)=>[[box(.38,.5,.26),col,mat4(x,.42,0,-.12)],[new THREE.SphereGeometry(.14,10,8),hel,mat4(x,.84,.04)],[box(.34,.16,.46),0x232a33,mat4(x,.14,.24)],[box(.32,.5,.15),0x232a33,mat4(x,-.14,.46)],[box(.36,.05,1.5),0x3a6ea8,mat4(x,-.42,.62,.25)]];
function makeLifts(V){
  const g=new THREE.Group(),L=[],GO=V.kind==='ski'?V.lifts.filter(l=>l.t==='chair_lift'||l.t==='gondola'):[];if(!GO.length)return g;
  const steel=0x6d777f,tw=merge([[cyl(.32,.5,1),steel,mat4(0,.5,0)]]),head=merge([[box(6.4,.35,.4),steel,mat4(0,0,0)],...[-3,3].flatMap(x=>[[box(.22,.3,3.2),0x3b4248,mat4(x,.1,0)],...[-1.2,-.4,.4,1.2].map(z=>[cyl(.22,.22,.12,10),0x22272b,mat4(x,.32,z,0,0,Math.PI/2)])])]);
  const seat=[[cyl(.035,.035,2.6,6),steel,mat4(0,1.9,0)],[box(2.1,.06,.5),0x2b3036,mat4(0,.02,.05)],[box(2.1,.55,.06),0x2b3036,mat4(0,.36,-.22,-.15)],[cyl(.03,.03,2.2,6),steel,mat4(0,.68,.42,0,0,Math.PI/2)],[cyl(.03,.03,.95,6),steel,mat4(-1.08,.4,.1,.8)],[cyl(.03,.03,.95,6),steel,mat4(1.08,.4,.1,.8)]];
  const chair=merge(seat),full=merge([...seat,...seated(-.72,0xc8402f,0x1d2126),...seated(-.2,0x2f6f9f,0xe8eaec),...seated(.42,0xd9a62b,0x33383e)]),cab=merge([[cyl(.05,.05,1.6,6),steel,mat4(0,2.5,0)],[box(1.9,1.9,1.7),0xb3262a,mat4(0,.75,0)],[box(1.94,.8,1.74),0x1a2530,mat4(0,1.05,0)],[box(1.6,.14,1.4),0xd7dce0,mat4(0,1.75,0)]]);
  const vm=std(0xffffff,{vertexColors:true,roughness:.55,metalness:.15}),tws=[],hds=[],cab_=basicLine(0x22282d);
  for(const l of GO){let p=l.p;const R=polyRun(p),n=Math.max(2,Math.round(R.L/(l.t==='gondola'?110:62))),gon=l.t==='gondola',ht=gon?15:10.5,pts=[];
    for(let i=0;i<=n;i++){const a=R.at(R.L*i/n),y=V.h(a.x,a.z),end=i===0||i===n;pts.push({x:a.x,z:a.z,tx:a.tx,tz:a.tz,g:y,y:y+(end?5:ht)})}
    /* pull towers up where the cable would otherwise scrape a rise between them */
    for(let k=0;k<3;k++)for(let i=0;i<n;i++){const a=pts[i],b=pts[i+1];let c=0;for(let u=.15;u<.9;u+=.15)c=Math.max(c,V.h(lerp(a.x,b.x,u),lerp(a.z,b.z,u))+5.5-lerp(a.y,b.y,u));if(c>0){if(i)a.y+=c*.6;if(i<n-1)b.y+=c*.6}}
    pts.forEach((a,i)=>{const ry=Math.atan2(a.tx,a.tz);const h=a.y-a.g+1.2;tws.push(new THREE.Matrix4().compose(new THREE.Vector3(a.x,a.g-1.2,a.z),new THREE.Quaternion(),new THREE.Vector3(1,h,1)));hds.push(mat4(a.x,a.y,a.z,0,ry))});
    for(const s of[-3,3]){const v=[];for(let i=0;i<n;i++){const a=pts[i],b=pts[i+1];for(let u=0;u<6;u++){const f=u/6,sag=-4*f*(1-f)*.9;v.push(lerp(a.x,b.x,f)+lerp(a.tz,b.tz,f)*s,lerp(a.y,b.y,f)+.5+sag,lerp(a.z,b.z,f)-lerp(a.tx,b.tx,f)*s)}}const e=pts[n];v.push(e.x+e.tz*s,e.y+.5,e.z-e.tx*s);
      const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.add(new THREE.Line(ge,cab_))}
    const cnt=Math.floor(2*R.L/(gon?75:26)),mk=(geo,c)=>{const m=new THREE.InstancedMesh(geo,vm,Math.max(1,c));m.frustumCulled=false;m.castShadow=true;m.visible=false;g.add(m);return m},half=Math.ceil(cnt/2);
    L.push({R,pts,n,gon,cnt,half,up:mk(gon?cab:full,half),dn:mk(gon?cab:chair,cnt-half),off:0,v:gon?6:4.4,mid:R.at(R.L/2)})}
  for(const[geo,arr]of[[tw,tws],[head,hds]]){const m=new THREE.InstancedMesh(geo,vm,arr.length);arr.forEach((x,i)=>m.setMatrixAt(i,x));m.castShadow=true;m.frustumCulled=false;g.add(m)}
  const Mx=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),p3=new THREE.Vector3(),one=new THREE.Vector3(1,1,1);
  g.userData.tick=(dt,x,z)=>{for(const l of L){l.off=(l.off+dt*l.v)%(l.R.L*2);const vis=Math.hypot(l.mid.x-x,l.mid.z-z)<l.R.L/2+700;l.up.visible=l.dn.visible=vis;if(!vis)continue;
    for(let i=0;i<l.cnt;i++){let s=(l.off+i*l.R.L*2/l.cnt)%(l.R.L*2);const up=i<l.half,m=up?l.up:l.dn;s=(l.off+(up?i:i-l.half)*l.R.L/(up?l.half:Math.max(1,l.cnt-l.half)))%l.R.L;if(!up)s=l.R.L-s;const f=s/l.R.L*l.n,k=Math.min(l.n-1,f|0),u=f-k,a=l.pts[k],b=l.pts[k+1],sd=up?3:-3,tx=lerp(a.tx,b.tx,u),tz=lerp(a.tz,b.tz,u);
      p3.set(lerp(a.x,b.x,u)+tz*sd,lerp(a.y,b.y,u)+.5-4*u*(1-u)*.9-3.2,lerp(a.z,b.z,u)-tx*sd);q.setFromAxisAngle(Y,Math.atan2(tx,tz)+(up?0:Math.PI));Mx.compose(p3,q,one);m.setMatrixAt(up?i:i-l.half,Mx)}
    l.up.instanceMatrix.needsUpdate=l.dn.instanceMatrix.needsUpdate=true}};
  return g}
const basicLine=c=>new THREE.LineBasicMaterial({color:lc(c)});
/* walls with windows, pitched roof (snow covered in winter), from the real footprint */
function makeBuildings(V){
  const u=V.kind==='golf'?1.0936:1,P=[[],[]],N=[[],[]],U=[[],[]],C=[[],[]],r=rng(4),snow=V.kind==='ski';
  const tri=(k,a,b,c,ua,ub,uc,col)=>{const n=V3.n(V3.cr(V3.add(b,V3.sc(a,-1)),V3.add(c,V3.sc(a,-1))));P[k].push(...a,...b,...c);for(let i=0;i<3;i++){N[k].push(...n);C[k].push(...col)}U[k].push(...ua,...ub,...uc)};
  for(let f of V.bld){f=f.slice(0,-1);if(f.length<3||(V.sea!=null&&f.some(p=>V.h(p[0],p[1])<V.sea+.5)))continue;let A=0,cx=0,cz=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;f.forEach((p,i)=>{const q=f[(i+1)%f.length];A+=p[0]*q[1]-q[0]*p[1];cx+=p[0];cz+=p[1];x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])});cx/=f.length;cz/=f.length;if(A>0)f.reverse();/* outward walls */
    const area=Math.abs(A/2),big=area>700*u*u,H=(snow?(big?(area>1800*u*u?13:9.5):5.4):area>2600*u*u?10:big?6.4:4.2)*u,y=Math.min(...f.map(p=>V.h(p[0],p[1])))-.5*u,yT=Math.max(...f.map(p=>V.h(p[0],p[1])))+H,rh=Math.min(Math.min(x1-x0,z1-z0)*(big?.16:.32),(snow?99:big?2.6:3.4)*u),tone=mix(la([0x8d7257,0x6f5a48,0x9b9384,0x7c8488,0xb8ab96,0x5f6b63][r()*6|0]),[1,1,1],.12),roof=snow?la(0xf2f6fa):la([0x5b5650,0x4b4a4c,0x6d5546][r()*3|0]);
    let run=0;const ov=.5*u,ring=k=>f.map(p=>{const dx=p[0]-cx,dz=p[1]-cz,l=Math.hypot(dx,dz)||1;return[p[0]+dx/l*ov*k,p[1]+dz/l*ov*k]}),E=ring(1),s=big?(snow?.45:.72):.12;
    f.forEach((p,i)=>{const q=f[(i+1)%f.length],l=dist(p,q),a=[p[0],y,p[1]],b=[q[0],y,q[1]],c=[q[0],yT,q[1]],d=[p[0],yT,p[1]],u0=run/(16*u),u1=(run+l)/(16*u),v1=(yT-y)/(6.4*u);run+=l;tri(0,a,b,c,[u0,0],[u1,0],[u1,v1],tone);tri(0,a,c,d,[u0,0],[u1,v1],[u0,v1],tone);
      const e=E[i],g=E[(i+1)%f.length],R=t=>[cx+(t[0]-cx)*s,yT+rh,cz+(t[1]-cz)*s],A1=[e[0],yT-.1*u,e[1]],B1=[g[0],yT-.1*u,g[1]],C1=R(q),D1=R(p),z=[0,0];tri(1,A1,B1,C1,z,z,z,roof);tri(1,A1,C1,D1,z,z,z,roof);tri(1,D1,C1,[cx,yT+rh*(big?1.02:1.12),cz],z,z,z,roof)})}
  /* four bays by two floors: windows vary, so walls do not read as a dot grid */
  const[c,g]=cnv(512,256),rr=rng(8);g.fillStyle='#fff';g.fillRect(0,0,512,256);g.fillStyle='rgba(0,0,0,.07)';for(let y=0;y<256;y+=8)g.fillRect(0,y,512,1.4);
  for(let f=0;f<2;f++)for(let b=0;b<4;b++){const w=[46,74,46,0][(b+f)%4]||(rr()<.5?60:0),x=b*128+64-w/2,y=f*128+34,h=b===1&&f?78:58;if(!w)continue;g.fillStyle='#f1ede4';g.fillRect(x-5,y-5,w+10,h+10);const gr=g.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,'#71889a');gr.addColorStop(1,'#29343d');g.fillStyle=gr;g.fillRect(x,y,w,h);g.fillStyle='#f1ede4';g.fillRect(x+w/2-1.5,y,3,h);if(rr()<.4){g.fillStyle='rgba(240,232,214,.55)';g.fillRect(x,y,w,h*.4)}g.fillStyle='rgba(0,0,0,.16)';g.fillRect(x-5,y+h+5,w+10,4)}
  const t=ctex(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;const G=new THREE.Group();
  [0,1].forEach(k=>{if(!P[k].length)return;const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(P[k],3));ge.setAttribute('normal',new THREE.Float32BufferAttribute(N[k],3));ge.setAttribute('uv',new THREE.Float32BufferAttribute(U[k],2));ge.setAttribute('color',new THREE.Float32BufferAttribute(C[k],3));
    const m=new THREE.Mesh(ge,std(0xffffff,{vertexColors:true,roughness:.85,map:k?null:t,side:k?THREE.DoubleSide:THREE.FrontSide}));m.castShadow=m.receiveShadow=true;G.add(m)});return G}
/* difficulty mark as drawn on North American trail signs */
function mark(g,sign,x,y,s){g.save();g.translate(x,y);g.lineWidth=s*.12;g.strokeStyle='#fff';if(sign==='green'){g.fillStyle='#1f9d55';g.beginPath();g.arc(0,0,s*.5,0,7);g.fill();g.stroke()}else if(sign==='blue'){g.fillStyle='#1f5fae';g.fillRect(-s*.45,-s*.45,s*.9,s*.9);g.strokeRect(-s*.45,-s*.45,s*.9,s*.9)}
  else for(const o of sign==='double'?[-s*.42,s*.42]:[0]){g.fillStyle='#111';g.beginPath();g.moveTo(o,-s*.56);g.lineTo(o+s*.4,0);g.lineTo(o,s*.56);g.lineTo(o-s*.4,0);g.closePath();g.fill();g.stroke()}g.restore()}
/* real trail signs stand at the start of every named trail; built only when close */
function makeSigns(V){const G=new THREE.Group(),live=new Map(),post=cyl(.05,.05,2.5,8),wood=std(0x6b4c33,{roughness:.85}),pg=new THREE.PlaneGeometry(1,1);post.userData.keep=pg.userData.keep=true;
  const T=V.trails.filter(t=>t.main);
  const make=t=>{const g=new THREE.Group(),fs=46,[c,x]=cnv(16,16),font=`800 ${fs}px Overpass, sans-serif`;x.font=font;const w=Math.ceil(x.measureText(t.n).width),dbl=t.sign==='double'?34:0;c.width=w+130+dbl;c.height=92;x.font=font;x.fillStyle='#173f7a';x.fillRect(0,0,c.width,92);x.strokeStyle='#fff';x.lineWidth=4;x.strokeRect(5,5,c.width-10,82);mark(x,t.sign,52+dbl/2,46,44);x.fillStyle='#fff';x.textBaseline='middle';x.fillText(t.n,96+dbl,49);
    const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;tx.anisotropy=ANI;const W=c.width/92*.62,b=new THREE.Mesh(pg,std(0xffffff,{map:tx,roughness:.5}));b.scale.set(W,.62,1);b.position.set(0,2.05,.06);const k=new THREE.Mesh(pg,wood);k.scale.set(W,.62,1);k.position.set(0,2.05,-.06);k.rotation.y=Math.PI;g.add(b,k);
    for(const s of[-1,1]){const p=new THREE.Mesh(post,wood);p.position.set(s*(W/2-.12),1.1,0);p.castShadow=true;g.add(p)}
    const a=t.p[0],n=t.p[Math.min(2,t.p.length-1)],l=dist(a,n)||1,tx_=(n[0]-a[0])/l,tz=(n[1]-a[1])/l,o=t.wr[0]*.8+1,px=a[0]-tz*o+tx_*6,pz=a[1]+tx_*o+tz*6;g.position.set(px,V.h(px,pz)-.1,pz);g.rotation.y=Math.atan2(-tx_,-tz)+.25;return g};
  G.userData.update=(x,z)=>{for(const t of T){const d=Math.hypot(t.p[0][0]-x,t.p[0][1]-z),h=live.get(t.id);if(d<190&&!h){const s=make(t);live.set(t.id,s);G.add(s)}else if(d>230&&h){G.remove(h);h.traverse(o=>{if(o.material&&o.material!==wood){if(o.material.map)o.material.map.dispose();o.material.dispose()}});live.delete(t.id)}}};
  return G}
