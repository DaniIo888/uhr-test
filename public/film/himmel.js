/* Himmel und Wolken fuer den Film (WebGL2, GLSL ES 3.00).
   Eigene Formeln, kein Code aus Shader-Packs.
   Alle Farben linear. Belichtung 1 passt zu einem ueblichen Filmic-/ACES-Tonemapping.

   Reihenfolge im Shader:  HIMMEL_UNIFORMS + HIMMEL_GLSL + WOLKEN_GLSL + eigenes main
   Texturen:               texturenBauen(gl) -> {rausch (3D), karte (2D)}
*/

export const HIMMEL_UNIFORMS = `
uniform vec3 uSonne;          // Richtung zum Hauptlicht (nachts: zum Mond), Laenge 1
uniform vec3 uSonneFarbe;     // Licht dieser Quelle (HDR)
uniform vec3 uMond;           // Richtung zum Mond (nur das Bild am Himmel)
uniform vec3 uZenit;
uniform vec3 uHorizont;
uniform vec3 uDunst;          // Farbe unter dem Horizont und in der Ferne
uniform vec3 uUmgebungOben;   // Umgebungslicht von oben
uniform vec3 uUmgebungUnten;  // Umgebungslicht von unten
uniform vec3 uNebelA;         // zwei Farben fuer Weltraumnebel und Polarlicht
uniform vec3 uNebelB;
uniform float uAll;           // 0 Erde ... 1 Weltall
uniform float uNacht;         // 0 Tag ... 1 Sterne voll sichtbar
uniform float uPolar;         // Polarlicht 0 ... 1
uniform float uLeere;         // 1 = kein Boden, Sterne auch nach unten (Ende)
uniform float uHimmelZeit;    // Sekunden
uniform float uPixel;         // Winkel eines Bildpunkts: 2*tan(fov/2)/hoehe
uniform vec4 uWolken;         // unten, oben, Decke 0..1, Dichte (0 = keine Wolken)
uniform vec2 uWolkenWind;     // Verschiebung in Bloecken
uniform vec3 uHimmelOrt;      // wo die Kamera ist (fuer die Erde von oben)
uniform vec3 uErdeLand;       // Farben der Erde von oben: Land, Hochland, Meer
uniform vec3 uErdeHoch;
uniform vec3 uErdeMeer;
uniform vec3 uErdeRand;       // Luft am Rand des Planeten
uniform float uErdeGlut;      // 1: im Meer ist Lava
uniform highp sampler3D uRausch;
uniform highp sampler2D uWolkenKarte;
`;

