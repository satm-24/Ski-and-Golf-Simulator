/* =================== SKI PATROL: once in a long while a fall ends with a ride down in the sled =================== */
/* the rescue sled: a fibreglass tub, two long aluminium handles for the patroller in front, a chain that drops under the bow to slow it, a tail rope behind */
function makeSled(){const g=new THREE.Group(),hull=std(0xe4581a,{roughness:.32,side:THREE.DoubleSide}),alu=std(0xc4cad0,{roughness:.26,metalness:.9}),blk=std(0x15181c,{roughness:.6}),wool=std(0x27466a,{roughness:.95,side:THREE.DoubleSide}),wht=std(0xfafafa,{roughness:.5});
  const add=(geo,m,x=0,y=0,z=0,par=g)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;par.add(o);return o},tube=(pts,r,m,n=40)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>v3(...p))),n,r,9),m);
  /* loft: rows along z, each a curve across */
  const loft=(rows,cols,f,m)=>{const P=[],I=[];for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){P.push(...f(i/rows,j/cols*2-1));if(i&&j){const a=i*(cols+1)+j;I.push(a-cols-2,a-1,a-cols-1,a-1,a,a-cols-1)}}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setIndex(I);q.computeVertexNormals();return add(q,m)};
  const bow=t=>Math.max(0,(t-.76)/.24),hw=t=>.32-.09*bow(t)**2,fl=t=>.03+.3*bow(t)**2,rim=t=>.2+.16*bow(t)-.02*Math.sin(t*3);
  loft(28,14,(t,u)=>[hw(t)*u,fl(t)+Math.max(0,rim(t)-fl(t)*.55)*Math.pow(Math.abs(u),5),-1.05+2.1*t],hull);
  const st=new THREE.Shape();st.moveTo(-.32,.2);for(let u=-1;u<=1.01;u+=.1)st.lineTo(.32*u,.03+.18*Math.pow(Math.abs(u),5));st.lineTo(.32,.2);add(new THREE.ShapeGeometry(st),hull,0,0,-1.05);
  const edge=s=>{const a=[];for(let i=0;i<=16;i++){const t=i/16;a.push([hw(t)*s,fl(t)+Math.max(0,rim(t)-fl(t)*.55),-1.05+2.1*t])}return a};for(const s of[-1,1])tube(edge(s),.013,alu,50);
  for(const s of[-1,1]){/* handles sweep up from the bow to hip height, with rubber grips */tube([[s*.25,.16,.55],[s*.27,.24,.95],[s*.31,.5,1.45],[s*.33,.76,1.95],[s*.33,.825,2.26],[s*.33,.815,2.6]],.0165,alu,60);tube([[s*.33,.826,2.27],[s*.33,.826,2.4],[s*.33,.812,2.66]],.024,blk,10);
    const f=add(new THREE.BoxGeometry(.008,.09,.5),alu,s*.22,.02,-.78);f.rotation.x=.02;
    const c=new THREE.Group();c.position.set(s*.323,.125,-.1);g.add(c);add(new THREE.BoxGeometry(.012,.03,.1),wht,0,0,0,c);add(new THREE.BoxGeometry(.012,.1,.03),wht,0,0,0,c)}
  tube([[-.292,.4,1.24],[0,.4,1.25],[.292,.4,1.24]],.013,alu,8);
  /* chain */tube([[-.24,.3,.98],[-.2,.1,.93],[-.1,.02,.88],[.1,.02,.88],[.2,.1,.93],[.24,.3,.98]],.013,blk,30);
  /* blanket and straps, shown once you are aboard */
  const B=new THREE.Group();g.add(B);const top=(t,k=0)=>.2+.15*Math.sin(Math.min(1,t*1.5+.35)*Math.PI*.5)-.05*t+k,bl=(k,z0,z1,n,m)=>{const o=loft(n,18,(t,u)=>{const T=(lerp(z0,z1,t)+.42)/1.34,a=(1-u)*Math.PI/2,w=.285+k,wr=k?0:.012*Math.sin(T*31+u*4)+.008*Math.sin(T*17-u*9);return[w*Math.cos(a)*(1-.12*T),.1+(top(T,k)+wr)*Math.pow(Math.sin(a),.55),lerp(z0,z1,t)]},m);B.add(o);return o};
  bl(0,-.42,.92,40,wool);for(const z of[-.2,.22,.62]){bl(.007,z-.026,z+.026,2,blk);add(new THREE.BoxGeometry(.06,.014,.05),alu,.1,.1+top((z+.42)/1.34)+.004,z,B)}
  B.visible=false;g.userData={B};g.rotation.order='YXZ';return g}

