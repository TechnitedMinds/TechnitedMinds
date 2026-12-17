import * as T from "three";

/**
 * Builds anatomically authentic 3D PCB motherboard hardware components:
 * 1. Instanced QFP Integrated Circuit (IC) packages with protruding metallic silver gull-wing pins on all 4 sides
 * 2. Instanced Cylindrical Metallic Aluminum Electrolytic Capacitors (dark sleeve + brushed silver top)
 * 3. Instanced Two-Tone SMD Ceramic Resistors/Capacitors (dark ceramic body + metallic tin solder end-caps)
 * 4. Physical Anodized Aluminum VRM Heatsink Fin Blocks flanking the central CPU socket
 * 5. Physical 3D PCIe x16 Slot Connector with EMI armor strip, recessed slot, retention latch, and gold pins
 * 6. Pitch-Black Recessed Silicon CPU Retention Bracket with brushed steel clamp & corner Torx bolts
 */

interface PartDef {
  geo: T.BufferGeometry;
  partId: number; // 0 = matte black epoxy/polymer, 1 = brushed silver-tin metal, 2 = gold/brass
}

/** Merges multiple indexed BufferGeometries into one single geometry with a custom `aPart` material ID attribute. */
function mergeParts(parts: PartDef[]): T.BufferGeometry {
  let vertCount = 0;
  let idxCount = 0;
  for (const p of parts) {
    vertCount += p.geo.attributes.position.count;
    idxCount += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count;
  }

  const pos = new Float32Array(vertCount * 3);
  const norm = new Float32Array(vertCount * 3);
  const part = new Float32Array(vertCount);
  const idx = new Uint32Array(idxCount);

  let vOff = 0;
  let iOff = 0;
  for (const p of parts) {
    const g = p.geo;
    const gp = g.attributes.position;
    const gn = g.attributes.normal;
    pos.set(gp.array as Float32Array, vOff * 3);
    norm.set(gn.array as Float32Array, vOff * 3);
    part.fill(p.partId, vOff, vOff + gp.count);

    if (g.index) {
      const gi = g.index.array;
      for (let i = 0; i < gi.length; i++) idx[iOff + i] = gi[i] + vOff;
      iOff += gi.length;
    } else {
      for (let i = 0; i < gp.count; i++) idx[iOff + i] = i + vOff;
      iOff += gp.count;
    }
    vOff += gp.count;
    g.dispose();
  }

  const out = new T.BufferGeometry();
  out.setIndex(new T.BufferAttribute(idx, 1));
  out.setAttribute("position", new T.BufferAttribute(pos, 3));
  out.setAttribute("normal", new T.BufferAttribute(norm, 3));
  out.setAttribute("aPart", new T.BufferAttribute(part, 1));
  return out;
}

/** Creates a realistic QFP IC package: matte black epoxy die + 24 silver gull-wing pins around all 4 sides. */
function makeQfpBase(): T.BufferGeometry {
  const parts: PartDef[] = [];
  const body = new T.BoxGeometry(1.0, 1.0, 0.34);
  body.translate(0, 0, 0.22);
  parts.push({ geo: body, partId: 0 });

  // Pin-1 laser-etched orientation dot
  const dot = new T.CylinderGeometry(0.06, 0.06, 0.02, 8);
  dot.rotateX(Math.PI / 2);
  dot.translate(-0.34, 0.34, 0.395);
  parts.push({ geo: dot, partId: 1 });

  // Metallic silver gull-wing leads protruding from all 4 sides down to PCB pads
  const pinsPerSide = 6;
  for (let i = 0; i < pinsPerSide; i++) {
    const f = -0.36 + (i / (pinsPerSide - 1)) * 0.72;
    const pTop = new T.BoxGeometry(0.065, 0.24, 0.07);
    pTop.translate(f, 0.56, 0.055);
    parts.push({ geo: pTop, partId: 1 });

    const pBot = new T.BoxGeometry(0.065, 0.24, 0.07);
    pBot.translate(f, -0.56, 0.055);
    parts.push({ geo: pBot, partId: 1 });

    const pLeft = new T.BoxGeometry(0.24, 0.065, 0.07);
    pLeft.translate(-0.56, f, 0.055);
    parts.push({ geo: pLeft, partId: 1 });

    const pRight = new T.BoxGeometry(0.24, 0.065, 0.07);
    pRight.translate(0.56, f, 0.055);
    parts.push({ geo: pRight, partId: 1 });
  }
  return mergeParts(parts);
}

