/* =================== SKI: first person on the real mountain =================== */
const COND={groomed:{n:'Groomed',mu:.045,grip:1,cord:1,ice:0,tint:[1,1,1]},powder:{n:'Powder',mu:.085,grip:.8,cord:0,ice:0,tint:[1,1,1]},ice:{n:'Icy',mu:.028,grip:.55,cord:.35,ice:1,tint:[.93,.97,1]},slush:{n:'Slushy',mu:.1,grip:.75,cord:.15,ice:.2,tint:[.97,.95,.91]}};
const SIGN={green:'Easier',blue:'More difficult',black:'Most difficult',double:'Experts only'},M2F=3.28084;
const ski={V:null,cfg:{board:false,sk:'all',sb:'all',tune:{},jkt:'sun',cond:'groomed',speed:[14,25,36][P.sk],assist:P.sk<2,gates:true,line:true},S:null,run:null,mode:'idle',tips:{},look:new THREE.Vector3()};

/* per-cell trail lookup: signed distance from the centre line, distance inside the edge, bump height, trail id */
function trailField(V){const N=V.near,d=N.d,n=N.nx*N.nz,lat=new Float32Array(n),ins=new Float32Array(n).fill(-99),bmp=new Float32Array(n),id=new Int16Array(n).fill(-1);
  for(const t of V.trails){const p=t.p;for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz||1e-6,l=Math.sqrt(l2),R=36,i0=Math.max(0,Math.floor((Math.min(a[0],b[0])-R-N.x0)/d)),i1=Math.min(N.nx-1,Math.ceil((Math.max(a[0],b[0])+R-N.x0)/d)),j0=Math.max(0,Math.floor((Math.min(a[1],b[1])-R-N.z0)/d)),j1=Math.min(N.nz-1,Math.ceil((Math.max(a[1],b[1])+R-N.z0)/d));
    for(let j=j0;j<=j1;j++)for(let k=i0;k<=i1;k++){const x=N.x0+k*d,z=N.z0+j*d,u=clamp(((x-a[0])*dx+(z-a[1])*dz)/l2,0,1),ex=x-a[0]-dx*u,ez=z-a[1]-dz*u,D=Math.hypot(ex,ez);if(D>R)continue;const L=(ex*dz-ez*dx)/l>=0?D:-D,w=L>0?lerp(t.wl[i],t.wl[i+1],u):lerp(t.wr[i],t.wr[i+1],u),v=w-D,q=j*N.nx+k;
      if(v>ins[q]&&(v>0||ins[q]<0)){ins[q]=v;lat[q]=L;id[q]=t.id;bmp[q]=(t.mog&&!t.glade?.62:t.mog?.3:t.glade?.16:0)*sstep(0,4,v)*sstep(0,40,i*10)*sstep(0,40,(p.length-1-i)*10)}}}}
  const o=new Uint16Array(n*4),H=THREE.DataUtils.toHalfFloat.bind(THREE.DataUtils);for(let i=0;i<n;i++){o[i*4]=H(lat[i]);o[i*4+1]=H(clamp(ins[i],-20,40));o[i*4+2]=H(bmp[i])}
  const tex=new THREE.DataTexture(o,N.nx,N.nz,THREE.RGBAFormat,THREE.HalfFloatType);tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.needsUpdate=true;
  const G=a=>({x0:N.x0,z0:N.z0,d,nx:N.nx,nz:N.nz,a});
  return{tex,amp:G(bmp),ins:G(ins),lat:G(lat),idAt:(x,z)=>{const i=Math.round((x-N.x0)/d),j=Math.round((z-N.z0)/d);return i<0||j<0||i>=N.nx||j>=N.nz?-1:ins[j*N.nx+i]>-1?id[j*N.nx+i]:-1}}}