/* poses that are not skiing */
function poseHurt(r,k){const u=r.userData.u,w=k.wave||0,s=k.sled;posePerson(u,{hip:v3(0,.93,0),q:{Pelvis:Qe(s?.05:0,0,0),Spine:Qe(s?.12:.04,0,0),Spine1:Qe(s?.2:.08,0,0),Spine2:Qe(s?.26:.1,0,0),Neck:Qe(.3,k.look||0,0),Head:Qe(.42,k.look||0,0)},
  feet:{L:{p:v3(.13,.1,0),pole:v3(.1,0,1),q:Qe(.1,.25,0)},R:s?{p:v3(-.13,.1,0),pole:v3(-.1,0,1),q:Qe(.1,-.25,0)}:{p:v3(-.17,.44,-.02),pole:v3(-.25,0,1),q:Qe(1.15,-.1,0)}},
  hands:{L:{p:w>0?v3(.42,1.72+.1*Math.sin(w*7),.42):v3(.12,1.18,.2),pole:v3(1,-.2,-.2)},R:{p:v3(-.1,1.12,.19),pole:v3(-1,-.3,-.1)}}})}
function poseKneel(r,h,lean){posePerson(r.userData.u,{hip:v3(0,.5,-.12),q:{Pelvis:Qe(.25,0,0),Spine:Qe(lean*.6,0,0),Spine1:Qe(lean*.85,0,0),Spine2:Qe(lean,0,0),Neck:Qe(lean*.95,0,0),Head:Qe(lean*.9+.1,h.look||0,0)},feet:{L:{p:v3(.16,.1,.24),pole:v3(.3,.4,1),q:Qe(0,.15,0)},R:{p:v3(-.14,.13,-.56),pole:v3(-.15,-1,.6),q:Qe(1.15,0,0)}},hands:{L:{p:h.L,pole:v3(.8,-.3,-.4)},R:{p:h.R,pole:v3(-.8,-.3,-.4)}}})}

const DIAG=[['Sprained thumb','The classic. Drop the pole next time you fall.'],['Bruised pride','No cure is known. Hot chocolate helps.'],['Mild tree hug','The tree is fine. It was asking about you.'],['Snow down the back','Severe case. You will be damp until spring.'],['One wobbly knee','Ice it, rest it, and tell everyone the run was steeper than it was.']];
/* p: the chance this fall is the one. At most once every ten minutes */
ski.hurt=p=>{if(ski.mode!=='go'||Math.random()>p||Date.now()-load('lineup.sled',{t:0}).t<6e5)return false;callPatrol();return true};
function callPatrol(){const S=ski.S;if(!S||ski.mode==='patrol'||ski.mode==='done'||!PEOPLE.skier)return;save('lineup.sled',{t:Date.now()});ski.mode='patrol';ski.tip=null;S.fall=Math.max(S.fall,1.5);S.br=S.by=0;sound.crash();ski.pt={t:0,k:-1,d:DIAG[Math.random()*DIAG.length|0]};ski.on('patrol')}
/* somewhere open and not too steep near the fall, with room below it for the ride */
function setScene(p){const R=ski.run,V=ski.V,S=ski.S,G=ski.G,bd=G.board;const C=[];const hi=Math.max(30,R.L-120);for(let s=30;s<=hi;s+=8){const a=R.at(s),q=-Math.abs(s-S.s)*.02-Math.abs(R.pitAt(s)-11)*.25+Math.min(R.halfAt(s),13)*.5-bil(ski.field.amp,a.x,a.z)*9-V.wood(a.x,a.z)*8;C.push([q,s])}
  /* of the best few spots, the one with the fewest trees in the shot */C.sort((a,b)=>b[0]-a[0]);C.length=Math.min(C.length,16);for(const c of C)for(const[o,r]of[[-9,6],[-2,6.5],[4.5,4.5],[9,4]]){const a=R.at(clamp(c[1]+o,0,R.L));c[0]-=1.6*ski.forest.userData.around(a.x,a.z,r).length}C.sort((a,b)=>b[0]-a[0]);const b=C[0][1];
  const w=p.w=new THREE.Group();world.add(w);p.s=b;p.at=(s,l=0)=>{const a=R.at(clamp(s,0,R.L));return{x:a.x+a.tz*l,z:a.z-a.tx*l,hd:Math.atan2(a.tx,a.tz)}};
  const gs=gearOf({board:false,sk:'all',tune:{s_all:{c:'ink'}}});p.A=makeSkier(gs,{jkt:'patrol',nopoles:true});p.B=makeSkier(gs,{jkt:'patrol'});for(const r of[p.A,p.B])r.scale.setScalar(1);p.A.userData.hold=1;
  p.V=makeSkier(gs,{jkt:ski.cfg.jkt,nopoles:true});const U=p.V.userData;for(const k of[-1,1])U.planks[k].visible=false;
  const bone=U.u.bones[U.u.D.B.L_Forearm],bn=new THREE.Mesh(new THREE.CylinderGeometry(.062,.056,.15,18),std(0xf4f1ea,{roughness:.95}));bn.rotation.z=Math.PI/2;bn.position.set(.13,0,0);{const D=U.u.D,o=D.off[D.B.L_Hand];bn.position.copy(o).multiplyScalar(.62);bn.quaternion.setFromUnitVectors(v3(0,1,0),o.clone().normalize())}bn.visible=false;bone.add(bn);p.bn=bn;
  p.sled=makeSled();p.rope=new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,1,7),std(0xd8c23a,{roughness:.9}));p.rope.castShadow=true;p.rope.visible=false;w.add(p.A,p.B,p.V,p.sled,p.rope);
  /* crossed skis in the snow uphill: the sign for someone down. A lone board gets stood on end */
  p.X=new THREE.Group();const X=p.at(b-2.3,.75);p.X.position.set(X.x,V.h(X.x,X.z),X.z);p.X.rotation.y=X.hd;w.add(p.X);for(const k of bd?[0]:[-1,1]){const m=plankMesh(G);m.rotation.order='ZYX';m.rotation.set(-Math.PI/2+.06*k,Math.PI,k*.42);m.position.set(-k*.2,G.len/200*Math.cos(k*.42)-.28,k*.03);p.X.add(m)}
  ski.rider.visible=ski.gateG.visible=ski.signs.visible=false}
