/* =================== GOLF: first person on the real course. World units are yards. =================== */
const CLUBS=[['D','Driver',200,12,.12],['3W','3 wood',185,13,.10],['5H','5 hybrid',170,16,.07],['5i','5 iron',157,15,.06],['6i','6 iron',147,17,.055],['7i','7 iron',137,19,.05],['8i','8 iron',127,21,.04],['9i','9 iron',116,24,.035],['PW','Pitching wedge',105,27,.03],['GW','Gap wedge',90,30,.02],['SW','Sand wedge',75,34,.015]];
const SHAPES={straight:{n:'Straight',curve:0,carry:1,launch:0,roll:1,wind:1},draw:{n:'Draw',curve:-.055,carry:1.02,launch:-1,roll:1.3,wind:1},fade:{n:'Fade',curve:.05,carry:.97,launch:1,roll:.75,wind:1},high:{n:'High',curve:0,carry:.97,launch:5,roll:.6,wind:1.3},low:{n:'Low knockdown',curve:0,carry:.9,launch:-5,roll:1.5,wind:.5},punch:{n:'Punch out',curve:0,carry:.55,launch:-8,roll:2.5,wind:.4},chip:{n:'Chip and run',curve:0,carry:1,launch:-12,roll:1,wind:.2},pitch:{n:'Pitch',curve:0,carry:1,launch:2,roll:1,wind:.6},splash:{n:'Bunker splash',curve:0,carry:1,launch:8,roll:1,wind:.4}};
const FULL=['straight','draw','fade','high','low','punch'];
const ALL=[0,1,2,3,4,5,6,7,8,9,10];
const LIE={tee:{f:1,c:ALL},fairway:{f:1,c:ALL.slice(1)},fringe:{f:1,c:ALL.slice(1)},green:{f:1,c:ALL.slice(1)},rough:{f:.92,c:ALL.slice(2)},bunker:{f:.85,c:ALL.slice(3)},trees:{f:1,c:[5]}};
const hand=()=>P.hand==='L'?-1:1;
const firm=()=>[.6,1,1.5][golf.ground];
const fric=()=>[.7,.6,.5][golf.ground];
const carryOf=i=>CLUBS[i][2]*drv()/200;
const sig=()=>({lat:[.085,.06,.035][P.sk],dist:[.07,.05,.03][P.sk]});
function windVec(){const H=golf.H,l=dist(H.pin,H.tee)||1,ax=[(H.pin[0]-H.tee[0])/l,(H.pin[1]-H.tee[1])/l],R=[-ax[1],ax[0]];return{into:[-ax[0],-ax[1]],help:ax,ltr:R,rtl:[-R[0],-R[1]]}[golf.wind.dir]}
/* elevation: about one yard of carry per yard of drop */
function lift(b,d,C){const H=golf.H;return C<25?0:clamp(H.h(b[0],b[1])-H.h(b[0]+d[0]*C,b[1]+d[1]*C),-.3*C,.3*C)*.95}
function windCurve(d,C0,S,b){const W=windVec(),m=golf.wind.mph*S.wind,R=[-d[1],d[0]],comp=(W[0]*d[0]+W[1]*d[1])*m,cross=(W[0]*R[0]+W[1]*R[1])*m;
  const C=Math.max(1,(C0+(b?lift(b,d,C0):0))*(1+(comp>0?.006:.011)*comp)),curve=S.curve*hand()*C,drift=cross*.4*C/100;return{C,curve,drift,off:curve+drift}}
function fly(H,Pos,o,e){
  const S=SHAPES[o.shape],d=o.dir,R=[-d[1],d[0]],wc=windCurve(d,o.carry*(1+e.dist),S,Pos),C=wc.C,off=wc.off+e.lat*C;
  const y0=H.h(Pos[0],Pos[1])+.2,land=[Pos[0]+d[0]*C+R[0]*off,Pos[1]+d[1]*C+R[1]*off],yL=H.h(land[0],land[1]);
  const L=CLUBS[o.club][3]+S.launch,apex=C*(.09+L/250)*(o.shape==='chip'?.35:1);
  const pts=[],N=Math.max(14,Math.round(C/3));let hit=null;
  for(let i=0;i<=N;i++){const s=i/N,cs=wc.curve*s*s+wc.drift*s**1.5+e.lat*C*s,x=Pos[0]+d[0]*C*s+R[0]*cs,z=Pos[1]+d[1]*C*s+R[1]*cs,y=lerp(y0,yL,s)+apex*Math.sin(Math.PI*s**1.3);
    pts.push([x,y,z]);if(i>1&&i<N&&treeHit(H,x,z,y-H.h(x,z),o.shape==='punch'||o.shape==='chip')){hit=[x,z];break}}
  let end,s0,rollPts=[];
  if(hit){end=[hit[0]-d[0]*2+(Math.random()-.5)*2,hit[1]-d[1]*2];pts.push([end[0],H.h(end[0],end[1])+.2,end[1]]);s0=surf(H,end[0],end[1])}
  else{s0=surf(H,land[0],land[1]);end=land.slice();
    if(s0!=='water'&&s0!=='oob'&&s0!=='bunker'){const a=pts[pts.length-2]||[Pos[0],0,Pos[1]];let tx=land[0]-a[0],tz=land[1]-a[2];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;
      let r=C*o.roll*(o.fixed?1:(RS[s0]??.3)*firm()),slow=false;
      for(let s=0;s<r;s+=.5){const x=end[0]+tx*.5,z=end[1]+tz*.5,sf=surf(H,x,z);end=[x,z];rollPts.push([x,H.h(x,z)+.2,z]);
        if(sf==='bunker'||sf==='water'||sf==='oob')break;if(!slow&&(sf==='rough'||sf==='trees')){slow=true;r=s+(r-s)*.35}}
      s0=surf(H,end[0],end[1])}}
  return{pts,rollPts,land,end,surf:s0,tree:!!hit,C,off}}
function strokesFrom(H,p,s,from){const d=dist(p,H.pin);
  switch(s){case'green':return d<.6?1:1+Math.min(1,d/14)*.95+(d>20?.2:0);case'fringe':return 1.9+d/120;case'water':return 3.35+d/130;case'oob':return 4.05+dist(from,H.pin)/130;
    case'bunker':return 2.45+d/130;case'trees':return 2.9+d/130;case'rough':return 2.35+d/130;default:return 2.05+d/130}}
function evalShot(H,b,o,sg){
  const nom=fly(H,b,o,{lat:0,dist:0}),S=SHAPES[o.shape],d=o.dir,R=[-d[1],d[0]],wc=windCurve(d,o.carry,S,b);let tot=0;
  for(const[g1,g2]of MC){const ed=g1*sg.dist,C=wc.C*(1+ed),off=wc.off*(1+ed)+g2*sg.lat*C,land=[b[0]+d[0]*C+R[0]*off,b[1]+d[1]*C+R[1]*off];let s=surf(H,land[0],land[1]),fin=land;
    if(s!=='water'&&s!=='oob'&&s!=='bunker'){const r=C*o.roll*(RS[s]??.3)*firm();fin=[land[0]+d[0]*r,land[1]+d[1]*r];s=surf(H,fin[0],fin[1])}
    tot+=strokesFrom(H,fin,s,b)}
  return{cost:1+tot/MC.length+(nom.tree?.9:0),nom}}
function fullRec(){
  const b=golf.ball,H=golf.H,lie=golf.lie,LI=LIE[lie]||LIE.rough,pin=H.pin,dP=dist(b,pin),a0=Math.atan2(pin[0]-b[0],pin[1]-b[1]),sg=sig();
  let clubs=golf.clubO==='auto'?LI.c:[+golf.clubO];
  let shapes=lie==='trees'?['punch']:[['straight'],['straight','draw','fade'],['straight','draw','fade','high','low']][P.sk].slice();
  if(golf.wind.mph>=12&&golf.wind.dir==='into'&&lie!=='trees'&&!shapes.includes('low'))shapes.push('low');
  if(golf.shapeO!=='auto')shapes=[golf.shapeO];
  const span=lie==='trees'?80:36,st=lie==='trees'?10:3,angs=[];for(let a=-span;a<=span;a+=st)angs.push(a*D2R);
  let best=null;
  for(const c of clubs){const full=carryOf(c)*LI.f;
    for(const sh of shapes){const S=SHAPES[sh],fc=full*S.carry,cs=[fc];
      if(sh==='straight'){const need=(dP-lift(b,[Math.sin(a0),Math.cos(a0)],dP))/(1+CLUBS[c][4]*.6);if(need<fc*.97&&need>fc*.45)cs.push(need)}
      for(const C of cs){if(C>dP+45&&cs.length>1)continue;
        for(const a of(C<fc*.97?[0]:angs)){const o={type:'full',club:c,shape:sh,dir:[Math.sin(a0+a),Math.cos(a0+a)],carry:C,roll:CLUBS[c][4]*S.roll,power:C/fc};
          const ev=evalShot(H,b,o,sg),cost=ev.cost+(sh==='straight'?0:[.2,.08,.04][P.sk])+Math.abs(a)*.02;
          if(!best||cost<best.cost)best={...o,cost,path:ev.nom}}}}}
  return best}
