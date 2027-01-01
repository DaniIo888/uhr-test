# Was die Figuren machen: Bett, Elytra, Rakete, Perlen, Angel, Wasser, Hammer, Tippen, Essen und die Schleifen (Wind, Feuer, Strom)
from natur import *; from stimme import *
B="c:ITEMS_mcl_bows_sounds_mcl_bows_"
# ---------- Bett ----------
@klang("bett",-22)
def _(): return [misch((z(C+f"default_place_node.{i+1}.ogg",h=130,k=.25),0,0),(z(I+f"impactWood_medium_00{i}.mp3",h=140,k=.2),.0,-4),(z("f:foley/foley-fabric-slide.flac",h=200,f=(.9,1.05)[i]),.06,-2),(z(R+f"cloth{i+2}.mp3",h=320,k=.3,an=.01),.1,-9)) for i in (0,1)]
@klang("decke",-28)
def _(): return [misch((z(C+f"mcl_sounds_cloth.{i+1}.ogg",h=220,t=8000,f=(1,1.1,.95,1.05)[i]),0,0),(z("f:foley/foley-fabric-slide.flac",h=260,t=6500,f=(.8,.9,.72,1)[i]),.03,-2)) for i in range(4)]
@klang("hinlegen",-26)
def _(): return [misch((z(I+f"impactSoft_medium_00{i}.mp3",h=75,t=1500),0,0),(z(R+f"cloth{3-i}.mp3",h=150,t=6000,k=.35),.01,-1),(z(R+f"creak{i+1}.mp3",0,.35,h=300,t=4000),.06,-13)) for i in (0,1)]
@klang("bett-weg",-23)
def _(): return [misch((z(I+f"impactWood_medium_00{i+2}.mp3",h=90,k=.2),0,0),(z(R+f"cloth{i+3}.mp3",h=180,k=.3),0,-3),(z("f:pops/pop-medium-out.flac",f=.9+.15*i),.01,-6)) for i in (0,1)]
# ---------- Fliegen ----------
@klang("elytra-auf",-19)
def _(): return [misch((z(O+"wing_flap-1.mp3",.05,.62,h=120,f=(.95,.85,1.05)[i]),0,0),(z(f"f:whooshes/whoosh-medium-{('medium','hard','soft')[i]}.flac",h=150,f=1.15),0,-4),(z(R+f"cloth{i+2}.mp3",h=300,k=.25),.05,-7),(n(wumm(150,80,.2,5)),.03,-9)) for i in range(3)]
@klang("elytra-zu",-24)
def _(): return [misch((z(O+"wing_flap-2.mp3",.05,.3,h=110,f=(.8,.9)[i]),0,0),(z("c:ITEMS_mcl_armor_sounds_mcl_armor_unequip_leather.ogg",h=150),.06,-3),(z("f:foley/foley-fabric-slide.flac",h=200,f=1.2),.02,-6)) for i in (0,1)]
@klang("fluegel",-26)
def _(): return [misch((z("f:whooshes/whoosh-medium-medium.flac",h=150,t=5200,f=f),0,0),(z("f:foley/foley-fabric-slide.flac",h=260,t=6000,f=f*1.1),.05,-4),(z(O+"wing_flap-2.mp3",.05,.3,h=230,t=4000,f=f*.8,an=.02),.03,-9)) for f in (1,.9,1.12,.82)]
@klang("zuenden",-22)
def _(): return [misch((z(FS+f"matchstick-{a}.mp3",h=300,k=k,aus=.2),0,0),(z(O+f"hiss-{i+1}.mp3",h=700,t=9000,k=.5,aus=.3),.04,-9)) for i,(a,k) in enumerate(((2,.42),(4,.34),(1,.4)))]
@klang("rakete",-16,True)
def _():
    r=[]
    for i in range(3):
        f=(1,.9,1.1)[i]; d=weit(blend(lp(hoch(hp(q(O+"whoosh-1.mp3",.15+.2*i,1.9+.1*i),250),f*.8),3600),.02,.9)); t=huelle(z(SF+f"thrusterFire_00{i}.mp3",.3*i,1.3+.3*i,stereo=True,h=160),.03,.3)
        r.append(misch((d,0,0),(z(B+"firework.ogg",k=.9,h=110,aus=.5,f=f),0,-2),(t,0,-4),(z(f"f:whooshes/whoosh-medium-{('hard','medium','hard')[i]}.flac",stereo=True,h=160,f=f*.95),.02,-1),(weit(z("c:ITEMS_mcl_fireworks_sounds_mcl_fireworks_rocket.ogg",.02,.6,h=250,f=f)),0,-5),(n(wumm(140,58,.22,6)),0,-12),stereo=True))
    return r
