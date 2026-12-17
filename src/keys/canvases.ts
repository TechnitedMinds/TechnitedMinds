/**
 * High-contrast, eye-friendly procedural Canvas UI screens rendered onto 3D floating slabs:
 * - CardVault (upgraded luxury dual-phone Android vault with NFC waves & brushed titanium card)
 * - Audio Amigos (live animated waveform & structured script studio)
 * - Prompt Optimizer (Gemini prompt studio)
 * - WaterBud (WearOS circular AMOLED smartwatch studio render)
 * - HasdeoApp (Android grocery & commerce mobile showcase)
 * - Founder Dossier (Adarsh Sahu — Founder at Technited Minds · Android Engineer @ Lenskart)
 */

const UI_FONT = '-apple-system,"SF Pro Display","Archivo Variable","Segoe UI",Roboto,sans-serif';
const MONO_FONT = '"JetBrains Mono","Cascadia Code","SF Mono",ui-monospace,monospace';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill?: string | CanvasGradient,
  stroke?: string,
  lw = 1.5,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

function text(
  ctx: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  size: number,
  color: string,
  weight = 500,
  align: CanvasTextAlign = "left",
  font = UI_FONT,
) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(str, x, y);
}

/**
 * Audio Amigos — Live animated voice-script & multi-track studio screen (960x600).
 */