function targetRec(T){
  const b=golf.ball,H=golf.H,LI=LIE[golf.lie]||LIE.rough,d=dist(b,T),sh=golf.shapeO==='auto'?'straight':golf.shapeO,S=SHAPES[sh];
  let dir=[(T[0]-b[0])/d,(T[1]-b[1])/d];const wf=windCurve(dir,100,S).C/100;
  const clubs=(golf.clubO==='auto'?LI.c:[+golf.clubO]).slice().sort((x,y)=>carryOf(x)-carryOf(y));
  const up=lift(b,dir,d),need=c=>(d-up)/(1+CLUBS[c][4]*S.roll*.8)/wf;
  let c=clubs.find(c=>carryOf(c)*LI.f*S.carry>=need(c)*.97);const far=c===undefined;if(far)c=clubs[clubs.length-1];
  const fc=carryOf(c)*LI.f*S.carry,C=Math.min(need(c),fc),wc=windCurve(dir,C,S,b);
  const a=Math.atan2(dir[0],dir[1])+Math.atan2(wc.off,wc.C);dir=[Math.sin(a),Math.cos(a)];
  const o={type:'full',club:c,shape:sh,dir,carry:C,roll:CLUBS[c][4]*S.roll,power:C/fc,far};o.path=fly(H,b,o,{lat:0,dist:0});return o}
function shortRec(){
  const b=golf.ball,H=golf.H,dP=dist(b,H.pin),d=[(H.pin[0]-b[0])/dP,(H.pin[1]-b[1])/dP];let shape,club,carry,roll;
  if(golf.lie==='bunker'){shape='splash';club=10;roll=.3;carry=dP/(1+roll)}
  else{let e=0,clear=true;while(e<dP&&surf(H,b[0]+d[0]*e,b[1]+d[1]*e)!=='green'){if(!['fairway','fringe','tee'].includes(surf(H,b[0]+d[0]*e,b[1]+d[1]*e)))clear=false;e+=.5}
    if(e<10&&clear&&dP-e>6){shape='chip';club=6;carry=e+2;roll=(dP-carry)/carry}
    else{shape='pitch';club=dP>28?9:10;roll=.15;carry=dP/(1+roll)}}
  const o={type:'short',club,shape,dir:d,carry,roll,fixed:true,power:clamp(carry/carryOf(club),.12,1)};o.path=fly(H,b,o,{lat:0,dist:0});return o}
function puttSim(H,Pos,ang,v0){
  const F=fric(),cup=H.pin;let x=Pos[0],z=Pos[1],vx=Math.sin(ang)*v0,vz=Math.cos(ang)*v0,minD=1e9,holed=false,fk=1;const pts=[[x,z]];
  for(let k=0;k<1500;k++){const e=.05,gx=(H.h(x+e,z)-H.h(x-e,z))/(2*e),gz=(H.h(x,z+e)-H.h(x,z-e))/(2*e),sp=Math.hypot(vx,vz);
    if(k%10===0){const s=surf(H,x,z);fk=s==='green'?1:s==='fringe'?2:4}
    if(sp<.03&&Math.hypot(gx,gz)*10.73<F*fk)break;
    const ax=-10.73*gx-(sp>1e-4?F*fk*vx/sp:0),az=-10.73*gz-(sp>1e-4?F*fk*vz/sp:0),nx=vx+ax*.02,nz=vz+az*.02;
    if(nx*vx+nz*vz<0&&sp<.3){vx=0;vz=0}else{vx=nx;vz=nz}
    x+=vx*.02;z+=vz*.02;const dc=Math.hypot(x-cup[0],z-cup[1]);minD=Math.min(minD,dc);
    if(dc<.065&&sp<1.5){holed=true;pts.push([cup[0],cup[1]]);break}
    if(k%3===0)pts.push([x,z])}
  return{pts,end:[x,z],holed,minD}}
function puttRec(){
  const b=golf.ball,H=golf.H,dx=H.pin[0]-b[0],dz=H.pin[1]-b[1],d=Math.hypot(dx,dz),a0=Math.atan2(dx,dz),F=fric(),vb=Math.sqrt(2*F*(d+.4));let best=null;
  for(let ai=-30;ai<=30;ai++)for(let f=.85;f<1.46;f+=.05){const a=a0+ai*.4*D2R,r=puttSim(H,b,a,vb*f),sc=r.holed?Math.abs(f-1.05)+Math.abs(ai)*.001:5+r.minD;if(!best||sc<best.sc)best={sc,a,v0:vb*f,r}}
  const off=wrap(best.a-a0),inch=Math.round(Math.abs(Math.tan(off)*d*36));
  return{type:'putt',club:-1,shape:'putt',a:best.a,v0:best.v0,read:best.r,d,inch,side:off>0?'left':'right',ft:Math.round(best.v0*best.v0/(2*F)*3),power:clamp(best.v0/Math.sqrt(2*F*30),.12,1)}}
function recommend(){const b=golf.ball,H=golf.H,lie=golf.lie,dP=dist(b,H.pin);
  if(lie==='green'||(lie==='fringe'&&dP<12))return puttRec();
  if(golf.custom)return targetRec(golf.custom);
  if(dP<=45&&lie!=='tee'&&golf.clubO==='auto'&&golf.shapeO==='auto')return shortRec();
  return fullRec()||targetRec(H.pin)}
function howTo(r){
  if(r.type==='putt')return[r.inch<2?'Aim straight at the middle of the cup.':`Aim at a spot ${r.inch} in ${r.side} of the cup. It breaks back toward the hole.`,`Roll it at the pace of a ${r.ft} ft putt on flat ground.`,'Eyes over the ball, rock your shoulders, keep the putter face square through the stroke.'];
  const L=P.hand==='L'?'right':'left',Rt=P.hand==='L'?'left':'right',pct=Math.round(r.power*100),off=Math.abs(Math.round(r.path.off)),aim=r.path.off>0?'left':'right';
  const pos=r.club===0?'teed up, off the inside of your front heel':r.club<=2?'a ball forward of center':r.club>=8?'in the middle of your stance':'just forward of center';
  const sw=pct<96?`Make about a ${pct}% swing. Shorter backswing, same smooth tempo.`:'Full, smooth swing. Finish with your chest facing the target.';
  const wind=off>=3?`Aim ${off} yd ${aim} of the landing spot. The ${r.shape==='straight'?'wind':'curve'} brings it back.`:'Aim straight at the landing spot.';
  switch(r.shape){
    case'draw':return[`Aim your feet and body ${off} yd ${Rt} of the landing spot.`,`Point the clubface at the landing spot, a little closed to your feet.`,`Swing along your feet line. It starts ${Rt} and curves back ${L}.`];
    case'fade':return[`Aim your feet and body ${off} yd ${L} of the landing spot.`,`Point the clubface at the landing spot, a little open to your feet.`,`Swing along your feet line. It starts ${L} and drifts back ${Rt}.`];
    case'high':return['Play the ball one ball forward of normal.','Stay back a touch longer and finish with your hands high.',wind];
    case'low':return['Play the ball one ball back and grip down an inch.','Three quarter backswing and a short, low finish.',wind+' It stays under the wind and runs out.'];
    case'punch':return['Ball back in your stance, hands ahead of it.','Half backswing, firm wrists, short finish. Keep it under the branches.','The goal is getting back to the fairway, not distance.'];
    case'chip':return['Narrow stance, weight on your front foot, ball back.','Rock your shoulders like a putt and keep your wrists quiet.',`Land it about ${Math.round(r.carry)} yd ahead and let it roll the rest.`];
    case'pitch':return['Feet a little closer together, ball in the middle.',`About a ${pct}% swing, then turn through to face the target.`,`Carry it ${Math.round(r.carry)} yd. It should stop within a few steps.`];
    case'splash':return['Open the clubface first, then take your grip. Wiggle your feet into the sand.','Hit the sand about 2 inches behind the ball.','Swing all the way through. The sand carries the ball out.'];
    default:return[`Ball ${pos}. Feet, hips and shoulders parallel to your aim line.`,wind,sw]}}