const mogul=(x,z)=>{const a=x*1.05+Math.sin(z*.21)*.8,b=z*1.05+Math.sin(x*.17)*.8,v=Math.sin(a+b*.4)*Math.sin(b-a*.4);return v>0?v:v*.55};
const SNOW_HEAD=`uniform sampler2D uTr;
float bf(vec2 p){vec2 q=p*1.05+vec2(sin(p.y*.21),sin(p.x*.17))*.8;float b=sin(q.x+q.y*.4)*sin(q.y-q.x*.4);return b>0.?b:b*.55;}
vec3 bumpAt(vec2 p,float w){float a=texture2D(uTr,(p-uNG.xy)*uNG.zw).b;return vec3(a>.01?a*bf(p):0.,0.,0.);}
`,SNOW_FHEAD=`uniform sampler2D uFoN,uFoF;uniform vec4 uFGn,uFGf;uniform vec3 uTint;uniform float uCord,uIce,uFar,uBase,uCo0,uCo1;
#define H2(c) fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453)
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H2(i),H2(i+vec2(1,0)),f.x),mix(H2(i+vec2(0,1)),H2(i+vec2(1,1)),f.x),f.y);}
float woodAt(vec2 p){float w=innerW(p),f=w<1.?texture2D(uFoF,(p-uFGf.xy)*uFGf.zw).r:0.;return w>0.?mix(f,texture2D(uFoN,(p-uFGn.xy)*uFGn.zw).r,w):f;}
`,SNOW_FRAG=`
vec4 tr=texture2D(uTr,(P-uNG.xy)*uNG.zw);float nw=innerW(P);tr=mix(vec4(0.,-20.,0.,0.),tr,nw);
float n1=texture2D(uDet,P/1.7).r,n2=texture2D(uDet,P/9.).g,n3=texture2D(uDet,P/61.).g,n4=texture2D(uDet,P/330.).r,fw=length(fwidth(P));
float fo=woodAt(P),on=smoothstep(-1.5,1.5,tr.g+(n2-.5)*3.)*nw,nr=1.-smoothstep(25.,90.,dist),mg=smoothstep(.02,.2,tr.b);
vec3 c=vec3(.88,.915,.955)*uTint;c*=1.+.05*(n2-.5)+.09*(n3-.5)+.05*(n4-.5);
/* wind-worked natural snow off the groomed trail */
dg+=(G2(P,9.)*.5+G1(P,1.7)*.05*nr)*(1.-on*.86)+G1(P,1.7)*.022*nr*on;
vec2 lg=vec2(0.);if(on>.01&&dist<130.){lg=vec2(texture2D(uTr,(P+vec2(1.,0.)-uNG.xy)*uNG.zw).r,texture2D(uTr,(P+vec2(0.,1.)-uNG.xy)*uNG.zw).r)-tr.r;lg/=max(length(lg),.2);}
/* corduroy, seams between groomer passes */
float cf=(1.-smoothstep(.02,.06,fw))*on*uCord*(1.-mg);
if(cf>.01){float cc=cos(tr.r*39.);dg+=lg*cc*.2*cf*(.55+.7*n2);c*=1.+.035*cf*sin(tr.r*39.);}
float ps=tr.r/5.4,pe=abs(fract(ps)-.5)*2.;dg+=lg*sign(fract(ps)-.5)*-smoothstep(.93,.985,pe)*.28*on*uCord*nr*(1.-mg);
c*=1.+(mod(floor(ps),2.)-.5)*.022*on*uCord*(1.-mg);
/* other people's ski tracks wander down the run */
if(on>.05&&dist<120.){float gv=0.,gs=0.;for(int i=0;i<5;i++){float fi=float(i),m=sin(dot(P,vec2(.031,.043))+fi*2.1)*4.+sin(dot(P,vec2(-.023,.061))+fi*1.3)*2.5,m2=sin(dot(P,vec2(.17+fi*.02,.21-fi*.03))+fi)*.8,q=tr.r-(fi-2.)*5.-m-m2,q2=abs(q)<abs(q-.42)?q:q-.42,k=abs(q2),wd=max(.05,fw*1.2),t=smoothstep(wd*.6,wd*1.5,k),am=min(1.,.07/wd);gv=max(gv,(1.-t)*am);gs+=sign(q2)*t*(1.-t)*4.*am;}
  float gf=on*(1.-smoothstep(60.,120.,dist));dg+=lg*gs*gf*.3;c*=1.-gv*gf*.07;}
/* bumps: scraped troughs, bright tops */
if(tr.b>.02){float b=bf(P);dg+=tr.b*vec2(bf(P+vec2(.3,0.))-b,bf(P+vec2(0.,.3))-b)/.3;c*=1.+tr.b*.22*b;}
/* ice */
float ip=uIce*smoothstep(.43,.56,n3*.55+n2*.45)*(on*.8+.2);c=mix(c,c*vec3(.56,.73,.88),ip*.8);rgh=mix(1.,.22,ip);dg*=1.-.7*ip;
/* sparkle */
if(dist<16.){vec2 sc=floor(P*46.);float h=H2(sc);vec3 vd=normalize(vViewPosition);float gl=step(.9965,h)*step(.72,fract(h*731.+dot(vd,vec3(3.1,5.7,4.3))*2.6));c+=gl*(1.-smoothstep(6.,16.,dist))*1.5;}
/* under the trees: shade, fallen needles */
c*=mix(vec3(1.),vec3(.8,.87,.95),fo*.75*(1.-on));c*=1.-fo*(1.-on)*.12*step(.72,n1)*nr;
/* cliffs */
float ny=1./sqrt(1.+dot(sg,sg)),rk=smoothstep(.77,.66,ny+(n2-.5)*.22+(n3-.5)*.16)*(1.-on);
if(rk>.01){vec3 rc=mix(vec3(.13,.125,.12),vec3(.33,.31,.29),vn(vec2(dot(P,vec2(.7,.7)),vW.y*1.4)/2.4))*(.7+.6*n1);c=mix(c,rc,rk*.9);dg+=(G1(P,1.7)*.12+G2(P,9.)*.35)*rk;rgh=mix(rgh,1.,rk);}
/* past the last real tree the forest is painted, a few pixels per crown, denser at a glancing look */
float ff=smoothstep(uFar*.7,uFar*.98,dist)*fo;
if(ff>.003){vec3 vN=normalize(cameraPosition-vW);float gz=clamp(dot(vN,vec3(-sg.x,1.,-sg.y)*ny),.12,1.),cov=1.-pow(1.-min(.9,fo*.72),1./gz);float lv=log2(max(fw*1.7,3.)),l0=floor(lv),st=mix(vn(P/exp2(l0)),vn(P/exp2(l0+1.)+5.3),lv-l0);
  float el=vW.y+uBase,con=clamp((el-uCo0)/(uCo1-uCo0)+(n3-.5)*1.1,0.,1.),cr=mix(smoothstep(-.3,.3,cov-st),cov,smoothstep(3.,5.,lv));vec3 tc=mix(vec3(.105,.09,.082),vec3(.016,.034,.024),con)*(.75+.9*st*(1.-.5*con));tc=mix(tc,vec3(.5,.55,.62),.16*con*smoothstep(.55,.9,st));c=mix(c,tc,cr*smoothstep(0.,1.,ff/max(fo,.01))*smoothstep(.02,.4,fo));dg*=1.-ff;}
diffuseColor.rgb=c;`;

function buildSki(V){patrolOff();clearWorld();ski.V=V;ski.G=gearOf(ski.cfg);const F=ski.field=trailField(V),C=COND[ski.cfg.cond];
  V.h=(x,z)=>{const a=bil(F.amp,x,z);return V.h0(x,z)+(a>.01?a*mogul(x,z)*V.inner(x,z):0)};
  setAtmos(ATM.ski);
  const vail=V.id==='vail',Q=quality(),far=[520,760,1000][Q],near=[70,105,140][Q];
  ski.ter=makeTerrain(V,{s0:.5,levels:9,rough:.78,bump:' ',head:SNOW_HEAD,fhead:SNOW_FHEAD,frag:SNOW_FRAG,uniforms:{uTr:F.tex,uFoN:byteTex(V.forest),uFoF:byteTex(V.farforest),uFGn:gridU(V.forest),uFGf:gridU(V.farforest),uTint:new THREE.Color(...C.tint),uCord:C.cord,uIce:C.ice,uFar:far,uBase:V.base,uCo0:vail?2300:480,uCo1:vail?2900:980}});world.add(ski.ter);
  const c0=vail?2350:520,c1=vail?2850:900,top=vail?99999:1130;
  ski.forest=makeForest(V,{cell:vail?5.6:5.4,tile:86.4,near,far,dens:.86,clear:(x,z)=>{if(bil(F.ins,x,z)<=-1.2)return false;const t=V.trails[F.idAt(x,z)];/* glades: a winding lane with trees left standing beside it */return!t||!t.glade||Math.abs(bil(F.lat,x,z)-1.6*Math.sin((x+z)*.09))<2.9||nzs(NZ1,x*7.3,z*7.3)>.5},pick:(x,z,y,e,r)=>{const el=y+V.base,con=clamp((el-c0)/(c1-c0),0,1)*.8+.18;if(r()<con){const h=el>top-90?3.5+e*3:vail?12+e*e*13:el>c1?6+e*5:9+e*9;return{k:'spruce',h,w:.46+r()*.22}}return{k:'bare',h:vail?10+e*6:10+e*8,w:.8+r()*.35}}});world.add(ski.forest);
  ski.lifts=makeLifts(V);ski.bld=makeBuildings(V);ski.signs=makeSigns(V);world.add(ski.lifts,ski.bld,ski.signs);
  ski.rider=makeSkier(ski.G,{jkt:ski.cfg.jkt});ski.rider.userData.fp=true;world.add(ski.rider);hideHead(ski.rider);
  ski.fxs=snowFX();world.add(ski.fxs);ski.line=makeLine();world.add(ski.line);ski.gateG=new THREE.Group();world.add(ski.gateG)}

