# Wind, Feuer, Tiere, Stimme: aus Rauschen und kurzen Stückchen zusammengesetzt
from synth import *; from kehle import *
M_="c:ENTITIES_mobs_mc_sounds_mobs_mc_"
def lfo(d,von,bis,tempo,saat): r=lp(rausch(d+1,saat),tempo,2)[int(.5*SR):int(.5*SR)+int(d*SR)]; r=(r-r.min())/(r.max()-r.min()); return von+(bis-von)*r
def wind(d,saat=1,tief=260,hoch_=760,res=.86,boe=.45,grollen=.9):
    y=0
    for k,(a,b,g) in enumerate(((tief,hoch_,1),(tief*2.1,hoch_*1.9,.4),(60,200,grollen))): y=y+filt(rausch(d,saat+k),lfo(d,a,b,.35,saat+10+k),res if k<2 else .3,1)*lfo(d,1-boe,1,.5,saat+20+k)*g
    return y
def prasseln(d,saat,dichte=38):                        # Knacken im Lagerfeuer
    r=rng(saat); y=np.zeros(int(d*SR))
    for _ in range(int(d*dichte)):
        s=int(r.random()*(len(y)-2000)); l=int(SR*r.uniform(.0015,.012)); f=r.uniform(900,5200); g=min(1.6,.06+r.pareto(1.7)*.13); k=rausch(l/SR+.0005,int(r.integers(1e6)))[:l]; k=bp(np.r_[k,np.zeros(400)],f*.6,min(15000,f*1.8),1)*np.exp(-np.arange(l+400)/(l*.35)); y[s:s+len(k)]+=(k*g*4)[:len(y)-s]
    return y
def glut(d,saat): x=rausch(d,saat); return lp(hp(x,70),420)*lfo(d,.5,1,2.2,saat+3)+.12*bp(x,900,3000)*lfo(d,.3,1,3,saat+4)
def gobbel(saat,n_=12,takt=.058,von=1.05,bis=.7):      # Truthahn: viele kurze Gluckser schnell hintereinander
    r=rng(saat); s=hp(q(M_+"chicken_buck.2.ogg"),200); u,v=ereignisse(s)[0][:2]; k=zupf(s,u,min(v,u+.09),.002,.02)
    return misch(*[(blend(hoch(k,(von+(bis-von)*i/n_)*r.uniform(.96,1.04))[:int(.07*SR)],.003,.02),i*takt*r.uniform(.97,1.03),-.5*abs(i-3)) for i in range(n_)])
def gackern(datei,ev,f): s=hp(q(M_+f"chicken_buck.{datei}.ogg"),170); u,v=ereignisse(s)[ev][:2]; return blend(hoch(zupf(s,u,v,.003,.03),f),.002,.03)
def luft(d,von="u",nach="a",saat=0,auf=.65): return kehle(d,((0,90),(d,90)),((0,von),(d,nach)),((0,0),(d*auf,1),(d,.05)),2.5,saat,1,.9)
def frueh(x,vor=.012,schwelle=-22):                    # schneidet den leisen Anfang weg: der Klang ist sofort da
    m=np.abs(x if x.ndim==1 else x.max(1)); m=lp(m,60,1); i=int(np.argmax(m>m.max()*db(schwelle))); a=max(0,i-int(vor*SR)); return blend(x[a:],.006,.02) if x.ndim==1 else blend(x[a:],.006,.02,2)
