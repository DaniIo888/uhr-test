# Schritte, Abbauen, Brechen, Setzen, Knöpfe, Punkte, Truthähne, Treffer
from natur import *
# ---------- Schritte ----------
@klang("schritt-gras",-31)
def _(): return [misch((z(C+f"default_dirt_footstep.{i%2+1}.ogg",h=95,t=3200,f=(1,1.06,.94,1.1,.9,1.03,.97)[i],k=.16),0,0) if 0 else (z(I+f"footstep_grass_00{i%5}.mp3",h=95,t=7000,f=(1,1,1,1,1,1.1,.92)[i]),0,0),(blend(z(O+f"leaves-{i%5+1}.mp3",.02*i,.02*i+.16,h=700,t=9000),.012,.07),.012,-7),(z(I+f"impactSoft_medium_00{i%5}.mp3",h=95,t=900,k=.09),0,-6)) for i in range(7)]
@klang("schritt-erde",-31)
def _(): return [misch((z(I+f"footstep_carpet_00{i%5}.mp3",h=75,f=(.95,1.03,.9,1.08,1,.85)[i]),0,0),(z(I+f"footstep_grass_00{(i+2)%5}.mp3",f=.78,t=3000,h=150),.004,-3),(z(C+"default_gravel_footstep.%d.ogg"%(i%4+1),t=2500,h=300,k=.12),.01,-13)) for i in range(6)]
@klang("schritt-sand",-31)
def _(): return [misch((z(C+f"default_sand_footstep.{i%3+1}.ogg",h=160,t=8500,f=(1,.94,1.05,1.1,.88,.97)[i],k=.24),0,0),(z(I+f"footstep_carpet_00{i%5}.mp3",h=90,t=700),.01,-9)) for i in range(6)]
@klang("schritt-schnee",-31)
def _(): return [misch((z(I+f"footstep_snow_00{i}.mp3",h=130,k=.3),0,0),(z(C+f"pedology_snow_soft_footstep.{i%4+1}.ogg",h=150,k=.3),.005,-5)) for i in range(5)]
@klang("schritt-kies",-31)
def _(): return [misch((z(C+f"default_gravel_footstep.{i%4+1}.ogg",h=170,f=(1,1.04,.95,1.08,.9)[i],k=.28),0,0),(z(I+f"footstep_concrete_00{i}.mp3",h=100,f=.8),0,-10)) for i in range(5)]
@klang("schritt-stein",-31)
def _(): return [misch((z(I+f"footstep_concrete_00{i%5}.mp3",h=95,f=(1,.93,1.06,.97,1.1,.88)[i]),0,0),(z(C+f"default_hard_footstep.{i%3+1}.ogg",h=260,f=(1,1.05,.95,.9,1.1,1)[i],k=.16),0,-5)) for i in range(6)]
@klang("schritt-holz",-30)
def _(): return [misch((z(C+f"default_wood_footstep.{i%2+1}.ogg",h=85,f=(1,1,.92,1.08,.86,1.15)[i]),0,0),(z(I+f"footstep_wood_00{i%5}.mp3",h=75,f=1.25),0,-5),(z(R+f"footstep0{i}.mp3",h=300,k=.1),.002,-10)) for i in range(6)]
@klang("schritt-eis",-31)
def _(): return [misch((z(C+f"default_ice_footstep.{i%3+1}.ogg",h=180,f=(1,1,1,1.08,.92)[i],k=.22),0,0),(z(I+f"footstep_concrete_00{i}.mp3",h=150,f=1.3),0,-7),(z(I+f"impactGlass_light_00{i}.mp3",h=900,k=.1,f=1.2),.004,-20)) for i in range(5)]
# ---------- Abbauen: ein Schlag mit der Hacke ----------
@klang("hacke-stein",-26)
def _(): return [misch((lp(tiefen(z(I+f"impactMining_00{i}.mp3",h=130,k=.2,aus=.12),220,-5),5200),0,-1),(z(C+f"default_dig_cracky.{i%3+1}.ogg",t=7500,f=(1,.95,1.06,.9,1.1)[i]),0,0),(z(I+f"footstep_concrete_00{i}.mp3",h=200,f=1.15),0,-5),(z(C+f"default_gravel_dig.{i%2+1}.ogg",h=500,k=.14),.02,-12)) for i in range(5)]
@klang("hacke-erde",-27)
def _(): return [misch((z(C+"default_dig_crumbly.ogg",h=90,f=(1,.92,1.07,.86,1.13)[i],k=.22),0,0),(z(I+f"footstep_carpet_00{i}.mp3",h=70,f=.85),0,-4),(z(C+f"default_gravel_dig.{i%2+1}.ogg",t=3200,h=250,k=.16),.006,-9)) for i in range(5)]
@klang("hacke-sand",-27)
def _(): return [misch((z(C+f"default_sand_footstep.{i%3+1}.ogg",.02,f=(1.12,1.2,1.05,.98)[i],h=220,t=8000,k=.18,aus=.1),0,0),(z(C+"default_dig_crumbly.ogg",h=150,f=1.15,k=.12),0,-7)) for i in range(4)]
@klang("hacke-kies",-27)
def _(): return [misch((z(C+f"default_gravel_dig.{i%2+1}.ogg",h=170,f=(1,1,.9,1.1)[i],k=.24),0,0),(z(I+f"footstep_concrete_00{i}.mp3",h=100,f=.75),0,-7)) for i in range(4)]
@klang("hacke-holz",-26)
def _(): return [misch((z(O+f"wood_chop-{(2,3,4,5,3)[i]}.mp3",h=130,t=9000,k=.17,f=(1,.95,1,1.05,1.12)[i]),0,0),(z(C+f"default_dig_choppy.{i%3+1}.ogg",h=110,k=.18),0,-3),(z(I+f"impactWood_medium_00{i}.mp3",h=95,k=.16),0,-4)) for i in range(5)]
@klang("hacke-eis",-27)
def _(): return [misch((z(C+f"default_ice_dig.{i%3+1}.ogg",h=200,f=(1,1,1,1.1)[i],k=.26),0,0),(z(I+f"impactGlass_medium_00{i}.mp3",h=700,k=.12,f=1.15),.002,-13),(z(I+f"footstep_concrete_00{i}.mp3",h=120),0,-6)) for i in range(4)]
@klang("hacke-glas",-27)
def _(): return [misch((z(I+f"impactGlass_light_00{i}.mp3",h=350,k=.2),0,0),(z(C+f"default_dig_cracky.{i%3+1}.ogg",f=1.2,h=250),0,-6),(z(IF+"glass_001.mp3",k=.16,f=(1,1.06,.94,1.12)[i]),.004,-14)) for i in range(4)]
# ---------- Brechen ----------
stein=lambda: [z(I+f"footstep_concrete_00{i}.mp3",h=130) for i in range(5)]+[z(C+f"default_dig_cracky.{i}.ogg",h=130) for i in (1,2,3)]+[z(I+f"impactGeneric_light_00{i}.mp3",h=150,k=.1) for i in range(3)]
@klang("bruch-stein",-21)
def _(): return [misch((z(C+f"default_dig_cracky.{i%3+1}.ogg",f=.72,h=90),0,0),(z(I+f"impactSoft_heavy_00{i}.mp3",h=62,k=.16,t=1500),0,-3),(z(I+f"impactMining_00{i}.mp3",h=140,t=5000,k=.16),0,-5),(streu(stein(),15,.3,40+i,0,-16,.6,1.35),.012,-5),(z(C+f"default_gravel_dug.{i%3+1}.ogg",h=250,k=.3),.015,-8)) for i in range(5)]
@klang("bruch-erde",-22)
def _(): return [misch((z(C+"default_dig_crumbly.ogg",f=(.8,.74,.86,.7)[i],h=80),0,0),(z(I+f"impactSoft_medium_00{i}.mp3",h=65),0,-4),(z(C+f"default_gravel_dug.{i%3+1}.ogg",t=2800,h=220,k=.3),.01,-5),(streu([z(I+f"footstep_grass_00{k}.mp3",h=200,t=5000) for k in range(5)],7,.24,60+i,-2,-14,.7,1.2),.02,-8)) for i in range(4)]
@klang("bruch-gras",-22)
def _(): return [misch((z(C+"default_dig_crumbly.ogg",f=(.84,.78,.9,.74)[i],h=90),0,-2),(z(O+f"leaves-{i+1}.mp3",k=.3,h=500,t=8500,f=1.05),.004,-4),(z(I+f"impactSoft_medium_00{i}.mp3",h=65),0,-6),(streu([z(I+f"footstep_grass_00{k}.mp3",h=200) for k in range(5)],9,.24,70+i,0,-12,.8,1.3),.01,-3)) for i in range(4)]
@klang("bruch-sand",-22)
def _(): return [misch((z(C+f"default_sand_footstep.{i%3+1}.ogg",.02,h=150,f=(.9,.85,.95,.8)[i],t=7500),0,0),(z(C+f"default_sand_footstep.{(i+1)%3+1}.ogg",.02,h=300,f=1.1),.09,-7),(z(I+f"impactSoft_medium_00{i}.mp3",h=70),0,-6)) for i in range(4)]
@klang("bruch-schnee",-22)
def _(): return [misch((z(I+f"footstep_snow_00{i}.mp3",h=110,f=.85),0,0),(z(I+f"footstep_snow_00{(i+2)%5}.mp3",h=250,f=1.15),.07,-6),(z(I+f"impactSoft_medium_00{i}.mp3",h=70,t=900),0,-5)) for i in range(4)]
@klang("bruch-kies",-22)
def _(): return [misch((hoehen(z(C+f"default_gravel_dug.{i%3+1}.ogg",h=130,t=9000,f=(.92,.88,.95,.8)[i]),4200,-7),0,0),(z(C+f"default_gravel_dig.{i%2+1}.ogg",h=150,t=7000,f=.8),0,-2),(streu(stein(),8,.26,90+i,0,-14,.8,1.5),.03,-10)) for i in range(4)]
@klang("bruch-holz",-21)
def _(): return [misch((z(O+f"twig_snap-{i%2+1}.mp3",h=150,k=.3,f=(.8,.72,.66,.86)[i]),0,-1),(z(I+f"impactPlank_medium_00{i}.mp3",h=85,k=.28),0,-1),(z(O+f"wood_chop-{(2,4,3,5)[i]}.mp3",h=150,f=.82),.004,-5),(streu([z(I+f"impactWood_light_00{k}.mp3",h=160,k=.12) for k in range(5)],7,.3,110+i,0,-14,.8,1.5),.05,-6)) for i in range(4)]
scherben=lambda: [z(I+f"impactGlass_light_00{k}.mp3",h=800,k=.16) for k in range(5)]+[z(IF+f"glass_00{k}.mp3",h=800) for k in (2,4,5,6)]
@klang("bruch-glas",-21)
def _(): return [misch((z(C+f"default_break_glass.{i%3+1}.ogg",h=180,f=(1,1,1,.9)[i]),0,0),(z(I+f"impactGlass_heavy_00{i}.mp3",h=150,k=.2),0,-5),(streu(scherben(),12,.45,130+i,0,-16,1,1.9),.04,-9)) for i in range(4)]
@klang("bruch-eis",-21)
def _(): return [misch((blend(z(O+f"ice-{i+1}.mp3",h=180,k=.2,aus=.12),.001,.08),0,0),(z(C+"default_ice_dug.ogg",h=150,f=(1,.9,1.1,.95)[i]),0,-2),(z(I+f"impactGlass_heavy_00{i}.mp3",h=300,k=.16,f=.85),0,-7),(streu(scherben(),9,.3,150+i,0,-16,.8,1.4),.03,-11)) for i in range(4)]
# ---------- Setzen ----------
@klang("setze-stein",-24)
def _(): return [misch((z(C+f"default_place_node_hard.{i%2+1}.ogg",h=130,f=(1,1.06,.92,1.1,.86)[i]),0,0),(z(I+f"footstep_concrete_00{i}.mp3",h=260,f=1.05),0,-2),(z(C+f"default_dig_cracky.{i%3+1}.ogg",h=500,k=.09,f=.9),0,-9),(z(I+f"impactSoft_medium_00{i}.mp3",h=90,f=.95),0,-9)) for i in range(5)]
@klang("setze-holz",-24)
def _(): return [misch((z(C+f"default_place_node.{i%3+1}.ogg",h=80,k=.28,aus=.15,f=(1,1,1,.92,1.08)[i]),0,0),(z(I+f"impactWood_light_00{i}.mp3",h=110,k=.16),0,-4),(z(I+f"impactWood_medium_00{i}.mp3",h=80,k=.14,t=2200),0,-4)) for i in range(5)]
@klang("setze-erde",-25)
def _(): return [misch((z(I+f"footstep_carpet_00{i}.mp3",h=70,f=.78),0,0),(z(C+"default_dig_crumbly.ogg",h=120,f=(1,1.08,.92,.85)[i],k=.16),0,-3),(z(I+f"impactSoft_medium_00{i}.mp3",h=65),0,-6)) for i in range(4)]
# ---------- Knöpfe und Leiste ----------
@klang("klick",-31)
def _(): return [misch((z("f:interface/click-tap-medium.flac",h=150),0,0),(z("f:pops/pop-small-in.flac"),0,-9)), misch((z("f:interface/click-button-medium.flac",h=150),0,0),(z("f:pops/pop-small-in.flac",f=.93),0,-8)), misch((z(IF+"click_002.mp3",h=150,f=.9),0,0),(z("f:pops/pop-small-in.flac",f=1.07),0,-9))]
@klang("fach",-32)
def _(): return [misch((z("f:interface/click-hover-firm.flac",f=f,h=200),0,0),(z(I+f"impactWood_light_00{i}.mp3",h=300,k=.05,f=1.5),0,-5)) for i,f in enumerate((1,1.06,.94))]
@klang("schwert-raus",-23)
def _():
    r=[]
    for i,f in enumerate((3150,3520)):
        t=zeit(.34); zisch=filt(rausch(.34,i+3),np.linspace(2600,7200,len(t)),.72,1)*np.minimum(1,t/.05)*np.exp(-np.maximum(0,t-.2)/.05); sing=n(klinge(f,.9,((1,1,.5),(1.52,.7,.4),(2.21,.45,.3),(2.9,.3,.2)),i,.012))
        r.append(misch((z(R+f"drawKnife{(2,1)[i]}.mp3",h=420),0,-1),(n(zisch),.03,0),(sing,.2,-15),(z("f:whooshes/whoosh-medium-soft.flac",h=250,f=1.5),.05,-7)))
    return r
