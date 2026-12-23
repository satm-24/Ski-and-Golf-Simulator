/* Shared helpers, renderer, sky, picture finish */
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const MPH=2.23694,D2R=Math.PI/180;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const cap=s=>s[0].toUpperCase()+s.slice(1);
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const gauss=()=>{let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
const MC=(()=>{const r=rng(5),o=[];for(let i=0;i<14;i++){const u=r()*.98+.01,v=r();const m=Math.sqrt(-2*Math.log(u));o.push([m*Math.cos(2*Math.PI*v),m*Math.sin(2*Math.PI*v)])}return o})();
function load(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v?{...d,...v}:{...d}}catch(e){return{...d}}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function seg(el,opts,val,on){el.innerHTML=opts.map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="${v===String(val)}">${t}</button>`).join('');el.onclick=e=>{const b=e.target.closest('button');if(!b)return;[...el.children].forEach(c=>c.setAttribute('aria-pressed',c===b));on(b.dataset.v)}}
function pip(poly,x,y){let ins=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])ins=!ins}return ins}
const lc=h=>new THREE.Color(h).convertSRGBToLinear();
const la=h=>{const c=lc(h);return[c.r,c.g,c.b]};
const L3=a=>a.map(v=>Math.pow(v,2.2));

/* ---------- profile ---------- */
const SK=['Beginner','Intermediate','Advanced'];
let P=load('lineup.profile',{h:69,w:175,sk:1,hand:'R',stance:'regular',drv:null});
const fmtH=i=>`${Math.floor(i/12)}' ${i%12}"`;
const defDrv=()=>Math.round(([150,200,240][P.sk]+(P.h-69)*1.5+(P.w-180)*.05)/5)*5;
const drv=()=>P.drv||defDrv();

/* ---------- procedural textures ---------- */
function tileNoise(n,g0,oct,seed){const r=rng(seed),out=new Float32Array(n*n);let amp=1,tot=0;
  for(let o=0;o<oct;o++){const g=g0<<o,gr=new Float32Array(g*g);for(let i=0;i<g*g;i++)gr[i]=r();
    for(let y=0;y<n;y++){const fy=y/n*g,iy=fy|0,v=fy-iy,sv=v*v*(3-2*v),y1=(iy+1)%g;
      for(let x=0;x<n;x++){const fx=x/n*g,ix=fx|0,u=fx-ix,su=u*u*(3-2*u),x1=(ix+1)%g;
        out[y*n+x]+=amp*lerp(lerp(gr[iy*g+ix],gr[iy*g+x1],su),lerp(gr[y1*g+ix],gr[y1*g+x1],su),sv)}}
    tot+=amp;amp*=.55}
  let lo=1e9,hi=-1e9;for(let i=0;i<n*n;i++){lo=Math.min(lo,out[i]);hi=Math.max(hi,out[i])}for(let i=0;i<n*n;i++)out[i]=(out[i]-lo)/(hi-lo);return out}
const NZ1=tileNoise(256,8,5,1),NZ2=tileNoise(256,4,5,2);
function nzs(A,x,z){x=((x%256)+256)%256;z=((z%256)+256)%256;const i=x|0,j=z|0,u=x-i,v=z-j,i1=(i+1)&255,j1=(j+1)&255;return lerp(lerp(A[j*256+i],A[j*256+i1],u),lerp(A[j1*256+i],A[j1*256+i1],u),v)}
function dataTex(fn){const d=new Uint8Array(256*256*4);for(let i=0;i<256*256;i++){const v=fn(i);d.set([v[0],v[1],v[2],255],i*4)}
  const t=new THREE.DataTexture(d,256,256,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;t.keep=true;return t}
const detTex=dataTex(i=>[NZ1[i]*255,NZ2[i]*255,0]);
/* slopes of the two noises, so ground detail can bend light without screen-space derivatives (those look blocky) */
const detGr=(()=>{const q=(A,i,dx,dy)=>{const x=i&255,y=i>>8;return clamp((A[((y+dy)&255)*256+((x+dx)&255)]-A[((y-dy)&255)*256+((x-dx)&255)])*2+.5,0,1)*255},d=new Uint8Array(262144);for(let i=0;i<65536;i++)d.set([q(NZ1,i,1,0),q(NZ1,i,0,1),q(NZ2,i,1,0),q(NZ2,i,0,1)],i*4);const t=new THREE.DataTexture(d,256,256,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;t.keep=true;return t})();
const waterN=dataTex(i=>{const x=i&255,y=i>>8,h=(a,b)=>NZ1[((b+256)&255)*256+((a+256)&255)]+.6*NZ2[((b*2+256)&255)*256+((a*2+256)&255)];
  let nx=(h(x-1,y)-h(x+1,y))*6,ny=(h(x,y-1)-h(x,y+1))*6;const l=Math.hypot(nx,ny,1);return[(nx/l*.5+.5)*255,(ny/l*.5+.5)*255,(1/l*.5+.5)*255]});
const grain=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),im=g.createImageData(256,256),r=rng(9);
  for(let i=0;i<65536;i++){const v=r();im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=v>.5?255:0;im.data[i*4+3]=Math.abs(v-.5)*2*110}g.putImageData(im,0,0);return c})();
const DET_FN=`vec3 detPerturb(vec3 sp,vec3 sn,vec2 dH,float fd){vec3 sx=dFdx(sp),sy=dFdy(sp),r1=cross(sy,sn),r2=cross(sn,sx);float dt=dot(sx,r1)*fd;vec3 g=sign(dt)*(dH.x*r1+dH.y*r2);return normalize(abs(dt)*sn-g);}\n`;
function detail(mat,o){
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,{uDet:{value:detTex},uDS:{value:o.scale},uDA:{value:o.amt},uDB:{value:o.bump},uDF:{value:o.fade},uDH:{value:o.hue||0}});
    s.vertexShader='varying vec2 vDW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvDW=(modelMatrix*vec4(transformed,1.0)).xz;');
    s.fragmentShader='varying vec2 vDW;\nuniform sampler2D uDet;\nuniform float uDS;uniform float uDA;uniform float uDB;uniform float uDF;uniform float uDH;\n'+DET_FN+s.fragmentShader
      .replace('#include <map_fragment>','#include <map_fragment>\nfloat dN1=texture2D(uDet,vDW/uDS).r,dN2=texture2D(uDet,vDW/(uDS*5.3)).g,dN3=texture2D(uDet,vDW/(uDS*37.0)).g;\nfloat dFd=1.0-smoothstep(uDF*.3,uDF,length(vViewPosition));\ndiffuseColor.rgb*=1.0+uDA*((dN1-.5)*dFd+(dN2-.5)*.7+(dN3-.5)*1.3);\nif(uDH>0.0){float dH=texture2D(uDet,vDW.yx/(uDS*61.0)).r;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.1,.97,.62),uDH*smoothstep(.4,.75,dH));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.8,.92,.95),uDH*smoothstep(.55,.25,dH));}')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(uDB>0.0){float dh=(dN1+dN2*.6)*uDB*dFd;normal=detPerturb(-vViewPosition,normal,vec2(dFdx(dh),dFdy(dh)),faceDirection);}')};
  mat.customProgramCacheKey=()=>'lineupdet';return mat}

