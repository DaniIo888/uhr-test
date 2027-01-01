# Kleiner Synthesizer: Trommeln, Bass, Kuhglocke, Zupfer, Flächen. Alles gerechnet, nichts aufgenommen.
from rezept import *
from numba import njit
def hz(n): return 440*2**((n-69)/12)
@njit(cache=True)
def _svf(x,f,res,art):                                 # Filter, dessen Grenze wandern darf (0 tief, 1 Band, 2 hoch)
    a=0.; b=0.; y=np.empty_like(x); k=2-2*res
    for i in range(len(x)):
        g=np.tan(np.pi*min(max(f[i],15.),19000.)/44100); a1=1/(1+g*(g+k)); a2=g*a1; v3=x[i]-b; v1=a1*a+a2*v3; v2=b+a2*a+g*a2*v3; a=2*v1-a; b=2*v2-b
        y[i]=v2 if art==0 else (v1*k if art==1 else x[i]-k*v1-v2)
    return y
def filt(x,f,res=.2,art=0):
    f=np.broadcast_to(np.asarray(f,float),(len(x),)).copy()
    return _svf(x.astype(float),f,res,art) if x.ndim==1 else np.stack([_svf(x[:,c].astype(float).copy(),f,res,art) for c in range(x.shape[1])],1)
@njit(cache=True)
def _folge(x,an,ab):
    y=np.empty_like(x); e=0.
    for i in range(len(x)): c=an if x[i]>e else ab; e+=(x[i]-e)*c; y[i]=e
    return y
def druck(x,schwelle=-18,mal=4,an=.005,ab=.12,plus=0,wer=None):   # Kompressor, auf Wunsch von einer anderen Spur gesteuert
    h=_folge(np.abs(mono(x if wer is None else wer)),1-np.exp(-1/(an*SR)),1-np.exp(-1/(ab*SR))); l=20*np.log10(h+1e-9); g=-np.maximum(0,l-schwelle)*(1-1/mal)+plus; g=db(g); return x*(g if x.ndim==1 else g[:,None])
def _blep(p,dt):
    y=np.zeros_like(p); a=p<dt; t=p[a]/dt[a]; y[a]=t+t-t*t-1; b=p>1-dt; t=(p[b]-1)/dt[b]; y[b]=t*t+t+t+1; return y
def _ph(f,d,p0): f=np.broadcast_to(np.asarray(f,float),(int(d*SR),)); return (p0+np.cumsum(f)/SR)%1, f/SR
def saege(f,d,p0=0.): p,dt=_ph(f,d,p0); return 2*p-1-_blep(p,dt)
def rechteck(f,d,breite=.5,p0=0.): p,dt=_ph(f,d,p0); return np.where(p<breite,1.,-1.)+_blep(p,dt)-_blep((p+1-breite)%1,dt)
def sinus(f,d,p0=0.): p,_=_ph(f,d,p0); return np.sin(2*np.pi*p)
def dreieck(f,d,p0=0.): p,_=_ph(f,d,p0); return 4*np.abs(p-.5)-1
def adsr(d,an=.004,ab=.08,halt=.6,aus=.04):            # Länge mit Ausklang
    t=zeit(d); e=np.minimum(t/an,1)*(halt+(1-halt)*np.exp(-np.maximum(0,t-an)/ab)); r=np.clip((d-t)/aus,0,1); return e*r
# ---------- Trommeln ----------
def kick(tief=46,lang=.26,klick=.5,hart=1.8,oben=210):
    t=zeit(lang*2.2); f=tief+(oben-tief)*np.exp(-t/.022)+900*np.exp(-t/.0028); y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/lang)*np.minimum(1,t/.0006)
    k=bp(rausch(.02,5),2200,7500)*np.exp(-zeit(.02)/.004)*klick*3; y[:len(k)]+=k; return blend(np.tanh(y*hart)/np.tanh(hart),0,.04)
def snare(ton=190,lang=.16,hell=1.,saat=3):
    t=zeit(.4); y=(np.sin(2*np.pi*np.cumsum(ton*(1+.9*np.exp(-t/.012)))/SR)*np.exp(-t/.07)+.5*np.sin(2*np.pi*ton*1.78*t)*np.exp(-t/.045)); r=rausch(.4,saat)*4; r=hp(r,1400)*np.exp(-t/lang)+.7*bp(r,500,1800)*np.exp(-t/.05)
    return np.tanh((y*.8+glocke(r,5200,4*hell,.7)*.75)*1.5)
def klatsche(saat=4,lang=.13):
    d=.42; t=zeit(d); r=bp(rausch(d,saat)*5,850,5200)+.35*hp(rausch(d,saat+1)*3,5000); e=np.zeros(len(t))
    for k,(s,g) in enumerate(((0,.75),(.0105,.85),(.0215,1),(.0315,1))): m=t>=s; e[m]=np.maximum(e[m],g*np.exp(-(t[m]-s)/(.0065 if k<3 else lang)))
    return np.tanh(r*e*1.6)