/** Creates a realistic Cylindrical Aluminum Electrolytic Capacitor (dark sleeve + brushed silver cap + base). */
function makeCapacitorBase(): T.BufferGeometry {
  const parts: PartDef[] = [];
  // Black molded mounting base
  const base = new T.BoxGeometry(0.96, 0.96, 0.14);
  base.translate(0, 0, 0.07);
  parts.push({ geo: base, partId: 0 });

  // Matte-dark insulated cylinder sleeve
  const cyl = new T.CylinderGeometry(0.43, 0.43, 0.88, 14);
  cyl.rotateX(Math.PI / 2);
  cyl.translate(0, 0, 0.56);
  parts.push({ geo: cyl, partId: 0 });

  // Brushed metallic silver aluminum top cap
  const cap = new T.CylinderGeometry(0.41, 0.43, 0.1, 14);
  cap.rotateX(Math.PI / 2);
  cap.translate(0, 0, 1.04);
  parts.push({ geo: cap, partId: 1 });

  return mergeParts(parts);
}

/** Creates a realistic two-tone SMD Resistor/MLCC Capacitor (dark body + bright tin-silver solder end caps). */
function makeSmdBase(): T.BufferGeometry {
  const parts: PartDef[] = [];
  const body = new T.BoxGeometry(0.62, 0.5, 0.32);
  body.translate(0, 0, 0.16);
  parts.push({ geo: body, partId: 0 });

  const capL = new T.BoxGeometry(0.2, 0.52, 0.34);
  capL.translate(-0.4, 0, 0.17);
  parts.push({ geo: capL, partId: 1 });

  const capR = new T.BoxGeometry(0.2, 0.52, 0.34);
  capR.translate(0.4, 0, 0.17);
  parts.push({ geo: capR, partId: 1 });

  return mergeParts(parts);
}

function makeInstancedHardware(
  baseGeo: T.BufferGeometry,
  cells: number[],
  scales: number[],
  rots: number[],
  rnds: number[],
  liftH: number[],
): T.InstancedBufferGeometry {
  const g = new T.InstancedBufferGeometry();
  g.index = baseGeo.index;
  g.setAttribute("position", baseGeo.attributes.position);
  g.setAttribute("normal", baseGeo.attributes.normal);
  g.setAttribute("aPart", baseGeo.attributes.aPart);
  g.setAttribute("aCell", new T.InstancedBufferAttribute(new Float32Array(cells), 2));
  g.setAttribute("aScale", new T.InstancedBufferAttribute(new Float32Array(scales), 3));
  g.setAttribute("aRot", new T.InstancedBufferAttribute(new Float32Array(rots), 1));
  g.setAttribute("aRnd", new T.InstancedBufferAttribute(new Float32Array(rnds), 4));
  g.setAttribute("aLift", new T.InstancedBufferAttribute(new Float32Array(liftH), 1));
  g.instanceCount = cells.length / 2;
  return g;
}

export interface MotherboardHardware {
  qfpGeo: T.InstancedBufferGeometry;
  capGeo: T.InstancedBufferGeometry;
  smdGeo: T.InstancedBufferGeometry;
  staticGroup: T.Group;
  vrmGroup: T.Group;
  enclaveGroup: T.Group;
  beamGroup: T.Group;
  liftPostsGroup: T.Group;
  shelfGlowMat: T.MeshBasicMaterial;
  cpuDieGroup: T.Group;
  dieEdgeMat: T.MeshStandardMaterial;
  enclaveUniforms: { uT: { value: number }; uScr: { value: number }; uGlow: { value: T.Vector3 } };
}

