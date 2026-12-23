/* =================== GEAR: skis and boards. One spec drives the shape you see, the picture in the rack and how it rides =================== */
/* W: tip, waist, tail in mm. L: length in cm. R: sidecut radius in m. ta, tb: share of the length used by the tip and tail curves.
   b: grip on hard snow, quick turns, float, steady at speed, easy to ride, each 0 to 10 */
const SKIS={
  carve:{n:'Carving',d:'Narrow waist and a deep hourglass shape. Lay it on edge and it turns for you on groomed snow.',lv:'Any level, best on groomed trails',W:[126,72,108],L:170,R:14,ta:.1,tb:.03,b:[9,8.5,2,7,7],p:'camber',c:'blaze',art:'slash',mu:.96,pop:1.04},
  race:{n:'Race',d:'A giant slalom ski: long, stiff and narrow. Glued to ice at speed, stubborn when you go slow.',lv:'Advanced',W:[103,66,87],L:185,R:25,ta:.085,tb:.025,b:[10,4.5,1,10,2],p:'camber',c:'bone',art:'race',mu:.88,pop:1.06},
  all:{n:'All mountain',d:'The one-pair answer. Holds on groomed snow and still floats when you wander off it.',lv:'Any level',W:[130,90,117],L:177,R:17,ta:.13,tb:.05,b:[7,7,6,7,8],p:'tip',c:'cobalt',art:'topo',mu:1,pop:1},
  mogul:{n:'Mogul',d:'Skinny and almost straight, so it snaps from bump to bump. Not much help anywhere else.',lv:'Advanced',W:[97,66,86],L:174,R:21,ta:.1,tb:.03,b:[6,10,2.5,5,4],p:'camber',c:'gold',art:'dots',mu:1,pop:1.05},
  pow:{n:'Powder',d:'Wide as a water ski with curved up ends. Surfs over deep snow, feels vague on ice.',lv:'Intermediate and up',W:[142,116,132],L:184,R:22,ta:.2,tb:.13,b:[3.5,5.5,10,6.5,6],p:'rocker',c:'pine',art:'drift',mu:1.05,pop:.98},
  park:{n:'Park twin tip',d:'Turned up at both ends to land and ski backwards. Playful, springy, easy to swing around.',lv:'Any level',W:[118,86,112],L:171,R:18,ta:.12,tb:.11,twin:1,b:[5.5,8,5,5.5,8],p:'camber',c:'ink',art:'patch',mu:1.01,pop:1.28}};
const BOARDS={
  all:{n:'All mountain',d:'Goes anywhere, forgives most things. The board to start on and the one many riders keep.',lv:'Any level',W:[294,252,294],L:158,R:7.9,ta:.13,tb:.12,twin:1,b:[7,7,6,7,8],p:'tip',c:'pine',art:'topo',mu:1,pop:1},
  carve:{n:'Carving',d:'Long edge, wide waist so your boots never drag. Draws deep trenches on groomed snow.',lv:'Advanced',W:[306,264,300],L:163,R:10.5,ta:.1,tb:.07,twin:1,b:[9.5,5.5,3,9,3.5],p:'camber',c:'blaze',art:'slash',mu:.94,pop:1.05},
  free:{n:'Freeride',d:'Stiff, with a longer nose that points one way: down. For steep, fast and ungroomed.',lv:'Advanced',W:[302,256,290],L:162,R:8.6,ta:.17,tb:.09,twin:1,m:.42,b:[8,6,7.5,8.5,5],p:'tip',c:'ink',art:'ridge',mu:.98,pop:1.02},
  pow:{n:'Powder swallowtail',d:'Big nose and a split tail that sinks, so the front rides high in deep snow.',lv:'Intermediate and up',W:[318,268,284],L:156,R:7.6,ta:.2,tb:.05,sw:.17,m:.38,b:[4.5,7,10,6,6],p:'tip',c:'gold',art:'sun',mu:1.04,pop:.96},
  park:{n:'Park twin',d:'Same shape both ways and soft to flex. Made for jumps, spins and messing about.',lv:'Any level',W:[290,250,290],L:153,R:7.4,ta:.12,tb:.12,twin:1,b:[5.5,9,4.5,5,9],p:'flat',c:'cobalt',art:'patch',mu:1.02,pop:1.3}};