def hut(offen=False,saat=6,hoehe=1.,lang=None):
    d=lang or (.34 if offen else .075); t=zeit(d); y=sum(rechteck(f*hoehe,d,.5,k*.17) for k,f in enumerate((205.3,304.4,369.6,522.7,540,800)))/6; y=hp(bp(y,6500,15000)*2.4+hp(rausch(d,saat),7500)*2.2,6800,3); return blend(y*np.exp(-t/(d*.34))*np.minimum(1,t/.0008),0,.01)
def rassel(saat=8,lang=.07): t=zeit(lang*2); return hp(rausch(lang*2,saat)*3,5200)*np.sin(np.pi*np.minimum(1,t/(lang*1.4)))**1.5
def toms(f=110): t=zeit(.4); return np.tanh(np.sin(2*np.pi*np.cumsum(f*(1+.8*np.exp(-t/.03)))/SR)*np.exp(-t/.13)*1.6)
def becken(d=1.8,saat=12): t=zeit(d); y=sum(rechteck(f,d,.5,k*.13) for k,f in enumerate((245,306,365,423,492,533,667,812)))/8; return hp(hp(rausch(d,saat)*1.6,3800)+bp(y,3500,14000),3200)*(np.exp(-t/(d*.3))*np.minimum(1,t/.001))
# ---------- Töne ----------
def kuhglocke(f,d=.42,hart=2.6,schraeg=1.485,lang=.14,hell=1.):    # wie die alte 808, nur gestimmt: zwei Rechtecke, Band, harter Anschlag
    t=zeit(d); y=rechteck(f,d,.5)+.85*rechteck(f*schraeg,d,.5,.3); e=.62*np.exp(-t/.018)+.5*np.exp(-t/lang); y=bp(y,f*.9,min(9500,f*5.2*hell),1)*e*np.minimum(1,t/.0007); return blend(np.tanh(y*hart)/np.tanh(hart),0,.03)
def bass808(f,d=.5,hart=3.,von=None,gleit_=.05,lang=.5,klick=.3):
    t=zeit(d); z_=np.full(len(t),float(f)); z_=z_+((von or f)-f)*np.exp(-t/gleit_)+(f*1.6 if von is None else 0)*np.exp(-t/.012); y=np.sin(2*np.pi*np.cumsum(z_)/SR)*np.exp(-t/lang)*np.minimum(1,t/.002)
    y=np.tanh(y*hart+.18*hart*y*y); y=y-y.mean(); k=bp(rausch(.015,9),1500,6000)*klick; y[:len(k)]+=k; return blend(y/(np.abs(y).max() or 1),0,.03)
def knurr(f,d=.25,auf=1400,res=.45,hart=1.8,ab=.09,offen=180):     # Sägezahn-Bass mit zugehendem Filter
    t=zeit(d); y=saege(f,d)*.6+saege(f*1.006,d,.37)*.4+.5*sinus(f,d); return blend(np.tanh(filt(y,offen+auf*np.exp(-t/ab),res)*hart)*adsr(d,.002,.2,.7,.03),0,.01)
def zupfer(f,d=.5,hell=.55,saat=1):                    # gezupfte Saite
    n_=max(2,int(SR/f)); r=rng(saat).uniform(-1,1,n_); r=lp(np.concatenate([r,r]),900+9000*hell)[-n_:]; y=np.zeros(int(d*SR)); y[:n_]=r; return blend(_saite(y,n_,.5+.12*hell,.9965),.001,.05)
@njit(cache=True)
def _saite(y,n,a,g):
    for i in range(n+1,len(y)): y[i]+=g*(a*y[i-n]+(1-a)*y[i-n-1])
    return y
def flaeche(toene,d,auf=1800,an=.25,aus=.4,saat=1,breit=.012,res=.15):   # weiche Fläche aus verstimmten Sägen, stereo
    r=rng(saat); y=np.zeros((int(d*SR),2))
    for n_ in toene:
        for k in range(6): s=saege(hz(n_)*(1+r.uniform(-breit,breit)*.6),d,r.random()); p=r.uniform(.15,.85); y[:,0]+=s*np.sqrt(1-p); y[:,1]+=s*np.sqrt(p)
    return blend(filt(y/(len(toene)*3),auf,res),an,aus)