@klang("schwert-weg",-25)
def _(): return [misch((z(R+"drawKnife3.mp3",h=300)[::-1].copy(),0,-4),(z(R+f"handleSmallLeather{('','2')[i]}.mp3",h=150),.03,0),(z(R+"metalClick.mp3",h=400,k=.12,f=(1,.9)[i]),.2,-6)) for i in range(2)]
# ---------- Punkte und Herzen ----------
def pling(f,saat): return misch((n(mono(klinge(f,.55,((1,1,.7),(2,.42,.45),(3.02,.2,.3),(5.1,.1,.15)),saat,.0012))),0,0),(n(mono(klinge(f*1.5,.35,((1,1,.6),(2,.2,.3)),saat+5,.0012))),.045,-7),(z("f:pops/pop-small-bubble.flac",f=1.5,h=500),0,-13))
@klang("punkt",-25)
def _(): return [misch((n(klinge(f,.55,((1,1,.55),(2,.22,.35),(3,.06,.2)),i,.0015)),0,0),(n(klinge(f*1.4983,.45,((1,1,.5),(2,.15,.3)),i+7,.002)),.045,-5),(z("f:pops/pop-small-in.flac",f=1.5),0,-15)) for i,f in enumerate((1318.5,1480,1568,1174.7,1760))]
@klang("stufe",-19,True)
def _():
    r=[]
    for i,(g,akkord) in enumerate(((523.25,(1,1.26,1.498,2,2.52,2.996)),(587.33,(1,1.26,1.498,1.888,2.245,2.996)))):
        t=[(n(klinge(g*a,1.9,((1,1,1),(2,.5,.7),(3.01,.22,.5),(4.02,.14,.35)),10*i+k,.002)),.075*k,-2-1.2*k*(k>3),(-.5,.5,-.3,.3,-.6,.6)[k]) for k,a in enumerate(akkord)]
        t+=[(n(klinge(g/2*a,2.4,((1,1,1),(2,.3,.6)),50+k,.02)),.02,-9) for k,a in enumerate((1,1.498))]
        r.append(hall(misch(*t,(z("f:shimmers/shimmer-long-sparkle.flac",stereo=True,h=2500),.3,-17),stereo=True),.16,1.1,7000))
    return r
