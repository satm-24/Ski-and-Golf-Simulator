/* trees: near LOD = textured branch cards on a trunk, far LOD = three crossed cards photographed from that same model; swapped per chunk by camera distance */
const TW=256,TH=128,CARD=[0,0,256,112],BARK=[0,114,256,128],UVR=([x0,y0,x1,y1])=>[x0/TW,1-y1/TH,x1/TW,1-y0/TH];
function TB(){const P=[],N=[],U=[],C=[],I=[];
  const v=(p,n,u,c)=>{P.push(...p);N.push(...V3.n(n));U.push(...u);C.push(c,c,c);return P.length/3-1};
  return{I,v,
    quad(a,b,c,d,n,R,ca,cb){const i=v(a,n[0],[R[0],R[1]],ca),j=v(b,n[1],[R[0],R[3]],ca),k=v(c,n[2],[R[2],R[1]],cb),l=v(d,n[3],[R[2],R[3]],cb);I.push(i,k,j,j,k,l)},
    cyl(p0,p1,r0,r1,seg,R,c0,c1){const ax=V3.n([p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]]),s=V3.n(V3.cr(ax,Math.abs(ax[1])>.9?[1,0,0]:[0,1,0])),t=V3.cr(ax,s),b=P.length/3;
      for(let i=0;i<=seg;i++){const a=i/seg*6.2832,n=V3.add(V3.sc(s,Math.cos(a)),V3.sc(t,Math.sin(a))),u=R[0]+(R[2]-R[0])*i/seg;
        v(V3.add(p0,V3.sc(n,r0)),n,[u,R[1]],c0);v(V3.add(p1,V3.sc(n,r1)),n,[u,R[3]],c1)}
      for(let i=0;i<seg;i++){const k=b+i*2;I.push(k,k+2,k+1,k+1,k+2,k+3)}},
    geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.userData.keep=true;return g}}}
const hsl=(h,s,l,a=1)=>`hsla(${h},${s}%,${l}%,${a})`;
function paintBark(g,r,col){g.fillStyle=col;g.fillRect(0,114,TW,14);for(let i=0;i<TW;i+=2){g.fillStyle=`rgba(0,0,0,${r()*.4})`;g.fillRect(i,114,1+r()*2,14)}}
/* one drooping conifer bough, stem along x at y=56 */
function paintBough(g,r,snow,pine){const cy=56,env=u=>Math.pow(Math.sin(Math.PI*Math.min(1,u*1.04)),.65)*(1-u*.3)*(pine?52:48);g.lineCap='round';
  g.strokeStyle='#3b2e24';for(let k=0;k<14;k++){const u=k/14,x=u*240+6,e=env(u)*.9;for(const sd of[-1,1]){g.lineWidth=1.6;g.beginPath();g.moveTo(x,cy);g.lineTo(x+e*.8,cy+sd*e);g.stroke()}}
  const n=pine?900:1700;for(let i=0;i<n;i++){const u=Math.pow(r(),.85),x=u*244+4,sd=r()<.5?-1:1,e=env(u),y=cy+sd*e*Math.sqrt(r())*.95,L=pine?9+r()*9:4+r()*5,a=sd*(.35+r()*.75),lt=i/n;
    g.strokeStyle=pine?hsl(98+r()*28,24+r()*16,10+lt*16+r()*6):hsl(128+r()*22,22+r()*18,9+lt*17+r()*6);g.lineWidth=pine?1.3:1.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*L,y+Math.sin(a)*L);g.stroke()}
  g.strokeStyle='#2c231c';g.lineWidth=3;g.beginPath();g.moveTo(0,cy);g.quadraticCurveTo(130,cy+3,250,cy+5);g.stroke();
  /* snow lies in streaks along the side twigs, heavier near the stem; blue-grey underside gives it volume */
  if(snow){const clump=(x,y,rx,ry,ang,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,ang,0,7);g.fill()};
    for(const pass of[0,1])for(let k=1;k<14;k++){const u=k/14,x0=u*240+6,e=env(u)*.9;for(const sd of[-1,1]){const rr=rng(k*7+(sd>0?3:0)+99);if(rr()<.25)continue;
      const dx=e*.8,dy=sd*e,ang=Math.atan2(dy,dx),len=.35+rr()*.5;
      for(let t=.08;t<len;t+=.07){const w=(1-t/len)*(1-u*.45),x=x0+dx*t+(rr()-.5)*3,y=cy+dy*t+(rr()-.5)*3,rx=(2.4+rr()*3)*(.5+w),ry=rx*(.4+rr()*.25);
        pass?clump(x,y,rx,ry,ang,`rgba(${244+rr()*10|0},${248+rr()*7|0},255,.97)`):clump(x+.8,y+1.6,rx*1.1,ry*1.3,ang,'rgba(150,170,196,.55)')}}}
    for(let i=0;i<26;i++){const u=.04+Math.pow(r(),1.6)*.6,x=u*240+4,ry=1.5+r()*2;clump(x+.6,cy+1.4,4+r()*6,ry*1.2,0,'rgba(150,170,196,.5)');clump(x,cy-.3,4+r()*6,ry,0,'rgba(248,251,255,.96)')}
    g.fillStyle='rgba(255,255,255,.85)';for(let i=0;i<260;i++){const u=r()*.92,e=env(u),x=u*244+4,y=cy+(r()<.5?-1:1)*e*Math.sqrt(r())*.95;g.fillRect(x,y,1+r()*1.5,1)}}}
