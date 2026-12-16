/**
 * Shared GLSL for the 3D Slanted Motherboard:
 * - `MIRROR`: Real-time reflections of standing 3D product screens across the PCB & chips + edge fog haze.
 * - `CHIP_VERT`: Instanced 3D motherboard SMD/IC packages that ripple with circuit waves and scatter on portal transitions.
 */

export const MIRROR = `uniform sampler2D uSim,uR1,uR2;uniform vec2 uG,uDs;uniform vec3 uDu,uDn,uGlow,uBg;uniform float uDz,uLum,uY0,uFar;
vec2 grad(vec2 u){vec2 e=1.4/uG;vec2 a=vec2(texture2D(uSim,u+vec2(e.x,0.)).r-texture2D(uSim,u-vec2(e.x,0.)).r,texture2D(uSim,u+vec2(0.,e.y)).r-texture2D(uSim,u-vec2(0.,e.y)).r);return a;}
vec3 mirror(vec3 P,vec3 N,vec3 V,float rough){vec3 R=reflect(-V,N);float dn=dot(R,uDn);if(dn>-.02)return vec3(0.);vec3 O=vec3(0.,uY0,uDz);float t=dot(O-P,uDn)/dn;if(t<0.)return vec3(0.);vec3 h=P+R*t-O;vec2 u=vec2(h.x/uDs.x+.5,dot(h,uDu)/uDs.y);float b=.014+t*.0045*rough;vec2 m=smoothstep(vec2(-b),vec2(b),u)*smoothstep(vec2(-b),vec2(b),1.-u);return mix(texture2D(uR1,u).rgb,texture2D(uR2,u).rgb,clamp(t*.03*rough,0.,.85))*m.x*m.y*uLum;}
float haze(vec2 c){vec2 q=abs(c)/(uG*.5);return max(smoothstep(.68,.98,max(q.x,q.y)),uFar*smoothstep(uY0+4.,uG.y*.5-2.,c.y));}`;

export const CHIP_VERT = `attribute vec3 aPerm;attribute vec2 aCell;attribute vec4 aRnd;attribute vec3 aScale;attribute float aTop;
uniform float uScr,uLock,uT,uIdle,uDip,uY0,uCircuit,uComplete;uniform vec2 uG,uS,uDs;uniform sampler2D uSim;
varying vec3 vP,vN;varying vec2 vCell;varying float vTop,vLz,vGlow,vJit,vAir,vWave,vLk,vOn;
vec3 kP,kN;
vec3 rot(vec3 p,vec3 a,float t){return p*cos(t)+cross(a,p)*sin(t)+a*dot(a,p)*(1.-cos(t));}
void chip(){
  vec2 c=aCell,hs=uS*.5;
  float in_=step(abs(c.x),hs.x)*step(abs(c.y),hs.y);
  vec2 g=(c+hs)/uS;
  vec2 uv=(c+uG*.5)/uG;
  vec4 w=texture2D(uSim,uv);
  float L=1.-smoothstep(uLock-2.5,uLock,length(c-vec2(0.,uY0)));L*=step(.01,uLock);
  float s=0.;
  if(in_>.5&&uScr>0.){
    float o=((1.-g.y)*.78+abs(g.x-.5)*.4)*.62+aRnd.w*.06;
    s=clamp((uScr-(.68-o))/.32,0.,1.);
    s=s*s*(3.-2.*s);
  }
  float dip=uDip*exp(-pow((c.y-uY0)/2.2,2.))*smoothstep(uDs.x*.5+3.0,uDs.x*.5-.5,abs(c.x));
  float distN=clamp(length(c-vec2(1.5,-4.5))/54.,0.,1.);
  float chipOrd=mix(.06,.52,1.-distN);
  float on=smoothstep(chipOrd-.06,chipOrd+.06,uCircuit);
  float breath=sin(uT*1.1+aRnd.x*12.)*.06*uIdle*(1.-L*.85)*on;
  float z=w.r*.75*(1.-L)+breath-dip*.95-min(w.g,1.)*.25*L;
  vec3 l=position*aScale;
  vec3 n=normalize(normal/aScale);
  vec3 o=vec3(c,z);
  if(s>0.){
    vec3 ax=normalize(vec3(aRnd.y-.5,aRnd.z-.5,aRnd.w-.5)+vec3(.01));
    float ang=s*(1.8+aRnd.w*4.2)+s*uT*(.14+aRnd.z*.26);
    l=rot(l,ax,ang);
    n=rot(n,ax,ang);
    vec3 f=vec3(aPerm.xy,aPerm.z+sin(uT*.6+aRnd.x*20.)*.8);
    o=mix(o,f,s);
    o.z+=sin(3.14159*s)*3.6*aRnd.z;
  }
  kP=o+l;kN=n;vP=kP;vN=n;vCell=c;vTop=aTop;vLz=position.z;vGlow=w.g;vJit=aRnd.z;vAir=s;vWave=abs(w.r)*(1.-L);vLk=L;vOn=on;
}`;
