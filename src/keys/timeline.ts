/**
 * Nine resting stops, one swipe apart, with brisk, responsive pacing.
 *
 * Stop 0 -> 0.00 : Hero (TECHNITED / MINDS)
 * Stop 1 -> 1.45 : Calibre (Highlight #1 — AI Mock Interview Studio)
 * Stop 2 -> 2.16 : Adrish (Highlight #2 — Full Live Coding Workbench)
 * Stop 3 -> 2.64 : Adrish (Stealth Glass Shield + Before/After Split Proof)
 * Stop 4 -> 3.22 : CardVault (Boom Scatter Settle -> Locked Android Vault)
 * Stop 5 -> 3.72 : CardVault (Unlocked Folder Grid + Flipped 3D Titanium Card)
 * Stop 6 -> 4.45 : Audio Amigos (Live Script-to-Voice Studio)
 * Stop 7 -> 5.35 : More work (Horby, Prompt Optimizer, WifiCam, WaterBud, HasdeoApp, Adarsh Sahu)
 * Stop 8 -> 6.50 : Contact (HELLO)
 */
export const LAST_STOP = 8;

/** The stop each jump-nav button opens: hero, Calibre, Adrish, CardVault, Audio Amigos, More work, Contact. */
export const DOORS = [0, 1, 2, 4, 6, 7, 8];

/* From each stop to the next: duration in seconds if left alone, then [fraction of leg, story position] */
export const LEG: [number, [number, number][]][] = [
  // 0 -> 1: Hero to Calibre
  [
    1.05,
    [
      [0, 0],
      [0.06, 0.22],
      [0.84, 1.18],
      [1, 1.45],
    ],
  ],
  // 1 -> 2: Calibre to Adrish (Open Workbench)
  [
    0.9,
    [
      [0, 1.45],
      [0.06, 1.85],
      [0.38, 2.0],
      [0.92, 2.12],
      [1, 2.16],
    ],
  ],
  // 2 -> 3: Adrish Open to Adrish Stealth Glass + Before/After Split Proof
  [
    0.85,
    [
      [0, 2.16],
      [0.08, 2.26],
      [0.88, 2.52],
      [1, 2.64],
    ],
  ],
  // 3 -> 4: Adrish Stealth (3D CPU Die Hardware Enclave Vault Opening) to CardVault (Locked)
  [
    1.6,
    [
      [0, 2.64],
      [0.08, 2.86],
      [0.24, 2.95],
      [0.44, 2.995],
      [0.58, 3.015],
      [0.78, 3.15],
      [1, 3.22],
    ],
  ],
  // 4 -> 5: CardVault Locked to CardVault Unlocked & Flipped
  [
    0.95,
    [
      [0, 3.22],
      [0.14, 3.35],
      [0.86, 3.62],
      [1, 3.72],
    ],
  ],
  // 5 -> 6: CardVault to Audio Amigos
  [
    0.9,
    [
      [0, 3.72],
      [0.06, 3.9],
      [0.36, 4.0],
      [0.92, 4.3],
      [1, 4.45],
    ],
  ],
  // 6 -> 7: Audio Amigos to More work
  [
    0.9,
    [
      [0, 4.45],
      [0.06, 4.86],
      [0.36, 5.0],
      [0.92, 5.22],
      [1, 5.35],
    ],
  ],
  // 7 -> 8: More work to Contact (HELLO)
  [
    1.0,
    [
      [0, 5.35],
      [0.05, 5.75],
      [0.72, 5.99],
      [0.98, 6.0],
      [1, 6.5],
    ],
  ],
];

/** Where in the story a position between stops is. Whole numbers start each section. */
export const point = (x: number) => {
  const k = Math.min(LAST_STOP - 1, Math.max(0, Math.floor(x)));
  const u = x - k;
  const P = LEG[k][1];
  let n = 1;
  while (n < P.length - 1 && u > P[n][0]) n++;
  const a = P[n - 1];
  const b = P[n];
  return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]);
};
