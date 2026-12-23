/* =================== RACING LINE: arrows on the snow along the expert line. Blue hold your speed, orange slow down, red stop =================== */
/* Each point knows how fast you should be there. The colour is how hard you would have to brake, from your speed right now, to make it. */
function makeLine(){
  const U={uS:{value:0},uV:{value:0},uEnd:{value:1e9},uOp:{value:0},uW:{value:0}},m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,extensions:{derivatives:true},polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,
    vertexShader:`attribute float aS,aT,aU,aW;uniform float uW;varying float vS,vT,vU;void main(){vS=aS;vT=mix(aT,aW,uW);vU=aU;vec4 w=modelMatrix*vec4(position,1.);float d=distance(w.xyz,cameraPosition);/* far snow is drawn coarser: float a little higher there */w.y+=.05+d*.0045;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform float uS,uV,uEnd,uOp;varying float vS,vT,vU;
    void main(){float d=vS-uS;if(d<1.2||d>98.)discard;
      float need=(uV*uV-vT*vT*1.18)/(2.*max(d+7.,14.)),o=smoothstep(.3,.8,need),r=max(smoothstep(3.1,3.9,need),smoothstep(uEnd-3.,uEnd,vS));
      vec3 c=mix(mix(vec3(.05,.42,1.),vec3(1.,.5,.02),o),vec3(.9,.05,.09),r);
      float q=(vS+.62*abs(vU))/2.5,f=fract(q),w=fwidth(q),e=max(w,.015),tail=smoothstep(.02,.52,f),ar=tail*(1.-smoothstep(.62-e*.5,.62+e*.5,f));ar=mix(ar,.34,smoothstep(.3,.8,w));
      float x=abs(vU),ed=1.-smoothstep(1.-max(fwidth(vU)*1.5,.06),1.,x);
      float a=(ar*.92+.13)*ed*smoothstep(1.2,5.,d)*(1.-smoothstep(66.,98.,d))*uOp;if(a<.004)discard;
      gl_FragColor=vec4(mix(c,vec3(1.),.22*ar*smoothstep(.5,.62,f)),a);}`});
  const o=new THREE.Mesh(new THREE.BufferGeometry(),m);o.frustumCulled=false;o.renderOrder=2;let X=[],i0=0,far=0,V=null;
  o.userData.set=(R,sim,plan)=>{V=ski.V;const p=sim.pts,cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t),pos=[],aS=[],aT=[],aU=[],aW=[],ix=[];X=[];let L=0;
    /* even steps of about a metre, so the arrows keep their shape */
    for(let i=0;i<p.length-1;i++){const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(p.length-1,i+2)],l=Math.hypot(c.x-b.x,c.z-b.z),n=Math.max(1,Math.round(l/.9));if(l<.02)continue;for(let k=0;k<n;k++){const t=k/n;X.push({x:cr(a.x,b.x,c.x,d.x,t),z:cr(a.z,b.z,c.z,d.z,t),s:lerp(b.s,c.s,t),v:lerp(b.v,c.v,t)})}}
    const W=R.t.glade?.34:.46;let e=1e9;X.forEach((q,i)=>{const a=X[Math.max(0,i-1)],b=X[Math.min(X.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,nx=(b.z-a.z)/l,nz=-(b.x-a.x)/l;if(i)L+=Math.hypot(q.x-X[i-1].x,q.z-X[i-1].z);q.l=L;const T=plan(q.s);let v=0,n=0;for(let k=Math.max(0,i-6);k<Math.min(X.length,i+7);k++){v+=X[k].v;n++}/* watching: colour by what the rider you follow really does */v=q.s>R.L-40?Math.min(v/n,T):v/n;if(q.s>R.L-20&&e>1e8)e=L;
      for(const u of[-1,0,1]){const x=q.x+nx*W*u,z=q.z+nz*W*u;pos.push(x,V.h(x,z),z);aS.push(L);aT.push(T);aW.push(v);aU.push(u)}if(i){const k=i*3;ix.push(k-3,k,k-2,k,k+1,k-2,k-2,k+1,k-1,k+1,k+2,k-1)}});
    o.geometry.dispose();const g=o.geometry=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));for(const[k,a]of[['aS',aS],['aT',aT],['aU',aU],['aW',aW]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,1));g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix),1));U.uEnd.value=e;U.uV.value=0;i0=0};
  /* nearest point on the line; look a little ahead of the last one, search everywhere if lost */
  const near=S=>{const d=i=>(X[i].x-S.x)**2+(X[i].z-S.z)**2;let b=i0,bd=d(b);const a=Math.max(0,i0-40),z=Math.min(X.length,i0+60);for(let i=a;i<z;i++)if(d(i)<bd){bd=d(i);b=i}if(bd>900&&--far<0){far=20;for(let i=0;i<X.length;i+=3)if(d(i)<bd){bd=d(i);b=i}}return b};
  o.userData.tick=(dt,S)=>{if(!X.length)return;const on=ski.cfg.line&&!ski.free&&ski.mode!=='done'&&ski.mode!=='patrol';U.uOp.value+=((on?1:0)-U.uOp.value)*(1-Math.exp(-dt*6));o.visible=U.uOp.value>.01;if(!o.visible)return;U.uW.value=ski.mode==='watch'?1:0;
    i0=near(S);const q=X[i0],n=X[Math.min(X.length-1,i0+1)],l=Math.hypot(n.x-q.x,n.z-q.z)||1;U.uS.value=q.l+((S.x-q.x)*(n.x-q.x)+(S.z-q.z)*(n.z-q.z))/l;U.uV.value+=(S.v-U.uV.value)*(1-Math.exp(-dt*7))};
  return o}