/* ---------- course ---------- */
const NAMES={tee:'Tee box',fairway:'Fairway',rough:'Rough',bunker:'Bunker',green:'Green',fringe:'Fringe',trees:'Under the trees',water:'Water',oob:'Out of bounds'},RS={fairway:1,tee:1,fringe:.7,green:.85,rough:.3,trees:.1},CL=['rough','fairway','green','fringe','bunker','water','tee'];
const golf={V:null,H:null,hi:0,tee:null,strokes:0,scores:[],wind:{mph:6,dir:'into'},ground:1,easy:P.sk===0,clubO:'auto',shapeO:'auto',aim:0,rec:null,anim:null,sw:null,done:false,phase:'idle',walk:null,zoom:false,cam:{p:new THREE.Vector3(),t:new THREE.Vector3(),f:58}};
function rasterCourse(V){const N=V.near,x0=Math.floor(N.x0),z0=Math.floor(N.z0),nx=Math.ceil((N.nx-1)*N.d),nz=Math.ceil((N.nz-1)*N.d),C=new Uint8Array(nx*nz);
  const each=(poly,fn)=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const p of poly){a=Math.min(a,p[0]);b=Math.max(b,p[0]);c=Math.min(c,p[1]);d=Math.max(d,p[1])}
    /* scanline fill */
    for(let j=Math.max(0,Math.floor(c-z0));j<Math.min(nz,Math.ceil(d-z0)+1);j++){const y=z0+j+.5,xs=[];for(let i=0,k=poly.length-1;i<poly.length;k=i++){const p=poly[i],q=poly[k];if((p[1]>y)!==(q[1]>y))xs.push((q[0]-p[0])*(y-p[1])/(q[1]-p[1])+p[0])}xs.sort((u,v)=>u-v);for(let s=0;s+1<xs.length;s+=2)for(let i=Math.max(0,Math.ceil(xs[s]-x0-.5));i<=Math.min(nx-1,Math.floor(xs[s+1]-x0-.5));i++)fn(j*nx+i,i,j)}};
  V.fairway.forEach(p=>each(p,k=>C[k]=1));V.tee.forEach(p=>each(p,k=>C[k]=6));const gm=new Map();V.green.forEach(p=>each(p,(k,i,j)=>gm.set(k,[i,j])));
  for(const[i,j]of gm.values())for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++){const ii=i+a,jj=j+b,k=jj*nx+ii;if(a*a+b*b>10||ii<0||jj<0||ii>=nx||jj>=nz||gm.has(k))continue;C[k]=3}
  for(const k of gm.keys())C[k]=2;V.bunker.forEach(p=>each(p,k=>C[k]=4));V.water.forEach(w=>each(w.p,k=>C[k]=5));
  /* paving: plays as rough, but no grass grows on it */
  const pave=(L,w)=>{for(const p of L)for(let n=1;n<p.length;n++){const a=p[n-1],b=p[n],l=dist(a,b);for(let s=0;s<=l;s+=.6)for(let v=-w;v<=w;v++)for(let u=-w;u<=w;u++){const i=Math.floor(lerp(a[0],b[0],s/l||0)+u-x0),j=Math.floor(lerp(a[1],b[1],s/l||0)+v-z0),k=j*nx+i;if(i>=0&&j>=0&&i<nx&&j<nz&&!C[k])C[k]=7}}};pave(V.path,1);pave(V.road,3);
  const q=5,mx=Math.ceil(nx/q),mz=Math.ceil(nz/q),B=new Uint8Array(mx*mz),r=4,cell=(i,j)=>{for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){const ii=i+a,jj=j+b;if(ii>=0&&jj>=0&&ii<mx&&jj<mz)B[jj*mx+ii]=1}};
  for(const p of V.bound){let lx=-1,lz=-1;each(p,(k,i,j)=>{const a=i/q|0,b=j/q|0;if(a!==lx||b!==lz){lx=a;lz=b;if(!B[b*mx+a]||i%q===0)cell(a,b)}})}
  return{x0,z0,nx,nz,C,inb:(x,z)=>{const i=(x-x0)/q|0,j=(z-z0)/q|0;return i>=0&&j>=0&&i<mx&&j<mz&&B[j*mx+i]===1}}}
function surfRaw(H,x,z){const R=golf.R,i=Math.floor(x-R.x0),j=Math.floor(z-R.z0);return i<0||j<0||i>=R.nx||j>=R.nz?'rough':CL[R.C[j*R.nx+i]]||'rough'}
const paved=(x,z)=>{const R=golf.R,i=Math.floor(x-R.x0),j=Math.floor(z-R.z0);return i>=0&&j>=0&&i<R.nx&&j<R.nz&&R.C[j*R.nx+i]===7};
function surf(H,x,z){const c=surfRaw(H,x,z);if(c==='green'&&H&&(x-H.pin[0])**2+(z-H.pin[1])**2>2500)return'fringe';if(c!=='rough')return c;const V=golf.V;if(V.sea!=null&&V.h0(x,z)<V.sea+.12)return'water';if(!golf.R.inb(x,z))return'oob';return canopy(x,z)>0?'trees':c}
/* crown heights on a 1 yd grid, filled per tile when first asked for */
const canT=new Map();function canopy(x,z){const T=64,i=Math.floor(x/T),j=Math.floor(z/T),k=i*100003+j;let a=canT.get(k);if(!a){a=new Uint8Array(T*T);for(const t of golf.forest.userData.around((i+.5)*T,(j+.5)*T,T*.71+9)){const r=t[3]*t[4]*.36,cx=t[0]-i*T,cz=t[2]-j*T;for(let v=Math.max(0,Math.floor(cz-r));v<Math.min(T,cz+r);v++)for(let u=Math.max(0,Math.floor(cx-r));u<Math.min(T,cx+r);u++)if((u+.5-cx)**2+(v+.5-cz)**2<r*r)a[v*T+u]=Math.max(a[v*T+u],Math.min(255,t[3]*6))}canT.set(k,a)}return a[Math.floor(z-j*T)*T+Math.floor(x-i*T)]/6}
function treeHit(H,x,z,ht,low){if(ht>38)return false;const c=canopy(x,z);if(!c||ht>c)return false;return low||ht<c*.2?!!golf.forest.userData.hit(x,z,.6):true}

/* cut grass from above: thousands of short strokes, wrapped so it tiles */
let bladeT=null;const bladeTex=()=>{if(bladeT)return bladeT;const N=512,[c,g]=cnv(N,N),r=rng(21);g.fillStyle='#555';g.fillRect(0,0,N,N);g.lineCap='round';for(let i=0;i<9000;i++){const x=r()*N,y=r()*N,a=r()*6.28,l=9+r()*17,v=40+i/9000*120+r()*75|0;g.strokeStyle=`rgb(${v},${v},${v})`;g.lineWidth=1.1+r()*1.5;const dx=Math.cos(a)*l,dy=Math.sin(a)*l,b=(r()-.5)*8;for(const ox of[-N,0,N])for(const oy of[-N,0,N]){if(x+ox<-30||x+ox>N+30||y+oy<-30||y+oy>N+30)continue;g.beginPath();g.moveTo(x+ox,y+oy);g.quadraticCurveTo(x+ox+dx/2-dy/l*b,y+oy+dy/2+dx/l*b,x+ox+dx,y+oy+dy);g.stroke()}}
  bladeT=new THREE.CanvasTexture(c);bladeT.wrapS=bladeT.wrapT=THREE.RepeatWrapping;bladeT.anisotropy=ANI;bladeT.keep=true;return bladeT};
