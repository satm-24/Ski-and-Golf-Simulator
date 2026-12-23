/* ---------- people: Microsoft Rocketbox models (MIT, see data/people). Every bone rests at identity rotation, so poses are plain body-space rotations ---------- */
const PEOPLE={},HX=new THREE.Vector3(1,0,0),Qe=(x,y,z,o='ZYX')=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,o)),v3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
async function loadPeople(){const bin=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)},TL=new THREE.TextureLoader();
  const tex=(f,srgb=true)=>new Promise((ok,no)=>TL.load('data/people/'+f,t=>{if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=ANI;t.keep=true;ok(t)},undefined,no));
  await Promise.allSettled(['skier','golfer'].map(async n=>{
    const[d,body,bodyN,head,hair]=await Promise.all([fetch(`data/people/${n}.json`).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}),tex(n+'-body.jpg'),tex(n+'-bodyN.jpg',false),tex(n+'-head.jpg'),n==='golfer'?tex('golfer-hair.png'):null]);
    const g=new THREE.BufferGeometry(),f=(s,T,k)=>Float32Array.from(bin(s,T),v=>v/k),set=(k,a,n,z)=>g.setAttribute(k,new THREE.BufferAttribute(a,n,z));
    set('position',f(d.pos,Int16Array,8192),3);set('normal',f(d.nor,Int8Array,127),3);set('uv',f(d.uv,Int16Array,16384),2);set('skinIndex',bin(d.si,Uint8Array),4);set('skinWeight',bin(d.sw,Uint8Array),4,true);
    const ix=d.idx.map(s=>bin(s,Uint16Array)),all=new Uint16Array(ix.reduce((a,b)=>a+b.length,0));let o=0;ix.forEach((a,i)=>{all.set(a,o);if(a.length)g.addGroup(o,a.length,i);o+=a.length});
    g.setIndex(new THREE.BufferAttribute(all,1));g.userData.keep=true;
    const rest=d.rest.map(r=>v3(...r)),B={};d.bones.forEach((b,i)=>B[b]=i);
    PEOPLE[n]={g,tx:{body,bodyN,head,hair},rest,parent:d.parent,names:d.bones,B,off:rest.map((r,i)=>d.parent[i]<0?r.clone():r.clone().sub(rest[d.parent[i]])),grip:Object.fromEntries(Object.entries(d.grip).map(([s,q])=>[s,{c:v3(...q.c),k:v3(...q.k),n:v3(...q.n)}]))}}))}
function person(n){const D=PEOPLE[n],T=D.tx,m=(map,o)=>new THREE.MeshStandardMaterial({map,roughness:.82,skinning:true,...o});
  const bones=D.names.map(()=>new THREE.Bone());bones.forEach((b,i)=>{b.position.copy(D.off[i]);if(D.parent[i]>=0)bones[D.parent[i]].add(b)});
  const mesh=new THREE.SkinnedMesh(D.g,[m(T.body,{normalMap:T.bodyN}),m(T.head,{roughness:.6}),m(T.hair,{alphaTest:.35,roughness:1})]);
  mesh.add(bones[0]);mesh.bind(new THREE.Skeleton(bones,D.rest.map(r=>new THREE.Matrix4().makeTranslation(-r.x,-r.y,-r.z))),new THREE.Matrix4());mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;
  return{D,bones,mesh,q:D.names.map(()=>new THREE.Quaternion()),p:D.names.map(()=>v3())}}
