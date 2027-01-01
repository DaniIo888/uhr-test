# Werkzeug zum Mischen: alles als float64-Felder, Mono = (n,), Stereo = (n,2), 44100 Hz
import os, subprocess, functools, numpy as np
from scipy import signal as sg
SR = 44100
Q = os.environ.get("KLANG_QUELLEN", os.path.join(os.path.dirname(os.path.abspath(__file__)), "quellen")) + "/"      # kommt mit quellen.sh
ORTE = {"k": Q+"game-sound-effects/public/sounds/", "f": Q+"fastmotion-sfx/sounds/", "m": Q+"media-cut/audio/", "c": Q+"clonia/"}
def db(x): return 10**(x/20)
@functools.lru_cache(maxsize=256)
def _roh(p):
    r = subprocess.run(["ffmpeg","-v","error","-i",p,"-f","f32le","-ac","2","-ar",str(SR),"-"],capture_output=True)
    if r.returncode: raise RuntimeError(p+" "+r.stderr.decode()[-200:])
    return np.frombuffer(r.stdout,np.float32).reshape(-1,2).astype(np.float64)
def q(name, ab=0, bis=None, stereo=False, trimm=True):
    """k:impact-sounds/impactMining_000.mp3  f:whooshes/whoosh-fast-soft.flac  m:001-whoosh-fast.wav"""
    o, n = name.split(":",1); a = _roh(ORTE[o]+n)
    a = a[int(ab*SR): None if bis is None else int(bis*SR)].copy(); a -= a.mean(0)
    if not stereo: a = a.mean(1)
    return stutz(a) if trimm else a
def mono(x): return x if x.ndim==1 else x.mean(1)
def st(x): return x if x.ndim==2 else np.stack([x,x],1)
def stutz(x, v=-38, n=-52):
    """vorn bis zum Anschlag und hinten die Stille weg"""
    e = np.abs(mono(x)); p = e.max() or 1; i = np.nonzero(e>p*db(v))[0]; j = np.nonzero(e>p*db(n))[0]
    a = max(0,i[0]-int(.002*SR)); y = x[a:j[-1]+1].copy(); k=min(len(y),int(.0015*SR)); r=np.linspace(0,1,k)
    y[:k] *= r if y.ndim==1 else r[:,None]; return blend(y,0,.006)
def blend(x, an=0, aus=.01, form=1):
    y = x.copy(); n=len(y)
    if an: k=min(n,int(an*SR)); r=np.linspace(0,1,k)**form; y[:k]*= r if y.ndim==1 else r[:,None]
    if aus: k=min(n,int(aus*SR)); r=np.linspace(1,0,k)**form; y[n-k:]*= r if y.ndim==1 else r[:,None]
    return y
def kurz(x, dauer, aus=.05): return blend(x[:int(dauer*SR)],0,min(aus,dauer))
def _sos(x,sos): return sg.sosfilt(sos,x,axis=0)
def hp(x,f,o=2): return _sos(x,sg.butter(o,f,"hp",fs=SR,output="sos"))
def lp(x,f,o=2): return _sos(x,sg.butter(o,min(f,SR*.49),"lp",fs=SR,output="sos"))
def bp(x,a,b,o=2): return _sos(x,sg.butter(o,[a,b],"bp",fs=SR,output="sos"))
def _biq(b,a): return np.concatenate([np.array(b)/a[0],np.array(a)/a[0]])[None,:]
def glocke(x,f,g,Qf=1.):                              # Anhebung um f
    A=db(g/2); w=2*np.pi*f/SR; al=np.sin(w)/(2*Qf); c=np.cos(w)
    return _sos(x,_biq([1+al*A,-2*c,1-al*A],[1+al/A,-2*c,1-al/A]))
def hoehen(x,f,g):                                    # Regal oben
    A=db(g/2); w=2*np.pi*f/SR; c=np.cos(w); al=np.sin(w)/2*np.sqrt(2); s=2*np.sqrt(A)*al
    return _sos(x,_biq([A*((A+1)+(A-1)*c+s),-2*A*((A-1)+(A+1)*c),A*((A+1)+(A-1)*c-s)],[(A+1)-(A-1)*c+s,2*((A-1)-(A+1)*c),(A+1)-(A-1)*c-s]))
