export const vertex=`
attribute vec3 tint;
attribute vec3 finish;
attribute vec2 fiber;
varying vec3 world,N,col,style;
varying vec2 tUv,grain;
void main(){
 vec4 w=modelMatrix*vec4(position,1.);
 world=w.xyz;
 N=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
 col=tint;style=finish;tUv=uv;grain=fiber;
 gl_Position=projectionMatrix*viewMatrix*w;
}`;
const common=`
uniform float daylight,inside,nearSpot,diam,slope,solarRadius,runtime,lit,airWide;
uniform vec3 sun,H,head,focus;
uniform mat4 sunProj,beamProj,invVP;
uniform sampler2D sunlight,lightPath;
uniform vec2 screen;
float hash2(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 a){
 vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);
 return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),f.x),f.y);
}
float sq(float a){return a*a;}
vec3 unproject(vec2 uv,float dep){
 vec4 world=invVP*vec4(uv*2.-1.,dep*2.-1.,1.);
 return world.xyz/world.w;
}
float beamVisibility(vec3 p){
 vec3 g=(beamProj*vec4(p,1.)).xyz*.5+.5;
 return step(g.z-.000045,texture2D(lightPath,g.xy).x);
}
// Ellipse projected into the plane normal to the beam, dilated by the solar image.
vec2 profile(vec3 rel,float t){
 vec3 axis=normalize(vec3(0.,-slope,1.));
 vec3 a=cross(axis,sun);
 a=length(a)<.00001?vec3(1,0,0):normalize(a);
 vec2 q=abs(vec2(dot(a,rel),dot(cross(sun,a),rel)));
 float major=diam*.0005,minor=major*abs(dot(axis,sun)),blur=t*solarRadius;
 // radial distance to the Minkowski sum via support tangents
 float sd=-1.e3;
 for(int i=0;i<=8;i++){
   float theta=float(i)*.19634954;
   vec2 w=vec2(cos(theta),sin(theta));
   sd=max(sd,dot(q,w)-length(vec2(major,minor)*w));
 }
 return vec2(sd-blur,length(q));
}
`;
export const fragment=common+`
varying vec3 world,N,col,style;
varying vec2 tUv,grain;
uniform vec3 emit,lamps[3],fire,change;
uniform vec4 room;
uniform float layer,alpha,testAlpha,mapped,hot,flame;
uniform sampler2D mapImage,cameraDepth,soft0,soft1,soft2,soft3,fromAbove,fromHall;
uniform mat4 aboveProj;
uniform mat4 area0,area1,area2,area3,uvMatrix;
float direct(vec3 p,vec3 n){
 vec3 t=(sunProj*vec4(p,1.)).xyz*.5+.5;
 if(max(abs(t.x-.5),abs(t.y-.5))>.499)return 1.;
 float s=0.;
 float bias=(.0017+.005*(1.-max(0.,dot(n,sun))))/42.;
 vec2 off=vec2(.00029,0.);
 float a=hash2(gl_FragCoord.xy)*6.283;
 off=vec2(cos(a),sin(a))*.000107;
 for(int i=0;i<12;i++){
   off=mat2(-.737,.676,-.676,-.737)*off;
   s+=smoothstep(-.000035,.000035,texture2D(sunlight,t.xy+off*sqrt(float(i))).r-t.z+bias);
 }
 return s/12.;
}
float area(vec3 p,mat4 proj,sampler2D sm){
 vec4 pp=proj*vec4(p,1.);
 if(pp.w<.001)return .45;
 vec3 v=pp.xyz/pp.w*.5+.5;
 if(max(abs(v.x-.5),abs(v.y-.5))>.499)return .6;
 // Compare linear receiver distance. Fade near-coplanar samples instead of
 // showing the stair-step pattern of a low-resolution perspective map.
 float visibility=0.;
 const float nf=.028*18.;
 for(int i=0;i<7;i++){
   float a=float(i)*2.39996;
   vec2 off=vec2(cos(a),sin(a))*.00175*sqrt(float(i));
   float depth=texture2D(sm,v.xy+off).r;
   float range=nf/(18.-depth*(18.-.028));
   float dz=pp.w-range;
   visibility+=1.-smoothstep(.048+.024*pp.w,.21+.065*pp.w,dz);
 }
 return visibility/7.;
}
float skylight(vec3 p,sampler2D dep){
 vec3 at=(aboveProj*vec4(p,1.)).xyz*.5+.5;
 float shade=0.;
 float phase=hash2(gl_FragCoord.xy)*6.283;
 vec2 step0=vec2(cos(phase),sin(phase));
 for(int i=0;i<16;i++){
  step0=mat2(-.737,.676,-.676,-.737)*step0;
  float k=(float(i)+.17)/16.;
  vec2 st=at.xy+step0*(.0007+k*k*.036);
  float dz=(at.z-texture2D(dep,st).r)*42.;
  shade+=smoothstep(.004,.012,dz)*(1.-smoothstep(.21,1.58,dz));
 }
 return 1.-shade*.042;
}
float ao(vec3 pos,vec3 n){
 vec2 uv=gl_FragCoord.xy/screen;
 float d=distance(head,pos),r=clamp(.043*d,.018,.32);
 float occ=0.;
 float a=hash2(gl_FragCoord.xy)*6.28;
 vec2 off=vec2(cos(a),sin(a));
 float px=clamp(1.65*r/d,.002,.154);
 for(int i=0;i<16;i++){
   off=mat2(-.737,.676,-.676,-.737)*off;
   vec2 st=uv+off*(.0008+px*sq((float(i)+.25)/16.))*vec2(screen.y/screen.x,1.);
   vec3 dpos=unproject(st,texture2D(cameraDepth,st).r)-pos;
   float l=length(dpos);
   occ+=max(dot(n,dpos)/max(l,.0005)-.075,0.)*(1.-smoothstep(0.,r,l));
 }
 return clamp(1.-occ*.172,.29,1.);
}
vec3 lightBulb(vec3 p,vec3 n,vec3 center,float power){
 vec3 v=center-p;
 return vec3(1.,.484,.137)*power*(.23+.77*max(dot(normalize(v),n),0.))/(.08+dot(v,v));
}
vec3 finishColor(vec3 base,vec3 p,float kind){
 float detail=noise(vec2(p.y+p.x*.9,p.z-p.x*.45)*185.)-.5;
 float str=1.;
 if(kind==1.){
   vec2 q=grain*vec2(6.,135.);
   q.y+=noise(q*vec2(.32,.061))*4.+.18*sin(2.4*q.x);
   float b=noise(q);
   str=.76+.28*b+.14*noise(q*vec2(2.,5.))+.07*sin(6.28*q.y+5.*b);
 }else if(kind==2.){
   str=.976+.055*detail+.04*(noise(vec2(p.z,p.x+p.y)*4.)-.5);
 }else if(kind==3.||kind==6.){
   vec2 q=vec2(p.x+p.z,p.y+p.z*.61);
   str=.85+.119*noise(q*3.)+.13*noise(q*32.)+.065*noise(q*255.)+.055*detail;
 }else if(kind==4.){
   str=.93+.032*sin(grain.x*3400.)+.041*sin(grain.y*3700.)+.067*noise(grain*145.);
 }
 return base*str;
}
void main(){
 vec3 base=col*change;
 if(mapped>.5){
   vec2 texcoord=(uvMatrix*vec4(tUv,0.,1.)).xy;
   vec4 s=texture2D(mapImage,texcoord);
   if(s.a<max(.04,testAlpha))discard;
   base*=s.rgb;
   gl_FragColor.a=s.a*alpha;
 }else gl_FragColor.a=alpha;
 vec3 v=normalize(head-world);
 vec3 n=normalize(N);if(dot(n,v)<0.)n=-n;
 float kind=floor(style.z+.5),rough=style.x,metal=style.y;
 base=finishColor(base,world,kind);
 vec3 vol=vec3(0.);
 float hemi=n.z*.5+.5,oc=ao(world,n);
 float key=dot(n,normalize(vec3(.44,-.56,.75)))*.5+.5;
 float fill=dot(n,normalize(vec3(.86,.1,.55)))*.5+.5;
 float daytime=daylight;
 float sunN=max(0.,dot(n,sun));
 float shadow=daytime>.005&&sunN>.0?direct(world+n*.0015,n):0.;
 vec3 sColor=mix(vec3(1.,.525,.20),vec3(1.,.905,.73),smoothstep(.04,.6,sun.z));
 float flux=daytime*smoothstep(.0,.21,sun.z)*2.85;
 vec3 indirect,directLight;
 vec3 reflected=reflect(-v,n);
 float gloss=pow(max(dot(reflected,normalize(vec3(.5,-.45,.75))),0.),mix(150.,3.,rough));
 float fres=pow(1.-max(0.,dot(n,v)),4.);
 float spec=gloss*.36+fres*.18;
 float sp=0.;
 if(layer==1.){
  if(n.z>.08)oc*=skylight(world,fromAbove);
  vec3 wlight=normalize(vec3(room.x*.5,-.08,1.93)-world);
  float sky=max(dot(n,wlight),0.);
  vec3 site=world+n*.009;
  float vis=(area(site,area0,soft0)+area(site,area1,soft1)+area(site,area2,soft2)+area(site,area3,soft3))*.25;
  float falloff=1./(1.+world.y*world.y*.14);
  float indoor=1.-inside;
  vec3 ambient=vec3(.12,.118,.109)+vec3(.135,.15,.175)*hemi+vec3(.13,.095,.062)*(1.-hemi);
  ambient+=vec3(.31,.298,.27)*indoor*(.5+.5*fill);
  ambient+=vec3(.96,1.,1.02)*(.23+.79*sky)*falloff*(.43+.57*vis);
  ambient*=.64+.36*key;
  indirect=mix(vec3(.054,.064,.091)*(.56+.44*hemi),ambient,daytime);
  if(daytime<.999){
   for(int i=0;i<3;i++)indirect+=lightBulb(world,n,lamps[i],.88*(1.-daytime));
  }
  indirect+=lightBulb(world,n,fire,.018*flame);
  // Window admission must cross the south wall between sill and lintel.
  vec3 atWindow=world-sun*world.y/min(-.0001,sun.y);
  bool via=world.y>0.&&sun.y<-.0001&&atWindow.z>.86&&atWindow.z<2.62&&atWindow.x>0.&&atWindow.x<room.x;
  directLight=(via?.42:0.)*flux*shadow*sunN*sColor;
  if(reflected.y<-.02){
   vec3 r=world-reflected*world.y/reflected.y;
   float glow=smoothstep(0.,.24,min(min(r.x,room.x-r.x),min(r.z-.86,2.62-r.z)));
   spec+=daytime*glow*(.37+metal)*(.35+.65*vis);
  }
  if(lit>.5){
    vec3 rel=world-H;
    float t=-dot(rel,sun);
    if(t>0.&&length(rel+t*sun)<.17){
      vec2 pr=profile(rel,t);
      float edge=clamp(.72*t*solarRadius,.0006,.032);
      sp=(1.-smoothstep(-edge*1.7,.00012,pr.x))*beamVisibility(world);
      sp*=1.-.18*smoothstep(.0,t*solarRadius+diam*.0005,pr.y);
      directLight+=flux*sColor*sunN*sp*(1.-.55*metal*nearSpot);
    }
    indirect+=vec3(.58,.284,.063)*exp(-11.*distance(world,focus));
  }
 }else{
   if(layer==3.&&n.z>.1)oc*=skylight(world,fromHall);
   float dark=layer==3.?.72:1.;
   indirect=mix(vec3(.25,.276,.35),vec3(.89,.864,.835),daytime)*dark*(.33+.28*hemi+.49*key);
   directLight=sColor*shadow*sunN*daytime*.51*dark;
 }
 vec3 color=base*(indirect*oc+directLight);
 float metallicGloss=pow(max(0.,dot(reflected,normalize(vec3(.41,.21,.91)))),mix(118.,8.,rough));
 color+=mix(vec3(.99,.95,.88),base,metal)*oc*(.19+.81*daytime)*((1.-rough)*spec*(.36+metal)+metal*(.055+.61*metallicGloss));
 vec3 env=normalize(vec3(-.25,-.74,.736));
 float line0=pow(max(0.,dot(env,reflected)),36.);
 float strip=smoothstep(.83,.98,reflected.z)*.63+line0*.9+.43*smoothstep(.6,.95,-reflected.y);
 float reflectivity=(.16+.84*metal)*pow(1.-rough,1.5);
 color+=mix(vec3(.92,.947,1.),base+.21,metal)*strip*reflectivity*(.17+.83*daytime);
 color+=emit*(hot==1.?(.025+2.15*(1.-daytime)):hot==2.?flame:1.);
 // Veiling reflection and high local luminance confined to the receiving surface.
 color+=sp*flux*sunN*mix(vec3(.82,.53,.22),vec3(.17,.1,.024),nearSpot)*mix(1.,.25,metal);
 if(kind==7.) color=base*.74;
 color*=1.+inside*.19-nearSpot*.17;
 vec3 lo=clamp(color,vec3(.0),vec3(.76));
 color=lo+.24*(1.-exp(-max(color-.76,vec3(0.))/.31));
 vec3 srgb=pow(color,vec3(.454545));
 srgb=mix(srgb,smoothstep(0.,1.,srgb),.145);
 gl_FragColor.rgb=srgb;
}`;