export function createMotherboardHardware(
  gw: number,
  gh: number,
  y0: number,
  dieCX: number,
  dieCY: number,
  dieHalf: number,
  isReservedCell: (cx: number, cy: number) => boolean,
): MotherboardHardware {
  let seed = 4099;
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const qCells: number[] = [];
  const qScales: number[] = [];
  const qRots: number[] = [];
  const qRnds: number[] = [];
  const qLift: number[] = [];

  const cCells: number[] = [];
  const cScales: number[] = [];
  const cRots: number[] = [];
  const cRnds: number[] = [];
  const cLift: number[] = [];

  const sCells: number[] = [];
  const sScales: number[] = [];
  const sRots: number[] = [];
  const sRnds: number[] = [];
  const sLift: number[] = [];

  // 1. Place neat authentic VRM Capacitor Banks flanking left & right of CPU socket!
  for (let i = 0; i < 9; i++) {
    const cy = dieCY - 12.5 + i * 3.1;
    // Left VRM bank
    cCells.push(dieCX - dieHalf - 4.2, cy);
    cScales.push(1.35, 1.35, 1.45);
    cRots.push(0);
    cRnds.push(R(), R(), R(), R());
    cLift.push(6 + R() * 5);

    // Right VRM / Memory capacitor bank
    if (i % 2 === 0) {
      cCells.push(dieCX + dieHalf + 4.4, cy);
      cScales.push(1.25, 1.25, 1.35);
      cRots.push(0);
      cRnds.push(R(), R(), R(), R());
      cLift.push(6 + R() * 5);
    }
  }

  // 2. Place structured QFP controller chips, secondary capacitors, and neat SMD arrays across the PCB
  const step = 3.2;
  for (let y = -gh / 2 + 4; y < gh / 2 - 4; y += step) {
    for (let x = -gw / 2 + 4; x < gw / 2 - 4; x += step) {
      if (isReservedCell(x, y)) continue;
      // Avoid colliding with the VRM heatsink & capacitor banks right beside CPU socket
      if (Math.abs(x - (dieCX - dieHalf - 8.2)) < 5.2 && Math.abs(y - dieCY) < 15) continue;
      if (Math.abs(x - (dieCX + dieHalf + 4.5)) < 2.2 && Math.abs(y - dieCY) < 14) continue;

      const roll = R();
      if (roll < 0.36) continue;

      const jx = x + (R() - 0.5) * 0.5;
      const jy = y + (R() - 0.5) * 0.5;
      if (isReservedCell(jx, jy)) continue;

      if (roll > 0.89) {
        // Authentic QFP Microcontroller / Chipset IC with 24 gull-wing silver pins
        const sz = 2.1 + R() * 1.4;
        qCells.push(jx, jy);
        qScales.push(sz, sz, 1.15 + R() * 0.5);
        qRots.push(Math.floor(R() * 4) * (Math.PI / 2));
        qRnds.push(R(), R(), R(), R());
        qLift.push(7 + R() * 10);
      } else if (roll > 0.78) {
        // Solid aluminum electrolytic capacitor
        const sz = 1.1 + R() * 0.35;
        cCells.push(jx, jy);
        cScales.push(sz, sz, 1.1 + R() * 0.45);
        cRots.push(0);
        cRnds.push(R(), R(), R(), R());
        cLift.push(5 + R() * 8);
      } else {
        // Neat SMD resistor / ceramic capacitor (in pairs or singles, strictly 0° or 90° PCB alignment!)
        const horiz = R() > 0.5 ? 0 : Math.PI / 2;
        const count = R() > 0.55 ? 2 : 1;
        for (let k = 0; k < count; k++) {
          const ox = horiz === 0 ? 0 : k * 0.9;
          const oy = horiz === 0 ? k * 0.9 : 0;
          sCells.push(jx + ox, jy + oy);
          sScales.push(1.05 + R() * 0.35, 0.85, 0.9 + R() * 0.3);
          sRots.push(horiz);
          sRnds.push(R(), R(), R(), R());
          sLift.push(3.5 + R() * 6);
        }
      }
    }
  }

  /* ---------- STATIC HERO MOTHERBOARD HARDWARE (CPU Socket Clamp, VRM Heatsinks, Physical PCIe x16 Slot) ---------- */
  const staticGroup = new T.Group();

  const gunmetalMat = new T.MeshStandardMaterial({
    color: "#151820",
    metalness: 0.88,
    roughness: 0.28,
    envMapIntensity: 1.1,
  });
  const blackPolymerMat = new T.MeshStandardMaterial({
    color: "#0b0d11",
    metalness: 0.15,
    roughness: 0.52,
    envMapIntensity: 0.65,
  });
  const silverSteelMat = new T.MeshStandardMaterial({
    color: "#9aa4b2",
    metalness: 0.92,
    roughness: 0.24,
    envMapIntensity: 1.25,
  });
  const goldMat = new T.MeshStandardMaterial({
    color: "#cfa95b",
    metalness: 0.92,
    roughness: 0.24,
    envMapIntensity: 1.2,
  });

  // A. Central Silicon CPU Retention Socket Bracket (framing the neon-blue "T" chip)
  const cpuGroup = new T.Group();
  cpuGroup.position.set(dieCX, dieCY, 0);
  const fh = dieHalf + 0.55;
  const bt = 0.85;
  const bh = 0.52;
  const addBar = (w: number, h: number, x: number, y: number) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, bh), gunmetalMat);
    m.position.set(x, y, bh * 0.5);
    m.castShadow = m.receiveShadow = true;
    cpuGroup.add(m);
  };
  addBar(fh * 2 + bt, bt, 0, fh);
  addBar(fh * 2 + bt, bt, 0, -fh);
  addBar(bt, fh * 2 - bt, -fh, 0);
  addBar(bt, fh * 2 - bt, fh, 0);

  // Inner metallic silver retention lip
  const lipGeoH = new T.BoxGeometry(fh * 2 - 0.8, 0.16, 0.58);
  const lipTop = new T.Mesh(lipGeoH, silverSteelMat);
  lipTop.position.set(0, fh - 0.42, 0.29);
  const lipBot = new T.Mesh(lipGeoH, silverSteelMat);
  lipBot.position.set(0, -fh + 0.42, 0.29);
  cpuGroup.add(lipTop, lipBot);

  // 4 realistic hex retention screws at corners of the CPU socket
  const screwGeo = new T.CylinderGeometry(0.62, 0.68, 0.72, 6);
  screwGeo.rotateX(Math.PI / 2);
  [
    [-fh, fh],
    [fh, fh],
    [-fh, -fh],
    [fh, -fh],
  ].forEach(([cx, cy]) => {
    const s = new T.Mesh(screwGeo, silverSteelMat);
    s.position.set(cx, cy, 0.36);
    s.castShadow = true;
    cpuGroup.add(s);
  });
  staticGroup.add(cpuGroup);

  // B. Slotted Anodized Aluminum VRM Heatsink Fin Block (separate group so it elevates cleanly in CAD exploded-view!)
  const vrmGroup = new T.Group();
  vrmGroup.position.set(dieCX - dieHalf - 9.2, dieCY, 0);
  const hsBase = new T.Mesh(new T.BoxGeometry(4.6, 26.0, 0.85), gunmetalMat);
  hsBase.position.set(0, 0, 0.425);
  hsBase.castShadow = hsBase.receiveShadow = true;
  vrmGroup.add(hsBase);
  for (let i = -8; i <= 8; i++) {
    const fin = new T.Mesh(new T.BoxGeometry(4.5, 0.55, 1.45), gunmetalMat);
    fin.position.set(0, i * 1.48, 1.15);
    fin.castShadow = fin.receiveShadow = true;
    vrmGroup.add(fin);
  }
  // Subtle brushed aluminum accent ridge along top of heatsink
  const ridge = new T.Mesh(new T.BoxGeometry(0.45, 25.4, 0.2), silverSteelMat);
  ridge.position.set(1.7, 0, 1.92);
  vrmGroup.add(ridge);

  // C. Physical 3D PCIe x16 Slot Connector right at y = y0 (where every 3D project screen emerges!)
  const pcieGroup = new T.Group();
  pcieGroup.position.set(0, y0, 0);
  const slotLen = 48.4;
  // Front & back polymer connector walls with recessed channel in the middle
  const frontWall = new T.Mesh(new T.BoxGeometry(slotLen, 0.65, 1.2), blackPolymerMat);
  frontWall.position.set(0, -0.78, 0.6);
  frontWall.castShadow = frontWall.receiveShadow = true;
  const backWall = new T.Mesh(new T.BoxGeometry(slotLen, 0.65, 1.2), blackPolymerMat);
  backWall.position.set(0, 0.78, 0.6);
  backWall.castShadow = backWall.receiveShadow = true;
  // Steel EMI armor shielding wrap around outer PCIe slot walls (like real Gen5 motherboards!)
  const armorFront = new T.Mesh(new T.BoxGeometry(slotLen + 0.5, 0.14, 1.05), silverSteelMat);
  armorFront.position.set(0, -1.14, 0.52);
  const armorBack = new T.Mesh(new T.BoxGeometry(slotLen + 0.5, 0.14, 1.05), silverSteelMat);
  armorBack.position.set(0, 1.14, 0.52);
  // End-caps & retention latch tab
  const capL = new T.Mesh(new T.BoxGeometry(1.1, 2.2, 1.2), blackPolymerMat);
  capL.position.set(-slotLen / 2, 0, 0.6);
  const capR = new T.Mesh(new T.BoxGeometry(1.6, 2.4, 1.45), blackPolymerMat);
  capR.position.set(slotLen / 2 + 0.4, 0, 0.72);
  // Gold contact pin strip along front edge of PCIe slot
  const goldStrip = new T.Mesh(new T.BoxGeometry(slotLen - 2.4, 0.25, 0.24), goldMat);
  goldStrip.position.set(0, -1.35, 0.12);
  pcieGroup.add(frontWall, backWall, armorFront, armorBack, capL, capR, goldStrip);
  staticGroup.add(pcieGroup);

  // D. 3D Movable Silicon "T" CPU Die Body (machined dark silicon-titanium substrate + glowing chamfer + gold LGA underside)
  // Top glowing "T" silicon surface is mounted onto this group in scene.ts with exact world-matched UVs!
  const cpuDieGroup = new T.Group();
  cpuDieGroup.position.set(dieCX, dieCY, 0);
  const dieSide = dieHalf * 2 - 0.18; // 31.42 — seats seamlessly flush inside the steel retention socket
  const dieBody = new T.Mesh(new T.BoxGeometry(dieSide - 0.12, dieSide - 0.12, 1.12), gunmetalMat);
  dieBody.position.set(0, 0, -0.57);
  dieBody.castShadow = true;
  const dieEdgeMat = new T.MeshStandardMaterial({
    color: "#1b2844",
    emissive: "#2f7cff",
    emissiveIntensity: 0.0,
    metalness: 0.85,
    roughness: 0.22,
  });
  const dieEdge = new T.Mesh(new T.BoxGeometry(dieSide + 0.04, dieSide + 0.04, 0.16), dieEdgeMat);
  dieEdge.position.set(0, 0, -0.34);
  const lgaUnderside = new T.Mesh(new T.PlaneGeometry(dieSide - 1.4, dieSide - 1.4), goldMat);
  lgaUnderside.rotation.x = Math.PI;
  lgaUnderside.position.set(0, 0, -1.14);
  cpuDieGroup.add(dieBody, dieEdge, lgaUnderside);

  // E. Recessed 3D Hardware Enclave Vault Chamber (revealed directly inside the CPU socket when the Silicon Die lifts!)
  const enclaveGroup = new T.Group();
  enclaveGroup.position.set(dieCX, dieCY, 0);
  enclaveGroup.visible = false;

  const enclaveUniforms = {
    uT: { value: 0 },
    uScr: { value: 0 },
    uGlow: { value: new T.Vector3(0.42, 0.48, 1.0) },
  };

  const pitW = dieHalf * 2 - 0.12; // 31.48
  const pitDepth = 11.5;
  const pitWallMat = new T.MeshStandardMaterial({
    color: "#090c14",
    metalness: 0.78,
    roughness: 0.36,
    envMapIntensity: 0.8,
  });
  // 4 armored recessed pit walls descending from z = 0 to z = -11.5
  const addPitWall = (w: number, h: number, x: number, y: number) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, pitDepth), pitWallMat);
    m.position.set(x, y, -pitDepth * 0.5);
    enclaveGroup.add(m);
  };
  addPitWall(pitW + 0.8, 0.55, 0, pitW * 0.5 + 0.2);
  addPitWall(pitW + 0.8, 0.55, 0, -pitW * 0.5 - 0.2);
  addPitWall(0.55, pitW + 0.8, -pitW * 0.5 - 0.2, 0);
  addPitWall(0.55, pitW + 0.8, pitW * 0.5 + 0.2, 0);

  // 3 stepped recessed metallic gold/indigo contact-bus shelves descending inside the socket chamber
  const shelfGlowMat = new T.MeshBasicMaterial({ color: "#4e8eff", transparent: true, opacity: 0 });
  [-2.2, -5.0, -7.8].forEach((zLvl, idx) => {
    const inset = 0.45 + idx * 0.45;
    const sw = pitW - inset * 2;
    const mat = idx === 0 ? goldMat : shelfGlowMat;
    const thick = idx === 0 ? 0.36 : 0.14;
    const hBar = new T.BoxGeometry(sw, thick, 0.22);
    const vBar = new T.BoxGeometry(thick, sw, 0.22);
    const t = new T.Mesh(hBar, mat);
    t.position.set(0, sw * 0.5, zLvl);
    const b = new T.Mesh(hBar, mat);
    b.position.set(0, -sw * 0.5, zLvl);
    const l = new T.Mesh(vBar, mat);
    l.position.set(-sw * 0.5, 0, zLvl);
    const r = new T.Mesh(vBar, mat);
    r.position.set(sw * 0.5, 0, zLvl);
    enclaveGroup.add(t, b, l, r);
  });

  // Glowing encrypted AES-256 Hardware Enclave Silicon Core Floor at bottom of pit (z = -11.2)
  const enclaveFloorMat = new T.ShaderMaterial({
    uniforms: enclaveUniforms,
    vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 vUv;uniform float uT,uScr;uniform vec3 uGlow;
 void main(){
   vec2 p=(vUv-.5)*2.;
   float r=length(p);
   float boxD=max(abs(p.x),abs(p.y));
   // Fine gold/indigo LGA contact pin matrix across the vault floor
   vec2 grid=fract(vUv*24.)-.5;
   float pinDot=smoothstep(.24,.08,length(grid))*smoothstep(.98,.65,boxD);
   // Concentric rotating AES-256 encrypted security rings + 8 radial bus spokes
   float a=atan(p.y,p.x+1e-5);
   float ring1=exp(-abs(r-.30)*36.)*(.65+.35*sin(a*6.+uT*2.6));
   float ring2=exp(-abs(r-.56)*28.)*(.6+.4*sin(a*8.-uT*1.9));
   float ring3=exp(-abs(boxD-.78)*26.);
   float spoke=pow(max(abs(cos(a*4.)),1e-4),28.)*smoothstep(.22,.82,r)*(1.-smoothstep(.80,.95,boxD));
   float core=exp(-r*r*10.5)*1.65;
   vec3 indigo=mix(vec3(.22,.46,1.0),uGlow,.55);
   vec3 cyan=vec3(.32,.86,1.0);
   vec3 gold=vec3(.92,.72,.30);
   vec3 col=vec3(.010,.015,.030);
   col+=gold*pinDot*.34;
   col+=indigo*(ring2*1.45+ring3*1.25+spoke*.85);
   col+=cyan*(ring1*1.85+core*1.55);
   // Smooth ignition strictly AFTER CPU die begins lifting and full extinguish BEFORE docking!
   gl_FragColor=vec4(col*smoothstep(.10,.52,uScr),1.);
 }`,
  });
  const enclaveFloor = new T.Mesh(new T.PlaneGeometry(pitW, pitW), enclaveFloorMat);
  enclaveFloor.position.set(0, 0, -pitDepth + 0.3);
  enclaveGroup.add(enclaveFloor);

  // 4 physical telescoping dark-titanium mechanical actuator rods strictly underneath the lifting CPU Die (never poke through!)
  const liftPostsGroup = new T.Group();
  liftPostsGroup.position.set(dieCX, dieCY, -1.2);
  liftPostsGroup.visible = false;
  const postGeo = new T.CylinderGeometry(0.24, 0.3, 1.0, 10);
  postGeo.rotateX(Math.PI / 2);
  postGeo.translate(0, 0, 0.5); // base at z = 0, extends upward to z = +1.0 when scaled in Z!
  const pOff = pitW * 0.5 - 1.3;
  [
    [-pOff, pOff],
    [pOff, pOff],
    [-pOff, -pOff],
    [pOff, -pOff],
  ].forEach(([px, py]) => {
    const rod = new T.Mesh(postGeo, silverSteelMat);
    rod.position.set(px, py, 0);
    liftPostsGroup.add(rod);
  });

  // 4 upward volumetric light-curtain shafts rising strictly from inside the socket pit (scale.z tracks CPU Die elevation!)
  const beamGroup = new T.Group();
  beamGroup.position.set(dieCX, dieCY, -8.2);
  beamGroup.visible = false;
  const beamMat = new T.ShaderMaterial({
    uniforms: enclaveUniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 vUv;uniform float uT,uScr;uniform vec3 uGlow;
 void main(){
   float uy=clamp(vUv.y,0.,1.);
   float ux=clamp(vUv.x,0.,1.);
   float hFade=smoothstep(0.,.14,ux)*smoothstep(1.,.86,ux);
   float invY=max(1.-uy,1e-4);
   float vFade=smoothstep(0.,.20,uy)*pow(invY,1.6);
   float rays=.74+.26*sin(ux*34.+uT*1.3)*cos(ux*17.-uT*.8);
   vec3 col=mix(vec3(.24,.50,1.0),uGlow,.45)+vec3(.14,.32,.46)*pow(invY,2.1);
   float a=hFade*vFade*rays*smoothstep(.14,.62,uScr)*.48;
   gl_FragColor=vec4(col*a,1.);
 }`,
  });
  const beamH = 15.0;
  const beamW = pitW - 0.5;
  const beamGeo = new T.PlaneGeometry(beamW, beamH);
  beamGeo.translate(0, beamH * 0.5, 0); // anchored cleanly at bottom z = 0 so scale.z grows upward from the pit floor!
  const addBeam = (x: number, y: number, rz: number, tiltX: number) => {
    const g = new T.Group();
    g.position.set(x, y, 0);
    g.rotation.z = rz;
    const m = new T.Mesh(beamGeo, beamMat);
    m.rotation.x = Math.PI / 2 + tiltX;
    g.add(m);
    beamGroup.add(g);
  };
  const bOff = pitW * 0.5 - 0.35;
  addBeam(0, bOff, 0, -0.06);
  addBeam(0, -bOff, Math.PI, -0.06);
  addBeam(bOff, 0, -Math.PI / 2, -0.06);
  addBeam(-bOff, 0, Math.PI / 2, -0.06);

  return {
    qfpGeo: makeInstancedHardware(makeQfpBase(), qCells, qScales, qRots, qRnds, qLift),
    capGeo: makeInstancedHardware(makeCapacitorBase(), cCells, cScales, cRots, cRnds, cLift),
    smdGeo: makeInstancedHardware(makeSmdBase(), sCells, sScales, sRots, sRnds, sLift),
    staticGroup,
    vrmGroup,
    enclaveGroup,
    beamGroup,
    liftPostsGroup,
    shelfGlowMat,
    cpuDieGroup,
    dieEdgeMat,
    enclaveUniforms,
  };
}