/* t, l: share of the length that curves up at the tip and tail. c: arch in the middle. v: change to each score */
const PROF={camber:{n:'Camber',bn:'Camber',s:'Arched in the middle. Strongest grip, and it springs out of a turn.',t:.11,l:.05,c:1,v:[1.2,-.6,-1,.5,-1.2],pop:.1},
  tip:{n:'Rocker tip',bn:'Hybrid',s:'Arched in the middle, curved up early at the front. Good grip, more float.',t:.24,l:.09,c:.75,v:[0,0,0,0,0],pop:0},
  flat:{n:'Flat',bn:'Flat',s:'Sits flat on the snow. Steady, and hard to catch an edge.',t:.13,l:.13,c:0,v:[-.5,.4,.3,-.3,.7],pop:-.02},
  rocker:{n:'Full rocker',bn:'Rocker',s:'Curved up at both ends like a banana. Floats and swivels, grips the least.',t:.38,l:.3,c:-.5,v:[-1.5,1,1.5,-1,.6],pop:-.1}};
const LENS={'-1':'Shorter',0:'Standard',1:'Longer'},LV=[.3,-1,.7,1,-.6],TRAITS=['Grip on hard snow','Quick turns','Float in powder','Steady at speed','Easy to ride'];
/* top sheets: base, accent, lettering */
const COLS={cobalt:['#1b55a8','#7fd0ff','#ffffff'],blaze:['#d5402a','#ffb23e','#fff6e5'],pine:['#1c6047','#b9e36c','#f3f7e8'],gold:['#eaaa20','#20303f','#20303f'],bone:['#ebe6d8','#d5402a','#1b2733'],ink:['#1b2128','#5fd0c5','#ffffff']};
/* jackets: hue, saturation and lightness gain applied to the red parts of the jacket */
const JKT={sun:['#eda81c',41,1.05,1.5],teal:['#1f9a92',176,.8,1.15],red:['#c3242b',null,1,1],plum:['#74408f',283,.55,1.05],sky:['#3f8fd6',208,.85,1.35]};

const gearKey=c=>c.board?'b_'+c.sb:'s_'+c.sk,gearList=b=>b?BOARDS:SKIS;
/* everything the game needs to know about the chosen setup */
function gearOf(c){const set=gearList(c.board),k=set[c.board?c.sb:c.sk]?(c.board?c.sb:c.sk):'all',s=set[k],t=(c.tune||{})[(c.board?'b_':'s_')+k]||{},prof=PROF[t.p]?t.p:s.p,ln=t.l||0,col=COLS[t.c]?t.c:s.c,a=PROF[prof],d=PROF[s.p],f=1+ln*.042;
  const b=s.b.map((v,i)=>clamp(v+a.v[i]-d.v[i]+ln*LV[i],.5,10)),[e,q,fl,fs,ez]=b,bd=!!c.board;
  return{...s,k,board:bd,prof,ln,col,b,len:Math.round(s.L*f),m:s.m||.46,R:s.R*(1+ln*.05),pop:s.pop+a.pop-d.pop,
    qk:.62+.055*q,vs:9+1.7*fs,fl:fl/10,ez:ez/10,bump:.62+.042*q,
    grip:n=>n==='powder'?.8+.03*fl:n==='ice'?Math.pow(.78+.034*e,1.8)*(bd?.9:1):n==='slush'?.86+.012*e+.01*fl:.78+.034*e,
    id:[bd,k,prof,ln,col].join('-')}}
const profName=(p,b)=>PROF[p][b?'bn':'n'];

/* ---------- shape: half width and rise along the length, a runs from 0 at the tail to 1 at the tip ---------- */
function halfW(G,a){const[wt,ww,wl]=G.W,t1=1-G.ta,t0=G.tb,m=G.m||.46,rd=(u,k=2.3)=>Math.sqrt(Math.max(0,1-Math.pow(clamp(u,0,1),k)));
  if(a>t1)return wt/2000*rd((a-t1)/G.ta,G.ta>.15?1.9:2.3);if(a<t0)return wl/2000*(G.twin?rd((t0-a)/t0):G.sw?1-.12*((t0-a)/t0)**2:Math.sqrt(1-.5*((t0-a)/t0)**2));
  const u=a>m?(a-m)/(t1-m):(m-a)/(m-t0);return(ww+((a>m?wt:wl)-ww)*u*u)/2000}
function riseY(G,a,big=0){const p=PROF[G.prof],up=(x,w,h)=>{const u=(x-(1-w))/w;return u>0?h*u*u*(big?1:.75+.25*u):0},hT=G.board?.085:.1,hL=G.twin?(G.board?.08:.07):p.l>.2?.05:.012,mid=Math.max(0,Math.cos((a-.48)*Math.PI*1.18));
  return up(a,Math.max(p.t,G.ta),hT)+up(1-a,Math.max(p.l,G.twin?G.tb:.04),hL)+(big?p.c*mid*mid*.03*big:0)}