/* ---------- 3D setup ---------- */
const view=$('#view');
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
view.appendChild(renderer.domElement);
const MAXT=Math.min(4096,renderer.capabilities.maxTextureSize),ANI=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(60,1,.1,30000);
const hemi=new THREE.HemisphereLight(0xffffff,0x888888,.3);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffffff,2.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0003;scene.add(sun,sun.target);
const sky=new THREE.Sky();sky.scale.setScalar(30000);scene.add(sky);
/* fair-weather cumulus painted into the sky shader (so they also show in reflections): fbm on a plane, lit from the sun side, faded at the horizon */
sky.material.uniforms.uCloud={value:0};
sky.material.fragmentShader='uniform float uCloud;\nfloat ch(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat cv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ch(i),ch(i+vec2(1,0)),f.x),mix(ch(i+vec2(0,1)),ch(i+1.),f.x),f.y);}\nfloat cf(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*cv(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}\n'+
  sky.material.fragmentShader.replace('gl_FragColor = vec4( retColor, 1.0 );',`if(uCloud>0.0&&direction.y>0.0){vec2 cp=direction.xz/(direction.y+.12)*1.4+vec2(3.1,1.7);float d=cf(cp),d2=cf(cp+normalize(vSunDirection.xz+1e-4)*.09);
    float cov=smoothstep(1.0-uCloud,1.0-uCloud+.16,d),lit=clamp(.55+(d-d2)*5.0,0.,1.),hz=smoothstep(.01,.2,direction.y),sl=max(max(retColor.r,retColor.g),retColor.b);
    vec3 cc=mix(vec3(.66,.70,.78),vec3(1.0,.985,.96),lit)*sl*mix(1.05,1.6,lit);retColor=mix(retColor,cc,cov*hz*.93);}
  gl_FragColor = vec4( retColor, 1.0 );`);
