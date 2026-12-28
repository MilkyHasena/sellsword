from root import REPO
import numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter as gf, map_coordinates
O=REPO+'/environment/export/tex/'; r=np.random.default_rng(3)
def fbm(n,beta,lo=0,hi=1e9,seed=0):
    g=np.random.default_rng(seed); f=np.fft.fftfreq(n)*n; k=np.hypot(*np.meshgrid(f,f)); k[0,0]=1; a=np.fft.fft2(g.normal(size=(n,n)))*k**(-beta/2)*((k>=lo)&(k<=hi)); a[0,0]=0; x=np.fft.ifft2(a).real; return x/x.std()
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def normal(h,px,s=1): # h metres, px metres/pixel ; image row down
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*px)*s; gy=(np.roll(h,-1,0)-np.roll(h,1,0))/(2*px)*s; n=np.stack([-gx,gy,np.ones_like(h)],-1); return n/np.linalg.norm(n,axis=-1,keepdims=True)
def save(n,a,q=88): Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(O+n+'.jpg',quality=q)
srgb=lambda c:np.where(c<.0031308,c*12.92,1.055*np.clip(c,0,1)**(1/2.4)-.055)
n=2048; M=6.4; px=M/n; Y,X=np.mgrid[0:n,0:n]*px
wx,wy=fbm(n,3,2,60,1)*.012,fbm(n,3,2,60,2)*.012; Xw=(X+wx)%M; Yw=(Y+wy)%M
rows=np.array([.62,.8,.55,.95,.7,.6,.85,.66]); rows=rows/rows.sum()*M; ry=np.concatenate([[0],np.cumsum(rows)]); d=np.full((n,n),9.); idn=np.zeros((n,n),int); lx=np.zeros((n,n)); ly=np.zeros((n,n)); k=1
for i,h in enumerate(rows):
    m=(Yw>=ry[i])&(Yw<ry[i+1]); w=r.uniform(.6,1.5,6); w=w/w.sum()*M; cx=np.concatenate([[0],np.cumsum(w)]); o=r.uniform(0,M); xx=(Xw-o)%M; j=np.clip(np.searchsorted(cx,xx[m],side='right')-1,0,5); a=xx[m]-cx[j]; b=cx[j+1]-xx[m]; c=Yw[m]-ry[i]; e=ry[i+1]-Yw[m]
    # rounded-corner distance
    hw=w[j]/2; hh=h/2; qx=np.abs(a-hw)-hw+.05; qy=np.abs(c-hh)-hh+.05; sd=np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-.05; d[m]=-sd; idn[m]=k+j; lx[m]=a-hw; ly[m]=c-hh; k+=6
gap=.010; rag=fbm(n,2.2,6,300,5)*.0045; e=ss(gap*.4,gap+.030,d+rag)
N=k; off=r.uniform(-.010,.010,N)[idn]; tx=r.normal(0,.010,N)[idn]*lx+r.normal(0,.010,N)[idn]*ly
rough=fbm(n,2.0,4,500,6)*.0017+fbm(n,1.4,40,500,7)*.00025
cr=np.abs(fbm(n,2.6,3,200,8)); crm=ss(.05,.0,cr)*(r.uniform(0,1,N)[idn]>.62)*ss(.02,.06,d)
pit=ss(1.9,2.6,fbm(n,1.0,40,200,9))
h=e*(.030+off+tx)+rough*(.4+.6*e)-crm*.010-pit*.003
low=fbm(n,3.4,1,10,11); pud=ss(.55,1.0,low-(h-.02)*28); wet=ss(-.6,.8,low)
pud=pud*0; wet=wet*.45; h2=h
tone=r.uniform(.72,1.25,N)[idn]; hue=r.normal(0,1,N)[idn]; g=fbm(n,2.2,2,400,12)
c=np.stack([.115+.007*hue,.108+.003*hue,.098-.004*hue],-1)*(tone*(1+.16*g))[...,None]
dirt=np.array([.036,.029,.021]); c=dirt+(c-dirt)*e[...,None]; c*=(1-.6*crm-.35*pit)[...,None]
moss=ss(.5,1.5,fbm(n,2.8,2,200,13)+.9*(1-e)-.2); c=c*(1-.7*moss[...,None])+np.array([.032,.040,.018])*.7*moss[...,None]
c*=(1-.38*wet-.25*pud)[...,None]
R=np.clip(.86-.30*wet+.06*g*.5+.1*moss,.3,1)*(1-pud)+pud*.07; ao=np.clip(.35+.65*ss(0,.045,d+rag),0,1)*(1-.4*crm)
save('floor_c',srgb(c)); save('floor_n',normal(h2,px,1.15)*.5+.5,90); save('floor_r',np.stack([ao,R,np.zeros_like(R)],-1),85)
n=1024; M=2.4; px=M/n
h=fbm(n,2.5,2,300,21)*.010+fbm(n,1.5,30,500,22)*.0016-ss(1.4,2.4,fbm(n,1.2,20,120,23))*.006; cr=np.abs(fbm(n,2.7,2,100,24)); crm=ss(.035,0,cr); h-=crm*.010
g=fbm(n,2.4,2,300,25); c=np.array([.135,.126,.112])*(1+.20*g)[...,None]*(1-.55*crm)[...,None]; mo=ss(.9,1.9,fbm(n,2.8,2,200,26)); c=c*(1-.55*mo[...,None])+np.array([.042,.050,.024])*.55*mo[...,None]; st=ss(.6,1.8,fbm(n,3,1,60,27)); c*=(1-.35*st)[...,None]
save('stone_c',srgb(c)); save('stone_n',normal(h,px,1.)*.5+.5,90); save('stone_r',np.stack([1-.5*crm,np.clip(.86-.22*st+.05*g,.3,1),0*g],-1),85)

n=512; Y,X=np.mgrid[0:n,0:n]/n; wv=fbm(n,3,1,12,41)*.012; gr=np.zeros((n,n))
g=fbm(n,1.7,1,250,42); f=np.fft.fft2(np.random.default_rng(43).normal(size=(n,n))); ky=np.fft.fftfreq(n)*n; KX,KY=np.meshgrid(ky,ky); k=np.hypot(KX*14,KY); k[0,0]=1; a=f*k**-.9*(np.abs(KX)<24); a[0,0]=0; gr=np.fft.ifft2(a).real; gr/=gr.std()
c=np.array([.092,.060,.038])*(1+.30*gr+.12*g)[...,None]; ck=ss(1.5,2.3,gr); c*=(1-.75*ck)[...,None]; gy=ss(.2,1.6,g); c=c*(1-.35*gy[...,None])+np.array([.085,.080,.072])*.35*gy[...,None]
save('wood_c',srgb(c)); save('wood_n',normal(gr*.0010-ck*.004,1.2/n,1.)*.5+.5,90)