/* the camera is inside the head: shrink it away, but let the helmet still cast its shadow */
function hideHead(r){const U=r.userData,u=U.u;if(u)u.bones[u.D.B.Neck].scale.setScalar(.001);if(U.helmet){U.helmet.scale.setScalar(1000);U.helmet.position.set(0,190,30);U.helmet.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.colorWrite=o.material.depthWrite=false}})}}
/* the chosen trail as a line to ski: recentred between the real tree edges */
function trailRun(V,t){const p=t.p,n=p.length,q=p.map((a,i)=>{const b=p[Math.min(n-1,i+1)],c=p[Math.max(0,i-1)],l=dist(b,c)||1,tx=(b[0]-c[0])/l,tz=(b[1]-c[1])/l,o=clamp((t.wl[i]-t.wr[i])/2,-9,9)*sstep(0,3,i);return[a[0]+tz*o,a[1]-tx*o]});
  const R=polyRun(chaikin(q,2)),k=(n-1)/R.L,W=i=>(t.wl[i]+t.wr[i])/2;Object.assign(R,{t,name:t.n,sign:t.sign,h:V.h,hS:V.h0,halfAt:s=>{const f=clamp(s*k,0,n-1.001),i=f|0;return clamp(lerp(W(i),W(i+1),f-i),4.5,24)}});
  R.pit=[];for(let s=0;s<=R.L;s+=10){const a=R.at(s-12),b=R.at(s+12);R.pit.push(Math.atan2(V.h0(a.x,a.z)-V.h0(b.x,b.z),Math.hypot(a.x-b.x,a.z-b.z)||1)/D2R)}R.pitAt=s=>R.pit[clamp(Math.round(s/10),0,R.pit.length-1)];
  R.secAt=s=>{const d=R.pitAt(s),w=R.halfAt(s);return{f:t.glade?'trees':t.mog?'moguls':d>=26?'steep':w<8.5?'narrow':d<4.5?'flat':'groomed'}};
  R.mogW=()=>t.mog?1:0;return R}
/* a sensible speed for every 4 m of the run: comfort speed, less in bumps, trees, tight or steep bits and bends, with room to slow down first */
function speedPlan(R,c,T,stop){const n=Math.ceil(R.L/4)+1,v0=c.speed/MPH,F={moguls:.56+.12*T.bump,trees:.58+.08*T.qk,steep:.9,narrow:.84,flat:1,groomed:1},V=[],g=T.grip(c.cond)*COND[c.cond].grip*9.81;
  for(let i=0;i<n;i++){const s=i*4,a=R.at(s-14),b=R.at(s+14),bend=Math.abs(wrap(Math.atan2(b.tx,b.tz)-Math.atan2(a.tx,a.tz))),r=28/Math.max(bend,.02);V.push(Math.max(3,Math.min(v0*F[R.secAt(s).f]*(1-.012*Math.max(0,R.pitAt(s)-20)),Math.sqrt(.36*g*r),T.vs*1.05)))}
  if(stop)for(let i=n-1;i>=0;i--){const d=R.L-4-i*4;V[i]=Math.min(V[i],Math.sqrt(2*2.6*Math.max(0,d)))}
  for(let i=n-2;i>=0;i--)V[i]=Math.min(V[i],Math.sqrt(V[i+1]**2+2*(stop?2.2:1.5)*4));return s=>{const f=clamp(s/4,0,n-1.001),i=f|0;return lerp(V[i],V[i+1],f-i)}}