const pmrem=new THREE.PMREMGenerator(renderer);let envRT=null;const sunDir=new THREE.Vector3(0,1,0);
const ATM={ski:{elev:27,az:125,turb:2.6,ray:1.1,fog:0xc6d6e6,dens:.00012,exp:.48,sunI:2.7,sunC:0xfff3e4,hs:0xbcd3f2,hg:0xe8eef4,hi:.45,cloud:.45},
  golf:{elev:40,az:-125,turb:1.8,ray:1.7,fog:0xb4cbe2,dens:.0007,exp:.49,sunI:2.7,sunC:0xffeccd,hs:0xb4cff5,hg:0x5a6e3a,hi:.3,cloud:.47,sat:1.16}};
function setAtmos(o){
  sunDir.setFromSphericalCoords(1,(90-o.elev)*D2R,o.az*D2R);
  const u=sky.material.uniforms;u.turbidity.value=o.turb;u.rayleigh.value=o.ray;u.mieCoefficient.value=.004;u.mieDirectionalG.value=.85;u.sunPosition.value.copy(sunDir);u.uCloud.value=o.cloud||0;
  scene.remove(sky);const es=new THREE.Scene();es.add(sky);if(envRT)envRT.dispose();envRT=pmrem.fromScene(es,0,.1,200000);scene.add(sky);scene.environment=envRT.texture;
  if(FX)FX.sat(o.sat||1.06);scene.fog=new THREE.FogExp2(o.fog,o.dens);renderer.toneMappingExposure=o.exp;
  sun.color.copy(lc(o.sunC));sun.intensity=o.sunI;hemi.color.copy(lc(o.hs));hemi.groundColor.copy(lc(o.hg));hemi.intensity=o.hi}