const GRASS_HEAD=`uniform sampler2D uMA,uMB;uniform vec4 uMG;
`,GRASS_FHEAD=`uniform sampler2D uCol,uColF,uFoN,uBl;uniform vec4 uCG,uFCG,uFGn;uniform vec2 uMow;uniform float uSea,uMarsh,uFar;
#define H2(c) fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453)
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H2(i),H2(i+vec2(1,0)),f.x),mix(H2(i+vec2(0,1)),H2(i+vec2(1,1)),f.x),f.y);}
vec3 lin(vec3 c){return c*c*(c*.3+.7);}
`,GRASS_FRAG=`
vec4 mA=texture2D(uMA,(P-uMG.xy)*uMG.zw),mB=texture2D(uMB,(P-uMG.xy)*uMG.zw);float nw=innerW(P);
float n0=texture2D(uDet,P/.55).r,n1=texture2D(uDet,P/2.1).r,n2=texture2D(uDet,P/9.).g,n3=texture2D(uDet,P/47.).g,n4=texture2D(uDet,P/240.).r,fw=length(fwidth(P)),nr=1.-smoothstep(12.,60.,dist),e=(n1-.5)*.16;
/* two scales of blades crossing each other */
float bl=mix(.5,texture2D(uDet,P*vec2(1.9,.7)/1.1).r*.55+texture2D(uDet,P.yx*vec2(2.3,.8)/.8).r*.45,nr);
float fa=smoothstep(.42,.58,mA.r+e),gr=smoothstep(.44,.56,mA.g+e*.35),bu=smoothstep(.42,.58,mA.b+e*.7),te=smoothstep(.44,.56,mB.r+e*.4),pa=smoothstep(.4,.6,mB.g+e*.3),fo=texture2D(uFoN,(P-uFGn.xy)*uFGn.zw).r*nw;
fa*=(1.-gr);te*=1.-gr;
vec3 ph=lin(texture2D(uColF,(P-uFCG.xy)*uFCG.zw).rgb),pn=lin(texture2D(uCol,(P-uCG.xy)*uCG.zw).rgb);ph=mix(ph,pn,nw);
/* rough takes its patchiness from the aerial photo */
float pl=dot(ph,vec3(.3,.55,.15));vec3 rg=mix(vec3(.072,.118,.026),vec3(.13,.135,.045),smoothstep(.35,.8,n3*.6+n4*.55));rg=mix(rg,ph*vec3(1.05,1.05,.8)*(.09/max(.04,pl)),.33);rg*=.62+.85*bl;rg*=.86+.3*n2;
vec3 c=rg;dg+=(G1(P,.7)*.022+G1(P,2.1)*.05)*nr;
/* pine straw and leaf litter under trees */
float lt=smoothstep(.2,.8,fo+(n2-.5)*.5);c=mix(c,mix(vec3(.07,.05,.028),vec3(.045,.06,.022),n3)*(.6+.8*n0),lt*.75);
#ifdef MARSH
float ma=smoothstep(uMarsh+.35,uMarsh-.1,vW.y+(n2-.5)*.4);c=mix(c,mix(vec3(.2,.15,.07),vec3(.11,.105,.04),n3)*(.55+.9*bl),ma*(1.-fa)*(1.-gr)*(1.-te));dg+=ma*G1(P,2.1)*.12*nr;
#endif
/* fairway: light and dark mowing bands along the hole */
float mw=smoothstep(-.12,.12,sin(dot(P,uMow)*.52+(n3-.5)*.5)),mx=smoothstep(-.1,.1,sin(dot(P,vec2(-uMow.y,uMow.x))*1.3)),my=smoothstep(-.1,.1,sin(dot(P,uMow)*1.3));
vec3 fc=vec3(.07,.142,.027)*mix(.86,1.12,mw)*(.8+.4*bl)*(.93+.14*n2)*(.92+.18*n4);
c=mix(c,fc,fa);dg=mix(dg,G1(P,.7)*.007*nr,fa);
float ap=smoothstep(.14,.4,mA.g)*(1.-gr);c=mix(c,vec3(.066,.138,.029)*(.82+.36*bl),ap*.8);dg=mix(dg,G1(P,.7)*.007*nr,ap);
c=mix(c,vec3(.074,.158,.034)*mix(.9,1.08,mx)*(.86+.28*bl),te);dg=mix(dg,G1(P,.7)*.006*nr,te);
/* green: tight checkerboard cut */
vec3 gc=vec3(.092,.176,.036)*mix(.95,1.05,mx)*mix(.95,1.05,my)*(.92+.16*n0*nr+.04)*(.96+.08*n2);c=mix(c,gc,gr);dg=mix(dg,G1(P,.55)*.0016*nr,gr);rgh=mix(rgh,.82,gr);
/* single blades, only where you stand */
float hf=1.-smoothstep(4.,18.,dist);if(hf>0.){float s1=texture2D(uBl,P/.62).r,s2=texture2D(uBl,mat2(.8,.6,-.6,.8)*P/1.07).r,bb=mix(s1,s2,smoothstep(.35,.65,n1));c*=mix(1.,.42+1.15*bb,hf*mix(1.,.4,gr));}
/* path */
c=mix(c,vec3(.27,.255,.235)*(.85+.3*n0)*(.9+.2*n2),pa*(1.-gr)*(1.-bu));dg=mix(dg,G1(P,.55)*.004*nr,pa);
/* sand: raked lines, damp lip */
float lip=smoothstep(.5,.78,mA.b);vec3 sd=vec3(.58,.48,.31)*(.88+.18*n0+.08*n2);sd=mix(sd*vec3(.62,.56,.48),sd,lip);c=mix(c,sd,bu);dg=mix(dg,vec2(.8,.6)*cos(dot(P,vec2(.8,.6))*42.+n2*9.+n1*2.)*.26*(1.-smoothstep(.02,.07,fw))+G1(P,2.1)*.05*nr,bu);
/* shore: cliffs, beach, wet rock */
float ny=1./sqrt(1.+dot(sg,sg));
#ifdef SEA
float ab=vW.y-uSea,cl=smoothstep(.86,.72,ny+(n2-.5)*.2)*smoothstep(14.,4.,ab)*(1.-gr)*(1.-te)*(1.-fa),bc=smoothstep(3.2,1.8,ab+(n2-.5)*1.4)*(1.-cl)*(1.-gr)*(1.-te)*(1.-fa);
vec3 rc=mix(vec3(.1,.088,.07),vec3(.31,.27,.21),vn(vec2(dot(P,vec2(.6,.8)),vW.y*1.7)/1.6))*(.65+.7*n1);c=mix(c,rc,cl);dg+=(G1(P,2.1)*.16+G2(P,9.)*.4)*cl;vec3 bs=mix(vec3(.26,.215,.15),vec3(.6,.53,.41),smoothstep(.09,.24,pl))*(.88+.2*n0);c=mix(c,bs,bc*step(uSea,vW.y+9.));c*=mix(.5,1.,smoothstep(.1,1.1,ab+(n2-.5)*.6));
#endif
#ifndef SEA
float cl=smoothstep(.72,.6,ny)*(1.-bu);c=mix(c,vec3(.12,.1,.07)*(.7+.6*n1),cl);
#endif
/* beyond the real trees the aerial photo takes over */
float ff=max(smoothstep(uFar*.72,uFar*.98,dist)*smoothstep(.1,.5,fo),1.-nw);if(ff>0.){vec3 fcx=ph*vec3(.8,.86,.7)*(.7+.75*mix(n2,vn(P/max(4.,fw*2.)),.6));c=mix(c,fcx,ff*.92);dg*=1.-ff;}
diffuseColor.rgb=c;`;
function courseMasks(V){const N=V.near,W=N.nx*N.d,L=N.nz*N.d,k=Math.min(4,MAXT/Math.max(W,L)),w=Math.round(W*k),h=Math.round(L*k),ox=N.x0-N.d/2,oz=N.z0-N.d/2;
  const mk=()=>{const[c,g]=cnv(w,h);g.fillStyle='#000';g.fillRect(0,0,w,h);g.setTransform(w/W,0,0,h/L,-ox*w/W,-oz*h/L);g.globalCompositeOperation='lighter';g.lineJoin=g.lineCap='round';return[c,g]},sm=p=>chaikin(p,p.length<60?2:1);
  const fill=(g,ps,col)=>{g.fillStyle=col;for(const p of ps){path(g,sm(p),true);g.fill()}};const[a,ga]=mk(),[b,gb]=mk();
  fill(ga,V.fairway,'#f00');fill(ga,V.green,'#0f0');ga.strokeStyle='rgba(0,255,0,.32)';ga.lineWidth=5;for(const p of V.green){path(ga,sm(p),true);ga.stroke()}fill(ga,V.bunker,'#00f');
  fill(gb,V.tee,'#f00');gb.strokeStyle='#0f0';gb.lineWidth=2.3;for(const p of V.path){path(gb,p);gb.stroke()}gb.lineWidth=7;for(const p of V.road){path(gb,p);gb.stroke()}
  const tx=c=>{const t=new THREE.CanvasTexture(c);t.flipY=false;t.encoding=THREE.LinearEncoding;t.anisotropy=ANI;return t};return{a:tx(a),b:tx(b),g:new THREE.Vector4(ox,oz,1/W,1/L)}}
/* shape the measured ground a little: bunkers keep a lip, tees are level */
function shapeGround(V){if(V.shaped)return;V.shaped=true;for(const h of V.holes)for(const t of V.tees){const c=teeOf(V,h,t);if(V.tee.some(p=>pip(p,c[0],c[1])))continue;const a=polyRun(h.path).at(5),q=(u,v)=>[c[0]+a.tx*u+a.tz*v,c[1]+a.tz*u-a.tx*v];V.tee.push([q(-5,-4),q(5,-4),q(5,4),q(-5,4)])}const N=V.near;for(const p of V.bunker){let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const q of p){a=Math.min(a,q[0]);b=Math.max(b,q[0]);c=Math.min(c,q[1]);d=Math.max(d,q[1])}
    for(let j=Math.max(0,Math.floor((c-N.z0)/N.d));j<=Math.min(N.nz-1,Math.ceil((d-N.z0)/N.d));j++)for(let i=Math.max(0,Math.floor((a-N.x0)/N.d));i<=Math.min(N.nx-1,Math.ceil((b-N.x0)/N.d));i++)if(pip(p,N.x0+i*N.d,N.z0+j*N.d))N.a[j*N.nx+i]-=.42}
  for(const p of V.tee){let s=0,n=0;const L=[];let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const q of p){a=Math.min(a,q[0]);b=Math.max(b,q[0]);c=Math.min(c,q[1]);d=Math.max(d,q[1])}
    for(let j=Math.max(0,Math.floor((c-N.z0)/N.d));j<=Math.min(N.nz-1,Math.ceil((d-N.z0)/N.d));j++)for(let i=Math.max(0,Math.floor((a-N.x0)/N.d));i<=Math.min(N.nx-1,Math.ceil((b-N.x0)/N.d));i++)if(pip(p,N.x0+i*N.d,N.z0+j*N.d)){const k=j*N.nx+i;s+=N.a[k];n++;L.push(k)}for(const k of L)N.a[k]=lerp(N.a[k],s/n,.8)}}
