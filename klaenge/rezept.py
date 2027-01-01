# Rahmen für die Rezepte: @klang(name, lautheit) gibt eine Liste von Fassungen zurück
from klang import *
ALLE = {}
I="k:impact-sounds/"; O="k:opengameart/"; R="k:rpg-audio/"; FS="k:freesound/"; SF="k:sci-fi-sounds/"; IF="k:interface-sounds/"
C="c:CORE_mcl_sounds_sounds_"; M="c:ENTITIES_mobs_mc_sounds_"
def klang(name, ziel, stereo=False, schleife=None):
    def f(fn): ALLE[name]=(fn,ziel,stereo,schleife); return fn
    return f
def n(x): return x*db(-20-laut(x))                     # jede Zutat gleich laut, dann stimmen die dB-Angaben beim Mischen
@functools.lru_cache(maxsize=512)
def _z(name,ab,bis,stereo): return n(q(name,ab,bis,stereo))
def z(name, ab=0, bis=None, f=1., h=0, t=0, k=0, aus=.04, stereo=False, an=0):
    """Zutat: f Tonhöhe, h Hochpass, t Tiefpass, k Länge in Sekunden"""
    x=_z(name,ab,bis,stereo)
    if h: x=hp(x,h)
    if t: x=lp(x,t)
    if f!=1: x=hoch(x,f)
    if k: x=kurz(x,k,min(aus,k))
    if an: x=blend(x,an,0)
    return n(x) if (h or t or k) else x
def streu(teile, zahl, dauer, saat, a=0, b=-14, von=.8, bis=1.25, form=1.5, breit=.8, stereo=False, ab=0.):
    """viele kleine Teile, die durcheinander fallen und dabei leiser werden"""
    r=rng(saat); l=[]
    for i in range(zahl):
        t=dauer*r.random()**form; l.append((hoch(teile[int(r.integers(len(teile)))],r.uniform(von,bis)), ab+t, a+(b-a)*t/dauer+r.uniform(-4,2), r.uniform(-breit,breit)))
    return misch(*l,stereo=stereo)
def anschlag(x):                                       # Sekunden bis zum ersten lauten Teil
    e=np.abs(mono(x)); h=np.sqrt(np.convolve(e*e,np.ones(66)/66,"same")); return np.nonzero(h>h.max()*.25)[0][0]/SR
def anteile(x):
    m=mono(x); f=np.fft.rfftfreq(len(m),1/SR); s=np.abs(np.fft.rfft(m))**2; g=s.sum() or 1; return [s[(f>=a)&(f<b)].sum()/g for a,b in ((0,90),(90,250),(250,1000),(1000,4000),(4000,20000))]
def schleife(x,L,xf=.6,zu=.2):                         # nahtlos: das Ende blendet in den Anfang, hinten hängt noch ein Stück vom Anfang dran
    a=int(L*SR); k=int(xf*SR); y=x[:a].copy(); r=np.linspace(0,np.pi/2,k); r=r if y.ndim==1 else r[:,None]; y[:k]=y[:k]*np.sin(r)+x[a:a+k]*np.cos(r); return np.concatenate([y,y[:int(zu*SR)]])

steine=lambda: [z(I+f"footstep_concrete_00{i}.mp3",h=130) for i in range(5)]+[z(C+f"default_dig_cracky.{i}.ogg",h=130) for i in (1,2,3)]+[z(C+f"default_gravel_dug.{i}.ogg",h=200,t=6000,k=.2) for i in (1,2,3)]+[z(I+f"impactSoft_medium_00{i}.mp3",h=90) for i in range(3)]
