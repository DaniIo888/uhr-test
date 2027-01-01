# Nur für die geheimen Besuche: Egg (Buch, Stuhl, Regal), Null-Soldaten (Portale, Rüstung, Schwerter, Totem, Leine), Parrot
from natur import *
# ---------- Egg ----------
@klang("seite",-25)
def _(): return [misch((frueh(z(a,u,v,h=150,t=10000,f=f),.03,-11),0,0),(frueh(z("f:foley/foley-paper-slide.flac",h=300,f=.9*f,k=.35)),.02,-11)) for a,u,v,f in ((O+"page_turn-1.mp3",0,None,1),(O+"page_turn-2.mp3",0,None,1),(O+"page_turn-3.mp3",0,None,.94),(O+"page_turn-4.mp3",0,None,1),("m:015-page-turn.wav",1.5,2.3,1),("m:015-page-turn.wav",5.5,6.2,1),("m:015-page-turn.wav",3.05,3.6,.95))]
@klang("buch-auf",-24)
def _(): return [misch((z(R+f"cloth{(3,4)[i]}.mp3",h=150,t=6000,f=(.8,.9)[i],an=.01),0,-3),(z(I+f"impactSoft_medium_00{i}.mp3",h=100,k=.1),.0,-6),(frueh(z(O+f"page_turn-{(1,4)[i]}.mp3",h=160,f=(.82,.88)[i]),.03,-11),.08,0),(frueh(z("m:015-page-turn.wav",1.5,2.3,h=200,f=(.9,1)[i]),.03,-11),.2,-7),(z(I+f"impactSoft_medium_00{i+2}.mp3",h=110,k=.1),.3,-9)) for i in (0,1)]
@klang("buch-zu",-22)
def _(): return [misch((z(R+"bookClose.mp3",h=75,f=(.85,.76)[i]),.05,0),(z("f:everyday-props/props-book-close.flac",h=80,f=(.9,1)[i]),.05,-1),(z("f:foley/foley-paper-slide.flac",h=300,k=.14,f=1.3),0,-10),(z(I+f"impactSoft_medium_00{i}.mp3",h=75),.05,-5)) for i in (0,1)]
@klang("stuhl",-23)
def _(): return [misch((z(I+f"impactWood_heavy_00{i}.mp3",h=85,k=.22),0,0),(z(I+f"impactWood_light_00{i}.mp3",h=200,f=1.15,k=.12),.03,-4),(z(C+f"default_place_node.{i%3+1}.ogg",h=100,f=.85,k=.22),0,-3),(z(O+f"hammer-{i+1}.mp3",h=250,t=6000,k=.12),.0,-9)) for i in range(5)]
@klang("polster",-24)
def _(): return [misch((z(I+f"impactSoft_heavy_00{i}.mp3",h=75,t=1100,k=.3),0,0),(z("f:foley/foley-fabric-slide.flac",h=170,t=5000,f=(.62,.7)[i]),.02,0),(z(R+f"creak{i+2}.mp3",0,.4,h=300,t=3000),.1,-14),(z("c:ITEMS_mcl_armor_sounds_mcl_armor_equip_leather.ogg",h=180,f=.85),.03,-5)) for i in (0,1)]
@klang("stuhl-kaputt",-19)
def _(): return [misch((z(O+f"twig_snap-{i%2+1}.mp3",h=130,k=.4,f=(.62,.55,.7)[i]),0,0),(z(I+f"impactPlank_medium_00{i+1}.mp3",h=85,k=.3),0,0),(z(R+f"cloth{i+2}.mp3",h=250,k=.3),.03,-5),(z(O+f"spring-{i+2}.mp3",h=350,k=.3),.08,-13),(streu([z(I+f"impactWood_light_00{k}.mp3",h=160,k=.14) for k in range(5)],9,.4,600+i,0,-12,.7,1.4),.06,-5)) for i in range(3)]
@klang("regal",-23)
def _(): return [misch((z(I+f"impactWood_medium_00{i}.mp3",h=85,k=.2),0,0),(z(R+f"bookPlace{i%3+1}.mp3",h=110,f=(1,.95,1.05,.9,1.1)[i]),.02,-1),(z(R+f"bookFlip{i%2+2}.mp3",h=500,k=.12),.05,-10),(z(C+f"default_place_node.{i%3+1}.ogg",h=90,f=1.1,k=.2),0,-3)) for i in range(5)]
@klang("regal-weg",-23)
def _(): return [misch((z(I+f"impactWood_medium_00{i}.mp3",h=100,k=.16,f=1.12),0,0),(z(R+f"bookFlip{i%2+2}.mp3",h=300,k=.25),.01,-3),(z(C+f"default_dig_choppy.{i%3+1}.ogg",h=120,k=.2),0,-2)) for i in range(4)]
# ---------- Null ----------
@klang("portal-stein",-22)
def _(): return [misch((z(C+f"default_place_node_hard.{i%2+1}.ogg",h=110,f=(.84,.78,.9,.74,.86)[i]),0,0),(z(I+f"impactPlate_medium_00{i}.mp3",h=160,k=.35,aus=.25,f=.85),0,-3),(z(I+f"footstep_concrete_00{i}.mp3",h=130,f=.75),0,-2),(z(C+f"default_dig_cracky.{i%3+1}.ogg",h=400,f=.8,k=.12),0,-7),(z(I+f"impactBell_heavy_00{i}.mp3",h=300,t=3500,k=.5,aus=.4,f=1.2),0,-17)) for i in range(5)]
@klang("portal-auf",-16,True)
def _(): return [hall(misch((z("c:ITEMS_mcl_fire_sounds_fire_flint_and_steel.ogg",h=300),0,-5),(z("f:whooshes/whoosh-slow-hard.flac",stereo=True,h=70,f=(1,.88)[i]),.12,0),(z(O+"portal-2.mp3",stereo=True,h=160,t=5500,f=(.62,.55)[i]),.2,-4),(z(O+"magic-3.mp3",stereo=True,h=120,t=4200,f=(.7,.62)[i]),.18,-8),(n(wumm(48,132,.9,2.2,k=1.6)),.15,-5),(z("f:shimmers/shimmer-medium-soft.flac",stereo=True,f=.6),.45,-14),stereo=True),.18,1.3,4000) for i in (0,1)]
@klang("portal",-31,True,6)
def _():
    d=8.2; t=zeit(d); y=np.zeros((len(t),2)); r=rng(9)
    for k,(f,w) in enumerate(((294,.1667),(349.7,.3333),(415.8,.1667),(588,.3333),(699.3,.5),(831.6,.1667))):
        for c in (0,1): g=f*2**(.9/12*np.sin(2*np.pi*w*t+k*1.3+c*.5)+.22/12*np.sin(2*np.pi*4.9*t+k)); a=np.clip(np.sin(2*np.pi*.16667*(1+k%3)*t+k*2.1+c*.9),0,1)**1.5; y[:,c]+=np.sin(2*np.pi*np.cumsum(g)/SR)*a/(1+.25*k)
    o=np.stack([filt(rausch(d,c+1),760+420*np.sin(2*np.pi*.33333*t+c*1.4),.93,1)*(.35+.65*np.sin(2*np.pi*.16667*t+c*1.4)**2) for c in (0,1)],1); h=blend(hoch(hp(q(FS+"wolf_howl-2.mp3",.3,3.2),150),.42),1.2,2.2); h=n(np.r_[h,np.zeros(max(0,len(t)-len(h)))][:len(t)])
    return [schleife(hall(misch((n(y),0,0),(n(o),0,-12),(weit(h),0,-5),stereo=True),.4,1.8,3500)[:len(t)],6,1.5)]
