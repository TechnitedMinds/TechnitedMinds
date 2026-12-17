/**
 * Shared GLSL for the Photorealistic Matte-Black 3D PCB Motherboard:
 * - `MIRROR`: Screen reflections across the matte-black PCB, silicon die, and metallic hardware + smooth dark edge fade.
 * - `HW_VERT`: Instanced 3D PCB hardware rigidly seated on fiberglass, lifting in concentric CAD layers
 *              around the CPU socket during the Hardware Enclave Vault transition.
 */

export const MIRROR = `uniform sampler2D uR1,uR2;uniform vec2 uG,uDs;uniform vec3 uDu,uDn,uGlow,uBg;uniform float uDz,uLum,uY0,uFar;
vec3 mirror(vec3 P,vec3 N,vec3 V,float rough){vec3 R=reflect(-V,N);float dn=dot(R,uDn);if(dn>-.02)return vec3(0.);vec3 O=vec3(0.,uY0,uDz);float t=dot(O-P,uDn)/dn;if(t<0.)return vec3(0.);vec3 h=P+R*t-O;vec2 u=vec2(h.x/uDs.x+.5,dot(h,uDu)/uDs.y);float b=.014+t*.0045*rough;vec2 m=smoothstep(vec2(-b),vec2(b),u)*smoothstep(vec2(-b),vec2(b),1.-u);return mix(texture2D(uR1,u).rgb,texture2D(uR2,u).rgb,clamp(t*.03*rough,0.,.85))*m.x*m.y*uLum;}
float haze(vec2 c){vec2 q=abs(c)/(uG*.5);return max(smoothstep(.64,.96,max(q.x,q.y)),uFar*smoothstep(uY0+4.,uG.y*.5-2.,c.y));}`;

export const HW_VERT = `attribute float aPart;attribute vec2 aCell;attribute vec3 aScale;attribute float aRot;attribute vec4 aRnd;attribute float aLift;
uniform float uScr,uT,uCircuit;uniform vec2 uG,uS;
varying vec3 vP,vN;varying vec2 vCell;varying float vPart,vLz,vJit,vAir,vOn;
vec3 kP,kN;
void hw(){
  vec2 c=aCell;
  vec2 dVec=c-vec2(2.0,-4.5);
  float dist=length(dVec);

  // Concentric precision CAD exploded-view radiating cleanly around the central CPU Enclave socket
  float liftMix=0.;
  vec2 radPush=vec2(0.);
  if(uScr>0.001&&dist<46.){
    float ringNorm=clamp((dist-15.5)/30.5,0.,1.);
    // Inner chips (VRM caps, nearby QFP controllers) elevate first and highest; outer chips follow smoothly
    float delay=ringNorm*.38+aRnd.w*.07;
    liftMix=clamp((uScr-delay)/(1.-delay),0.,1.);
    liftMix=liftMix*liftMix*(3.-2.*liftMix);
    float falloff=1.-ringNorm*.68;
    liftMix*=falloff;
    radPush=(dVec/max(dist,.001))*(liftMix*1.45);
  }

  float distN=clamp(dist/54.,0.,1.);
  float chipOrd=mix(.06,.50,1.-distN);
  float isOn=smoothstep(chipOrd-.06,chipOrd+.06,uCircuit);

  float cr=cos(aRot),sr=sin(aRot);
  vec3 l=position*aScale;
  l.xy=vec2(l.x*cr-l.y*sr,l.x*sr+l.y*cr);
  vec3 n=normalize(normal/aScale);
  n.xy=vec2(n.x*cr-n.y*sr,n.x*sr+n.y*cr);

  float z=liftMix*(clamp(aLift*.52,2.2,6.4)+sin(uT*2.0+aRnd.x*6.28)*.16);
  kP=vec3(c+radPush,z)+l;
  kN=n;
  vP=kP;vN=n;vCell=c;vPart=aPart;vLz=position.z;vJit=aRnd.z;vAir=liftMix;vOn=isOn;
}`;