@klang("herz",-25)
def _(): return [misch((n(marimba(a,.5)),0,-1),(n(marimba(b,.6)),.09,0),(n(klinge(b*2,.6,((1,1,.8),(2,.1,.3)),i+9,.006)),.09,-13),(n(wumm(95,62,.14,6)),0,-10)) for i,(a,b) in enumerate(((523.3,784),(587.3,880),(493.9,740)))]
# ---------- Truthähne ----------
def gluck(i):
    a=[(FS+"chicken-1.mp3",.165,.235),(FS+"chicken-1.mp3",.415,.47),(FS+"chicken-1.mp3",.685,.75),(FS+"chicken-1.mp3",1.02,1.08)][i%4]; return n(blend(hp(q(a[0],a[1],a[2]),260),.001,.015))
@klang("huhn",-25)
def _(): return [misch((gackern(a,b,f),0,0),*(((gackern(c,d,f*1.03),.16,-3),) if c else ())) for a,b,f,c,d in ((1,1,.86,0,0),(2,1,.82,3,0),(3,0,.88,3,1),(2,2,.84,0,0),(3,1,.8,0,0),(1,1,.9,2,1))]
@klang("kollern",-22)
def _(): return [hall(gobbel(s,a,t,u,v),.05,.3,stereo=False) for s,a,t,u,v in ((0,11,.06,1.05,.72),(2,9,.066,1.15,.8),(5,13,.058,1.1,.72),(7,10,.063,1.02,.74))]
@klang("huhn-weh",-21)
def _(): return [z(M+"mobs_mc_chicken_hurt.ogg",h=240,f=.88), z(M+"mobs_mc_chicken_hurt.ogg",h=240,f=1.02,k=.3), n(gleit(hp(q(FS+"chicken-3.mp3",1.0,1.28),260),1.15,.85)), misch((n(hp(q(FS+"chicken-3.mp3",1.38,1.5),260)),0,0),(hoch(gluck(2),1.2),.13,-3),(hoch(gluck(0),1.05),.22,-5))]
@klang("flattern",-25)
def _():
    r=[]
    for i,(k,takt,u,o,f) in enumerate(((5,.105,230,2600,1),(7,.088,260,3000,1.15),(4,.12,200,2300,.88),(6,.096,240,2800,1.06))):
        g=rng(60+i); e=np.sin(np.pi*np.clip(zeit(.3)/.115,0,1))**2; L=[]
        for a in range(k): w=-1.5*abs(a-1.5)+g.uniform(-1.2,.8); p_=a*takt*g.uniform(.95,1.05); L+=[(n(bp(rausch(.3,i*20+a),u,o,1)*e),p_,w),(blend(z(R+f"cloth{a%4+1}.mp3",h=300,t=7000,k=.12,aus=.08,f=f),.04,.04),p_+.01,w-5),(blend(z(O+"wing_flap-2.mp3",.05,.2,h=180,t=3500,f=f),.03,.05),p_,w-9)]
        r.append(misch(*L))
    return r
