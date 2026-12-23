/* Real terrain: venue loading, height sampling, and nested grids that follow the player.
   Heights live in float textures; the GPU and gameplay code evaluate the same cubic B-spline, so skis and balls sit on what you see. */
const VENUES=[
  {id:'okemo',kind:'ski',name:'Okemo',where:'Ludlow, Vermont',tag:'Groomed cruisers, great for families'},
  {id:'stowe',kind:'ski',name:'Stowe',where:'Stowe, Vermont',tag:'Mount Mansfield and the Front Four'},
  {id:'vail',kind:'ski',name:'Vail',where:'Vail, Colorado',tag:'Front Side, Back Bowls, Blue Sky Basin'},
  {id:'pebble',kind:'golf',name:'Pebble Beach',where:'Pebble Beach, California',tag:'18 holes on the cliffs of Carmel Bay'},
  {id:'maynard',kind:'golf',name:'Maynard',where:'Maynard, Massachusetts',tag:'Nine tree lined holes in town'},
  {id:'wayland',kind:'golf',name:'Wayland',where:'Wayland, Massachusetts',tag:'Flat, walkable 18 by the river marsh'}];
const DATA='data/venues/',infoCache={},packCache={};
const getJSON=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(`${u} ${r.status}`);return r.json()});
const venueInfo=id=>infoCache[id]||(infoCache[id]=getJSON(DATA+id+'.json').catch(e=>{delete infoCache[id];throw e}));
async function pixels(url){const r=await fetch(url);if(!r.ok)throw new Error(`${url} ${r.status}`);const bm=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
  const[c,g]=cnv(bm.width,bm.height);g.drawImage(bm,0,0);return{w:bm.width,h:bm.height,d:g.getImageData(0,0,bm.width,bm.height).data,c}}
function heights(p,g,base,q){const a=new Float32Array(p.w*p.h);for(let i=0;i<a.length;i++)a[i]=(p.d[i*4]*256+p.d[i*4+1])*q;return{x0:g.x0,z0:g.z0,d:g.d,nx:p.w,nz:p.h,a}}
function gray(p,g){const a=new Uint8Array(p.w*p.h);for(let i=0;i<a.length;i++)a[i]=p.d[i*4];return{x0:g.x0,z0:g.z0,d:g.d,nx:p.w,nz:p.h,a}}

/* cubic B-spline height, and slope */
function spline(G,x,z,out){const{nx,nz,a}=G,fx=clamp((x-G.x0)/G.d,1,nx-2.001),fz=clamp((z-G.z0)/G.d,1,nz-2.001),i=fx|0,j=fz|0,u=fx-i,v=fz-j;
  const u1=1-u,v1=1-v,wx=[u1*u1*u1/6,(3*u*u*u-6*u*u+4)/6,(3*u1*u1*u1-6*u1*u1+4)/6,u*u*u/6],wz=[v1*v1*v1/6,(3*v*v*v-6*v*v+4)/6,(3*v1*v1*v1-6*v1*v1+4)/6,v*v*v/6];
  let h=0;if(!out){for(let q=0;q<4;q++){const k=(j+q-1)*nx+i-1;h+=wz[q]*(wx[0]*a[k]+wx[1]*a[k+1]+wx[2]*a[k+2]+wx[3]*a[k+3])}return h}
  const dx=[-u1*u1/2,(3*u*u-4*u)/2,(-3*u1*u1+4*u1)/2,u*u/2],dz=[-v1*v1/2,(3*v*v-4*v)/2,(-3*v1*v1+4*v1)/2,v*v/2];let gx=0,gz=0;
  for(let q=0;q<4;q++){const k=(j+q-1)*nx+i-1,r=wx[0]*a[k]+wx[1]*a[k+1]+wx[2]*a[k+2]+wx[3]*a[k+3];h+=wz[q]*r;gz+=dz[q]*r;gx+=wz[q]*(dx[0]*a[k]+dx[1]*a[k+1]+dx[2]*a[k+2]+dx[3]*a[k+3])}
  out[0]=gx/G.d;out[1]=gz/G.d;return h}
