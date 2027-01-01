# Alles Laute: TNT, Krater, Donner, Feuerwerk, was kaputt geht und wieder heil wird
from natur import *
sizz=lambda a,ab,d,h=1500: n(hp(q(FS+f"frying_sizzle-{a}.mp3",ab,ab+d,trimm=False),h))
def lauter(x,a=.75,b=1.25): return x*np.linspace(a,b,len(x))
@klang("lunte",-21)
def _(): return [misch((z(FS+f"matchstick-{a}.mp3",0,.36,h=350,k=.3,aus=.18),0,0),(blend(lauter(sizz(b,.3*i,1.95)),.12,.05),.06,-4),(blend(n(hp(hoch(q(O+"hiss-2.mp3"),.4),2200)),.05,.3)[:int(1.9*SR)],.05,-9)) for i,(a,b) in enumerate(((2,1),(4,2),(1,3)))]
@klang("tnt-landung",-20)
def _(): return [hoehen(hp(misch((z(I+f"impactWood_heavy_00{i}.mp3",h=120,k=.22),0,0),(z(I+f"impactSoft_heavy_00{i}.mp3",h=100,k=.25,f=1.25),0,-2),(z(C+f"default_gravel_dig.{i%2+1}.ogg",h=300,t=6000,k=.2),.012,-4),(z(I+f"footstep_wood_00{i}.mp3",h=150,f=.8),0,-5)),110),420,7) for i in range(4)]
def boom(i,f=.78,tief=1.,lang=1.,truemmer=24):
    return misch((z(FS+"firework-1.mp3",0,.07,h=250,f=(1,.9,1.1,.95,1.05)[i]),0,-5),(z(SF+f"explosionCrunch_00{(2,4,0,3,1)[i]}.mp3",h=48,f=f,stereo=True,k=1.5*lang,aus=.9*lang),0,0),
        (z("c:ITEMS_mcl_tnt_sounds_tnt_explode.ogg",h=50,f=(.85,.95,.78,.9,.82)[i],stereo=True,k=1.3*lang,aus=.9),0,-2),(n(wumm(118*tief,30*tief,1.05*lang,4.6,k=2.2)),0,-2),(huelle(z("m:146-thunder.wav",.4+1.3*i,2.4+1.3*i,h=45,t=500,stereo=True),.05,.5*lang),.03,-7),
        (streu(steine(),truemmer,1.25*lang,300+i,0,-16,.55,1.3,1.3,stereo=True),.1,-11),stereo=True)
@klang("explosion",-9,True)
def _(): return [hall(satt(boom(i,(.78,.72,.85,.75,.8)[i],(1,.92,1.08,.96,1.04)[i]),1.9),.09,1.5,3500) for i in range(5)]
@klang("lade",-13,True)
def _():
    d=1.95; t=zeit(d); u=t/d; r=rng(4); y=np.zeros((len(t),2))
    for k,m in enumerate((1,1.5,2,3.01,4.02)):
        for c in (0,1): f=82*m*(1+(c-.5)*.006)*2**(2.4*u**1.6); y[:,c]+=np.sin(2*np.pi*np.cumsum(f)/SR+k)*(.9-.15*k)*(u**1.5)
    trem=.78+.22*np.sin(2*np.pi*np.cumsum(6+16*u**2)/SR); y=n(np.tanh(y*1.1)*trem[:,None]); zisch=np.stack([filt(rausch(d,c+1),500*2**(3.4*u**1.3),.55,1)*u**1.8 for c in (0,1)],1)
    e=blend(z(O+"electric-1.mp3",1.2,1.2+d,h=1200,stereo=True),1.2,.02,2); g=z(I+"impactBell_heavy_002.mp3",h=200,t=5000,k=1.5,aus=1.2)[::-1].copy()
    return [blend(misch((y,0,-6),(n(zisch),0,-1),(z("f:risers-and-fallers/riser-2s-strong.flac",stereo=True,h=80)[:int(d*SR)],0,0),(weit(g),d-len(g)/SR,-9),(e,0,-9),stereo=True)[:len(t)],.01,.03,2)]
@klang("tief",-8,True)
def _():
    H="f:cinematic-hits/cinematic-"; x=misch((z(FS+"firework-1.mp3",0,.07,h=200,f=.8),0,-5),(z(H+"slam-massive.flac",stereo=True,h=40),0,-1),(z(H+"thunder-massive.flac",stereo=True,h=45),.02,-2),(z(SF+"explosionCrunch_004.mp3",f=.6,h=45,stereo=True),0,0),(z(SF+"lowFrequency_explosion_000.mp3",f=.85,h=36,stereo=True),0,-3),
        (n(wumm(96,25,3.,4.2,k=2.5)),0,-1),(streu(steine(),70,3.2,400,0,-15,.45,1.2,1.2,stereo=True),.15,-10),*[(z(O+f"ground_slam-{k%5+1}.mp3",f=.62,h=55,stereo=True),.45+.33*k+.07*(k%3),-8-1.2*k,(-.5,.4,-.2,.6,-.6,.3,0)[k]) for k in range(7)],stereo=True)
    return [hall(satt(hoehen(x,420,3.5),3.2),.16,2.4,3600)]
