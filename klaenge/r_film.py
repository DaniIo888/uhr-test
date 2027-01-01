# Der Film oben auf der Startseite: Start, Schub ins All, Hammer, Einschlag, Trümmer, Fallwind, Weltall
from natur import *
@klang("film-start",-15,True)
def _():
    t=zeit(2.6); u=t/2.6; hoch_=np.stack([filt(rausch(2.6,c+3),380*2**(3.1*u**.7),.45,1) for c in (0,1)],1)*(np.minimum(1,t/.05)*np.exp(-np.maximum(0,t-.5)/.75))[:,None]
    return [hall(misch((z("c:ITEMS_mcl_fireworks_sounds_mcl_fireworks_rocket.ogg",0,.9,stereo=True,h=160),0,-3),(z(SF+"thrusterFire_001.mp3",.2,2.4,stereo=True,h=90,aus=1.6),0,-2),(n(hoch_),.0,0),(z("f:whooshes/whoosh-slow-hard.flac",stereo=True,h=90),.05,-2),(n(wumm(130,42,.7,4.5,k=1.8)),0,-4),stereo=True),.12,1.4,4500)]
@klang("film-schub",-13,True)
def _():
    d=3.4; t=zeit(d); u=t/d; jet=np.stack([filt(rausch(d,c+13),260*2**(3.6*np.minimum(1,u*1.7)**.8),.5,1) for c in (0,1)],1)*(np.minimum(1,t/.12)*np.exp(-np.maximum(0,t-1.1)/.9))[:,None]
    return [hall(misch((z(SF+"explosionCrunch_002.mp3",f=.7,h=45,stereo=True,k=1.6,aus=1),.02,-3),(z("f:cinematic-hits/cinematic-slam-massive.flac",stereo=True,h=40,f=1.1),0,-5),(n(jet),0,0),(z(SF+"thrusterFire_002.mp3",.3,3,stereo=True,h=80,aus=2),0,-3),(z("f:risers-and-fallers/faller-2s-strong.flac",stereo=True,h=120),.5,-9),(n(wumm(110,30,1.6,4,k=2.2)),0,-3),stereo=True),.2,2.6,3800)]
@klang("film-hammer",-17,True)
def _():
    t=zeit(1.1); zisch=np.stack([filt(rausch(1.1,c+5),np.linspace(900,5200,len(t)),.7,1) for c in (0,1)],1)*(np.minimum(1,t/.16)*np.exp(-np.maximum(0,t-.3)/.18))[:,None]
    sing=[(n(klinge(f,2.6,((1,1,1),(2.02,.4,.7),(2.97,.25,.5)),i,.01)),.24,-9-2*i,(-.4,.4,0)[i]) for i,f in enumerate((293.7,440,587.3))]; r=rng(8); fk=np.zeros(int(1.6*SR))
    for _ in range(34): a=int(r.uniform(.2,1.4)*SR); m=int(r.uniform(.002,.02)*SR); fk[a:a+m]+=(hp(r.standard_normal(m+64),1500)[:m]*np.linspace(1,0,m)*r.uniform(.2,1))[:max(0,len(fk)-a)]
    return [hall(misch((n(zisch),0,0),(z(I+"impactMetal_heavy_001.mp3",stereo=True,h=130,f=.62),.24,-1),(z(I+"impactBell_heavy_001.mp3",stereo=True,h=110,f=.7),.24,-6),*sing,(weit(n(fk)),.1,-7),(n(wumm(120,50,.5,5)),.24,-5),stereo=True),.24,2.4,5200)]
@klang("film-einschlag",-7,True)
def _():
    H="f:cinematic-hits/cinematic-"; x=misch((z(FS+"firework-1.mp3",0,.07,h=200,f=.9,stereo=True),0,-4),(z(H+"slam-massive.flac",stereo=True,h=40),0,0),(z(H+"impact-massive.flac",stereo=True,h=45),.01,-2) if 0 else (z(H+"thunder-massive.flac",stereo=True,h=45),.02,-1),(z(SF+"explosionCrunch_004.mp3",f=.7,h=45,stereo=True),0,0),
        (z(I+"impactBell_heavy_002.mp3",stereo=True,h=120,f=.55),0,-9),(n(wumm(140,24,2.6,4.4,k=2.6)),0,0),(z("m:146-thunder.wav",.4,4.2,h=60,t=900,stereo=True),.3,-9),(streu(steine(),60,3,700,0,-15,.5,1.2,1.2,stereo=True),.12,-10),stereo=True)
    return [hall(satt(hoehen(x,420,3),3.),.2,3.,3800)]
@klang("film-truemmer",-19,True)
def _(): return [hall(misch((streu(steine(),48,2.6,810,0,-16,.55,1.35,1.2,stereo=True),0,0),(weit(z(O+"ground_slam-3.mp3",f=.6,h=60)),.1,-5),(weit(z(C+"default_gravel_dug.1.ogg",h=180,f=.8)),.25,-6),stereo=True),.18,1.2,4200)]
@klang("film-wind",-19,True,8)
def _(): a,b=[n(wind(10.4,s,300,1100,.86,.25,1.7)+lp(hp(rausch(10.4,s+5),1500),7000)*.24*lfo(10.4,.4,1,1.3,s+7)) for s in (31,57)]; return [schleife(np.stack([a*.8+b*.2,b*.8+a*.2],1),8,2)]
@klang("film-all",-29,True,12)
def _():
    d=14.5; t=zeit(d); y=np.zeros((len(t),2)); r=rng(2)
    for k,f in enumerate((73.42,110,146.83,220,277.18,329.63,440)):
        for c in (0,1): y[:,c]+=sum(np.sin(2*np.pi*f*(1+e*.0016)*t+r.uniform(0,6)) for e in (-1,0,1))*(.5+.5*np.sin(2*np.pi*(1+k%3)/12*t+k*1.9+c*.8))/(1+.3*k)
    g=np.stack([filt(rausch(d,c+3),1500+700*np.sin(2*np.pi/12*t+c),.96,1) for c in (0,1)],1)*(.3+.7*np.sin(2*np.pi/12*t)[:,None]**2)
    return [schleife(hall(misch((n(lp(y,2400)),0,0),(n(g),0,-20),stereo=True),.35,3.5,4200)[:len(t)],12,2)]
