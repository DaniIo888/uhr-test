# Vier eigene Tanz-Lieder, je vier Takte, im Takt der Figur (ein Schlag = 0,42 s)
from synth import *
B=.42; L=16*B
LEICHT=POP-np.interp(np.arange(28),[0,4,7],[7,3.5,0])+np.interp(np.arange(28),[14,20],[0,1.5])   # weniger tiefer Bass, das läuft nur nebenbei
def spur(sw=0.): return Spur(L+1.6,B,sw)
def summe(*teile):
    y=np.zeros((max(len(t) for t,_ in teile),2))
    for t,g in teile: y[:len(t)]+=t*db(g)
    return y
def fertiges(*teile): return [rund(satt(druck(abgleich(summe(*teile),LEICHT,.75),-14,2.5,.008,.14),1.5),L)]
viertel=[i for i in range(16)]; gegen=[i*2+1 for i in range(8)]
def n2(x): return pegel(x)
@klang("tanz-klotz",-21,True,L)
def _():
    a=((57,60,64),(53,57,60),(48,52,55),(55,59,62)); dr=spur(); bs=spur(); ar=spur(); me=spur()
    dr.reihe(lambda: n2(kick(50,.2)),[0,2,4,6,8,10,12,14,2.5,10.5,15.5],-3).reihe(lambda: n2(snare(200,.11)),gegen,-7).reihe(lambda: n2(hut()),[i/2 for i in range(32)],-19,.3).reihe(lambda: n2(hut(True,lang=.18)),[i+.5 for i in range(3,16,4)],-18,-.3)
    for t,ak in enumerate(a):
        for k,(w,o) in enumerate(((0,0),(.75,0),(1.5,12),(2,0),(2.75,12),(3.25,0),(3.5,12))): bs.setz(n2(np.tanh(dreieck(hz(ak[0]-24+o),.2)*1.7)*adsr(.2,.002,.12,.5,.03)),4*t+w,-7)
        for k in range(16): ar.setz(n2(chip(hz(ak[(0,1,2,1)[k%4]]+12*(k%8>3)+12),.1,.125,.05)),4*t+k/4,-22,(-.55,.55)[k%2])
    for t,z_ in enumerate(("69 . 72 69 76 . 74 72","69 . 72 . 77 76 74 72","67 . 72 67 76 . 74 76","74 . 71 . 67 69 71 74")):
        for k,o in enumerate(z_.split()):
            if o!=".": me.setz(n2(chip(hz(int(o)+12),.24,.5,.16,.006)),4*t+k/2,-13); me.setz(n2(chip(hz(int(o)+12),.2,.25,.1)),4*t+k/2+.75,-27,.6)
    return fertiges((dr.y,0),(ducke(bs.y,[0,2,4,6,8,10,12,14],B,.5),0),(ar.y,0),(me.y,0))
@klang("tanz-disko",-21,True,L)
def _():
    dr=spur(.06); bs=spur(.06); gi=spur(.06); st_=spur(.06); me=spur(.06); ak=((52,(64,67,71,74)),(52,(64,67,71,74)),(57,(64,67,69,73)),(59,(63,66,69,74)))
    dr.reihe(lambda: n2(kick(52,.16)),viertel,-4).reihe(lambda: n2(klatsche()),gegen,-9).reihe(lambda: n2(hut(True,lang=.16)),[i+.5 for i in range(16)],-15,.25).reihe(lambda: n2(hut()),[i/4 for i in range(64) if i%4!=2],-23,-.2).reihe(lambda: n2(rassel()),[i/2 for i in range(32)],-27,.5)
    for t,(g,c) in enumerate(ak):
        for w,o,l in ((0,-12,.3),(.75,0,.12),(1,-12,.16),(1.5,0,.14),(2,-2,.16),(2.5,-12,.2),(3,0,.12),(3.25,-5,.12),(3.5,-2,.2)): bs.setz(n2(knurr(hz(g+o-12),l,1900,.5,1.9,.07,160)),4*t+w,-7)
        for w in (.5,.75,1.5,2.25,2.5,3.5,3.75): gi.setz(n2(hp(stab([c[1],c[2],c[3]],.09,6000,.03,t,.3),500)),4*t+w,-21-(w%1==.75)*3,.45)
    for t,w,c,l in ((0,0,(64,67,71,76),.4),(0,1.5,(64,67,71,76),.2),(1,2.5,(66,69,74,78),.2),(1,3,(67,71,76,79),.45),(2,0,(64,69,73,76),.4),(2,1.5,(64,69,73,76),.2),(3,2,(66,69,75,78),.2),(3,2.75,(67,71,76,79),.2),(3,3.5,(66,71,75,78),.3)): st_.setz(n2(stab(c,l,5200,.14,t+5,.2)),4*t+w,-15,-.15)
    for w,o in ((0,76),(.75,79),(1.5,83),(2.5,81),(3,79),(4,76),(5.5,78),(6,79),(8,81),(8.75,79),(9.5,76),(10.5,73),(11,76),(12,78),(13,75),(13.5,78),(14,83),(15,81)): me.setz(n2(glas_(hz(o),.7)),w,-17,.1)
    return fertiges((dr.y,0),(ducke(bs.y,viertel,B,.35,.16),0),(gi.y,0),(hall(st_.y,.12,.8,5000),0),(hall(me.y,.2,1.,6000),0))