# ---------- Enderperlen ----------
E="c:ENTITIES_mobs_mc_sounds_mobs_mc_enderman_teleport_"
@klang("perle-wurf",-24)
def _(): return [misch((z("c:ITEMS_mcl_throwing_sounds_mcl_throwing_throw.ogg",h=150,f=(1,.92,1.1)[i]),0,0),(z(("m:002-whoosh-fast.wav","m:009-swish.wav","m:003-whoosh-fast.wav")[i],h=250,f=1.1,k=.25),.01,-3),(z("f:pops/pop-small-bubble.flac",f=.9),.02,-14)) for i in range(3)]
@klang("perle-weg",-19,True)
def _(): return [hall(misch((weit(z(E+"src.ogg",h=90,f=f)),0,0),(z(O+"portal-3.mp3",stereo=True,h=300,t=7000,f=.9*f),0,-9),(z("f:reverse-whooshes/reverse-whoosh-short-soft.flac",stereo=True,h=250,f=1.3),0,-7),(n(wumm(70,210,.2,3)),0,-10),stereo=True),.1,.5,6000) for f in (1,.93,1.08)]
@klang("perle-da",-19,True)
def _(): return [hall(misch((weit(z(E+"dst.ogg",h=90,f=f)),0,0),(z(O+"portal-4.mp3",stereo=True,h=300,t=7000,f=1.1*f,k=.4,aus=.2),0,-9),(z("f:shimmers/shimmer-short-soft.flac",stereo=True,f=.8*f),.02,-15),(n(wumm(190,62,.2,4)),0,-8),stereo=True),.1,.5,6000) for f in (1,1.07,.92)]
@klang("perlenstaub",-27)
def _(): return [misch((z(O+f"portal-{i+3}.mp3",h=500,t=8000,f=1.3,k=.3,aus=.2),0,0),(z("f:shimmers/shimmer-short-sparkle.flac",f=.9),0,-8)) for i in (0,1)]
# ---------- Angel ----------
REEL="c:ITEMS_mcl_fishing_sounds_reel.ogg"
@klang("auswurf",-23)
def _(): return [misch((z(a,h=200,f=f),0,0),(huelle(z(REEL,.1*i,.1*i+.5,h=900,f=1.25),.02,.16),.09,-9),(z("c:ITEMS_mcl_throwing_sounds_mcl_throwing_throw.ogg",h=200),.02,-6)) for i,(a,f) in enumerate((("m:001-whoosh-fast.wav",.85),("f:whooshes/whoosh-fast-hard.flac",.8),("m:008-swish.wav",.95)))]
@klang("rolle",-27)
def _(): return [misch((z(REEL,.05+.25*i,.05+.25*i+.42,h=700,t=9000,f=(1,.94,1.05)[i]),0,0),(z("f:mechanical/mechanical-ratchet-light.flac",h=400,f=(1,1.1,.92)[i],k=.4),0,-5)) for i in range(3)]
@klang("blubb",-23)
def _(): return [misch((z("c:ITEMS_mcl_fishing_sounds_bloop.ogg",h=130,k=.35),0,0),(z(O+"splash-4.mp3",h=300),.02,-9)), misch((z(O+"bubbles-3.mp3",h=150,f=.85),0,0),(z("f:pops/pop-large-bubble.flac"),0,-5)), misch((z("f:pops/pop-large-bubble.flac",f=.85),0,0),(z(O+"splash-1.mp3",h=300,k=.2),.03,-8))]
@klang("angel-reisst",-20)
def _(): return [misch((z(R+"creak3.mp3",0,.18,h=350,f=1.3),0,-8),(z("f:interface/click-snap-firm.flac",h=150),.14,0),(z(O+f"twig_snap-{i+1}.mp3",h=250,k=.14),.14,-2),(z(O+f"spring-{i+2}.mp3",h=500,f=1.6,k=.22,aus=.16),.15,-10),(z("m:009-swish.wav",h=500,f=1.3),.16,-7)) for i in (0,1)]
# ---------- Wasser ----------
@klang("eimer-hin",-20)
def _(): return [misch((z(C+"mcl_sounds_place_node_water.ogg",h=90,f=(1,.93,1.07)[i],k=1.1,aus=.6),.02,0),(z(O+f"splash-{(2,5,1)[i]}.mp3",h=150,k=.5,aus=.25),.04,-3),(z(R+f"metalPot{i+1}.mp3",h=350,k=.14),0,-13),(n(wumm(190,80,.14,5)),.03,-9)) for i in range(3)]
@klang("eimer-weg",-22)
def _(): return [misch((z(C+"mcl_sounds_dug_water.ogg",h=120,f=(1,1.08,.93)[i],k=.9,aus=.45),0,0),(z(O+f"bubbles-{(3,2,3)[i]}.mp3",h=200,f=1.1,k=.35),.06,-7),(z(R+f"metalPot{i+1}.mp3",h=350,k=.16,f=1.1),.16,-11)) for i in range(3)]
@klang("platsch",-16,True)
def _(): return [misch((weit(z(C+f"default_water_footstep.{a}.ogg",h=110,f=f,k=1.5,aus=1)),0,0),(weit(z(C+"mcl_sounds_place_node_water.ogg",h=120,f=f*.85,k=1.3,aus=.9)),.02,-1),(z(O+f"splash-{b}.mp3",stereo=True,h=160,f=f,k=.6,aus=.4),0,-5),(n(wumm(170,62,.2,5)),0,-9),(weit(z("c:ITEMS_mcl_fishing_sounds_watersplash.ogg",h=250)),.05,-7),stereo=True) for a,b,f in ((3,2,.82),(1,5,.78),(3,1,.92),(1,2,.88))]
# ---------- Kleine Gesten ----------
@klang("salto",-25)
def _(): return [misch((z(f"f:whooshes/whoosh-medium-{a}.flac",h=170,f=f),0,0),(z(R+f"cloth{i+1}.mp3",h=250,k=.3),.08,-8)) for i,(a,f) in enumerate((("soft",1.15),("medium",1.25),("soft",1.02)))]
@klang("ducken",-31)
def _(): return [z(R+f"cloth{a}.mp3",h=200,t=7000,f=f,k=.22,aus=.12) for a,f in ((2,1.05),(4,1.1),(1,1.1),(3,1.15))]
@klang("pfiff",-25)
def _(): return [hall(pfeife(p,i),.07,.45,6000,stereo=False) for i,p in enumerate((
    [[(0,1250),(.07,1900),(.2,2250)],[(.27,2150),(.36,2350),(.56,1400)]],
    [[(0,1900),(.1,1950)],[(.15,1900),(.25,1950)],[(.3,1950),(.42,2600),(.66,2500)]],
    [[(0,2400),(.12,1700),(.24,1650)],[(.31,1700),(.42,2300),(.52,2900)]]))]