/* rotation that carries axis a (with side axis b) onto A (with B) */
const frameQ=(()=>{const M=()=>new THREE.Matrix4(),m1=M(),m2=M();return(a,b,A,B)=>{const f=(m,x,y)=>{const u=x.clone().normalize(),w=u.clone().cross(y).normalize();return m.makeBasis(u,w.clone().cross(u),w)};return new THREE.Quaternion().setFromRotationMatrix(f(m1,A,B).multiply(f(m2,a,b).transpose()))}})();
/* o: hip position; q: body-space rotation per bone (others follow their parent); hands/feet: targets solved by two-bone IK */
function posePerson(u,o){const D=u.D,B=D.B,R=D.rest;
  const limb=(a,b,c,T,pole,n0)=>{const r1=R[b].clone().sub(R[a]),r2=R[c].clone().sub(R[b]),l1=r1.length(),l2=r2.length(),S=u.p[a],dir=T.clone().sub(S),d=clamp(dir.length(),Math.abs(l1-l2)+.01,l1+l2-.002);dir.normalize();
    const x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x)),F=pole.clone().addScaledVector(dir,-pole.dot(dir)).normalize(),d1=dir.clone().multiplyScalar(x).addScaledVector(F,h),d2=dir.clone().multiplyScalar(d).sub(d1),N=d1.clone().cross(d2),n=n0||r1.clone().cross(r2);
    return[frameQ(r1,n,d1,N),frameQ(r2,n,d2,N),r2.normalize()]};
  for(let i=0;i<D.names.length;i++){const n=D.names[i],pa=D.parent[i],P=u.p[i],Q=u.q[i],s=n[0];
    if(pa<0)P.copy(o.hip);else P.copy(D.off[i]).applyQuaternion(u.q[pa]).add(u.p[pa]);
    if(n.endsWith('UpperArm')&&o.hands){const t=o.hands[s],G=D.grip[s],h=B[s+'_Hand'];let w=t.p,hq=null;if(t.k){hq=frameQ(G.k,G.n,t.k,t.n);w=t.p.clone().sub(G.c.clone().sub(R[h]).applyQuaternion(hq))}
      const[a,b,ax]=limb(i,i+1,h,w,t.pole);if(hq){/* spread half the wrist twist along the forearm */const e=b.clone().invert().multiply(hq),k=ax.x*e.x+ax.y*e.y+ax.z*e.z,tw=new THREE.Quaternion(ax.x*k,ax.y*k,ax.z*k,e.w);if(tw.length()>1e-4){if(tw.w<0)tw.set(-tw.x,-tw.y,-tw.z,-tw.w);tw.normalize();b.multiply(new THREE.Quaternion().slerp(tw,.5))}}
      o.q[n]=a;o.q[s+'_Forearm']=b;o.q[s+'_Hand']=hq||b}
    if(n.endsWith('Thigh')){const t=o.feet[s],[a,b]=limb(i,i+1,i+2,t.p,t.pole,HX);o.q[n]=a;o.q[s+'_Calf']=b;o.q[s+'_Foot']=t.q}
    Q.copy(o.q[n]||u.q[pa]);const b=u.bones[i];b.quaternion.copy(Q);if(pa>=0)b.quaternion.premultiply(u.q[pa].clone().invert());else b.position.copy(P)}}
/* something carried by a hand: follows the grip, local -y runs down the shaft */
function handHold(u,s,o){const G=u.D.grip[s];o.position.copy(G.c).sub(u.D.rest[u.D.B[s+'_Hand']]);o.quaternion.copy(frameQ(v3(0,-1,0),HX,G.k,G.n));u.bones[u.D.B[s+'_Hand']].add(o);return o}

/* sidecut, rockered planks shared by the model rider */
function plank(w,t,L,tip,cut,both){const g=new THREE.BoxGeometry(w,t,L,6,1,48),p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),a=Math.abs(z)/(L/2),e=Math.max(0,(a-.82)/.18);
    p.setX(i,p.getX(i)*(1+cut*a*a)*Math.sqrt(Math.max(.02,1-e*e*.96)));if(both||z>0)p.setY(i,p.getY(i)+e*e*tip)}g.computeVertexNormals();return g}