def tiefen(x,f,g):                                    # Regal unten
    A=db(g/2); w=2*np.pi*f/SR; c=np.cos(w); al=np.sin(w)/2*np.sqrt(2); s=2*np.sqrt(A)*al
    return _sos(x,_biq([A*((A+1)-(A-1)*c+s),2*A*((A-1)-(A+1)*c),A*((A+1)-(A-1)*c-s)],[(A+1)+(A-1)*c+s,-2*((A-1)+(A+1)*c),(A+1)+(A-1)*c-s]))
def hoch(x,f):                                        # f>1 höher und kürzer
    if abs(f-1)<1e-3: return x.copy()
    n=int(len(x)/f); t=np.arange(n)*f
    y = lp(x,SR*.47/f,4) if f>1 else x
    i=np.arange(len(x)); return np.interp(t,i,y) if y.ndim==1 else np.stack([np.interp(t,i,y[:,c]) for c in (0,1)],1)
def gleit(x,a,b,form=1.):                             # Tonhöhe wandert von a nach b
    n=len(x); k=np.linspace(0,1,n)**form; v=a*(b/a)**k; t=np.cumsum(v); t=t[t<n-1]; i=np.arange(n)
    return np.interp(t,i,x) if x.ndim==1 else np.stack([np.interp(t,i,x[:,c]) for c in (0,1)],1)
def satt(x,k=2.,mix=1.): p=np.abs(x).max() or 1; y=np.tanh(x/p*k)/np.tanh(k)*p; return y*mix+x*(1-mix)
def knack(x,staerke=.6,kurzz=.003,lang=.05):          # Anschlag betonen (oder mit Minus weicher machen)
    e=np.abs(mono(x)); a=sg.lfilter([1-np.exp(-1/(kurzz*SR))],[1,-np.exp(-1/(kurzz*SR))],e); b=sg.lfilter([1-np.exp(-1/(lang*SR))],[1,-np.exp(-1/(lang*SR))],e)
    g=np.clip((a+1e-5)/(b+1e-5),.2,6)**staerke; return x*(g if x.ndim==1 else g[:,None])
def misch(*teile, stereo=False, dauer=None):
    """Teile: (Klang, Sekunde, dB[, Seite -1..1])"""
    n = max(int(t*SR)+len(x) for x,t,*_ in teile); n = int(dauer*SR) if dauer else n; y=np.zeros((n,2) if stereo else n)
    for x,t,g,*p in teile:
        s=int(t*SR); p=p[0] if p else 0; x = st(x)*[np.cos((p+1)*np.pi/4)*2**.5,np.sin((p+1)*np.pi/4)*2**.5] if stereo else mono(x)
        m=min(len(x),n-s)
        if m>0: y[s:s+m]+=x[:m]*db(g)
    return y
def pegel(x,g=0): return x/(np.abs(x).max() or 1)*db(g)
def rng(s): return np.random.default_rng(s)
@functools.lru_cache(maxsize=64)
def raum(dauer=.6, hell=5000, frueh=.012, saat=1):     # Nachhall: frühe Echos und dann Rauschen, das oben schneller verschwindet
    r=rng(saat); n=int(dauer*SR*1.15); t=np.arange(n)/SR; y=np.zeros((n,2))
    for c in (0,1):
        for a,b,z in ((120,600,1.1),(600,2200,1.),(2200,hell,.6),(hell,min(hell*2.2,20000),.35)):
            y[:,c]+=bp(r.standard_normal(n),a,b)*np.exp(-6.9*t/(dauer*z))
        v=int(frueh*SR); y[:v,c]=0; an=int(.02*SR); y[v:v+an,c]*=np.linspace(0,1,an)
        for k in range(7): y[int((frueh*(.5+k*.55)+r.uniform(0,.004))*SR),c]+=r.choice([-1,1])*18*.75**k
    return y/np.sqrt((y**2).sum(0).mean())
def hall(x, anteil=.15, dauer=.6, hell=5000, frueh=.012, saat=1, stereo=True):
    ir=raum(dauer,hell,frueh,saat); s=st(x); w=np.stack([sg.fftconvolve(s[:,c],ir[:,c]) for c in (0,1)],1); y=np.zeros_like(w); y[:len(s)]+=s
    y+=w*anteil; return blend(y if stereo else y.mean(1),0,dauer*.35,2)
def weit(x, ms=.011, g=.5):                            # macht aus Mono ein bisschen Breite, in Mono bleibt es heil
    m=mono(x); d=int(ms*SR); s=np.zeros(len(m)+d); s[d:]+=m; s=hp(s,300)*g; a=np.zeros(len(m)+d); a[:len(m)]=m; return np.stack([a+s*.5,a-s*.5],1)