@klang("brocken",-20)
def _(): return [misch((z(O+f"ground_slam-{i+1}.mp3",h=75,f=(.9,.85,1,.8,.95)[i],k=.4,aus=.25),0,0),(z(C+f"default_gravel_dug.{i%3+1}.ogg",h=180,t=6500,k=.3),.01,-4),(streu(steine(),6,.3,420+i,-2,-14,.7,1.2),.05,-7)) for i in range(5)]
@klang("donner",-10,True)
def _():
    L="c:ENVIRONMENT_mcl_lightning_sounds_lightning_thunder."; r=[]
    for i,(a,ab,d,f) in enumerate(((3,.0,3.6,1),(1,.0,3.6,1),(3,.35,3.4,.84))):
        t=z(L+f"{a}.ogg",ab,ab+d,h=42,f=f,stereo=True); knall=misch((z(SF+f"explosionCrunch_00{(0,1,3)[i]}.mp3",h=900,k=.5,aus=.4,f=1.15),0,0),(z(O+"electric-1.mp3",.3+i,.55+i,h=1500),0,-4),(z(O+"whip-1.mp3",h=700,f=.8,k=.3,aus=.25),.01,-5))
        r.append(hall(satt(misch((weit(knall),0,-4),(blend(t,.01,1.4),.03,0),(n(wumm(105,30,1.,4.5,k=2)),.02,-5),(huelle(z("m:146-thunder.wav",1+2*i,4+2*i,h=40,t=420,stereo=True),.3,.9),.1,-5),stereo=True),1.6),.12,1.8,3200))
    return r
@klang("hammer-donner",-11,True)
def _():
    r=[]
    for i in range(3):
        t=z("c:ENVIRONMENT_mcl_lightning_sounds_lightning_thunder.3.ogg",.2+.3*i,2.4+.3*i,h=45,f=(1.1,1,1.18)[i],stereo=True)
        r.append(hall(satt(misch((z(I+f"impactBell_heavy_00{i+1}.mp3",h=180,t=5000,f=(.9,.82,1)[i],k=1.3,aus=1),0,-7),(z(I+f"impactPlate_heavy_00{i+1}.mp3",h=75,k=.35),0,0),(weit(z(O+"electric-1.mp3",.5+1.1*i,1.15+1.1*i,h=900,aus=.5)),.02,-4),(blend(t,.02,1.1),.06,-1),(n(wumm(130,34,.7,4.5,k=2)),0,-2),stereo=True),1.6),.1,1.3,4000))
    return r
# ---------- Feuerwerk ----------
FW="f:celebration/celebration-fireworks.flac"
@klang("feuerwerk-start",-21)
def _():
    r=[]
    for i,f in enumerate((1,1.14,.9)):
        t=zeit(.95); u=t/.95; pf=np.sin(2*np.pi*np.cumsum((1250+1500*u**.8+22*np.sin(2*np.pi*31*t))*f)/SR)*np.minimum(1,t/.05)*(1-u)**.6; zisch=filt(rausch(.95,i+2),np.linspace(1800,4200,len(t))*f,.5,1)*np.minimum(1,t/.015)*np.exp(-t/.42)
        r.append(misch((n(zisch),0,0),(n(pf),.03,-9),(z(FW,0,1.0,h=700,f=f),0,-4),(z("c:ITEMS_mcl_bows_sounds_mcl_bows_firework.ogg",h=260,k=.4,aus=.3),0,-7)))
    return r
@klang("feuerwerk",-13,True)
def _():
    r=[]
    for i,(a,u,v) in enumerate(((1,1.375,1.5),(2,.0,.5),(3,.0,.9),(4,1.555,2.2),(2,1.97,2.6))):
        kn=hp(rausch(1.5,i),3500); g=rng(70+i); e=np.zeros(len(kn))
        for _ in range(55): s=int(SR*(.12+1.2*g.random()**.8)); m=int(SR*g.uniform(.003,.014)); e[s:s+m]+=(np.linspace(1,0,m)*g.uniform(.25,1))[:max(0,len(e)-s)]
        r.append(hall(misch((z(FS+f"firework-{a}.mp3",u,v,h=70,f=(1,.95,1,1.05,.9)[i],stereo=True),0,0),(z("f:booms-and-bass/boom-hit-medium.flac",h=50,t=900,k=.8,aus=.6,f=(1,.9,1.1,.95,1.05)[i],stereo=True),0,-2),(z(FW,1.05,2.4,h=300,stereo=True,aus=.9,f=(1,1.1,.92,1.05,.97)[i]),.01,-7),(weit(n(kn*e*(1-zeit(1.5)[:len(kn)]/1.6))),0,-8-i%3),stereo=True),.16,1.7,4500))
    return r