function buildGolf(V){clearWorld();canT.clear();golf.tuf=golf.tufAt=golf.man=null;golf.V=V;shapeGround(V);V.h=V.h0;golf.R=rasterCourse(V);setAtmos(V.id==='pebble'?{...ATM.golf,elev:36,az:-150,dens:.0002}:{...ATM.golf,dens:.00042});
  const K=courseMasks(V),Q=quality(),far=[380,600,820][Q],near=[60,90,120][Q],ct=c=>{const t=new THREE.CanvasTexture(c);t.flipY=false;t.encoding=THREE.LinearEncoding;t.anisotropy=ANI;return t},cg=G=>gridU(G);
  const N=V.near,F=V.far;golf.ter=makeTerrain(V,{s0:.75,levels:8,rough:.93,head:GRASS_HEAD,fhead:(V.trees==='cypress'?'#define SEA\n':'')+(V.marsh!=null?'#define MARSH\n':'')+GRASS_FHEAD,frag:GRASS_FRAG,uniforms:{uMA:K.a,uMB:K.b,uMG:K.g,uCol:ct(V.color),uColF:ct(V.farcolor),uBl:bladeTex(),uFoN:byteTex(V.forest),uCG:cg(N),uFCG:cg(F),uFGn:gridU(V.forest),uMow:new THREE.Vector2(1,0),uSea:V.sea??-999,uMarsh:V.marsh??-999,uFar:far}});world.add(golf.ter);
  const peb=V.trees==='cypress';golf.forest=makeForest(V,{cell:7.2,tile:72,near,far,dens:.62,warm:!peb,pick:(x,z,y,e,r)=>{const m=nzs(NZ2,x/6+40,z/6);return peb?(m>.5||r()<.25?{k:'cypress',h:9+e*7,w:.95+r()*.35}:{k:'pine',h:15+e*11,w:.78+r()*.25}):(m>.62||r()<.12?{k:'pine',h:17+e*12,w:.7+r()*.25}:{k:'oak',h:13+e*10,w:.95+r()*.35})},clear:(x,z)=>surfRaw(null,x,z)!=='rough'||paved(x,z)||(V.sea!=null&&V.h0(x,z)<V.sea+(V.trees==='cypress'?1.2:.3))});world.add(golf.forest);
  world.add(makeBuildings(V));
  if(V.sea!=null)world.add(seaMesh(V));
  for(const w of V.water){const sh=new THREE.Shape();chaikin(w.p,1).forEach(([x,z],i)=>i?sh.lineTo(x,-z):sh.moveTo(x,-z));const wm=waterMat(0x1c2b22,.16,.93);wm.envMapIntensity=.55;const m=new THREE.Mesh(new THREE.ShapeGeometry(sh),wm);m.rotation.x=-Math.PI/2;m.position.y=w.y-.05;m.receiveShadow=true;world.add(m)}
  /* a flag on every green */
  const pg=cyl(.02,.02,2.4,6),pins=V.holes.map((h,i)=>pinOf(V,h)),pm=new THREE.InstancedMesh(pg,std(0xf5f5f5,{roughness:.35}),pins.length),fm=new THREE.InstancedMesh(new THREE.PlaneGeometry(.55,.38),std(0xe5352b,{side:THREE.DoubleSide}),pins.length);pins.forEach((p,i)=>{const y=V.h(p[0],p[1]);pm.setMatrixAt(i,mat4(p[0],y+1.2,p[1]));fm.setMatrixAt(i,mat4(p[0]+.27,y+2.2,p[1]))});pm.frustumCulled=fm.frustumCulled=false;pm.castShadow=true;golf.pins=pins;golf.flags=fm;world.add(pm,fm);
  const fg=new THREE.PlaneGeometry(.55,.38,14,5);fg.translate(.275,-.19,0);fg.userData.base=fg.attributes.position.array.slice();golf.flag=new THREE.Mesh(fg,std(0xe5352b,{roughness:.75,side:THREE.DoubleSide}));golf.flag.castShadow=true;
  const cup=golf.cup=new THREE.Mesh(new THREE.CircleGeometry(.062,24),std(0x050505));cup.rotation.x=-Math.PI/2;golf.rim=new THREE.Mesh(new THREE.RingGeometry(.058,.07,28),std(0xf2f2ee));golf.rim.rotation.x=-Math.PI/2;
  golf.mk=new THREE.Group();const tm=std(0x2a5d9e,{roughness:.35}),ts=new THREE.SphereGeometry(.09,16,10);for(const s of[-1,1]){const m=new THREE.Mesh(ts,tm);m.castShadow=true;golf.mk.add(m)}
  golf.ballM=new THREE.Mesh(new THREE.SphereGeometry(.2,24,16),std(0xf7f7f3,{roughness:.28,emissive:lc(0x202020)}));golf.ballM.castShadow=true;golf.recG=new THREE.Group();golf.lab=new THREE.Group();
  const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(900),3));tg.setDrawRange(0,0);golf.trace=new THREE.Line(tg,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.85,fog:false,toneMapped:false}));golf.trace.frustumCulled=false;
  world.add(golf.flag,cup,golf.rim,golf.mk,golf.ballM,golf.recG,golf.lab,golf.trace)}
/* ocean and river: depth from the terrain drives colour and surf */
function seaMesh(V){const oc=V.id==='pebble',m=waterMat(oc?0x0c3543:0x1b241c,oc?1500:4000,1);m.roughness=oc?.13:.1;m.envMapIntensity=oc?.8:.6;const U={uHN:null};const T=golf.ter.userData.uni,tm={value:0};golf.seaT=tm;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uHN:T.uHN,uHF:T.uHF,uSN:T.uSN,uSF:T.uSF,uNG:T.uNG,uFG:T.uFG,uNB:T.uNB,uND:T.uND,uFD:T.uFD,uDet:{value:detTex},uSea:{value:V.sea},uT:tm});s.vertexShader='varying vec2 vP;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvP=(modelMatrix*vec4(transformed,1.)).xz;');
    s.fragmentShader='varying vec2 vP;uniform sampler2D uDet;uniform float uSea,uT;\n'+HEIGHT_GLSL+s.fragmentShader.replace('#include <map_fragment>',`float nw=innerW(vP),de=nw>0.?uSea-bsp(uHN,uNG,uND,vP):4.;de=mix(4.,de,nw);
      ${oc?`float a=texture2D(uDet,vP/19.+vec2(uT*.012,0.)).r,b=texture2D(uDet,vP/7.-vec2(0.,uT*.03)).g,sw=.5+.5*sin(uT*.55+texture2D(uDet,vP/160.).g*12.),fm=smoothstep(2.6+sw*1.1,.2,de+(a-.5)*3.2)*smoothstep(.36,.7,b*.6+a*.5);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.17,.17),smoothstep(3.6,.8,de)*.75);float wc=smoothstep(.78,.86,texture2D(uDet,vP/43.+vec2(uT*.01)).r*.65+b*.42)*.35;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.92),clamp(fm+wc,0.,1.));`:''}`)};m.customProgramCacheKey=()=>'sea'+oc;
  const o=new THREE.Mesh(new THREE.PlaneGeometry(30000,30000),m);o.rotation.x=-Math.PI/2;o.position.y=V.sea;o.receiveShadow=true;return o}
const ctr=p=>{let x=0,z=0;for(const q of p){x+=q[0];z+=q[1]}return[x/p.length,z/p.length]};
function pinOf(V,h){const g=V.green[h.green],e=h.path[h.path.length-1];return pip(g,e[0],e[1])?e.slice():ctr(g)}
/* tee spot for the chosen tees: walk in from the back tee, then use the nearest real tee box */
function teeOf(V,h,name){const yd=h.tees[name]??h.yds,R=polyRun(h.path),a=R.at(clamp(h.mapYds-yd,0,R.L*.5)),c=[a.x,a.z];let b=null;for(const t of V.tee){const m=ctr(t),d=dist(m,c);if(d<38&&(!b||d<b[0]))b=[d,m]}return b?b[1]:c}

/* ---------- playing a hole ---------- */
function newHole(i,tee=golf.tee){const V=golf.V,h=V.holes[i];golf.tee=V.tees.includes(tee)?tee:V.tees[Math.min(1,V.tees.length-1)];const pin=pinOf(V,h),t=teeOf(V,h,golf.tee);
  golf.H={def:h,n:h.n,par:h.par,yds:h.tees[golf.tee],pin,tee:t,h:V.h,R:polyRun(h.path),green:V.green[h.green]};Object.assign(golf,{hi:i,ball:t.slice(),strokes:0,done:false,clubO:'auto',shapeO:'auto',aim:0,anim:null,sw:null,walk:null,zoom:false,phase:'aim',result:null});
  const y=V.h(pin[0],pin[1]),fl=golf.flags;golf.pins.forEach((p,k)=>{const yy=V.h(p[0],p[1]);fl.setMatrixAt(k,mat4(p[0]+.27,k===i?-999:yy+2.2,p[1]))});fl.instanceMatrix.needsUpdate=true;
  golf.flag.position.set(pin[0],y+2.38,pin[1]);golf.cup.position.set(pin[0],y+.018,pin[1]);golf.rim.position.set(pin[0],y+.02,pin[1]);setFlag();
  const a=golf.H.R.at(12),b=golf.H.R.at(60),l=Math.hypot(b.x-a.x,b.z-a.z)||1,dx=(b.x-a.x)/l,dz=(b.z-a.z)/l;golf.ter.userData.uni.uMow.value.set(-dz,dx);golf.mk.children.forEach((m,k)=>{const s=k?2.6:-2.6,x=t[0]-dz*s+dx*.6,z=t[1]+dx*s+dz*.6;m.position.set(x,V.h(x,z)+.07,z)});
  golf.forest.userData.update(t[0],t[1],1e9);golf.ballM.visible=true;golf.trace.geometry.setDrawRange(0,0);analyze(true)}
function setFlag(){if(!golf.flag||!golf.H)return;const W=golf.wind.mph?windVec():[1,0];golf.flag.rotation.y=Math.atan2(W[0],W[1])-Math.PI/2}
function analyze(snap){golf.lie=surf(golf.H,golf.ball[0],golf.ball[1]);if(golf.lie==='oob'||golf.lie==='water')golf.lie='rough';if(dist(golf.ball,golf.H.tee)<.5)golf.lie='tee';golf.aim=0;golf.cad=golf.rec=recommend();golf.phase='aim';golf.sw=null;applyAim();placeGolfer();if(golf.man)golf.man.g.visible=false;golf.trace.geometry.setDrawRange(0,0);aimCam();if(snap)snapCam();golf.on('shot')}
/* the player's version of the caddie's shot: same club and power unless changed, turned by the aim offset */
function applyAim(){const c=golf.cad,b=golf.ball,H=golf.H;let r={...c};if(c.type==='putt'){r.a=c.a-golf.aim;r.read=puttSim(H,b,r.a,r.v0)}
  else{const s=Math.sin(-golf.aim),k=Math.cos(golf.aim),d=c.dir;r.dir=[d[0]*k+d[1]*s,d[1]*k-d[0]*s];r.path=fly(H,b,r,{lat:0,dist:0})}
  golf.rec=r;drawRec()}
function setClub(d){const L=(LIE[golf.lie]||LIE.rough).c,c=golf.rec;if(c.type==='putt'||golf.phase!=='aim')return;let i=L.indexOf(c.club);i=clamp((i<0?0:i)+d,0,L.length-1);golf.clubO=String(L[i]);const a=golf.aim;golf.cad=fullRec()||golf.cad;
  /* keep pointing where the player was pointing */
  const cur=Math.atan2(c.dir[0],c.dir[1]),nw=Math.atan2(golf.cad.dir[0],golf.cad.dir[1]);golf.aim=wrap(nw-cur);applyAim();placeGolfer();if(golf.man)golf.man.g.visible=false;golf.on('shot')}
