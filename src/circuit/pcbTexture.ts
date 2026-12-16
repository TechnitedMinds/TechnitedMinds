import * as T from "three";

/**
 * Generates photorealistic matte-black PCB surface maps (2048x1536):
 *
 * 1. `pcbMap` (RGBA):
 *    - R: Copper trace & pad mask (0 = FR-4 matte-black solder mask, 1 = raised copper trace/pad)
 *    - G: Electrical circuit activation order (0.02 outer rails -> 0.54 CPU socket pins -> 0.98 final T-logo nodes)
 *    - B: Region ID (0.10 = bundled outer PCB buses, 0.50 = PCIe data bus & CPU pin ring, 1.0 = Technited Minds neon-blue "T")
 *
 * 2. `detailMap` (RGBA):
 *    - R: Crisp white/silver PCB silkscreen markings (U1, C14, R22, PCIe_X16, courtyard outlines, pin-1 triangles, fiducials)
 *    - G: ENIG metallic gold pads, via rings, mounting-hole ground teeth, and CPU/PCIe gold contact fingers
 *    - B: FR-4 woven fiberglass micro-grain & subtle dark copper ground-pour zones
 *
 * 3. `helloMap`: Clean circuit-etched "HELLO" mask for the Contact stop.
 */

export interface PcbTextures {
  pcbMap: T.CanvasTexture;
  detailMap: T.CanvasTexture;
  helloMap: T.CanvasTexture;
  dieCX: number;
  dieCY: number;
  dieHalf: number;
  isReservedCell: (cx: number, cy: number) => boolean;
}

const W = 2048;
const H = 1536;

function mulberry(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawProgressiveTrace(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  width: number,
  t0: number,
  t1: number,
  regionB: number,
) {
  if (pts.length < 2) return;
  let total = 0;
  const lens: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    lens.push(d);
    total += d;
  }
  if (total < 1) return;

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = width;

  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const segLen = lens[i];
    const a = t0 + (t1 - t0) * (acc / total);
    const b = t0 + (t1 - t0) * ((acc + segLen) / total);
    acc += segLen;

    const g0 = Math.round(Math.max(4, Math.min(252, a * 255)));
    const g1 = Math.round(Math.max(4, Math.min(252, b * 255)));
    const bv = Math.round(regionB * 255);

    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, `rgb(255,${g0},${bv})`);
    grad.addColorStop(1, `rgb(255,${g1},${bv})`);
    ctx.strokeStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
}

function drawCopperPad(
  pcbCtx: CanvasRenderingContext2D,
  detCtx: CanvasRenderingContext2D | null,
  x: number,
  y: number,
  r: number,
  order: number,
  regionB: number,
  goldRing = false,
) {
  const g = Math.round(Math.max(4, Math.min(252, order * 255)));
  const b = Math.round(regionB * 255);
  pcbCtx.fillStyle = `rgb(255,${g},${b})`;
  pcbCtx.beginPath();
  pcbCtx.arc(x, y, r, 0, Math.PI * 2);
  pcbCtx.fill();

  if (r >= 4.5) {
    pcbCtx.fillStyle = `rgb(24,${g},${b})`;
    pcbCtx.beginPath();
    pcbCtx.arc(x, y, r * 0.38, 0, Math.PI * 2);
    pcbCtx.fill();
  }

  if (goldRing && detCtx) {
    detCtx.strokeStyle = "rgb(0,235,0)";
    detCtx.lineWidth = Math.max(1.5, r * 0.42);
    detCtx.beginPath();
    detCtx.arc(x, y, r * 0.72, 0, Math.PI * 2);
    detCtx.stroke();
  }
}