/* ---------- top sheet artwork, painted once per setup. y runs down from the tip ---------- */
function paintTop(g,w,h,G){const[B,A,I]=COLS[G.col],r=rng(7+G.art.length*13),rot=(t,x,y,s,c,al=1)=>{g.save();g.translate(x,y);g.rotate(-Math.PI/2);g.font=`800 ${s}px Overpass, sans-serif`;g.textAlign='center';g.textBaseline='middle';g.globalAlpha=al;g.fillStyle=c;g.fillText(t,0,s*.06);g.restore()};
  g.fillStyle=B;g.fillRect(0,0,w,h);g.fillStyle=A;g.strokeStyle=A;const D={
    slash(){for(const[y0,n,d]of[[h*.06,7,1],[h*.72,9,-1]])for(let i=0;i<n;i++){g.globalAlpha=1-i/n*.85;const y=y0+i*h*.027,t=h*.016*(1-i/n*.6);g.beginPath();g.moveTo(0,y+w*.8*(d>0?1:0));g.lineTo(w,y+w*.8*(d>0?0:1));g.lineTo(w,y+w*.8*(d>0?0:1)+t);g.lineTo(0,y+w*.8*(d>0?1:0)+t);g.fill()}},
    race(){g.fillRect(0,h*.7,w,h*.3);g.fillRect(0,0,w,h*.13);g.fillStyle=I;g.fillRect(0,h*.135,w,h*.006);g.fillRect(0,h*.688,w,h*.006);g.fillStyle=B;for(let i=0;i<10;i++)for(let j=0;j<4;j++)if((i+j)%2)g.fillRect(j*w/4,h*.9+i*w/4,w/4,w/4)},
    topo(){g.lineWidth=Math.max(1.5,w*.022);for(const[cx,cy,n,s]of[[.3,.16,9,1],[.8,.47,7,.8],[.25,.83,9,1.05]])for(let i=1;i<=n;i++){g.globalAlpha=.95-i*.075;g.beginPath();for(let q=0;q<=48;q++){const t=q/48*Math.PI*2,k=i*w*.13*s*(1+.22*Math.sin(t*2+cy*9)+.12*Math.sin(t*3+i*.35));q?g.lineTo(cx*w+k*Math.cos(t),cy*h+k*1.5*Math.sin(t)):g.moveTo(cx*w+k*Math.cos(t),cy*h+k*1.5*Math.sin(t))}g.stroke()}},
    dots(){const s=w/4;for(let j=0;j<h/s;j++)for(let i=0;i<=4;i++){const a=j*s/h,k=s*.46*(.18+.82*Math.abs(a-.5)*2);g.beginPath();g.arc(i*s+(j%2?s/2:0),j*s,k,0,7);g.fill()}},
    drift(){for(let i=0;i<9;i++){g.globalAlpha=.16+.09*i;const y=h*(.5+i*.055);g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=w/16)g.lineTo(x,y+Math.sin(x/w*3.4+i*1.1)*w*.32+Math.sin(x/w*7+i)*w*.07);g.lineTo(w,h);g.fill()}g.globalAlpha=1;for(let i=0;i<16;i++){g.beginPath();g.arc(r()*w,h*(.05+r()*.4),w*(.015+r()*.035),0,7);g.fill()}},
    patch(){const C=[A,I,B,A,'#e8542f'];let y=0,i=0;while(y<h){const k=h*(.035+r()*.09),x=w*(.25+r()*.5);g.globalAlpha=y>h*.36&&y<h*.62?.22:1;g.fillStyle=C[(r()*5)|0];g.fillRect(0,y,x,k);g.fillStyle=C[(r()*5)|0];g.fillRect(x,y,w-x,k);y+=k;i++}},
    ridge(){for(let i=0;i<6;i++){g.globalAlpha=.2+.14*i;const y=h*(.12+i*.15);g.beginPath();g.moveTo(0,y+h*.16);let x=0,q=y;g.lineTo(0,q);while(x<w){x+=w*(.12+r()*.16);q=y+(r()-.5)*w*.62;g.lineTo(Math.min(w,x),q)}g.lineTo(w,y+h*.16);g.fill()}},
    sun(){for(let i=11;i>0;i--){g.fillStyle=i%2?A:B;g.beginPath();g.arc(w/2,h*.2,w*.105*i,0,7);g.fill()}g.fillStyle=A;for(let i=0;i<5;i++)g.fillRect(0,h*(.8+i*.035),w,h*(.018-i*.0028))}};
  g.save();D[G.art]();g.restore();
  /* wordmark, on a clear band so it always reads */
  g.globalAlpha=.94;g.fillStyle=B;const y0=G.board?.27:.24,y1=G.board?.75:.73;g.fillRect(0,h*y0,w,h*(y1-y0));g.globalAlpha=1;rot('THE COUNTRY CLUB',w*(G.board?.42:.5),h*(y0+y1)/2,G.board?w*.15:w*.44,I);if(G.board)rot(G.n.replace(/ (twin|swallowtail)$/,''),w*.73,h*(y0+y1)/2,w*.105,A)}
