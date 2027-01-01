# Selbst gemachte Stimmen und Pfiffe
from klang import *
VOKAL={"a":((720,90,1),(1180,110,.55),(2600,160,.22),(3500,200,.1)),"o":((430,70,1),(820,90,.4),(2500,160,.08),(3300,200,.04)),"u":((330,60,1),(700,90,.22),(2300,160,.04),(3200,200,.02)),"ä":((620,90,1),(1700,120,.5),(2500,160,.25),(3500,200,.1)),"ö":((400,70,1),(1500,110,.3),(2300,150,.12),(3300,200,.05)),"m":((250,60,1),(1000,150,.08),(2200,200,.03),(3200,250,.01))}
def kurve(d,punkte):                                   # ((Sekunde, Wert), …) weich verbunden
    from scipy.interpolate import PchipInterpolator as P
    t,v=zip(*punkte); return P(t,v)(np.clip(zeit(d),t[0],t[-1]))
def stimme(d,f0,laute,pegelkurve,hauch=.12,saat=0,groesse=1.):
    """f0: Punkte der Tonhöhe, laute: ((Sekunde,'a'), …), pegelkurve: Punkte der Lautstärke, groesse: <1 tiefer/größer"""
    r=rng(saat); nn=int(d*SR); f=kurve(d,f0); w=lp(r.standard_normal(nn),9); w/=w.std() or 1; f=f*(1+.012*w)+lp(r.standard_normal(nn),70)*2
    p=np.cumsum(f)/SR; s=2*(p%1)-1; offen=(p%1); glott=np.where(offen<.62,np.sin(np.pi*offen/.62)**2,0); quelle=np.diff(np.concatenate([[0],glott]))*40+.05*s; rau=r.standard_normal(nn)*hauch*(.5+.5*glott)
    namen=sorted({v for _,v in laute}); y=np.zeros(nn); t=zeit(d)
    for v in namen:
        g=np.interp(t,[a for a,_ in laute],[1. if b==v else 0. for _,b in laute]); u=np.zeros(nn)
        for (fr,b,a) in VOKAL[v]: fr*=groesse; u+=a*sg.sosfilt(sg.butter(1,[max(40,fr-b),fr+b],"bp",fs=SR,output="sos"),quelle+rau)
        y+=u*g
    return y*kurve(d,pegelkurve)
def pfeife(teile,saat=0,hauch=.05):                    # teile: Listen von Punkten (Sekunde, Hertz), dazwischen Pause
    r=rng(saat); ende=max(p[-1][0] for p in teile)+.02; y=np.zeros(int(ende*SR)+1)
    for p in teile:
        a,b=p[0][0],p[-1][0]; d=b-a; f=kurve(d,[(t-a,h) for t,h in p]); m=len(f); ph=2*np.pi*np.cumsum(f*(1+.004*np.sin(2*np.pi*5.5*zeit(d))))/SR; rau=lp(r.standard_normal(m),220); rau/=rau.std()
        e=np.minimum(1,zeit(d)/.018)*np.minimum(1,(d-zeit(d))/.04)*(.8+.2*np.sin(np.pi*zeit(d)/d)); s=int(a*SR); y[s:s+m]+=(np.sin(ph)*(1+.18*rau)+.05*np.sin(2*ph)+hauch*rau*np.sin(ph+rau))*e+hp(r.standard_normal(m),2500)*.012*e
    return y