export function createPcbTextures(gw: number, gh: number, y0: number): PcbTextures {
  const pcbCv = document.createElement("canvas");
  pcbCv.width = W;
  pcbCv.height = H;
  const ctx = pcbCv.getContext("2d")!;
  ctx.fillStyle = "rgb(0,0,0)";
  ctx.fillRect(0, 0, W, H);

  const detCv = document.createElement("canvas");
  detCv.width = W;
  detCv.height = H;
  const dtx = detCv.getContext("2d")!;
  dtx.fillStyle = "rgb(0,0,0)";
  dtx.fillRect(0, 0, W, H);

  const toX = (wx: number) => ((wx + gw / 2) / gw) * W;
  const toY = (wy: number) => (1 - (wy + gh / 2) / gh) * H;
  const scaleX = W / gw;
  const scaleY = H / gh;

  const dieCX = 2.0;
  const dieCY = -4.5;
  const dieHalf = 16.0;
  const rand = mulberry(9021);

  /* ---------- 1. FR-4 FIBERGLASS MICRO-WEAVE & GROUND-POUR ZONES (detailMap Blue channel) ---------- */
  dtx.strokeStyle = "rgba(0,0,180,0.22)";
  dtx.lineWidth = 1;
  for (let y = 0; y < H; y += 10) {
    dtx.beginPath();
    dtx.moveTo(0, y);
    dtx.lineTo(W, y);
    dtx.stroke();
  }
  for (let x = 0; x < W; x += 10) {
    dtx.beginPath();
    dtx.moveTo(x, 0);
    dtx.lineTo(x, H);
    dtx.stroke();
  }
  // Subtle geometric copper ground-pour islands across the board
  for (let i = 0; i < 24; i++) {
    const gx = rand() * W;
    const gy = rand() * H;
    const rw = 80 + rand() * 220;
    const rh = 60 + rand() * 160;
    dtx.fillStyle = "rgba(0,0,140,0.35)";
    dtx.beginPath();
    dtx.roundRect(gx, gy, rw, rh, 8);
    dtx.fill();
  }

  /* ---------- 2. REALISTIC BUNDLED PARALLEL PCB BUS TRACES (4-8 tight parallel lanes + 45° miters) ---------- */
  // Left horizontal 6-lane DDR/Memory Bus entering left edge of CPU socket
  for (let lane = 0; lane < 7; lane++) {
    const off = (lane - 3) * 1.15;
    const startY = dieCY + off - 4.5;
    const endY = dieCY + off * 1.4;
    const bend1 = dieCX - dieHalf - 16 - lane * 0.9;
    const bend2 = bend1 + Math.abs(endY - startY) * 0.8;
    const pts: [number, number][] = [
      [toX(-gw * 0.48), toY(startY)],
      [toX(bend1), toY(startY)],
      [toX(bend2), toY(endY)],
      [toX(dieCX - dieHalf - 0.5), toY(endY)],
    ];
    drawProgressiveTrace(ctx, pts, 2.3, 0.04 + lane * 0.015, 0.48 + lane * 0.01, 0.12);
    drawCopperPad(ctx, dtx, toX(dieCX - dieHalf - 0.5), toY(endY), 4.2, 0.48 + lane * 0.01, 0.5, true);
  }

  // Right horizontal 7-lane High-Speed I/O Bus with authentic serpentine length-matching meander!
  for (let lane = 0; lane < 7; lane++) {
    const off = (lane - 3) * 1.15;
    const yLane = dieCY + off * 1.35;
    const xStart = gw * 0.48;
    const xMeander = dieCX + dieHalf + 14 + lane * 1.0;
    const pts: [number, number][] = [
      [toX(xStart), toY(yLane + 3.5)],
      [toX(xMeander + 10), toY(yLane + 3.5)],
      [toX(xMeander + 6.5), toY(yLane)],
    ];
    // Add authentic PCB serpentine squiggle on inner lanes
    if (lane >= 1 && lane <= 5) {
      const sq = 1.6;
      pts.push(
        [toX(xMeander + 4.5), toY(yLane)],
        [toX(xMeander + 4.5), toY(yLane + sq)],
        [toX(xMeander + 3.0), toY(yLane + sq)],
        [toX(xMeander + 3.0), toY(yLane - sq)],
        [toX(xMeander + 1.5), toY(yLane - sq)],
        [toX(xMeander + 1.5), toY(yLane)],
      );
    }
    pts.push([toX(dieCX + dieHalf + 0.5), toY(yLane)]);
    drawProgressiveTrace(ctx, pts, 2.3, 0.05 + lane * 0.015, 0.5 + lane * 0.01, 0.12);
    drawCopperPad(ctx, dtx, toX(dieCX + dieHalf + 0.5), toY(yLane), 4.2, 0.5 + lane * 0.01, 0.5, true);
  }

  // Bottom 8-lane Power & Chipset Bus feeding up into bottom edge of CPU socket
  for (let lane = 0; lane < 8; lane++) {
    const off = (lane - 3.5) * 1.5;
    const sx = dieCX + off * 1.9;
    const tx = dieCX + off * 1.35;
    const yMid = dieCY - dieHalf - 11 - (lane % 4) * 1.1;
    const pts: [number, number][] = [
      [toX(sx), toY(-gh * 0.47)],
      [toX(sx), toY(yMid)],
      [toX(tx), toY(yMid + Math.abs(tx - sx) * 0.9)],
      [toX(tx), toY(dieCY - dieHalf - 0.5)],
    ];
    drawProgressiveTrace(ctx, pts, 2.5, 0.03 + lane * 0.012, 0.49 + lane * 0.008, 0.12);
    drawCopperPad(ctx, dtx, toX(tx), toY(dieCY - dieHalf - 0.5), 4.2, 0.49, 0.5, true);
  }

  // Diagonal upper-left and upper-right VRM power buses
  for (let side = -1; side <= 1; side += 2) {
    for (let lane = 0; lane < 5; lane++) {
      const startX = side * (gw * 0.44);
      const startY = y0 + 10 + lane * 1.4;
      const midX = dieCX + side * (dieHalf + 11 + lane * 1.2);
      const endX = dieCX + side * (dieHalf + 0.5);
      const endY = dieCY + 7 + lane * 1.35;
      const pts: [number, number][] = [
        [toX(startX), toY(startY)],
        [toX(midX), toY(startY)],
        [toX(midX), toY(endY)],
        [toX(endX), toY(endY)],
      ];
      drawProgressiveTrace(ctx, pts, 2.2, 0.06 + lane * 0.015, 0.46 + lane * 0.01, 0.1);
      drawCopperPad(ctx, dtx, toX(midX), toY(startY), 3.8, 0.25, 0.12, true);
    }
  }

  // 22-Lane High-Speed Parallel PCIe x16 Bus: Central CPU Socket Top Edge -> Physical 3D PCIe x16 Slot (y = y0)!
  for (let lane = -10; lane <= 10; lane++) {
    const bx = dieCX + lane * 1.18;
    const slotX = lane * 2.05;
    const yBreak1 = dieCY + dieHalf + 2.4;
    const yBreak2 = y0 - 2.6;
    const pts: [number, number][] = [
      [toX(bx), toY(dieCY + dieHalf + 0.3)],
      [toX(bx), toY(yBreak1)],
      [toX(slotX), toY(yBreak2)],
      [toX(slotX), toY(y0)],
    ];
    drawProgressiveTrace(ctx, pts, 2.7, 0.42, 0.58, 0.5);
    drawCopperPad(ctx, dtx, toX(slotX), toY(y0 - 1.15), 4.0, 0.58, 0.55, true);
  }

  // Ground stitching via arrays (dense rows of authentic tiny ENIG gold vias along buses & board edges)
  for (let i = 0; i < 160; i++) {
    const vx = (rand() - 0.5) * gw * 0.88;
    const vy = (rand() - 0.5) * gh * 0.86;
    if (Math.abs(vx - dieCX) < dieHalf + 2.5 && Math.abs(vy - dieCY) < dieHalf + 2.5) continue;
    if (Math.abs(vy - y0) < 3.2 && Math.abs(vx) < 26) continue;
    drawCopperPad(ctx, dtx, toX(vx), toY(vy), 3.2, 0.12 + rand() * 0.35, 0.08, true);
  }

  // Secondary realistic micro-traces connecting peripheral SMD islands
  for (let k = 0; k < 56; k++) {
    const px = (rand() - 0.5) * gw * 0.84;
    const py = (rand() - 0.5) * gh * 0.82;
    if (Math.abs(px - dieCX) < dieHalf + 3.2 && Math.abs(py - dieCY) < dieHalf + 3.2) continue;
    if (Math.abs(py - y0) < 3.5 && Math.abs(px) < 26) continue;
    const dx1 = (3 + rand() * 8) * (rand() > 0.5 ? 1 : -1);
    const dy2 = (2.5 + rand() * 7) * (rand() > 0.5 ? 1 : -1);
    const pts: [number, number][] = [
      [toX(px), toY(py)],
      [toX(px + dx1), toY(py)],
      [toX(px + dx1 + Math.sign(dx1) * Math.abs(dy2) * 0.6), toY(py + dy2)],
    ];
    const t0 = 0.08 + rand() * 0.25;
    drawProgressiveTrace(ctx, pts, 2.0, t0, t0 + 0.22, 0.08);
    drawCopperPad(ctx, dtx, pts[0][0], pts[0][1], 3.6, t0, 0.1, true);
    drawCopperPad(ctx, dtx, pts[2][0], pts[2][1], 3.8, t0 + 0.22, 0.1, true);
  }

  /* ---------- 3. REALISTIC PCB SILKSCREEN MARKINGS & MOUNTING HOLE GROUND RINGS (detailMap Red/Green) ---------- */
  dtx.strokeStyle = "rgba(230,0,0,0.72)";
  dtx.fillStyle = "rgba(230,0,0,0.78)";
  dtx.font = '600 13px "Consolas","Courier New",monospace';
  dtx.textAlign = "left";
  dtx.textBaseline = "middle";

  // Authentic PCB engineering annotations around the board
  const silkLabels: [number, number, string][] = [
    [dieCX - dieHalf - 1.0, dieCY + dieHalf + 2.4, "U1  TM_CORE_SOC"],
    [dieCX + dieHalf - 9.0, dieCY - dieHalf - 2.3, "REV 2.4  ·  6-LAYER"],
    [-23.5, y0 + 2.7, "J1  PCIe_X16_GEN5"],
    [13.5, y0 + 2.7, "CLK_100M  DIFF_PAIR"],
    [-34, -18, "U4  VRM_PWM"],
    [28, -16, "U7  DDR5_PHY"],
    [-36, 4, "L1  2.2uH"],
    [32, 8, "J4  AUX_PWR +12V"],
    [-26, -26, "GND_PLANE_0"],
    [22, -26, "SPI_FLASH  U9"],
  ];
  for (const [lx, ly, lbl] of silkLabels) {
    dtx.fillText(lbl, toX(lx), toY(ly));
  }

  // Tiny authentic component designators (R1..R18, C1..C18) & silkscreen courtyard boxes
  for (let i = 0; i < 36; i++) {
    const sx = (rand() - 0.5) * gw * 0.8;
    const sy = (rand() - 0.5) * gh * 0.76;
    if (Math.abs(sx - dieCX) < dieHalf + 4 && Math.abs(sy - dieCY) < dieHalf + 4) continue;
    if (Math.abs(sy - y0) < 4 && Math.abs(sx) < 26) continue;
    const x = toX(sx);
    const y = toY(sy);
    dtx.strokeStyle = "rgba(210,0,0,0.48)";
    dtx.lineWidth = 1.3;
    dtx.strokeRect(x - 14, y - 9, 28, 18);
    dtx.fillStyle = "rgba(220,0,0,0.68)";
    dtx.font = '600 10px "Consolas",monospace';
    dtx.fillText((i % 2 === 0 ? "C" : "R") + (10 + i), x - 12, y - 15);
  }

  // 4 PCB Corner Mounting Holes with ENIG Gold Ground-Teeth Pads!
  const holes: [number, number][] = [
    [-gw * 0.36, gh * 0.36],
    [gw * 0.36, gh * 0.36],
    [-gw * 0.36, -gh * 0.36],
    [gw * 0.36, -gh * 0.36],
  ];
  for (const [hx, hy] of holes) {
    const cx = toX(hx);
    const cy = toY(hy);
    // Gold ground ring
    dtx.strokeStyle = "rgb(0,245,0)";
    dtx.lineWidth = 7;
    dtx.beginPath();
    dtx.arc(cx, cy, 18, 0, Math.PI * 2);
    dtx.stroke();
    // 8 surrounding tiny gold ground stitching vias
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      dtx.fillStyle = "rgb(0,245,0)";
      dtx.beginPath();
      dtx.arc(cx + Math.cos(ang) * 26, cy + Math.sin(ang) * 26, 2.8, 0, Math.PI * 2);
      dtx.fill();
    }
    // Silkscreen circle outline
    dtx.strokeStyle = "rgba(230,0,0,0.7)";
    dtx.lineWidth = 1.5;
    dtx.beginPath();
    dtx.arc(cx, cy, 32, 0, Math.PI * 2);
    dtx.stroke();
  }

  /* ---------- 4. CENTRAL CPU SOCKET GOLD CONTACT PADS & SILKSCREEN COURTYARD ---------- */
  const sx0 = toX(dieCX - dieHalf);
  const sy0 = toY(dieCY + dieHalf);
  const sw = dieHalf * 2 * scaleX;
  const sh = dieHalf * 2 * scaleY;

  // Pin-1 silkscreen orientation triangle at top-left of CPU socket
  dtx.fillStyle = "rgba(240,0,0,0.85)";
  dtx.beginPath();
  dtx.moveTo(sx0 - 20, sy0 - 20);
  dtx.lineTo(sx0 - 4, sy0 - 20);
  dtx.lineTo(sx0 - 20, sy0 - 4);
  dtx.closePath();
  dtx.fill();

  // Dense ENIG gold contact finger rows along all 4 sides of the central CPU socket
  const pinCount = 24;
  for (let i = 0; i < pinCount; i++) {
    const f = (i + 0.5) / pinCount;
    const tPin = 0.48 + f * 0.09;
    const px = sx0 + 22 + f * (sw - 44);
    const py = sy0 + 22 + f * (sh - 44);

    // Copper traces entering socket pins
    drawProgressiveTrace(ctx, [[px, sy0 - 15], [px, sy0 + 8]], 3.2, tPin, tPin + 0.04, 0.52);
    drawProgressiveTrace(ctx, [[px, sy0 + sh + 15], [px, sy0 + sh - 8]], 3.2, tPin, tPin + 0.04, 0.52);
    drawProgressiveTrace(ctx, [[sx0 - 15, py], [sx0 + 8, py]], 3.2, tPin, tPin + 0.04, 0.52);
    drawProgressiveTrace(ctx, [[sx0 + sw + 15, py], [sx0 + sw - 8, py]], 3.2, tPin, tPin + 0.04, 0.52);

    // Metallic gold solder pads on detailMap
    dtx.fillStyle = "rgb(0,245,0)";
    dtx.fillRect(px - 2.2, sy0 - 16, 4.4, 14);
    dtx.fillRect(px - 2.2, sy0 + sh + 2, 4.4, 14);
    dtx.fillRect(sx0 - 16, py - 2.2, 14, 4.4);
    dtx.fillRect(sx0 + sw + 2, py - 2.2, 14, 4.4);
  }

  /* ---------- 5. CENTRAL TECHNITED MINDS NEON-BLUE "T" CIRCUIT LOGO (Exact logo.png geometry!) ---------- */
  const mapT = (lx: number, ly: number): [number, number] => {
    const u = (lx - 500) / 310;
    const v = (ly - 500) / 330;
    return [toX(dieCX + u * (dieHalf * 0.87)), toY(dieCY - v * (dieHalf * 0.87))];
  };

  const T_TRACES: { pts: [number, number][]; w: number; t0: number; t1: number }[] = [
    // Outer left stepped T rail
    {
      pts: [
        [326, 202], [262, 202], [254, 210], [254, 326], [264, 336], [418, 336],
        [434, 352], [434, 438], [456, 460], [456, 538], [428, 566], [428, 786], [440, 798], [500, 798],
      ],
      w: 6.4,
      t0: 0.56,
      t1: 0.94,
    },
    // Outer right stepped T rail
    {
      pts: [
        [674, 202], [738, 202], [746, 210], [746, 326], [736, 336], [582, 336],
        [566, 352], [566, 592], [544, 614], [544, 662], [570, 688], [570, 786], [558, 798], [500, 798],
      ],
      w: 6.4,
      t0: 0.57,
      t1: 0.94,
    },
    // Top central V-notch bridge
    {
      pts: [[326, 202], [462, 202], [492, 232], [508, 232], [538, 202], [674, 202]],
      w: 6.0,
      t0: 0.55,
      t1: 0.82,
    },
    // Left upper bus lane -> deep stem
    {
      pts: [[272, 224], [452, 224], [486, 258], [486, 556], [458, 584], [458, 756], [478, 776]],
      w: 4.8,
      t0: 0.62,
      t1: 0.96,
    },
    // Right upper bus lane -> deep stem
    {
      pts: [[728, 224], [548, 224], [514, 258], [514, 578], [492, 600], [492, 742], [516, 766]],
      w: 4.8,
      t0: 0.63,
      t1: 0.96,
    },
    // Left mid arm bus -> inner spine
    {
      pts: [[272, 260], [322, 260], [352, 240], [442, 240], [470, 268], [470, 448], [498, 476], [498, 566]],
      w: 4.2,
      t0: 0.66,
      t1: 0.95,
    },
    // Right mid arm bus -> inner spine
    {
      pts: [[728, 260], [678, 260], [648, 240], [558, 240], [530, 268], [530, 544], [552, 566], [552, 632]],
      w: 4.2,
      t0: 0.67,
      t1: 0.95,
    },
    // Left lower wing bus -> stem outer-left
    {
      pts: [[284, 294], [348, 294], [376, 266], [432, 266], [454, 288], [454, 418], [474, 438], [474, 530], [444, 560], [444, 714]],
      w: 4.0,
      t0: 0.68,
      t1: 0.97,
    },
    // Right lower wing bus -> stem outer-right
    {
      pts: [[716, 294], [652, 294], [624, 266], [568, 266], [546, 288], [546, 580], [516, 610], [516, 716], [542, 742], [542, 776]],
      w: 4.0,
      t0: 0.69,
      t1: 0.97,
    },
    // Bottom wing branches
    { pts: [[284, 316], [374, 316], [394, 296], [424, 296], [442, 314], [442, 408]], w: 3.6, t0: 0.72, t1: 0.92 },
    { pts: [[716, 316], [626, 316], [606, 296], [576, 296], [558, 314], [558, 492]], w: 3.6, t0: 0.72, t1: 0.92 },
    // Center vertical spine core
    { pts: [[500, 250], [500, 568], [474, 594], [474, 738], [496, 760], [532, 760]], w: 4.6, t0: 0.64, t1: 0.98 },
    // Lower foot accent traces
    { pts: [[444, 636], [444, 776], [494, 776]], w: 3.8, t0: 0.8, t1: 0.97 },
    { pts: [[556, 648], [556, 766], [544, 778], [516, 778]], w: 3.8, t0: 0.8, t1: 0.97 },
  ];

  for (const tr of T_TRACES) {
    drawProgressiveTrace(
      ctx,
      tr.pts.map(([x, y]) => mapT(x, y)),
      tr.w,
      tr.t0,
      tr.t1,
      1.0,
    );
  }

  const T_NODES: [number, number, number, number][] = [
    [326, 202, 10.5, 0.82],
    [674, 202, 10.5, 0.82],
    [254, 266, 9, 0.84],
    [746, 262, 9, 0.84],
    [322, 260, 8, 0.86],
    [678, 260, 8, 0.86],
    [356, 336, 9, 0.88],
    [644, 336, 9, 0.88],
    [434, 416, 9.5, 0.9],
    [566, 448, 9.5, 0.9],
    [554, 528, 9.5, 0.92],
    [486, 556, 8.5, 0.93],
    [428, 616, 8.5, 0.94],
    [568, 668, 9, 0.95],
    [444, 714, 9, 0.96],
    [478, 776, 9, 0.97],
    [516, 766, 9, 0.97],
    [500, 798, 11.5, 0.98],
  ];

  for (const [nx, ny, nr, ord] of T_NODES) {
    const [cx, cy] = mapT(nx, ny);
    drawCopperPad(ctx, null, cx, cy, nr, ord, 1.0, false);
  }

  const pcbMap = new T.CanvasTexture(pcbCv);
  pcbMap.anisotropy = 8;
  pcbMap.minFilter = T.LinearMipmapLinearFilter;
  pcbMap.magFilter = T.LinearFilter;
  pcbMap.needsUpdate = true;

  const detailMap = new T.CanvasTexture(detCv);
  detailMap.anisotropy = 8;
  detailMap.minFilter = T.LinearMipmapLinearFilter;
  detailMap.magFilter = T.LinearFilter;
  detailMap.needsUpdate = true;

  /* ---------- 6. CONTACT "HELLO" CIRCUIT MATRIX MASK ---------- */
  const hCv = document.createElement("canvas");
  hCv.width = 1024;
  hCv.height = 768;
  const hCtx = hCv.getContext("2d")!;
  hCtx.fillStyle = "#000";
  hCtx.fillRect(0, 0, 1024, 768);
  hCtx.fillStyle = "#fff";
  hCtx.textAlign = "center";
  hCtx.textBaseline = "middle";
  hCtx.font = '800 185px "Archivo Variable",system-ui,sans-serif';
  hCtx.letterSpacing = "14px";
  hCtx.fillText("HELLO", 512, 418);
  hCtx.fillStyle = "rgba(0,0,0,0.34)";
  for (let y = 260; y < 560; y += 9) hCtx.fillRect(100, y, 824, 2.5);

  const helloMap = new T.CanvasTexture(hCv);
  helloMap.anisotropy = 4;
  helloMap.needsUpdate = true;

  const isReservedCell = (cx: number, cy: number) => {
    // Keep central CPU socket & surrounding pin collar unobstructed
    if (Math.abs(cx - dieCX) < dieHalf + 2.4 && Math.abs(cy - dieCY) < dieHalf + 2.4) return true;
    // Keep PCIe x16 connector slot & front data bus lanes clear
    if (Math.abs(cy - y0) < 3.4 && Math.abs(cx) < 27) return true;
    // Keep the parallel PCIe highway between CPU socket and PCIe slot clear for glowing bus pulses!
    if (cy > dieCY + dieHalf && cy < y0 && Math.abs(cx - dieCX) < 15) return true;
    return false;
  };

  return { pcbMap, detailMap, helloMap, dieCX, dieCY, dieHalf, isReservedCell };
}