export function drawAudioAmigos(ctx: CanvasRenderingContext2D, W: number, H: number, t: number) {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#121318");
  bg.addColorStop(0.55, "#16181f");
  bg.addColorStop(1, "#111216");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const g1 = ctx.createRadialGradient(W * 0.78, H * 0.24, 10, W * 0.78, H * 0.24, 280);
  g1.addColorStop(0, "rgba(228,197,150,0.12)");
  g1.addColorStop(1, "rgba(228,197,150,0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  roundRect(ctx, 28, 22, W - 56, 54, 14, "rgba(255,255,255,0.04)", "rgba(242,239,233,0.1)");
  roundRect(ctx, 44, 34, 30, 30, 8, "rgba(228,197,150,0.16)", "rgba(228,197,150,0.45)");
  ctx.strokeStyle = "#e4c596";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(55, 40, 8, 12, 4);
  ctx.moveTo(51, 49);
  ctx.arc(59, 49, 8, Math.PI, 0, true);
  ctx.moveTo(59, 57);
  ctx.lineTo(59, 60);
  ctx.stroke();

  text(ctx, "Audio Amigos", 86, 55, 20, "#f2efe9", 700);
  text(ctx, "SCRIPT-TO-VOICE STUDIO", 232, 54, 11, "#c0bdb5", 600, "left", MONO_FONT);

  roundRect(ctx, W - 216, 35, 90, 28, 14, "rgba(110,231,183,0.14)", "rgba(110,231,183,0.36)");
  ctx.fillStyle = "#6ee7b7";
  ctx.beginPath();
  ctx.arc(W - 198, 49, 4, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, "SYNTH ON", W - 186, 53, 10, "#d1fae5", 600, "left", MONO_FONT);

  roundRect(ctx, W - 116, 35, 76, 28, 14, "#f2efe9");
  text(ctx, "Export", W - 78, 53, 12, "#141518", 700, "center");

  roundRect(ctx, 28, 92, 392, 480, 16, "rgba(22,24,30,0.92)", "rgba(242,239,233,0.09)");
  text(ctx, "STRUCTURED SCRIPT · 2 SPEAKERS", 48, 122, 11, "#b5b2aa", 600, "left", MONO_FONT);

  const cues = [
    {
      speaker: "HOST · MAYA",
      color: "#e4c596",
      bg: "rgba(228,197,150,0.14)",
      time: "00:00",
      lines: ["Welcome back. Today we show how", "rough text notes become studio", "voice tracks automatically."],
    },
    {
      speaker: "CO-HOST · DEV",
      color: "#93d8c0",
      bg: "rgba(147,216,192,0.14)",
      time: "00:14",
      lines: ["Instead of flat robotic TTS,", "Audio Amigos structures pauses,", "pacing, and natural emphasis."],
    },
    {
      speaker: "HOST · MAYA",
      color: "#e4c596",
      bg: "rgba(228,197,150,0.14)",
      time: "00:29",
      lines: ["Drop any brief, pick your voices,", "and export clean stereo audio."],
    },
  ];

  const activeIdx = Math.floor(t * 0.4) % cues.length;
  let cy = 140;
  cues.forEach((cue, idx) => {
    const active = idx === activeIdx;
    const h = 122;
    roundRect(
      ctx,
      44,
      cy,
      360,
      h,
      12,
      active ? "rgba(35,38,46,0.95)" : "rgba(255,255,255,0.025)",
      active ? cue.color : "rgba(242,239,233,0.08)",
      active ? 1.6 : 1,
    );
    roundRect(ctx, 58, cy + 14, 118, 22, 11, cue.bg);
    text(ctx, cue.speaker, 68, cy + 29, 10, cue.color, 700, "left", MONO_FONT);
    text(ctx, cue.time, 390, cy + 29, 10, "#9c9991", 500, "right", MONO_FONT);
    cue.lines.forEach((ln, li) => {
      text(ctx, ln, 60, cy + 58 + li * 21, 14, active ? "#f2efe9" : "#b5b2aa", active ? 500 : 400);
    });
    cy += h + 14;
  });

  roundRect(ctx, 436, 92, W - 464, 286, 16, "rgba(22,24,30,0.92)", "rgba(228,197,150,0.2)");
  text(ctx, "LIVE VOICE ENGINE · 48 KHZ STEREO", 458, 122, 11, "#e4c596", 600, "left", MONO_FONT);
  text(ctx, "00:18 / 01:42", W - 48, 122, 11, "#d6d3cb", 500, "right", MONO_FONT);

  const bars = 40;
  const wx = 458;
  const ww = W - 508;
  const wy = 236;
  const bw = ww / bars;
  for (let i = 0; i < bars; i++) {
    const norm = i / bars;
    const env = Math.sin(norm * Math.PI);
    const wave =
      0.28 +
      0.42 * Math.abs(Math.sin(t * 3.4 + i * 0.42)) +
      0.3 * Math.abs(Math.cos(t * 2.1 - i * 0.25));
    const bh = Math.max(10, env * wave * 136);
    const barGrad = ctx.createLinearGradient(0, wy - bh / 2, 0, wy + bh / 2);
    barGrad.addColorStop(0, "#e4c596");
    barGrad.addColorStop(0.5, "#93d8c0");
    barGrad.addColorStop(1, "#e4c596");
    roundRect(ctx, wx + i * bw + 2, wy - bh / 2, bw - 4, bh, 3, barGrad);
  }

  const playX = wx + (((t * 0.1) % 1) * ww);
  ctx.strokeStyle = "#f2efe9";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(playX, 152);
  ctx.lineTo(playX, 320);
  ctx.stroke();

  roundRect(ctx, 458, 336, W - 508, 28, 8, "rgba(255,255,255,0.04)");
  text(ctx, "PACING: NATURAL · PAUSE: 420MS · TONE: STUDIO", 472, 354, 10, "#c0bdb5", 600, "left", MONO_FONT);

  roundRect(ctx, 436, 394, W - 464, 178, 16, "rgba(22,24,30,0.92)", "rgba(242,239,233,0.09)");
  text(ctx, "MIXER TRACKS", 458, 424, 11, "#b5b2aa", 600, "left", MONO_FONT);

  const tracks = [
    { label: "Maya (Host)", col: "#e4c596", segs: [[0, 0.35], [0.56, 0.92]] },
    { label: "Dev (Co-Host)", col: "#93d8c0", segs: [[0.32, 0.58], [0.88, 1.0]] },
    { label: "Ambient Bed", col: "#c4b5fd", segs: [[0, 1.0]] },
  ];
  tracks.forEach((tr, ti) => {
    const ty = 440 + ti * 40;
    text(ctx, tr.label, 458, ty + 20, 12, "#f2efe9", 500);
    roundRect(ctx, 560, ty, W - 608, 28, 7, "rgba(255,255,255,0.03)");
    const tw = W - 608;
    tr.segs.forEach(([s0, s1]) => {
      roundRect(ctx, 560 + s0 * tw, ty + 3, (s1 - s0) * tw - 3, 22, 6, `${tr.col}30`, tr.col, 1.2);
    });
  });
}

/**
 * CardVault (Wallet) — Enhanced Luxury Dual-Phone Android Hardware Showcase (1120x780).
 * step 0 = Locked Vault (Biometric + PBKDF2 PIN + Titanium Vault)
 * step 1 = Unlocked Glassmorphic Folder Grid + Brushed Titanium Front Card + Gold EMV Chip + NFC Waves
 * step 2 = Flipped 3D Back Face + Tink Keystore AES-256-GCM Verification
 */
export function drawCardVault(ctx: CanvasRenderingContext2D, W: number, H: number, step: number) {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#101116");
  bg.addColorStop(0.5, "#171622");
  bg.addColorStop(1, "#0d0e12");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural spotlight behind phones
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.46, 30, W * 0.5, H * 0.46, 460);
  glow.addColorStop(
    0,
    step === 0 ? "rgba(216,204,255,0.18)" : step === 1 ? "rgba(228,197,150,0.22)" : "rgba(134,239,172,0.2)",
  );
  glow.addColorStop(1, "rgba(16,17,22,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Subtle metallic grid line motif in background
  ctx.strokeStyle = "rgba(242,239,233,0.03)";
  ctx.lineWidth = 1;
  for (let gx = 48; gx < W; gx += 64) {
    ctx.beginPath();
    ctx.moveTo(gx, 80);
    ctx.lineTo(gx, H - 20);
    ctx.stroke();
  }

  // Header
  text(ctx, "CardVault", 48, 56, 26, "#f2efe9", 700);
  text(ctx, "ANDROID OFFLINE WALLET · AES-256-GCM · ZERO NETWORK", 190, 54, 11, "#c0bdb5", 600, "left", MONO_FONT);

  const pillText = step === 0 ? "LOCKED · BIOMETRIC" : step === 1 ? "UNLOCKED · FRONT VIEW" : "FLIPPED · KEYSTORE VERIFIED";
  const pillCol = step === 0 ? "#d8ccff" : step === 1 ? "#e4c596" : "#86efac";
  roundRect(ctx, W - 296, 30, 248, 34, 17, `${pillCol}1e`, `${pillCol}66`, 1.4);
  text(ctx, pillText, W - 172, 51, 11, pillCol, 700, "center", MONO_FONT);

  const drawPhone = (px: number, py: number, pw: number, ph: number) => {
    // Hardware bezel shadow
    roundRect(ctx, px - 4, py - 4, pw + 8, ph + 8, 42, "rgba(0,0,0,0.45)");
    roundRect(ctx, px, py, pw, ph, 38, "#14161d", "rgba(242,239,233,0.22)", 2.5);
    // Inner subtle edge highlight
    roundRect(ctx, px + 5, py + 5, pw - 10, ph - 10, 34, undefined, "rgba(255,255,255,0.05)", 1);
    ctx.fillStyle = "#262933";
    ctx.beginPath();
    ctx.arc(px + pw / 2, py + 20, 6, 0, Math.PI * 2);
    ctx.fill();
  };

  const lx = 96;
  const ly = 92;
  const pw = 412;
  const ph = 648;
  drawPhone(lx, ly, pw, ph);

  if (step === 0) {
    text(ctx, "CardVault", lx + pw / 2, ly + 98, 26, "#f2efe9", 700, "center");
    text(ctx, "Hardware Keystore Locked", lx + pw / 2, ly + 128, 14, "#c0bdb5", 400, "center");

    roundRect(ctx, lx + pw / 2 - 40, ly + 158, 80, 80, 24, "rgba(216,204,255,0.14)", "rgba(216,204,255,0.5)", 1.8);
    ctx.strokeStyle = "#d8ccff";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(lx + pw / 2 - 15, ly + 194, 30, 24, 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lx + pw / 2, ly + 194, 10, Math.PI, 0);
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(lx + pw / 2 - 48 + i * 32, ly + 282, 7, 0, Math.PI * 2);
      ctx.fillStyle = i < 2 ? "#e4c596" : "rgba(242,239,233,0.18)";
      ctx.fill();
    }

    const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "BIO", "0", "⌫"];
    keys.forEach((k, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const kx = lx + 78 + col * 90;
      const ky = ly + 320 + row * 68;
      const isBio = k === "BIO";
      roundRect(
        ctx,
        kx,
        ky,
        68,
        54,
        14,
        isBio ? "rgba(228,197,150,0.16)" : "rgba(255,255,255,0.05)",
        isBio ? "rgba(228,197,150,0.5)" : "rgba(242,239,233,0.1)",
      );
      text(ctx, k, kx + 34, ky + 34, isBio ? 13 : 19, isBio ? "#e4c596" : "#f2efe9", 600, "center");
    });

    text(ctx, "PBKDF2-HMAC-SHA256 · 100% ON-DEVICE", lx + pw / 2, ly + 622, 10, "#9c9991", 600, "center", MONO_FONT);
  } else {
    text(ctx, "My Vault", lx + 28, ly + 76, 26, "#f2efe9", 700);
    roundRect(ctx, lx + pw - 88, ly + 48, 60, 30, 15, "rgba(134,239,172,0.14)", "rgba(134,239,172,0.45)");
    text(ctx, "TINK", lx + pw - 58, ly + 67, 11, "#86efac", 700, "center", MONO_FONT);

    roundRect(ctx, lx + 26, ly + 98, pw - 52, 42, 21, "rgba(255,255,255,0.06)", "rgba(242,239,233,0.12)");
    text(ctx, "Search 16+ card types...", lx + 48, ly + 124, 14, "#c0bdb5", 400);

    const folders = [
      { title: "All Cards", count: "14", c1: "#e4c596", glyph: "◈" },
      { title: "Credit & Debit", count: "5", c1: "#93d8c0", glyph: "▤" },
      { title: "Vouchers", count: "4", c1: "#f3b3a6", glyph: "✦" },
      { title: "Travel & ID", count: "3", c1: "#d8ccff", glyph: "✈" },
      { title: "Memberships", count: "2", c1: "#f2d399", glyph: "★" },
      { title: "NFC Ready", count: "4", c1: "#a7f3d0", glyph: ")))" },
    ];
    folders.forEach((f, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const fx = lx + 26 + col * 184;
      const fy = ly + 162 + row * 130;
      const fg = ctx.createLinearGradient(fx, fy, fx + 172, fy + 112);
      fg.addColorStop(0, `${f.c1}26`);
      fg.addColorStop(1, "rgba(255,255,255,0.025)");
      roundRect(ctx, fx + 10, fy - 7, 56, 16, 6, `${f.c1}44`);
      roundRect(ctx, fx, fy, 172, 112, 18, fg, `${f.c1}60`, 1.4);
      text(ctx, f.glyph, fx + 18, fy + 34, 17, f.c1, 700);
      roundRect(ctx, fx + 120, fy + 14, 38, 24, 12, "rgba(255,255,255,0.12)");
      text(ctx, f.count, fx + 139, fy + 30, 12, "#f2efe9", 700, "center");
      text(ctx, f.title, fx + 16, fy + 92, 15, "#f2efe9", 600);
    });

    roundRect(ctx, lx + 40, ly + 572, pw - 80, 50, 25, "rgba(255,255,255,0.06)", "rgba(242,239,233,0.12)");
    text(ctx, "Home", lx + 98, ly + 602, 13, "#e4c596", 600, "center");
    text(ctx, "Settings", lx + pw - 98, ly + 602, 13, "#c0bdb5", 500, "center");
    roundRect(ctx, lx + pw / 2 - 24, ly + 560, 48, 48, 24, "#f2efe9");
    text(ctx, "+", lx + pw / 2, ly + 593, 26, "#141518", 600, "center");
  }

  // Right Phone: Elevated 3D Titanium Card Detail
  const rx = 612;
  const ry = 92;
  drawPhone(rx, ry, pw, ph);

  text(ctx, "Card Detail", rx + 28, ry + 76, 24, "#f2efe9", 700);
  roundRect(ctx, rx + pw - 124, ry + 48, 96, 30, 15, "rgba(228,197,150,0.14)", "rgba(228,197,150,0.4)");
  text(ctx, step < 2 ? "NFC · OCR" : "180s AUTO", rx + pw - 76, ry + 67, 11, "#e4c596", 700, "center", MONO_FONT);

  const cx = rx + 28;
  const cy = ry + 112;
  const cw = pw - 56;
  const ch = 222;

  // 3D laminate side thickness slab (parallax edge)
  roundRect(ctx, cx + 7, cy + 8, cw, ch, 22, "#242230", "rgba(228,197,150,0.4)", 1.5);

  const cardGrad = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
  if (step === 2) {
    cardGrad.addColorStop(0, "#1d1f28");
    cardGrad.addColorStop(0.5, "#15171e");
    cardGrad.addColorStop(1, "#101218");
  } else {
    cardGrad.addColorStop(0, "#332c3e");
    cardGrad.addColorStop(0.42, "#262836");
    cardGrad.addColorStop(0.72, "#1c1e28");
    cardGrad.addColorStop(1, "#14161e");
  }
  roundRect(ctx, cx, cy, cw, ch, 22, cardGrad, "rgba(242,239,233,0.28)", 1.6);

  // Diagonal metallic specular shimmer stripe across card face
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx, cy, cw, ch, 22);
  ctx.clip();
  const shim = ctx.createLinearGradient(cx + 30, cy, cx + cw - 30, cy + ch);
  shim.addColorStop(0, "rgba(255,255,255,0)");
  shim.addColorStop(0.45, "rgba(228,197,150,0.08)");
  shim.addColorStop(0.52, "rgba(255,255,255,0.14)");
  shim.addColorStop(0.6, "rgba(255,255,255,0)");
  ctx.fillStyle = shim;
  ctx.fillRect(cx, cy, cw, ch);
  ctx.restore();

  if (step < 2) {
    // Detailed brushed gold EMV chip with contact grid lines
    const chip = ctx.createLinearGradient(cx + 26, cy + 64, cx + 76, cy + 102);
    chip.addColorStop(0, "#f7e6c4");
    chip.addColorStop(0.5, "#dfc088");
    chip.addColorStop(1, "#b48a49");
    roundRect(ctx, cx + 26, cy + 66, 50, 36, 7, chip, "rgba(120,86,32,0.6)", 1);
    ctx.strokeStyle = "rgba(110,78,28,0.55)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + 26, cy + 78);
    ctx.lineTo(cx + 76, cy + 78);
    ctx.moveTo(cx + 26, cy + 90);
    ctx.lineTo(cx + 76, cy + 90);
    ctx.moveTo(cx + 43, cy + 66);
    ctx.lineTo(cx + 43, cy + 102);
    ctx.moveTo(cx + 59, cy + 66);
    ctx.lineTo(cx + 59, cy + 102);
    ctx.stroke();

    // Concentric NFC contactless arcs
    ctx.strokeStyle = "rgba(228,197,150,0.75)";
    ctx.lineWidth = 1.8;
    [10, 17, 24].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx + cw - 42, cy + 84, r, -0.65, 0.65);
      ctx.stroke();
    });

    text(ctx, "CARDVAULT TITANIUM", cx + 26, cy + 38, 11, "#e4c596", 700, "left", MONO_FONT);
    text(ctx, "EMV NFC", cx + cw - 26, cy + 38, 10, "#d6d3cb", 600, "right", MONO_FONT);

    const num = step === 0 ? "••••  ••••  ••••  ••••" : "4532  ••••  ••••  8841";
    text(ctx, num, cx + 26, cy + 152, 21, "#f2efe9", 600, "left", MONO_FONT);
    text(ctx, "ADARSH SAHU", cx + 26, cy + 196, 13, "#d6d3cb", 600, "left", MONO_FONT);
    text(ctx, "VALID 08/29", cx + cw - 26, cy + 196, 12, "#b5b2aa", 500, "right", MONO_FONT);
  } else {
    ctx.fillStyle = "#090a0d";
    ctx.fillRect(cx + 2, cy + 28, cw - 4, 42);
    roundRect(ctx, cx + 24, cy + 92, cw - 114, 36, 7, "rgba(255,255,255,0.09)");
    text(ctx, "AUTHORIZED SIGNATURE", cx + 36, cy + 115, 10, "#b5b2aa", 500, "left", MONO_FONT);
    roundRect(ctx, cx + cw - 80, cy + 92, 56, 36, 7, "rgba(134,239,172,0.16)", "#86efac", 1.4);
    text(ctx, "409", cx + cw - 52, cy + 116, 16, "#86efac", 700, "center", MONO_FONT);
    text(ctx, "ENC: AES-256-GCM · ANDROID KEYSTORE", cx + 26, cy + 190, 11, "#86efac", 600, "left", MONO_FONT);
  }

  const rows = [
    ["Encryption", "AES-256-GCM via Google Tink"],
    ["Card Input", "CameraX OCR + NFC EMV Tap"],
    ["Permissions", "Zero Network · 100% Local"],
    ["Protection", "Biometric · 180s Auto-Exit"],
  ];
  rows.forEach(([k, v], idx) => {
    const ry2 = ry + 368 + idx * 58;
    roundRect(ctx, rx + 28, ry2, pw - 56, 48, 12, "rgba(255,255,255,0.04)", "rgba(242,239,233,0.08)");
    text(ctx, k, rx + 44, ry2 + 29, 13, "#b5b2aa", 500);
    text(ctx, v, rx + pw - 44, ry2 + 29, 12, "#f2efe9", 600, "right");
  });

  roundRect(ctx, rx + 28, ry + 606, pw - 56, 30, 9, `${pillCol}18`, `${pillCol}55`, 1.2);
  text(
    ctx,
    step === 0 ? "CLICK SCREEN -> UNLOCK VAULT" : step === 1 ? "CLICK SCREEN -> FLIP 3D CARD" : "VAULT VERIFIED · TAP TO RESET",
    rx + pw / 2,
    ry + 625,
    10,
    pillCol,
    700,
    "center",
    MONO_FONT,
  );
}