# ---------- Treffer ----------
def uff(name,ab,bis,f,laenge): x=n(hp(q(name,ab,bis),110)); x=gleit(x,f*1.06,f*.9); x=blend(knack(x,.25),.004,.06); return n(lp(kurz(x,laenge,.09),5200))
@klang("weh",-19)
def _(): return [misch((uff(FS+"gasp-1.mp3",.06,.33,.8,.27),.008,0),(z(C+"player_damage.ogg",h=75),0,-3),(z(I+f"impactPunch_medium_00{0}.mp3",h=80,k=.14),0,-5)),
  misch((uff(FS+"gasp-2.mp3",.06,.36,.74,.28),.008,0),(z(C+"player_damage.ogg",h=75,f=.92),0,-3),(z(I+"impactPunch_medium_001.mp3",h=80,k=.14),0,-5)),
  misch((uff(FS+"gasp-3.mp3",.06,.3,.86,.24),.008,0),(z(C+"player_damage.ogg",h=75,f=1.08),0,-3),(z(I+"impactPunch_medium_002.mp3",h=80,k=.14),0,-5)),
  misch((uff(FS+"gasp-3.mp3",2.31,2.63,.78,.26),.008,0),(z(C+"player_falling_damage.ogg",h=80,k=.2),0,-4),(z(I+"impactPunch_medium_003.mp3",h=80,k=.14),0,-5)),
  misch((uff(FS+"gasp-1.mp3",.06,.33,.7,.25),.008,0),(z(C+"player_damage.ogg",h=75,f=.86),0,-3),(z(I+"impactPunch_medium_004.mp3",h=80,k=.14),0,-5))]