export const HIMMEL_GLSL = `
// ---------- Hilfen ----------
uvec3 hHash(uvec3 v){
  v=v*1664525u+1013904223u;
  v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y;
  v^=v>>16u;
  v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y;
  return v;
}
vec3 hZufall(ivec3 p){ return vec3(hHash(uvec3(p+4096))>>8u)*(1./16777216.); }
float hRausch(vec3 p){ return textureLod(uRausch,p,0.).r; }
// Lichtkeule nach Henyey-Greenstein, auf 1 bei gleichmaessiger Streuung
float hKeule(float c,float g){ float g2=g*g; return (1.-g2)/pow(1.+g2-2.*g*c,1.5); }
// Sinus der Absenkung des Horizonts, je hoeher man steigt
float hSenke(){ return .36*uAll*uAll; }

// ---------- Planet von oben (nur im All und beim Sturz) ----------
// Gerechnet in Bloecken: Ein Kaestchen auf der Karte ist 4 Bloecke gross. Beim Fallen wird darum alles von selbst groesser und feiner.
float hLand(vec2 p){ return hRausch(vec3(p/3600.+.21,.37))*.46+hRausch(vec3(p/1100.,.81))*.32; }
float hBerg(vec2 p){ return hRausch(vec3(p/330.,.27))*.15+hRausch(vec3(p/86.,.61))*.07; }
float hWolkenbild(vec2 p){ return hRausch(vec3(p/2900.+.4,.2))*.44+hRausch(vec3(p/760.,.55))*.31+hRausch(vec3(p/210.,.7))*.18+hRausch(vec3(p/64.,.35))*.09; }
vec3 hPlanet(vec3 r,float senke,vec3 rand){
  float H=max(uHimmelOrt.y,8.), k=sqrt(1.-senke*senke), R=H*k*(1.+k)/max(senke*senke,1e-5);
  float A=(R+H)*-r.y, C=H*(2.*R+H), t=C/(A+sqrt(max(A*A-C,0.)));
  vec2 ort=uHimmelOrt.xz+r.xz*t;
  vec3 n=normalize(vec3(r.xz*t/R,1.-(-r.y*t-H)/R).xzy);
  float steil=max(-dot(r,n),0.);
  float punkt=t*uPixel/max(steil,.06);                     // so viele Bloecke zeigt ein Bildpunkt
  vec2 zug=vec2(uHimmelZeit*.8,0.);
  float fein=smoothstep(3.2,1.2,punkt), feinW=smoothstep(4.5,1.8,punkt);
  vec2 p=mix(ort,floor(ort*.25)*4.+2.,fein);
  vec2 s2=uSonne.xz/max(length(uSonne.xz),.01);
  float land=hLand(p), berg=hBerg(p), hang=berg-hBerg(p+s2*11.);
  float hier=dot(p,p)/3.6e5; hier=exp(-hier*hier);        // rund um den Skin ist immer Wiese
  float hoehe=mix(land+berg*.8-.055,.505+(berg-.11)*.35,hier);
  float art=hRausch(vec3(p/640.+.5,.12))*.7+hRausch(vec3(p/120.,.66))*.3;
  float kr=hZufall(ivec3(ivec2(floor(ort*.25)),5)).x*fein;
  const float KUESTE=.462;
  float ufer=hoehe-KUESTE;
  // Meer: am Ufer hell, draussen tief
  vec3 f=mix(uErdeMeer,uErdeMeer*vec3(3.2,3.6,2.2)+vec3(.004,.05,.05)*(1.-uErdeGlut),smoothstep(-.10,-.004,ufer));
  float istMeer=smoothstep(.0015,-.0015,ufer);
  vec3 boden=mix(uErdeLand,uErdeLand*vec3(.42,.55,.50),smoothstep(.48,.56,art));      // Wiese und Wald
  boden=mix(boden,uErdeHoch,smoothstep(.10,.16,ufer));
  boden=mix(boden,vec3(.70,.74,.80)*(1.-uErdeGlut*.9),smoothstep(.185,.20,ufer));
  boden=mix(mix(vec3(.46,.39,.23),uErdeHoch,uErdeGlut),boden,smoothstep(.006,.011,ufer));
  boden*=(.86+.28*kr)*clamp(1.+hang*17.,.45,1.7);
  float sonne=max(dot(n,uSonne),0.);
  // Glanz der Sonne auf dem Meer
  vec3 sp=reflect(r,n); float g=max(dot(sp,uSonne),0.);
  float welle=.55+.9*hRausch(vec3(ort/47.,uHimmelZeit*.03));
  vec3 glanz=uSonneFarbe*(pow(g,260.)*2.4+pow(g,28.)*.16)*welle*(1.-uErdeGlut);
  // Wolken mit Schatten, in der Naehe uebernehmen die echten Wolken
  vec2 q=mix(ort,floor((ort+zug)/6.)*6.+3.-zug,feinW)+zug;
  float wa=hWolkenbild(q), w=smoothstep(.505,.585,wa)*(.55+.45*smoothstep(.55,.66,wa));
  float hell=clamp(.62+(wa-hWolkenbild(q+s2*22.))*9.,.30,1.10)*(.80+.25*smoothstep(.54,.70,wa));
  float ws=smoothstep(.505,.60,hWolkenbild(q+s2*46.));
  float nah=1.-uWolken.w*(1.-smoothstep(240.,430.,t));
  w*=nah; ws*=nah;
  vec3 licht=uSonneFarbe*sonne*(1.-.62*ws)+uUmgebungOben*.55;
  f=mix(boden,f,istMeer)*licht+glanz*istMeer*(1.-ws);
  f+=vec3(1.15,.22,.018)*uErdeGlut*istMeer*(.25+welle*welle*.55)*(1.-.6*smoothstep(-.03,-.1,ufer));
  vec3 wf=(uSonneFarbe*sonne*hell+uUmgebungOben*.7)*mix(vec3(.70,.74,.80),vec3(.10,.05,.045),uErdeGlut);
  f=mix(f,wf,w*mix(.90,.7,uErdeGlut));
  // Luft davor: am Rand dick, darunter ein feiner blauer Schleier
  float luft=exp(-steil*7.)*.9+.085;
  float tag=.06+.94*smoothstep(-.1,.4,sonne);
  return f*(1.-luft)+rand*luft*.62*tag;
}

// ---------- Himmel ohne Sonne, Mond, Sterne und Erde ----------
vec3 himmelOben(vec3 r){
  float senke=hSenke();
  float h=r.y+senke;
  float hoch=max(h,.012);
  float c=dot(r,uSonne);

  // Grundverlauf: unten Dunst, darueber schnell zum Zenit
  float unten=.62*exp(-hoch*4.2)+.38*exp(-hoch*15.);
  vec3 f=mix(uZenit,uHorizont,unten);

  // Wo steht die Sonne auf dem Kompass?
  vec2 rh=r.xz/max(length(r.xz),1e-4), sh=uSonne.xz/max(length(uSonne.xz),1e-4);
  float hin=dot(rh,sh)*smoothstep(1.,.75,abs(r.y));      // der Kompass verliert oben seinen Sinn
  float tief=(1.-smoothstep(.06,.42,uSonne.y))*(1.-uNacht)*(1.-uLeere);

  // Warmes Band zur Sonne hin: unten golden, darueber orange, dann rosa
  float zur=pow(.5+.5*hin,4.);
  vec3 glut=uSonneFarbe*(vec3(.085,.078,.034)*exp(-hoch*17.)*(.3+.7*zur)+vec3(.044,.022,.020)*exp(-hoch*6.5)
           +vec3(.010,.004,.022)*exp(-hoch*2.6));
  f+=glut*zur*tief*mix(.40,1.,smoothstep(-.65,.0,h));

  // Gegenueber: Erdschatten (blaugrau) und darueber der rosa Guertel
  float weg=pow(.5-.5*hin,1.5)*tief;
  f*=mix(vec3(1.),vec3(.50,.58,.80),weg*exp(-hoch*9.));
  float guertel=(hoch-.17)/.10;
  f+=vec3(.085,.034,.055)*exp(-guertel*guertel)*weg;

  // Sonnenhof (Dunst streut nach vorn)
  float hof=hKeule(c,.68)*.0020+hKeule(c,.90)*.0014;
  if(uLeere<.5)hof+=hKeule(c,.98)*.00022*(1.-uNacht);
  hof*=.6+.4*exp(-hoch*3.);
  f+=uSonneFarbe*hof*(1.-uAll);

  // Unter dem Horizont: gleiche Farbe wie der Dunst in der Ferne, sonst sieht man, wo die Landschaft aufhoert
  f*=mix(1.,.62,smoothstep(-.12,-.75,h)*(1.-uLeere));

  if(uAll>.001){
    // Luft wird duenn: der Zenit wird zuerst schwarz, am Horizont bleibt ein schmaler Rand
    float duenn=pow(64.,uAll)-1., all=smoothstep(.15,.85,uAll), hq=max(h,0.);
    float D=1./sqrt(1.-senke*senke);
    vec3 nr=normalize(vec3(0.,D,0.)+r*max(-D*r.y,0.));
    float tagseite=smoothstep(-.25,.35,dot(nr,uSonne));
    vec3 rand=(uErdeRand*(.10+tagseite)+uSonneFarbe*vec3(.10,.05,.02)*pow(max(hin,0.),6.)*(1.-smoothstep(.1,.55,uSonne.y)))*(1.-uLeere);
    vec3 luft=rand*(.80*exp(-hq*60.)+.12*exp(-hq*15.)+.85*exp(-hq*210.));
    f=mix(f*exp(-hq*duenn),mix(f,luft,all)*exp(-hq*duenn*.25),smoothstep(.2,.9,uAll));
    f=mix(f,uErdeRand*.13,smoothstep(.0,-.12,h)*smoothstep(.04,.42,uAll)*(1.-uLeere));      // unten: Schein der Erde
  }
  return f;
}
// Himmel mit der Erde darunter. Wer nur nach oben schaut (Spiegelungen, Dunst am Boden), nimmt himmelOben(), das rechnet viel weniger
vec3 himmel(vec3 r){
  vec3 f=himmelOben(r); float senke=hSenke(), h=r.y+senke;
  if(h<.004&&uAll>.04&&uLeere<.5)f=mix(f,hPlanet(r,senke,uErdeRand),smoothstep(.0015,-.0015,h)*smoothstep(.04,.42,uAll));
  return f;
}

// ---------- Sterne ----------
// Quadratische Sterne auf einem Wuerfel. Die Helligkeit wird ueber den Bildpunkt gemittelt,
// darum flimmern sie bei Kamerafahrten nicht.
vec3 hWuerfel(vec3 r){
  vec3 a=abs(r);
  if(a.x>=a.y&&a.x>=a.z)return vec3(r.zy/a.x,r.x>0.?0.:1.);
  if(a.y>=a.z)return vec3(r.xz/a.y,r.y>0.?2.:3.);
  return vec3(r.xy/a.z,r.z>0.?4.:5.);
}
float hDecke1(float d,float s,float w){ return clamp((.5*(s+w)-abs(d))/w,0.,min(1.,s/w)); }
vec3 hSternlage(vec3 w,float n,float anteil,float gross){
  vec2 q=(atan(w.xy)*.63661977+.5)*n;
  ivec2 z=ivec2(floor(q));
  ivec3 id=ivec3(z,int(w.z)*7+int(n));
  vec3 a=hZufall(id);
  if(a.x>anteil)return vec3(0.);
  vec3 b=hZufall(id+ivec3(911,37,0));
  vec2 d=(q-vec2(z)-(.22+.56*a.yz))*(1.5707963/n);
  float hell=pow(b.x,5.);
  float s=mix(.0008,.0021,hell)*gross;
  float px=clamp(uPixel*1.2,.0003,.004);
  float deck=hDecke1(d.x,s,px)*hDecke1(d.y,s,px);
  float schein=hell*.012*exp(-dot(d,d)/(s*s*14.));     // kleiner Schein um helle Sterne
  vec3 ton=mix(vec3(1.,.72,.48),vec3(.62,.78,1.),smoothstep(.15,.75,b.y));
  ton=mix(ton,vec3(1.),.35);
  float funkeln=1.+.16*sin(uHimmelZeit*(1.+b.z*2.)+b.y*40.);
  return ton*(deck*(.10+2.6*hell)+schein)*funkeln;
}
vec3 hMilchN(){ return vec3(.8301,-.5570,-.0331); }      // Achse der Milchstrasse
vec3 sterne(vec3 r){
  vec3 w=hWuerfel(r);
  float b=dot(r,hMilchN());
  float dicht=exp(-b*b*16.);
  return hSternlage(w,23.,.13,2.3)*2.4                       // wenige grosse
        +hSternlage(w,83.,.12+.12*dicht,1.)*.85              // mittlere
        +hSternlage(w,197.,.10+.50*dicht,.75)*.42;           // viele winzige, vor allem im Band
}

// ---------- Milchstrasse und Nebel ----------
vec3 milchstrasse(vec3 r){
  vec3 n=hMilchN();
  float b=dot(r,n);
  if(abs(b)>.55)return vec3(0.);
  const vec3 KERN=vec3(.2505,.4208,-.8717);
  float lang=dot(r-n*b,KERN);
  float bb=b+(hRausch(r*.42+.2)-.5)*.13;
  float grob=hRausch(r*1.05+.1), mittel=hRausch(r*2.6), fein=hRausch(r*7.1+.5), korn=hRausch(r*17.);
  float wolk=clamp((grob*.36+mittel*.32+fein*.20+korn*.12-.5)*2.3+.5,0.,1.3);
  float kern=smoothstep(.30,1.,lang);
  float hell=exp(-bb*bb*mix(120.,62.,kern))*(.16+wolk*wolk)+.13*exp(-bb*bb*17.)*wolk;
  float kernhell=exp(-bb*bb*70.)*kern*kern;
  // dunkler Staub laeuft der Laenge nach durch die Mitte
  float staub=hRausch(r*1.7+vec3(.7,.3,.1)+n*b*3.4)*.44+hRausch(r*4.3+.4+n*b*3.)*.28+fein*.17+korn*.11;
  float rinne=exp(-(bb-.012)*(bb-.012)*330.)+.30*exp(-bb*bb*60.);
  float zu=clamp(smoothstep(.36,.66,staub)*rinne*1.5,0.,1.);
  vec3 f=mix(vec3(.22,.36,.92),vec3(.62,.66,1.),clamp(kernhell*1.4,0.,1.))*hell*(.050+.105*kern);
  f+=vec3(.92,.86,1.)*kernhell*wolk*wolk*wolk*.34;
  f*=mix(vec3(1.),vec3(.075,.075,.13),zu*zu*(3.-2.*zu));
  float rosa=smoothstep(.64,.86,hRausch(r*3.1+.63)*.7+fein*.3)*exp(-bb*bb*120.);
  return f+vec3(.60,.10,.24)*rosa*.03;
}
// Nur ein Hauch: grosse, weiche Schleier ohne Flecken
vec3 nebel(vec3 r){
  float ga=smoothstep(.36,.80,hRausch(r*.52+.15)), gb=smoothstep(.38,.80,hRausch(r*.58+.62));
  float fein=hRausch(r*1.5+.2)*.50+hRausch(r*3.4+.6)*.28+hRausch(r*8.1+.1)*.15+hRausch(r*17.)*.07;
  float d=smoothstep(.22,.92,fein); d*=d;
  return (uNebelA*ga+uNebelB*gb)*d*(.4+1.2*d);
}

// ---------- Polarlicht ----------
vec3 polarlicht(vec3 r,float rauschen){
  if(r.y<.04)return vec3(0.);
  vec3 f=vec3(0.);
  float zeit=uHimmelZeit*.012;
  const int N=12;
  for(int i=0;i<N;i++){
    float k=(float(i)+rauschen)/float(N);
    float hh=1.+k*.85;                                  // Hoehe im Vorhang
    vec2 p=r.xz*hh/(r.y+.16);
    float falte=hRausch(vec3(p*.055,zeit))*1.0;
    float linie=hRausch(vec3(p*.10+falte*.42,zeit*1.7+.3));
    float band=1.-abs(linie-.5)*19.;
    band=max(band,0.); band*=band;
    float strahl=.25+1.5*smoothstep(.34,.74,hRausch(vec3(p*.85,zeit*3.)));
    float hoehe=smoothstep(0.,.07,k)*exp(-k*3.6);
    vec3 ton=mix(uNebelA,uNebelB,smoothstep(.12,.65,k));
    f+=ton*band*strahl*hoehe;
  }
  return f*(3.4/float(N))*smoothstep(.04,.22,r.y)*(1.-.55*smoothstep(.5,1.,r.y));
}

// ---------- Sonne und Mond ----------
mat3 hBasis(vec3 z){
  vec3 x=normalize(cross(abs(z.y)>.98?vec3(1.,0.,0.):vec3(0.,1.,0.),z));
  return mat3(x,cross(z,x),z);
}
// quadratische Sonne, HDR (Bloom macht das Gluehen)
vec3 sonnenscheibe(vec3 r){
  float c=dot(r,uSonne);
  if(c<.9)return vec3(0.);
  mat3 b=hBasis(uSonne);
  vec2 q=vec2(dot(r,b[0]),dot(r,b[1]))/c;
  float g=mix(.046,.036,uAll);
  vec2 a=abs(q);
  float px=uPixel*1.2;
  vec2 k=clamp((g-a)/px+.5,0.,1.);
  vec2 k2=clamp((g*.74-a)/px+.5,0.,1.);
  float kern=k.x*k.y, innen=k2.x*k2.y;
  // eckiger Schein drumherum
  float eck=max(a.x,a.y)/g;
  float rund=length(q)/g;
  float schein=.11*exp(-max(mix(eck,rund,.45)-1.,0.)*1.9)+.022*exp(-rund*.42);
  vec3 ton=uSonneFarbe/max(max(uSonneFarbe.r,uSonneFarbe.g),max(uSonneFarbe.b,.001));
  vec3 weiss=mix(ton,vec3(1.),.55);
  // im All: Strahlenkreuz
  float kreuz=uAll*(exp(-a.x*260.)*exp(-a.y*13.)+exp(-a.y*260.)*exp(-a.x*13.))*.9;
  return ton*kern*11.+weiss*innen*15.+ton*(schein*(1.-kern)*6.+kreuz*2.);
}
// Mond als grosser Wuerfel mit Kratern im 16er-Raster. rgb ist schon mit a malgenommen.
vec3 hKrater(vec2 q,int seite,vec2 licht){
  vec2 c=floor((q*.5+.5)*16.);
  vec3 z=hZufall(ivec3(ivec2(c),seite+50));
  float v=.80+.10*z.x;
  float meer=hRausch(vec3(c/16.*.55+.21+float(seite)*.31,.43));
  v*=mix(1.,.66,smoothstep(.50,.60,meer));
  for(int i=0;i<6;i++){
    vec3 k=hZufall(ivec3(i,seite,77));
    float rad=1.1+3.3*k.z*k.z;
    vec2 d=c-floor(1.5+k.xy*13.);
    float l=length(d)/rad;
    if(l<1.35){
      float in1=step(l,1.);
      float hang=dot(d/max(length(d),.01),licht);
      v*=mix(1.,.70,in1);
      v+=(in1*smoothstep(.45,1.,l)*-hang*.22+(1.-in1)*hang*.10);
    }
  }
  return vec3(v)*mix(vec3(1.,.97,.92),vec3(.86,.93,1.05),z.y*.5+.25);
}
vec4 mond(vec3 r){
  float c=dot(r,uMond);
  float g=mix(.056,.10,uAll);
  if(c<.93)return vec4(0.);
  mat3 b=hBasis(uMond);
  vec2 q0=vec2(dot(r,b[0]),dot(r,b[1]))/(c*g);
  if(dot(q0,q0)>3.4)return vec4(0.);
  // Wuerfel etwas gedreht, im All staerker
  float w1=mix(.30,.62,uAll), w2=mix(.20,.46,uAll);
  float c1=cos(w1),s1=sin(w1),c2=cos(w2),s2=sin(w2);
  mat3 m=mat3(c1,0.,-s1, 0.,1.,0., s1,0.,c1)*mat3(1.,0.,0., 0.,c2,s2, 0.,-s2,c2);
  // Licht: im All von der Sonne, nachts von schraeg vorn
  vec3 l=normalize(mix(vec3(dot(uSonne,b[0]),dot(uSonne,b[1]),-dot(uSonne,b[2])*.6+.35),vec3(-.42,.52,.9),uNacht));
  vec3 lm=l*m;
  vec3 rd=vec3(0.,0.,-1.)*m;
  vec4 f=vec4(0.);
  float px=uPixel/g;
  for(int i=0;i<4;i++){
    vec2 o=(vec2(float(i&1),float(i>>1))-.5)*.5;
    o=vec2(o.x*.9+o.y*.45,o.y*.9-o.x*.45)*px;
    vec3 ro=vec3(q0+o,4.)*m;
    vec3 inv=1./rd;
    vec3 t0=(-sign(rd)-ro)*inv, t1=(sign(rd)-ro)*inv;
    float ta=max(t0.x,max(t0.y,t0.z)), tb=min(t1.x,min(t1.y,t1.z));
    if(ta<tb){
      vec3 p=ro+rd*ta;
      vec3 n; vec2 uv; int s; vec2 ll;
      if(ta==t0.x){ n=vec3(-sign(rd.x),0.,0.); uv=p.zy; ll=lm.zy; s=0; }
      else if(ta==t0.y){ n=vec3(0.,-sign(rd.y),0.); uv=p.xz; ll=lm.xz; s=1; }
      else { n=vec3(0.,0.,-sign(rd.z)); uv=p.xy; ll=lm.xy; s=2; }
      float li=max(dot(n,lm),0.);
      f+=vec4(hKrater(uv,s,ll)*(li*1.15+.035),1.);
    }
  }
  f*=.25;
  return vec4(f.rgb*mix(vec3(1.7),vec3(.88,1.02,1.30),uNacht),f.a);
}

// ---------- alles zusammen ----------
vec3 hintergrund(vec3 r,float rauschen){
  vec3 f=himmel(r);
  float h=r.y+hSenke();
  float all=smoothstep(.30,.95,uAll);
  float dunkel=max(uNacht,all);
  // Dunst am Horizont schluckt Sterne, im All nur der Planet
  float ueber=mix(smoothstep(-.01,.32,h),smoothstep(0.,.03,h),all);
  ueber=max(ueber,uLeere);
  vec4 mo=vec4(0.);
  if(dunkel>.01){
    if(uLeere<.5)mo=mond(r)*smoothstep(.0,.02,h);
    float frei=dunkel*ueber*(1.-mo.a);
    if(frei>.002){
      vec3 s=sterne(r)+milchstrasse(r)*mix(.55,1.,all)*(1.-uLeere*.7);
      s+=nebel(r)*max(all,uLeere);
      f+=s*frei;
    }
    if(uPolar>.01)f+=polarlicht(r,rauschen)*uPolar*(1.-mo.a);
    f=f*(1.-mo.a*mix(.55,1.,all))+mo.rgb*dunkel*mix(smoothstep(-.02,.2,h),1.,all);
  }
  if(uNacht<.99&&uLeere<.5)f+=sonnenscheibe(r)*(1.-uNacht)*smoothstep(-.006,.004,h)*step(.001,uSonneFarbe.r);
  return f;
}
`;