function bil(G,x,z){const fx=clamp((x-G.x0)/G.d,0,G.nx-1.001),fz=clamp((z-G.z0)/G.d,0,G.nz-1.001),i=fx|0,j=fz|0,u=fx-i,v=fz-j,k=j*G.nx+i,a=G.a;return(a[k]*(1-u)+a[k+1]*u)*(1-v)+(a[k+G.nx]*(1-u)+a[k+G.nx+1]*u)*v}

async function loadVenue(id,progress=()=>{}){
  if(packCache[id])return packCache[id];
  const J=await venueInfo(id),V={...J};let n=0;const step=p=>p.then(v=>(progress(++n/5),v));
  const L=[`${id}-near.png`,`${id}-far.png`,`${id}-forest.png`,...(J.kind==='ski'?[`${id}-farforest.png`]:[`${id}-color.jpg`,`${id}-farcolor.jpg`])];
  const P=await Promise.all(L.map(u=>step(pixels(DATA+u))));
  V.near=heights(P[0],J.near,J.base,J.q);V.far=heights(P[1],J.far,J.base,J.fq||J.q);V.forest=gray(P[2],J.forest);
  if(J.kind==='ski')V.farforest=gray(P[3],J.farforest);else{V.color=P[3].c;V.farcolor=P[4].c;/* heights are stored above the venue base; bring water levels to match */if(J.sea!=null)V.sea=J.sea-J.base;if(J.marsh!=null)V.marsh=J.marsh-J.base;V.water=J.water.map(w=>({...w,y:w.y-J.base}))}
  const N=V.near,x1=N.x0+(N.nx-1)*N.d,z1=N.z0+(N.nz-1)*N.d,E=N.d*14,t1=[0,0],t2=[0,0];V.edge=E;
  /* the two grids come from different source resolutions: blend them over a wide strip */
  V.inner=(x,z)=>sstep(N.d*2,E,Math.min(x-N.x0,x1-x,z-N.z0,z1-z));
  V.h0=(x,z)=>{const w=V.inner(x,z);return w>=1?spline(N,x,z):w<=0?spline(V.far,x,z):lerp(spline(V.far,x,z),spline(N,x,z),w)};
  V.h=V.h0;
  V.g=(x,z,o)=>{const w=V.inner(x,z);spline(N,x,z,t1);if(w<1){spline(V.far,x,z,t2);t1[0]=lerp(t2[0],t1[0],w);t1[1]=lerp(t2[1],t1[1],w)}o[0]=t1[0];o[1]=t1[1];return o};
  V.wood=(x,z)=>{const w=V.inner(x,z),n=w>0?bil(V.forest,x,z)/255:0;return w>=1||!V.farforest?n*w:lerp(bil(V.farforest,x,z)/255,n,w)};
  for(const k in packCache)delete packCache[k];/* one venue in memory at a time */
  return packCache[id]=V}

const fTex=(G,comp)=>{const t=new THREE.DataTexture(G.a,G.nx,G.nz,THREE.RedFormat,THREE.FloatType);t.minFilter=t.magFilter=THREE.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t};
function slopeTex(G){const{nx,nz,a,d}=G,o=new Uint16Array(nx*nz*2),H=THREE.DataUtils.toHalfFloat.bind(THREE.DataUtils);
  for(let j=0;j<nz;j++){const j0=Math.max(0,j-1)*nx,j1=j*nx,j2=Math.min(nz-1,j+1)*nx;for(let i=0;i<nx;i++){const i0=Math.max(0,i-1),i2=Math.min(nx-1,i+1),k=(j1+i)*2;
    o[k]=H(((a[j0+i2]-a[j0+i0])+4*(a[j1+i2]-a[j1+i0])+(a[j2+i2]-a[j2+i0]))/(12*d));o[k+1]=H(((a[j2+i0]-a[j0+i0])+4*(a[j2+i]-a[j0+i])+(a[j2+i2]-a[j0+i2]))/(12*d))}}
  const t=new THREE.DataTexture(o,nx,nz,THREE.RGFormat,THREE.HalfFloatType);t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=ANI;t.needsUpdate=true;return t}