function makeSkier(board){const g=new THREE.Group(),u=person('skier'),per=new THREE.Group();g.rotation.order='YXZ';per.add(u.mesh);g.add(per);
  const add=(geo,m,par,x=0,y=0,z=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;par.add(o);return o};
  const dark=std(0x121519,{roughness:.5}),shell=std(0xe9edf1,{roughness:.28,side:THREE.DoubleSide}),lens=std(0xff8a1e,{roughness:.06,metalness:.95,envMapIntensity:1.7,side:THREE.DoubleSide}),top=std(0x174f97,{roughness:.22,metalness:.1}),metal=std(0xb9c0c8,{roughness:.3,metalness:.8});
  /* helmet: ellipsoid shell with the face cut out, a dark liner inside, goggles and strap */
  const H=g.userData.helmet=new THREE.Group();H.position.set(0,.1,.012);H.rotation.x=-.06;u.bones[u.D.B.Head].add(H);
  const cap=(r,keep)=>{const s=new THREE.SphereGeometry(1,44,32),p=s.attributes.position,ix=s.index.array,o=[];for(let i=0;i<ix.length;i+=3){let x=0,y=0,z=0;for(let k=0;k<3;k++){x+=p.getX(ix[i+k])/3;y+=p.getY(ix[i+k])/3;z+=p.getZ(ix[i+k])/3}if(keep(x,y,z))o.push(ix[i],ix[i+1],ix[i+2])}s.setIndex(o);s.scale(...r);s.computeVertexNormals();return s};
  add(cap([.112,.135,.132],(x,y,z)=>y>-.62+.2*z&&!(z>.12&&y<.36&&Math.abs(x)<.93)),shell,H);add(cap([.106,.129,.126],(x,y,z)=>y>-.64+.2*z&&!(z>.16&&y<.33)),dark,H);
  const gog=(r,x0,y0,y1)=>cap(r,(x,y,z)=>z>0&&Math.abs(x)<x0&&y>y0&&y<y1);
  add(gog([.1,.13,.128],.9,-.22,.42),dark,H);add(gog([.1,.131,.134],.8,-.14,.34),lens,H);
  const st=add(new THREE.CylinderGeometry(1,1,.034,36,1,true,.95,Math.PI*2-1.9),dark,H,0,.014,0);st.scale.set(.1145,1,.134);
  g.userData.planks={};
  if(board){const sg=P.stance==='goofy'?1:-1,hb=std(0x2a2f36,{side:THREE.DoubleSide});per.rotation.y=sg*Math.PI/2*.94;g.userData.deck=add(plank(.25,.022,1.56,.1,.16,true),top,g,0,.02,0);
    for(const s of[-1,1]){const b=add(new THREE.BoxGeometry(.2,.02,.2),dark,g,0,.04,.25*s);add(new THREE.CylinderGeometry(.068,.058,.16,14,1,true,sg>0?Math.PI:0,Math.PI),hb,b,sg*-.035,.09,0).rotation.z=sg*.12;for(const z of[-.01,.09]){const t=add(new THREE.TorusGeometry(.06,.011,6,14,Math.PI),dark,b,sg*(.02+z),.01+(.09-z)*.45,0);t.rotation.y=Math.PI/2;t.scale.y=1.2-z*5}}}
  else for(const s of[-1,1]){const k=g.userData.planks[s]=add(plank(.074,.018,1.72,.12,.34,false),top,g,.12*s,.02,.08);add(new THREE.BoxGeometry(.06,.035,.09),dark,k,0,.025,.1);add(new THREE.BoxGeometry(.06,.05,.1),dark,k,0,.03,-.27);
    const pl=handHold(u,s>0?'L':'R',new THREE.Group());add(new THREE.CylinderGeometry(.007,.005,1.04,8),metal,pl,0,-.5,0);add(new THREE.CylinderGeometry(.016,.014,.15,10),dark,pl,0,.0,0);add(new THREE.CylinderGeometry(.045,.02,.018,14),dark,pl,0,-.95,0)}
  /* drawn after the line, so the line never paints over boots or skis */
  g.traverse(o=>{if(o.material){o.renderOrder=3;[].concat(o.material).forEach(m=>m.transparent=true)}});
  g.userData.u=u;g.userData.sg=P.stance==='goofy'?1:-1;g.userData.board=board;g.userData.plant={'-1':0,1:0};g.scale.setScalar(P.h/71);return g}