@klang("tanz-phonk",-20,True,L)
def _():
    dr=spur(); bs=spur(); cb=spur(); k_=[0,.75,2.5,4,4.75,6.5,7.25,8,8.75,10.5,12,12.75,14.5,15.25]
    dr.reihe(lambda: n2(kick(48,.2,.8,2.6)),k_,-3).reihe(lambda: n2(klatsche(4,.1)),gegen,-7).reihe(lambda: n2(snare(210,.1)),gegen,-10).reihe(lambda: n2(hut()),[i/2 for i in range(32)]+[3.25,3.75,7.75,11.25,11.75,15.75,15.25],-19,.2).reihe(lambda: n2(hut(True,lang=.2)),[1.5,5.5,9.5,13.5],-18,-.3)
    vor=None
    for w,o,l in ((0,29,.3),(.75,29,.6),(2.5,32,.55),(4,27,.3),(4.75,27,.6),(6.5,34,.3),(7.25,32,.3),(8,29,.3),(8.75,29,.6),(10.5,36,.55),(12,25,.3),(12.75,25,.6),(14.5,27,.3),(15.25,28,.3)): bs.setz(n2(bass808(hz(o),l,4.5,vor,.03,.5)),w,-6); vor=hz(o)
    for t,z_ in enumerate(("77 . 77 80 . 77 . 84","82 . 80 . 77 75 . 77","77 . 77 80 . 77 . 87","84 . 82 80 . 82 79 80")):
        for k,o in enumerate(z_.split()):
            if o!=".": cb.setz(n2(kuhglocke(hz(int(o)),.34)),4*t+k/2,-11,(-.12,.12)[k%2]); cb.setz(n2(kuhglocke(hz(int(o)),.3)),4*t+k/2+.75,-25,(.7,-.7)[k%2])
    return fertiges((dr.y,0),(ducke(bs.y,k_,B,.45,.12),0),(hall(cb.y,.14,.9,5200),0))
@klang("tanz-insel",-21,True,L)
def _():
    dr=spur(.05); bs=spur(.05); ma=spur(.05); sd=spur(.05); a=((60,(64,67,72)),(57,(64,69,72)),(53,(65,69,72)),(55,(62,67,71)))
    dr.reihe(lambda: n2(kick(54,.17,.3,1.4)),[0,1.5,3,4,5.5,7,8,9.5,11,12,13.5,15],-4).reihe(lambda: n2(klatsche(9,.07)),gegen,-12).reihe(lambda: n2(rassel()),[i/4 for i in range(64)],-24,.35).reihe(lambda: n2(toms(190)),[3.5,7.5,11.5,15.25,15.5,15.75],-15,-.4).reihe(lambda: n2(hut()),[i+.5 for i in range(16)],-22,-.3)
    for t,(g,c) in enumerate(a):
        for w,o,l in ((0,0,.3),(1.5,0,.22),(2,7,.2),(3,12,.16),(3.5,7,.16)): bs.setz(n2(knurr(hz(g-24+o),l,700,.2,1.5,.12,140)),4*t+w,-7)
        for w,i in ((0,0),(.5,1),(.75,2),(1.5,1),(2,2),(2.5,1),(3,0),(3.25,1),(3.5,2)): ma.setz(n2(marimba(hz(c[i]),.5)),4*t+w,-14,(-.4,0,.4)[i])
    for w,o,l in ((0,79,.5),(.75,76,.3),(1.5,79,.4),(2.5,81,.3),(3,79,.4),(4,76,.5),(5.5,72,.3),(6,74,.3),(6.5,76,.5),(8,77,.5),(8.75,76,.3),(9.5,77,.4),(10.5,81,.3),(11,79,.4),(12,74,.5),(13.5,71,.3),(14,74,.3),(14.5,79,.6)): sd.setz(n2(stahl(hz(o),l+.35)),w,-12,.1)
    return fertiges((dr.y,0),(ducke(bs.y,[0,1.5,3,4,5.5,7,8,9.5,11,12,13.5,15],B,.35,.14),0),(hall(ma.y,.1,.7,5000),0),(hall(sd.y,.15,1.,6000),0))