# ---------- selbst gemacht ----------
def zeit(d): return np.arange(int(d*SR))/SR
def wumm(a,b,d,abfall=5.,form=.35,k=1.):               # Bass, der von a nach b Hertz fällt
    t=zeit(d); f=b+(a-b)*np.exp(-t/(d*form*.5)); y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-abfall*t/d); y=np.tanh(y*k)/np.tanh(k) if k>1 else y; return blend(y,.002,.02)
def rausch(d,saat=0): return rng(saat).standard_normal(int(d*SR))*.25
def huelle(x,an,aus): t=np.arange(len(x))/SR; e=np.minimum(1,t/max(an,1e-4))*np.exp(-np.maximum(0,t-an)/aus); return x*(e if x.ndim==1 else e[:,None])
def klinge(f,d,teile=((1,1,1),(2.0,.5,.7),(3.01,.25,.5),(4.2,.12,.3)),saat=0,an=.002,schweb=.0015):       # Glocke aus Teiltönen (Vielfaches, laut, Länge)
    t=zeit(d); y=np.zeros((len(t),2)); r=rng(saat)
    for m,g,l in teile:
        for c in (0,1): y[:,c]+=g*np.sin(2*np.pi*f*m*(1+(c-.5)*schweb)*t+r.uniform(0,6.28))*np.exp(-t/(d*l*.28))
    k=int(an*SR); y[:k]*=np.linspace(0,1,k)[:,None]; return blend(y,0,d*.1)
# ---------- messen ----------
_k=None
def laut(x):                                           # lauteste 400-ms-Stelle, K-bewertet (LUFS, kurze Klänge mit Stille aufgefüllt auf 100 ms)
    s=st(x); y=hoehen(hp(s,38),1680,4); p=(y**2).mean(1); n=int(.1*SR); p=np.concatenate([p,np.zeros(n)]); c=np.convolve(p,np.ones(n)/n,"valid"); return -0.691+10*np.log10(c.max()*2+1e-12)
def begrenze(x, decke=-1.):                            # weicher Begrenzer, die Regelung rechnet in Schritten von 16 Werten
    d=db(decke); e=np.abs(x) if x.ndim==1 else np.abs(x).max(1); N=16; m=-(-len(e)//N)
    if e.max()<=d: return x
    from scipy.ndimage import minimum_filter1d as mi
    sp=np.pad(e,(0,m*N-len(e))).reshape(m,N).max(1); g=np.minimum(1,d/np.maximum(sp,1e-9)); g=mi(g,2*4+1); a=np.exp(-1/(.06*SR/N)); o=np.empty(m); v=1.
    for i,z in enumerate(g.tolist()): w=1-(1-v)*a; v=z if z<w else w; o[i]=v
    h=sg.windows.hann(9); h/=h.sum(); o=np.convolve(np.pad(o,4,mode="edge"),h,"valid"); o=np.interp(np.arange(len(e)),np.arange(m)*N+N/2,o)
    return np.clip(x*(o if x.ndim==1 else o[:,None]),-d,d)
def fertig(x, ziel=-16, decke=-1.):
    """auf gleiche Lautheit bringen; ziel: lauteste 100 ms"""
    x=hp(x,32); y=x*db(ziel-laut(x)); 
    for _ in range(2):
        y=begrenze(y,decke); d=ziel-laut(y)
        if d>.4: y=y*db(min(d,6))
    return begrenze(y,decke)
def ereignisse(x, schwelle=-26, pause=.06, minz=.02):  # einzelne Geräusche in einer Aufnahme finden
    m=mono(x); h=np.sqrt(np.convolve(m*m,np.ones(441)/441,"same")); p=h.max()*db(schwelle); an=h>p; r=[]; i=0; n=len(an)
    d=np.diff(np.concatenate([[0],an.astype(int),[0]])); a=np.nonzero(d==1)[0]; b=np.nonzero(d==-1)[0]
    for u,v in zip(a,b):
        if r and u-r[-1][1]<pause*SR: r[-1][1]=v
        else: r.append([u,v])
    return [(u/SR,v/SR,20*np.log10(h[u:v].max()/h.max())) for u,v in r if v-u>minz*SR]
def zupf(x,u,v,vor=.004,nach=.05): return blend(x[max(0,int((u-vor)*SR)):int((v+nach)*SR)].copy(),.002,min(nach,.04))
