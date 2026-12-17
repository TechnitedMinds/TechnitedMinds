import * as T from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { hints, more, MoreScreenKey } from "../content";
import {
  drawAudioAmigos,
  drawCardVault,
  drawContactOled,
  drawFounderDossier,
  drawHasdeo,
  drawPromptOptimizer,
  drawWaterBud,
} from "../keys/canvases";
import { DOORS, LAST_STOP, LEG, point } from "../keys/timeline";
import { createCircuitRunner } from "./circuitRunner";
import { createMotherboardHardware } from "./hardware";
import { createPcbTextures } from "./pcbTexture";
import { EM_PULSES, HW_VERT, MIRROR } from "./shaders";

const STILLS = ["calibre", "adrish", "adrish-split", "horby", "wificam"] as const;
const FONT = '"Archivo Variable",sans-serif';

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, v: number) => {
  v = clamp((v - a) / (b - a));
  return v * v * (3 - 2 * v);
};

type Ctx = CanvasRenderingContext2D;
type Point = [number, number];
type View = number[];

interface Screen {
  g: T.Group;
  W: number;
  H: number;
  tint: number[];
  gain: number;
  src: () => HTMLImageElement | HTMLCanvasElement;
  crop: number[];
  dim: Point;
  mesh?: T.Mesh<T.ShapeGeometry, T.MeshBasicMaterial>;
}

interface SceneState {
  show: Screen | null;
  rise: number;
  lock: number;
  scr: number;
  low: number;
  vaultStep: number;
}

interface Options {
  canvas: HTMLCanvasElement;
  signal: AbortSignal;
  stop?: number;
  onReshape: (stop: number) => void;
}

const isModalOpen = () => document.body.classList.contains("modal-open");

/**
 * Photorealistic matte-black 3D PCB Motherboard:
 * - Pitch-black FR-4 fiberglass substrate with silkscreen markings, ENIG gold vias, parallel & meander traces
 * - Multi-part 3D hardware (QFP ICs with silver gull-wing pins, metallic capacitors, VRM heatsink fins, 3D PCIe x16 slot)
 * - Exact Technited Minds neon-blue "T" circuit inside the pitch-black silicon CPU die:
 *   starts completely disabled/unlit -> progressively powers up -> ignites & remains illuminated
 * - Hardware-authentic scroll motion: neon-blue data bus pulse fires into the PCIe x16 slot before each display deploys
 */