const world=new THREE.Group();scene.add(world);window.__d={world,renderer,scene,camera,FX:()=>FX};/*DBG*/
/* ---------- picture finish: contact shade, soft glow, colour grade. r128 tone-maps inside each material, so the buffer is already display-ready ---------- */
const FX=(()=>{if(!renderer.capabilities.isWebGL2)return null;
  const T3=THREE,V2=(x=1,y=1)=>new T3.Vector2(x,y),rt=(o={})=>new T3.WebGLRenderTarget(4,4,{depthBuffer:false,...o});
  const main=new T3.WebGLMultisampleRenderTarget(4,4);main.texture.encoding=T3.sRGBEncoding;main.depthTexture=new T3.DepthTexture(4,4,T3.UnsignedIntType);
  const ao=rt({type:T3.HalfFloatType}),b1=rt(),b2=rt(),b3=rt(),b4=rt();
  const cam=new T3.OrthographicCamera(-1,1,1,-1,0,1),sc=new T3.Scene(),quad=new T3.Mesh(new T3.PlaneGeometry(2,2));quad.frustumCulled=false;sc.add(quad);
  const mk=(u,f)=>new T3.ShaderMaterial({uniforms:Object.fromEntries(Object.entries(u).map(([k,v])=>[k,{value:v}])),depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 vUv;\n'+f});
  const aoM=mk({tD:main.depthTexture,nf:V2(),tn:V2(),px:V2()},`uniform sampler2D tD;uniform vec2 nf,tn,px;
    float lz(vec2 u){float z=texture2D(tD,u).x*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
    vec3 P(vec2 u){float z=lz(u);return vec3((u*2.-1.)*tn*z,-z);}
    void main(){vec2 u0=vUv+px*.25;/* half-size pixel centres sit on texel borders: step off them */vec3 p=P(u0);float z=-p.z;if(z>400.){gl_FragColor=vec4(1.,z,0.,1.);return;}
      vec3 l=p-P(u0-vec2(px.x,0.)),r=P(u0+vec2(px.x,0.))-p,d=p-P(u0-vec2(0.,px.y)),u=P(u0+vec2(0.,px.y))-p;
      vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(u.z)?d:u));
      float R=max(.5,z*.022),sr=min(R/(z*tn.y*2.),.14),a=0.;vec2 asp=vec2(tn.y/tn.x,1.),q=floor(gl_FragCoord.xy);
      float ph=fract(52.9829189*fract(dot(mod(q,4.),vec2(.06711056,.00583715)*7.)))*6.2832;
      for(int i=0;i<14;i++){float k=(float(i)+.5)/14.,t=ph+float(i)*2.39996;vec3 v=P(u0+vec2(cos(t),sin(t))*asp*sr*k)-p;float vv=dot(v,v);
        a+=max(0.,dot(v,n)-.02*R-.0012*z)/(vv+.02*R*R)*R*max(0.,1.-vv/(R*R));}
      gl_FragColor=vec4(max(0.,1.-a*.085),z,0.,1.);}`);
  const brM=mk({tC:main.texture,px:V2()},`uniform sampler2D tC;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 s=texture2D(tC,vUv+px*vec2(i<2?-1.:1.,mod(float(i),2.)<.5?-1.:1.)).rgb;c+=s*s*smoothstep(.86,1.,max(max(s.r,s.g),s.b));}gl_FragColor=vec4(c*.25,1.);}`);
  const blM=mk({tC:null,d:V2()},`uniform sampler2D tC;uniform vec2 d;void main(){vec4 c=texture2D(tC,vUv)*.227;c+=(texture2D(tC,vUv+d*1.385)+texture2D(tC,vUv-d*1.385))*.3162;c+=(texture2D(tC,vUv+d*3.231)+texture2D(tC,vUv-d*3.231))*.0703;gl_FragColor=c;}`);
  const outM=mk({tC:main.texture,tA:ao.texture,tB:b1.texture,tG:b3.texture,tD:main.depthTexture,nf:V2(),ap:V2(),useA:1,glow:.1,sat:1.06,asp:1},`uniform sampler2D tC,tA,tB,tG,tD;uniform vec2 nf,ap;uniform float useA,glow,sat,asp;
    void main(){vec3 c=texture2D(tC,vUv).rgb;
      if(useA>.5){float dz=texture2D(tD,vUv).x*2.-1.,z=2.*nf.x*nf.y/(nf.y+nf.x-dz*(nf.y-nf.x)),s=0.,w=1e-4;
        for(int i=0;i<4;i++){vec2 o=ap*vec2(i<2?-1.:1.,mod(float(i),2.)<.5?-1.:1.);vec2 t=texture2D(tA,vUv+o).xy;float k=exp(-abs(t.y-z)/(.04*z+.05))+1e-4;s+=t.x*k;w+=k;}
        float a=mix(1.,s/w,exp(-z*.008));c*=pow(a,.6)*mix(vec3(.93,.97,1.),vec3(1.),a);}
      vec3 g=sqrt((texture2D(tB,vUv).rgb*.4+texture2D(tG,vUv).rgb*.6))*glow;c=1.-(1.-c)*(1.-g);
      float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),.16);
      c+=mix(vec3(-.006,0.,.014),vec3(.01,.004,-.01),l);vec2 q=(vUv-.5)*vec2(min(asp,1.6),1.);c*=1.-.2*dot(q,q);
      c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.*2.;gl_FragColor=vec4(c,1.);}`);
  const pass=(m,t)=>{quad.material=m;renderer.setRenderTarget(t);renderer.render(sc,cam)},blur=(a,b)=>{const w=1/a.width,h=1/a.height;blM.uniforms.tC.value=a.texture;blM.uniforms.d.value.set(w,0);pass(blM,b);blM.uniforms.tC.value=b.texture;blM.uniforms.d.value.set(0,h);pass(blM,a)};
  const cp=mk({tC:null},'uniform sampler2D tC;void main(){gl_FragColor=texture2D(tC,vUv);}');
  const fx={level:2,n:0,sum:0,sat(v){outM.uniforms.sat.value=v},
    size(){const s=renderer.getDrawingBufferSize(V2()),w=s.x,h=s.y,z=(t,k)=>t.setSize(Math.max(4,w/k|0),Math.max(4,h/k|0));main.setSize(w,h);z(ao,2);z(b1,4);z(b2,4);z(b3,16);z(b4,16)},
    render(){const nf=[camera.near,camera.far],ty=Math.tan(camera.fov*D2R/2),A=aoM.uniforms,O=outM.uniforms;
      renderer.setRenderTarget(main);renderer.render(scene,camera);
      if(fx.level>1){A.nf.value.set(...nf);A.tn.value.set(ty*camera.aspect,ty);A.px.value.set(1/ao.width,1/ao.height);pass(aoM,ao)}
      brM.uniforms.px.value.set(1/main.width,1/main.height);pass(brM,b1);blur(b1,b2);cp.uniforms.tC.value=b1.texture;pass(cp,b3);blur(b3,b4);blur(b3,b4);
      O.nf.value.set(...nf);O.ap.value.set(1/ao.width,1/ao.height);O.useA.value=fx.level>1?1:0;O.asp.value=camera.aspect;pass(outM,null)},
    /* slow device: first drop the contact shade and some resolution, then the whole finish */
    pace(ms){if(ms>250)return;fx.sum+=ms;if(++fx.n<90)return;const avg=fx.sum/fx.n;fx.n=fx.sum=0;if(avg>30&&fx.level>0){fx.level--;renderer.setPixelRatio(Math.min(devicePixelRatio,fx.level?1.25:1));resize()}}};
  return fx})();
const draw=()=>FX&&FX.level>0?FX.render():renderer.render(scene,camera);
function resize(){const r=view.getBoundingClientRect();if(!r.width)return;renderer.setSize(r.width,r.height,false);if(FX)FX.size();camera.aspect=r.width/r.height;camera.updateProjectionMatrix()}
new ResizeObserver(resize).observe(view);
function clearWorld(){world.traverse(o=>{if(o.geometry&&!o.geometry.userData.keep)o.geometry.dispose();if(o.material)[].concat(o.material).forEach(m=>{for(const k of['map','normalMap'])if(m[k]&&!m[k].keep)m[k].dispose();m.dispose()});if(o.customDepthMaterial)o.customDepthMaterial.dispose();if(o.skeleton)o.skeleton.dispose();if(o.dispose&&o.isInstancedMesh)o.dispose()});world.clear();water.length=0}
const water=[];
/* text label that always faces the camera */
function label(text,x,y,z,size=6,bg='rgba(10,18,26,.85)'){
  const c=document.createElement('canvas'),ctx=c.getContext('2d'),fs=44,font=`800 ${fs}px Overpass, sans-serif`;
  ctx.font=font;c.width=Math.ceil(ctx.measureText(text).width+40);c.height=fs+30;
  ctx.font=font;ctx.fillStyle=bg;const r=18,w=c.width,h=c.height;
  ctx.beginPath();ctx.moveTo(r,0);ctx.arcTo(w,0,w,h,r);ctx.arcTo(w,h,0,h,r);ctx.arcTo(0,h,0,0,r);ctx.arcTo(0,0,w,0,r);ctx.fill();
  ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.fillText(text,20,h/2+3);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,sizeAttenuation:false,toneMapped:false,fog:false}));
  const k=.0075*size;s.scale.set(k*w/h,k,1);s.position.set(x,y,z);s.renderOrder=10;world.add(s);return s}