@klang("portal-raus",-19,True)
def _(): return [hall(misch((z("f:reverse-whooshes/reverse-whoosh-short-strong.flac",stereo=True,h=120,f=(1,.9,1.1,.95)[i]),0,-2),(z(O+"portal-4.mp3",stereo=True,h=140,t=6000,f=(.75,.68,.82,.6)[i]),.22,0),(z(f"c:ITEMS_mcl_armor_sounds_mcl_armor_equip_{('iron','chainmail','diamond','iron')[i]}.ogg",h=250,f=.9),.3,-6),(n(wumm(140,50,.3,4)),.24,-6),stereo=True),.12,.8,4500) for i in range(4)]
@klang("portal-zu",-19,True)
def _(): return [hall(misch((z(O+"portal-1.mp3",stereo=True,h=150,f=(.7,.8,.62)[i]),0,0),(z(C+f"default_break_glass.{i+1}.ogg",h=400,k=.5,aus=.35,stereo=True),.02,-6),(z("f:shimmers/shimmer-medium-bright.flac",stereo=True,f=.7)[::-1].copy()[-int(.5*SR):],0,-15),(n(wumm(180,45,.35,4)),0,-5),stereo=True),.14,.9,5000) for i in range(3)]
@klang("ruestung",-27)
def _(): return [misch((hoehen(z(f"c:ITEMS_mcl_armor_sounds_mcl_armor_{a}.ogg",h=230,f=f*.86,k=.24,aus=.16),3600,-8),0,0),(z(I+f"footstep_concrete_00{i%5}.mp3",h=110,f=.9),0,-1),(z(C+f"default_metal_footstep.{i%3+1}.ogg",h=150,t=4500,f=.9,k=.2),0,-4)) for i,(a,f) in enumerate((("equip_iron",1),("equip_chainmail",1),("unequip_iron",.95),("equip_diamond",.85),("unequip_chainmail",1.05),("equip_iron",1.12)))]
@klang("klirr",-17)
def _(): return [hall(hoehen(misch((z(O+"clang-4.mp3",h=400,f=(.86,.78,.94,.82,.9)[i]),0,-3),(z(I+f"impactMetal_medium_00{i}.mp3",h=250,k=.4,aus=.3),0,0),(z(I+f"impactMetal_heavy_00{i}.mp3",h=180,k=.45,aus=.35),0,-2),(z(I+f"impactPlate_light_00{i}.mp3",h=180,k=.3,aus=.2),0,-5),(mono(klinge((1240,1100,1390,1170,1310)[i],.7,((1,1,.6),(1.47,.7,.5),(2.33,.45,.4),(3.1,.2,.3)),i)),0,-13),(z(I+f"impactPunch_medium_00{i}.mp3",h=100,k=.12),0,-4)),3800,-7),.07,.5,5000,stereo=False) for i in range(5)]
@klang("totem",-12,True)
def _():
    r=[]
    for i,g in enumerate((196.,220.)):
        ak=[(n(klinge(g*a,2.8,((1,1,1),(2,.6,.8),(3.01,.35,.6),(4.02,.2,.4),(6,.08,.3)),60+k,.006)),.05+.07*k,-5-.5*k,(-.5,.4,-.2,.5,-.6,.3,.1)[k]) for k,a in enumerate((1,1.498,2,2.52,2.996,4,5.04))]
        r.append(hall(misch((z(M+"mcl_totems_totem.ogg",stereo=True,h=80,f=(1,.93)[i]),0,0),(n(wumm(150,42,.6,4.5,k=1.8)),0,-4),*ak,(z("f:shimmers/shimmer-long-bright.flac",stereo=True,h=1200),.1,-9),(z(O+f"magic-{(1,5)[i]}.mp3",stereo=True,h=250,t=8000),.0,-8),(huelle(z(FS+"frying_sizzle-2.mp3",.5,2.8,h=3000,stereo=True),.05,.7),.1,-15),stereo=True),.16,1.5,6500))
    return r