export async function startScene({ canvas, signal, stop, onReshape }: Options) {
  const $ = (id: string) => document.getElementById(id) as HTMLInputElement | null;
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const pics: Record<string, HTMLImageElement> = {};

  await Promise.all([
    ...STILLS.map(async (k) => {
      const img = new Image();
      img.src = `/media/${k}.jpg`;
      await img.decode();
      pics[k] = img;
    }),
    Promise.race([
      Promise.all([500, 600, 800].map((w) => document.fonts.load(`${w} 60px ${FONT}`))),
      new Promise((r) => setTimeout(r, 3500)),
    ]),
  ]);
  if (signal.aborted) return;

  /* ---------- stage ---------- */
  const shape = () => {
    const a = innerWidth / innerHeight;
    return a < 0.6 ? 0 : a < 0.85 ? 1 : 2;
  };
  const SHAPE = shape();
  const tall = SHAPE < 2;
  const GW = [76, 108, 128][SHAPE];
  const GH = tall ? 110 : 84;
  const SW = tall ? 40 : 52;
  const SH = 34;
  const Y0 = 17;
  const LEAN = 0.14;

  const ren = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  signal.addEventListener("abort", () => {
    ren.setAnimationLoop(null);
    ren.dispose();
    ren.forceContextLoss();
    document.body.classList.remove("ready");
  });
  ren.shadowMap.enabled = true;
  ren.shadowMap.type = T.PCFSoftShadowMap;
  ren.outputColorSpace = T.LinearSRGBColorSpace;

  const sc = new T.Scene();
  const FOV = tall ? 40 : 28;
  const cam = new T.PerspectiveCamera(FOV, 1, 4, 420);
  cam.up.set(0, 0, 1);
  const sky = (sc.background = new T.Color(0));

  /* Dark high-contrast studio reflection rig — keeps matte-black PCB genuinely black while making metallic pins/gold pop! */
  {
    const r = new T.Scene();
    const b = (w: number, h: number, x: number, y: number, z: number, i: number, c = "#fff") => {
      const m = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide }),
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      r.add(m);
    };
    r.background = new T.Color("#06080c");
    b(7, 3.5, -7, 8, 9, 4.6, "#dbeeff");
    b(1.2, 10, 12, 2, 6, 5.2, "#eef6ff");
    b(8, 1.5, 0, -10, 6, 1.2, "#a8c8f0");
    sc.environment = new T.PMREMGenerator(ren).fromScene(r, 0.02).texture;
  }

  /* Crisp raking rim light so 3D heatsink fins, capacitor caps, and IC gull-wing pins catch razor highlights */
  const sun = new T.DirectionalLight("#e6f0ff", 1.55);
  sun.position.set(-54, 58, 46);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0012;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -66, right: 66, top: 60, bottom: -60, near: 10, far: 200 });
  sc.add(sun);

  /* ---------- procedural matte-black PCB maps, multi-part 3D hardware & continuous electricity puzzle solver ---------- */
  const { pcbMap, detailMap, dieCX, dieCY, dieHalf, isReservedCell } = createPcbTextures(GW, GH, Y0);
  const { qfpGeo, capGeo, smdGeo, staticGroup, vrmGroup, enclaveGroup, cpuDieGroup, dieEdgeMat, enclaveUniforms } =
    createMotherboardHardware(GW, GH, Y0, dieCX, dieCY, dieHalf, isReservedCell);
  sc.add(staticGroup, vrmGroup, enclaveGroup, cpuDieGroup);

  const runner = createCircuitRunner(GW, GH, Y0, dieCX, dieCY, dieHalf);
  signal.addEventListener("abort", () => runner.dispose());

  /* ---------- physics-accurate PCB electromagnetic & circuit-atom pulse ring buffer ---------- */
  /* Each pulse propagates OUT across the 45°-routed copper traces & silicon atom lattice,
     then reflects cleanly BACK IN (transmission-line impedance reflection — zero watery wobble!) */
  const PULSE_COUNT = 6;
  const pulseData = Array.from({ length: PULSE_COUNT }, () => new T.Vector4(0, 0, 1, 0));
  const pulseDur = new Float32Array(PULSE_COUNT).fill(1.7);
  let pulseCursor = 0;

  const emitPulse = (x: number, y: number, strength = 1.0, duration = 1.7) => {
    if (calm) return;
    pulseData[pulseCursor].set(x, y, 0.001, strength);
    pulseDur[pulseCursor] = duration;
    pulseCursor = (pulseCursor + 1) % PULSE_COUNT;
  };

  /* ---------- reflection sampler ---------- */
  const cv = (w: number, h: number, f?: (x: Ctx, w: number, h: number) => void) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    f?.(c.getContext("2d")!, w, h);
    return c;
  };
  const tx = (c: HTMLCanvasElement, srgb = true) => {
    const t = new T.CanvasTexture(c);
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };

  const r1 = cv(128, 80);
  const r2 = cv(16, 10);
  const x1 = r1.getContext("2d")!;
  const x2 = r2.getContext("2d")!;
  const R1 = tx(r1);
  const R2 = tx(r2);
  [R1, R2].forEach((t) => {
    t.generateMipmaps = false;
    t.minFilter = T.LinearFilter;
  });

  const U = {
    uPulse: { value: pulseData },
    uPcb: { value: pcbMap },
    uDetail: { value: detailMap },
    uRunner: { value: runner.texture },
    uCircuit: { value: calm ? 1.0 : 0.0 },
    uComplete: { value: calm ? 1.0 : 0.0 },
    uSurge: { value: 0.0 },
    uBusPulse: { value: 0.0 },
    uScr: { value: 0 },
    uLock: { value: 0 },
    uT: { value: 0 },
    uDip: { value: 0 },
    uGlow: { value: new T.Vector3(0.06, 0.56, 1.0) },
    uG: { value: new T.Vector2(GW, GH) },
    uS: { value: new T.Vector2(SW, SH) },
    uR1: { value: R1 },
    uR2: { value: R2 },
    uDs: { value: new T.Vector2(46, 26) },
    uDz: { value: -40 },
    uDu: { value: new T.Vector3(0, Math.sin(LEAN), Math.cos(LEAN)) },
    uDn: { value: new T.Vector3(0, -Math.cos(LEAN), Math.sin(LEAN)) },
    uLum: { value: 0 },
    uBg: { value: new T.Vector3(0.0012, 0.0015, 0.0022) },
    uY0: { value: Y0 },
    uFar: { value: 0 },
  };

  /* ---------- LAYER A: DEEP PITCH-BLACK MATTE PCB SUBSTRATE (with real CPU Socket cutout!) ---------- */
  const buildPcbShader = (isDieTop: boolean) => (s: T.WebGLProgramParametersWithUniforms) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nuniform vec2 uG;varying vec3 vWorldP;varying vec2 vBoardXY;varying vec2 vPcbUv;")
      .replace(
        "#include <begin_vertex>",
        isDieTop
          ? `#include <begin_vertex>
vWorldP=(modelMatrix*vec4(transformed,1.)).xyz;
vBoardXY=position.xy+vec2(2.0,-4.5);
vPcbUv=vBoardXY/uG+.5;`
          : `#include <begin_vertex>
vWorldP=(modelMatrix*vec4(transformed,1.)).xyz;
vBoardXY=vWorldP.xy;
vPcbUv=uv;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform sampler2D uPcb,uDetail,uRunner;uniform float uCircuit,uComplete,uSurge,uBusPulse,uScr,uT,uDip,uLock;varying vec3 vWorldP;varying vec2 vBoardXY;varying vec2 vPcbUv;\n" +
          MIRROR +
          "\n" +
          EM_PULSES,
      )
      .replace(
        "#include <color_fragment>",
        `${isDieTop ? "" : "if(step(abs(vBoardXY.x-2.0),15.62)*step(abs(vBoardXY.y+4.5),15.62)>.5)discard;"}
 vec4 pcb=texture2D(uPcb,vPcbUv);
 vec4 det=texture2D(uDetail,vPcbUv);
 float tr=pcb.r;
 float silk=det.r;
 float gold=det.g;
 float weave=det.b;

 // True deep pitch-black FR-4 matte solder mask & even darker glossy silicon die inside CPU socket
 float inDie=${isDieTop ? "1.0" : "step(abs(vBoardXY.x-2.0),15.9)*step(abs(vBoardXY.y+4.5),15.9)"};
 vec3 fr4Black=vec3(.0045,.0052,.0065)+vec3(.003,.0035,.0042)*weave;
 vec3 siliconDie=vec3(.0018,.0024,.0038);
 vec3 base=mix(fr4Black,siliconDie,inDie);

 // Unpowered metallic copper trace (subtle dark etched metal before power turns on)
 vec3 unlitTrace=mix(vec3(.026,.032,.042),vec3(.018,.024,.036),inDie);
 base=mix(base,unlitTrace,tr*.85);

 // Authentic ENIG gold-plated pads, via rings & mounting-hole ground rings
 vec3 enigGold=vec3(.68,.50,.18);
 base=mix(base,enigGold,gold*.92);

 // Crisp real PCB white/silver silkscreen markings (U1, C14, R22, PCIe_X16)
 vec3 silkCol=vec3(.42,.44,.48);
 base=mix(base,silkCol,silk*.72*(1.-inDie));
 diffuseColor.rgb=base;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `float trR=texture2D(uPcb,vPcbUv).r;
 float gldR=texture2D(uDetail,vPcbUv).g;
 float inDieR=${isDieTop ? "1.0" : "step(abs(vBoardXY.x-2.0),15.9)*step(abs(vBoardXY.y+4.5),15.9)"};
 float roughnessFactor=mix(mix(.62,.20,inDieR),.24,max(trR,gldR));`,
      )
      .replace(
        "#include <metalnessmap_fragment>",
        `float trM=texture2D(uPcb,vPcbUv).r;
 float gldM=texture2D(uDetail,vPcbUv).g;
 float metalnessFactor=mix(.06,.86,max(trM*.7,gldM));`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `vec4 pcbE=texture2D(uPcb,vPcbUv);
 float trE=pcbE.r;
 float ord=pcbE.g;
 float reg=pcbE.b;
 float isT=smoothstep(.75,.95,reg);
 float isBus=smoothstep(.35,.65,reg)*(1.-isT);
 float L=1.-smoothstep(uLock-2.5,uLock,length(vBoardXY-vec2(0.,uY0)));L*=step(.01,uLock);

 // Starts 100% disabled/non-glowing at uCircuit = 0 -> progressively completes trace-by-trace!
 float litOn=smoothstep(ord-.022,ord+.022,uCircuit)*step(.005,uCircuit);
 float headSpark=exp(-abs(uCircuit-ord)*34.)*step(.01,uCircuit)*(1.-uComplete*.85);
 float packet=pow(max(0.,sin((ord*20.-uT*3.1)*3.14159)),10.)*uComplete;

 // Authentic Technited Minds Logo NEON BLUE color science (deep royal neon blue -> vivid electric cyan -> crisp core!)
 vec3 neonDeep=vec3(.00,.24,1.0);
 vec3 neonElectric=vec3(.02,.56,1.0);
 vec3 neonCore=vec3(.38,.86,1.0);
 vec3 tColor=mix(neonDeep,neonElectric,smoothstep(.15,.72,trE));
 tColor=mix(tColor,neonCore,smoothstep(.82,.99,trE)*uComplete);

 // Outer motherboard traces carry subtle neon-blue / section-tinted energy; central T glows like logo.png!
 vec3 outerColor=mix(neonElectric,uGlow,.55);
 vec3 traceCol=mix(outerColor,tColor,isT);

 // Radial completion surge expanding out from the central T chip once the entire circuit closes
 float distDie=length(vBoardXY-vec2(2.0,-4.5));
 float surgeRing=uSurge*exp(-abs(distDie-uSurge*46.)*.22)*1.9;

 // Scroll-triggered high-speed data-bus pulse racing from central T chip -> PCIe x16 connector!
 float busProgress=clamp((vBoardXY.y-(-4.5+16.0))/(uY0-(-4.5+16.0)),0.,1.);
 float busWave=isBus*exp(-abs(busProgress-uBusPulse)*11.)*step(.01,uBusPulse)*(1.-step(.99,uBusPulse))*2.6;

 float baseLum=mix(.14,.42,isBus);
 baseLum=mix(baseLum,1.75+uScr*.45,isT);
 float steady=(baseLum*(.55+.45*uComplete)+packet*mix(.25,.70,isT)+headSpark*2.4+surgeRing+busWave)*litOn;

 // Central T logo stays 100% intact and glowing on every stop (and rides rigidly atop the 3D lifting CPU die!)
 totalEmissiveRadiance+=traceCol*trE*steady;

 // Smooth soft neon-blue glow under the completed T on pitch-black silicon (zero hard circular boundary!)
 float dieRadial=exp(-distDie*.15)*smoothstep(15.5,3.5,distDie)*uComplete;
 totalEmissiveRadiance+=neonDeep*dieRadial*(.24+uScr*.18);

 // Illuminated indigo-cyan lip glow around the open CPU socket perimeter during Hardware Enclave transition
 ${
   isDieTop
     ? ""
     : `float rimDist=abs(max(abs(vBoardXY.x-2.0),abs(vBoardXY.y+4.5))-15.75);
 float socketRim=exp(-rimDist*1.05)*uScr;
 totalEmissiveRadiance+=mix(vec3(.24,.52,1.0),uGlow,.55)*socketRim*1.15;`
 }

 // Physics-accurate PCB circuit-atom EM waves: propagate OUT along 45-deg traces & atom lattice, then reflect BACK IN!
 vec2 em=emWave(vBoardXY)*(1.-L);
 vec3 pulseHue=mix(neonElectric,uGlow,.5)+vec3(.18,.26,.34);
 totalEmissiveRadiance+=pulseHue*em.x*trE*litOn*1.35;
 // Quantized silicon circuit-atom lattice dots shimmer crisply inside the outward+inward EM wavefront!
 float atomMask=(1.-isT*.82)*step(.01,uCircuit);
 totalEmissiveRadiance+=mix(neonCore,pulseHue,.45)*em.y*atomMask*.58;

 // Continuous single-line living electricity puzzle solver gliding across the PCB (independent of click/hover ripples!)
 ${
   isDieTop
     ? ""
     : `vec3 runE=texture2D(uRunner,vPcbUv).rgb;
 totalEmissiveRadiance+=runE*(1.95+trE*.75)*step(.05,uCircuit);`
 }

 // Glowing PCIe x16 gold-pin slot line lighting up right as each display deploys out of the connector!
 float slotGlow=exp(-pow((vBoardXY.y-uY0)/.9,2.))*smoothstep(uDs.x*.5+1.8,uDs.x*.5-.8,abs(vBoardXY.x))*uDip;
 totalEmissiveRadiance+=(mix(neonElectric,uGlow,.6)*1.5+vec3(.25))*slotGlow;

 // Real-time display reflections across the dark glossy silicon die & matte-black PCB
 if(uLum>.002){
   vec3 N=vec3(0.,0.,1.);
   vec3 V=normalize(cameraPosition-vWorldP);
   float f=uY0-vWorldP.y;
   vec3 C=vec3(clamp(vWorldP.x,-uDs.x*.4,uDs.x*.4),uY0,uDz+uDs.y*.6)-vWorldP;
   float dd=length(C);
   vec3 area=texture2D(uR2,clamp(vec2(vWorldP.x/uDs.x+.5,.4),.1,.9)).rgb*uLum;
   float face=max(dot(N,C/dd),0.);
   float areaLit=face*smoothstep(-.8,1.8,f)*uDs.x*uDs.y/(dd*dd*2.1+85.);
   totalEmissiveRadiance+=area*areaLit*(.10+trE*.28);
   float F=.08+.92*pow(1.-max(dot(N,V),0.),3.0);
   totalEmissiveRadiance+=mirror(vWorldP,N,V,.82)*F*mix(.38,.95,trE);
 }`,
      )
      .replace("#include <dithering_fragment>", "gl_FragColor.rgb=mix(gl_FragColor.rgb,uBg,haze(vBoardXY));");
  };

  const boardGeo = new T.PlaneGeometry(GW, GH, 1, 1);
  const boardMat = new T.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.52,
    metalness: 0.14,
    envMapIntensity: 0.65,
  });
  boardMat.customProgramCacheKey = () => "pcb-board-v2";
  boardMat.onBeforeCompile = buildPcbShader(false);

  const board = new T.Mesh(boardGeo, boardMat);
  board.receiveShadow = true;
  sc.add(board);

  /* Mount pixel-identical Silicon "T" Die surface directly atop the 3D movable cpuDieGroup! */
  const dieTopMat = new T.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.24,
    metalness: 0.2,
    envMapIntensity: 0.65,
  });
  dieTopMat.customProgramCacheKey = () => "pcb-die-top-v2";
  dieTopMat.onBeforeCompile = buildPcbShader(true);
  const dieTopMesh = new T.Mesh(new T.PlaneGeometry(dieHalf * 2 - 0.18, dieHalf * 2 - 0.18), dieTopMat);
  dieTopMesh.position.set(0, 0, 0.02);
  dieTopMesh.receiveShadow = true;
  cpuDieGroup.add(dieTopMesh);

  /* ---------- LAYER B: SHARED MULTI-PART HARDWARE SHADER (Dark Epoxy Body + Brushed Silver Metal Pins/Caps!) ---------- */
  const hwMat = new T.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.44,
    metalness: 0.25,
    envMapIntensity: 0.9,
  });
  hwMat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\n" + HW_VERT)
      .replace("#include <beginnormal_vertex>", "hw();vec3 objectNormal=kN;")
      .replace("#include <begin_vertex>", "vec3 transformed=kP;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vP,vN;varying vec2 vCell;varying float vPart,vLz,vJit,vAir,vOn;\n" +
          MIRROR +
          "\n" +
          EM_PULSES,
      )
      .replace(
        "#include <color_fragment>",
        `// Part 0: deep matte-black epoxy IC/capacitor body; Part 1: brushed silver-tin gull-wing pins & aluminum caps!
 vec3 epoxy=vec3(.018,.020,.025)*(.84+vJit*.36);
 vec3 silverPin=vec3(.56,.60,.66);
 diffuseColor.rgb=mix(epoxy,silverPin,step(.5,vPart));`,
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(.56,.22,step(.5,vPart));")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor=mix(.08,.92,step(.5,vPart));")
      .replace(
        "#include <emissivemap_fragment>",
        `vec3 N=normalize(vN),V=normalize(cameraPosition-vP);
 // Subtle under-chip solder-joint illumination strictly when an EM circuit-atom pulse sweeps beneath
 vec2 hwEm=emWave(vCell);
 float edgeBase=smoothstep(.30,.02,vLz)*(1.-vAir);
 totalEmissiveRadiance+=uGlow*(edgeBase*(hwEm.x*1.15+.025*vOn));
 if(uLum>.002){
   float f=uY0-vP.y;
   vec3 C=vec3(clamp(vP.x,-uDs.x*.4,uDs.x*.4),uY0,uDz+uDs.y*.6)-vP;
   float dd=length(C);
   vec3 area=texture2D(uR2,clamp(vec2(vP.x/uDs.x+.5,.4),.1,.9)).rgb*uLum;
   float face=max(dot(N,C/dd),0.);
   float lit=face*smoothstep(-.6,1.5,f+vAir*2.)*uDs.x*uDs.y/(dd*dd*2.2+90.);
   totalEmissiveRadiance+=area*lit*.18;
   float F=.12+.88*pow(1.-max(dot(N,V),0.),3.0);
   totalEmissiveRadiance+=mirror(vP,N,V,.9)*F*.55*step(.5,vPart);
 }`,
      )
      .replace("#include <dithering_fragment>", "gl_FragColor.rgb=mix(gl_FragColor.rgb,uBg,haze(vCell)*(1.-vAir));");
  };

  const hwDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  hwDepth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\n" + HW_VERT)
      .replace("#include <begin_vertex>", "hw();vec3 transformed=kP;");
  };

  [qfpGeo, capGeo, smdGeo].forEach((geo) => {
    const mesh = new T.Mesh(geo, hwMat);
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.customDepthMaterial = hwDepth;
    sc.add(mesh);
  });

  /* Enclave internal chamber illumination (lives deep inside the open CPU socket cavity!) */
  const lamp = new T.PointLight("#3e7aff", 0, 82, 1.6);
  lamp.position.set(dieCX, dieCY, -2.5);
  sc.add(lamp);

  /* Adrish rigid optical micro-louvered privacy shield (armored glass — zero liquid wobble!) */
  const glass = new T.Mesh(
    new T.PlaneGeometry(GW, GH),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      uniforms: U,
      vertexShader:
        "varying vec3 P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}",
      fragmentShader: `varying vec3 P;uniform float uLock,uT;${MIRROR}\n${EM_PULSES}
 void main(){
   float d=length(P.xy-vec2(0.,uY0)),m=smoothstep(uLock,uLock-1.2,d)*step(.01,uLock);
   if(m<.004)discard;
   vec3 N=vec3(0.,0.,1.),V=normalize(cameraPosition-P);
   float F=.06+.94*pow(1.-max(dot(N,V),0.),2.8);
   vec3 r=mirror(P,N,V,.18)*F*1.55;
   // Rigid polarized micro-louver optical privacy grid + crisp impact deflection rings
   float louver=smoothstep(.88,.98,abs(sin(P.x*7.5)))*.10+smoothstep(.92,.99,abs(sin(P.y*7.5)))*.05;
   vec2 shEm=emWave(P.xy);
   float e=exp(-abs(d-uLock+.6)*1.1);
   vec3 H=normalize(V+normalize(vec3(-.42,.62,.5)));
   float s=pow(max(dot(N,H),0.),200.);
   vec3 c=r+vec3(.74,.90,1.0)*(s*.55+shEm.y*.38)+uGlow*(e*1.35+louver*.35+shEm.x*.42+.008);
   float f=1.-haze(P.xy);
   gl_FragColor=vec4(c*m*f,m*f*(.11+F*.24+louver*.14));
 }`,
    }),
  );
  glass.position.z = 2.4;
  glass.renderOrder = 2;
  sc.add(glass);

  /* ---------- LAYER C: STANDING 3D PRODUCT SCREENS DEPLOYING OUT OF THE PHYSICAL PCIe x16 SLOT ---------- */
  const rrect = (w: number, h: number, r: number) => {
    const s = new T.Shape();
    const x = -w / 2;
    const y = 0;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
    s.lineTo(x + w, y + h - r);
    s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    s.lineTo(x + r, y + h);
    s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
    s.lineTo(x, y + r);
    s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
    return s;
  };
  const metal = new T.MeshStandardMaterial({
    color: "#14161b",
    metalness: 0.86,
    roughness: 0.3,
    envMapIntensity: 1.1,
  });
  const slab = (
    grp: T.Group,
    w: number,
    h: number,
    r: number,
    map: T.Texture,
    crop = [0, 0, 1, 1],
    bz = 0.42,
    x = 0,
  ) => {
    const body = new T.Mesh(
      new T.ExtrudeGeometry(rrect(w + bz * 2, h + bz * 2, r + bz), {
        depth: 0.7,
        bevelEnabled: true,
        bevelSize: 0.12,
        bevelThickness: 0.12,
        bevelSegments: 2,
        curveSegments: 10,
      }),
      metal,
    );
    body.position.set(x, -bz, -0.95);
    body.castShadow = true;
    const g = new T.ShapeGeometry(rrect(w, h, r), 10);
    const p = g.attributes.position;
    const u = g.attributes.uv;
    for (let i = 0; i < p.count; i++)
      u.setXY(i, crop[0] + (p.getX(i) / w + 0.5) * crop[2], crop[1] + (p.getY(i) / h) * crop[3]);
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ map, toneMapped: false }));
    m.position.set(x, 0, -0.1);
    grp.add(body, m);
    return m;
  };
  const stillTex = (k: string) => {
    const t = new T.Texture(pics[k]);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  };
  const FULL = [0, 0, 1, 1];
  const makeScreen = (
    w: number,
    dim: Point,
    src: Screen["src"],
    tint: number[],
    gain: number,
    crop = FULL,
  ): Screen => {
    const W = tall ? 44 : w;
    const g = new T.Group();
    g.rotation.x = Math.PI / 2 - LEAN;
    g.visible = false;
    sc.add(g);
    return { g, W, H: (W * dim[1] * crop[3]) / (dim[0] * crop[2]), src, crop, dim, tint, gain };
  };
  const imageScreen = (key: string, w: number, dim: Point, tint: number[], gain: number, phoneCrop = FULL) => {
    const s = makeScreen(w, dim, () => pics[key], tint, gain, tall ? phoneCrop : FULL);
    s.mesh = slab(s.g, s.W, s.H, 1, stillTex(key), s.crop);
    return s;
  };

  /* Flagship screens */
  const CALIBRE = imageScreen("calibre", 45, [1440, 900], [82, 168, 255], 1.8);

  const adrishWorkTex = stillTex("adrish");
  const adrishSplitTex = stillTex("adrish-split");
  let adrishShowingSplit = false;
  const ADRISH = makeScreen(
    46,
    [1600, 960],
    () => (adrishShowingSplit ? pics["adrish-split"] : pics["adrish"]),
    [74, 162, 255],
    1.9,
    tall ? [0.03, 0, 0.94, 1] : FULL,
  );
  ADRISH.mesh = slab(ADRISH.g, ADRISH.W, ADRISH.H, 1, adrishWorkTex, ADRISH.crop);

  const vaultCv = cv(1120, 780);
  const vaultCtx = vaultCv.getContext("2d")!;
  drawCardVault(vaultCtx, 1120, 780, 0);
  const vaultTex = tx(vaultCv);
  const VAULT = makeScreen(41, [1120, 780], () => vaultCv, [185, 165, 225], 1.7);
  VAULT.mesh = slab(VAULT.g, VAULT.W, VAULT.H, 1.1, vaultTex);

  const audioCv = cv(960, 600);
  const audioCtx = audioCv.getContext("2d")!;
  drawAudioAmigos(audioCtx, 960, 600, 0);
  const audioTex = tx(audioCv);
  const AUDIO = makeScreen(43, [960, 600], () => audioCv, [220, 190, 145], 1.65);
  AUDIO.mesh = slab(AUDIO.g, AUDIO.W, AUDIO.H, 1, audioTex);

  /* More work bespoke screens */
  const HORBY = imageScreen("horby", 42, [1440, 810], [110, 200, 185], 1.55);

  const promptCv = cv(1120, 700);
  drawPromptOptimizer(promptCv.getContext("2d")!, 1120, 700);
  const PROMPT = makeScreen(41, [1120, 700], () => promptCv, [220, 190, 145], 1.5);
  PROMPT.mesh = slab(PROMPT.g, PROMPT.W, PROMPT.H, 1, tx(promptCv));

  const WIFICAM = imageScreen("wificam", 38, [1080, 900], [180, 185, 195], 1.5);

  const waterCv = cv(1120, 700);
  drawWaterBud(waterCv.getContext("2d")!, 1120, 700);
  const WATERBUD = makeScreen(41, [1120, 700], () => waterCv, [94, 220, 200], 1.6);
  WATERBUD.mesh = slab(WATERBUD.g, WATERBUD.W, WATERBUD.H, 1, tx(waterCv));

  const hasdeoCv = cv(1120, 700);
  drawHasdeo(hasdeoCv.getContext("2d")!, 1120, 700);
  const HASDEO = makeScreen(41, [1120, 700], () => hasdeoCv, [180, 210, 150], 1.5);
  HASDEO.mesh = slab(HASDEO.g, HASDEO.W, HASDEO.H, 1, tx(hasdeoCv));

  const founderCv = cv(1120, 700);
  drawFounderDossier(founderCv.getContext("2d")!, 1120, 700);
  const FOUNDER = makeScreen(42, [1120, 700], () => founderCv, [228, 197, 150], 1.6);
  FOUNDER.mesh = slab(FOUNDER.g, FOUNDER.W, FOUNDER.H, 1, tx(founderCv));

  /* Contact Hardware Status OLED Module (deploys cleanly from PCIe x16 behind the untouched glowing "T" CPU chip!) */
  const contactCv = cv(1120, 580);
  const contactCtx = contactCv.getContext("2d")!;
  drawContactOled(contactCtx, 1120, 580, 0);
  const contactTex = tx(contactCv);
  const CONTACT = makeScreen(39, [1120, 580], () => contactCv, [56, 175, 255], 1.45);
  CONTACT.mesh = slab(CONTACT.g, CONTACT.W, CONTACT.H, 0.9, contactTex);

  const soak = (s: Screen) => {
    const i = s.src();
    const w = i instanceof HTMLImageElement ? i.naturalWidth || s.dim[0] : i.width;
    const h = i instanceof HTMLImageElement ? i.naturalHeight || s.dim[1] : i.height;
    const c = s.crop;
    x1.globalCompositeOperation = x2.globalCompositeOperation = "source-over";
    x1.drawImage(i, c[0] * w, (1 - c[1] - c[3]) * h, c[2] * w, c[3] * h, 0, 0, 128, 80);
    x2.drawImage(r1, 0, 0, 16, 10);
    x2.globalCompositeOperation = "lighter";
    x2.fillStyle = `rgba(${s.tint},.14)`;
    x2.fillRect(0, 0, 16, 10);
    R1.needsUpdate = R2.needsUpdate = true;
  };

  /* Soft atmospheric halo behind standing screen */
  const halo = new T.Mesh(
    new T.PlaneGeometry(150, 90),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { uR2: U.uR2, l: U.uLum, d: U.uDs },
      vertexShader:
        "varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 v;uniform sampler2D uR2;uniform float l;uniform vec2 d;void main(){vec2 q=max(abs(v)-d*.42,0.);float f=exp(-length(q)*.10)*smoothstep(1.,.5,length(v/vec2(75.,45.)));vec2 b=clamp(v/d*.55+.5,.22,.78);vec3 c=vec3(0.);for(int i=0;i<10;i++){float a=float(i)*2.39996,q=sqrt((float(i)+.5)/10.)*.46;c+=texture2D(uR2,clamp(b+vec2(cos(a),sin(a))*q,.04,.96)).rgb;}gl_FragColor=vec4(c/10.*f*l*.35,1.);}",
    }),
  );
  halo.rotation.x = Math.PI / 2 - LEAN;
  sc.add(halo);

  /* ---------- post-processing lens (calibrated for rich neon-blue logo bloom on pitch-black PCB) ---------- */
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 2 });
  const comp = new EffectComposer(ren, rt);
  comp.addPass(new RenderPass(sc, cam));
  const bloom = new UnrealBloomPass(new T.Vector2(256, 256), 0.48, 0.78, 0.65);
  comp.addPass(bloom);
  const lens = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      r: { value: new T.Vector2() },
      f: { value: 0 },
      lo: { value: 0 },
      t: { value: 0 },
      gp: { value: new T.Vector2(0.5, 0.5) },
      ga: { value: 0 },
    },
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse;uniform vec2 r,gp;uniform float f,lo,t,ga;
 float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
 vec3 tm(vec3 c){float p=max(c.r,max(c.g,c.b));const float s=.82;if(p<s)return c;float n=1.-(1.-s)*(1.-s)/(p+1.-2.*s);c*=n/p;return mix(c,vec3(n),1.-1./(.15*(p-n)+1.));}
 void main(){float b=f*mix(smoothstep(.24,.76,abs(v.y-.5)),.68*smoothstep(.22,-.06,v.y),lo);vec3 c=vec3(0.);if(b>.003){float w=0.;for(int i=0;i<10;i++){float a=float(i)*2.39996,q=sqrt((float(i)+.5)/10.);vec2 o=vec2(cos(a),sin(a))*q*b*vec2(r.y/r.x,1.)*.011;vec3 s=texture2D(tDiffuse,v+o).rgb;float k=1.+dot(s,vec3(.5));c+=s*k;w+=k;}c/=w;}else c=texture2D(tDiffuse,v).rgb;
 if(ga>.01){vec3 g=vec3(0.);float k=1.,j=h(v*r+t);for(int i=0;i<16;i++){vec2 u=mix(v,gp,(float(i)+j)/16.*.8);vec3 s=texture2D(tDiffuse,u).rgb;g+=max(s-vec3(.22),0.)*k;k*=.94;}c+=g/16.*ga*.85;}
 vec2 d=(v-.5)*vec2(1.,.85);c*=1.-dot(d,d)*mix(1.18,.78,lo);c=tm(c);c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(v*r+t)-.5)*.010;gl_FragColor=vec4(c,1.);}`,
  });
  comp.addPass(lens);

  /* ---------- scroll engine ---------- */
  const secs = [...document.querySelectorAll("main > section")];
  const pins = secs.map((s) => s.firstElementChild as HTMLElement);
  let vw = 1;
  let vh = 1;
  let dpr = 1;
  let leg = 1;

  const size = () => {
    vw = innerWidth;
    vh = canvas.clientHeight || innerHeight;
    ren.setPixelRatio(dpr);
    ren.setSize(vw, vh, false);
    comp.setPixelRatio(dpr);
    comp.setSize(vw, vh);
    bloom.setSize((vw * dpr) / 2, (vh * dpr) / 2);
    lens.uniforms.r.value.set(vw * dpr, vh * dpr);
    cam.aspect = vw / vh;
    cam.updateProjectionMatrix();
    const mainEl = document.querySelector("main") as HTMLElement | null;
    leg = ((mainEl?.offsetHeight || innerHeight * 7.4) * 80) / 740;
  };

  const HOLD = 260;
  let play = 0;
  let at_ = 0;
  let goal: number | null = null;
  let dir = 1;
  let lead = 0;
  let push_ = 0;
  let back_ = 0;
  let next_ = 0;
  let arrived = -HOLD;
  let flungAt = -1e9;
  let wheelAt = -1e9;
  let wheelPx = 0;
  let fresh = true;
  let ramp = 0;
  let touching = false;
  let lastY = 0;
  let lastIn = 0;
  let spd = 0;
  let peak = 0;
  let dipTo = 0;

  /* Data-bus electrical charge pulse fired from CPU -> PCIe x16 slot on every scroll transition */
  let busPulseT = 0;
  const fireBusPulse = () => {
    busPulseT = 0.001;
  };

  const maxY = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const here = () => clamp(scrollY, 0, maxY());

  const toStop = (k: number) => {
    const target = clamp(k, 0, LAST_STOP);
    if (target !== (goal ?? at_)) fireBusPulse();
    if (Math.abs(target - play) > 2) {
      play = target > play ? target - 1.15 : target + 1.15;
    }
    goal = target;
    dir = Math.sign(target - play) || 1;
    lead = push_ = back_ = next_ = 0;
    ramp = 1;
    fresh = false;
    scrollTo(0, target * leg);
    lastY = here();
  };

  const set = (s: number) => {
    goal = at_ + s;
    dir = s;
    lead = Math.min(1.2, Math.abs(push_));
    push_ = back_ = next_ = 0;
    ramp = 0;
    fresh = false;
    fireBusPulse();
  };

  const input = (n: number) => {
    if (n - lastIn > 120) {
      fresh = true;
      spd = peak = dipTo = 0;
    }
    lastIn = n;
  };

  const steer = (n: number, dt: number, start: boolean) => {
    if (isModalOpen()) {
      wheelPx = 0;
      lastY = here();
      return;
    }
    const y = here();
    const wheeled = n - wheelAt < 220;
    const turned = wheelPx * Math.min(1, dt * 20);
    wheelPx -= turned;
    const d = (wheeled ? turned : y - lastY) / leg;
    lastY = y;
    if (start) {
      at_ = play = stop ?? clamp(Math.round(y / leg), 0, LAST_STOP);
      lastY = y;
      return;
    }
    if (Math.abs(d) > 1.5 && !wheeled && n - flungAt > 4000) return toStop(clamp(Math.round(y / leg), 0, LAST_STOP));
    if (d && !wheeled) input(n);
    spd += (Math.abs(d) / Math.max(dt, 0.004) - spd) * Math.min(1, dt * 20);
    if (spd >= peak) peak = dipTo = spd;
    else dipTo = Math.min(dipTo, spd);
    if (dipTo < peak * 0.6 && spd > dipTo * 1.5 + 0.35) {
      fresh = true;
      peak = dipTo = spd;
    }
    const idle = n - lastIn;
    if (goal === null) {
      if (push_ * d < 0) push_ = 0;
      const s = Math.sign(push_ || d);
      const held = s === dir && n - arrived < HOLD;
      if (fresh || (!held && spd > peak * 0.6)) push_ += d;
      if (!held) {
        if (
          Math.abs(push_ + (wheeled && fresh ? wheelPx / leg : 0)) > (fresh ? 0.025 : 0.75) &&
          at_ + s >= 0 &&
          at_ + s <= LAST_STOP
        )
          set(s);
        else if (idle > 140) push_ = 0;
      }
    } else if (d) {
      if (d * dir < 0) {
        back_ += Math.abs(d);
        if (back_ > 0.03) {
          dir = -dir;
          goal = dir > 0 ? Math.ceil(play) : Math.floor(play);
          lead = back_;
          back_ = next_ = ramp = 0;
          fresh = false;
          fireBusPulse();
        }
      } else {
        back_ = 0;
        lead = Math.min(1.2, lead + Math.abs(d));
        if (fresh) next_ += Math.abs(d);
      }
    }
    if (goal !== null) {
      if (calm) play = goal;
      const left = Math.abs(goal - play);
      const s = LEG[clamp(dir > 0 ? Math.floor(play) : Math.ceil(play) - 1, 0, LAST_STOP - 1)][0];
      const far = left > 1 ? 2.2 : 1;
      ramp = touching && idle < 360 ? 0 : Math.min(1, ramp + dt * 6);
      const step = Math.max(((ramp * dt) / s) * far, Math.min(((dt * 2.1) / s) * far, lead * (1 - Math.exp(-16 * dt))));
      lead = Math.max(0, lead - step);
      if (step >= left) {
        play = at_ = goal;
        goal = null;
        arrived = n;
        push_ = dir * next_;
        lead = next_ = 0;
      } else play += dir * step;
    }
    if (!touching && idle > 140) {
      const Y = Math.min((goal ?? at_) * leg, maxY());
      if (Math.abs(y - Y) > 1.5) {
        scrollTo(0, Y);
        lastY = here();
      }
    }
  };

  addEventListener(
    "wheel",
    (e) => {
      if (isModalOpen() || e.ctrlKey || !e.deltaY) return;
      const n = performance.now();
      if (n - wheelAt > 220) wheelPx = 0;
      input(n);
      wheelAt = n;
      wheelPx += e.deltaY * [1, 33, innerHeight][e.deltaMode];
    },
    { passive: true, signal },
  );
  addEventListener(
    "touchmove",
    () => {
      if (isModalOpen()) return;
      flungAt = performance.now();
    },
    { passive: true, signal },
  );
  addEventListener(
    "touchstart",
    () => {
      if (isModalOpen()) return;
      touching = true;
      fresh = true;
    },
    { passive: true, signal },
  );
  (["touchend", "touchcancel"] as const).forEach((t) =>
    addEventListener(
      t,
      (e) => {
        touching = e.touches.length > 0;
      },
      { passive: true, signal },
    ),
  );
  addEventListener(
    "keydown",
    (e) => {
      if (isModalOpen()) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        toStop((goal ?? at_) + 1);
        return;
      }
      if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        toStop((goal ?? at_) - 1);
        return;
      }
      const k =
        e.key === "End" || (e.metaKey && e.key === "ArrowDown")
          ? LAST_STOP
          : e.key === "Home" || (e.metaKey && e.key === "ArrowUp")
            ? 0
            : -1;
      if (k >= 0) {
        e.preventDefault();
        toStop(k);
      }
    },
    { signal },
  );

  /* ---------- More work screens & story ---------- */
  const MORE_SCREENS: Record<MoreScreenKey, Screen> = {
    horby: HORBY,
    prompt: PROMPT,
    wificam: WIFICAM,
    waterbud: WATERBUD,
    hasdeo: HASDEO,
    founder: FOUNDER,
  };
  const REST = more.items.map((w) => ({ show: MORE_SCREENS[w.screen] }));

  let pick = 0;
  let vaultHand = 0;
  let touches = 0;

  const story = (T_: number): SceneState => {
    const i = Math.min(6, Math.floor(T_));
    const p = T_ - i;
    const s: SceneState = {
      show: null,
      rise: 0,
      lock: 0,
      scr: 0,
      low: 1,
      vaultStep: 0,
    };

    if (i === 0) {
      s.low = ss(0.2, 0.82, p);
      s.show = CALIBRE;
      s.rise = ss(0.32, 0.78, p);
    } else if (i === 1) {
      s.show = CALIBRE;
      s.rise = 1 - ss(0.88, 1, p);
    } else if (i === 2) {
      s.show = ADRISH;
      s.rise = ss(0.04, 0.18, p) * (1 - ss(0.9, 1, p));
      s.lock = ss(0.26, 0.46, p) * (1 - ss(0.82, 0.9, p));
      s.scr = ss(0.88, 1, p);
    } else if (i === 3) {
      s.show = VAULT;
      s.rise = ss(0.08, 0.2, p) * (1 - ss(0.9, 1, p));
      s.scr = 1 - ss(0.03, 0.16, p);
      const autoStep = p < 0.35 ? 0 : p < 0.56 ? 1 : 2;
      s.vaultStep = Math.max(vaultHand, autoStep);
    } else if (i === 4) {
      s.show = AUDIO;
      s.rise = ss(0.04, 0.18, p) * (1 - ss(0.88, 1, p));
    } else if (i === 5) {
      if (p < 0.86) {
        s.show = REST[pick].show;
        s.rise = ss(0.02, 0.14, p) * (1 - ss(0.74, 0.85, p));
      } else {
        s.show = CONTACT;
        s.rise = ss(0.86, 1.0, p);
      }
      s.low = 1 - ss(0.76, 1, p);
    } else {
      s.low = 0;
      s.show = CONTACT;
      s.rise = 1;
    }
    return s;
  };

  /* ---------- pointer & click interactions ---------- */
  const rayc = new T.Raycaster();
  const plane = new T.Plane(new T.Vector3(0, 0, 1), -0.2);
  const v3 = new T.Vector3();
  const nd = new T.Vector2();
  const ptr = { x: 0, y: 0, on: false, moved: false };

  let now_: Screen | null = null;
  let riseNow = 0;
  let lastCell: Point | null = null;
  let sec = 0;
  let cur = 0;
  let lockNow = 0;

  let circuitAge = calm ? 4.0 : 0.0;
  let surgeTimer = 0.0;
  let surgeFired = calm;

  const aim = (x: number, y: number) => {
    nd.set((x / vw) * 2 - 1, 1 - (y / vh) * 2);
    rayc.setFromCamera(nd, cam);
  };
  const onShow = (x: number, y: number) => {
    if (!now_ || riseNow < 0.5) return null;
    aim(x, y);
    const h = rayc.intersectObjects(now_.g.children, false)[0];
    return h ? now_.g.worldToLocal(h.point.clone()) : null;
  };
  const at = (x: number, y: number): Point | null => {
    aim(x, y);
    return rayc.ray.intersectPlane(plane, v3) ? [v3.x, v3.y] : null;
  };
  const locked = () => lockNow > 0.6;

  addEventListener(
    "pointermove",
    (e) => {
      if (isModalOpen()) return;
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.on = e.pointerType === "mouse";
      ptr.moved = true;
    },
    { passive: true, signal },
  );

  const free = (e: Event) => !(e.target as Element).closest("a,button,input,textarea,[role='dialog']");

  addEventListener(
    "pointerdown",
    (e) => {
      if (isModalOpen() || !free(e)) return;
      const s = onShow(e.clientX, e.clientY);
      const c = s ? [s.x, Y0 - 2.2] : at(e.clientX, e.clientY);
      if (!c) return;
      emitPulse(c[0], c[1], locked() ? 1.25 : 1.15, locked() ? 1.15 : 1.75);
      if (sec === 0 && !s && Math.abs(c[0] - dieCX) < dieHalf && Math.abs(c[1] - dieCY) < dieHalf) {
        circuitAge = 0;
        surgeFired = false;
        surgeTimer = 0;
      }
    },
    { signal },
  );

  addEventListener(
    "click",
    (e) => {
      if (isModalOpen() || !e.detail || !free(e)) return;
      if (locked()) {
        touches++;
      } else if (sec === 3 && onShow(e.clientX, e.clientY)) {
        const curStep = story(cur).vaultStep;
        vaultHand = curStep >= 2 ? 0 : curStep + 1;
        emitPulse(0, Y0 - 2.5, 1.2, 1.6);
      }
    },
    { signal },
  );

  addEventListener(
    "keydown",
    (e) => {
      if (isModalOpen() || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (locked() && e.key.length === 1 && e.key !== " ") {
        touches++;
        emitPulse((Math.random() - 0.5) * 32, Math.random() * 16 - 4, 1.15, 1.05);
      }
    },
    { signal },
  );

  const touch = !matchMedia("(hover:hover)").matches;
  const hint = () => {
    const say = $("say");
    if (!say) return;
    let h = "";
    if (sec === 0) {
      h = cur > 0.35 ? "" : hints.hero;
    } else if (sec === 2) {
      h = locked() ? (touches ? hints.stopped(touches) : touch ? hints.lockedTouch : hints.locked) : "";
    } else if (sec === 3 && riseNow > 0.5) {
      const st = story(cur).vaultStep;
      h =
        st === 0
          ? touch
            ? hints.vaultUnlockTouch
            : hints.vaultUnlock
          : st === 1
            ? touch
              ? hints.vaultFlipTouch
              : hints.vaultFlip
            : "";
    }
    if (say.innerHTML !== h) say.innerHTML = h;
  };

  const rows = document.querySelectorAll("#list [data-i]");
  const choose = (i: number) => {
    if (pick === i) return;
    pick = i;
    rows.forEach((b, k) => b.classList.toggle("on", k === i));
    fireBusPulse();
    emitPulse(0, Y0 - 2.0, 1.05, 1.5);
  };
  rows.forEach((b, k) => b.classList.toggle("on", !k));
  const listEl = $("list");
  if (listEl) {
    ["pointerover", "focusin"].forEach((n) =>
      listEl.addEventListener(
        n,
        (e) => {
          const b = (e.target as Element).closest<HTMLElement>("[data-i]");
          if (b) choose(+b.dataset.i!);
        },
        { signal },
      ),
    );
    listEl.addEventListener(
      "click",
      (e) => {
        const b = (e.target as Element).closest<HTMLElement>("button[data-i], a[data-i]");
        if (b) choose(+b.dataset.i!);
      },
      { signal },
    );
  }

  const go = (i: number) => toStop(DOORS[i]);
  $("home")?.addEventListener(
    "click",
    (e) => {
      e.preventDefault();
      go(0);
    },
    { signal },
  );
  const jump = document.querySelectorAll<HTMLElement>("#jump button");
  jump.forEach((b) => b.addEventListener("click", () => go(+b.dataset.j!), { signal }));
  document.body.classList.add("live");

  /* ---------- frame loop ---------- */
  /* Contact (TOP.end) frames BOTH the untouched glowing neon-blue "T" CPU chip in the foreground
     AND the sleek Contact Hardware OLED module deploying behind it from the PCIe x16 slot! */
  const TOP = tall
    ? { hero: [1, -10, 0, 102, -4, 52], end: [0, 3, 2, 142, 0, 34] }
    : { hero: [0, -7, 0, 104, -10, 48], end: [-11.5, 4.8, 3.8, 114, -5, 30] };
  const LOW = (s: Screen | null): View => {
    const H = s ? s.H : 26;
    return tall
      ? [0, Y0, H / 2 - 22.5, 154, 0, 24]
      : s === HORBY || s === PROMPT || s === WIFICAM || s === WATERBUD || s === HASDEO || s === FOUNDER
        ? [-13.5, Y0, 8.2, 114, -2, 19]
        : s === CALIBRE
          ? [-10, Y0, 8.4, 106, -4, 19]
          : s === ADRISH
            ? [-9.5, Y0, 8.4, 106, 4, 19]
            : s === VAULT
              ? [-11, Y0, 8.6, 107, -4, 20]
              : [-10.5, Y0, 8.4, 105, 4, 19];
  };

  let first = true;
  let last = performance.now();
  let slow = 0;
  let frames = 0;
  const sway = [0, 0];
  let lowNow = 0;
  let scrNow = 0;
  let calibreTimer = 0;
  let audioTimer = 0;
  let camNow: View | null = null;
  let lastRise = 0;
  let soaked = 0;
  let audioDrawAcc = 0;
  let contactDrawAcc = 0;
  let lastHoverPulse = -1e9;
  let voice = 0;
  let lastVaultStep = -1;
  let wasLocked = false;
  let wasEnclaveOpen = false;

  /* Cohesive Technited Minds neon-blue / sapphire / electric-indigo palette (ZERO green waves!) */
  const GLOW: Record<number, [number, number, number]> = {
    0: [0.04, 0.56, 1.0], // Hero: authentic neon blue matching logo.png
    1: [0.06, 0.62, 1.0], // Calibre: crisp electric blue
    2: [0.08, 0.56, 1.0], // Adrish: stealth sapphire blue
    3: [0.28, 0.48, 1.0], // CardVault: deep encrypted indigo-blue
    4: [0.16, 0.6, 1.0], // Audio Amigos: electric studio blue
    5: [0.08, 0.6, 1.0], // More work: PCB neon blue
    6: [0.04, 0.58, 1.0], // Contact: authentic neon blue
  };
  const glowNow: [number, number, number] = [0.04, 0.56, 1.0];

  const flag = (id: string, on: boolean) => $(id)?.setAttribute("aria-hidden", on ? "false" : "true");
  const ease = (a: number, b: number, k: number) => a + (b - a) * k;

  const cadence = () =>
    new Promise<number>((r) => {
      const a: number[] = [];
      let l = 0;
      const k = (n: number) => {
        if (l) a.push(n - l);
        l = n;
        if (a.length < 9) requestAnimationFrame(k);
        else r(a.sort((x, y) => x - y)[4] / 1000);
      };
      requestAnimationFrame(k);
    });
  let beat = 1 / 60;
  let seen = -1e9;

  function frame(n: number) {
    const dt = Math.min(0.05, (n - last) / 1000);
    last = n;
    const K = (v: number) => (first || calm ? 1 : 1 - Math.exp(-v * dt));

    /* Progressive circuit ignition: 0.0..0.3s totally disabled -> 0.3..2.7s circuit builds -> 2.7s+ neon-blue T glows! */
    if (!calm) {
      circuitAge += dt;
      const prog = ss(0.3, 2.7, circuitAge);
      U.uCircuit.value = prog;
      U.uComplete.value = ss(2.55, 3.05, circuitAge);
      if (prog >= 0.995 && !surgeFired) {
        surgeFired = true;
        surgeTimer = 0.001;
        emitPulse(dieCX, dieCY, 1.35, 2.0);
      }
      if (surgeTimer > 0 && surgeTimer < 1.3) {
        surgeTimer += dt;
        U.uSurge.value = surgeTimer / 1.3;
      } else {
        U.uSurge.value = 0;
      }
    } else {
      U.uCircuit.value = 1;
      U.uComplete.value = 1;
      U.uSurge.value = 0;
    }

    /* High-speed PCIe data-bus charge pulse when scrolling between hardware stops */
    if (busPulseT > 0 && busPulseT < 0.72) {
      busPulseT += dt;
      U.uBusPulse.value = clamp(busPulseT / 0.72, 0, 1);
    } else {
      busPulseT = 0;
      U.uBusPulse.value = 0;
    }

    steer(n, dt, first);
    cur = point(play);
    const s = story(cur);
    const u = U;
    const i = Math.min(6, Math.floor(cur));
    const p = cur - i;

    s.low = lowNow = ease(lowNow, s.low, K(12));
    scrNow = ease(scrNow, s.scr, K(10));
    if (!s.scr && scrNow < 0.002) scrNow = 0;
    s.scr = scrNow;

    calibreTimer = i === 1 ? calibreTimer + dt : 0;
    audioTimer = i === 4 ? audioTimer + dt : 0;

    if (i !== sec || first) {
      sec = i;
      if (i !== 3) vaultHand = 0;
      if (i !== 2) touches = 0;
      jump.forEach((b) => b.setAttribute("aria-current", String(+b.dataset.j! === i)));
      if (!first && i >= 1 && i <= 6) {
        fireBusPulse();
        emitPulse(i === 6 ? dieCX : 0, i === 6 ? dieCY : Y0 - 1.8, 1.15, 1.8);
      }
    }
    hint();

    pins.forEach((e, k) => {
      const L = secs.length - 1;
      const r =
        k !== i
          ? 0
          : k === L
            ? 1
            : (k ? ss(0.03, 0.13, p) : 1) * (1 - (k ? ss(0.86, 0.95, p) : ss(0.24, 0.46, p)));
      e.style.opacity = String(r);
      e.style.visibility = r < 0.02 ? "hidden" : "visible";
    });

    /* Precision motorized deployment out of the physical 3D PCIe x16 connector (rigid & weighted — no water bobbing!) */
    const want = s.show;
    if (now_ !== want) {
      riseNow = ease(riseNow, 0, K(10));
      if (riseNow < 0.03 || !now_) {
        if (now_) now_.g.visible = false;
        now_ = want;
        riseNow = 0;
        if (now_) {
          now_.g.visible = true;
          soak(now_);
        }
      }
    } else {
      riseNow = ease(riseNow, s.rise, K(9));
    }

    lockNow = ease(lockNow, s.lock, K(9));
    if (s.lock === 0 && lockNow < 0.004) lockNow = 0;

    const isNowLocked = lockNow > 0.35;
    if (isNowLocked !== wasLocked) {
      wasLocked = isNowLocked;
      if (ADRISH.mesh) {
        adrishShowingSplit = isNowLocked;
        ADRISH.mesh.material.map = isNowLocked ? adrishSplitTex : adrishWorkTex;
        ADRISH.mesh.material.needsUpdate = true;
        if (now_ === ADRISH) soak(ADRISH);
      }
    }

    const dr = riseNow - lastRise;
    const crossedRise = lastRise <= 0.14 && riseNow > 0.14;
    lastRise = riseNow;

    if (now_) {
      const H = now_.H;
      const w = now_.W;
      if (crossedRise && dr > 0 && !calm) {
        emitPulse(0, Y0 - 1.4, 0.95, 1.65);
      }

      // Smooth precision rise straight out of the physical PCIe x16 connector slot (z = 1.15 rests cleanly in the slot!)
      const easedRise = riseNow * riseNow * (3 - 2 * riseNow);
      now_.g.position.set(0, Y0, 1.15 - (1 - easedRise) * (H + 4.5));
      now_.g.rotation.set(Math.PI / 2 - LEAN, 0, 0);

      u.uDs.value.set(w, H);
      u.uDz.value = now_.g.position.z;
      halo.position.set(0, Y0 + 2.4 + (Math.sin(LEAN) * H) / 2, now_.g.position.z + (Math.cos(LEAN) * H) / 2);

      if (now_ === AUDIO && goal === null && !calm && (audioDrawAcc += dt) > 0.12) {
        audioDrawAcc = 0;
        drawAudioAmigos(audioCtx, 960, 600, n * 0.001);
        audioTex.needsUpdate = true;
      }
      if (now_ === CONTACT && goal === null && !calm && (contactDrawAcc += dt) > 0.1) {
        contactDrawAcc = 0;
        drawContactOled(contactCtx, 1120, 580, n * 0.001);
        contactTex.needsUpdate = true;
      }
      if ((now_ === AUDIO || now_ === CONTACT) && goal === null && (soaked += dt) > 0.22) {
        soaked = 0;
        soak(now_);
      }
    }

    if (cur > 2.9 && cur < 4.1 && s.vaultStep !== lastVaultStep) {
      lastVaultStep = s.vaultStep;
      drawCardVault(vaultCtx, 1120, 780, s.vaultStep);
      vaultTex.needsUpdate = true;
      if (now_ === VAULT) soak(VAULT);
      if (s.vaultStep > 0) emitPulse(0, Y0 - 2.5, 1.15, 1.6);
    }

    halo.visible = !!now_ && riseNow > 0.01;
    u.uLum.value = now_ ? riseNow * now_.gain : 0;
    u.uDip.value = now_ ? ss(0.05, 0.5, riseNow) : 0;

    /* Clean periodic hardware clock-sync EM circuit-atom pulses on Contact (other sections use the continuous electricity solver!) */
    if (now_ === CONTACT && riseNow > 0.78 && !calm && (voice -= dt) < 0) {
      voice = 2.8;
      emitPulse(dieCX, dieCY, 0.72, 2.15);
    }

    /* Advance continuous single-line PCB electricity puzzle solver (always moving across the circuit board!) */
    if (!calm) {
      runner.update(dt, U.uComplete.value * (1 - lockNow * 0.35));
    }

    flag("calibre-0", calibreTimer < 3.0);
    flag("calibre-1", calibreTimer >= 3.0);
    flag("adrish-0", !locked());
    flag("adrish-1", locked());
    flag("cardvault-0", s.vaultStep === 0);
    flag("cardvault-1", s.vaultStep > 0);
    flag("audio-0", audioTimer < 3.0);
    flag("audio-1", audioTimer >= 3.0);

    const veil = $("veil");
    if (veil) veil.style.opacity = String(mix(0.66, 1, s.low));

    const scrEase = s.scr * s.scr * (3 - 2 * s.scr);
    u.uScr.value = scrEase;
    enclaveGroup.visible = s.scr > 0.004;
    enclaveUniforms.uT.value = u.uT.value;
    enclaveUniforms.uScr.value = scrEase;
    enclaveUniforms.uGlow.value.copy(u.uGlow.value);

    /* Physical 3D Silicon "T" CPU Die levitates high & tilts face-on, exposing the deep glowing AES-256 Enclave Vault below! */
    const dieFloat = scrEase > 0.01 ? Math.sin(u.uT.value * 2.4) * 0.24 * scrEase : 0;
    cpuDieGroup.position.set(dieCX, dieCY + scrEase * 5.2, scrEase * 12.6 + dieFloat);
    cpuDieGroup.rotation.set(scrEase * 0.17, scrEase * 0.03, 0);
    dieEdgeMat.emissiveIntensity = scrEase * 2.6;

    /* Synchronized CAD exploded-view elevation of the flanking VRM heatsink fin block */
    vrmGroup.position.set(dieCX - dieHalf - 9.2 - scrEase * 1.8, dieCY, scrEase * 4.6);

    /* Trigger crisp electromagnetic circuit-atom pulses on Hardware Enclave unlatch & precision re-dock */
    const enclaveOpen = s.scr > 0.58;
    if (enclaveOpen !== wasEnclaveOpen) {
      wasEnclaveOpen = enclaveOpen;
      emitPulse(dieCX, dieCY, enclaveOpen ? 1.3 : 1.05, enclaveOpen ? 1.9 : 1.6);
    }

    lamp.intensity = scrEase * 360;
    u.uLock.value = lockNow * 96;
    glass.visible = lockNow > 0.004;
    u.uFar.value = s.low * (1 - scrEase * 0.85);

    const G = GLOW[sec] || GLOW[0];
    for (let k = 0; k < 3; k++) glowNow[k] = ease(glowNow[k], G[k], K(4));
    u.uGlow.value.set(...glowNow);

    if (!calm) u.uT.value += dt;

    /* Deep pitch-black PCB lighting balance */
    boardMat.envMapIntensity = mix(0.62, 0.28, s.low) + scrEase * 0.22;
    dieTopMat.envMapIntensity = mix(0.65, 0.34, s.low) + scrEase * 0.3;
    hwMat.envMapIntensity = mix(0.95, 0.42, s.low) + scrEase * 0.35;
    sun.intensity = mix(1.65, 0.75, s.low) + scrEase * 0.75;
    u.uBg.value.set(0.0012, 0.0015, 0.0022);
    sky.setRGB(0.0012, 0.0015, 0.0022);

    if (ptr.on && ptr.moved && !calm && !isModalOpen()) {
      const c = onShow(ptr.x, ptr.y) ? null : at(ptr.x, ptr.y);
      if (c && Math.abs(c[0]) < GW / 2 && Math.abs(c[1]) < GH / 2) {
        const distMoved = lastCell ? Math.hypot(c[0] - lastCell[0], c[1] - lastCell[1]) : 99;
        if (n - lastHoverPulse > 280 && distMoved >= 5.5) {
          emitPulse(c[0], c[1], locked() ? 0.65 : 0.72, locked() ? 1.15 : 1.65);
          lastHoverPulse = n;
          lastCell = c;
        }
      } else {
        lastCell = null;
      }
      ptr.moved = false;
    }

    /* Advance active electromagnetic circuit-atom pulses (outward TX -> inward RX reflection) */
    if (!calm) {
      for (let k = 0; k < PULSE_COUNT; k++) {
        const pl = pulseData[k];
        if (pl.z > 0 && pl.z < 1) {
          pl.z += dt / pulseDur[k];
          if (pl.z >= 1) {
            pl.z = 1;
            pl.w = 0;
          }
        }
      }
    }

    /* Weighted, cinematic hardware camera crane (swoops smoothly over open CPU Hardware Enclave on Adrish -> CardVault!) */
    const hi = cur > 4.5 ? TOP.end : TOP.hero;
    const lo = LOW(now_ || want);
    const e = ss(0, 1, s.low);
    const c = hi.map((v, k) => mix(v, lo[k], e));
    c[5] -= Math.sin(e * Math.PI) * (tall ? 3 : 6);
    if (scrEase > 0.002) {
      const enclaveView = tall ? [dieCX, dieCY + 2.5, 2.0, 124, 0, 38] : [dieCX - 4.5, dieCY + 3.2, 3.2, 104, -5, 34];
      for (let k = 0; k < 6; k++) c[k] = mix(c[k], enclaveView[k], scrEase);
    }
    camNow = camNow && !first ? camNow.map((v, k) => ease(v, c[k], K(7.5))) : c;

    const mx = ptr.on ? ptr.x / vw - 0.5 : 0;
    const my = ptr.on ? ptr.y / vh - 0.5 : 0;
    sway[0] = ease(sway[0], mx, K(2.8));
    sway[1] = ease(sway[1], my, K(2.8));

    const q = camNow.slice();
    if (!tall && vh < 480 && s.low > 0) {
      q[0] -= s.low * (sec === 5 ? 11 : 5);
      q[3] += s.low * (sec === 5 ? 22 : 12);
    }
    const az = ((q[4] + sway[0] * 4.5 + (calm ? 0 : Math.sin(n * 0.00022) * 0.6)) * Math.PI) / 180;
    const el = ((q[5] - sway[1] * 2.2) * Math.PI) / 180;
    const D = q[3] * (tall ? 1 : Math.max(1, 1.6 / (vw / vh)));

    cam.position.set(
      q[0] + Math.sin(az) * Math.cos(el) * D,
      q[1] - Math.cos(az) * Math.cos(el) * D,
      q[2] + Math.sin(el) * D,
    );
    cam.lookAt(q[0], q[1], q[2]);

    lens.uniforms.f.value = mix(0.5, 0.68, s.low) * (tall ? 0.55 : 1) * (1 - scrEase * 0.45);
    lens.uniforms.lo.value = s.low * (1 - scrEase * 0.65);
    lens.uniforms.t.value = calm ? 0 : (n % 1000) / 1000;
    bloom.strength = mix(0.52, 0.24, s.low) + scrEase * 0.24;
    v3.set(dieCX, dieCY, -1.8).project(cam);
    lens.uniforms.gp.value.set(v3.x * 0.5 + 0.5, v3.y * 0.5 + 0.5);
    lens.uniforms.ga.value = ss(0.14, 0.85, scrEase) * 0.56;

    comp.render();
    first = false;

    if (++frames > 16 && dt > Math.max(0.024, beat * 1.3)) slow += dt > 0.036 ? 3 : 1;
    else if (slow > 0) slow -= 0.4;
    if (slow > 30 && (dpr > 0.85 || bloom.enabled || sun.castShadow)) {
      slow = 0;
      if (n - seen > 3e4) {
        ren.setAnimationLoop(null);
        cadence().then((b) => {
          if (signal.aborted) return;
          beat = b;
          seen = last = performance.now();
          ren.setAnimationLoop(frame);
        });
      } else {
        if (dpr > 0.85) {
          dpr = Math.max(0.85, dpr * 0.8);
          size();
        } else if (bloom.enabled) {
          bloom.enabled = false;
        } else {
          sun.castShadow = false;
        }
      }
    }
  }

  dpr = Math.min(devicePixelRatio, tall ? 1.4 : 1.25);
  size();
  addEventListener("resize", size, { signal });
  let wait = 0;
  addEventListener(
    "resize",
    () => {
      clearTimeout(wait);
      wait = window.setTimeout(() => {
        if (signal.aborted || shape() === SHAPE) return;
        onReshape(goal ?? at_);
      }, 200);
    },
    { signal },
  );

  hint();
  beat = await cadence();
  if (signal.aborted) return;
  last = performance.now();
  ren.setAnimationLoop(frame);
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      document.body.classList.add("ready");
    }),
  );
}