// Schatten der Wolken, getrennt, weil ihn jeder Block braucht
export const WOLKENSCHATTEN_GLSL = `
uniform float uWolkenStark;
uniform vec3 uWolkenLoch;     // x, z, Radius: Loch in der Decke, durch das er gefallen ist
const float W_KARTE=768.;     // Bloecke, nach denen sich das Muster wiederholt (64 Kaestchen zu 12)
float wFlach(vec2 p,vec4 k){ return max(mix(k.r,k.g,uWolken.z)*64.-32.,uWolkenLoch.z-distance(p,uWolkenLoch.xy)); }
// Schatten der Wolken auf dem Boden (1 = Sonne). Eine Abfrage.
float wolkenSchatten(vec3 ort){
  if(uWolken.w<=0.||uSonne.y<.02)return 1.;
  float mitte=mix(uWolken.x,uWolken.y,.4);
  if(ort.y>mitte)return 1.;
  vec3 p=ort+uSonne*((mitte-ort.y)/max(uSonne.y,.12));
  float flach=wFlach(p.xz,textureLod(uWolkenKarte,(p.xz+uWolkenWind)/W_KARTE,0.));
  return 1.-.72*smoothstep(2.5,-3.5,flach)*min(uWolken.w,1.);
}
`;

export const WOLKEN_GLSL = `
const float W_RUND=1.9;       // Rundung der Kanten in Bloecken
const float W_WEIT=460.;      // so weit reicht die Decke

// Abstand zur Wolke in Bloecken (innen negativ). Eine Textur-Abfrage.
float wForm(vec3 p){
  vec4 k=textureLod(uWolkenKarte,(p.xz+uWolkenWind)/W_KARTE,0.);
  float flach=wFlach(p.xz,k);
  float dicke=(uWolken.y-uWolken.x)*k.b;
  float halb=dicke*.5;
  vec2 q=vec2(flach,abs(p.y-uWolken.x-halb)-halb)+W_RUND;
  return length(max(q,0.))+min(max(q.x,q.y),0.)-W_RUND;
}
float wDicht(float s){ return smoothstep(.55,-1.05,s); }

// Vormultiplizierte Farbe + Deckkraft. ort: Kamera, richtung: Laenge 1,
// maxWeit: Abstand zum naechsten festen Ding, rauschen: 0..1 je Bildpunkt
vec4 wolken(vec3 ort,vec3 richtung,float maxWeit,float rauschen){
  if(uWolken.w<=0.)return vec4(0.);
  float ry=abs(richtung.y)<1e-4?1e-4:richtung.y;
  float ta=(uWolken.x-1.-ort.y)/ry, tb=(uWolken.y+1.-ort.y)/ry;
  float t=max(min(ta,tb),0.), ende=min(max(ta,tb),min(maxWeit,W_WEIT));
  if(t>=ende)return vec4(0.);

  float c=dot(richtung,uSonne);
  int schritte=uStufe>1.5?26:uStufe>.5?20:13;             // je Stufe
  float weiter=uStufe>1.5?1.:uStufe>.5?1.18:1.6;
  // Streuung: gleichmaessig + nach vorn (heller Rand gegen die Sonne)
  float phase=.62+.20*hKeule(c,.35)+.055*hKeule(c,.82);
  float vorn=.05*hKeule(c,.86);
  float dick=uWolken.y-uWolken.x, hell=smoothstep(1.,3.,uSonneFarbe.b);      // hell: heller Tag

  vec3 summe=vec3(0.);
  float durch=1., weitSumme=0., gewicht=0.;
  bool drin=false;
  t+=rauschen*min(1.2,.3+t*.02);
  for(int i=0;i<schritte;i++){
    if(t>=ende||durch<.025)break;
    vec3 p=ort+richtung*t;
    float s=wForm(p);
    if(s>1.1){                                   // leer: bis kurz vor die Wolke springen
      t+=max(s*.94-.75,.5+t*.010);
      drin=false;
      continue;
    }
    // am Rand kleine Schritte, tief drinnen grosse
    float ds=(.55+t*.011+max(-s,0.)*.38)*weiter;
    if(!drin)ds*=.4+.6*rauschen;
    drin=true;
    ds=min(ds,ende-t+.01);
    // Struktur: grosse Schwaden, am Rand dazu Flocken, ganz nah noch feinere
    vec3 pn=p+vec3(uWolkenWind.x,uHimmelZeit*.12,uWolkenWind.y);
    float n=textureLod(uRausch,pn*.0173,0.).g;
    float rn=(n-.5)*1.7, n2=.5;
    if(s>-3.){
      n2=textureLod(uRausch,pn*.071+.3,0.).g; rn+=(n2-.5)*1.25;
      if(t<34.&&uStufe>.5)rn+=(textureLod(uRausch,pn*.23+.6,0.).g-.5)*.62*smoothstep(34.,12.,t);
    }
    float d=wDicht(s+rn);
    if(d>.003){
      float hoehe=clamp((p.y-uWolken.x)/dick,0.,1.);
      // zwei Lichtschritte zur Sonne. Aus dem ersten kommt auch, wie sehr die Flaeche zur Sonne zeigt
      float s1=wForm(p+uSonne*2.2), l1=wDicht(s1+rn), l2=uStufe>.5?wDicht(wForm(p+uSonne*6.5)):l1;
      float zeigt=smoothstep(-.75,.95,(s1-s)/2.2);
      float tau=(l1*3.+l2*6.)*.36*uWolken.w;
      float licht=(.80*exp(-tau*1.3)+.15*exp(-tau*.24))*mix(.38,1.30,zeigt)*mix(.70,1.12,n2)*mix(.78,1.12,n);
      float rand=exp(-tau*1.5)*vorn;
      float offen=(1.-.45*l1)*mix(.74,1.16,n)*mix(.66,1.34,n2);
      vec3 umg=mix(uUmgebungUnten*.6+uUmgebungOben*.35,uUmgebungOben,smoothstep(-.1,.9,hoehe))*offen;
      // Innen kommt das Licht von allen Seiten: am Tag sind Wolken auch von unten hell, abends glühen sie ein wenig
      vec3 f=uSonneFarbe*(licht*phase*.32+rand*.6)+umg*mix(1.,1.9,hell)+uSonneFarbe*.021*(1.-hell)*offen;
      // nah an der Kamera duenner, damit man durchfliegen und die Figur sehen kann
      float nah=mix(.10,1.,smoothstep(3.,17.,t));
      float sig=.46*uWolken.w*nah*d*mix(.35,1.35,n);
      float a=1.-exp(-sig*ds);
      summe+=f*a*durch;
      weitSumme+=t*a*durch; gewicht+=a*durch;
      durch*=1.-a;
    }
    t+=ds;
  }
  float deck=1.-durch;
  if(deck<.004)return vec4(0.);
  deck=min(deck*1.025,1.);
  summe*=deck/(1.-durch);
  // Ferne: in den Himmel uebergehen
  float weit=weitSumme/max(gewicht,1e-4);
  float luft=1.-exp(-pow(weit*.0042,1.6));
  float aus=1.-smoothstep(W_WEIT*.55,W_WEIT*.97,weit);
  if(luft>.01)summe=mix(summe,himmel(richtung)*deck,luft);
  return vec4(summe,deck)*aus;
}
`;

