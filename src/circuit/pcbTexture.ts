import * as T from "three";

/**
 * Generates high-DPI procedural motherboard PCB maps (2048x1536) for the 3D slanted ground plane:
 *
 * Channel encoding of `pcbMap` (RGBA CanvasTexture, linear):
 *  - R (0..255): Trace / pad / solder-line copper mask (0 = matte obsidian solder mask, 1 = copper trace/pad)
 *  - G (0..255): Circuit completion activation order (0.02 = outer power rails -> 0.55 = central T-chip pins -> 0.96 = final inner T-logo traces)
 *  - B (0..255): Region ID (0 = outer motherboard traces, 1 = central Technited Minds "T" circuit logo, 0.5 = central chip pin ring & bus slot)
 *  - A (255):    Full opacity
 *
 * Because the completion order is baked smoothly along every polyline segment into G,
 * the GLSL shader animates the entire motherboard + central T-logo from completely
 * disabled/unlit (uCircuit = 0) -> progressive trace drawing -> full glowing T ignition (uCircuit = 1)!
 */

export interface PcbTextures {
  pcbMap: T.CanvasTexture;
  helloMap: T.CanvasTexture;
  /** Returns true if a grid cell (cx, cy) lies inside the clear zone reserved for the central T-chip or display slot. */
  isReservedCell: (cx: number, cy: number) => boolean;
}

const W = 2048;
const H = 1536;

/** Draws a polyline whose Green channel smoothly ramps from `t0` to `t1` along its length. */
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

