"""Turn raw OpenStreetMap, USGS 3DEP elevation and USGS imagery (see fetch_osm.py and fetch_usgs.py) into data/venues/*.
usage: python3 tools/build_venues.py RAW_DIR [venue ...]"""
import json,sys,os,math
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
RAW=sys.argv[1];OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','venues');os.makedirs(OUT,exist_ok=True)
YD=1.0936133
from venue_notes import VENUES,TRAIL_NOTES,HOLE_NOTES,CARDS
only=sys.argv[2:] or list(VENUES)

def blur(a,r):
    for ax in (0,1):
        p=np.pad(a,[(r+1,r) if i==ax else (0,0) for i in range(2)],'edge').cumsum(ax)
        n=a.shape[ax];s=[slice(None)]*2;t=[slice(None)]*2;s[ax]=slice(2*r+1,2*r+1+n);t[ax]=slice(0,n);a=(p[tuple(s)]-p[tuple(t)])/(2*r+1)
    return a
def png16(h,base,q,path):
    v=np.clip(np.round((h-base)/q),0,65535).astype(np.uint16);o=np.zeros(h.shape+(3,),'u1');o[...,0]=v>>8;o[...,1]=v&255;Image.fromarray(o).save(path,optimize=True)
def feats(img):
    f=img.astype('f4');l=f.mean(2);m=blur(l,2);sd=np.sqrt(np.maximum(blur(l*l,2)-m*m,0))
    c=[blur(f[...,i],1) for i in range(3)]+[blur(f[...,i],4) for i in range(3)]+[sd,blur(sd,3)]
    s=c[0]+c[1]+c[2]+1;c+=[c[0]/s*255,c[1]/s*255,m*m/255];return np.stack(c,-1)
def lda(F,pos,neg):
    """probability-like score of the negative class (forest)"""
    rng=np.random.default_rng(1)
    def pick(m):
        i=np.argwhere(m);i=i[rng.choice(len(i),min(len(i),40000),False)];return F[i[:,0],i[:,1]]
    a,b=pick(pos),pick(neg);Sw=np.cov(a.T)+np.cov(b.T)+np.eye(F.shape[-1])*.5;w=np.linalg.solve(Sw,b.mean(0)-a.mean(0));c=(w@a.mean(0)+w@b.mean(0))/2;k=4/max(1e-6,w@b.mean(0)-w@a.mean(0))
    print('   separation: grass ok %.2f forest ok %.2f'%((a@w<c).mean(),(b@w>c).mean()))
    return 1/(1+np.exp(-np.clip((F@w-c)*k,-30,30)))
class Grid:
    def __init__(s,x0,z0,d,a):s.x0,s.z0,s.d,s.a=x0,z0,d,a
    def __call__(s,x,z):
        nz,nx=s.a.shape;fx=np.clip((np.asarray(x,float)-s.x0)/s.d,0,nx-1.001);fz=np.clip((np.asarray(z,float)-s.z0)/s.d,0,nz-1.001);i=fx.astype(int);j=fz.astype(int);u=fx-i;v=fz-j;a=s.a
        return (a[j,i]*(1-u)+a[j,i+1]*u)*(1-v)+(a[j+1,i]*(1-u)+a[j+1,i+1]*u)*v
def resample(p,step):
    p=np.asarray(p,float);d=np.hypot(*np.diff(p,axis=0).T);keep=np.r_[True,d>1e-6];p=p[keep];c=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
    n=max(2,int(round(c[-1]/step))+1);s=np.linspace(0,c[-1],n);return np.stack([np.interp(s,c,p[:,0]),np.interp(s,c,p[:,1])],1),c[-1]
def smooth(p,n=2):
    p=np.asarray(p,float)
    for _ in range(n):
        q=p.copy();q[1:-1]=.25*p[:-2]+.5*p[1:-1]+.25*p[2:];p=q
    return p
R1=lambda p,n=1:[[round(float(a),n),round(float(b),n)] for a,b in p]

def common(k):
    M=json.load(open(f'{RAW}/{k}.meta.json'));L=lambda n:np.load(f'{RAW}/{k}.{n}.npy');near,far=L('near').astype('f8'),L('far').astype('f8')
    el=json.load(open(f'{RAW}/{k}.osm.json'))['elements']
    P=lambda e:np.array([((g['lon']-M['clon'])*M['kx'],-(g['lat']-M['clat'])*M['kz']) for g in e['geometry']])
    return M,near,far,L('nimg'),L('fimg'),el,P
