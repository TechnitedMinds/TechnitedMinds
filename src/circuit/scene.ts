import * as T from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { hints, more, MoreScreenKey } from "../content";
import {
  drawAudioAmigos,
  drawCardVault,
  drawFounderDossier,
  drawHasdeo,
  drawPromptOptimizer,
  drawWaterBud,
} from "../keys/canvases";
import { DOORS, LAST_STOP, LEG, point } from "../keys/timeline";
import { createPcbTextures } from "./pcbTexture";
import { CHIP_VERT, MIRROR } from "./shaders";

/** Static high-DPI product screenshots loaded before the first frame. */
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
  hello: number;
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
 * Draws the slanted 3D Silicon Motherboard, central Technited Minds "T" Circuit Chip
 * (starting completely unlit/disabled -> assembling trace-by-trace -> igniting & remaining illuminated),
 * instanced 3D IC packages, and rising 3D product displays emerging directly out of the motherboard.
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
  const SW = tall ? 38 : 48;
  const SH = 30;
  const Y0 = 17;
  const LEAN = 0.15;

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

  /* Studio environment map for crisp metallic silicon & copper PCB sheen */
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
    r.background = new T.Color("#1f232a").multiplyScalar(0.48);
    b(9, 5, -5, 7, 7, 6.4, "#eef6ff");
    b(1.4, 12, 11, 1, 5, 7.6, "#fff2e0");
    b(12, 2, 0, -9, 5, 1.6, "#dce6f2");
    sc.environment = new T.PMREMGenerator(ren).fromScene(r, 0.02).texture;
  }

  const sun = new T.DirectionalLight("#f5f2eb", 2.4);
  sun.position.set(-58, 64, 62);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0012;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -66, right: 66, top: 60, bottom: -60, near: 10, far: 200 });
  sc.add(sun);

  /* ---------- procedural PCB maps & central T-chip socket ---------- */
  const { pcbMap, helloMap, isReservedCell } = createPcbTextures(GW, GH, Y0);

  /* ---------- CPU height-field ripple pool (drives electrical ripples + chip bobbing) ---------- */
  const PX = GW;
  const PY = GH;
  const h0 = new Float32Array(PX * PY);
  const h1 = new Float32Array(PX * PY);
  const lit = new Float32Array(PX * PY);
  const sd = new Uint16Array(PX * PY * 4);
  const sim = new T.DataTexture(sd, PX, PY, T.RGBAFormat, T.HalfFloatType);
  sim.magFilter = sim.minFilter = T.LinearFilter;
  const half = T.DataUtils.toHalfFloat;
  let ha = h0;
  let hb = h1;
  let still = 0;

  const poke = (x: number, y: number, r: number, f: number, l = 0) => {
    const cx = x + GW / 2;
    const cy = y + GH / 2;
    const R = Math.max(0.85, r);
    const a = Math.max(1, Math.floor(cx - R * 2));
    const b = Math.min(PX - 2, Math.ceil(cx + R * 2));
    const c = Math.max(1, Math.floor(cy - R * 2));
    const d = Math.min(PY - 2, Math.ceil(cy + R * 2));
    for (let j = c; j <= d; j++)
      for (let i = a; i <= b; i++) {
        const g = Math.exp(-((i - cx) ** 2 + (j - cy) ** 2) / (R * R));
        ha[j * PX + i] = clamp(ha[j * PX + i] + f * g, -2.0, 2.0);
        lit[j * PX + i] = Math.min(1.6, lit[j * PX + i] + l * g);
      }
    still = 0;
  };
  const pool = (damp: number) => {
    for (let j = 1; j < PY - 1; j++)
      for (let i = 1, k = j * PX + 1; i < PX - 1; i++, k++)
        hb[k] = ((ha[k - 1] + ha[k + 1] + ha[k - PX] + ha[k + PX]) * 0.5 - hb[k]) * damp;
    [ha, hb] = [hb, ha];
  };
  const push = () => {
    let m = 0;
    for (let k = 0, n = PX * PY; k < n; k++) {
      const v = ha[k];
      const l = (lit[k] *= 0.945);
      sd[k * 4] = half(v);
      sd[k * 4 + 1] = half(l);
      const a = v < 0 ? -v : v;
      if (a > m) m = a;
      if (l > m) m = l;
    }
    still = m < 0.004 ? still + 1 : 0;
    sim.needsUpdate = true;
  };
  const level = (x: number) => {
    let s = 0;
    const bx = Math.round(clamp(x + GW / 2, 1, PX - 2));
    const by = Math.round(clamp(Y0 - 1.5 + GH / 2, 1, PY - 2));
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) s += ha[(by + j) * PX + (bx + i)];
    return s / 9;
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
    uSim: { value: sim },
    uPcb: { value: pcbMap },
    uHello: { value: helloMap },
    uCircuit: { value: calm ? 1.0 : 0.0 },
    uComplete: { value: calm ? 1.0 : 0.0 },
    uSurge: { value: 0.0 },
    uHelloMix: { value: 0.0 },
    uScr: { value: 0 },
    uLock: { value: 0 },
    uT: { value: 0 },
    uIdle: { value: 1 },
    uDip: { value: 0 },
    uGlow: { value: new T.Vector3(0.22, 0.76, 0.98) },
    uG: { value: new T.Vector2(GW, GH) },
    uS: { value: new T.Vector2(SW, SH) },
    uR1: { value: R1 },
    uR2: { value: R2 },
    uDs: { value: new T.Vector2(46, 26) },
    uDz: { value: -40 },
    uDu: { value: new T.Vector3(0, Math.sin(LEAN), Math.cos(LEAN)) },
    uDn: { value: new T.Vector3(0, -Math.cos(LEAN), Math.sin(LEAN)) },
    uLum: { value: 0 },
    uBg: { value: new T.Vector3() },
    uY0: { value: Y0 },
    uFar: { value: 0 },
  };

  /* ---------- LAYER A: 3D SLANTED MOTHERBOARD SUBSTRATE WITH CIRCUIT COMPLETION SHADER ---------- */
  const boardGeo = new T.PlaneGeometry(GW, GH, 1, 1);
  const boardMat = new T.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.42,
    metalness: 0.15,
    envMapIntensity: 0.9,
  });

  boardMat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWorldP;varying vec2 vPcbUv;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvWorldP=(modelMatrix*vec4(transformed,1.)).xyz;vPcbUv=uv;",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform sampler2D uPcb,uHello;uniform float uCircuit,uComplete,uSurge,uHelloMix,uT,uDip,uLock;varying vec3 vWorldP;varying vec2 vPcbUv;\n" +
          MIRROR,
      )
      .replace(
        "#include <color_fragment>",
        `vec4 pcb=texture2D(uPcb,vPcbUv);
 float trace=pcb.r;
 float order=pcb.g;
 float region=pcb.b;
 // Subtle matte-obsidian PCB fiber weave & solder mask base
 vec2 cellG=fract(vWorldP.xy*.5);
 float gridLine=smoothstep(.96,1.,max(cellG.x,cellG.y))*.06;
 vec3 maskCol=vec3(.018,.021,.026)+vec3(.008,.010,.013)*gridLine;
 // Unpowered copper trace material (clearly visible dark metallic copper when disabled!)
 vec3 copperUnlit=mix(vec3(.075,.085,.098),vec3(.11,.13,.15),step(.4,region));
 diffuseColor.rgb=mix(maskCol,copperUnlit,trace*.9);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `float trR=texture2D(uPcb,vPcbUv).r;
 float roughnessFactor=mix(.54,.24,trR);`,
      )
      .replace(
        "#include <metalnessmap_fragment>",
        `float trM=texture2D(uPcb,vPcbUv).r;
 float metalnessFactor=mix(.08,.78,trM);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `vec4 pcbE=texture2D(uPcb,vPcbUv);
 float tr=pcbE.r;
 float ord=pcbE.g;
 float reg=pcbE.b;
 float isT=smoothstep(.75,.95,reg);
 float isSocket=smoothstep(.35,.6,reg)*(1.-isT);
 vec4 wSim=texture2D(uSim,vPcbUv);
 float L=1.-smoothstep(uLock-2.5,uLock,length(vWorldP.xy-vec2(0.,uY0)));L*=step(.01,uLock);

 // Progressive circuit activation (0 = completely disabled/non-glowing, sweeps past ord -> ignites!)
 float litOn=smoothstep(ord-.025,ord+.025,uCircuit)*step(.005,uCircuit);
 // Bright leading charge spark traveling right at the tip of the forming circuit
 float headSpark=exp(-abs(uCircuit-ord)*30.)*step(.01,uCircuit)*(1.-uComplete*.85);
 // Continuous living data packets flowing cleanly along completed traces
 float packet=pow(max(0.,sin((ord*18.-uT*2.8)*3.14159)),8.)*uComplete;

 // Electric cyan-ice for central T-logo circuit; calm eye-friendly section glow for outer motherboard
 vec3 tCyan=vec3(.18,.78,1.0);
 vec3 outerCol=mix(vec3(.16,.68,.92),uGlow,.65);
 vec3 traceCol=mix(outerCol,tCyan,isT);

 // Outer traces stay calm & subtle once complete; central T-Logo glows richly & stays illuminated!
 float baseGlow=mix(.18,.58,isSocket);
 baseGlow=mix(baseGlow,1.55,isT);
 float surgeBoost=uSurge*exp(-abs(length(vWorldP.xy-vec2(1.5,-4.5))-uSurge*48.)*.18)*1.4;
 float tSteady=(baseGlow*(.65+.35*uComplete)+packet*mix(.28,.65,isT)+headSpark*2.2+surgeBoost)*litOn;

 // Crossfade T-logo down smoothly when showing Contact HELLO matrix
 float tFade=mix(1.,1.-isT*.88,uHelloMix);
 totalEmissiveRadiance+=traceCol*tr*tSteady*tFade;

 // Subtle glowing halo under the completed T-Logo right on the silicon die
 float tHalo=isT*tr*uComplete*(1.-uHelloMix)*.35;
 totalEmissiveRadiance+=vec3(.32,.86,1.0)*tHalo;

 // Rippling electrical energy waves from pointer/scroll/screen emergence
 float rippleLit=(abs(wSim.r)*(1.-L)*1.3+wSim.g*1.8)*tr*litOn;
 totalEmissiveRadiance+=(uGlow*.9+vec3(.25))*rippleLit;

 // Glowing PCIe display slot bar right where every 3D project screen emerges
 float slotLine=exp(-pow((vWorldP.y-uY0)/1.1,2.))*smoothstep(uDs.x*.5+2.5,uDs.x*.5-.5,abs(vWorldP.x))*uDip;
 totalEmissiveRadiance+=(uGlow*1.6+vec3(.3))*slotLine*.9;

 // Contact stop: glowing circuit-etched HELLO right on the slanted motherboard
 if(uHelloMix>.01){
   vec2 hUv=(vWorldP.xy-vec2(0.,-6.))/vec2(58.,42.)+.5;
   if(hUv.x>0.&&hUv.x<1.&&hUv.y>0.&&hUv.y<1.){
     float hm=texture2D(uHello,hUv).r;
     totalEmissiveRadiance+=mix(vec3(.88,.72,.44),vec3(.96,.93,.88),.45)*hm*uHelloMix*1.45;
   }
 }

 // Real-time reflections & area light cast by rising 3D product screens onto the motherboard!
 if(uLum>.002){
   vec3 N=normalize(vec3(-grad(vPcbUv)*.25*(1.-L),1.));
   vec3 V=normalize(cameraPosition-vWorldP);
   float f=uY0-vWorldP.y;
   vec3 C=vec3(clamp(vWorldP.x,-uDs.x*.4,uDs.x*.4),uY0,uDz+uDs.y*.6)-vWorldP;
   float dd=length(C);
   vec3 area=texture2D(uR2,clamp(vec2(vWorldP.x/uDs.x+.5,.4),.1,.9)).rgb*uLum;
   float face=max(dot(N,C/dd),0.);
   float areaLit=face*smoothstep(-.8,1.8,f)*uDs.x*uDs.y/(dd*dd*2.1+85.);
   totalEmissiveRadiance+=area*areaLit*(.16+tr*.35);
   float F=.08+.92*pow(1.-max(dot(N,V),0.),3.0);
   totalEmissiveRadiance+=mirror(vWorldP,N,V,.85)*F*mix(.55,1.2,tr);
 }`,
      )
      .replace("#include <dithering_fragment>", "gl_FragColor.rgb=mix(gl_FragColor.rgb,uBg,haze(vWorldP.xy));");
  };

  const board = new T.Mesh(boardGeo, boardMat);
  board.receiveShadow = true;
  sc.add(board);

  /* ---------- LAYER B: RAISED 3D CENTRAL SILICON DIE BEZEL & MOUNTING HARDWARE ---------- */
  // Subtle chamfered metallic processor socket frame around the central T-Logo chip (at 1.5, -4.5)
  const dieGroup = new T.Group();
  dieGroup.position.set(1.5, -4.5, 0);
  const frameMat = new T.MeshStandardMaterial({
    color: "#1a1e26",
    metalness: 0.85,
    roughness: 0.28,
    envMapIntensity: 1.2,
  });
  const screwMat = new T.MeshStandardMaterial({
    color: "#c8a974",
    metalness: 0.9,
    roughness: 0.25,
    envMapIntensity: 1.3,
  });
  const frameHalf = 16.9;
  const barThick = 0.72;
  const barH = 0.48;
  const makeBar = (w: number, h: number, x: number, y: number) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, barH), frameMat);
    m.position.set(x, y, barH * 0.5);
    m.castShadow = m.receiveShadow = true;
    dieGroup.add(m);
  };
  makeBar(frameHalf * 2 + barThick, barThick, 0, frameHalf);
  makeBar(frameHalf * 2 + barThick, barThick, 0, -frameHalf);
  makeBar(barThick, frameHalf * 2 - barThick, -frameHalf, 0);
  makeBar(barThick, frameHalf * 2 - barThick, frameHalf, 0);

  // 4 brushed gold-brass corner mounting hex posts on the CPU socket
  const postGeo = new T.CylinderGeometry(0.65, 0.72, 0.75, 6);
  postGeo.rotateX(Math.PI / 2);
  [
    [-frameHalf, frameHalf],
    [frameHalf, frameHalf],
    [-frameHalf, -frameHalf],
    [frameHalf, -frameHalf],
  ].forEach(([cx, cy]) => {
    const post = new T.Mesh(postGeo, screwMat);
    post.position.set(cx, cy, 0.38);
    post.castShadow = true;
    dieGroup.add(post);
  });
  sc.add(dieGroup);

  /* ---------- LAYER C: INSTANCED 3D MOTHERBOARD IC PACKAGES, CAPACITORS & SMD MODULES ---------- */
  function buildChipInstances() {
    // Crisp beveled rectangular IC package geometry
    const box = new T.BoxGeometry(1, 1, 1);
    box.translate(0, 0, 0.5); // sits flush on z = 0 motherboard surface
    const basePos = box.attributes.position;
    const topArr = new Float32Array(basePos.count);
    for (let i = 0; i < basePos.count; i++) topArr[i] = basePos.getZ(i) > 0.6 ? 1 : 0;

    // Deterministic placement of ~1,600 realistic 3D motherboard hardware components
    let seed = 1337;
    const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const cells: number[] = [];
    const scales: number[] = [];
    const rnds: number[] = [];
    const perms: number[] = [];

    const step = 2.15;
    for (let y = -GH / 2 + 2; y < GH / 2 - 2; y += step) {
      for (let x = -GW / 2 + 2; x < GW / 2 - 2; x += step) {
        if (isReservedCell(x, y)) continue;
        // Leave organic trace-routing corridors across the PCB so the copper traces shine through!
        const roll = R();
        if (roll < 0.32) continue;

        const jx = x + (R() - 0.5) * 0.45;
        const jy = y + (R() - 0.5) * 0.45;
        if (isReservedCell(jx, jy)) continue;

        let sx = 0.72;
        let sy = 0.72;
        let sz = 0.45;
        if (roll > 0.92) {
          // Square QFN micro-IC processor chip
          sx = 1.65 + R() * 0.65;
          sy = sx;
          sz = 0.62 + R() * 0.28;
        } else if (roll > 0.76) {
          // Rectangular RAM / VRM module
          const horiz = R() > 0.5;
          sx = horiz ? 1.55 + R() * 0.55 : 0.75;
          sy = horiz ? 0.75 : 1.55 + R() * 0.55;
          sz = 0.52 + R() * 0.35;
        } else if (roll > 0.56) {
          // Tall solid-state capacitor / inductor block
          sx = 0.85;
          sy = 0.85;
          sz = 0.95 + R() * 0.45;
        } else {
          // Tiny SMD resistor / diode
          sx = 0.55;
          sy = 0.38;
          sz = 0.28 + R() * 0.14;
        }

        cells.push(jx, jy);
        scales.push(sx, sy, sz);
        rnds.push(R(), R(), R(), R());
        perms.push(
          jx * 1.18 + (R() - 0.5) * 14,
          jy * 1.12 + (R() - 0.5) * 8 - 4,
          2.5 + R() ** 1.6 * 22 + (R() < 0.08 ? R() * 12 : 0),
        );
      }
    }

    const count = cells.length / 2;
    const g = new T.InstancedBufferGeometry();
    g.index = box.index;
    g.setAttribute("position", box.attributes.position);
    g.setAttribute("normal", box.attributes.normal);
    g.setAttribute("aTop", new T.Float32BufferAttribute(topArr, 1));
    g.setAttribute("aCell", new T.InstancedBufferAttribute(new Float32Array(cells), 2));
    g.setAttribute("aScale", new T.InstancedBufferAttribute(new Float32Array(scales), 3));
    g.setAttribute("aRnd", new T.InstancedBufferAttribute(new Float32Array(rnds), 4));
    g.setAttribute("aPerm", new T.InstancedBufferAttribute(new Float32Array(perms), 3));
    g.instanceCount = count;
    return g;
  }

  const chipGeo = buildChipInstances();
  const chipMat = new T.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.45,
    metalness: 0.32,
    envMapIntensity: 0.85,
  });
  chipMat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\n" + CHIP_VERT)
      .replace("#include <beginnormal_vertex>", "chip();vec3 objectNormal=kN;")
      .replace("#include <begin_vertex>", "vec3 transformed=kP;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vP,vN;varying vec2 vCell;varying float vTop,vLz,vGlow,vJit,vAir,vWave,vLk,vOn;\n" +
          MIRROR,
      )
      .replace(
        "#include <color_fragment>",
        `// Dark matte silicon package with subtle metallic cap tone variation
 vec3 silicon=vec3(.036,.040,.048)*(.82+vJit*.45);
 vec3 metalCap=vec3(.09,.095,.105);
 diffuseColor.rgb=mix(silicon,metalCap,step(.78,vJit)*vTop);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `vec3 N=normalize(vN),V=normalize(cameraPosition-vP);
 // Subtle under-chip solder-pin edge glow only when energized by circuit wave or pointer ripple
 float edgeBase=smoothstep(.45,.02,vLz)*(1.-vAir);
 totalEmissiveRadiance+=uGlow*(edgeBase*(min(vWave,1.2)*1.25+vGlow*1.6+.04*vOn));
 if(uLum>.002){
   float f=uY0-vP.y;
   vec3 C=vec3(clamp(vP.x,-uDs.x*.4,uDs.x*.4),uY0,uDz+uDs.y*.6)-vP;
   float dd=length(C);
   vec3 area=texture2D(uR2,clamp(vec2(vP.x/uDs.x+.5,.4),.1,.9)).rgb*uLum;
   float face=max(dot(N,C/dd),0.);
   float lit=face*smoothstep(-.6,1.5,f+vAir*2.)*uDs.x*uDs.y/(dd*dd*2.2+90.);
   totalEmissiveRadiance+=area*lit*.22;
   float F=.12+.88*pow(1.-max(dot(N,V),0.),3.0);
   totalEmissiveRadiance+=mirror(vP,N,V,.95)*F*.85*vTop;
 }`,
      )
      .replace("#include <dithering_fragment>", "gl_FragColor.rgb=mix(gl_FragColor.rgb,uBg,haze(vCell)*(1.-vAir));");
  };

  const chipDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  chipDepth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\n" + CHIP_VERT)
      .replace("#include <begin_vertex>", "chip();vec3 transformed=kP;");
  };

  const chips = new T.Mesh(chipGeo, chipMat);
  chips.frustumCulled = false;
  chips.castShadow = chips.receiveShadow = true;
  chips.customDepthMaterial = chipDepth;
  sc.add(chips);

  /* Power core glow beneath levitating chips during Adrish -> CardVault portal transition */
  const door = new T.Mesh(
    new T.PlaneGeometry(SW, SH),
    new T.ShaderMaterial({
      uniforms: { a: U.uScr, c: U.uGlow },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 v;uniform float a;uniform vec3 c;void main(){vec2 p=(v-vec2(.5,.56))*vec2(1.3,1.);float d=length(p);vec3 k=mix(c*1.4+vec3(.55,.75,1.),c*1.0,smoothstep(.02,.28,d));k=mix(k,vec3(0.),smoothstep(.16,.62,d));gl_FragColor=vec4(k*smoothstep(0.,.3,a),1.);}",
    }),
  );
  door.position.z = 0.08;
  sc.add(door);

  const lamp = new T.PointLight("#7dd3fc", 0, 90, 1.5);
  lamp.position.set(0, 0, 4);
  sc.add(lamp);

  /* Adrish Stealth Glass shield hovering above the motherboard */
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
      fragmentShader: `varying vec3 P;uniform float uLock,uT;${MIRROR}
 void main(){float d=length(P.xy-vec2(0.,uY0)),m=smoothstep(uLock,uLock-1.2,d)*step(.01,uLock);if(m<.004)discard;vec2 g=grad((P.xy+uG*.5)/uG)*.85;g+=vec2(cos(P.x*.11+uT*.5),sin(P.y*.14-uT*.4))*.012;vec3 N=normalize(vec3(-g,1.)),V=normalize(cameraPosition-P);float F=.05+.95*pow(1.-max(dot(N,V),0.),2.6);vec3 r=mirror(P,N,V,.22)*F*1.8;
 vec3 H=normalize(V+normalize(vec3(-.42,.62,.5)));float s=pow(max(dot(N,H),0.),220.);float e=exp(-abs(d-uLock+.6)*1.1);float w=min(length(g)*1.4,1.);vec3 c=r+vec3(.78,.96,.88)*(s*.7+w*.04)+uGlow*(e*1.2+.006+w*.04);float f=1.-haze(P.xy);gl_FragColor=vec4(c*m*f,m*f*(.10+F*.26));}`,
    }),
  );
  glass.position.z = 2.4;
  glass.renderOrder = 2;
  sc.add(glass);

  /* ---------- LAYER D: STANDING 3D PRODUCT SCREENS EMERGING FROM THE MOTHERBOARD SLOT ---------- */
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
    color: "#1a1c21",
    metalness: 0.84,
    roughness: 0.32,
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
  const CALIBRE = imageScreen("calibre", 45, [1440, 900], [90, 195, 165], 1.85);

  const adrishWorkTex = stillTex("adrish");
  const adrishSplitTex = stillTex("adrish-split");
  let adrishShowingSplit = false;
  const ADRISH = makeScreen(
    46,
    [1600, 960],
    () => (adrishShowingSplit ? pics["adrish-split"] : pics["adrish"]),
    [65, 195, 130],
    1.95,
    tall ? [0.03, 0, 0.94, 1] : FULL,
  );
  ADRISH.mesh = slab(ADRISH.g, ADRISH.W, ADRISH.H, 1, adrishWorkTex, ADRISH.crop);

  const vaultCv = cv(1120, 780);
  const vaultCtx = vaultCv.getContext("2d")!;
  drawCardVault(vaultCtx, 1120, 780, 0);
  const vaultTex = tx(vaultCv);
  const VAULT = makeScreen(41, [1120, 780], () => vaultCv, [185, 165, 225], 1.75);
  VAULT.mesh = slab(VAULT.g, VAULT.W, VAULT.H, 1.1, vaultTex);

  const audioCv = cv(960, 600);
  const audioCtx = audioCv.getContext("2d")!;
  drawAudioAmigos(audioCtx, 960, 600, 0);
  const audioTex = tx(audioCv);
  const AUDIO = makeScreen(43, [960, 600], () => audioCv, [220, 190, 145], 1.7);
  AUDIO.mesh = slab(AUDIO.g, AUDIO.W, AUDIO.H, 1, audioTex);

  /* More work bespoke screens */
  const HORBY = imageScreen("horby", 42, [1440, 810], [110, 200, 185], 1.6);

  const promptCv = cv(1120, 700);
  drawPromptOptimizer(promptCv.getContext("2d")!, 1120, 700);
  const PROMPT = makeScreen(41, [1120, 700], () => promptCv, [220, 190, 145], 1.55);
  PROMPT.mesh = slab(PROMPT.g, PROMPT.W, PROMPT.H, 1, tx(promptCv));

  const WIFICAM = imageScreen("wificam", 38, [1080, 900], [180, 185, 195], 1.55);

  const waterCv = cv(1120, 700);
  drawWaterBud(waterCv.getContext("2d")!, 1120, 700);
  const WATERBUD = makeScreen(41, [1120, 700], () => waterCv, [94, 220, 200], 1.65);
  WATERBUD.mesh = slab(WATERBUD.g, WATERBUD.W, WATERBUD.H, 1, tx(waterCv));

  const hasdeoCv = cv(1120, 700);
  drawHasdeo(hasdeoCv.getContext("2d")!, 1120, 700);
  const HASDEO = makeScreen(41, [1120, 700], () => hasdeoCv, [180, 210, 150], 1.55);
  HASDEO.mesh = slab(HASDEO.g, HASDEO.W, HASDEO.H, 1, tx(hasdeoCv));

  const founderCv = cv(1120, 700);
  drawFounderDossier(founderCv.getContext("2d")!, 1120, 700);
  const FOUNDER = makeScreen(42, [1120, 700], () => founderCv, [228, 197, 150], 1.65);
  FOUNDER.mesh = slab(FOUNDER.g, FOUNDER.W, FOUNDER.H, 1, tx(founderCv));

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

  /* Atmospheric halo behind standing screen */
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
        "varying vec2 v;uniform sampler2D uR2;uniform float l;uniform vec2 d;void main(){vec2 q=max(abs(v)-d*.42,0.);float f=exp(-length(q)*.10)*smoothstep(1.,.5,length(v/vec2(75.,45.)));vec2 b=clamp(v/d*.55+.5,.22,.78);vec3 c=vec3(0.);for(int i=0;i<10;i++){float a=float(i)*2.39996,q=sqrt((float(i)+.5)/10.)*.46;c+=texture2D(uR2,clamp(b+vec2(cos(a),sin(a))*q,.04,.96)).rgb;}gl_FragColor=vec4(c/10.*f*l*.38,1.);}",
    }),
  );
  halo.rotation.x = Math.PI / 2 - LEAN;
  sc.add(halo);

  /* ---------- post-processing lens ---------- */
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 2 });
  const comp = new EffectComposer(ren, rt);
  comp.addPass(new RenderPass(sc, cam));
  const bloom = new UnrealBloomPass(new T.Vector2(256, 256), 0.34, 0.72, 0.76);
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
 vec3 tm(vec3 c){float p=max(c.r,max(c.g,c.b));const float s=.80;if(p<s)return c;float n=1.-(1.-s)*(1.-s)/(p+1.-2.*s);c*=n/p;return mix(c,vec3(n),1.-1./(.15*(p-n)+1.));}
 void main(){float b=f*mix(smoothstep(.20,.72,abs(v.y-.5)),.72*smoothstep(.24,-.06,v.y),lo);vec3 c=vec3(0.);if(b>.003){float w=0.;for(int i=0;i<10;i++){float a=float(i)*2.39996,q=sqrt((float(i)+.5)/10.);vec2 o=vec2(cos(a),sin(a))*q*b*vec2(r.y/r.x,1.)*.012;vec3 s=texture2D(tDiffuse,v+o).rgb;float k=1.+dot(s,vec3(.5));c+=s*k;w+=k;}c/=w;}else c=texture2D(tDiffuse,v).rgb;
 if(ga>.01){vec3 g=vec3(0.);float k=1.,j=h(v*r+t);for(int i=0;i<16;i++){vec2 u=mix(v,gp,(float(i)+j)/16.*.8);vec3 s=texture2D(tDiffuse,u).rgb;g+=max(s-vec3(.22),0.)*k;k*=.94;}c+=g/16.*ga*.95;}
 vec2 d=(v-.5)*vec2(1.,.85);c*=1.-dot(d,d)*mix(1.08,.70,lo);c=tm(c);c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(v*r+t)-.5)*.011;gl_FragColor=vec4(c,1.);}`,
  });
  comp.addPass(lens);

  /* ---------- responsive scroll engine ---------- */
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

  const maxY = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const here = () => clamp(scrollY, 0, maxY());

  const toStop = (k: number) => {
    const target = clamp(k, 0, LAST_STOP);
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
      hello: 0,
      vaultStep: 0,
    };

    if (i === 0) {
      s.low = ss(0.2, 0.82, p);
      s.show = CALIBRE;
      s.rise = ss(0.26, 0.72, p);
    } else if (i === 1) {
      s.show = CALIBRE;
      s.rise = 1 - ss(0.88, 1, p);
    } else if (i === 2) {
      s.show = ADRISH;
      s.rise = ss(0.02, 0.14, p) * (1 - ss(0.9, 1, p));
      s.lock = ss(0.26, 0.46, p) * (1 - ss(0.82, 0.9, p));
      s.scr = ss(0.88, 1, p);
    } else if (i === 3) {
      s.show = VAULT;
      s.rise = ss(0.02, 0.16, p) * (1 - ss(0.9, 1, p));
      s.scr = 1 - ss(0.02, 0.16, p);
      const autoStep = p < 0.35 ? 0 : p < 0.56 ? 1 : 2;
      s.vaultStep = Math.max(vaultHand, autoStep);
    } else if (i === 4) {
      s.show = AUDIO;
      s.rise = ss(0.02, 0.16, p) * (1 - ss(0.88, 1, p));
    } else if (i === 5) {
      const g = REST[pick].show;
      s.show = g;
      s.rise = ss(0, 0.12, p) * (1 - ss(0.76, 0.9, p));
      s.low = 1 - ss(0.78, 1, p);
      s.hello = ss(0.82, 0.98, p);
    } else {
      s.low = 0;
      s.hello = 1;
    }
    return s;
  };

  /* ---------- pointer & click interactions on motherboard ---------- */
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

  /* Hero circuit ignition state: starts 0 (completely disabled/unlit) -> completes to 1 -> surges & glows! */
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
      const c = s ? [s.x, Y0 - 2.5] : at(e.clientX, e.clientY);
      if (!c) return;
      poke(c[0], c[1], locked() ? 1.5 : 2.6, locked() ? -1.4 : -1.8, locked() ? 0 : 1.1);
      // Clicking the central T-Logo chip on Hero replays a clean circuit power-up sequence!
      if (sec === 0 && !s && Math.abs(c[0] - 1.5) < 17 && Math.abs(c[1] + 4.5) < 17) {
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
        poke(0, Y0 - 3, 4.0, -1.7, 1.0);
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
        poke((Math.random() - 0.5) * 34, Math.random() * 16 - 4, 1.4, -1.2);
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
      h = cur > 0.35 ? "" : "Click the T chip to replay.";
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
    poke(0, Y0 - 2.5, 3.6, -1.3, 0.9);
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
  const TOP = tall
    ? { hero: [1, -10, 0, 102, -4, 52], end: [0, -10, 0, 102, 4, 52] }
    : { hero: [0, -7, 0, 104, -10, 48], end: [0, -7, 0, 102, 9, 48] };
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
  let acc = 0;
  let tick = 0;
  let slow = 0;
  let frames = 0;
  const sway = [0, 0];
  let lowNow = 0;
  let scrNow = 0;
  let helloNow = 0;
  let calibreTimer = 0;
  let audioTimer = 0;
  let camNow: View | null = null;
  let lastRise = 0;
  let soaked = 0;
  let audioDrawAcc = 0;
  let voice = 0;
  let lastVaultStep = -1;
  let wasLocked = false;

  /* Per-section motherboard energy glow palette */
  const GLOW: Record<number, [number, number, number]> = {
    0: [0.2, 0.76, 0.98], // Hero: Technited Minds circuit cyan
    1: [0.22, 0.74, 0.62], // Highlight #1 Calibre: studio sage-teal
    2: [0.16, 0.8, 0.5], // Highlight #2 Adrish: stealth emerald
    3: [0.62, 0.5, 0.86], // CardVault: encrypted titanium-plum
    4: [0.84, 0.64, 0.36], // Audio Amigos: warm studio gold
    5: [0.78, 0.58, 0.34], // More work: warm amber
    6: [0.84, 0.64, 0.36], // Contact: warm amber-gold
  };
  const glowNow: [number, number, number] = [0.2, 0.76, 0.98];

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

    /* Drive Hero Motherboard Circuit Completion Sequence:
       0.0s..0.35s: completely disabled / unlit copper traces
       0.35s..2.75s: circuit powers up progressively from outer rails -> CPU pins -> T-logo traces
       2.75s+: circuit complete! Radial power surge fires and the 3D T-Logo stays illuminated! */
    if (!calm) {
      circuitAge += dt;
      const prog = ss(0.3, 2.7, circuitAge);
      U.uCircuit.value = prog;
      U.uComplete.value = ss(2.55, 3.05, circuitAge);
      if (prog >= 0.995 && !surgeFired) {
        surgeFired = true;
        surgeTimer = 0.001;
        poke(1.5, -4.5, 4.5, -1.8, 1.4);
      }
      if (surgeTimer > 0 && surgeTimer < 1.35) {
        surgeTimer += dt;
        U.uSurge.value = surgeTimer / 1.35;
      } else {
        U.uSurge.value = 0;
      }
    } else {
      U.uCircuit.value = 1;
      U.uComplete.value = 1;
      U.uSurge.value = 0;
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
    helloNow = ease(helloNow, s.hello, K(8));
    u.uHelloMix.value = helloNow;

    calibreTimer = i === 1 ? calibreTimer + dt : 0;
    audioTimer = i === 4 ? audioTimer + dt : 0;

    if (i !== sec || first) {
      sec = i;
      if (i !== 3) vaultHand = 0;
      if (i !== 2) touches = 0;
      jump.forEach((b) => b.setAttribute("aria-current", String(+b.dataset.j! === i)));
      // Send a crisp electrical data wave down the motherboard bus when arriving at a project!
      if (!first && i >= 1 && i <= 5) poke(0, Y0 - 2.2, 4.5, -1.6, 1.3);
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

    /* Active 3D screen lifecycle emerging from the motherboard PCIe slot */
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
    lastRise = riseNow;

    if (now_) {
      const H = now_.H;
      const w = now_.W;
      if (Math.abs(dr) > 0.002 && riseNow > 0.01 && riseNow < 0.9 && !calm)
        for (let x = -w / 2; x <= w / 2; x += 4) poke(x, Y0 - 1.8, 2.0, clamp(-dr * 6, -0.45, 0.45), 0.08);
      const L = level(-w * 0.35);
      const R = level(w * 0.35);
      const b = calm ? 0 : 1;
      now_.g.position.set(0, Y0, 1 - (1 - riseNow) * (H + 5) + (L + R) * 0.32 * b);
      now_.g.rotation.set(
        Math.PI / 2 - LEAN,
        0,
        ease(now_.g.rotation.z, clamp(((R - L) / w) * 0.9, -0.03, 0.03) * b, 0.15),
      );
      u.uDs.value.set(w, H);
      u.uDz.value = now_.g.position.z;
      halo.position.set(0, Y0 + 2.4 + (Math.sin(LEAN) * H) / 2, now_.g.position.z + (Math.cos(LEAN) * H) / 2);

      if (now_ === AUDIO && goal === null && !calm && (audioDrawAcc += dt) > 0.12) {
        audioDrawAcc = 0;
        drawAudioAmigos(audioCtx, 960, 600, n * 0.001);
        audioTex.needsUpdate = true;
      }

      if (now_ === AUDIO && goal === null && (soaked += dt) > 0.18) {
        soaked = 0;
        soak(now_);
      }
    }

    if (cur > 2.9 && cur < 4.1 && s.vaultStep !== lastVaultStep) {
      lastVaultStep = s.vaultStep;
      drawCardVault(vaultCtx, 1120, 780, s.vaultStep);
      vaultTex.needsUpdate = true;
      if (now_ === VAULT) soak(VAULT);
      if (s.vaultStep > 0) poke(0, Y0 - 3, 4.0, -1.6, 0.9);
    }

    halo.visible = !!now_ && riseNow > 0.01;
    u.uLum.value = now_ ? riseNow * now_.gain : 0;
    u.uDip.value = now_ ? ss(0.05, 0.5, riseNow) : 0;

    /* Voice & signal ripples flowing across the motherboard traces */
    if ((now_ === CALIBRE || now_ === AUDIO) && riseNow > 0.78 && !calm && (voice -= dt) < 0) {
      voice = now_ === AUDIO ? 0.22 + Math.random() * 0.24 : 0.28 + Math.random() * 0.34;
      const amp = -(0.28 + Math.random() * 0.54);
      for (let x = -9; x <= 9; x += 3) poke(x, Y0 - 3, 1.6, amp * (1 - Math.abs(x) / 14), 0.1);
    }

    if (now_ === ADRISH && riseNow > 0.7 && !calm && (tick += dt) > 0.11) {
      tick = 0;
      if (Math.random() < 0.75) {
        const x = Math.round((Math.random() - 0.5) * 28) + 0.5;
        const y = Math.round(Y0 - 3 - Math.random() * 18) + 0.5;
        poke(x, y, 0.9, locked() ? 0 : -0.6, 1.15);
      }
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

    u.uScr.value = s.scr * 1.02;
    door.visible = s.scr > 0.01;
    lamp.intensity = s.scr * 880;
    u.uLock.value = lockNow * 96;
    glass.visible = lockNow > 0.004;
    u.uFar.value = s.low;

    const G = GLOW[sec] || GLOW[0];
    for (let k = 0; k < 3; k++) glowNow[k] = ease(glowNow[k], G[k], K(4));
    u.uGlow.value.set(...glowNow);

    const idle = mix(0.85, 0.38, s.low);
    u.uIdle.value = calm ? 0 : ease(u.uIdle.value, idle, K(3));
    if (!calm) u.uT.value += dt;

    boardMat.envMapIntensity = mix(0.92, 0.35, s.low);
    chipMat.envMapIntensity = mix(0.88, 0.3, s.low);
    sun.intensity = mix(2.6, 0.75, s.low) + s.scr * 1.1;
    u.uBg.value.set(0.0038, 0.0044, 0.0056);
    sky.setRGB(0.0038, 0.0044, 0.0056);

    /* Pointer energizes the motherboard traces & chips */
    if (ptr.on && ptr.moved && !calm && !isModalOpen()) {
      const c = onShow(ptr.x, ptr.y) ? null : at(ptr.x, ptr.y);
      if (c && Math.abs(c[0]) < GW / 2 && Math.abs(c[1]) < GH / 2) {
        if (lastCell) {
          const dx = c[0] - lastCell[0];
          const dy = c[1] - lastCell[1];
          const L = Math.hypot(dx, dy);
          if (L < 40) {
            const m = Math.min(8, Math.ceil(L / 1.4));
            for (let z = 1; z <= m; z++)
              poke(
                lastCell[0] + (dx * z) / m,
                lastCell[1] + (dy * z) / m,
                locked() ? 1.1 : 1.6,
                (locked() ? -0.14 : -0.18) * Math.min(1.5, L + 0.2),
                locked() ? 0 : 0.09,
              );
          }
        }
        lastCell = c;
      } else lastCell = null;
      ptr.moved = false;
    }

    acc += dt;
    let st = 0;
    while (acc > 1 / 60 && st < 2) {
      pool(locked() ? 0.974 : 0.946);
      acc -= 1 / 60;
      st++;
    }
    if (st && still < 70) push();

    /* Slanted 3D camera orbit (same iconic angle as earlier keyboard layout!) */
    const hi = cur > 4.5 ? TOP.end : TOP.hero;
    const lo = LOW(now_ || want);
    const e = ss(0, 1, s.low);
    const c = hi.map((v, k) => mix(v, lo[k], e));
    c[5] -= Math.sin(e * Math.PI) * (tall ? 3 : 6);
    if (s.scr) {
      c[3] -= s.scr * (tall ? 0 : 5);
      c[5] += s.scr * 5;
    }
    camNow = camNow && !first ? camNow.map((v, k) => ease(v, c[k], K(8))) : c;

    const mx = ptr.on ? ptr.x / vw - 0.5 : 0;
    const my = ptr.on ? ptr.y / vh - 0.5 : 0;
    sway[0] = ease(sway[0], mx, K(3));
    sway[1] = ease(sway[1], my, K(3));

    const q = camNow.slice();
    if (!tall && vh < 480 && s.low > 0) {
      q[0] -= s.low * (sec === 5 ? 11 : 5);
      q[3] += s.low * (sec === 5 ? 22 : 12);
    }
    const az = ((q[4] + sway[0] * 5 + (calm ? 0 : Math.sin(n * 0.00023) * 0.7)) * Math.PI) / 180;
    const el = ((q[5] - sway[1] * 2.5) * Math.PI) / 180;
    const D = q[3] * (tall ? 1 : Math.max(1, 1.6 / (vw / vh)));

    cam.position.set(
      q[0] + Math.sin(az) * Math.cos(el) * D,
      q[1] - Math.cos(az) * Math.cos(el) * D,
      q[2] + Math.sin(el) * D,
    );
    cam.lookAt(q[0], q[1], q[2]);

    lens.uniforms.f.value = mix(0.55, 0.7, s.low) * (tall ? 0.55 : 1);
    lens.uniforms.lo.value = s.low;
    lens.uniforms.t.value = calm ? 0 : (n % 1000) / 1000;
    bloom.strength = mix(0.36, 0.2, s.low);
    v3.set(0, 2, 0.2).project(cam);
    lens.uniforms.gp.value.set(v3.x * 0.5 + 0.5, v3.y * 0.5 + 0.5);
    lens.uniforms.ga.value = ss(0.1, 0.7, s.scr);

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