function drawPad(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, order: number, regionB: number) {
  const g = Math.round(Math.max(4, Math.min(252, order * 255)));
  const b = Math.round(regionB * 255);
  ctx.fillStyle = `rgb(255,${g},${b})`;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Inner drill hole for realistic PCB via/pad look
  if (r >= 5.5) {
    ctx.fillStyle = `rgb(40,${g},${b})`;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Deterministic PRNG for repeatable motherboard layout. */
function mulberry(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createPcbTextures(gw: number, gh: number, y0: number): PcbTextures {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "rgb(0,0,0)";
  ctx.fillRect(0, 0, W, H);

  // World-to-canvas mapping: world X in [-gw/2, gw/2], world Y in [-gh/2, gh/2] (Y up -> canvas Y down!)
  const toX = (wx: number) => ((wx + gw / 2) / gw) * W;
  const toY = (wy: number) => (1 - (wy + gh / 2) / gh) * H;
  const scaleX = W / gw;
  const scaleY = H / gh;

  // Central T-Logo Silicon Die center in world coordinates (slightly shifted to sit cleanly in Hero camera frame)
  const dieCX = 1.5;
  const dieCY = -4.5;
  const dieHalfW = 16.5;
  const dieHalfH = 16.5;

  /* ---------- 1. OUTER MOTHERBOARD PCB TRACES (Power Rails -> Central T-Chip Socket) ---------- */
  const rand = mulberry(4207);

  // Subtle background PCB grid micro-vias & ground traces
  for (let i = 0; i < 64; i++) {
    const side = i % 4;
    let sx = 0;
    let sy = 0;
    let tx = dieCX;
    let ty = dieCY;

    if (side === 0) {
      // Left edge -> left side of T-chip socket
      const offset = (rand() - 0.5) * 46;
      sx = -gw * 0.46;
      sy = dieCY + offset;
      tx = dieCX - dieHalfW - 0.6;
      ty = dieCY + Math.max(-dieHalfH * 0.78, Math.min(dieHalfH * 0.78, offset * 0.55));
    } else if (side === 1) {
      // Right edge -> right side of T-chip socket
      const offset = (rand() - 0.5) * 46;
      sx = gw * 0.46;
      sy = dieCY + offset;
      tx = dieCX + dieHalfW + 0.6;
      ty = dieCY + Math.max(-dieHalfH * 0.78, Math.min(dieHalfH * 0.78, offset * 0.55));
    } else if (side === 2) {
      // Bottom edge -> bottom of T-chip socket
      const offset = (rand() - 0.5) * 52;
      sx = dieCX + offset;
      sy = -gh * 0.46;
      tx = dieCX + Math.max(-dieHalfW * 0.78, Math.min(dieHalfW * 0.78, offset * 0.45));
      ty = dieCY - dieHalfH - 0.6;
    } else {
      // Top PCIe display bus & upper board -> top of T-chip socket
      const offset = (rand() - 0.5) * 54;
      sx = dieCX + offset;
      sy = gh * 0.45;
      tx = dieCX + Math.max(-dieHalfW * 0.78, Math.min(dieHalfW * 0.78, offset * 0.48));
      ty = dieCY + dieHalfH + 0.6;
    }

    // 45-degree Manhattan + diagonal dogleg routing
    const midX = sx + (tx - sx) * (0.35 + rand() * 0.3);
    const dy = ty - sy;
    const dx45 = Math.min(Math.abs(tx - midX) * 0.65, Math.abs(dy));
    const stepX = midX + Math.sign(tx - midX) * dx45;

    const pts: [number, number][] =
      side < 2
        ? [
            [toX(sx), toY(sy)],
            [toX(midX), toY(sy)],
            [toX(stepX), toY(ty)],
            [toX(tx), toY(ty)],
          ]
        : [
            [toX(sx), toY(sy)],
            [toX(sx), toY(sy + (ty - sy) * 0.45)],
            [toX(tx), toY(sy + (ty - sy) * 0.7)],
            [toX(tx), toY(ty)],
          ];

    const startT = 0.02 + rand() * 0.14;
    const endT = 0.44 + rand() * 0.12;
    drawProgressiveTrace(ctx, pts, 3.2 + (i % 3) * 0.9, startT, endT, 0.08);
    drawPad(ctx, toX(tx), toY(ty), 5.2, endT, 0.48);
    if (rand() > 0.45) drawPad(ctx, toX(midX), toY(sy), 4.2, (startT + endT) * 0.5, 0.12);
  }

  // Dedicated high-speed parallel data bus connecting Central T-Chip -> PCIe Display Slot at y = y0!
  for (let lane = -9; lane <= 9; lane++) {
    const bx = dieCX + lane * 1.35;
    const slotX = lane * 2.15;
    const busPts: [number, number][] = [
      [toX(bx), toY(dieCY + dieHalfH)],
      [toX(bx), toY(dieCY + dieHalfH + 3.2)],
      [toX(slotX), toY(y0 - 2.6)],
      [toX(slotX), toY(y0)],
    ];
    drawProgressiveTrace(ctx, busPts, 3.8, 0.36, 0.56, 0.45);
    drawPad(ctx, toX(slotX), toY(y0), 5.4, 0.56, 0.52);
  }

  // PCIe Display Slot edge bar at y = y0
  drawProgressiveTrace(
    ctx,
    [
      [toX(-24), toY(y0)],
      [toX(24), toY(y0)],
    ],
    8,
    0.5,
    0.6,
    0.55,
  );

  // Secondary peripheral bus loops around the board so the whole motherboard feels alive and authentic
  for (let k = 0; k < 28; k++) {
    const px = (rand() - 0.5) * gw * 0.84;
    const py = (rand() - 0.5) * gh * 0.82;
    if (Math.abs(px - dieCX) < dieHalfW + 3 && Math.abs(py - dieCY) < dieHalfH + 3) continue;
    const len1 = (4 + rand() * 10) * (rand() > 0.5 ? 1 : -1);
    const len2 = (3 + rand() * 8) * (rand() > 0.5 ? 1 : -1);
    const p1: [number, number] = [toX(px), toY(py)];
    const p2: [number, number] = [toX(px + len1), toY(py)];
    const p3: [number, number] = [toX(px + len1 + Math.sign(len1) * Math.abs(len2)), toY(py + len2)];
    const tStart = 0.08 + rand() * 0.25;
    drawProgressiveTrace(ctx, [p1, p2, p3], 2.8, tStart, tStart + 0.26, 0.06);
    drawPad(ctx, p1[0], p1[1], 4.6, tStart, 0.12);
    drawPad(ctx, p3[0], p3[1], 4.8, tStart + 0.26, 0.12);
  }

  /* ---------- 2. CENTRAL PROCESSOR SOCKET RING & GOLD PINS ---------- */
  const sx0 = toX(dieCX - dieHalfW);
  const sy0 = toY(dieCY + dieHalfH);
  const sw = dieHalfW * 2 * scaleX;
  const sh = dieHalfH * 2 * scaleY;

  // Socket perimeter frame trace
  drawProgressiveTrace(
    ctx,
    [
      [sx0, sy0 + 18],
      [sx0 + 18, sy0],
      [sx0 + sw - 18, sy0],
      [sx0 + sw, sy0 + 18],
      [sx0 + sw, sy0 + sh - 18],
      [sx0 + sw - 18, sy0 + sh],
      [sx0 + 18, sy0 + sh],
      [sx0, sy0 + sh - 18],
      [sx0, sy0 + 18],
    ],
    6,
    0.46,
    0.6,
    0.55,
  );

  // Pin ticks around all 4 edges of the central silicon socket
  const pinCount = 16;
  for (let i = 0; i < pinCount; i++) {
    const f = (i + 0.5) / pinCount;
    const tPin = 0.48 + f * 0.1;
    // Top & bottom pins
    const px = sx0 + 26 + f * (sw - 52);
    drawProgressiveTrace(ctx, [[px, sy0 - 14], [px, sy0 + 10]], 3.6, tPin, tPin + 0.05, 0.55);
    drawProgressiveTrace(ctx, [[px, sy0 + sh + 14], [px, sy0 + sh - 10]], 3.6, tPin, tPin + 0.05, 0.55);
    // Left & right pins
    const py = sy0 + 26 + f * (sh - 52);
    drawProgressiveTrace(ctx, [[sx0 - 14, py], [sx0 + 10, py]], 3.6, tPin, tPin + 0.05, 0.55);
    drawProgressiveTrace(ctx, [[sx0 + sw + 14, py], [sx0 + sw - 10, py]], 3.6, tPin, tPin + 0.05, 0.55);
  }

  /* ---------- 3. CENTRAL TECHNITED MINDS "T" CIRCUIT LOGO (Exact 45° PCB Geometry, Region B = 1.0) ---------- */
  // Map normalized [0..1000] coordinates from logo.png directly onto the central silicon die!
  const mapT = (lx: number, ly: number): [number, number] => {
    const u = (lx - 500) / 315; // T spans x ~ 254..746 (half-width ~246)
    const v = (ly - 500) / 335; // T spans y ~ 200..800 (half-height ~300)
    return [toX(dieCX + u * (dieHalfW * 0.88)), toY(dieCY - v * (dieHalfH * 0.88))];
  };

  const T_TRACES: { pts: [number, number][]; w: number; t0: number; t1: number }[] = [
    // Outer left stepped T silhouette rail
    {
      pts: [
        [326, 202], [262, 202], [254, 210], [254, 326], [264, 336], [418, 336],
        [434, 352], [434, 438], [456, 460], [456, 538], [428, 566], [428, 786], [440, 798], [500, 798],
      ],
      w: 6.2,
      t0: 0.56,
      t1: 0.94,
    },
    // Outer right stepped T silhouette rail
    {
      pts: [
        [674, 202], [738, 202], [746, 210], [746, 326], [736, 336], [582, 336],
        [566, 352], [566, 592], [544, 614], [544, 662], [570, 688], [570, 786], [558, 798], [500, 798],
      ],
      w: 6.2,
      t0: 0.57,
      t1: 0.94,
    },
    // Top central V-notch bridge
    {
      pts: [[326, 202], [462, 202], [492, 232], [508, 232], [538, 202], [674, 202]],
      w: 5.8,
      t0: 0.55,
      t1: 0.82,
    },
    // Left upper bus lane -> deep center-left stem
    {
      pts: [[272, 224], [452, 224], [486, 258], [486, 556], [458, 584], [458, 756], [478, 776]],
      w: 4.8,
      t0: 0.62,
      t1: 0.96,
    },
    // Right upper bus lane -> deep center-right stem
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
    // Left & right bottom wing branches
    {
      pts: [[284, 316], [374, 316], [394, 296], [424, 296], [442, 314], [442, 408]],
      w: 3.6,
      t0: 0.72,
      t1: 0.92,
    },
    {
      pts: [[716, 316], [626, 316], [606, 296], [576, 296], [558, 314], [558, 492]],
      w: 3.6,
      t0: 0.72,
      t1: 0.92,
    },
    // Center vertical spine core
    {
      pts: [[500, 250], [500, 568], [474, 594], [474, 738], [496, 760], [532, 760]],
      w: 4.6,
      t0: 0.64,
      t1: 0.98,
    },
    // Lower foot accent traces
    {
      pts: [[444, 636], [444, 776], [494, 776]],
      w: 3.8,
      t0: 0.8,
      t1: 0.97,
    },
    {
      pts: [[556, 648], [556, 766], [544, 778], [516, 778]],
      w: 3.8,
      t0: 0.8,
      t1: 0.97,
    },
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
    [326, 202, 10, 0.82],
    [674, 202, 10, 0.82],
    [254, 266, 8.5, 0.84],
    [746, 262, 8.5, 0.84],
    [322, 260, 7.5, 0.86],
    [678, 260, 7.5, 0.86],
    [356, 336, 8.5, 0.88],
    [644, 336, 8.5, 0.88],
    [434, 416, 9, 0.9],
    [566, 448, 9, 0.9],
    [554, 528, 9, 0.92],
    [486, 556, 8, 0.93],
    [428, 616, 8, 0.94],
    [568, 668, 8.5, 0.95],
    [444, 714, 8.5, 0.96],
    [478, 776, 8.5, 0.97],
    [516, 766, 8.5, 0.97],
    [500, 798, 11, 0.98],
  ];

  for (const [nx, ny, nr, ord] of T_NODES) {
    const [cx, cy] = mapT(nx, ny);
    drawPad(ctx, cx, cy, nr, ord, 1.0);
  }

  const pcbMap = new T.CanvasTexture(canvas);
  pcbMap.anisotropy = 8;
  pcbMap.minFilter = T.LinearMipmapLinearFilter;
  pcbMap.magFilter = T.LinearFilter;
  pcbMap.needsUpdate = true;

  /* ---------- 4. CONTACT "HELLO" CIRCUIT MATRIX MASK ---------- */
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

  // Subtle circuit scanlines etched through the HELLO letters
  hCtx.fillStyle = "rgba(0,0,0,0.34)";
  for (let y = 260; y < 560; y += 9) hCtx.fillRect(100, y, 824, 2.5);

  const helloMap = new T.CanvasTexture(hCv);
  helloMap.anisotropy = 4;
  helloMap.needsUpdate = true;

  const isReservedCell = (cx: number, cy: number) => {
    // Keep the central T-Logo Silicon Die clean & unobstructed
    if (Math.abs(cx - dieCX) < dieHalfW + 1.4 && Math.abs(cy - dieCY) < dieHalfH + 1.4) return true;
    // Keep the PCIe display slot clear where screens emerge out of the motherboard
    if (Math.abs(cy - y0) < 2.8 && Math.abs(cx) < 26) return true;
    return false;
  };

  return { pcbMap, helloMap, isReservedCell };
}