@klang("schnarch",-28)
def _():
    a=n(lp(hp(q(FS+"snore-3.mp3",3.16,4.38),130,3),4000)); b=n(lp(hp(q(FS+"snore-2.mp3",1.56,3.0),220,3),4000)); aus=n(lp(hp(q(FS+"snore-3.mp3",.68,2.05),450),5000))
    return [misch((blend(hoch(a,f),.05,.12),0,0),(blend(hoch(b,f),.1,.2),.08,-9),(blend(hoch(aus,g),.15,.5),1.24/f+.22,-10)) for f,g in ((1,1),(.9,1.08),(1.1,.95),(.95,1.15))]
@klang("gaehn",-26)
def _():
    r=[]
    for k,(g,h,hell,t) in enumerate(((1,.25,2300,1),(.95,.5,1700,1.12),(1.04,.35,2000,.92))):
        y=kehle(2.1*t,((0,118/t),(.45,172/t),(1.1,150/t),(2.1*t,88/t)),((0,"ö"),(.35,"A"),(1.2,"a"),(1.8,"o"),(2.1*t,"ö")),((0,0),(.3,.9),(.9,1),(1.6,.5),(2.1*t,0)),((0,h*.6),(1,h),(2.1*t,h*3)),k+3,g,.66,.02,hell); r.append(hall(misch((n(luft(.9,"u","a",k)),0,-6),(n(y),.85,0)),.05,.3,4000,stereo=False))
    return r
T="m:059-typing.wav"
@klang("tippen",-32)
def _(): return [z(T,u,v,h=170,t=9000) for u,v in ((0,.1),(.405,.53),(.665,.78),(.985,1.1),(1.225,1.34),(1.495,1.6))]+[misch((z(f"f:keyboard/keyboard-{a}.flac",h=150),0,0),(z(T,.405,.5,h=300),0,-6)) for a in ("letter-medium","letter-soft","letter-firm","space-medium")]
@klang("tippen-enter",-29)
def _(): return [misch((z(f"f:keyboard/keyboard-return-{a}.flac",h=130),0,0),(z("m:057-typing.wav",0,.09,h=200),0,-5)) for a in ("firm","medium")]
@klang("laptop",-27)
def _(): return [misch((z("f:foley/foley-plastic-touch.flac",h=200),0,0),(z("f:interface/click-latch-soft.flac",h=250),.07,-4)),misch((z(R+"metalLatch.mp3",h=400,k=.1),0,-5),(z("f:foley/foley-plastic-touch.flac",h=150,f=.85),.03,0))]
@klang("klatsch",-27)
def _():
    r=[]
    for i,g in enumerate((1291,1120,1400,1210,1330,1060)): h=n(bp(rausch(.12,i*9),g/1.88,g*1.88,1)*np.exp(-zeit(.12)/.0124)); r.append(hall(misch((h,0,0),(z(O+f"clap-{i%3+1}.mp3",h=300,f=(1,.94,1.06,1.1,.97,1.03)[i]),0,1.8)),.13,.16,7000,.005,stereo=False))
    return r