function setShape(){const L=FULL.filter(s=>s!=='punch');golf.shapeO=golf.shapeO==='auto'?L[0]:L[L.indexOf(golf.shapeO)+1]||'auto';golf.clubO='auto';golf.cad=recommend();golf.aim=0;applyAim();placeGolfer();if(golf.man)golf.man.g.visible=false;golf.on('shot')}
function drawRec(){const g=golf.recG;g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose()}});g.clear();const r=golf.rec,H=golf.H,b=golf.ball;if(!r||golf.done)return;
  if(r.type==='putt'){const pts=r.read.pts.map(([x,z])=>[x,H.h(x,z)+.02,z]);
    if(golf.easy||P.sk<2){const p=pts.map(q=>({x:q[0],y:q[1],z:q[2]})),m=lineStrip(p,.05,0xffe066,.8);if(m)g.add(m)}
    const d=[Math.sin(r.a),Math.cos(r.a)],ap=[b[0]+d[0]*r.d,b[1]+d[1]*r.d],m=new THREE.Mesh(new THREE.RingGeometry(.075,.11,28),basic(0xffe066,.95));m.material.side=THREE.DoubleSide;m.rotation.x=-Math.PI/2;m.position.set(ap[0],H.h(ap[0],ap[1])+.03,ap[1]);g.add(m,slopeGrid());return}
  const p=r.path,ln=lineStrip(p.pts.map(q=>({x:q[0],y:q[1],z:q[2]})),.07,0xffffff,.5,true);if(ln)g.add(ln);
  const L=p.land,y=H.h(L[0],L[1]),sg=sig(),ang=Math.atan2(r.dir[0],r.dir[1]),ov=new THREE.Mesh(new THREE.CircleGeometry(1,48),basic(0xffe066,.38));ov.material.depthWrite=false;ov.rotation.order='YXZ';ov.rotation.set(-Math.PI/2,ang,0);ov.scale.set(Math.max(2,sg.lat*p.C*1.3),Math.max(2,sg.dist*p.C*1.3),1);ov.position.set(L[0],y+.4,L[1]);g.add(ov);
  const pd=dist(b,H.pin),yp=H.h(...H.pin);{const s=label(`${Math.round(pd)}`,H.pin[0],yp+Math.max(3.4,pd*.035),H.pin[1],3.4,'rgba(200,48,36,.95)');world.remove(s);g.add(s)}
  if(dist(L,H.pin)<9)return;const D=dist(b,L),h=clamp(D*.05,1.4,12),pole=new THREE.Mesh(cyl(D*.0009,D*.0009,h,6),basic(0xffe066,.95));pole.position.set(L[0],y+h/2,L[1]);g.add(pole);const s=label(`${Math.round(D)} yd`,L[0],y+h*1.18,L[1],3.4,'rgba(20,30,20,.88)');world.remove(s);g.add(s)}
/* camera-facing ribbon, drawn flat for ground lines */
function lineStrip(p,w,col,op,air){if(p.length<2)return null;const n=p.length,v=new Float32Array(n*6),ix=[],c=new THREE.Vector3(golf.ball[0],golf.H.h(...golf.ball)+1.7,golf.ball[1]),t=new THREE.Vector3(),s=new THREE.Vector3(),q=new THREE.Vector3();
  for(let i=0;i<n;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(n-1,i+1)];t.set(b.x-a.x,b.y-a.y,b.z-a.z).normalize();air?(q.set(p[i].x-c.x,p[i].y-c.y,p[i].z-c.z)):q.set(0,1,0);s.crossVectors(t,q).normalize().multiplyScalar(air?w*(.25+q.length()*.012):w/2);v.set([p[i].x+s.x,p[i].y+s.y,p[i].z+s.z,p[i].x-s.x,p[i].y-s.y,p[i].z-s.z],i*6);if(i<n-1){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(v,3));g.setIndex(ix);const m=basic(col,op);m.side=THREE.DoubleSide;m.depthWrite=false;const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=2;return o}
/* little arrows on the green pointing downhill, redder where steeper */
function slopeGrid(){const H=golf.H,b=golf.ball,p=H.pin,V=golf.V,mx=(b[0]+p[0])/2,mz=(b[1]+p[1])/2,R=dist(b,p)/2+3,st=clamp(R/7,.6,2.2),v=[],c=[],g=[0,0];for(let x=mx-R;x<=mx+R;x+=st)for(let z=mz-R;z<=mz+R;z+=st){if((x-mx)**2+(z-mz)**2>R*R||surfRaw(H,x,z)!=='green')continue;V.g(x,z,g);const s=Math.hypot(g[0],g[1]);if(s<.004)continue;const l=st*clamp(s*9,.18,.62),dx=-g[0]/s,dz=-g[1]/s,col=mix([.3,.75,1],[1,.35,.2],clamp((s-.012)/.045,0,1)),y=(a,b)=>H.h(a,b)+.025,w=clamp(st*.09,.035,.13),T=(...p)=>{for(const[u,k]of p){const X=x+dx*u-dz*k,Z=z+dz*u+dx*k;v.push(X,y(X,Z),Z);c.push(...col)}},n=l*.55;T([0,-w*.4],[0,w*.4],[n,w*.4]);T([0,-w*.4],[n,w*.4],[n,-w*.4]);T([n,-w*1.7],[n,w*1.7],[l,0])}
  const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(v,3));q.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return new THREE.Mesh(q,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.8,toneMapped:false,fog:false,side:THREE.DoubleSide,depthWrite:false}))}

/* ---------- cameras: always at a golfer's eyes ---------- */
const EYE=()=>1.72*P.h/69,cw=new THREE.Vector3(),ct_=new THREE.Vector3();
function aimDir(){const r=golf.rec;return r.type==='putt'?[Math.sin(r.a),Math.cos(r.a)]:r.dir}
function aimCam(){const b=golf.ball,H=golf.H,r=golf.rec,d=aimDir(),putt=r.type==='putt',D=dist(b,H.pin),bk=putt?1.9:2.6,sd=putt?0:.28,x=b[0]-d[0]*bk-d[1]*sd,z=b[1]-d[1]*bk+d[0]*sd,y=Math.max(H.h(x,z),H.h(...b)-.6)+(putt?1.38:EYE());cw.set(x,y,z);
  const L=putt?Math.max(2.2,D*.62):Math.max(30,Math.min(D,dist(b,r.path.land))),tx=b[0]+d[0]*L,tz=b[1]+d[1]*L;ct_.set(tx,putt?H.h(tx,tz):lerp(H.h(tx,tz),y,.45)-(L>60?L*.035:L*.09),tz);golf.camF=putt?56:58}
function snapCam(){const C=golf.cam;C.p.copy(cw);C.t.copy(ct_);C.f=golf.camF;camera.up.set(0,1,0)}
/* standing over the ball: where the head is, looking down at it */
function addressCam(){const G=golf.man,b=golf.ball,H=golf.H,d=aimDir(),yb=H.h(...b);if(G){G.g.updateMatrixWorld(true);const h=G.u.bones[G.u.D.B.Head];h.getWorldPosition(cw);const f=new THREE.Vector3(b[0]-cw.x,0,b[1]-cw.z).normalize();cw.addScaledVector(f,.12);cw.y+=.1}else cw.set(b[0]-d[1]*.7,yb+EYE()*.92,b[1]+d[0]*.7);ct_.set(b[0]+d[0]*.35,yb,b[1]+d[1]*.35);golf.camF=66}
function camTick(dt){const C=golf.cam,a=golf.anim,b=golf.ball,H=golf.H;let kp=7,kt=9;
  if(golf.walk)return walkTick(dt);
  if(golf.sw||(a&&a.t<0)||(a&&a.el<.1)){if(!golf.addr){addressCam();golf.addr=[cw.clone(),ct_.clone(),golf.camF]}cw.copy(golf.addr[0]);ct_.copy(golf.addr[1]);golf.camF=golf.addr[2];kp=13;kt=13;/* your own body shows only once you are in it */if(golf.man)golf.man.g.visible=C.p.distanceTo(cw)<.4}
  else if(a){const m=golf.ballM.position,D=C.p.distanceTo(m);kt=a.putt?7:8;ct_.copy(m);if(a.putt)golf.camF=58;else{const fl=Math.hypot(m.x-C.p.x,m.z-C.p.z)||1,e=Math.atan2(m.y-C.p.y,fl)/D2R;golf.camF=clamp(Math.max(2*Math.atan(16/Math.max(D,1))/D2R,e*1.3+9),16,62);if(e>3)ct_.y=C.p.y+fl*Math.tan(e*.52*D2R)}/* ball near the top, ground along the bottom */
    /* once it is well on its way, start walking after it */
    if(a.i>a.nFly*.86||a.putt){const go=a.putt?1.7:5,q=[m.x-C.p.x,m.z-C.p.z],l=Math.hypot(...q)||1;if(l>go){const sp=a.putt?.9:clamp(l*.5,0,46),x=C.p.x+q[0]/l*sp*.25,z=C.p.z+q[1]/l*sp*.25;cw.set(x,H.h(x,z)+(a.putt?1.5:EYE()+.5),z)}kp=4}else cw.copy(C.p)}
  else if(golf.hold>0){golf.hold-=dt;cw.copy(C.p);ct_.copy(golf.ballM.position)}
  else if(golf.done){const p=H.pin,t=(golf.ct=(golf.ct||0)+dt*.12);cw.set(p[0]+Math.sin(t)*5,H.h(p[0],p[1])+1.9,p[1]+Math.cos(t)*5);ct_.set(p[0],H.h(p[0],p[1])+.9,p[1]);golf.camF=58;kp=kt=1.6}
  else{golf.addr=null;aimCam();if(golf.zoom){golf.camF=Math.max(9,Math.min(30,1500/Math.max(30,dist(b,H.pin))));ct_.set(H.pin[0],H.h(...H.pin)+1,H.pin[1]);if(golf.zoomT)ct_.copy(golf.zoomT)}
    /* long walks glide, short ones ease */
    const D=C.p.distanceTo(cw);kp=D>30?clamp(150/D,1.6,3.4):6;kt=D>30?3:9}
  C.p.lerp(cw,1-Math.exp(-dt*kp));C.t.lerp(ct_,1-Math.exp(-dt*kt));C.f+=(golf.camF-C.f)*(1-Math.exp(-dt*(a?3.5:6)));
  const fl=H.h(C.p.x,C.p.z)+(golf.rec&&golf.rec.type==='putt'?1.1:1.25);if(C.p.y<fl)C.p.y=fl;else if(!golf.sw&&!golf.done&&C.p.distanceTo(cw)>12)C.p.y=lerp(C.p.y,fl+.6,1-Math.exp(-dt*3));
  camera.position.copy(C.p);camera.lookAt(C.t);const f=camera.aspect<1&&C.f>40?C.f+10:C.f;if(Math.abs(camera.fov-f)>.01){camera.fov=f;camera.updateProjectionMatrix()}}
