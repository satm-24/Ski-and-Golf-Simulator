import json,sys,os,math,subprocess,io,time
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
RAW=sys.argv[1];KM=111320.0;T=640
DEM='https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage'
IMG='https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage'
CFG={'okemo':(5,520,9000,40),'stowe':(5,520,9000,40),'vail':(8,900,13000,55),'pebble':(2,260,7000,35),'maynard':(2,220,5000,35),'wayland':(2,220,5000,35)}
NAMES={'pebble':3741806,'maynard':29783043,'wayland':4085921}
def pts(e):
    if e.get('geometry'): yield from ((g['lat'],g['lon']) for g in e['geometry'] if g)
    for m in e.get('members',[]):
        for g in m.get('geometry',[]) or []:
            if g: yield g['lat'],g['lon']
def one(url,p,mode):
    a=['curl','-s','-m','120','-A','map-data-script/1.0','-G',url]
    for k,v in p.items():a+=['--data-urlencode',f'{k}={v}']
    for t in range(12):
        b=subprocess.run(a,capture_output=True).stdout
        try:
            im=Image.open(io.BytesIO(b));im.load();return np.asarray(im)
        except Exception: time.sleep(2+t*2)
    raise SystemExit('failed tile '+str(p['bbox']))
jobs=[]
def img(name,c,hw,hh,step,nx,nz,px,z,pool):
    out=f'{RAW}/{name}.npy'
    if os.path.exists(out):return
    clat,clon,kx,kz=c;s=step/px;NX,NZ=nx*px,nz*px;n=2**z*256
    lon=clon+(-hw-step/2+(np.arange(NX)+.5)*s)/kx;lat=np.radians(clat-(-hh-step/2+(np.arange(NZ)+.5)*s)/kz)
    X=(lon+180)/360*n-.5;Y=(1-np.log(np.tan(lat)+1/np.cos(lat))/math.pi)/2*n-.5
    a0,a1,b0,b1=int(X[0])//256,int(X[-1]+1)//256,int(Y[0])//256,int(Y[-1]+1)//256
    def t(q):
        x,y=q
        for k in range(8):
            r=subprocess.run(['curl','-s','-m','40','-A','map-data-script/1.0',f'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}'],capture_output=True).stdout
            try:return x,y,np.asarray(Image.open(io.BytesIO(r)).convert('RGB'))
            except Exception:time.sleep(1+k)
        raise SystemExit(f'tile {z}/{y}/{x}')
    M=np.zeros(((b1-b0+1)*256,(a1-a0+1)*256,3),'u1')
    for x,y,A in pool.map(t,[(x,y) for y in range(b0,b1+1) for x in range(a0,a1+1)]):M[(y-b0)*256:(y-b0+1)*256,(x-a0)*256:(x-a0+1)*256]=A
    X-=a0*256;Y-=b0*256;xi=X.astype(int);yi=Y.astype(int);u=(X-xi)[None,:,None];v=(Y-yi)[:,None,None];M=M.astype('f4');xj=np.minimum(xi+1,M.shape[1]-1);yj=np.minimum(yi+1,M.shape[0]-1)
    R=(M[yi][:,xi]*(1-u)+M[yi][:,xj]*u)*(1-v)+(M[yj][:,xi]*(1-u)+M[yj][:,xj]*u)*v
    np.save(out,R.round().astype('u1'));print('ok',name,R.shape,flush=True)
def grid(name,url,c,hw,hh,step,nx,nz,px,bands,pool):
    out=f'{RAW}/{name}.npy'
    if os.path.exists(out):return
    clat,clon,kx,kz=c;s=step/px;NX,NZ=nx*px,nz*px;L,TP=-hw-step/2,-hh-step/2;fs=[]
    for j in range(0,NZ,T):
        for i in range(0,NX,T):
            w,h=min(T,NX-i),min(T,NZ-j);x0,z0=L+i*s,TP+j*s;x1,z1=x0+w*s,z0+h*s
            p=dict(bbox=f'{clon+x0/kx},{clat-z1/kz},{clon+x1/kx},{clat-z0/kz}',bboxSR=4326,imageSR=4326,size=f'{w},{h}',format='tiff',interpolation='RSP_BilinearInterpolation',f='image',adjustAspectRatio='false')
            p.update(dict(pixelType='U8',bandIds='0,1,2,3') if bands else dict(pixelType='F32'))
            fs.append((i,j,w,h,pool.submit(one,url,p,bands)))
    def fin():
        A=np.zeros((NZ,NX,4),'u1') if bands else np.zeros((NZ,NX),'f4')
        for i,j,w,h,f in fs:
            r=f.result()
            A[j:j+h,i:i+w]=r if r.shape==A[j:j+h,i:i+w].shape else r[:h,:w]
        np.save(out,A);print('ok',name,A.shape,A.min(),A.max(),flush=True)
    jobs.append(fin)
pool=ThreadPoolExecutor(6)
for k,(step,mar,fh,fstep) in CFG.items():
    d=json.load(open(f'{RAW}/{k}.osm.json'))['elements'];P=[]
    for e in d:
        t=e.get('tags',{})
        if k in NAMES:
            if e['id']==NAMES[k]:P+=pts(e)
        elif t.get('aerialway') in('chair_lift','gondola') and t.get('name') not in('Madonna 1 Lift','Sterling Lift'):P+=pts(e)
    la0,la1=min(p[0] for p in P),max(p[0] for p in P);lo0,lo1=min(p[1] for p in P),max(p[1] for p in P)
    clat,clon=(la0+la1)/2,(lo0+lo1)/2;kx=KM*math.cos(math.radians(clat));kz=KM
    hw=(lo1-lo0)/2*kx+mar;hh=(la1-la0)/2*kz+mar
    nx=int(hw*2/step)//2*2+1;nz=int(hh*2/step)//2*2+1;hw=(nx-1)*step/2;hh=(nz-1)*step/2
    fn=int(fh*2/fstep)//2*2+1;f=(fn-1)*fstep/2;ik={5:2,8:2,2:1}[step]
    m=dict(k=k,clat=clat,clon=clon,kx=kx,kz=kz,step=step,nx=nx,nz=nz,x0=-hw,z0=-hh,fstep=fstep,fn=fn,f0=-f,imgk=ik)
    json.dump(m,open(f'{RAW}/{k}.meta.json','w'));print(k,nx,nz,fn,flush=True);c=(clat,clon,kx,kz)
    grid(k+'.near',DEM,c,hw,hh,step,nx,nz,1,0,pool);jobs.append(lambda k=k,c=c,hw=hw,hh=hh,step=step,nx=nx,nz=nz,ik=ik:img(k+'.nimg',c,hw,hh,step,nx,nz,ik,16,pool))
    grid(k+'.far',DEM,c,f,f,fstep,fn,fn,1,0,pool);jobs.append(lambda k=k,c=c,f=f,fstep=fstep,fn=fn:img(k+'.fimg',c,f,f,fstep,fn,fn,2,13,pool))
for j in jobs:j()
print('ALL DONE')