/**
 * Prompt Optimizer — Calm dark warm-graphite prompt studio preview (1120x700).
 */
export function drawPromptOptimizer(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#121318");
  bg.addColorStop(0.5, "#171920");
  bg.addColorStop(1, "#111216");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  text(ctx, "Prompt Optimizer", 46, 64, 28, "#f2efe9", 700);
  text(ctx, "PROMPT ENGINEERING STUDIO FOR GEMINI · BYOK", 300, 62, 11, "#e4c596", 600, "left", MONO_FONT);

  const chips = ["Chain-of-Thought", "Coding", "RACE", "COAST", "Live Voice"];
  let cx = 46;
  chips.forEach((c, i) => {
    const cw = c.length * 10 + 32;
    roundRect(
      ctx,
      cx,
      92,
      cw,
      34,
      17,
      i === 0 ? "rgba(228,197,150,0.18)" : "rgba(255,255,255,0.05)",
      i === 0 ? "#e4c596" : "rgba(242,239,233,0.12)",
    );
    text(ctx, c, cx + cw / 2, 113, 13, i === 0 ? "#f2efe9" : "#c0bdb5", 600, "center");
    cx += cw + 12;
  });

  roundRect(ctx, 46, 152, 474, 496, 18, "rgba(22,24,30,0.92)", "rgba(242,239,233,0.09)");
  text(ctx, "ROUGH INPUT", 72, 190, 11, "#b5b2aa", 600, "left", MONO_FONT);
  const raw = [
    "Write an Android coroutine cache",
    "that deduplicates parallel requests",
    "and avoids memory leaks when",
    "screens rotate.",
  ];
  raw.forEach((l, i) => text(ctx, l, 72, 240 + i * 32, 19, "#e4e1d9", 400));

  roundRect(ctx, 72, 566, 184, 46, 12, "#f2efe9");
  text(ctx, "Optimize Prompt", 164, 594, 15, "#141518", 700, "center");

  roundRect(ctx, 544, 152, 530, 496, 18, "rgba(26,28,34,0.95)", "rgba(228,197,150,0.34)", 1.6);
  text(ctx, "OPTIMIZED SYSTEM PROMPT · READY TO RUN", 570, 190, 11, "#e4c596", 600, "left", MONO_FONT);
  const out = [
    "Role: Staff Android & Kotlin Concurrency Engineer",
    "",
    "Objective: Implement a thread-safe in-flight request",
    "coalescer using Mutex + Deferred<T>.",
    "",
    "Constraints:",
    "• Lifecycle-aware cancellation without leaking scopes",
    "• Bounded LRU eviction with deterministic tests",
    "• Explicit Time/Space complexity & edge-case matrix",
    "",
    "Output Format: Production Kotlin + Unit Test Suite",
  ];
  out.forEach((l, i) => {
    const isHead =
      l.startsWith("Role:") || l.startsWith("Objective:") || l.startsWith("Constraints:") || l.startsWith("Output");
    text(ctx, l, 570, 234 + i * 31, 15, isHead ? "#f2efe9" : "#d6d3cb", isHead ? 600 : 400);
  });
}