@klang("leine",-24)
def _(): return [misch((z("k:casino-audio/cards-pack-take-out-1.mp3",.0,.36,h=220,t=4500,f=(.8,.9,.72,.85)[i]),0,0),(z(R+f"handleSmallLeather{('','2')[i%2]}.mp3",h=150,f=(.9,1,1.05,.85)[i]),.02,-1),(z(R+f"creak{i%3+1}.mp3",.05*i,.05*i+.22,h=350,t=3800),.05,-11),(z(R+f"cloth{i+1}.mp3",h=250,k=.18),.1,-3)) for i in range(4)]
# ---------- Parrot ----------
@klang("papagei",-22)
def _(): return [z(M+"mobs_mc_parrot_random.1.ogg",h=350,f=.95), z(M+"mobs_mc_parrot_random.2.ogg",h=350,f=.9), n(gleit(hp(q(O+"crow-1.mp3"),400),1.75,1.35)), misch((n(gleit(hp(q(O+"crow-1.mp3",0,.3),400),1.5,2.1)),0,0),(z(M+"mobs_mc_parrot_random.2.ogg",h=350,f=1.1),.22,-2)), misch((z(M+"mobs_mc_parrot_random.2.ogg",h=350),0,0),(z(M+"mobs_mc_parrot_random.2.ogg",h=350,f=1.15),.17,-2),(z(M+"mobs_mc_parrot_random.2.ogg",h=350,f=.85),.36,-1))]