/* leaf cluster for broadleaf / cypress cards, centred in the 112x112 square at x 0..112 */
function paintCluster(g,r,cy){const n=cy?700:520;for(let i=0;i<n;i++){const a=r()*6.283,d=Math.pow(r(),.6)*50,x=56+Math.cos(a)*d,y=56+Math.sin(a)*d*(cy?.8:1),lt=i/n,top=(56-y)/50;
    g.fillStyle=cy?hsl(118+r()*24,24+r()*16,9+lt*14+top*5+r()*5):hsl(88+r()*34,26+r()*20,10+lt*20+top*7+r()*6);g.save();g.translate(x,y);g.rotate(r()*6.3);g.beginPath();
    cy?g.ellipse(0,0,2.5+r()*3,1.6+r()*1.5,0,0,7):g.ellipse(0,0,3.5+r()*3.5,1.8+r()*1.6,0,0,7);g.fill();g.restore()}
  g.strokeStyle='rgba(50,38,28,.8)';g.lineWidth=1.5;for(let k=0;k<5;k++){g.beginPath();g.moveTo(56,56);const a=r()*6.3;g.lineTo(56+Math.cos(a)*34,56+Math.sin(a)*34);g.stroke()}}
/* bare winter twigs, fanning from the left edge */
function paintTwigs(g,r){const br=(x,y,a,l,w,d)=>{if(d>6||l<3)return;const x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;g.strokeStyle=hsl(20,8+r()*8,28+d*5);g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();
    br(x2,y2,a+.25+r()*.35,l*(.62+r()*.2),w*.7,d+1);br(x2,y2,a-.25-r()*.35,l*(.62+r()*.2),w*.7,d+1)};g.lineCap='round';br(0,56,0,70,3.5,0);br(0,56,-.4,46,2.4,1);br(0,56,.4,46,2.4,1)}