/* expert line for a given comfort speed: gives gate positions, par time, and the ride you can watch */
function simSki(R,c,T=gearOf(c)){
  const g=9.81,m=P.w*.4536+(c.board?7:9),hm=P.h*.0254,k=.5*1.2*.9*.3*hm,sk=P.sk,C=COND[c.cond],bd=T.board,pw=c.cond==='powder';
  const mu=C.mu*(pw?1.35-.55*T.fl:T.mu),grip=C.grip*T.grip(c.cond)*[.6,.8,1][sk],skid=[.2,.13,.08][sk],plan=speedPlan(R,c,T);
  const vt0=c.speed/MPH,mult=[.8,.55,.36][sk],minPsi=[.5,.32,.22][sk],resp=bd?.2:.3;
  const st=R.at(6);let x=st.x,z=st.z,hd=Math.atan2(st.tx,st.tz),v=1.5,dir=1,t=0,sf=0,step=0,top=0,hint=0,len=0,lr=0,sm=0,tm=0;const dt=.05,pts=[],turns=[];
  while(t<1500){
    const pr=R.proj(x,z,hint);hint=pr.i;if(pr.s>=R.L-6)break;/* lost on a kink in the map data: rejoin the trail a little further on */if(pr.s>sm+1){sm=pr.s;tm=t}else if(t-tm>5){sm+=8;tm=t;const b=R.at(sm);x=b.x;z=b.z;hd=Math.atan2(b.tx,b.tz);lr=0;hint=Math.max(0,R.cum.findIndex(c=>c>sm)-1);continue}const vt=plan(pr.s+v*.5);
    const half=R.halfAt(pr.s);let hw=clamp((half-3)*mult,1.4,9);if(R.t.glade)hw=Math.min(hw,1.6);else if(R.t.mog)hw=Math.min(hw,3);
    const e=1.5,gx=(R.hS(x+e,z)-R.hS(x-e,z))/(2*e),gz=(R.hS(x,z+e)-R.hS(x,z-e))/(2*e),th=Math.atan(Math.hypot(gx,gz)),fl=Math.atan2(-gx,-gz),tang=Math.atan2(pr.tx,pr.tz),along=Math.max(.02,Math.sin(th)*Math.cos(wrap(fl-tang)));
    const need=(mu*Math.cos(th)+k*vt*vt/(m*g))/along,base=need>=1?0:Math.acos(need),wmax=clamp(grip*g/Math.max(v,1),.5,2.4*T.qk),psi=wrap(hd-tang)*dir,room=Math.max(1.2,half-1.5),
      /* a narrow trail only has room for shallow turns */want=Math.min(clamp(base+(v-vt)/vt*.9,minPsi,1.45),Math.max(.16,Math.acos(clamp(1-room*wmax*.6/Math.max(v,1),-1,1)))),
      /* how far out this turn will still carry you if you start the next one now */drift=psi>0?v*Math.sin(psi)*(bd?.42:.34)+v*(1-Math.cos(psi))/(wmax*.85):0;
    if(sf>(bd?1.15:.9)&&((dir>0&&pr.lat>hw)||(dir<0&&pr.lat<-hw)||sf>9)||sf>.4&&psi>0&&pr.lat*dir+drift>room){dir=-dir;sf=0;turns.push({t,dir,x,z,s:pr.s,v,f:R.secAt(pr.s).f,deg:th/D2R})}
    /* never aim off the trail: the further out, the harder the line comes back */
    const over=pr.lat*dir>hw?(pr.lat*dir-hw)*.12:0,out=Math.abs(pr.lat)-room;let tgt=tang+dir*clamp(want-over,-.6,1.3);
    /* ran wide on a sharp bend: point at the trail ahead and scrub speed until back on it */if(out>1){const b=R.at(pr.s+5+v*.5);tgt=Math.atan2(b.x-x,b.z-z);v=Math.max(2.2,v*(1-.09*Math.min(1,out/5)))}
    const rate=clamp(wrap(tgt-hd)*2.6,-wmax,wmax);lr+=(rate-lr)*resp*T.qk;
    if(step++%4===0)pts.push({x,z,s:pr.s,y:R.h(x,z),v,hd,t,lean:lr*v/g});
    hd+=lr*dt;const ds=gx*Math.sin(hd)+gz*Math.cos(hd),ov=v-vt*1.02;
    const a=-g*ds/Math.sqrt(1+ds*ds)-mu*g*Math.cos(th)-k*v*v/m-skid*scrub(T,lr,v)*Math.abs(lr)*v-(ov>0?Math.min(ov*1.4,grip*g*.45):0);
    v=Math.max(2.2,v+a*dt);top=Math.max(top,v);const nx=x+v*Math.sin(hd)*dt,nz=z+v*Math.cos(hd)*dt;len+=v*dt;x=nx;z=nz;t+=dt;sf+=dt}
  pts.push({x,z,s:R.L,y:R.h(x,z),v,hd,t,lean:0});return{pts,turns,T:t,top,avg:len/Math.max(t,1),vt:vt0}}
/* how much a turn scrapes speed off: little while the sidecut carves the arc, more once you ask for a tighter one than it can hold */
const scrub=(T,w,v)=>{const wc=v/(T.R*(T.board?1.45:.72)),q=Math.abs(w);return .55+1.05*clamp((q-wc)/Math.max(q,.05),0,1)};
function riderAt(sim,t){const p=sim.pts,f=clamp(t/.2,0,p.length-1.001),i=f|0,u=f-i,a=p[i],b=p[i+1]||a;return{x:lerp(a.x,b.x,u),z:lerp(a.z,b.z,u),s:lerp(a.s,b.s,u),hd:a.hd+wrap(b.hd-a.hd)*u,v:lerp(a.v,b.v,u),lean:lerp(a.lean,b.lean,u)}}

function startRun(t,mode='ready'){patrolOff();const V=ski.V,R=ski.run=trailRun(V,t),T=ski.G=gearOf(ski.cfg),sim=ski.sim=simSki(R,ski.cfg,T),a=R.at(6);ski.fresh=mode!=='watch';
  ski.S={x:a.x,z:a.z,y:V.h(a.x,a.z),vy:0,hd:Math.atan2(a.tx,a.tz),v:0,st:0,br:0,air:0,lean:0,ln:0,duck:0,dv:0,pit:0,look:0,fall:0,t:0,push:0,s:6,hint:0,off:0,top:0,cam:null,by:0,bs:0,flat:0,ch:0,sink:0};ski.line.userData.set(R,sim,speedPlan(R,ski.cfg,T,true));
  Object.assign(ski,{mode,play:0,hits:0,miss:0,combo:0,falls:0,cur:t.id,free:false,tip:null,tipT:0,next:0,done:null,acc:0,/* one run in eighty, you just catch an edge */freak:Math.random()<.0125?R.L*(.25+.5*Math.random()):1e9});
  for(const o of[...ski.gateG.children])ski.gateG.remove(o);
  ski.gates=ski.cfg.gates?sim.turns.filter((q,i)=>q.s<R.L-25&&q.s>25).map(q=>{const o=gate(q.dir>0?0x1f5fae:0xe5352b,T.board),b=R.at(q.s);const k=-q.dir*(t.glade?1.1:1.9);o.position.set(q.x+b.tz*k,V.h(q.x+b.tz*k,q.z-b.tx*k)-.05,q.z-b.tx*k);o.rotation.y=Math.atan2(b.tx,b.tz);ski.gateG.add(o);return{...q,o,st:0}}):[];
  ski.gateG.add(finishArch(V,R));
  ski.forest.userData.update(a.x,a.z,1e9);ski.signs.userData.update(a.x,a.z);skiCam(0,true)}
