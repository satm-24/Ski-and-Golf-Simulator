/* Trees grow where the aerial photos show them. Tiles stream in around the player; the same lists drive collisions. */
function makeForest(V,o){
  const{cell,tile,near,far,pick}=o,n=Math.round(tile/cell),T=new Map(),lists=new Map(),g=new THREE.Group(),mats={},R=tile*.72+(V.kind==='ski'?70:45);
  const M=new THREE.Matrix4(),q=new THREE.Quaternion(),S=new THREE.Vector3(),P3=new THREE.Vector3(),C=new THREE.Color(),Y=new THREE.Vector3(0,1,0);
  const key=(i,j)=>i*100003+j;
  /* deterministic: the same tile always holds the same trees */
  function list(ti,tj){const k=key(ti,tj);let L=lists.get(k);if(L)return L;L=[];const r=rng(ti*73856093^tj*19349663);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=r(),b=r(),c=r(),e=r(),x=(ti*n+i+.1+.8*a)*cell,z=(tj*n+j+.1+.8*b)*cell,d=V.wood(x,z);if(c>=d*(o.dens||.9)||(o.clear&&o.clear(x,z)))continue;
      const y=V.h(x,z),t=pick(x,z,y,e,r);if(t)L.push([x,y-.25,z,t.h,t.w,t.k,r()*6.28,.8+r()*.32,r()])}
    if(lists.size>900)lists.clear();lists.set(k,L);return L}
  const mat=id=>{if(mats[id])return mats[id];const K=treeKit(id),k=id.replace('2',''),con=k==='spruce'||k==='pine'||k==='bare';
    const fm=(far,t,...a)=>{const m=folMat(t,...a);/* light through the leaves near you; far cards get no shadows, so they start darker */if(V.kind==='golf'){far?m.color.setRGB(.5,.6,.42):m.color.setScalar(1.15);m.envMapIntensity=.55;if(!far){m.emissive.setRGB(.1,.14,.035);m.emissiveMap=t}}return m};return mats[id]=[K.tex,K.imp].map((t,i)=>[fm(i,t,i?.3:.42,i?!con:k==='oak'||k==='cypress'),new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:t,alphaTest:.45,side:THREE.DoubleSide})])};
  function build(ti,tj){const L=list(ti,tj),cx=(ti+.5)*tile,cz=(tj+.5)*tile,cy=V.h(cx,cz),e={ti,tj,cx,cz,a:[],b:[]},by={};const vr=(ti*7+tj*13)&2?'2':'';/* neighbouring tiles grow different individuals */for(const t of L)(by[t[5]+vr]||(by[t[5]+vr]=[])).push(t);
    for(const k in by){const A=by[k],K=treeKit(k),mt=mat(k),[a,b]=[K.near,K.far].map((geo,i)=>{geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(),R);const m=new THREE.InstancedMesh(geo,mt[i][0],A.length);m.customDepthMaterial=mt[i][1];m.position.set(cx,cy,cz);m.castShadow=m.receiveShadow=true;m.updateMatrixWorld();m.matrixAutoUpdate=false;return m});
      A.forEach((t,i)=>{q.setFromAxisAngle(Y,t[6]);S.set(t[3]*t[4],t[3],t[3]*t[4]);P3.set(t[0]-cx,t[1]-cy,t[2]-cz);M.compose(P3,q,S);a.setMatrixAt(i,M);const v=t[7],w=t[8];C.setRGB(v*(o.warm?1+.25*w*w:1),v*(.96+w*.08),v*(o.warm?.8+.2*w:.95+w*.06));a.setColorAt(i,C)});
      b.instanceMatrix=a.instanceMatrix;b.instanceColor=a.instanceColor;g.add(a,b);e.a.push(a);e.b.push(b)}
    return e}
  const drop=e=>{for(const m of[...e.a,...e.b]){g.remove(m);m.dispose()}};
  g.userData={list,
    /* budget: tiles built per call, so streaming never costs a visible frame */
    update(x,z,budget){const ti=Math.floor(x/tile),tj=Math.floor(z/tile),r=Math.ceil(far/tile),need=[];
      for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const a=ti+i,b=tj+j,d=Math.hypot((a+.5)*tile-x,(b+.5)*tile-z);if(d>far)continue;const k=key(a,b);if(!T.has(k))need.push([d,k,a,b])}
      if(need.length){need.sort((p,q)=>p[0]-q[0]);for(const[,k,a,b]of need.slice(0,budget))T.set(k,build(a,b))}
      for(const[k,e]of T){const d=Math.hypot(e.cx-x,e.cz-z);if(d>far+tile*1.5){drop(e);T.delete(k);continue}const nr=d<near+tile*.5;for(const m of e.a)m.visible=nr;for(const m of e.b)m.visible=!nr}
      return need.length},
    /* first trunk within r of a point */
    hit(x,z,r){const ti=Math.floor(x/tile),tj=Math.floor(z/tile);for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const cx=(ti+i+.5)*tile,cz=(tj+j+.5)*tile;if(Math.max(Math.abs(cx-x),Math.abs(cz-z))>tile*.5+r)continue;for(const t of list(ti+i,tj+j))if((t[0]-x)**2+(t[2]-z)**2<r*r)return t}return null},
    around(x,z,r){const o=[],a=Math.floor((x-r)/tile),b=Math.floor((x+r)/tile),c=Math.floor((z-r)/tile),d=Math.floor((z+r)/tile);for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)for(const t of list(i,j))if((t[0]-x)**2+(t[2]-z)**2<r*r)o.push(t);return o}};
  return g}