/* ln: lean into the turn (+ is left), pit: slope pitch, fwd: 0..1 pole plant per side */
function poseSkier(r,ln,pit){const U=r.userData,u=U.u,a=Math.abs(ln);
  if(U.board){r.position.y+=.09*Math.sin(a);const g=-U.sg,s=ln*g,/* + = weight on the heels side */L=v3(),hy=.74-.1*a,bk=-.07;
    const sp=(p,y)=>Qe(p-s*.3,y*g,0),feet={};for(const k of[-1,1])feet[k>0?'L':'R']={p:v3(.25*k,.145,-.02),pole:v3(.55*k,0,1),q:Qe(.06,.22*k,0)};
    posePerson(u,{hip:v3(.03*g-pit*.25*g,hy,bk),q:{Pelvis:sp(.22,.12),Spine:sp(.38,.2),Spine1:sp(.46,.34),Spine2:sp(.5,.45),Neck:sp(.3,.85),Head:sp(.12,1.25)},feet,
      hands:Object.fromEntries([1,-1].map(k=>{const lead=U.fp&&k===g;return[k>0?'L':'R',{p:lead?v3(.86*k,1.24+.08*a,.24-ln*.1):v3(.5*k+.06*g,.93+.1*a,.2),pole:v3(.5*k,-.6,-.6)}]}))});if(U.fp)U.deck.position.z=.62;return}
  const t=.1-.55*pit,hy=.83-.09*a,yaw=-ln*.35,ro=k=>ln*.6*k,sp=(p,k)=>Qe(p+t*.8,yaw*k,ro(k)),feet={},hands={},hip=v3(-ln*.1,hy,-.13+t*.55);
  const torso=Qe(t,yaw,ro(.8));
  for(const k of[-1,1]){const n=k>0?'L':'R',w=U.plant[k],z=.1*Math.max(0,k*ln),dy=.12*k*Math.tan(ln);const wd=(U.brake||0)*.3;U.planks[k].position.set(k*(.12+wd*.35),.02+dy,(U.fp?.52:.08)+z);U.planks[k].rotation.y=-k*wd;
    feet[n]={p:v3(.12*k,.142+dy,-.045+z),pole:v3(.1*k+ln*.5,0,1),q:new THREE.Quaternion()};
    const tk=U.tuck||0,ps=U.push||0;hands[n]={p:v3((U.fp?.36:.33)*k*(1-.55*tk),(U.fp?.44:.24)-.03*w+.06*tk-.1*ps,(U.fp?.68:.5)+.13*w-.32*ps).applyQuaternion(torso).add(hip),k:v3((.16-.1*w)*k,-1,-.62+.8*w).normalize(),n:v3(-k,0,.1),pole:v3(.7*k,-.5,-.6)}}
  posePerson(u,{hip,q:{Pelvis:sp(.3,.35),Spine:sp(.5,.6),Spine1:sp(.62,.85),Spine2:sp(.68,1),Neck:sp(.42,.7),Head:sp(.16,.35)},feet,hands})}

/* golfer: one swing number drives everything. -1 top of the backswing, 0 address and impact, 1 finish */
function makeGolfer(club,putt){const g=new THREE.Group(),u=person('golfer');g.add(u.mesh);const L=putt?.84:club===0?1.06:club<3?1.0:.93,stick=new THREE.Group();g.add(stick);
  const steel=std(0xc9ced4,{roughness:.22,metalness:.9}),blk=std(0x14161a,{roughness:.35,metalness:.2}),add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;stick.add(o);return o};
  add(new THREE.CylinderGeometry(.0065,.0045,L-.08,8),steel,0,-L/2-.04,0);add(new THREE.CylinderGeometry(.0135,.0105,.27,10),blk,0,-.04,0);
  /* stick space: -y to the head, +x to the target */
  if(putt)add(new THREE.BoxGeometry(.03,.026,.12),steel,0,-L+.012,.03);
  else if(club<3){const h=add(new THREE.SphereGeometry(1,20,14),blk,-.03,-L+.025,.035);h.scale.set(club?.042:.055,club?.024:.032,club?.045:.06);h.rotation.x=.5}
  else{const h=add(new THREE.BoxGeometry(.012,.05,.085),steel,0,-L+.022,.034);h.rotation.set(.5,0,.35)}
  const dy=.75/L,o={g,u,stick,L,putt,s:0,dc:v3(0,-dy,Math.sqrt(1-dy*dy))};o.z=.33+L*o.dc.z;g.scale.set((P.hand==='L'?-1:1)*P.h/71/.9144,P.h/71/.9144,P.h/71/.9144);poseGolfer(o,0);return o}