function finishArch(V,R){const g=new THREE.Group(),a=R.at(R.L-10),w=Math.min(R.halfAt(R.L-10)-1.5,9),y=V.h(a.x,a.z),M=std(0xe5352b,{roughness:.45}),nx=a.tz,nz=-a.tx,at=(k,h)=>new THREE.Vector3(a.x+nx*w*k,h,a.z+nz*w*k),gy=k=>V.h(a.x+nx*w*k,a.z+nz*w*k)-.3,path=new THREE.CurvePath(),ty=y+5.2,cr=1-Math.min(.45,1.6/w);
  path.add(new THREE.LineCurve3(at(-1,gy(-1)),at(-1,ty-1.6)));path.add(new THREE.QuadraticBezierCurve3(at(-1,ty-1.6),at(-1,ty),at(-cr,ty)));path.add(new THREE.LineCurve3(at(-cr,ty),at(cr,ty)));path.add(new THREE.QuadraticBezierCurve3(at(cr,ty),at(1,ty),at(1,ty-1.6)));path.add(new THREE.LineCurve3(at(1,ty-1.6),at(1,gy(1))));
  const m=new THREE.Mesh(new THREE.TubeGeometry(path,90,.42,14),M);m.castShadow=true;g.add(m);const[c,x]=cnv(512,96);x.fillStyle='#fff';x.fillRect(0,0,512,96);x.fillStyle='#e5352b';x.font='800 64px Overpass, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('FINISH',256,52);const b=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(6,w*1.2),1.1),std(0xffffff,{map:ctex(c),side:THREE.DoubleSide,roughness:.7}));b.position.set(a.x,ty-1.15,a.z);b.rotation.y=Math.atan2(-a.tx,-a.tz);g.add(b);return g}
/* giant-slalom gate: two poles carrying a small fabric panel, facing uphill */
function gate(color,tri){const g=new THREE.Group(),K=gate.k||(gate.k={});if(!K.pole){K.pole=cyl(.018,.018,1.9,8);K.pole.userData.keep=true;K.pg=new THREE.PlaneGeometry(.86,.62,8,1);const ps=K.pg.attributes.position;for(let i=0;i<ps.count;i++)ps.setZ(i,.05*Math.sin(ps.getX(i)*5));K.pg.computeVertexNormals();K.pg.userData.keep=true;
    /* snowboard gates are triangles: a stubby pole on the inside, a tall one outside */K.tg=new THREE.BufferGeometry();K.tg.setAttribute('position',new THREE.Float32BufferAttribute([-.45,.34,0,.45,.34,0,.45,1.3,0,-.45,.5,0],3));K.tg.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,.2],2));K.tg.setIndex([0,1,2,0,2,3]);K.tg.computeVertexNormals();K.tg.userData.keep=true;K.stub=cyl(.024,.024,.62,8);K.stub.userData.keep=true}
  const pm=std(color,{roughness:.45});for(const x of[-.45,.45]){const sh=tri&&x<0,p=new THREE.Mesh(sh?K.stub:K.pole,pm);p.position.set(x,sh?.31:.95,0);p.castShadow=true;g.add(p)}
  if(!K[color]){const[cv,c]=cnv(64,64);c.fillStyle='#'+color.toString(16).padStart(6,'0');c.fillRect(0,0,64,64);c.fillStyle='#f2f2f2';c.fillRect(0,38,64,7);c.fillStyle='rgba(0,0,0,.12)';for(let i=0;i<64;i+=4)c.fillRect(i,0,1,64);K[color]=ctex(cv)}
  const f=new THREE.Mesh(tri?K.tg:K.pg,std(0xffffff,{side:THREE.DoubleSide,roughness:.85,map:K[color]}));f.position.y=tri?0:1.55;f.castShadow=true;g.add(f);return g}