@klang("jubel",-23,True)
def _(): return [hall(z(f"k:music-jingles/jingles_PIZZI{a}.mp3",stereo=True,h=120),.08,.6,6000) for a in ("01","04","07")]
# ---------- Hammer ----------
@klang("hammer-heben",-22)
def _(): return [misch((z("f:whooshes/whoosh-slow-medium.flac",h=90,f=1.2+.15*i),0,0),(z(O+f"clang-{3-i}.mp3",h=350,k=.8,aus=.6,an=.12),.05,-15),(z(O+"electric-1.mp3",.4+i,1.1+i,h=900,an=.3),.05,-16)) for i in (0,1)]
def wucht(i,tief=1.):
    return misch((z(I+f"impactPlate_heavy_00{i}.mp3",h=75,k=.4),0,0),(z(O+f"ground_slam-{(2,4,5,1)[i]}.mp3",h=70,stereo=True),0,-1),(n(wumm(155*tief,40*tief,.55,5,k=2)),0,-2),(z(I+f"impactBell_heavy_00{i}.mp3",h=140,t=3800,f=.72,k=.9,aus=.7),0,-14),(z(SF+f"explosionCrunch_00{(0,2,3,1)[i]}.mp3",h=90,t=6500,k=.5,aus=.35,stereo=True),.004,-5),(streu([z(I+f"footstep_concrete_00{k}.mp3",h=150) for k in range(5)],10,.5,200+i,0,-14,.6,1.3,stereo=True),.08,-12),stereo=True)
@klang("mace",-12,True)
def _(): return [hall(satt(wucht(i,(1,.92,1.07)[i]),1.5),.1,.8,4500) for i in range(3)]
@klang("haemmern",-22)
def _(): return [misch((z(O+f"hammer-{i+1}.mp3",h=130,t=9000,f=(1,1.05,.95,1,1.08)[i]),0,0),(z(I+f"impactWood_heavy_00{i}.mp3",h=85,k=.2),0,-2),(z(I+f"impactMetal_light_00{i}.mp3",h=700,k=.1),0,-15)) for i in range(5)]
# ---------- Essen ----------
@klang("essen",-25)
def _(): return [misch((n(blend(hp(lp(q(O+f"eat-{a}.mp3",u,v),7000),130),.004,.06)),0,0),(z("c:PLAYER_mcl_hunger_sounds_mcl_hunger_bite.ogg",h=110,f=(.9,1,1.1,.85,.95)[i]),0,-5),(z(I+f"impactSoft_medium_00{i}.mp3",h=150,t=1500,k=.08),.01,-9)) for i,(a,u,v) in enumerate(((1,.12,.58),(2,.02,.42),(3,.2,.6),(4,.01,.45),(5,.19,.62)))]
@klang("biss",-23)
def _(): return [misch((z("c:PLAYER_mcl_hunger_sounds_mcl_hunger_bite.ogg",h=120,f=f),0,0),(z(O+f"chop_food-{i+1}.mp3",0,.3,h=300,k=.14),0,-6)) for i,f in enumerate((1,.92,1.08))]
# ---------- Schleifen ----------
@klang("wind",-22,False,8)
def _(): return [schleife(n(wind(10.4,18,258,916,.79,.19,2.14)+lp(hp(rausch(10.4,5),1200),6000)*.28*lfo(10.4,.4,1,1.14,7)),8,2)]
@klang("feuer",-29,False,7)
def _(): return [schleife(n(prasseln(8.4,31,55))+n(lp(hp(rausch(8.4,3),131),420)*lfo(8.4,.5,1,2.2,6)+.24*bp(rausch(8.4,4),600,2400)*lfo(8.4,.2,1,3.5,7))*db(-15),7,1)]
@klang("strom",-26,False,3)
def _():
    r=rng(3); b=n(hp(q(SF+"spaceEngineLarge_000.mp3",.4,4.4,trimm=False),90)); t=zeit(4)[:len(b)]; s=sum(np.sin(2*np.pi*100*k*t+r.uniform(0,6))/k**.6 for k in range(1,16)); k=np.zeros(len(t))
    for _ in range(30): a=int(r.uniform(0,3.9)*SR); m=int(r.uniform(.003,.014)*SR); k[a:a+m]+=(hp(r.standard_normal(m+64),1600)[:m]*np.linspace(1,0,m)*r.uniform(.2,1))[:max(0,len(k)-a)]
    return [schleife(b*db(-4)+n(s*(1+.2*np.sin(2*np.pi*7*t)))*db(-5)+n(k)*db(-4),3,.5)]