export const postVert=`
varying vec2 coord;
void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
export const postFrag=common+`
varying vec2 coord;
uniform sampler2D renderedImage,visibleDepth;
uniform vec4 baseBox;
uniform float floorZ,airLength,blank;
vec3 studio(vec3 rd){
 vec3 paper=mix(vec3(.930,.915,.879),vec3(.987,.979,.958),clamp(coord.y*.71+coord.x*.36,0.,1.));
 if(rd.z<-.001&&head.z>floorZ&&blank<.5){
  vec2 g=head.xy+rd.xy*(floorZ-head.z)/rd.z;
  vec2 d=abs(g-baseBox.xy)-baseBox.zw;
  float b=length(max(d,vec2(0.)))+min(max(d.x,d.y),0.);
  float spread=length(max(abs(g-baseBox.xy-vec2(-.24,.16))-baseBox.zw,vec2(0.)));
  float shadow=.34*exp(-max(0.,b)*10.)+.203*exp(-spread*1.3)+.055*exp(-.43*spread);
  paper*=1.-shadow*vec3(.89,1.,1.11);
 }
 return paper;
}
float cloud(vec3 p){
 vec3 v=floor(p),u=fract(p);
 vec2 a=v.xy+vec2(17.,173.)*v.z+u.xy;
 return mix(noise(a),noise(a+vec2(17.,173.)),smoothstep(0.,1.,u.z));
}
vec3 atmosphere(vec3 color,vec3 ray,float limit){
 vec3 q=head-H;
 float c=dot(ray,sun),a=max(.000003,1.-c*c);
 float h=dot(q,sun);
 float rayT=(h*c-dot(q,ray))/a;
 float t=clamp(-h-c*rayT,0.,airLength);
 vec3 offset=q+ray*rayT;
 float r=length(offset+sun*t);
 float expand=1.+airWide*1.62;
 float maxWidth=(diam*.0005+solarRadius*airLength)*expand;
 if(r>4.1*maxWidth&&a>.005)return color;
 float halfspan=3.5*maxWidth/sqrt(a);
 float start=max(0.,rayT-halfspan),end=min(limit,rayT+halfspan);
 if(a<.005){start=0.;end=limit;}
 if(abs(c)>.00001){
   float a0=-h/c,a1=(-airLength-h)/c;
   start=max(start,min(a0,a1));end=min(end,max(a0,a1));
 }
 if(end<=start)return color;
 float stepLen=(end-start)/20.;
 float optical=0.,halo=0.;
 float jitter=hash2(gl_FragCoord.xy);
 float dotFocus=clamp((dot(ray,sun)+.6)/1.6,.0,1.);
 for(int i=0;i<20;i++){
   vec3 pos=head+ray*(start+(float(i)+jitter)*stepLen);
   vec3 rel=pos-H;
   float x=-dot(rel,sun);
   if(x<=0.||x>airLength)continue;
   vec3 radial=rel+x*sun;
   float rad=diam*.0005+x*solarRadius;
   float w=length(radial)/max(rad,.005);
   float profile0=1.-smoothstep(-rad*.86,rad*.33,profile(rel,x).x);
   float haze=exp(-sq(w/(1.21*expand)));
   if(haze<.002)continue;
   vec3 p=pos*vec3(8.,8.,6.)-vec3(.12,.045,.35)*runtime;
   float mist=.14+1.46*pow(cloud(p*.77),1.45)+.68*cloud(p*2.75);
   float layer=mist*stepLen/max(.011,rad);
   optical+=layer*profile0;
   halo+=layer*haze/expand;
 }
 float phase=.66+.24*dotFocus+.85*pow(dotFocus,8.);
 float strength=phase*(.67+airWide*.90)*(1.-.76*nearSpot);
 float blend=1.-exp(-min(2.05,strength*(.60*optical+.34*halo)));
 vec3 warm=vec3(1.,.94,.743);
 return color+(warm-color*.8)*blend;
}
void main(){
 float d=texture2D(visibleDepth,coord).r;
 vec3 target=unproject(coord,d);
 vec3 ray=normalize(target-head);
 vec3 color=d>=.9999999?studio(ray):texture2D(renderedImage,coord).rgb;
 if(lit>.5)color=atmosphere(color,ray,distance(target,head));
 vec2 p=coord-.5;
 float vignette=smoothstep(.015,.56,dot(p,p));
 color*=1.-vignette*.059;
 color+=(hash2(gl_FragCoord.xy)-.5)*.014;
 gl_FragColor=vec4(color,1.);
}`;
export const dustVertex=`
attribute vec3 seed;
uniform float runtime,airLength,diam,solarRadius,lit,airWide;
uniform vec3 H,sun,originSteam,originSmoke;
uniform vec2 screen;
varying float power;
varying vec3 dye;
void main(){
 float x=fract(seed.x+runtime*(.002+.003*seed.z));
 float t=airLength*x;
 vec3 u=normalize(cross(sun,vec3(1,0,0))),w=cross(u,sun);
 float a=6.28*seed.y+runtime*(.07+.04*seed.x);
 float r=.30*pow(seed.z,.696);
 vec3 off=r*(sin(a)*u+cos(a)*w)+.03*u*sin(36.*x+runtime*.39);
 vec3 p=H-t*sun+off;
 float k=length(off)/(diam*.0005+solarRadius*t);
 float size=.0018+.0022*seed.y;
 dye=vec3(1.,.92,.65);
 power=lit*(1.-smoothstep(.45,1.65+airWide,k))*.96;
 if(position.x>.5){
   bool steam=position.x>1.5;
   float y=fract(seed.x+runtime*(steam?.31:.18));
   float amp=(steam?.012:.003)+(steam?.068:.046)*y*y;
   vec2 drift=vec2(sin(y*10.-runtime*.9),cos(y*13.-runtime*1.2))*(.015+.041*y);
   vec2 j=vec2(cos(a),sin(a))*amp*seed.z;
   p=steam?originSteam:originSmoke;
   p+=vec3(drift*y+j,y*(steam?.54:.77));
   if(steam)p+=vec3(-.095,.164,.02)*(1.-exp(-y*8.));
   float dist=length(cross(sun,p-H));
   power=(.041+.19*lit*exp(-dist*22.))*(1.-smoothstep(.2,1.,y));
   size=(steam?.024:.012)+amp*1.46;
   dye=mix(vec3(.82,.834,.83),vec3(1.,.92,.74),lit*exp(-dist*15.));
 }
 vec4 wp=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*wp;
 gl_PointSize=clamp(size*screen.y*projectionMatrix[1][1]*.5/max(.01,-wp.z),1.24+airWide,130.);
}`;
export const dustFragment=`
uniform sampler2D visibleDepth;
uniform vec2 screen;
varying float power;
varying vec3 dye;
void main(){
 if(power<=.0001||texture2D(visibleDepth,gl_FragCoord.xy/screen).r<gl_FragCoord.z)discard;
 float d=length(gl_PointCoord-.5)*2.;
 gl_FragColor=vec4(dye,power*(1.-smoothstep(.0,.99,d)));
}`;