const _g=[0,0];
/* one fixed step. in: steer -1 (left) .. 1 (right), brake 0..1, push 0..1, jump */
function skiPhys(S,I,dt){const V=ski.V,C=COND[ski.cfg.cond],G=9.81,cap=ski.cfg.speed/MPH;
  if(S.fall>0){S.fall-=dt;S.v*=Math.exp(-dt*5);S.st*=Math.exp(-dt*6);if(S.fall<=0){S.v=0;const R=ski.run,b=R.proj(S.x,S.z);if(b.d<60&&V.wood(S.x,S.z)>.2||S.stuck>1){S.x=b.qx;S.z=b.qz;S.hd=Math.atan2(b.tx,b.tz);S.stuck=0;S.cam=null}S.y=V.h(S.x,S.z);S.vy=0}else{S.x+=S.v*Math.sin(S.hd)*dt;S.z+=S.v*Math.cos(S.hd)*dt;S.y=V.h(S.x,S.z);return}}
  const T=ski.G,bd=T.board,sgn=P.stance==='goofy'?1:-1,toe=bd&&S.st*sgn<0/* regular: right turns are on the toes */;
  /* skis roll from edge to edge at once; a board has to come flat and tip over to the other side */
  S.st+=(I.steer-S.st)*(1-Math.exp(-dt*(I.steer?(bd?4.3:6.5)*T.qk:bd?6:9)));S.br+=(I.brake-S.br)*(1-Math.exp(-dt*(bd?6.5:9)));
  V.g(S.x,S.z,_g);const sx=Math.sin(S.hd),sz=Math.cos(S.hd),ds=_g[0]*sx+_g[1]*sz,gl=Math.hypot(_g[0],_g[1]),cs=1/Math.sqrt(1+gl*gl),onT=bil(ski.field.ins,S.x,S.z),deep=onT<0?clamp(-onT/6,0,1):0,pw=ski.cfg.cond==='powder',bp=clamp(bil(ski.field.amp,S.x,S.z)/.6,0,1);
  /* past the speed this gear is built for it chatters and lets go sooner */
  S.ch+=(clamp((S.v-T.vs)/7,0,1)-S.ch)*(1-Math.exp(-dt*3));
  const grip=C.grip*T.grip(deep>.5?'powder':ski.cfg.cond)*(1-.2*S.br)*(1-.32*S.ch)*(bd&&!toe?.94:1);
  /* deep snow: narrow gear sinks and drags, wide gear planes once it is moving */
  const dp=Math.max(deep,pw?.75:0);S.sink+=(dp*(1.15-T.fl)*.13*(1-.55*sstep(3,12,S.v))-S.sink)*(1-Math.exp(-dt*3));S.toe=toe;
  if(!S.air){
    /* turn: pivots easily when slow, limited by edge grip when fast */
    const w=S.st*Math.min(1.9*T.qk*(bd?.92:1)*lerp(1,T.bump,bp),11.5*grip/Math.max(S.v,2.5));S.w=w;S.hd-=w*dt;
    let a=-G*ds/Math.sqrt(1+ds*ds)-(C.mu*(pw?1.35-.55*T.fl:T.mu)+deep*.09*(1.55-T.fl))*G*cs-.0034*S.v*S.v*(I.push>.5&&S.v>5?.62:1)-.085*scrub(T,w,S.v)*Math.abs(w)*S.v;
    a-=S.br*6.8*grip*Math.min(1,S.v/1.5)*(bd?.94:1);
    if(ski.cfg.assist&&S.v>cap&&I.push<.5)a-=Math.min((S.v-cap)*1.8,6.5*grip);
    /* on flats you pole along instead of getting stuck. A board has no poles: hop and shuffle, slower */
    if(S.v<(bd?2.8:3.4)&&!I.brake&&(I.push>.2||(S.v<1.8&&S.t>.2))){if(bd){const h=Math.max(0,Math.sin(S.t*5.2));a+=(3.7*h+C.mu*G*.55)*(1-S.v/3.4)+Math.max(0,ds)*G*.9;if(h>0&&!S.hop)S.dv-=.55;S.hop=h>0}else a+=2.6*(1-S.v/3.6)+Math.max(0,ds)*G*.9;S.push=1}else S.push=Math.max(0,S.push-dt*2);
    S.v=Math.max(0,S.v+a*dt);
    /* a board running flat and fast hunts around: stay on an edge */
    if(bd){S.flat=Math.abs(S.st)<.14&&S.v>8&&S.br<.2?Math.min(3,S.flat+dt):Math.max(0,S.flat-dt*4);const q=clamp(S.flat-.8,0,1.4)*clamp((S.v-8)/10,0,1);S.hd+=(Math.sin(S.t*3.1)+.6*Math.sin(S.t*7.3))*.16*q*dt;S.wob=q;
      if(S.br<.08)S.bs=Math.abs(S.st)>.3?-Math.sign(S.st):-sgn;S.by+=(S.bs*1.18*S.br*clamp(S.v/2,.25,1)-S.by)*(1-Math.exp(-dt*9))}
    /* nearly stopped: tips drift back toward the fall line */
    if(S.v<1.2&&gl>.05&&!I.brake)S.hd+=wrap(Math.atan2(-_g[0],-_g[1])-S.hd)*dt*.8*(1-Math.abs(S.st));
    if(I.jump&&S.v>.5){S.vy+=3.3*T.pop;S.air=1e-3;S.dv-=1.2}}
  else{S.air+=dt;S.w=S.st*.5;S.hd-=S.w*dt;S.v-=.0025*S.v*S.v*dt}
  const x1=S.x+S.v*Math.sin(S.hd)*dt,z1=S.z+S.v*Math.cos(S.hd)*dt,y1=V.h(x1,z1),yb=S.y+S.vy*dt-.5*G*(S.air?1:2.3)*dt*dt;
  if(S.air||(yb>y1+.0005&&S.v>7)){const yf=S.air?yb:S.y+S.vy*dt;S.y=yf;S.vy-=G*dt;S.air=Math.max(S.air,1e-3);if(S.y<=y1){const gv=(y1-V.h(S.x,S.z))/dt,hit=gv-S.vy;if(S.air>.25){S.dv-=clamp(hit*.55*(1.3-.4*T.ez),0,4.5);sound.land(clamp(hit/8,0,1));ski.airT=Math.max(ski.airT||0,S.air);if(hit>7&&ski.hurt(.04))return}S.air=0;S.y=y1;S.vy=gv}}
  else{S.vy=(y1-S.y)/dt;S.y=y1}
  S.x=x1;S.z=z1;S.t+=dt;S.top=Math.max(S.top,S.v);
  /* trees */
  if(S.v>1.2&&S.y-y1<3){const k=ski.forest.userData.hit(S.x,S.z,.55);if(k){S.fall=1.5;S.stuck=(S.stuck||0)+1;ski.falls++;ski.combo=0;S.v*=.25;S.dv-=3;S.air=0;S.vy=0;sound.crash();if(ski.hurt(.085))return;ski.on('fall')}}
  const ln=clamp(-(S.w||0)*S.v/G,-1,1)*.62;S.lean+=(ln-S.lean)*(1-Math.exp(-dt*7))}

/* first person: the camera rides in the skier's helmet */
const _e=new THREE.Vector3(),_Q=new THREE.Quaternion();
function skiCam(dt,snap){const S=ski.S,V=ski.V,k=r=>snap?1:1-Math.exp(-dt*r),r=ski.rider,U=r.userData,fx=Math.sin(S.hd),fz=Math.cos(S.hd),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* knees: a damped spring takes up landings and bumps */
  S.dv+=(-S.duck*70-S.dv*11)*dt;S.duck=clamp(S.duck+S.dv*dt,-.55,.12);const pit=Math.atan2(V.h(S.x-fx*.9,S.z-fz*.9)-V.h(S.x+fx*.9,S.z+fz*.9),1.8);S.pit+=((S.air>.1?S.pit*.98:pit)-S.pit)*k(12);
  r.position.set(S.x,S.y+.02-S.sink,S.z);r.rotation.set(S.pit,S.hd,-S.lean*.75);
  const tgtTuck=ski.in&&ski.in.push>.5&&S.v>5?1:0;S.tuck=(S.tuck||0)+(tgtTuck-(S.tuck||0))*k(5);
  U.brake=S.br;U.by=S.by;U.duckV=S.duck;U.tuck=S.tuck;U.push=S.push?.5+.5*Math.sin(S.t*5):0;const la=clamp(S.lean*1.2,-.7,.7);if(U.u){for(const s of[-1,1]){const w=Math.sign(-S.st)===s&&Math.abs(S.st)>.15&&Math.abs(S.lean)<.16&&S.v>3?1:0;U.plant[s]+=(w-U.plant[s])*k(9)}poseSkier(r,la,S.pit)}
  const eye=(1.56-.16*S.tuck)*P.h/69;_e.set(0,eye+S.duck*.75,.2).applyEuler(r.rotation).add(r.position);
  const bd=ski.G.board,L=16,ya=V.h0(S.x+fx*L,S.z+fz*L),yn=V.h0(S.x+fx*5,S.z+fz*5),tp=clamp(Math.atan2((ya*.6+yn*.4)-S.y,L*.6+2)*.8-(bd?.27:.2),-.95,.3),yaw=-S.st*.2*Math.min(1,S.v/6);
  if(!S.cam||snap)S.cam={p:tp,y:S.hd+yaw,r:0,f:76};S.cam.p+=(tp-S.cam.p)*k(4.5);S.cam.y+=wrap(S.hd+yaw-S.cam.y)*k(11);S.cam.r+=((calm?0:S.lean*.42)-S.cam.r)*k(7);S.cam.f+=((calm?77:76+clamp(S.v-6,0,20)*.75)-S.cam.f)*k(3);
  const sh=calm||S.air?0:clamp((S.v-9)/22,0,1)*.0035+S.ch*.0075,tt=S.t*37,fl=S.fall>0?Math.sin(clamp(S.fall/1.5,0,1)*Math.PI):0;
  camera.position.copy(_e);camera.position.y-=fl*.75;camera.rotation.order='YXZ';camera.rotation.set(S.cam.p+Math.sin(tt)*sh-fl*.25,S.cam.y+Math.PI,S.cam.r+Math.sin(tt*1.31)*sh+fl*.5+(calm?0:Math.sin(S.t*7.3)*.012*(S.wob||0)));
  const f=camera.aspect<1?S.cam.f+8:S.cam.f;if(Math.abs(camera.fov-f)>.02){camera.fov=f;camera.updateProjectionMatrix()}ski.look.set(S.x+fx*14,S.y,S.z+fz*14)}