function byteTex(G){const t=new THREE.DataTexture(G.a,G.nx,G.nz,THREE.RedFormat,THREE.UnsignedByteType);t.unpackAlignment=1;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
/* xy: origin such that uv=(p-xy)*zw samples texel centres */
const gridU=G=>new THREE.Vector4(G.x0-G.d/2,G.z0-G.d/2,1/(G.nx*G.d),1/(G.nz*G.d));

const HEIGHT_GLSL=`
uniform highp sampler2D uHN,uHF;uniform sampler2D uSN,uSF;uniform vec4 uNG,uFG,uNB;uniform vec2 uND,uFD;
vec4 bw(float t){float s=1.-t;return vec4(s*s*s,3.*t*t*t-6.*t*t+4.,3.*s*s*s-6.*s*s+4.,t*t*t)/6.;}
float bsp(highp sampler2D T,vec4 G,vec2 D,vec2 p){ivec2 n=textureSize(T,0);vec2 f=clamp((p-G.xy)*G.zw*vec2(n)-.5,vec2(1.),vec2(n)-2.001),i=floor(f),t=f-i;vec4 wx=bw(t.x),wz=bw(t.y);ivec2 b=ivec2(i)-1;float h=0.;
  for(int q=0;q<4;q++){vec4 r=vec4(texelFetch(T,b+ivec2(0,q),0).r,texelFetch(T,b+ivec2(1,q),0).r,texelFetch(T,b+ivec2(2,q),0).r,texelFetch(T,b+ivec2(3,q),0).r);h+=wz[q]*dot(wx,r);}return h;}
float innerW(vec2 p){vec2 a=min(p-uNB.xy,uNB.zw-p);return smoothstep(uND.x*2.,uND.y,min(a.x,a.y));}
vec2 slopeAt(vec2 p){float w=innerW(p);vec2 f=texture2D(uSF,(p-uFG.xy)*uFG.zw).rg;return w>0.?mix(f,texture2D(uSN,(p-uNG.xy)*uNG.zw).rg,w):f;}
`;
/* opt: {uniforms, bump: GLSL 'vec3 bumpAt(vec2 p)' giving height and slope, frag: GLSL colour body, head, rough} */
function makeTerrain(V,opt){
  const N=V.near,F=V.far,U={uHN:fTex(N),uHF:fTex(F),uSN:slopeTex(N),uSF:slopeTex(F),uNG:gridU(N),uFG:gridU(F),uNB:new THREE.Vector4(N.x0,N.z0,N.x0+(N.nx-1)*N.d,N.z0+(N.nz-1)*N.d),uND:new THREE.Vector2(N.d,V.edge),uFD:new THREE.Vector2(F.d,0),uDet:detTex,uDGr:detGr,...opt.uniforms};
  const uni=Object.fromEntries(Object.entries(U).map(([k,v])=>[k,{value:v}])),g=new THREE.Group(),M=128,S0=opt.s0||.5,levels=[],Ln=opt.levels||9;
  const make=hole=>{const n=M+1,p=new Float32Array(n*n*3),ix=[];for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=3){p[k]=i-M/2;p[k+2]=j-M/2}
    const q=M/4-2;for(let j=0;j<M;j++)for(let i=0;i<M;i++){const x=i-M/2,z=j-M/2;if(hole&&x>=-q&&x<q&&z>=-q&&z<q)continue;const a=j*n+i;ix.push(a,a+n,a+1,a+1,a+n,a+n+1)}
    const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(p,3));o.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*n*3).fill(0).map((_,i)=>i%3===1?1:0),3));o.setIndex(ix);return o};
  const full=make(false),ring=make(true);
  for(let l=0;l<Ln;l++){const lv={uL:{value:new THREE.Vector4(0,0,S0*2**l,l<Ln-1?1:0)},uI:{value:new THREE.Vector4(0,0,l?S0*2**(l-1)*M/2:0,0)}};
    const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:opt.rough??.9,metalness:0});
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni,lv);
      s.vertexShader='varying vec3 vW;varying float vFl;uniform vec4 uL,uI;\n'+HEIGHT_GLSL+(opt.head||'')+(opt.bump||'vec3 bumpAt(vec2 p,float w){return vec3(0.);}')+`
float hAt(vec2 p){float w=innerW(p),h=w<1.?bsp(uHF,uFG,uFD,p):0.;if(w>0.)h=mix(h,bsp(uHN,uNG,uND,p),w);return h+(uL.z<3.?bumpAt(p,1.).x:0.);}
`+s.vertexShader.replace('#include <beginnormal_vertex>','vec2 wp=position.xz*uL.z+uL.xy;vec2 sg=slopeAt(wp);vec3 objectNormal=normalize(vec3(-sg.x,1.,-sg.y));')
        .replace('#include <begin_vertex>',`vec3 transformed;{vec2 a=abs(position.xz)/${(M/2).toFixed(1)};float w=smoothstep(.72,.94,max(a.x,a.y))*uL.w,y=hAt(wp);
          if(w>0.){vec2 o=mod(position.xz+${M}.,2.)*uL.z;if(o.x+o.y>0.)y=mix(y,.5*(hAt(wp+vec2(o.x,-o.y))+hAt(wp+vec2(-o.x,o.y))),w);}
          vec2 b=abs(wp-uI.xy);float in_=uI.z-max(b.x,b.y);if(in_>0.)y-=min(in_*.25,uL.z*1.5);
          transformed=vec3(wp.x,y,wp.y);vW=transformed;}`);
      s.fragmentShader='varying vec3 vW;uniform sampler2D uDet,uDGr;uniform vec4 uL,uI;\nvec2 G1(vec2 p,float s){return(texture2D(uDGr,p/s).rg-.5)*64./s;}\nvec2 G2(vec2 p,float s){return(texture2D(uDGr,p/s).ba-.5)*64./s;}\n'+HEIGHT_GLSL+(opt.head||'')+(opt.bump||'')+(opt.fhead||'')+s.fragmentShader
        .replace('#include <map_fragment>','vec2 P=vW.xz;float dist=length(vViewPosition);vec2 sg=slopeAt(P);vec2 dg=vec2(0.);float rgh=1.;\n'+opt.frag+'\n')
        .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*rgh;')
        .replace('#include <normal_fragment_begin>','vec3 geometryNormal=normalize((viewMatrix*vec4(-sg.x,1.,-sg.y,0.)).xyz),normal=normalize((viewMatrix*vec4(-sg.x-dg.x,1.,-sg.y-dg.y,0.)).xyz);')
        .replace('#include <normal_fragment_maps>','')};
    m.customProgramCacheKey=()=>'terr'+V.kind;const me=new THREE.Mesh(l?ring:full,m);me.frustumCulled=false;me.receiveShadow=true;g.add(me);levels.push({lv,s:S0*2**l})}
  g.userData.tex=Object.values(U).filter(v=>v&&v.isTexture&&!v.keep);
  /* snap each level to its own coarse lattice so vertices never swim */
  g.userData.follow=(x,z)=>{let px=0,pz=0;levels.forEach(({lv,s},i)=>{const q=s*2,cx=Math.round(x/q)*q,cz=Math.round(z/q)*q;lv.uL.value.x=cx;lv.uL.value.y=cz;lv.uI.value.x=px;lv.uI.value.y=pz;px=cx;pz=cz})};
  g.userData.uni=uni;return g}
