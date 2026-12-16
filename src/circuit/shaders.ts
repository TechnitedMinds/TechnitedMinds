/**
 * Shared GLSL for the Photorealistic Matte-Black 3D PCB Motherboard:
 * - `MIRROR`: Screen reflections across the matte-black PCB, silicon die, and metallic hardware + smooth dark edge fade.
 * - `HW_VERT`: Instanced 3D PCB hardware (QFP ICs with silver gull-wing pins, metallic capacitors, solder-capped SMDs)
 *              with rigid PCB seating and clean vertical CAD exploded-view elevation during portal transitions.
 */

export const MIRROR = `uniform sampler2D uSim,uR1,uR2;uniform vec2 uG,uDs;uniform vec3 uDu,uDn,uGlow,uBg;uniform float uDz,uLum,uY0,uFar;
vec2 grad(vec2 u){vec2 e=1.4/uG;return vec2(texture2D(uSim,u+vec2(e.x,0.)).r-texture2D(uSim,u-vec2(e.x,0.)).r,texture2D(uSim,u+vec2(0.,e.y)).r-texture2D(uSim,u-vec2(0.,e.y)).r);}
vec3 mirror(vec3 P,vec3 N,vec3 V,float rough){vec3 R=reflect(-V,N);float dn=dot(R,uDn);if(dn>-.02)return vec3(0.);vec3 O=vec3(0.,uY0,uDz);float t=dot(O-P,uDn)/dn;if(t<0.)return vec3(0.);vec3 h=P+R*t-O;vec2 u=vec2(h.x/uDs.x+.5,dot(h,uDu)/uDs.y);float b=.014+t*.0045*rough;vec2 m=smoothstep(vec2(-b),vec2(b),u)*smoothstep(vec2(-b),vec2(b),1.-u);return mix(texture2D(uR1,u).rgb,texture2D(uR2,u).rgb,clamp(t*.03*rough,0.,.85))*m.x*m.y*uLum;}
float haze(vec2 c){vec2 q=abs(c)/(uG*.5);return max(smoothstep(.64,.96,max(q.x,q.y)),uFar*smoothstep(uY0+4.,uG.y*.5-2.,c.y));}`;

export const HW_VERT = `attribute float aPart;attribute vec2 aCell;attribute vec3 aScale;attribute float aRot;attribute vec4 aRnd;attribute float aLift;
uniform float uScr,uT,uCircuit;uniform vec2 uG,uS;uniform sampler2D uSim;
varying vec3 vP,vN;varying vec2 vCell;varying float vPart,vLz,vGlow,vJit,vAir,vOn;
vec3 kP,kN;
void hw(){
  vec2 c=aCell,hs=uS*.5;
  float inZone=step(abs(c.x),hs.x)*step(abs(c.y),hs.y);
  vec2 g=(c+hs)/uS;
  vec2 uv=(c+uG*.5)/uG;
  vec4 w=texture2D(uSim,uv);

  // Clean vertical CAD hardware exploded-view elevation (no chaotic tumbling!)
  float liftMix=0.;
  if(inZone>.5&&uScr>0.){
    float o=((1.-g.y)*.65+abs(g.x-.5)*.35)*.55+aRnd.w*.08;
    liftMix=clamp((uScr-(.62-o))/.38,0.,1.);
    liftMix=liftMix*liftMix*(3.-2.*liftMix);
  }

  float distN=clamp(length(c-vec2(2.0,-4.5))/54.,0.,1.);
  float chipOrd=mix(.06,.50,1.-distN);
  float isOn=smoothstep(chipOrd-.06,chipOrd+.06,uCircuit);

  // Rotate component strictly in XY plane (0 or 90 deg PCB alignment)
  float cr=cos(aRot),sr=sin(aRot);
  vec3 l=position*aScale;
  l.xy=vec2(l.x*cr-l.y*sr,l.x*sr+l.y*cr);
  vec3 n=normalize(normal/aScale);
  n.xy=vec2(n.x*cr-n.y*sr,n.x*sr+n.y*cr);

  // Rigid PCB seating when docked; smooth vertical CAD elevation during exploded transition
  float z=liftMix*(aLift+sin(uT*1.6+aRnd.x*6.28)*.25);
  kP=vec3(c,z)+l;
  kN=n;
  vP=kP;vN=n;vCell=c;vPart=aPart;vLz=position.z;vGlow=w.g;vJit=aRnd.z;vAir=liftMix;vOn=isOn;
}`;