def stab(toene,d=.2,auf=3500,ab=.08,saat=1,res=.25): y=flaeche(toene,d,2e4,.002,.05,saat); return filt(y,300+auf*np.exp(-zeit(d)[:len(y)]/ab),res)
def marimba(f,d=.6): t=zeit(d); return (np.sin(2*np.pi*f*t)*np.exp(-t/.2)+.45*np.sin(2*np.pi*f*3.93*t)*np.exp(-t/.05)+.16*np.sin(2*np.pi*f*9.2*t)*np.exp(-t/.018)+.25*bp(rausch(d,3),300,2500)*np.exp(-t/.005))*np.minimum(1,t/.0008)
def stahl(f,d=.7): t=zeit(d); m=np.sin(2*np.pi*f*2.0*t)*1.3*np.exp(-t/.11); return (np.sin(2*np.pi*f*t+m)*np.exp(-t/.3)+.4*np.sin(2*np.pi*f*2.005*t)*np.exp(-t/.22)+.18*np.sin(2*np.pi*f*3.01*t)*np.exp(-t/.12))*np.minimum(1,t/.0015)
def glas_(f,d=.8): return klinge(f,d,((1,1,1),(2,.35,.5),(3.02,.15,.3),(5.4,.07,.15)),1)
def chip(f,d=.16,breite=.25,ab=.1,schwing=0): t=zeit(d); return rechteck(f*(1+schwing*np.sin(2*np.pi*6*t)*np.minimum(1,t/.15)),d,breite)*adsr(d,.002,ab,.45,.02)
# ---------- Spuren ----------
class Spur:                                            # Platz für Noten, stereo; wo() nennt Schläge ab 0
    def __init__(s,sek,schlag,schwung=0.): s.y=np.zeros((int(sek*SR),2)); s.b=schlag; s.sw=schwung
    def setz(s,x,wo,g=0.,seite=0.):
        h=wo%1; w=wo+(s.sw if abs(h-.5)<1e-6 else s.sw*.5 if abs(h-.25)<1e-6 or abs(h-.75)<1e-6 else 0); i=int(round(w*s.b*SR)); x=st(x); p=(seite+1)*np.pi/4; v=np.array([np.cos(p),np.sin(p)])*(2**.5)*db(g); m=max(0,min(len(x),len(s.y)-i)); s.y[i:i+m]+=x[:m]*v; return s
    def reihe(s,bau,wo,g=0.,seite=0.):
        for w in wo: s.setz(bau(),w,g,seite)
        return s
def ducke(x,wo,schlag,tiefe=.75,lang=.2):              # Platz für die Bassdrum: alles andere taucht kurz ab
    e=np.ones(len(x)); t=np.arange(int(lang*1.6*SR))/SR; h=1-tiefe*np.exp(-t/(lang*.42))*np.minimum(1,t/.002)
    for w in wo: i=int(w*schlag*SR); m=max(0,min(len(h),len(x)-i)); e[i:i+m]=np.minimum(e[i:i+m],h[:m])
    return x*e[:,None]
def rund(x,L,zu=.2):                                   # Schleife: was hinten noch klingt, kommt vorne wieder dazu
    a=int(round(L*SR)); y=x[:a].copy(); r=x[a:]; m=min(len(r),a); y[:m]+=r[:m]; return np.concatenate([y,y[:int(zu*SR)]])

# ---------- Klangbild ----------
TERZ=np.array([31,40,50,63,80,100,125,160,200,250,315,400,500,630,800,1000,1250,1600,2000,2500,3150,4000,5000,6300,8000,10000,12500,16000.])
POP=np.array([-10,-6,-2,0,0,0,-1,-2,-3,-3.5,-4.5,-5,-6,-6.5,-7.5,-8,-9,-10,-10.5,-11,-11.5,-12.5,-13.5,-14.5,-15.5,-17,-19.5,-25.])   # so ist Musik im Mittel verteilt
def baender(x):
    m=x if x.ndim==2 else x[:,None]; n_=8192; w=np.hanning(n_); p=0.
    for c in range(m.shape[1]):
        for i in range(0,max(1,len(m)-n_),n_//2): p=p+np.abs(np.fft.rfft(m[i:i+n_,c]*w,n_))**2
    f=np.fft.rfftfreq(n_,1/SR); return np.array([10*np.log10(p[(f>=t/2**(1/6))&(f<t*2**(1/6))].sum()+1e-9) for t in TERZ])
def abgleich(x,ziel=POP,staerke=.7,grenze=8,zeig=False):    # hebt und senkt sanft, bis die Verteilung passt
    b=baender(x); d=ziel-b; d-=np.average(d,weights=np.r_[np.zeros(3),np.ones(23),0,0]); d=np.convolve(np.r_[d[0],d[0],d,d[-1],d[-1]],np.array([1,2,3,2,1])/9,"valid"); d=np.clip(d*staerke,-grenze,grenze)
    if zeig: print(" ".join(f"{int(t)}:{v:+.1f}" for t,v in zip(TERZ,d)))
    n_=4096; f=np.fft.rfftfreq(n_,1/SR); g=db(np.interp(np.log(np.maximum(f,10)),np.log(TERZ),d)); h=np.roll(np.fft.irfft(g),n_//2)*np.hanning(n_)
    y=sg.fftconvolve(x,h if x.ndim==1 else h[:,None],axes=0)[n_//2:n_//2+len(x)]; return y