const KIT={};
/* a trailing 2 is a second individual of the same species */
function treeKit(id){if(KIT[id])return KIT[id];const kind=id.replace('2',''),r=rng(id.length*31+7),conif=kind==='spruce'||kind==='pine',[tc,tg]=cnv(TW,TH),b=TB();
  paintBark(tg,r,kind==='bare'?'#8a8480':conif?'#66503f':'#7d7266');
  if(conif)paintBough(tg,r,kind==='spruce',kind==='pine');else if(kind==='bare')paintTwigs(tg,r);else{paintCluster(tg,r,kind==='cypress');tg.save();tg.translate(128,0);paintCluster(tg,r,kind==='cypress');tg.restore()}
  const Rk=UVR(BARK),Rc=UVR(conif||kind==='bare'?CARD:[0,0,112,112]),Rc2=UVR([128,0,240,112]);
  const iw=kind==='cypress'?1.4:kind==='oak'?1.15:1.0,ih=conif||kind==='bare'?1.06:1.1;
  if(conif){const pine=kind==='pine',nL=pine?13:16;/* pine: more whorls than before so the close-up crown is not see-through, same cone */b.cyl([0,0,0],[0,.97,0],.028,.008,6,Rk,.5,.8);let rot=r()*6;
    for(let k=0;k<nL;k++){const q=k/(nL-1),y=pine?.24+q*.7+(r()-.5)*.03:.13+q*.8,t=1-q,len=pine?(.4*Math.pow(t,.6)*(.62+.38*Math.min(1,q*5))+.05)*(.74+r()*.46):.44*Math.pow(t,.9)+.05,cnt=pine?(q>.8?4:q>.5?5:6):(q>.8?5:q>.5?6:7);
      for(let j=0;j<cnt;j++){const a=rot+j*6.2832/cnt+(r()-.5)*.5,dr=(pine?-.2+.34*t:.18+.38*t)+(r()-.5)*.12,roll=(j&1?1:-1)*(.45+r()*.4),L=len*(.85+r()*.3),w=L*(pine?.62:.74);
        const d=[Math.cos(a)*Math.cos(dr),-Math.sin(dr),Math.sin(a)*Math.cos(dr)],s0=[-Math.sin(a),0,Math.cos(a)],u0=V3.cr(s0,d),s=V3.add(V3.sc(s0,Math.cos(roll)),V3.sc(u0,Math.sin(roll)));
        const B=[0,y+(r()-.5)*.03,0],T=V3.add(B,V3.sc(d,L)),h=V3.sc(s,w/2),hb=V3.sc(h,.5),nb=[d[0],.9,d[2]],nt=[T[0],.35*L,T[2]],ao=.55+.45*q;
        b.quad(V3.add(B,V3.sc(hb,-1)),V3.add(B,hb),V3.add(T,V3.sc(h,-1)),V3.add(T,h),[nb,nb,nt,nt],Rc,.45*ao,ao)}
      rot+=2.4;}
    for(const a of[0,1.571]){const s=[Math.cos(a)*.05,0,Math.sin(a)*.05];b.quad(V3.add([0,.86,0],V3.sc(s,-1)),V3.add([0,.86,0],s),V3.add([0,1.04,0],V3.sc(s,-1)),V3.add([0,1.04,0],s),[[0,1,0],[0,1,0],[0,1,0],[0,1,0]],Rc,.7,1)}}
  else if(kind==='bare'){b.cyl([0,0,0],[0,.8,0],.03,.01,6,Rk,.55,.85);
    for(let k=0;k<9;k++){const y0=.3+k*.06,a=k*2.4+r(),el=.5+r()*.5,L=.34-k*.015,d=[Math.cos(a)*Math.cos(el),Math.sin(el),Math.sin(a)*Math.cos(el)],B=[0,y0,0],T=V3.add(B,V3.sc(d,L));
      b.cyl(B,T,.011,.004,4,Rk,.6,.85);const roll=r()*3.14,s0=V3.n(V3.cr(d,[0,1,0])),u0=V3.cr(s0,d),s=V3.add(V3.sc(s0,Math.cos(roll)),V3.sc(u0,Math.sin(roll))),M=V3.add(B,V3.sc(d,L*.35)),E=V3.add(M,V3.sc(d,L*.95)),h=V3.sc(s,L*.45),nn=[d[0],.5,d[2]];
      b.quad(V3.add(M,V3.sc(h,-1)),V3.add(M,h),V3.add(E,V3.sc(h,-1)),V3.add(E,h),[nn,nn,nn,nn],Rc,.7,1);}}
  else{const cy=kind==='cypress',blobs=cy?[[0,.68,0,.34],[.28,.74,.1,.26],[-.26,.72,-.12,.27],[.05,.8,-.25,.24],[-.1,.78,.26,.23]]:Array.from({length:15},(_,i)=>{const a=i*2.4+r()*.8,y=.36+.5*((i*.618+r()*.2)%1),R=.31*Math.sqrt(Math.max(0,1-((y-.58)/.36)**2))*(.45+r()*.55);return[Math.cos(a)*R,y,Math.sin(a)*R,.13+r()*.09]});/* irregular multi-lobed broadleaf crown */
    b.cyl([0,0,0],[0,cy?.62:.5,0],.03,.021,7,Rk,.5,.8);
    const ctr=[0,cy?.72:.66,0],sy=cy?.5:1;
    for(const[x,y,z,s]of blobs){const C0=[x,y,z];b.cyl([0,cy?.55:Math.min(.42,y*.75),0],V3.add([x*.8,y*.9,z*.8],[0,0,0]),.02,.008,5,Rk,.55,.7);
      for(let i=0;i<(cy?13:12);i++){let dir=V3.n([r()*2-1,r()*1.7-.6,r()*2-1]);const P=V3.add(C0,[dir[0]*s*.72*(cy?1.15:1),dir[1]*s*.72*sy,dir[2]*s*.72*(cy?1.15:1)]);
        if(cy)dir=V3.n([dir[0],dir[1]*1.6+.3,dir[2]]);const t1=V3.n(V3.cr(dir,Math.abs(dir[1])>.9?[1,0,0]:[0,1,0])),t2=V3.cr(dir,t1),ra=r()*6.28,w=s*(cy?1.15:1.2),
          e1=V3.sc(V3.add(V3.sc(t1,Math.cos(ra)),V3.sc(t2,Math.sin(ra))),w/2),e2=V3.sc(V3.add(V3.sc(t2,Math.cos(ra)),V3.sc(t1,-Math.sin(ra))),w/2*(cy?.75:1));
        const nn=V3.add(V3.sc(dir,.6),V3.sc(V3.n([P[0]-ctr[0],P[1]-ctr[1],P[2]-ctr[2]]),.4)),ao=cy?.55+.45*clamp(dir[1]*.5+.5,0,1):.3+.4*clamp(dir[1]*.5+.5,0,1)+.3*clamp((P[1]-.45)/.45,0,1)*clamp(Math.hypot(P[0],P[2])/.45+.3,0,1),R=i&1?Rc:Rc2;
        b.quad(V3.add(P,V3.add(V3.sc(e1,-1),V3.sc(e2,-1))),V3.add(P,V3.add(V3.sc(e1,-1),e2)),V3.add(P,V3.add(e1,V3.sc(e2,-1))),V3.add(P,V3.add(e1,e2)),[nn,nn,nn,nn],R,ao,ao)}}}
  const near=b.geo(),tex=ctex(tc);return KIT[id]={near,far:farQuads(iw,ih,!conif&&kind!=='bare'),tex,imp:photo(near,tex,iw,ih,conif?0x1d2c1c:kind==='bare'?0x5a534e:0x2a3d1a)}}