/* scout: walk the hole at eye level with yardages called out as you pass them */
function startWalk(){const H=golf.H,R=H.R,V=golf.V,ev=[],o=R.proj(H.tee[0],H.tee[1]).s;
  for(const p of V.bunker){const c=ctr(p),q=R.proj(c[0],c[1]);if(q.d<34&&q.s>o+40&&!ev.some(e=>e.k==='b'&&Math.abs(e.s-q.s)<22&&e.sd===(q.lat>0)))ev.push({k:'b',s:q.s,sd:q.lat>0,c,m:`Bunker ${q.lat>0?'left':'right'}, ${Math.round(q.s-o)} yd from the tee`})}
  for(const w of V.water){let b=null;for(const c of w.p){const q=R.proj(c[0],c[1]);if(q.d<30&&(!b||q.s<b.s))b={k:'w',s:q.s,m:`Water ${q.d<8?'across the hole':q.lat>0?'left':'right'}, ${Math.round(q.s-o)} yd out`}}if(b&&b.s>o+15)ev.push(b)}
  if(V.sea!=null){let n=0;for(let s=o+30;s<R.L;s+=8){const a=R.at(s),L=surf(H,a.x+a.tz*34,a.z-a.tx*34)==='water',r=surf(H,a.x-a.tz*34,a.z+a.tx*34)==='water';if(L||r){if(!n++)ev.push({k:'w',s,m:V.id==='pebble'?`The ocean comes in on the ${L?'left':'right'}`:`Water ${L?'left':'right'}`})}}}
  const g=H.green.map(q=>R.proj(q[0],q[1]).s),dep=Math.round(Math.max(...H.green.map(q=>dist(q,H.pin)))*2);ev.push({k:'g',s:R.L-55,m:`Green about ${dep} yd across. ${greenSlope()}`});ev.sort((a,b)=>a.s-b.s);
  golf.walk={s:o,t:0,ev,i:0,T:clamp(R.L/42,6,15),o};golf.recG.visible=false;golf.phase='walk';golf.on('walk')}
function greenSlope(){const H=golf.H,V=golf.V,p=H.pin,R=H.R,e=R.at(R.L-1),g=[0,0];V.g(p[0],p[1],g);const s=Math.hypot(...g)*100;if(s<1)return'Fairly flat around the pin.';const f=-(g[0]*e.tx+g[1]*e.tz)/(s/100),l=-(g[0]*e.tz-g[1]*e.tx)/(s/100);return`Slopes ${Math.abs(f)>.55?(f>0?'away from you':'toward you'):l>0?'right to left':'left to right'}, about ${s.toFixed(0)}%.`}
function endWalk(){golf.walk=null;golf.recG.visible=true;golf.phase='aim';aimCam();snapCam();golf.on('shot')}
function walkTick(dt){const w=golf.walk,H=golf.H,R=H.R,C=golf.cam;w.t+=dt/w.T;if(w.t>=1.12)return endWalk();const u=clamp(w.t,0,1),e=u<.08?u*u/.16:u>.92?.92-.04+.08-(1-u)*(1-u)/.16:u-.04,s=w.o+(R.L-5-w.o)*clamp(e/.92,0,1),a=R.at(s),f=R.at(s+Math.max(14,34)),y=H.h(a.x,a.z)+2.6;w.y=w.y==null?y:w.y+(y-w.y)*(1-Math.exp(-dt*5));cw.set(a.x,w.y,a.z);ct_.set(s>R.L-34?H.pin[0]:f.x,(s>R.L-34?H.h(...H.pin)+.6:H.h(f.x,f.z)+1.5),s>R.L-34?H.pin[1]:f.z);
  if(w.t<dt/w.T*1.5){C.p.copy(cw);C.t.copy(ct_)}C.p.lerp(cw,1-Math.exp(-dt*9));C.t.lerp(ct_,1-Math.exp(-dt*3.2));C.f+=(62-C.f)*(1-Math.exp(-dt*4));camera.position.copy(C.p);camera.lookAt(C.t);if(Math.abs(camera.fov-C.f)>.01){camera.fov=C.f;camera.updateProjectionMatrix()}
  while(w.i<w.ev.length&&w.ev[w.i].s<s+26){golf.on('call',w.ev[w.i].m);w.i++}}

/* ---------- swing: hold to take the club back, let go to hit ---------- */
const goal=()=>.5+.5*golf.rec.power;
const meterVal=t=>{const T=1.25;let u=t%(2*T);u=u<T?u/T:2-u/T;return u*1.12};
function swingDown(){if(golf.phase==='walk')return endWalk();if(golf.phase!=='aim'||golf.anim||golf.done||golf.hold>0)return;golf.sw={t:0};golf.phase='swing';golf.zoom=false;placeGolfer();golf.recG.visible=false;golf.on('swing')}
function swingUp(){const s=golf.sw;if(!s)return;golf.sw=null;
  if(s.t<.14&&!golf.easy){golf.phase='aim';golf.recG.visible=true;if(golf.man)golf.man.g.visible=false;golf.on('cancel');return}
  const pw=goal(),v=golf.easy?pw*(1+gauss()*.02):Math.max(.05,meterVal(s.t));hit(v/pw)}
function hit(ratio){const r=golf.rec,H=golf.H,b=golf.ball.slice(),sg=sig(),wait=golf.man?(golf.easy?.8:.24):0;golf.prev=b;golf.phase='flight';golf.ratio=ratio;
  if(r.type==='putt'){const res=puttSim(H,b,r.a+gauss()*[.7,.45,.25][P.sk]*D2R,r.v0*clamp(ratio,.25,1.9)*(1+gauss()*.015)),pts=res.pts.map(([x,z])=>[x,H.h(x,z),z]);golf.anim={pts,dts:pts.map(()=>.06),i:0,t:-wait,wait,s0:golf.man?golf.man.s:0,el:0,putt:true,nFly:0,done:()=>afterPutt(res)};return golf.on('flight')}
  const miss=Math.abs(ratio-1),e={lat:gauss()*sg.lat*.8+(miss>.1?gauss()*.05:0),dist:gauss()*sg.dist*.4},o={...r,carry:r.carry*clamp(ratio,.12,1.12)},res=fly(H,b,o,e),n=res.pts.length,ft=(1.2+res.C/62)/n,rp=res.rollPts,m=rp.length;
  /* first few hops, then a roll that slows down */
  const hop=clamp(res.C*.011,0,1.6)*(res.surf==='green'||r.shape==='pitch'?.55:1);const pts=res.pts.map(q=>[q[0],q[1]-.2,q[2]]).concat(rp.map((q,i)=>{const u=i/Math.max(1,m),h=u<.34?hop*Math.sin(u/.34*Math.PI):u<.55?hop*.32*Math.sin((u-.34)/.21*Math.PI):0;return[q[0],q[1]-.2+Math.abs(h),q[2]]}));
  golf.anim={pts,dts:pts.map((_,i)=>i<n?ft:.5/lerp(clamp(res.C*.1,3,15),1.1,Math.pow((i-n)/Math.max(1,m),.7))),i:0,t:-wait,wait,s0:golf.man?golf.man.s:0,el:0,nFly:n,fl:true,done:()=>afterShot(res)};golf.on('flight')}