def raster(shape,x0,z0,s,draw):
    im=Image.new('L',(shape[1],shape[0]),0);d=ImageDraw.Draw(im);f=lambda p:[((x-x0)/s,(z-z0)/s) for x,z in p];draw(d,f,s);return np.asarray(im)>127
def shade(h,d,az=315,el=40,ex=1.4):
    gz,gx=np.gradient(h*ex,d);n=1/np.sqrt(gx*gx+gz*gz+1);a=math.radians(az);e=math.radians(el);lx,lz=math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e);return np.clip((-gx*lx-gz*lz+math.sin(e))*n,0,1)

SIGN={'novice':'green','easy':'green','intermediate':'blue','advanced':'black','expert':'double','freeride':'double','extreme':'double'}
def ski(k):
    V=VENUES[k];M,near,far,nimg,fimg,el,P=common(k);d,x0,z0=M['step'],M['x0'],M['z0'];H=Grid(x0,z0,d,near);ik=M['imgk'];s=d/ik;ix0,iz0=x0-d/2+s/2,z0-d/2+s/2
    ways,areas,lifts,bld=[],[],[],[];X1,Z1=-x0,-z0
    for e in el:
        t=e.get('tags',{})
        if e['type']!='way' or 'geometry' not in e:continue
        p=P(e);c=p.mean(0)
        if not(x0<c[0]<X1 and z0<c[1]<Z1):continue
        if t.get('piste:type') in('downhill','snow_park'):
            closed=len(p)>3 and np.hypot(*(p[0]-p[-1]))<1
            (areas if closed or t.get('area')=='yes' else ways).append(((t.get('name') or t.get('piste:name') or '').replace('Genghis Kahn','Genghis Khan') or None,SIGN.get(t.get('piste:difficulty'),'blue'),p,t))
        elif t.get('aerialway') in('chair_lift','gondola','t-bar','platter','magic_carpet'):lifts.append((t.get('name') or 'Lift',t['aerialway'],p,t))
        elif t.get('building'):bld.append(p)
    if 'keep' in V:
        ways=[w for w in ways if V['keep'](w[0],w[2],M)];lifts=[l for l in lifts if V['keep'](l[0],l[2],M)];areas=[a for a in areas if V['keep'](a[0],a[2],M)]
    # merge same-name ways into downhill chains
    chains=[];by={}
    for w in ways:
        p=w[2]
        if H(*p[0])<H(*p[-1]):p=p[::-1]
        by.setdefault((w[0] or '',w[1]),[]).append((p,w[3]))
    for (n,sg),L in by.items():
        L=[(p,t) for p,t in L];go=True
        while go:
            go=False
            for i in range(len(L)):
                for j in range(len(L)):
                    if i!=j and np.hypot(*(L[i][0][-1]-L[j][0][0]))<25:L[i]=(np.vstack([L[i][0],L[j][0]]),L[i][1]);L.pop(j);go=True;break
                if go:break
        L.sort(key=lambda q:-np.hypot(*np.diff(q[0],axis=0).T).sum())
        for i,(p,t) in enumerate(L):chains.append(dict(n=n,sign=sg,p=p,t=t,main=i==0 and bool(n)))
    # forest from imagery
    F=feats(nimg);shp=nimg.shape[:2];B=lambda dr:raster(shp,ix0,iz0,s,dr)
    core=B(lambda D,f,s:[D.line(f(c['p']),fill=255,width=max(1,int(9/s))) for c in chains if c['t'].get('gladed') not in('yes','true')])
    wide=B(lambda D,f,s:[D.line(f(c['p']),fill=255,width=int(130/s)) for c in chains]+[D.line(f(l[2]),fill=255,width=int(60/s)) for l in lifts]+[D.polygon(f(b),fill=255) for b in bld])
    lum=nimg.mean(2);neg=(~wide)&((lum<62) if V.get('open') else (F[...,8-1]<40));built=blur(B(lambda D,f,s:[D.polygon(f(b),fill=255) for b in bld]).astype('f4'),3)>.02
    f=blur(lda(F,core,neg),1);
    if V.get('open'):f=np.where(blur(lum.astype('f4'),1)>88,f*.25,f)
    f=np.clip((f-.35)/.35,0,1);f[built]=0
    clear=B(lambda D,f_,s:[D.line(f_(c['p']),fill=255,width=max(2,int((9 if c['t'].get('gladed') in('yes','true') else 15)/s))) for c in chains])
    lane=B(lambda D,f_,s:[D.line(f_(l[2]),fill=255,width=max(2,int(13/s))) for l in lifts])
    f=np.where(clear|lane,0,f);fo=Grid(ix0,iz0,s,f)
    # trails
    T=[]
    for c in chains:
        p,Lm=resample(c['p'],10);p=smooth(p,2)
        if Lm<40:continue
        tn=np.gradient(p,axis=0);tn/=np.hypot(*tn.T)[:,None]+1e-9;nr=np.stack([tn[:,1],-tn[:,0]],1);W=[]
        for sd in(1,-1):
            w=np.full(len(p),32.);done=np.zeros(len(p),bool)
            for q in np.arange(3,33,1.5):
                v=fo(p[:,0]+nr[:,0]*sd*q,p[:,1]+nr[:,1]*sd*q)>.45;w[v&~done]=q;done|=v
            W.append(np.convolve(np.pad(np.clip(w,4.5,32),2,'edge'),np.ones(5)/5,'valid'))
        y=H(p[:,0],p[:,1]);ds=np.hypot(*np.diff(p,axis=0).T);s_=np.r_[0,np.cumsum(ds)];g=np.arange(0,s_[-1],5);yy=np.interp(g,s_,y);w=min(6,max(1,len(g)//3));sl=(yy[:-w]-yy[w:])/(5*w) if len(g)>w else np.array([0.]);deg=np.degrees(np.arctan(sl))
        dx,dz=p[-1]-p[0];asp=(math.degrees(math.atan2(dx,-dz))+360)%360;gl=c['t'].get('gladed') in('yes','true');mg=c['t'].get('piste:grooming') in('mogul','backcountry') or c['sign']=='double'
        T.append(dict(n=c['n'],sign=c['sign'],main=c['main'],p=R1(p),wl=[round(float(v),1) for v in W[0]],wr=[round(float(v),1) for v in W[1]],len=round(float(np.hypot(ds,np.diff(y)).sum())),vert=round(float(y.max()-y.min())),top=round(float(y[0])),avg=round(float(np.degrees(np.arctan2(y[0]-y[-1],s_[-1]))),1),max=round(float(deg.max()),1),maxAt=round(float(g[deg.argmax()]/s_[-1]),2),width=round(float(np.median(W[0]+W[1]))),narrow=round(float((W[0]+W[1])[1:-1].min() if len(p)>2 else (W[0]+W[1]).min())),asp=round(asp),glade=gl,mog=bool(mg and c['t'].get('piste:grooming')!='classic')))
    named=[t for t in T if t['main']];ids={}
    for i,t in enumerate(T):t['id']=i
    for t in T:
        e=np.array(t['p'][-1]);nx=[]
        for u in named:
            if u is t:continue
            q=np.array(u['p']);D=np.hypot(*(q-e).T);j=int(D.argmin())
            if D[j]<32 and j<len(q)*.7 and len(q)-j>8:nx.append((D[j]+(0 if j<4 else 12),u['id']))
        t['next']=[i for _,i in sorted(nx)[:3]]
        if t['main'] and t['n'] in TRAIL_NOTES.get(k,{}):t['note']=TRAIL_NOTES[k][t['n']]
    base=math.floor(min(near.min(),far.min()))-2;q=.1
    png16(near,base,q,f'{OUT}/{k}-near.png');png16(far,base,q,f'{OUT}/{k}-far.png');Image.fromarray((np.round(f*4)/4*255).astype('u1')).save(f'{OUT}/{k}-forest.png',optimize=True)
    # far forest: same darkness rule, coarse, blended with near forest where known
    fl=blur(fimg.astype('f4').mean(2),1)
    # far photo has its own exposure: pick the brightness that gives the same tree cover as the near mask where they overlap
    fx=M['f0']-M['fstep']/4+np.arange(fl.shape[1])*M['fstep']/2;X,Z=np.meshgrid(fx,fx);iv=(X>ix0)&(X<ix0+s*(f.shape[1]-1))&(Z>iz0)&(Z<iz0+s*(f.shape[0]-1));cov=fo(X[iv],Z[iv]).mean();th=np.quantile(fl[iv],cov);print('   far threshold %.0f cover %.2f'%(th,cov))
    snowy=np.clip((th-fl)/25+.5,0,1);Image.fromarray((np.round(snowy*8)/8*255).astype('u1')).save(f'{OUT}/{k}-farforest.png',optimize=True)
    J=dict(id=k,kind='ski',name=V['name'],where=V['where'],lat=M['clat'],lon=M['clon'],base=base,q=q,near=dict(x0=x0,z0=z0,d=d),far=dict(x0=M['f0'],z0=M['f0'],d=M['fstep']),forest=dict(x0=ix0,z0=iz0,d=s),farforest=dict(x0=M['f0']-M['fstep']/4,z0=M['f0']-M['fstep']/4,d=M['fstep']/2),
        trails=T,areas=[dict(n=a[0],sign=a[1],p=R1(a[2])) for a in areas],lifts=[dict(n=l[0],t=l[1],p=R1(l[2]),y=[round(float(H(*q)),1) for q in l[2]]) for l in lifts],bld=[R1(b) for b in bld if np.hypot(*(b.max(0)-b.min(0)))>7],blurb=V['blurb'],start=V['start'],credit='Trails, lifts and buildings: © OpenStreetMap contributors, ODbL. Elevation and tree cover: U.S. Geological Survey.')
    J['bounds']=V.get('bounds') or [min(q[0] for t in named for q in t['p'])-120,min(q[1] for t in named for q in t['p'])-120,max(q[0] for t in named for q in t['p'])+120,max(q[1] for t in named for q in t['p'])+120]
    json.dump(J,open(f'{OUT}/{k}.json','w'),separators=(',',':'),ensure_ascii=False)
    # map picture: shaded winter relief
    sh=np.asarray(Image.fromarray((shade(near,d)*255).astype('u1')).resize((shp[1],shp[0]),Image.BICUBIC))/255.
    snow=np.array([250,253,255.]);wood=np.array([72,108,98.]);c=snow*(1-f[...,None]*.8)+wood*f[...,None]*.8;c=c*np.clip(.34+.68*sh[...,None]/.643,.45,1.12);im=Image.fromarray(np.clip(c,0,255).astype('u1'))
    b=J['bounds'];w=1400;im=im.crop([int((b[0]-ix0)/s),int((b[1]-iz0)/s),int((b[2]-ix0)/s),int((b[3]-iz0)/s)]);im=im.resize((w,int(w*im.height/im.width)),Image.LANCZOS);im.save(f'{OUT}/{k}-map.jpg',quality=82)
    n=len(named);print(k,'named',n,{g:sum(t['sign']==g for t in named) for g in('green','blue','black','double')},'lifts',len(lifts),'bld',len(J['bld']),'forest %.2f'%f.mean())
    for t in sorted(named,key=lambda t:-t['vert'])[:6]:print('   ',t['n'],t['sign'],t['len'],'m',t['vert'],'vert avg',t['avg'],'max',t['max'],'w',t['width'],t['narrow'],'next',[T[i]['n'] for i in t['next']])

def golf(k):
    V=VENUES[k];M,near,far,nimg,fimg,el,P=common(k);d,x0,z0=M['step'],M['x0'],M['z0'];s=d;far[(np.abs(far)>9000)|(far<-50)]=0
    B=lambda dr:raster(near.shape,x0,z0,s,dr);G={c:[] for c in('green','fairway','bunker','tee','water','path','wood')};holes=[];bld=[];coast=[];roads=[];bound=None
    def rings(e):
        if e['type']=='way':return [P(e)] if e.get('geometry') else []
        segs=[P(dict(geometry=m['geometry'])) for m in e.get('members',[]) if m.get('role')!='inner' and m.get('geometry')];out=[]
        while segs:
            c=segs.pop(0);go=True
            while go and np.hypot(*(c[0]-c[-1]))>1:
                go=False
                for i,q in enumerate(segs):
                    if np.hypot(*(q[0]-c[-1]))<1:c=np.vstack([c,q[1:]]);segs.pop(i);go=True;break
                    if np.hypot(*(q[-1]-c[-1]))<1:c=np.vstack([c,q[::-1][1:]]);segs.pop(i);go=True;break
            out.append(c)
        return out
    for e in el:
        t=e.get('tags',{});g=t.get('golf')
        if e['id']==V['osm']:bound=rings(e);continue
    big=lambda p:p[:,0].max()>x0 and p[:,0].min()<-x0 and p[:,1].max()>z0 and p[:,1].min()<-z0
    for e in el:
        t=e.get('tags',{});g=t.get('golf')
        if e['type']=='node':continue
        for p in rings(e):
            if not big(p):continue
            if g=='hole':
                if V['hole'](t,p,M):holes.append((int(t['ref']),t,p))
            elif g in('green','fairway','bunker','tee'):G[g].append(p)
            elif g and 'green' in g:G['green'].append(p)
            elif g in('water_hazard','lateral_water_hazard') or t.get('natural')=='water' or t.get('waterway')=='riverbank':G['water'].append(p)
            elif g in('cartpath','path') :G['path'].append(p)
            elif t.get('natural')=='coastline':coast.append(p)
            elif t.get('natural')=='wood' or t.get('landuse')=='forest':G['wood'].append(p)
            elif t.get('building'):bld.append(p)
            elif t.get('highway') in('residential','secondary','tertiary','primary','unclassified','service','trunk'):roads.append(p)
    def poly(L):return B(lambda D,f,s:[D.polygon(f(p),fill=255) for p in L if len(p)>2])
    grass=poly(G['fairway']+G['green']+G['tee']);wood=poly(G['wood']);course=poly(bound);water=poly(G['water']);road=B(lambda D,f,s:[D.line(f(p),fill=255,width=4) for p in roads]);bl=blur(poly(bld).astype('f4'),2)>.05
    sea=near<V['sea'] if 'sea' in V else np.zeros(near.shape,bool)
    if 'sea' in V:sea=blur(sea.astype('f4'),1)>.6
    F=feats(nimg);lum=blur(nimg.mean(2).astype('f4'),1);neg=(wood&~grass&~water) if wood.mean()>.03 else ((lum<58)&~sea&~course)
    if V.get('woodlum'):neg&=lum<V['woodlum']
    f=blur(lda(F,grass,neg),1);f=np.clip((f-.45)/.3,0,1)
    if V.get('lummax'):f=f*np.clip((V['lummax']-lum)/15,0,1)
    keep=blur(poly(G['fairway']+G['green']+G['tee']+G['bunker']).astype('f4'),1)>.05;wet=blur((near<V.get('marsh',-99)).astype('f4'),2)>.5;f[keep|water|sea|road|bl|wet]=0
    lines=B(lambda D,ff,s:[D.line(ff(h[2]),fill=255,width=6) for h in holes]);f[lines]=0
    H=Grid(x0,z0,d,near);holes.sort(key=lambda h:h[0]);C=CARDS[k];HO=[]
    gc=[p.mean(0) for p in G['green']]
    for ref,t,p in holes:
        c=C[ref-1];gi=min(range(len(gc)),key=lambda i:np.hypot(*(gc[i]-p[-1])));gp=G['green'][gi]
        q,L=resample(p,10);yt,yg=float(H(*p[0])),float(H(*gc[gi]));hz=[];tot=L*YD
        HO.append(dict(n=ref,par=c['par'],hcp=c.get('hcp'),yds=c['yds'],tees=c['tees'],path=R1(p*YD,1),green=gi,mapYds=round(tot),rise=round((yg-yt)*3.28084),note=HOLE_NOTES.get(k,{}).get(ref)))
        if t.get('par') and int(t['par'])!=c['par']:print('   PAR MISMATCH',k,ref,t['par'],c['par'])
    near2=near.copy()
    if 'sea' in V:near2=np.where(sea,V['sea']-3.5,near2)
    far=np.where(far<V.get('sea',-99),V.get('sea',0)-6,far)
    waters=[]
    for p in G['water']:
        if len(p)<4 or np.hypot(*(p[0]-p[-1]))>2:continue
        m=poly([p]);
        if m.sum()<8:continue
        lv=float(np.percentile(near[m],20));waters.append(dict(p=R1(p*YD),y=round(lv*YD,2)));dep=blur(m.astype('f4'),2);near2=np.where(m,np.minimum(near2,lv)-1.6*dep,near2)
    base=math.floor(min(near2.min(),far.min()))-1;q=.01 if near2.max()-base<600 else .02
    png16(near2,base,q,f'{OUT}/{k}-near.png');png16(far,base,.05,f'{OUT}/{k}-far.png');Image.fromarray((np.round(f*4)/4*255).astype('u1')).save(f'{OUT}/{k}-forest.png',optimize=True)
    Image.fromarray(fimg).resize((512,512),Image.LANCZOS).save(f'{OUT}/{k}-farcolor.jpg',quality=80);Image.fromarray(nimg).filter(ImageFilter.GaussianBlur(1.5)).save(f'{OUT}/{k}-color.jpg',quality=72)
    U=lambda L:[R1(p*YD,2) for p in L if len(p)>2]
    J=dict(id=k,kind='golf',name=V['name'],where=V['where'],lat=M['clat'],lon=M['clon'],base=base*YD,q=q*YD,fq=.05*YD,near=dict(x0=x0*YD,z0=z0*YD,d=d*YD),far=dict(x0=M['f0']*YD,z0=M['f0']*YD,d=M['fstep']*YD),forest=dict(x0=x0*YD,z0=z0*YD,d=d*YD),holes=HO,green=U(G['green']),fairway=U(G['fairway']),bunker=U(G['bunker']),tee=U(G['tee']),water=waters,path=U(G['path']),road=U(roads),bound=U(bound),bld=[R1(b*YD) for b in bld if np.hypot(*(b.max(0)-b.min(0)))>6],sea=V['sea']*YD if 'sea' in V else None,marsh=V['marsh']*YD if 'marsh' in V else None,trees=V['trees'],blurb=V['blurb'],tees=list(C[0]['tees']),credit='Holes, greens, bunkers and buildings: © OpenStreetMap contributors, ODbL. Elevation, tree cover and ground tone: U.S. Geological Survey.')
    pts=np.vstack([np.array(h['path']) for h in HO]);b=J['bounds']=[float(pts[:,0].min()-70),float(pts[:,1].min()-70),float(pts[:,0].max()+70),float(pts[:,1].max()+70)]
    json.dump(J,open(f'{OUT}/{k}.json','w'),separators=(',',':'),ensure_ascii=False)
    # map picture
    ss=4;w,h=near.shape[1]*ss,near.shape[0]*ss;up=lambda a:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('u1')).resize((w,h),Image.BICUBIC))/255.
    c=np.zeros((h,w,3))+np.array([139,168,98.]);ff=up(f)[...,None];m=up(wet)[...,None];c=c*(1-m)+np.array([176,160,104.])*m;c=c*(1-ff)+np.array([64,96,62.])*ff
    if 'sea' in V:m=up(sea)[...,None];c=c*(1-m)+np.array([72,128,150.])*m
    im=Image.fromarray(c.astype('u1'));D=ImageDraw.Draw(im);Q=lambda p:[((x-x0)/s*ss+ss/2,(z-z0)/s*ss+ss/2) for x,z in p]
    for p in roads:D.line(Q(p),fill=(196,192,184),width=14)
    for p in bld:D.polygon(Q(p),fill=(176,164,150))
    for L,col in((G['water'],(72,128,150)),(G['fairway'],(126,186,92)),(G['tee'],(150,205,112)),(G['green'],(178,226,132)),(G['bunker'],(240,225,180))):
        for p in L:
            if len(p)>2:D.polygon(Q(p),fill=col)
    a=np.asarray(im).astype(float)*(.62+.5*up(shade(near,d,ex=2.2))[...,None]);im=Image.fromarray(np.clip(a,0,255).astype('u1'));m=lambda v,o:int((v/YD-o)/s*ss)
    im=im.crop([m(b[0],x0),m(b[1],z0),m(b[2],x0),m(b[3],z0)]);wd=1400;im.resize((wd,int(wd*im.height/im.width)),Image.LANCZOS).save(f'{OUT}/{k}-map.jpg',quality=84)
    print(k,'holes',len(HO),{a:len(b) for a,b in G.items()},'bld',len(J['bld']),'forest %.2f'%f.mean(),'coast',len(coast))
    for h in HO:print('   ',h['n'],'par',h['par'],'card',h['yds'],'map',h['mapYds'],'rise',h['rise'],'ft')
for k in only:(ski if VENUES[k]['kind']=='ski' else golf)(k)