function putSkier(r,x,z,hd,ln,br){const V=ski.V,fx=Math.sin(hd),fz=Math.cos(hd),pit=Math.atan2(V.h(x-fx*.9,z-fz*.9)-V.h(x+fx*.9,z+fz*.9),1.8);r.position.set(x,V.h(x,z)+.02,z);r.rotation.set(pit,hd,-ln*.7);r.userData.brake=br;poseSkier(r,ln,pit)}
/* tow: the patroller's hands set the pitch, so the handles stay in their grip over bumps */
function putSled(g,x,z,hd,tow){const V=ski.V,fx=Math.sin(hd),fz=Math.cos(hd),h=(a,b)=>V.h(x+fx*a+fz*b,z+fz*a-fx*b);g.position.set(x,(h(1,0)+h(-1,0))/2+.01,z);g.rotation.set(Math.atan2(h(-1,0)-h(1,0),2),hd,Math.atan2(h(0,.3)-h(0,-.3),.6)*.6);if(tow){const y=g.position.y,s=clamp((y-V.h(tow.x,tow.z)-.02)/2.45,-.7,.7),lift=Math.max(0,h(.85,0)-(y-.85*s),h(-.85,0)-(y+.85*s));g.rotation.x=Math.asin(s);g.position.y=y+lift*.6}}
function lay(p,on){const V=ski.V,r=p.V;r.rotation.order='YXZ';if(on){p.w.add(r);const q=p.at(p.s+.9),a=p.at(p.s-.9),pit=Math.atan2(V.h(a.x,a.z)-V.h(q.x,q.z),1.8);r.position.set(q.x,V.h(q.x,q.z)+.13,q.z);r.rotation.set(-Math.PI/2+pit,q.hd,0)}else{p.sled.add(r);r.position.set(0,.2,.86);r.rotation.set(-Math.PI/2,0,0)}}
/* the script. T: when each shot ends */
const SHOT=[6.4,12.2,17.6,22.6];
function tickPatrol(dt){const p=ski.pt,S=ski.S,V=ski.V,R=ski.run,I=ski.in;if(!p)return;p.t+=dt;if(p.over)return;const el=ski.cine;
  /* first the tumble, seen from inside the helmet, then black */
  if(p.t<1.25){S.fall=Math.max(.35,S.fall-dt);S.v*=Math.exp(-dt*4);S.x+=S.v*Math.sin(S.hd)*dt;S.z+=S.v*Math.cos(S.hd)*dt;S.y=V.h(S.x,S.z);skiCam(dt);el.fade(sstep(.55,1.15,p.t));sound.ski({v:S.v,w:0,br:0});return}
  if(!p.w){setScene(p);el.bars(true)}
  const t=p.t-1.45,L=(s,l,h)=>{const a=p.at(s,l);return v3(a.x,V.h(a.x,a.z)+h,a.z)},cam=(pos,look,f)=>{const g=V.h(pos.x,pos.z)+.35;if(pos.y<g)pos.y=g;camera.position.copy(pos);camera.rotation.order='YXZ';camera.lookAt(look);if(camera.fov!==f){camera.fov=f;camera.updateProjectionMatrix()}};
  if(p.t>2.2&&(I.jump||I.go&&!p.go))return endPatrol();p.go=I.go;
  const k=SHOT.findIndex(e=>t<e),t0=k>0?SHOT[k-1]:0,u=t-t0,cut=k!==p.k;if(k<0)return endPatrol();if(cut){p.k=k;el.say(['',0]);sound.radio(k)}
  el.fade(Math.max(1-sstep(0,.5,u),sstep(SHOT[k]-t0-.3,SHOT[k]-t0,u)*(k===1||k===3?1:0)));
  const who=ski.G.board?'snowboarder':'skier',nar=p.nar=Math.min(R.halfAt(p.s)-1.5,3)/3;let fx={x:S.x,y:S.y,z:S.z,hd:S.hd,v:0,w:0,br:0,st:0,by:0,air:0};
  if(k===0){/* they arrive */
    const D=q=>34*Math.pow(1-clamp(q/4.7,0,1),1.7),path=(q,l1,s1,ph)=>{const d=D(q);return p.at(p.s+s1-d,l1+2.1*nar*Math.sin(d*.24+ph)*Math.min(1,d/9))},ride=(q,l1,s1,ph)=>{const a=path(q,l1,s1,ph),b=path(q+.06,l1,s1,ph),v=Math.hypot(b.x-a.x,b.z-a.z)/.06,hd=v>.15?Math.atan2(b.x-a.x,b.z-a.z):a.hd;const c=path(q+.12,l1,s1,ph),h2=v>.15?Math.atan2(c.x-b.x,c.z-b.z):hd;return{...a,hd,v,ln:clamp(wrap(h2-hd)/.06*v/9.81,-.5,.5)}};
    if(cut){lay(p,true);p.A.userData.hold=1}const a=ride(u,-1.55,2.1,0),b=ride(u-.35,1.75*Math.max(nar,.7),-1.2,2.4),s=path(u,-1.55,2.1,0);s.x-=Math.sin(a.hd)*2.42;s.z-=Math.cos(a.hd)*2.42;putSled(p.sled,s.x,s.z,a.hd,a);putSkier(p.A,a.x,a.z,a.hd,a.ln*.7,.45+.55*sstep(2.6,4.4,u));putSkier(p.B,b.x,b.z,b.hd,b.ln,.9*sstep(2.8,4.4,u));
    poseHurt(p.V,{wave:u<4.6?u+.01:0,look:-.35});fx={...fx,x:a.x,y:V.h(a.x,a.z),z:a.z,hd:a.hd,v:a.v,br:.35+.5*sstep(2.4,4,u)};cam(L(p.s+5.2-u*.16,1.9*nar,1.0+u*.03),L(p.s-4.5+u*.5,-.35,.95-.02*u),44);
    if(u>.5)el.say([`Patrol to base, one ${who} down on ${R.name}.`,1])}
  else if(k===1){/* check you over */
    if(cut){for(const r of[p.A,p.B])for(const q of[-1,1])r.userData.planks[q].visible=false;p.B.userData.poles.forEach(o=>o.visible=false)}
    const put=(r,s,l,face)=>{const a=p.at(p.s+s,l);r.position.set(a.x,V.h(a.x,a.z),a.z);r.rotation.set(0,a.hd+face,0)},wr=u*4.2;put(p.A,.66,.66,-Math.PI/2);put(p.B,-.4,-.68,Math.PI/2);
    poseKneel(p.A,{L:v3(.1+.05*Math.cos(wr),.4+.05*Math.sin(wr),.47),R:v3(-.12,.36,.5),look:.25+.15*Math.sin(u*.9)},.62);poseKneel(p.B,{L:v3(.14,.42,.42),R:v3(-.1,.44+.02*Math.sin(u*2),.5),look:.3},.5);
    p.bn.visible=u>1.6;poseHurt(p.V,{look:.35*Math.sin(u*.7)});cam(L(p.s+.95-u*.2,2.55,1.22-.03*u),L(p.s-.2,-.1,.5),43);el.say(u<2.7?['“What day is it?”',1]:['“Powder day.” You are going to be fine.',1])}
  else{/* down you go */
    if(cut&&k===2){lay(p,false);p.X.visible=false;p.sled.userData.B.visible=true;p.rope.visible=true;p.bn.visible=false;p.B.userData.hold=2;for(const r of[p.A,p.B])for(const q of[-1,1])r.userData.planks[q].visible=true}
    const v=6.4,s=p.s+6+(t-SHOT[1])*v,ln=(s,o=0)=>p.at(s,1.5*nar*Math.sin(s*.115)+o),hd=s=>{const a=ln(s-.8),b=ln(s+.8);return Math.atan2(b.x-a.x,b.z-a.z)},c=ln(s),h=hd(s),sx=Math.sin(h),cz=Math.cos(h);putSled(p.sled,c.x,c.z,h,{x:c.x+sx*2.42,z:c.z+cz*2.42});
    const lean=clamp(wrap(hd(s+1)-hd(s-1))/2*v*v/9.81,-.4,.4);putSkier(p.A,c.x+sx*2.42,c.z+cz*2.42,h,lean*.6,.72);const b=ln(s-4.3),hb=hd(s-4.3);putSkier(p.B,b.x,b.z,hb,lean*.6,.8);
    const e0=v3(0,.2,-1.05).applyEuler(p.sled.rotation).add(p.sled.position),e1=v3(b.x+Math.sin(hb)*.42,V.h(b.x,b.z)+.93,b.z+Math.cos(hb)*.42),d=e1.clone().sub(e0),l=d.length();p.rope.position.copy(e0).addScaledVector(d,.5);p.rope.scale.y=l;p.rope.quaternion.setFromUnitVectors(v3(0,1,0),d.normalize());
    poseHurt(p.V,{sled:1,look:k===2?.3*Math.sin(u):0});fx={...fx,x:c.x+sx*2.4,y:V.h(c.x+sx*2.4,c.z+cz*2.4),z:c.z+cz*2.4,hd:h,v,w:.12,br:.4};
    const loc=(x,y,z)=>v3(c.x+sx*z+cz*x,p.sled.position.y+y-Math.tan(p.sled.rotation.x)*z*.98,c.z+cz*z-sx*x);p.cl=p.cl||loc(0,.8,1);
    if(k===2){const q=sstep(0,5.4,u);cam(loc(lerp(1.7,3.3,q)*Math.max(nar,.75),lerp(1.15,1.5,q),lerp(6.6,1.4,q)),loc(0,.62,lerp(1.4,.2,q)),lerp(46,52,q));el.say(u>.5?['Free ride to the bottom. Keep your arms inside the sled.',1]:['',0])}
    else{const j=Math.sin(t*23)*.006+Math.sin(t*9.1)*.009;{const U=p.V.userData.u;U.bones[U.D.B.Head].scale.setScalar(.01)}cam(loc(.02+j*.6,.66+j,-.5),loc(j,.74,2.4),58);camera.rotation.z+=j*.7;el.say(u>.4?['Best seat on the mountain.',1]:['',0])}}
  ski.rider.visible=false;ski.line.userData.tick(dt,S);ski.fxs.userData.tick(dt,fx);sound.ski(fx);const c=camera.position;ski.ter.userData.follow(c.x,c.z);ski.forest.userData.update(c.x,c.z,3);ski.signs.userData.update(c.x,c.z);ski.lifts.userData.tick&&ski.lifts.userData.tick(dt,c.x,c.z)}
function endPatrol(){const p=ski.pt;if(!p||p.over)return;p.over=true;sound.quiet();ski.cine.say(['',0]);ski.cine.fade(0);ski.on('rescued')}
/* put everything back, whatever was going on */
function patrolOff(){const p=ski.pt;if(p&&p.w){world.remove(p.w);const kill=o=>{if(o.geometry&&!o.geometry.userData.keep)o.geometry.dispose();if(o.skeleton)o.skeleton.dispose();if(o.material)[].concat(o.material).forEach(m=>{if(m.map&&!m.map.keep)m.map.dispose();m.dispose()})};p.w.traverse(kill)}ski.pt=null;if(ski.rider)ski.rider.visible=true;if(ski.gateG)ski.gateG.visible=ski.signs.visible=true;ski.cine&&ski.cine.off()}