# ---------- Kaputt und wieder heil ----------
metall=lambda: [z(I+f"impactMetal_light_00{k}.mp3",h=500,k=.2) for k in range(5)]+[z(I+f"impactTin_medium_00{k}.mp3",h=400,k=.2) for k in range(5)]
glas=lambda: [z(I+f"impactGlass_light_00{k}.mp3",h=900,k=.16) for k in range(5)]
holz=lambda: [z(I+f"impactWood_light_00{k}.mp3",h=160,k=.14) for k in range(5)]
@klang("uhr-kaputt",-13,True)
def _(): return [hall(misch((z(I+f"impactPlate_heavy_00{i+2}.mp3",h=75,k=.4),0,0),(z(I+f"impactPlank_medium_00{i}.mp3",h=90,k=.35),0,-2),(z(C+f"default_break_glass.{i+2}.ogg",h=250,stereo=True),.01,-5),(z(O+f"clang-{2-i}.mp3",h=250,k=1.3,aus=1,f=.9),.0,-9),(z(O+"spring-1.mp3",h=300,f=(1.15,.95)[i]),.16,-9,.4),(streu(metall()+glas()+holz(),26,1.1,500+i,0,-14,.8,1.5,1.3,stereo=True),.06,-9),(n(wumm(120,45,.35,5,k=1.6)),0,-4),(z(O+f"clock_tick-{i+1}.mp3",0,.3,h=500),.9,-16),stereo=True),.08,.8,5000) for i in (0,1)]
@klang("link-kaputt",-16,True)
def _(): return [misch((z(I+f"impactPlank_medium_00{i}.mp3",h=90,k=.35,f=(1,.9,1.08,.95,1.04)[i]),0,0),(z(O+f"twig_snap-{i%2+1}.mp3",h=180,k=.3,f=.75),0,-2),(z(I+f"impactWood_heavy_00{i}.mp3",h=85,k=.25),0,-2),(z(C+f"default_break_glass.{i%3+1}.ogg",h=600,k=.45,aus=.3),.01,-11),(streu(holz()+metall()[:2],16,.6,520+i,0,-14,.7,1.5,1.3,stereo=True),.05,-6),stereo=True) for i in range(5)]
@klang("heil",-15,True)
def _():
    r=[]
    for i,g in enumerate((261.63,293.66)):
        w=[(n(klinge(g*a,2.6,((1,1,1),(2,.5,.7),(3.01,.2,.5),(4.02,.1,.3)),30+k,.005)),.62+.055*k,-4-.8*k,(-.5,.4,-.2,.5,-.6,.3,0)[k]) for k,a in enumerate((1,1.26,1.498,1.888,2.245,2.996,4))]
        r.append(hall(misch((z("f:reverse-whooshes/reverse-whoosh-medium-strong.flac",stereo=True,h=120),0,-3),(z(O+f"magic-{(4,1)[i]}.mp3",stereo=True,h=180,t=8000),.1,-9),*w,(z("f:shimmers/shimmer-long-sparkle.flac",stereo=True,h=2000),.62,-14),(n(wumm(70,150,.5,3)),.15,-12),stereo=True),.16,1.6,6000))
    return r
@klang("uhr-heil",-20,True)
def _(): return [hall(misch((z(C+f"default_place_node.{i+1}.ogg",h=85,k=.25),0,0),(z(I+f"impactMetal_light_00{i}.mp3",h=400,k=.2),.0,-7),(n(klinge(f,1.6,((1,1,1),(2.76,.3,.5),(5.4,.12,.3)),i)),.16,-4),(n(klinge(f*1.335,1.8,((1,1,1),(2.76,.3,.5),(5.4,.12,.3)),i+5)),.34,-3),stereo=True),.1,.8,6000) for i,f in enumerate((783.99,880))]
@klang("link-heil",-22)
def _(): return [misch((z(O+f"hammer-{i+1}.mp3",h=150,t=8000,k=.16),0,0),(z(C+f"default_place_node.{i%3+1}.ogg",h=90,k=.25,f=(1,.95,1.06,.9)[i]),.0,-2),(n(mono(klinge((1046.5,1174.7,987.8,1318.5)[i],.5,((1,1,.7),(2,.3,.4)),i))),.06,-9)) for i in range(4)]