function tickSki(dt,I){const S=ski.S,R=ski.run;if(!S)return;ski.in=I;if(ski.mode==='patrol')return tickPatrol(dt);
  if(ski.mode==='ready'){if(I.steer||I.push||I.jump||I.go){ski.mode='go';sound.start();ski.on('go');S.v=2.2}}
  if(ski.mode==='watch'){ski.play+=dt*(I.push?3:1);const p=riderAt(ski.sim,ski.play);S.st=clamp(-p.lean*1.6,-1,1);S.x=p.x;S.z=p.z;S.hd=p.hd;S.v=p.v;S.y=ski.V.h(p.x,p.z);S.lean=clamp(p.lean,-1,1)*.62;S.w=-p.lean*9.81/Math.max(p.v,1);S.t+=dt;S.br=0;if(I.steer||I.brake){ski.mode='go';ski.on('take')}if(ski.play>=ski.sim.T-.3)finishRun()}
  else if(ski.mode==='go'||ski.mode==='done'){if(ski.mode==='done')I={steer:I.steer,brake:Math.max(I.brake,.55),push:0,jump:0};ski.acc=Math.min(ski.acc+dt,.1);const h=1/120;while(ski.acc>=h){skiPhys(S,I,h);I.jump=0;ski.acc-=h}}
  const pr=R.proj(S.x,S.z,S.hint);if(pr.d>70){const q=R.proj(S.x,S.z);S.hint=q.i;S.s=q.s;S.off=q.d}else{S.hint=pr.i;S.s=pr.s;S.off=pr.d}
  if(ski.mode==='go'||ski.mode==='watch'){
    for(let i=ski.next;i<ski.gates.length&&ski.gates[i].s<S.s+1;i++){const g=ski.gates[i],d=Math.hypot(g.x-S.x,g.z-S.z);ski.next=i+1;if(ski.mode==='watch')continue;const ok=d<6.5;g.st=ok?1:-1;if(ok){ski.hits++;ski.combo++;sound.gate(ski.combo);ski.on('gate')}else{ski.miss++;ski.combo=0}}
    ski.gates.forEach((g,i)=>{const n=i===ski.next;g.o.visible=i>=ski.next-2&&i<ski.next+7;g.o.scale.setScalar(n?1.25:1)});
    if(S.s>R.L-11&&S.off<30&&ski.mode==='go')finishRun();if(S.s>ski.freak&&S.v>5){ski.freak=1e9;ski.hurt(1)}coach(dt)}
  skiCam(dt);ski.ter.userData.follow(S.x,S.z);ski.forest.userData.update(S.x,S.z,2);ski.lifts.userData.tick&&ski.lifts.userData.tick(dt,S.x,S.z);ski.signs.userData.update(S.x,S.z);ski.fxs.userData.tick(dt,S);ski.line.userData.tick(dt,S);sound.ski(S)}

/* short, timely advice: what is coming, and what to do about it */
function coach(dt){const S=ski.S,R=ski.run,V=ski.V;ski.tipT-=dt;ski.chk=(ski.chk||0)-dt;if(ski.chk>0)return;ski.chk=.25;
  const id=ski.field.idAt(S.x,S.z);if(id>=0&&id!==ski.cur){ski.cand=ski.cand===id?ski.cand:id;ski.candT=(ski.candId===id?ski.candT:0)+.25;ski.candId=id;if(ski.candT>=1&&V.trails[id].n){ski.cur=id;ski.on('trail')}}else ski.candT=0;
  const say=(k,m,every=12,hold=4)=>{if((ski.tips[k]||-99)>S.t-every&&S.t>(ski.tips[k]||0))return false;if(ski.tipT>0&&ski.tipP<=1)return false;ski.tips[k]=S.t;ski.tip=m;ski.tipT=hold;ski.tipP=1;ski.on('tip');return true};
  if(S.fall>0)return say('fall','Look at the gap between trees, not at the trees.',4);
  if(ski.mode==='watch'){const t=ski.sim.turns.find(t=>t.t>ski.play&&t.t<ski.play+1.4);if(t&&ski.tipT<=0){ski.tips={};say('w'+t.t,skiTip(t,ski.cfg),0,3.4)}return}
  if(S.off>45&&!ski.free){ski.free=true;ski.gateG.children.forEach(o=>o.visible=false);const t=V.trails[ski.cur];say('free',`You left ${R.name}${t&&t.n&&t.n!==R.name?` and joined ${t.n}`:''}. Explore, or press R to restart.`,0,6);return}
  if(S.off<25&&ski.free)ski.free=false;
  if(!ski.free){const now=R.pitAt(S.s),a=R.pitAt(S.s+clamp(S.v*6,35,90)),w=R.halfAt(S.s),wa=R.halfAt(S.s+S.v*5+20);
    if(a>now+6&&a>17&&say('steep',`Steeper ahead, about ${Math.round(a)}°. Start turning early.`,14))return;
    if(wa<8&&w>10&&say('narrow',`It narrows to about ${Math.round(wa*2*M2F/10)*10} ft ahead. Short turns.`,18))return;
    if(a<4&&now>7&&say('flat',ski.cfg.board?'Flat ahead. Carry speed, you have no poles to push with.':'Flat ahead. Stand tall and let them run.',20))return}
  if(S.v>ski.cfg.speed/MPH*1.3&&Math.abs(S.st)<.3&&say('fast','Too fast? Hold a turn across the hill, or press down to brake.',14))return;
  if(S.ch>.45&&say('chat',`${ski.G.n} ${ski.G.board?'board':'skis'} start to shake above ${Math.round(ski.G.vs*MPH)} mph. Ease off.`,25))return;
  if(S.flat>1.7&&S.v>10&&say('flatb','Do not ride the board flat this fast. Lean onto one edge.',22))return;
  if(S.sink>.075&&S.v>3&&say('sink',`These are sinking. Wider ${ski.G.board?'boards':'skis'} float more in deep snow.`,60))return;
  if(S.t>4&&S.t<14&&S.v>4&&Math.abs(S.st)<.1&&S.turned!==1&&say('turn','Hold left or right to carve. Longer turns slow you down.',60))return;if(Math.abs(S.st)>.5)S.turned=1}