/* tops are cached: the rack, the side panel and the 3D model share them */
const TOPS=new Map();function topOf(G){const k=[G.board,G.k,G.col].join();let c=TOPS.get(k);if(!c){const[cv,g]=cnv(G.board?320:112,1024);paintTop(g,cv.width,1024,G);TOPS.set(k,c=cv)}return c}
/* flat picture, tip up, at a true scale of px per metre. cx is the middle of the ski, y1 the snow line */
function drawFlat(g,G,cx,y1,px){const L=G.len/100*px,mw=Math.max(...G.W)/2000,n=90,ca=i=>.5-.5*Math.cos(Math.PI*i/n),e=a=>y1-a*L,nt=(G.sw||0)*px;g.save();g.beginPath();
  for(let i=0;i<=n;i++){const a=ca(i);g.lineTo(cx-halfW(G,a)*px,e(a))}for(let i=n;i>=0;i--){const a=ca(i);g.lineTo(cx+halfW(G,a)*px,e(a))}if(nt)g.lineTo(cx,y1-nt);g.closePath();
  g.save();g.clip();g.drawImage(topOf(G),cx-mw*px,y1-L,mw*2*px,L);const s=g.createLinearGradient(cx-mw*px,0,cx+mw*px,0);s.addColorStop(0,'rgba(0,0,0,.34)');s.addColorStop(.22,'rgba(255,255,255,.2)');s.addColorStop(.6,'rgba(255,255,255,0)');s.addColorStop(1,'rgba(0,0,0,.28)');g.fillStyle=s;g.fillRect(cx-mw*px,y1-L,mw*2*px,L);g.restore();
  g.lineWidth=Math.max(1,px*.004);g.strokeStyle='rgba(10,18,26,.55)';g.stroke();g.restore()}

/* ---------- 3D: a plank with a real outline. group 0 is the top sheet, group 1 the edges and base ---------- */
function plankGeo(G){const L=G.len/100,N=72,C=6,mw=Math.max(...G.W)/2000,P=[],N3=[],U=[],top=[],rest=[],th=a=>(G.board?.011:.016)*(.45+.55*Math.sin(Math.PI*clamp(a,.02,.98))),pt=(a,u)=>{const nt=G.sw?G.sw*(1-Math.abs(u))*clamp(1-a/.2,0,1):0;return[halfW(G,a)*u,riseY(G,a),(a-.5)*L+nt]},vert=(p,n,uv)=>{P.push(...p);N3.push(...n);U.push(...uv);return P.length/3-1};
  const rows=[];for(let i=0;i<=N;i++){let a=i/N;/* finer rows where the ends curve in */a=.5-.5*Math.cos(Math.PI*(a*.86+.07))/Math.cos(Math.PI*.07);rows.push(clamp(a,0,1))}
  const quad=(o,a,b,c,d)=>o.push(a,b,c,b,d,c),sl=a=>{const d=.004;return(riseY(G,Math.min(1,a+d))-riseY(G,Math.max(0,a-d)))/(2*d*L)};
  let pt0=null,pb=null,ps=[null,null];
  for(const a of rows){const m=sl(a),l=Math.hypot(1,m),ny=1/l,nz=-m/l,tr=[],br=[];
    for(let j=0;j<=C;j++){const u=j/C*2-1,p=pt(a,u),t=th(a)*(1-.25*u*u);tr.push(vert([p[0],p[1]+t,p[2]],[u*.18,ny,nz],[.5-p[0]/(2*mw),p[2]/L+.5]));br.push(vert(p,[0,-ny,-nz],[0,0]))}
    const sd=[-1,1].map(s=>{const p=pt(a,s),t=th(a)*.75;return[vert(p,[s,0,0],[0,0]),vert([p[0],p[1]+t,p[2]],[s,0,0],[0,0])]});
    if(pt0)for(let j=0;j<C;j++){quad(top,pt0[j],tr[j],pt0[j+1],tr[j+1]);quad(rest,pb[j],pb[j+1],br[j],br[j+1])}
    if(ps[0]){quad(rest,ps[0][0],sd[0][0],ps[0][1],sd[0][1]);quad(rest,ps[1][0],ps[1][1],sd[1][0],sd[1][1])}pt0=tr;pb=br;ps=sd}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N3,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex([...top,...rest]);g.addGroup(0,top.length,0);g.addGroup(top.length,rest.length,1);return g}
function plankMesh(G){const t=ctex(topOf(G));t.anisotropy=ANI;const m=new THREE.Mesh(plankGeo(G),[std(0xffffff,{map:t,roughness:.24,metalness:.05}),std(0x9aa3ab,{roughness:.32,metalness:.55,side:THREE.DoubleSide})]);m.castShadow=true;return m}