// ---------- Farbtabellen (linear) ----------
const richtung=(x,y,z)=>{ const l=Math.hypot(x,y,z); return [x/l,y/l,z/l]; };
export const STIMMUNGEN = {
  tag:{
    sonne:richtung(.56,.62,-.55), sonneFarbe:[4.1,3.75,3.15], mond:richtung(-.5,.45,.6),
    zenit:[.022,.110,.470], horizont:[.225,.370,.640], dunst:[.24,.38,.64],
    umgebungOben:[.50,.70,1.06], umgebungUnten:[.56,.60,.64],
    nebelA:[.012,.040,.095], nebelB:[.070,.020,.085],
    nacht:0, polar:0, leere:0, wolken:[30,42,.12,1]
  },
  morgen:{
    sonne:richtung(.80,.16,-.62), sonneFarbe:[4.1,2.10,.95], mond:richtung(-.6,.35,.5),
    zenit:[.026,.105,.360], horizont:[.200,.165,.300], dunst:[.20,.17,.29],
    umgebungOben:[.27,.36,.66], umgebungUnten:[.26,.18,.18],
    nebelA:[.012,.040,.095], nebelB:[.080,.022,.070],
    nacht:.03, polar:0, leere:0, wolken:[30,42,.13,.95]
  },
  abend:{
    sonne:richtung(-.78,.098,-.62), sonneFarbe:[4.0,1.50,.50], mond:richtung(.6,.35,.5),
    zenit:[.018,.034,.130], horizont:[.128,.058,.118], dunst:[.13,.065,.10],
    umgebungOben:[.190,.195,.420], umgebungUnten:[.200,.115,.130],
    nebelA:[.012,.036,.100], nebelB:[.085,.020,.062],
    nacht:.10, polar:0, leere:0, wolken:[30,42,.15,.95]
  },
  nacht:{
    sonne:richtung(-.36,.215,-.82), sonneFarbe:[.21,.290,.50], mond:richtung(-.36,.215,-.82),
    zenit:[.0021,.0056,.0215], horizont:[.0070,.0190,.0540], dunst:[.007,.018,.048],
    umgebungOben:[.036,.060,.130], umgebungUnten:[.020,.030,.054],
    nebelA:[.030,.36,.19], nebelB:[.22,.06,.38],
    nacht:1, polar:.42, leere:0, wolken:[30,42,.05,.8]
  },
  nether:{
    sonne:richtung(.30,.80,-.40), sonneFarbe:[.16,.040,.015], mond:richtung(0,-1,.1),
    zenit:[.0085,.0022,.0024], horizont:[.070,.0110,.0045], dunst:[.075,.012,.005],
    umgebungOben:[.034,.018,.019], umgebungUnten:[.40,.095,.022],
    nebelA:[.060,.012,.002], nebelB:[.040,.004,.003],
    nacht:0, polar:0, leere:0, wolken:[30,42,.45,.9]
  },
  ende:{
    sonne:richtung(-.42,.62,-.66), sonneFarbe:[.27,.20,.36], mond:richtung(0,-1,.1),
    zenit:[.0022,.0011,.0062], horizont:[.0150,.0060,.0290], dunst:[.012,.005,.022],
    umgebungOben:[.036,.022,.070], umgebungUnten:[.030,.012,.056],
    nebelA:[.050,.010,.095], nebelB:[.010,.026,.080],
    nacht:1, polar:.25, leere:1, wolken:[30,42,0,.45]
  }
};