function skiTip(t,c){const left=t.dir>0,s=left?'left':'right';let m;
  if(c.board){const toe=P.stance==='regular'?!left:left;m=`${cap(s)} turn on your ${toe?'toe':'heel'} edge.`}else m=`${cap(s)} turn, weight on your ${left?'right':'left'} ski.`;
  return m+(t.f==='moguls'?' Turn on top of the bump.':t.deg>=24?' Finish it across the hill, that is your brake.':t.f==='narrow'?' Keep it short.':t.f==='flat'?' Barely turn, keep your speed.':'')}
function finishRun(){const S=ski.S,R=ski.run,w=ski.mode==='watch',n=ski.gates.length,got=n?ski.hits/n:1,par=ski.sim.T*.8;ski.mode='done';if(w){ski.done={watch:true};S.br=1;return ski.on('done')}
  const stars=1+(got>=.6&&ski.falls<2?1:0)+(got>=.85&&!ski.falls&&S.t<=par?1:0),id=`${ski.V.id}/${R.t.id}`,B=load('lineup.best',{}),old=B[id],rec=!old||stars>old.stars||(stars===old.stars&&S.t<old.t);if(rec){B[id]={stars,t:+S.t.toFixed(1)};save('lineup.best',B)}
  ski.done={stars,t:S.t,par,n,hits:ski.hits,falls:ski.falls,top:S.top,rec:rec&&!!old,first:!old};sound.done(stars);ski.on('done')}

/* spray off the edges, and light flurries that make speed readable */
function snowFX(){const g=new THREE.Group(),n=420,m=420,[c,x]=cnv(32,32),gr=x.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.4,'rgba(255,255,255,.75)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,32,32);const tx=ctex(c),
  mk=(k,s,o)=>{const ge=new THREE.BufferGeometry(),p=new Float32Array(k*3).fill(-1e4);ge.setAttribute('position',new THREE.BufferAttribute(p,3));const q=new THREE.Points(ge,new THREE.PointsMaterial({size:s,map:tx,transparent:true,opacity:o,depthWrite:false,color:0xffffff,fog:false,toneMapped:false}));q.frustumCulled=false;g.add(q);return{q,p,a:ge.attributes.position}},A=mk(n,.13,.6),B=mk(m,.05,.85),vel=new Float32Array(n*3),life=new Float32Array(n);let i=0,acc=0,init=false;
  g.userData.tick=(dt,S)=>{const bd=ski.G.board,e=S.air?0:S.v*(Math.abs(S.w||0)*.9+S.br*1.4)*(ski.cfg.cond==='powder'?2.4:ski.cfg.cond==='ice'?.35:1)*(bd?1.25:1);acc=Math.min(acc+e*dt*26,40);const fx=Math.sin(S.hd),fz=Math.cos(S.hd),sd=S.br>.5?0:Math.sign(-S.st),sb=bd&&S.br>.4,cb=Math.cos(S.by),sB=Math.sin(S.by);
    while(acc>=1){acc--;const s=sd||(Math.random()<.5?-1:1),bu=Math.random()*1.5-.75,o=sb?bu*sB:bd?(.1+Math.random()*.08)*-s:(.18+Math.random()*.25)*-s,f=sb?FPB+bu*cb:bd?.35+Math.random()*1.2:.3+Math.random()*1;A.p[i*3]=S.x+fz*o+fx*f;A.p[i*3+1]=S.y+.04;A.p[i*3+2]=S.z-fx*o+fz*f;const u=sb?0:1.2+Math.random()*2;vel[i*3]=fx*S.v*.72-fz*s*u+(Math.random()-.5);vel[i*3+1]=(sb?1.5:.9)+Math.random()*1.7;vel[i*3+2]=fz*S.v*.72+fx*s*u+(Math.random()-.5);life[i]=.75;i=(i+1)%n}
    for(let k=0;k<n;k++)if(life[k]>0){life[k]-=dt;if(life[k]<=0){A.p[k*3+1]=-1e4;continue}vel[k*3+1]-=6*dt;for(let q=0;q<3;q++)A.p[k*3+q]+=vel[k*3+q]*dt}A.a.needsUpdate=true;
    const cx=camera.position.x,cy=camera.position.y,cz=camera.position.z,D=26,w=(v,c)=>c+((v-c+D/2)%D+D)%D-D/2;for(let k=0;k<m;k++){const j=k*3;if(!init){B.p[j]=cx+(Math.random()-.5)*D;B.p[j+1]=cy+(Math.random()-.5)*D;B.p[j+2]=cz+(Math.random()-.5)*D}B.p[j]=w(B.p[j]+dt*(.5+.4*Math.sin(k)),cx);B.p[j+1]=w(B.p[j+1]-dt*(.5+k%7*.09),cy);B.p[j+2]=w(B.p[j+2]+dt*.3*Math.cos(k*1.7),cz)}init=true;B.a.needsUpdate=true};
  return g}