const scoreName=n=>{const d=n-golf.H.par;return n===1?'Hole in one!':d<=-3?'Albatross!':d===-2?'Eagle!':d===-1?'Birdie!':d===0?'Par':d===1?'Bogey':d===2?'Double bogey':`${d} over par`};
const feel=()=>{const r=golf.ratio;return r>1.07?'Too much swing. ':r<.93?'A bit short on power. ':Math.abs(r-1)<.025?'Pure strike. ':''};
function afterShot(res){const H=golf.H;golf.strokes++;let msg;
  if(res.surf==='water'){golf.strokes++;sound.splash();let q=null;for(let i=res.pts.length-1;i>=0;i--){const p=res.pts[i],s=surf(H,p[0],p[2]);if(s!=='water'&&s!=='oob'){q=[p[0],p[2]];break}}q=q||golf.prev;const d=dist(q,golf.prev)||1;golf.ball=d<4?golf.prev:[q[0]-(q[0]-golf.prev[0])/d*2.5,q[1]-(q[1]-golf.prev[1])/d*2.5];msg='In the water. One penalty stroke, and you drop where it crossed.'}
  else if(res.surf==='oob'){golf.strokes++;golf.ball=golf.prev;msg='Out of bounds. One penalty stroke, hit again from the same spot.'}
  else{if(res.surf==='bunker')sound.thud();golf.ball=res.end;const d=dist(res.end,H.pin);if(d<.15)return holeOut('Holed it from off the green!');msg=`${res.tree?'Clipped a tree. ':feel()}${NAMES[res.surf]}, ${d<20?Math.round(d*3)+' ft':Math.round(d)+' yd'} to the pin.`}
  next(msg)}
function afterPutt(res){const H=golf.H;golf.strokes++;if(res.holed)return holeOut();golf.ball=res.end;const d=dist(res.end,H.pin);if(d<.6){golf.strokes++;return holeOut('Tapped in.')}next(`${golf.ratio>1.12?'A little firm. ':golf.ratio<.88?'Not enough pace. ':''}${Math.round(d*3)} ft left.`)}
function next(msg){golf.hold=.55;if(golf.strokes>=golf.H.par+5)return holeOut('That is the limit. Pick it up.');analyze();golf.on('msg',msg)}
function holeOut(pre){golf.done=true;golf.phase='done';golf.scores[golf.hi]=golf.strokes;golf.ballM.visible=false;golf.ct=Math.atan2(golf.cam.p.x-golf.H.pin[0],golf.cam.p.z-golf.H.pin[1]);if(golf.man)golf.man.g.visible=false;drawRec();const over=golf.strokes-golf.H.par;sound.cup(over<=0);const id=`${golf.V.id}/${golf.hi}`,B=load('lineup.best',{}),o=B[id],rec=!o||golf.strokes<o.n;if(rec){B[id]={n:golf.strokes};save('lineup.best',B)}golf.result={pre,n:golf.strokes,name:scoreName(golf.strokes),rec:rec&&!!o};golf.on('holed')}
function placeBall(x,y,z){const m=golf.ballM,k=clamp(camera.position.distanceTo(m.position)*(camera.fov/58)*.0036,.0245,.6);m.scale.setScalar(k/.2);m.position.set(x,y+k*.92,z)}

function tickGolf(dt){if(!golf.H)return;const H=golf.H,a=golf.anim;waveFlag(dt);if(golf.seaT)golf.seaT.value+=dt;
  if(golf.sw){golf.sw.t+=dt;const v=golf.easy?Math.min(goal(),golf.sw.t*1.4):meterVal(golf.sw.t);golf.meter=v;if(golf.man)poseGolfer(golf.man,-Math.min(1,v*Math.max(.35,golf.rec.power)/goal()));golf.on('meter')}
  if(a){a.t+=dt;if(golf.man)swingPose(golf.man,a,dt);if(a.t>=0){if(!a.hit){a.hit=true;golf.rec.type==='putt'?sound.putt():sound.hit(golf.rec.club,golf.lie);golf.trace.geometry.setDrawRange(0,0)}a.el+=dt;while(a.i<a.pts.length-1&&a.t>a.dts[a.i]){a.t-=a.dts[a.i];a.i++}
      if(golf.man&&a.el>.9)golf.man.g.visible=false;
      if(a.i>=a.pts.length-1){const p=a.pts[a.pts.length-1];placeBall(p[0],p[1],p[2]);golf.anim=null;golf.recG.visible=true;golf.addr=null;a.done()}
      else{const p=a.pts[a.i],q=a.pts[a.i+1],u=a.t/a.dts[a.i];placeBall(lerp(p[0],q[0],u),lerp(p[1],q[1],u),lerp(p[2],q[2],u));
        if(a.fl){const T=golf.trace.geometry,P_=T.attributes.position,n=Math.min(a.i+1,298,a.nFly);for(let i=0;i<n;i++)P_.setXYZ(i,...a.pts[i]);const m=golf.ballM.position;if(a.i<a.nFly)P_.setXYZ(n,m.x,m.y,m.z);P_.needsUpdate=true;T.setDrawRange(0,n+(a.i<a.nFly?1:0));golf.trace.material.opacity=.85*(1-sstep(a.nFly,a.nFly+30,a.i))}}}}
  else if(!golf.done){const b=golf.ball;placeBall(b[0],H.h(b[0],b[1]),b[1]);if(!(golf.hold>0))placeTufts(b[0],b[1])}
  camTick(dt);const c=camera.position;golf.ter.userData.follow(c.x,c.z);golf.forest.userData.update(c.x,c.z,3)}
/* grass tufts: crossed blade cards scattered in the rough around the resting ball, rebuilt only when the ball moves */
let tuftKit=null;
function placeTufts(bx,bz){const H=golf.H,V_=golf.V;if(!H||(golf.tufAt&&Math.hypot(bx-golf.tufAt[0],bz-golf.tufAt[1])<1))return;golf.tufAt=[bx,bz];
  if(!tuftKit){const[c,g]=cnv(128,64),r=rng(11);g.lineCap='round';
    for(let i=0;i<110;i++){const x=6+r()*116,h=18+r()*44,ln=(r()-.5)*20;{const hu=74+r()*24,sa=32+r()*16,l=30+r()*14,gr=g.createLinearGradient(0,64,0,64-h);gr.addColorStop(0,hsl(hu+6,sa,l*.75));gr.addColorStop(1,hsl(hu-6,sa+6,l*1.25));g.strokeStyle=gr}/* dark base, sunlit tip */g.lineWidth=1.4+r()*1.6;g.beginPath();g.moveTo(x,64);g.quadraticCurveTo(x+ln*.3,64-h*.6,x+ln,64-h);g.stroke()}
    const P=[],U=[],N=[],I=[];for(let k=0;k<3;k++){const a=k*Math.PI/3,cx=Math.cos(a)*.32,sz=Math.sin(a)*.32,b=P.length/3;P.push(-cx,0,-sz,cx,0,sz,-cx,.15,-sz,cx,.15,sz);U.push(0,0,1,0,0,1,1,1);N.push(0,1,0,0,1,0,0,1,0,0,1,0);I.push(b,b+1,b+2,b+2,b+1,b+3)}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));geo.setIndex(I);geo.userData.keep=true;
    tuftKit={geo,tex:ctex(c)}}
  if(!golf.tuf){const m=new THREE.MeshStandardMaterial({map:tuftKit.tex,color:lc(0xc6c6c6),alphaTest:.4,side:THREE.DoubleSide,roughness:.95,metalness:0});m.alphaToCoverage=true;
    golf.tuf=new THREE.InstancedMesh(tuftKit.geo,m,16000);golf.tuf.receiveShadow=true;golf.tuf.frustumCulled=false;world.add(golf.tuf)}
  const T=golf.tuf,r=rng(Math.round(bx*7+bz*13)),M=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),S=new THREE.Vector3(),V=new THREE.Vector3(),C=new THREE.Color();let n=0;
  for(let i=0;i<40000&&n<16000;i++){const a=r()*6.2832,d=Math.pow(r(),i%3?.5:1.1)*(i%3?34:9),x=bx+Math.cos(a)*d,z=bz+Math.sin(a)*d,su=surf(H,x,z),nap={rough:1,trees:.8,fairway:.2,tee:.15,fringe:.2,water:0}[su]||0;if(!nap||(nap<.5&&d>9)||paved(x,z)||(V_.sea!=null&&H.h(x,z)<V_.sea+(V_.trees==='cypress'?3.4:.2)))continue;
    const k=nap*(1-sstep(nap<.5?6:18,nap<.5?9:34,d))*(.6+r()*.6);if(k<.05)continue;q.setFromAxisAngle(Y,r()*6.2832);S.set(k,k*(.7+r()*.6),k);V.set(x,H.h(x,z)-.03,z);M.compose(V,q,S);T.setMatrixAt(n,M);C.setScalar(1.05+r()*.3);T.setColorAt(n,C);n++}
  T.count=n;T.instanceMatrix.needsUpdate=true;if(T.instanceColor)T.instanceColor.needsUpdate=true}
function waveFlag(dt){const f=golf.flag;if(!f)return;const g=f.geometry,P=g.attributes.position,B=g.userData.base,mph=golf.wind.mph,hang=1-Math.min(1,mph/10),t=(golf.ft=(golf.ft||0)+dt*(3+mph*.5));
  for(let i=0;i<P.count;i++){const x=B[i*3],y=B[i*3+1],u=x/.55;P.setXYZ(i,x*(1-hang*.85),y-x*(hang*.95+.12*(1-hang)*u),(Math.sin(u*9-t+y*2.5)*(.02+.08*u)+Math.sin(u*4-t*.6)*.03*u)*(.3+.7*(1-hang)))}P.needsUpdate=true;g.computeVertexNormals()}
function swingPose(m,a){const D=.26;if(a.t<0){const back=a.wait-D,u=a.t+a.wait;
    poseGolfer(m,u<back?-u/back:(back>0?-1:a.s0)*(1-Math.pow(clamp((u-back)/D,0,1),1.7)))}
  else poseGolfer(m,1-Math.pow(1-Math.min(1,a.el/(m.putt?.45:.75)),2.2))}