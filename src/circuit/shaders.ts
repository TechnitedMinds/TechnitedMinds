/**
 * Shared GLSL for the Photorealistic Matte-Black 3D PCB Motherboard:
 * - `MIRROR`: Screen reflections across the matte-black PCB, silicon die, and metallic hardware + smooth dark edge fade.
 * - `EM_PULSES`: Physics-accurate electromagnetic & circuit-atom lattice waves that ripple OUT from an origin
 *                and reflect cleanly BACK IN (transmission-line reflection — zero watery fluid distortion!).
 * - `HW_VERT`: Instanced 3D PCB hardware rigidly seated on fiberglass, illuminating solder joints on EM pulses
 *              and lifting vertically in clean CAD layers during exploded-view transitions.
 */

export const MIRROR = `uniform sampler2D uR1,uR2;uniform vec2 uG,uDs;uniform vec3 uDu,uDn,uGlow,uBg;uniform float uDz,uLum,uY0,uFar;
vec3 mirror(vec3 P,vec3 N,vec3 V,float rough){vec3 R=reflect(-V,N);float dn=dot(R,uDn);if(dn>-.02)return vec3(0.);vec3 O=vec3(0.,uY0,uDz);float t=dot(O-P,uDn)/dn;if(t<0.)return vec3(0.);vec3 h=P+R*t-O;vec2 u=vec2(h.x/uDs.x+.5,dot(h,uDu)/uDs.y);float b=.014+t*.0045*rough;vec2 m=smoothstep(vec2(-b),vec2(b),u)*smoothstep(vec2(-b),vec2(b),1.-u);return mix(texture2D(uR1,u).rgb,texture2D(uR2,u).rgb,clamp(t*.03*rough,0.,.85))*m.x*m.y*uLum;}
float haze(vec2 c){vec2 q=abs(c)/(uG*.5);return max(smoothstep(.64,.96,max(q.x,q.y)),uFar*smoothstep(uY0+4.,uG.y*.5-2.,c.y));}`;

/**
 * Computes two signals at any world XY point on the rigid PCB:
 *  - return.x = Trace energy wave (outward TX pulse + inward RX impedance reflection)
 *  - return.y = Circuit-atom lattice shimmer (quantized silicon/via micro-dots illuminating strictly inside the wavefront)
 *
 * Each uniform uPulse[k] = vec4(originX, originY, normalizedAge 0..1, strength)
 */
export const EM_PULSES = `uniform vec4 uPulse[6];
vec2 emWave(vec2 p){
  // Quantized atomic circuit-node micro-lattice (discretized silicon nodes, never liquid!)
  vec2 cell=fract(p*1.15)-.5;
  float atomDot=smoothstep(.22,.05,length(cell));
  // Subtle Manhattan PCB routing alignment boost along X/Y/45-deg axes
  float traceE=0.;
  float atomE=0.;
  for(int i=0;i<6;i++){
    vec4 pl=uPulse[i];
    if(pl.w<=.001||pl.z<=0.||pl.z>=1.)continue;
    vec2 dv=p-pl.xy;
    float d=length(dv);
    // Chebyshev + Euclidean blend gives an authentic octagonal 45-degree PCB routing wavefront!
    float dOct=mix(d,max(max(abs(dv.x),abs(dv.y)),(abs(dv.x)+abs(dv.y))*.7071),.55);
    float age=pl.z;
    // Phase 1 (0.0 -> 0.56): Outward signal transmission expanding across the circuit lattice
    float pOut=clamp(age/.56,0.,1.);
    float rOut=pOut*34.;
    float envOut=(1.-smoothstep(.44,.60,age))*smoothstep(0.,.05,age);
    float ringOut=exp(-pow((dOct-rOut)/2.4,2.))*envOut;
    // Phase 2 (0.44 -> 1.0): Impedance reflection rippling cleanly BACK IN toward origin!
    float pIn=clamp((age-.44)/.56,0.,1.);
    float rIn=(1.-pIn)*34.;
    float envIn=smoothstep(.42,.56,age)*(1.-smoothstep(.82,1.,age));
    float ringIn=exp(-pow((dOct-rIn)/2.8,2.))*envIn*.72;
    float w=(ringOut+ringIn)*pl.w;
    traceE+=w;
    atomE+=w*atomDot;
  }
  return vec2(min(traceE,2.2),min(atomE,1.8));
}`;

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