// zwei Stimmungen weich mischen (0 = a, 1 = b)
export function mischen(a,b,t){
  const m=(x,y)=>Array.isArray(x)?x.map((v,i)=>v+(y[i]-v)*t):x+(y-x)*t, aus={};
  for(const k in a)aus[k]=m(a[k],b[k]);
  aus.sonne=richtung(...aus.sonne); aus.mond=richtung(...aus.mond);
  return aus;
}

// ---------- Texturen ----------
const zufall=(x,y,z)=>{
  let h=Math.imul(x+1013,374761393)^Math.imul(y+2027,668265263)^Math.imul(z+3041,2147483647);
  h=Math.imul(h^h>>>13,1274126177); h^=h>>>16; h=Math.imul(h,2246822519); h^=h>>>13;
  return (h>>>0)/4294967296;
};

// 32x32x32: R = weiches Rauschen mit drei Lagen, G = flockiges Rauschen. Kachelbar.
export function rauschDaten(n=32){
  const aus=new Uint8Array(n*n*n*2);
  const mod=(a,m)=>((a%m)+m)%m, weich=t=>t*t*t*(t*(t*6-15)+10);
  const gitter=(p)=>{                      // Gradienten einmal vorrechnen
    const g=new Float32Array(p*p*p*3);
    for(let i=0;i<p*p*p;i++){
      const a=zufall(i,p,1)*6.2831853, z=zufall(i,p,2)*2-1, r=Math.sqrt(1-z*z);
      g[i*3]=Math.cos(a)*r; g[i*3+1]=Math.sin(a)*r; g[i*3+2]=z;
    }
    return g;
  };
  const lagen=[4,8,16].map(p=>[p,gitter(p)]);
  const perlin=(x,y,z,[p,g])=>{
    x*=p;y*=p;z*=p;
    const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),fx=x-X,fy=y-Y,fz=z-Z;
    const u=weich(fx),v=weich(fy),w=weich(fz);
    let s=0;
    for(let c=0;c<8;c++){
      const a=c&1,b=c>>1&1,d=c>>2;
      const i=(mod(X+a,p)+p*(mod(Y+b,p)+p*mod(Z+d,p)))*3;
      s+=(a?u:1-u)*(b?v:1-v)*(d?w:1-w)*(g[i]*(fx-a)+g[i+1]*(fy-b)+g[i+2]*(fz-d));
    }
    return s;
  };
  const zellen=[4,8].map(p=>{
    const g=new Float32Array(p*p*p*3);
    for(let i=0;i<g.length;i++)g[i]=zufall(i,p,9);
    return [p,g];
  });
  const flocke=(x,y,z,[p,g])=>{
    x*=p;y*=p;z*=p;
    const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);
    let m=9;
    for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){
      const i=(mod(X+a,p)+p*(mod(Y+b,p)+p*mod(Z+c,p)))*3;
      const dx=X+a+g[i]-x,dy=Y+b+g[i+1]-y,dz=Z+c+g[i+2]-z,d=dx*dx+dy*dy+dz*dz;
      if(d<m)m=d;
    }
    return 1-Math.sqrt(m);
  };
  let o=0;
  for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const X=(x+.5)/n,Y=(y+.5)/n,Z=(z+.5)/n;
    const a=perlin(X,Y,Z,lagen[0])*.62+perlin(X,Y,Z,lagen[1])*.30+perlin(X,Y,Z,lagen[2])*.14;
    const b=flocke(X,Y,Z,zellen[0])*.7+flocke(X,Y,Z,zellen[1])*.3;
    aus[o++]=Math.max(0,Math.min(255,(a*1.15+.5)*255));
    aus[o++]=Math.max(0,Math.min(255,((b-.42)*1.35+.5)*255));
  }
  return aus;
}

