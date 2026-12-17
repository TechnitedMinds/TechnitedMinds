import * as T from "three";

interface Node {
  id: number;
  x: number;
  y: number;
  neighbors: number[];
}

export interface CircuitRunner {
  texture: T.CanvasTexture;
  /** Draws the subtle etched copper puzzle-track underlay onto the static PCB canvas if desired. */
  drawUnderlayTracks: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  /** Advances the single continuous electricity solver line and refreshes the GPU texture. */
  update: (dt: number, power: number) => void;
  dispose: () => void;
}

/**
 * Living Continuous Single-Line PCB Electricity Solver ("Circuit Puzzle Runner").
 *
 * Builds an orthogonal + 45°-routed PCB circuit graph across the motherboard and continuously
 * drives ONE unbroken glowing electricity line through it like a puzzle/jigsaw solver:
 * - Always prefers unvisited/least-recent junctions without crossing its active tail
 * - Stays prominently within the visible foreground/midground PCB around the central CPU socket
 * - Renders a luminous white-cyan leading spark + neon-blue decaying trail + illuminated corner vias
 * - Runs completely independently of click/hover EM ripples
 */
export function createCircuitRunner(
  gw: number,
  gh: number,
  y0: number,
  dieCX: number,
  dieCY: number,
  dieHalf: number,
): CircuitRunner {
  const STEP = 3.2;
  const xMin = -Math.min(gw * 0.44, 46);
  const xMax = Math.min(gw * 0.44, 46);
  const yMin = -Math.min(gh * 0.42, 34);
  const yMax = Math.min(gh * 0.42, y0 - 2.2);

  const isBlocked = (x: number, y: number) => {
    // Keep clear of the central CPU socket interior (hug its perimeter tightly!)
    if (Math.abs(x - dieCX) < dieHalf + 0.6 && Math.abs(y - dieCY) < dieHalf + 0.6) return true;
    // Keep clear of the VRM heatsink fin block on the left of the CPU socket
    if (Math.abs(x - (dieCX - dieHalf - 9.2)) < 3.4 && Math.abs(y - dieCY) < 13.8) return true;
    // Keep clear of the physical PCIe x16 slot
    if (Math.abs(y - y0) < 2.2 && Math.abs(x) < 25.5) return true;
    return false;
  };

  const cols = Math.floor((xMax - xMin) / STEP) + 1;
  const rows = Math.floor((yMax - yMin) / STEP) + 1;
  const gridIds = new Int32Array(cols * rows).fill(-1);
  const nodes: Node[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = xMin + c * STEP;
      const y = yMin + r * STEP;
      if (isBlocked(x, y)) continue;
      const id = nodes.length;
      gridIds[r * cols + c] = id;
      nodes.push({ id, x, y, neighbors: [] });
    }
  }

  // Connect orthogonal neighbors + selective 45-degree PCB chamfer diagonals
  const DIRS: [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const id = gridIds[r * cols + c];
      if (id < 0) continue;
      for (const [dc, dr] of DIRS) {
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        const nid = gridIds[nr * cols + nc];
        if (nid < 0) continue;
        // Only allow 45° diagonal jump if at least one adjacent orthogonal cell is also open (no cutting corners through socket!)
        if (dc !== 0 && dr !== 0) {
          const a = gridIds[r * cols + nc];
          const b = gridIds[nr * cols + c];
          if (a < 0 && b < 0) continue;
        }
        nodes[id].neighbors.push(nid);
      }
    }
  }

  // Pick a clean starting node right beside the glowing CPU socket
  let startId = 0;
  let bestDist = Infinity;
  for (const n of nodes) {
    if (n.neighbors.length < 2) continue;
    const d = Math.hypot(n.x - (dieCX + dieHalf + 2.2), n.y - dieCY);
    if (d < bestDist) {
      bestDist = d;
      startId = n.id;
    }
  }

  // Solver state: ONE continuous unbroken electricity line
  const MAX_TRAIL = 52;
  const visitStamp = new Float32Array(nodes.length);
  let stepCounter = 1;
  const trail: number[] = [startId];
  visitStamp[startId] = stepCounter;

  let curNode = startId;
  let nextNode = nodes[startId]?.neighbors[0] ?? startId;
  let prevDirX = 1;
  let prevDirY = 0;
  let segT = 0;
  const SPEED = 7.4; // segments per second (~24 world units/sec: brisk, hypnotic, smooth!)

  let rng = 9187;
  const rand = () => (rng = (rng * 16807) % 2147483647) / 2147483647;

  const pickNextNeighbor = (fromId: number, cameFromId: number): number => {
    const from = nodes[fromId];
    if (!from || from.neighbors.length === 0) return fromId;

    const recentSet = new Set(trail.slice(-26));
    let bestId = from.neighbors[0];
    let bestScore = -1e9;

    for (const nid of from.neighbors) {
      if (nid === cameFromId && from.neighbors.length > 1) continue;
      const nb = nodes[nid];
      const dx = nb.x - from.x;
      const dy = nb.y - from.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;

      const inRecent = recentSet.has(nid);
      const age = stepCounter - visitStamp[nid]; // higher = longer unsolved!
      const isOrtho = Math.abs(dx) < 0.01 || Math.abs(dy) < 0.01;
      const align = ux * prevDirX + uy * prevDirY;

      // Soft focus weight so the puzzle line keeps sweeping across the prime visible motherboard zone
      const distCenter = Math.hypot((nb.x - 1.5) / 36, (nb.y + 4) / 22);
      const zoneBias = distCenter < 1.0 ? 2.2 : -distCenter * 2.4;

      // Puzzle solver heuristic: strongly favor unvisited/oldest nodes, avoid own active tail, prefer crisp PCB turns!
      let score =
        (inRecent ? -42 : 0) +
        Math.min(age, 90) * 0.55 +
        (isOrtho ? 2.6 : 0.6) +
        (align > 0.6 ? 1.8 : align > -0.2 ? 0.8 : -1.2) +
        zoneBias +
        rand() * 3.8;

      // Slight preference for nodes with more exits so the continuous line avoids tiny pockets
      score += Math.min(nb.neighbors.length, 4) * 0.55;

      if (score > bestScore) {
        bestScore = score;
        bestId = nid;
      }
    }
    return bestId;
  };

  if (nodes.length > 1) {
    nextNode = pickNextNeighbor(curNode, -1);
  }

  // Offscreen GPU CanvasTexture (1024 x 1024)
  const SIZE = 1024;
  const cv = document.createElement("canvas");
  cv.width = SIZE;
  cv.height = SIZE;
  const ctx = cv.getContext("2d")!;

  const texture = new T.CanvasTexture(cv);
  texture.minFilter = T.LinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = false;

  const toX = (wx: number, w = SIZE) => (wx / gw + 0.5) * w;
  const toY = (wy: number, h = SIZE) => (0.5 - wy / gh) * h;

  const drawUnderlayTracks = (targetCtx: CanvasRenderingContext2D, w: number, h: number) => {
    targetCtx.save();
    targetCtx.strokeStyle = "rgba(255,255,255,0.08)";
    targetCtx.lineWidth = Math.max(1, w / 1024);
    targetCtx.beginPath();
    for (const n of nodes) {
      for (const nid of n.neighbors) {
        if (nid <= n.id) continue;
        const nb = nodes[nid];
        // Only draw orthogonal tracks in underlay for clean real PCB routing look
        if (Math.abs(nb.x - n.x) > 0.1 && Math.abs(nb.y - n.y) > 0.1) continue;
        targetCtx.moveTo(toX(n.x, w), toY(n.y, h));
        targetCtx.lineTo(toX(nb.x, w), toY(nb.y, h));
      }
    }
    targetCtx.stroke();
    targetCtx.restore();
  };

  let drawAcc = 0;

  const update = (dt: number, power: number) => {
    if (nodes.length < 2) return;
    if (power < 0.02) {
      return;
    }

    segT += dt * SPEED;
    while (segT >= 1) {
      segT -= 1;
      const prev = curNode;
      curNode = nextNode;
      stepCounter++;
      visitStamp[curNode] = stepCounter;
      trail.push(curNode);
      if (trail.length > MAX_TRAIL) trail.shift();

      const pN = nodes[prev];
      const cN = nodes[curNode];
      const dx = cN.x - pN.x;
      const dy = cN.y - pN.y;
      const l = Math.hypot(dx, dy) || 1;
      prevDirX = dx / l;
      prevDirY = dy / l;

      nextNode = pickNextNeighbor(curNode, prev);
    }

    // Throttle canvas rasterization smoothly (~36fps) so GPU upload stays feather-light
    drawAcc += dt;
    if (drawAcc < 0.028) return;
    drawAcc = 0;

    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const cN = nodes[curNode];
    const nN = nodes[nextNode];
    const headX = cN.x + (nN.x - cN.x) * segT;
    const headY = cN.y + (nN.y - cN.y) * segT;

    // Build ordered point list of the ONE continuous active line from oldest tail -> live interpolated head
    const pts: [number, number][] = [];
    for (let i = 0; i < trail.length; i++) {
      const nd = nodes[trail[i]];
      pts.push([toX(nd.x), toY(nd.y)]);
    }
    pts.push([toX(headX), toY(headY)]);

    const count = pts.length;
    if (count < 2) return;

    // 1. Soft neon-blue outer glow + crisp electric-cyan inner core along each segment of the single line
    for (let i = 1; i < count; i++) {
      const frac = i / (count - 1); // 0 at tail -> 1 at live spark head
      const a = Math.pow(frac, 1.85) * power;
      if (a < 0.015) continue;

      const [x0, y0p] = pts[i - 1];
      const [x1, y1p] = pts[i];

      // Deep royal neon-blue aura
      ctx.strokeStyle = `rgba(0, 102, 255, ${(a * 0.42).toFixed(3)})`;
      ctx.lineWidth = 2.2 + frac * 5.2;
      ctx.beginPath();
      ctx.moveTo(x0, y0p);
      ctx.lineTo(x1, y1p);
      ctx.stroke();

      // Razor-sharp electric cyan-blue conductor core
      const r = Math.round(28 + frac * 170);
      const g = Math.round(150 + frac * 98);
      ctx.strokeStyle = `rgba(${r}, ${g}, 255, ${(a * 0.95).toFixed(3)})`;
      ctx.lineWidth = 1.0 + frac * 1.9;
      ctx.beginPath();
      ctx.moveTo(x0, y0p);
      ctx.lineTo(x1, y1p);
      ctx.stroke();

      // Tiny illuminated junction via-pad spark at every corner node along the active half of the trail
      if (frac > 0.35 && i < count - 1) {
        ctx.fillStyle = `rgba(110, 215, 255, ${(a * 0.85).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x1, y1p, 1.8 + frac * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Brilliant leading electricity head spark (the puzzle solver cursor!)
    const [hx, hy] = pts[count - 1];
    const grad = ctx.createRadialGradient(hx, hy, 0.5, hx, hy, 14);
    grad.addColorStop(0, `rgba(240, 252, 255, ${(power * 1.0).toFixed(3)})`);
    grad.addColorStop(0.28, `rgba(60, 195, 255, ${(power * 0.85).toFixed(3)})`);
    grad.addColorStop(0.65, `rgba(0, 102, 255, ${(power * 0.32).toFixed(3)})`);
    grad.addColorStop(1, "rgba(0, 60, 255, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(hx, hy, 14, 0, Math.PI * 2);
    ctx.fill();

    texture.needsUpdate = true;
  };

  const dispose = () => {
    texture.dispose();
  };

  return { texture, drawUnderlayTracks, update, dispose };
}