function poseGolfer(o,s){o.s=s;const b=Math.max(0,-s),f=Math.max(0,s),pt=o.putt,e=x=>x*x*(3-2*x),eb=pt?0:e(Math.min(1,b)),ef=pt?0:e(Math.min(1,f));/* a putt rocks the shoulders only */
  const al=pt?s*18*D2R:(-150*eb+150*ef)*D2R,be=pt?0:(-90*Math.min(1,eb*1.3)+85*ef)*D2R,sh=pt?s*.16:-1.5*eb+1.65*ef,hp=pt?0:-.7*eb+1.45*ef,sp=lerp(pt?.72:.6,.04,ef);
  const pq=(k,y)=>Qe(sp*k,y,0,'XYZ'),hip=v3(-.03*eb+.13*ef,lerp(.865,.895,ef),lerp(-.13,.02,ef)),q={Pelvis:pq(.45,hp),Spine:pq(.75,lerp(hp,sh,.35)),Spine1:pq(1,lerp(hp,sh,.7)),Spine2:pq(1.08,sh),Neck:pq(1.2,sh*.35*(1-ef)+1.5*ef),Head:Qe(lerp(pt?1.15:.95,.02,ef),-.12*eb+1.5*ef,0,'XYZ')};
  /* chest centre follows the bent spine, so the arms stay attached as the body stands up */
  const up=v3(0,.47,0).applyQuaternion(pq(.95,0)),C=hip.clone().add(up).add(v3(0,.0,.03*(1-ef))),T=v3(1,0,0),da=v3(0,-.95,.31);
  const arc=(d,a)=>d.clone().multiplyScalar(Math.cos(a)).addScaledVector(T,Math.sin(a)),r=lerp(lerp(.6,.5,eb),.47,ef),hd=C.clone().addScaledVector(arc(da,al),r),cd=arc(o.dc,al+be).normalize(),tg=arc(o.dc,al+be+Math.PI/2);tg.addScaledVector(cd,-tg.dot(cd)).normalize();
  if(s===0||pt)hd.y+=(.75+.0-hd.y)*Math.cos(al);
  else{const k=1-Math.min(1,Math.max(b,f)*3);if(k>0)hd.y+=(.75-hd.y)*k}
  const gp=k=>hd.clone().addScaledVector(cd,k),ro=1-ef,toe=v3(-.2,0,.12),rq=Qe(1.0*ef,.75*ef-.12,0,'YXZ'),tr=o.u.D.rest,tv=tr[o.u.D.B.R_Toe0].clone().sub(tr[o.u.D.B.R_Foot]);
  const rf=v3(-.185,.1,0);if(ef>0)rf.lerp(v3(-.19,.0,.12).sub(tv.clone().applyQuaternion(rq)).add(v3(0,.015,0)),ef);
  o.stick.position.copy(hd);o.stick.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tg,cd.clone().negate(),tg.clone().cross(cd.clone().negate())));
  posePerson(o.u,{hip,q,feet:{L:{p:v3(.185,.1,0),pole:v3(.15+.3*ef,0,1),q:Qe(0,.2,0)},R:{p:rf,pole:v3(-.15+.7*ef,0,1),q:rq}},
    hands:{L:{p:gp(-.045),k:cd,n:tg.clone().negate(),pole:v3(.5-.2*ef,-.8,-.3-.2*ef)},R:{p:gp(.045),k:cd,n:tg,pole:v3(-.5,-.8,-.3)}}})}
/* stand the golfer beside the ball, lead side to the target */
function placeGolfer(){const b=golf.ball,r=golf.rec,H=golf.H;if(!PEOPLE.golfer||!r)return;const putt=r.type==='putt';let G=golf.man;const key=`${putt}|${r.club}|${P.h}|${P.hand}`;
  if(!G||G.key!==key||G.g.parent!==world){if(G&&G.g.parent===world){world.remove(G.g);G.g.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.dispose());if(o.geometry&&!o.geometry.userData.keep)o.geometry.dispose();if(o.skeleton)o.skeleton.dispose()})}G=golf.man=makeGolfer(r.club,putt);/* you are inside this head */G.u.bones[G.u.D.B.Neck].scale.setScalar(.001);G.key=key;world.add(G.g)}
  const tg=putt?[Math.sin(r.a),Math.cos(r.a)]:r.dir,l=Math.hypot(tg[0],tg[1])||1,ux=tg[0]/l,uz=tg[1]/l,m=P.hand==='L'?-1:1,fx=-uz*m,fz=ux*m,k=G.g.scale.y,d=G.z*k+.01,x=b[0]-fx*d-ux*.03,z=b[1]-fz*d-uz*.03;
  G.g.position.set(x,H.h(x,z),z);G.g.rotation.y=Math.atan2(fx,fz);G.g.visible=!golf.done;poseGolfer(G,0)}