@klang("treffer",-17)
def _(): return [misch((tiefen(z(I+f"impactPunch_heavy_00{i}.mp3",h=75,k=.2,aus=.12),160,-5),0,0),(z(O+"slap-1.mp3",h=500,k=.1,f=(1,.9,1.1,.95,1.05)[i]),0,-5),(z("c:ENTITIES_mcl_mobs_sounds_default_punch.ogg",h=90,f=(1,1.06,.94,.9,1.1)[i]),0,-3),(z("c:PLAYER_mcl_criticals_sounds_mcl_criticals_hit.%d.ogg"%(i%3),h=300,k=.14),0,-8)) for i in range(5)]
@klang("hieb",-24)
def _(): return [frueh(misch((z("f:whooshes/whoosh-medium-soft.flac",h=200,f=f),0,0),(z(a,h=300,f=g),.04,-4))) for a,f,g in (("m:001-whoosh-fast.wav",1.5,1),("m:008-swish.wav",1.75,1.1),("f:whooshes/whoosh-fast-medium.flac",1.4,1.1),("m:003-whoosh-fast.wav",1.62,.95),("f:swishes-and-zips/swish-soft.flac",1.3,.9))]
@klang("landung",-26)
def _(): return [misch((z(I+f"impactSoft_medium_00{i}.mp3",h=80,f=1.1),0,-2),(z(I+f"footstep_carpet_00{i}.mp3",h=100),0,0),(z(R+f"cloth{i%4+1}.mp3",h=200,k=.16),.01,-10)) for i in range(4)]
@klang("sturz",-19)
def _(): return [misch((z(I+f"impactSoft_heavy_00{i}.mp3",h=70,k=.24,f=1.25),0,-3),(z(C+"player_falling_damage.ogg",h=95,f=(1,.92,1.07,.86,1.13)[i]),0,-3),(z(I+f"impactPunch_medium_00{i}.mp3",h=110,k=.16),0,-1),(z(R+f"cloth{i%4+1}.mp3",h=250,k=.25),.03,-9),(z(C+f"default_gravel_dig.{i%2+1}.ogg",h=300,t=4000,k=.18),.02,-12)) for i in range(5)]
@klang("greif",-26)
def _(): return [misch((z(R+a,h=140,k=.2),0,0),(z("f:pops/pop-medium-in.flac",f=f),.02,-4)) for a,f in (("handleSmallLeather.mp3",1),("handleSmallLeather2.mp3",.92),("cloth2.mp3",1.08))]
@klang("loslassen",-25)
def _(): return [misch((z("f:whooshes/"+a,h=150,f=f),0,0),(z(R+f"cloth{i+1}.mp3",h=250,k=.2),.02,-7)) for i,(a,f) in enumerate((("whoosh-fast-soft.flac",.85),("whoosh-fast-medium.flac",.8),("whoosh-medium-soft.flac",1.2)))]
@klang("puff",-22)
def _(): return [misch((z("f:whooshes/whoosh-medium-soft.flac",h=180,t=5000,f=f),0,0),(z(O+f"pop-{p}.mp3",h=150,t=2500,f=f),0,-8),(z("f:swishes-and-zips/swish-soft.flac",h=220,t=4500,f=.8*f),.07,-9)) for f,p in ((1,2),(.88,1),(1.14,2))]
@klang("wiederkehr",-23,True)
def _(): return [hall(misch((z("f:reverse-whooshes/reverse-whoosh-short-soft.flac",h=200,stereo=True),0,-6),*[(n(klinge(g*a,1.1,((1,1,.9),(2,.35,.6),(3,.15,.4)),k,.004)),.2+.07*k,-3,(-.4,.4,0)[k]) for k,a in enumerate((1,1.335,2))],stereo=True),.14,.8,6000) for g in (659.3,587.3)]
