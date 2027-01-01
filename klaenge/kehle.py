# Künstliche Kehle: Stimmbänder + fünf Resonanzen hintereinander (nach Klatt), alles darf sich bewegen
from synth import *
from stimme import kurve
FORM={"a":(740,1120,2480,3450,4400),"A":(820,1250,2600,3500,4500),"ä":(640,1700,2450,3450,4400),"e":(420,1950,2550,3500,4400),"i":(290,2250,2950,3600,4500),"o":(520,860,2420,3350,4300),"u":(320,800,2250,3300,4300),"ö":(480,1400,2350,3400,4300),"m":(260,1000,2200,3300,4300),"h":(560,1500,2500,3500,4500)}
@njit(cache=True)
def _kaskade(x,F,B):
    y=x.copy(); T=1/44100
    for k in range(F.shape[0]):
        a=0.;b=0.
        for i in range(len(y)):
            c=-np.exp(-2*np.pi*B[k,i]*T); d=2*np.exp(-np.pi*B[k,i]*T)*np.cos(2*np.pi*F[k,i]*T); v=(1-d-c)*y[i]+d*a+c*b; b=a; a=v; y[i]=v
    return y
def kehle(d,f0,laute,pegel_,hauch=.1,saat=0,groesse=1.,offen=.6,rau=.01,neigung=2600,weite=1.):
    """f0/pegel_: Punkte (Sekunde, Wert), hauch: Zahl oder Punkte, laute: ((Sekunde,'a'),…), groesse: <1 größerer Kopf, rau: Zittern, neigung: wie hell die Stimmbänder sind"""
    r=rng(saat); m=int(d*SR); t=zeit(d)[:m]; f=kurve(d,f0)[:m]; z_=lp(r.standard_normal(m),6); z_/=z_.std(); f=f*(1+.008*z_)
    p=np.cumsum(f)/SR; takt=np.floor(p).astype(int); zu=r.standard_normal(takt[-1]+2); st_=r.standard_normal(takt[-1]+2); p=p+rau*.5*zu[takt]; x=p%1; u=np.where(x<offen,x/offen,0); q_=(2*u-3*u*u)*(1+rau*6*st_[takt]); q_=lp(q_,neigung,1)
    h=kurve(d,hauch)[:m] if not np.isscalar(hauch) else np.full(m,hauch); luft=hp(r.standard_normal(m),500)*(.45+.55*(x<offen))*h
    F=np.stack([np.interp(t,[a for a,_ in laute],[FORM[v][k] for _,v in laute])*groesse for k in range(5)]); B=np.stack([np.full(m,b*weite) for b in (70,90,130,190,260)]); B[0]+=60*h
    y=_kaskade(q_*1.3*np.clip(1.2-h*.6,.15,1.2)+luft*.55,F,B); return y*kurve(d,pegel_)[:m]