// Wolkenkarte 512x512 (64x64 Kaestchen): R = Abstand lockere Decke, G = Abstand dichte Decke,
// B = Dicke des Kaestchens (Anteil der Schicht), A frei. Abstand: 0..1 = -32..32 Bloecke.
export function wolkenDaten(zellen=64,fein=8){
  const n=zellen*fein, block=12/fein, mod=(a,m)=>((a%m)+m)%m;
  const wert=(x,y,p,s)=>{                  // kachelbares Wertrauschen
    x=x/zellen*p;y=y/zellen*p;
    const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,a=u*u*(3-2*u),b=v*v*(3-2*v);
    const h=(i,j)=>zufall(mod(X+i,p),mod(Y+j,p),s);
    return (h(0,0)*(1-a)+h(1,0)*a)*(1-b)+(h(0,1)*(1-a)+h(1,1)*a)*b;
  };
  const feld=new Float32Array(zellen*zellen);
  for(let y=0;y<zellen;y++)for(let x=0;x<zellen;x++)
    feld[y*zellen+x]=wert(x,y,11,1)*.24+wert(x,y,22,2)*.52+zufall(x,y,3)*.24;
  const sortiert=Float32Array.from(feld).sort();
  const belegt=anteil=>{
    const g=sortiert[Math.floor(feld.length*(1-anteil))], b=new Uint8Array(zellen*zellen);
    for(let i=0;i<b.length;i++)b[i]=feld[i]>=g?1:0;
    // einzelne Kaestchen weg, einzelne Loecher zu
    const c=b.slice();
    for(let y=0;y<zellen;y++)for(let x=0;x<zellen;x++){
      const s=b[y*zellen+mod(x+1,zellen)]+b[y*zellen+mod(x-1,zellen)]+b[mod(y+1,zellen)*zellen+x]+b[mod(y-1,zellen)*zellen+x];
      if(s===0)c[y*zellen+x]=0;
      if(s===4)c[y*zellen+x]=1;
    }
    return c;
  };
  // genauer Abstand (Parabeln, zwei Durchgaenge), am Rand herum
  const abstand=maske=>{
    const GROSS=1e9, rand=fein*4, L=n+2*rand, d=new Float32Array(n*n);
    const f=new Float64Array(L),v=new Int32Array(L),z=new Float64Array(L+1);
    const zeile=(lesen,schreiben)=>{
      for(let i=0;i<L;i++)f[i]=lesen(mod(i-rand,n));
      let k=0;v[0]=0;z[0]=-GROSS;z[1]=GROSS;
      for(let q=1;q<L;q++){
        let s;
        for(;;){ const p=v[k]; s=((f[q]+q*q)-(f[p]+p*p))/(2*q-2*p); if(s<=z[k]&&k>0)k--; else break; }
        if(s<=z[k]){v[k]=q;z[k+1]=GROSS;}else{k++;v[k]=q;z[k]=s;z[k+1]=GROSS;}
      }
      k=0;
      for(let q=rand;q<n+rand;q++){ while(z[k+1]<q)k++; const p=v[k]; schreiben(q-rand,(q-p)*(q-p)+f[p]); }
    };
    for(let y=0;y<n;y++)zeile(x=>maske(y*n+x)?0:1e7,(x,w)=>{d[y*n+x]=w;});
    for(let x=0;x<n;x++)zeile(y=>d[y*n+x],(y,w)=>{d[y*n+x]=w;});
    // d wird beim Lesen der Spalte nicht mehr gebraucht, sobald f gefuellt ist
    for(let i=0;i<d.length;i++)d[i]=Math.sqrt(d[i]);
    return d;
  };
  const mitZeichen=maske=>{
    const a=abstand(maske),b=abstand(i=>!maske(i)),e=new Float32Array(n*n);
    for(let i=0;i<e.length;i++)e[i]=(a[i]>0?a[i]-.5:.5-b[i])*block;   // Bloecke
    return e;
  };
  const weichzeichnen=e=>{
    const t=new Float32Array(n*n),u=new Float32Array(n*n);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)t[y*n+x]=.25*e[y*n+mod(x-1,n)]+.5*e[y*n+x]+.25*e[y*n+mod(x+1,n)];
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)u[y*n+x]=.25*t[mod(y-1,n)*n+x]+.5*t[y*n+x]+.25*t[mod(y+1,n)*n+x];
    return u;
  };
  const karte=anteil=>{
    const b=belegt(anteil), roh=i=>b[Math.floor(Math.floor(i/n)/fein)*zellen+Math.floor(i%n/fein)];
    // schrumpfen und wieder wachsen lassen: runde Aussenecken
    const e1=mitZeichen(roh), R=2.2, e2=mitZeichen(i=>e1[i]<-R);
    for(let i=0;i<e2.length;i++)e2[i]-=R;
    return weichzeichnen(e2);
  };
  const locker=karte(.40), dicht=karte(.74);
  // Dicke je Kaestchen: zwischen den Wolken duenn, zur Mitte hin gestuft hoeher
  let hoch=new Float32Array(n*n);
  for(let Y=0;Y<zellen;Y++)for(let X=0;X<zellen;X++){
    const tief=-locker[(Y*fein+(fein>>1))*n+X*fein+(fein>>1)]/12;        // in Kaestchen
    const w=Math.max(-1.6,Math.min(tief,1.8))*.24+zufall(X,Y,5)*.42+wert(X,Y,16,5)*.30;
    const s=w>.80?1:w>.60?.82:w>.40?.66:w>.18?.52:.38;
    for(let y=0;y<fein;y++)for(let x=0;x<fein;x++)hoch[(Y*fein+y)*n+X*fein+x]=s;
  }
  hoch=weichzeichnen(hoch);
  const aus=new Uint8Array(n*n*4), q=w=>Math.max(0,Math.min(255,Math.round((w+32)/64*255)));
  for(let i=0;i<n*n;i++){
    aus[i*4]=q(locker[i]); aus[i*4+1]=q(dicht[i]); aus[i*4+2]=Math.round(hoch[i]*255); aus[i*4+3]=255;
  }
  return {daten:aus,n};
}

export function texturenBauen(gl){
  const rausch=gl.createTexture();
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  gl.bindTexture(gl.TEXTURE_3D,rausch);
  gl.texImage3D(gl.TEXTURE_3D,0,gl.RG8,32,32,32,0,gl.RG,gl.UNSIGNED_BYTE,rauschDaten(32));
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],
    [gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT],[gl.TEXTURE_WRAP_R,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_3D,k,v);
  const karte=gl.createTexture(), w=wolkenDaten();
  gl.bindTexture(gl.TEXTURE_2D,karte);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w.n,w.n,0,gl.RGBA,gl.UNSIGNED_BYTE,w.daten);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],
    [gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
  return {rausch,karte};
}