/**
 * WaterBud — WearOS Circular AMOLED Smartwatch Studio Showcase (1120x700).
 */
export function drawWaterBud(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#101316");
  bg.addColorStop(0.5, "#141a1e");
  bg.addColorStop(1, "#0d1013");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.42, H * 0.52, 20, W * 0.42, H * 0.52, 340);
  glow.addColorStop(0, "rgba(94,234,212,0.18)");
  glow.addColorStop(1, "rgba(16,19,22,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  text(ctx, "WaterBud", 48, 62, 28, "#f2efe9", 700);
  text(ctx, "WEAR OS SMARTWATCH · BATTERY-FIRST HYDRATION", 204, 60, 11, "#93d8c0", 600, "left", MONO_FONT);

  // Watch straps top & bottom
  const wx = 380;
  const wy = 368;
  roundRect(ctx, wx - 76, 108, 152, 120, 22, "#1c1f24", "rgba(242,239,233,0.12)");
  roundRect(ctx, wx - 76, 510, 152, 120, 22, "#1c1f24", "rgba(242,239,233,0.12)");

  // Matte circular watch crown button
  roundRect(ctx, wx + 184, wy - 28, 22, 56, 8, "#2c3038", "rgba(242,239,233,0.22)");

  // Outer watch casing
  ctx.beginPath();
  ctx.arc(wx, wy, 192, 0, Math.PI * 2);
  ctx.fillStyle = "#191c22";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(242,239,233,0.22)";
  ctx.stroke();

  // Inner AMOLED face
  ctx.beginPath();
  ctx.arc(wx, wy, 174, 0, Math.PI * 2);
  ctx.fillStyle = "#090b0e";
  ctx.fill();

  // Background ring track
  ctx.beginPath();
  ctx.arc(wx, wy, 146, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(147,216,192,0.14)";
  ctx.lineWidth = 16;
  ctx.stroke();

  // 76% Hydration Progress Arc
  ctx.beginPath();
  ctx.arc(wx, wy, 146, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.76);
  ctx.strokeStyle = "#5eead4";
  ctx.lineCap = "round";
  ctx.lineWidth = 16;
  ctx.stroke();

  // Minimalist water droplet icon
  ctx.fillStyle = "#5eead4";
  ctx.beginPath();
  ctx.moveTo(wx, wy - 86);
  ctx.bezierCurveTo(wx + 22, wy - 56, wx + 22, wy - 38, wx, wy - 38);
  ctx.bezierCurveTo(wx - 22, wy - 38, wx - 22, wy - 56, wx, wy - 86);
  ctx.fill();

  text(ctx, "1.9 L", wx, wy + 22, 56, "#f2efe9", 700, "center");
  text(ctx, "of 2.5 L daily goal", wx, wy + 52, 16, "#b5b2aa", 500, "center");

  roundRect(ctx, wx - 64, wy + 76, 128, 38, 19, "rgba(94,234,212,0.18)", "#5eead4", 1.5);
  text(ctx, "+250 ml", wx, wy + 101, 16, "#f2efe9", 700, "center");

  // Right-side feature spec cards
  const specs = [
    ["Haptic Nudge", "Gentle wrist pulse intervals without noisy phone alerts."],
    ["Battery-Conscious", "WorkManager & Doze-friendly scheduling built for Wear OS."],
    ["1-Tap Watch Tile", "Log a glass straight from your watch face in under a second."],
  ];
  specs.forEach(([title, desc], i) => {
    const sy = 186 + i * 136;
    roundRect(ctx, 640, sy, 430, 114, 18, "rgba(22,26,31,0.92)", "rgba(242,239,233,0.1)");
    text(ctx, title, 668, sy + 42, 20, "#f2efe9", 650);
    text(ctx, desc.slice(0, 42), 668, sy + 72, 14, "#b5b2aa", 400);
    if (desc.length > 42) text(ctx, desc.slice(42).trim(), 668, sy + 92, 14, "#b5b2aa", 400);
  });
}

/**
 * HasdeoApp — Grocery & Commerce Android App Showcase (1120x700).
 */
export function drawHasdeo(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#121316");
  bg.addColorStop(0.5, "#181a18");
  bg.addColorStop(1, "#101114");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  text(ctx, "HasdeoApp", 48, 62, 28, "#f2efe9", 700);
  text(ctx, "HYPERLOCAL GROCERY & E-COMMERCE · ANDROID", 224, 60, 11, "#e4c596", 600, "left", MONO_FONT);

  // Left phone showcase
  const px = 64;
  const py = 104;
  const pw = 340;
  const ph = 556;
  roundRect(ctx, px, py, pw, ph, 34, "#15171c", "rgba(242,239,233,0.18)", 2.2);
  text(ctx, "Hasdeo Fresh", px + 26, py + 62, 22, "#f2efe9", 700);
  roundRect(ctx, px + 24, py + 82, pw - 48, 38, 19, "rgba(255,255,255,0.06)");
  text(ctx, "Search fresh groceries...", px + 44, py + 106, 13, "#9c9991", 400);

  const items = [
    ["Fresh Produce", "Organic vegetables & fruit", "₹120", "#86efac"],
    ["Daily Essentials", "Milk, bread & pantry staples", "₹85", "#e4c596"],
    ["Express Basket", "30-min local store dispatch", "FREE", "#93d8c0"],
  ];
  items.forEach(([t, d, p, c], i) => {
    const iy = py + 140 + i * 112;
    roundRect(ctx, px + 24, iy, pw - 48, 96, 16, "rgba(255,255,255,0.04)", "rgba(242,239,233,0.09)");
    roundRect(ctx, px + 38, iy + 20, 56, 56, 14, `${c}24`, `${c}66`);
    text(ctx, t, px + 110, iy + 42, 16, "#f2efe9", 650);
    text(ctx, d, px + 110, iy + 66, 12, "#b5b2aa", 400);
    text(ctx, p, px + pw - 38, iy + 42, 14, c, 700, "right", MONO_FONT);
  });

  roundRect(ctx, px + 24, py + 486, pw - 48, 46, 14, "#f2efe9");
  text(ctx, "Checkout · 3 items", px + pw / 2, py + 514, 14, "#141518", 700, "center");

  // Right architecture summary
  roundRect(ctx, 444, 120, 620, 520, 22, "rgba(22,24,29,0.92)", "rgba(242,239,233,0.1)");
  text(ctx, "BUILT FOR LOCAL COMMERCE", 480, 174, 12, "#e4c596", 700, "left", MONO_FONT);
  text(ctx, "End-to-end Android grocery", 480, 224, 32, "#f2efe9", 700);
  text(ctx, "ordering & storefront platform.", 480, 264, 32, "#c0bdb5", 600);

  const bullets = [
    ["Real-Time Catalog", "Category browsing, search, and live stock availability."],
    ["Cart & Order Tracking", "Smooth basket management and instant order status updates."],
    ["Android-First UX", "Built with modern Kotlin, MVVM, and responsive material cards."],
  ];
  bullets.forEach(([b, desc], i) => {
    const by = 322 + i * 96;
    roundRect(ctx, 480, by, 548, 78, 14, "rgba(255,255,255,0.035)", "rgba(242,239,233,0.08)");
    text(ctx, b, 504, by + 32, 16, "#f2efe9", 650);
    text(ctx, desc, 504, by + 56, 13, "#b5b2aa", 400);
  });
}

/**
 * Founder Dossier — Adarsh Sahu (Founder at Technited Minds · Android Engineer at Lenskart) (1120x700).
 */
export function drawFounderDossier(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#111216");
  bg.addColorStop(0.55, "#16171d");
  bg.addColorStop(1, "#0e0f13");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.8, H * 0.25, 20, W * 0.8, H * 0.25, 380);
  glow.addColorStop(0, "rgba(228,197,150,0.16)");
  glow.addColorStop(1, "rgba(17,18,22,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Outer editorial frame
  roundRect(ctx, 40, 36, W - 80, H - 72, 24, "rgba(20,22,28,0.92)", "rgba(228,197,150,0.24)", 1.6);

  // Top role pills
  roundRect(ctx, 76, 76, 268, 36, 18, "rgba(228,197,150,0.16)", "rgba(228,197,150,0.5)");
  text(ctx, "FOUNDER · TECHNITED MINDS", 210, 99, 12, "#e4c596", 700, "center", MONO_FONT);

  roundRect(ctx, 360, 76, 286, 36, 18, "rgba(147,216,192,0.14)", "rgba(147,216,192,0.42)");
  text(ctx, "ANDROID ENGINEER · LENSKART", 503, 99, 12, "#93d8c0", 700, "center", MONO_FONT);

  // Main Name & Bio
  text(ctx, "Adarsh Sahu", 76, 194, 58, "#f2efe9", 700);
  text(ctx, "Building Android apps at Lenskart,", 76, 246, 22, "#d6d3cb", 400);
  text(ctx, "and creating independent products at Technited Minds.", 76, 278, 22, "#b5b2aa", 400);

  // Three capability pillars
  const pillars = [
    {
      kicker: "WORK",
      title: "Android @ Lenskart",
      lines: ["Production Android apps,", "Jetpack Compose UI, and", "mobile app performance."],
      accent: "#93d8c0",
    },
    {
      kicker: "FOUNDER",
      title: "Technited Minds",
      lines: ["Building Calibre, Adrish,", "CardVault, Horby, Audio Amigos,", "and Prompt Optimizer."],
      accent: "#e4c596",
    },
    {
      kicker: "TECH STACK",
      title: "Kotlin · Rust · Web",
      lines: ["Android SDK, Compose, Room,", "Rust / Tauri desktop apps,", "and modern web tools."],
      accent: "#d8ccff",
    },
  ];

  pillars.forEach((p, idx) => {
    const px = 76 + idx * 328;
    const py = 330;
    roundRect(ctx, px, py, 308, 224, 18, "rgba(255,255,255,0.035)", "rgba(242,239,233,0.1)");
    text(ctx, p.kicker, px + 22, py + 38, 11, p.accent, 700, "left", MONO_FONT);
    text(ctx, p.title, px + 22, py + 76, 19, "#f2efe9", 650);
    p.lines.forEach((ln, li) => {
      text(ctx, ln, px + 22, py + 116 + li * 26, 14, "#b5b2aa", 400);
    });
  });

  // Footer link bar
  text(ctx, "github.com/sahuadarsh0   ·   linkedin.com/in/sahuadarsh0   ·   x.com/sahuadarsh0", 76, H - 72, 13, "#c0bdb5", 500, "left", MONO_FONT);
}

/**
 * Contact Hardware OLED Module (1120x580) — Sleek built-in motherboard status display
 * that rises cleanly out of the PCIe x16 slot on the Contact stop while leaving the
 * central neon-blue "T" CPU chip untouched in front of it!
 */
export function drawContactOled(ctx: CanvasRenderingContext2D, W: number, H: number, t: number) {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#090b10");
  bg.addColorStop(0.55, "#0d111a");
  bg.addColorStop(1, "#080a0f");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle neon-blue ambient OLED rim glow
  const glow = ctx.createRadialGradient(W * 0.72, H * 0.3, 20, W * 0.72, H * 0.3, 360);
  glow.addColorStop(0, "rgba(18,145,255,0.16)");
  glow.addColorStop(1, "rgba(9,11,16,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Outer hardware bezel frame
  roundRect(ctx, 32, 28, W - 64, H - 56, 20, "rgba(12,15,22,0.92)", "rgba(56,189,248,0.22)", 1.6);

  // Top telemetry bar
  ctx.fillStyle = "#34d399";
  ctx.beginPath();
  ctx.arc(70, 74, 6, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, "TECHNITED MINDS  ·  DIRECT CHANNEL ONLINE", 90, 79, 13, "#93c5fd", 700, "left", MONO_FONT);
  text(ctx, "TM-IO // READY", W - 66, 79, 12, "#8c8d90", 600, "right", MONO_FONT);

  // Main message
  text(ctx, "Start a project.", 64, 174, 52, "#f2f1ed", 700);
  text(ctx, "Mobile apps, desktop tools, and custom web builds.", 64, 218, 20, "#b8b8b4", 400);

  // Live hardware oscilloscope signal line
  const sx = 64;
  const sw = W - 128;
  const sy = 312;
  roundRect(ctx, sx, sy - 48, sw, 96, 14, "rgba(6,8,12,0.85)", "rgba(255,255,255,0.08)", 1.2);

  // Faint oscilloscope grid
  ctx.strokeStyle = "rgba(56,189,248,0.08)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx + 12, sy);
  ctx.lineTo(sx + sw - 12, sy);
  ctx.stroke();

  // Animated clean digital heartbeat pulse trace
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  const pts = 96;
  for (let i = 0; i <= pts; i++) {
    const f = i / pts;
    const x = sx + 16 + f * (sw - 32);
    const phase = (f * 3.0 - t * 0.45) % 1;
    const p = phase < 0 ? phase + 1 : phase;
    let yOff = 0;
    if (p > 0.42 && p < 0.48) yOff = -Math.sin(((p - 0.42) / 0.06) * Math.PI) * 34;
    else if (p >= 0.48 && p < 0.53) yOff = Math.sin(((p - 0.48) / 0.05) * Math.PI) * 20;
    else if (p >= 0.53 && p < 0.58) yOff = -Math.sin(((p - 0.53) / 0.05) * Math.PI) * 10;
    const y = sy + yOff;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Bottom 3 direct contact spec cards
  const cards = [
    ["EMAIL", "hello@technitedminds.com", "#60a5fa"],
    ["WHATSAPP & CALL", "+91 88172 59080", "#6ee7b7"],
    ["FOUNDER", "Adarsh Sahu · Lenskart", "#e4c596"],
  ];
  cards.forEach(([k, v, col], idx) => {
    const cx = 64 + idx * 336;
    const cy = 400;
    roundRect(ctx, cx, cy, 316, 114, 14, "rgba(255,255,255,0.035)", "rgba(242,241,237,0.1)");
    text(ctx, k, cx + 22, cy + 38, 11, col, 700, "left", MONO_FONT);
    text(ctx, v, cx + 22, cy + 78, 17, "#f2f1ed", 600);
  });
}