const basic=(col,op=1)=>new THREE.MeshBasicMaterial({color:lc(col),transparent:op<1,opacity:op,toneMapped:false,fog:false});
const std=(c,o={})=>new THREE.MeshStandardMaterial({color:lc(c),roughness:.6,...o});
function waterMat(col,rep,op=.92){const t=waterN.clone();t.needsUpdate=true;t.repeat.set(rep,rep);water.push(t);
  return new THREE.MeshStandardMaterial({color:lc(col),roughness:.07,metalness:0,normalMap:t,normalScale:new THREE.Vector2(.45,.45),transparent:op<1,opacity:op,envMapIntensity:1.1})}
function chaikin(p,n){for(let k=0;k<n;k++){const o=[p[0]];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}o.push(p[p.length-1]);p=o}return p}
function polyRun(pts){
  const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+dist(pts[i],pts[i-1]));const L=cum[cum.length-1];
  const at=s=>{s=clamp(s,0,L);let i=1;while(i<pts.length-1&&cum[i]<s)i++;const a=pts[i-1],b=pts[i],l=cum[i]-cum[i-1]||1,u=(s-cum[i-1])/l;return{x:lerp(a[0],b[0],u),z:lerp(a[1],b[1],u),tx:(b[0]-a[0])/l,tz:(b[1]-a[1])/l}};
  const proj=(x,z,hint)=>{let lo=0,hi=pts.length-2;if(hint!=null){lo=Math.max(0,hint-4);hi=Math.min(pts.length-2,hint+8)}let best=null;
    for(let i=lo;i<=hi;i++){const a=pts[i],b=pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz||1e-9,t=clamp(((x-a[0])*dx+(z-a[1])*dz)/l2,0,1),qx=a[0]+dx*t,qz=a[1]+dz*t,d=Math.hypot(x-qx,z-qz);
      if(!best||d<best.d){const l=Math.sqrt(l2);best={d,i,s:cum[i]+t*l,tx:dx/l,tz:dz/l,qx,qz}}}
    best.lat=(x-best.qx)*best.tz-(z-best.qz)*best.tx;return best};
  return{pts,cum,L,at,proj}}
const V3={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sc:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],cr:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  n:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]}};
function cnv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d',{willReadFrequently:false})]}
function path(g,pts,close){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));if(close)g.closePath()}
/* 0 light, 1 medium, 2 full: how far real trees reach */
const quality=()=>load('lineup.q',{q:matchMedia('(pointer:coarse)').matches?0:2}).q;