/* photograph the model from the three card directions, side by side */
function photo(geo,tex,iw,ih,bg){const N=256,rt=new THREE.WebGLRenderTarget(N*3,N,{minFilter:THREE.LinearMipmapLinearFilter,generateMipmaps:true}),sc=new THREE.Scene(),m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tex,vertexColors:true,alphaTest:.4,side:THREE.DoubleSide,toneMapped:false})),cam=new THREE.OrthographicCamera(-iw/2,iw/2,ih,0,.01,10);rt.texture.encoding=THREE.sRGBEncoding;rt.texture.anisotropy=ANI;rt.texture.keep=true;sc.add(m);
  const oc=new THREE.Color(),oa=renderer.getClearAlpha(),of=renderer.getRenderTarget(),sh=renderer.shadowMap.autoUpdate;renderer.getClearColor(oc);renderer.shadowMap.autoUpdate=false;renderer.setClearColor(bg,0);renderer.setRenderTarget(rt);const ac=renderer.autoClear;renderer.autoClear=false;renderer.clear();
  /* card k runs along (cos a, sin a): look at it square on */
  for(let k=0;k<3;k++){const a=k*Math.PI/3;cam.position.set(-Math.sin(a)*4,0,Math.cos(a)*4);cam.lookAt(0,0,0);rt.viewport.set(k*N,0,N,N);renderer.setRenderTarget(rt);renderer.render(sc,cam)}
  rt.viewport.set(0,0,N*3,N);renderer.setRenderTarget(of);renderer.autoClear=ac;renderer.setClearColor(oc,oa);renderer.shadowMap.autoUpdate=sh;m.material.dispose();return rt.texture}
function farQuads(iw,ih,top){const f=TB();for(let k=0;k<3;k++){const a=k*Math.PI/3,c=Math.cos(a)*iw/2,s=Math.sin(a)*iw/2,L=[-c,0,-s],R=[c,0,s],ln=V3.n([-c,0,-s]),rn=V3.n([c,0,s]);
    const i0=f.v(L,V3.add(ln,[0,.5,0]),[k/3,0],.8),i1=f.v(R,V3.add(rn,[0,.5,0]),[(k+1)/3,0],.8),i2=f.v([-c,ih,-s],V3.add(ln,[0,1.4,0]),[k/3,1],1),i3=f.v([c,ih,s],V3.add(rn,[0,1.4,0]),[(k+1)/3,1],1);f.I.push(i0,i1,i2,i2,i1,i3)}/* broadleaf: a level card through the crown, textured with the crown half of the side view, so a canopy seen from above is a round mass, not a 6-point star */
  if(top){const y=ih*.8,h=iw*.55,U=[0,1,0],v0=.36,q=[[-h,-h,0,v0],[h,-h,1,v0],[-h,h,0,1],[h,h,1,1]].map(([x,z,u,v])=>f.v([x,y,z],U,[u/3,v],1));f.I.push(q[0],q[2],q[1],q[2],q[3],q[1])}
  return f.geo()}
function ctex(c){const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=ANI;t.keep=true;return t}
function folMat(tex,at,edge){const m=new THREE.MeshStandardMaterial({map:tex,vertexColors:true,alphaTest:at,side:THREE.DoubleSide,roughness:.9,metalness:0});m.alphaToCoverage=true;
  /* edge: fade leaf cards (not bark, v<.12) as they turn edge-on, so they never show as flat slivers */
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
    .replace('#include <alphatest_fragment>',(edge?'if(vUv.y>.12){vec3 eN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));diffuseColor.a*=smoothstep(.12,.4,abs(dot(eN,normalize(vViewPosition))));}\n':'')+'diffuseColor.a*=smoothstep(2.5,7.,length(vViewPosition));/* never block the camera */\n#include <alphatest_fragment>')};m.customProgramCacheKey=()=>'fol'+!!edge;return m}
