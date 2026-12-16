/** Everything the Technited Minds site says lives here. */

export const studio = {
  name: "Technited Minds",
  tagline: "Applied AI & Native Systems — Founded by Adarsh Sahu.",
  email: "hello@technitedminds.com",
  phone: "+918817259080",
  phoneDisplay: "+91 88172 59080",
  whatsappNumber: "918817259080",
  github: "https://github.com/TechnitedMinds",
  twitter: "https://x.com/technitedminds",
  linkedin: "https://www.linkedin.com/in/sahuadarsh0/",
  founderGithub: "https://github.com/sahuadarsh0",
  headline: ["Applied AI.", "Native Systems."],
  subline:
    "Local-first AI software, stealth desktop tools, and resilient mobile products crafted from Bengaluru.",
  /** Spelled in 3D raised keycaps on the hero screen. */
  spelled: ["TECHNITED", "MINDS"] as const,
};

export const emailConfig = {
  serviceId: "service_sl2xt3x",
  templateId: "template_94vpw1r",
  publicKey: "r_ReOTjngtydBWSzF",
};

export interface ProductScene {
  id: "calibre" | "adrish" | "cardvault" | "audio";
  name: string;
  tag: string;
  highlight?: boolean;
  /** Concise capability chips displayed below the copy so every section feels rich and grounded. */
  specs: string[];
  /** First line shows on entry; second line swaps in once the 3D scene makes its point. */
  lines: string[];
  action: string;
  href?: string;
  inquirySubject?: string;
}

/**
 * The four flagship products in scroll order.
 * Calibre and Adrish lead as the twin highlight showcase.
 */
export const products: ProductScene[] = [
  {
    id: "calibre",
    name: "Calibre",
    tag: "Highlight · AI Mock Interview Studio",
    highlight: true,
    specs: ["Gemini Live Voice", "6-Axis Gaze Vision", "Filler Forensics"],
    lines: [
      "Practice on camera. Know how you actually hold the room.",
      "Sub-second Gemini voice, live eye-line tracking, and verbatim filler forensics.",
    ],
    action: "Request Early Access",
    inquirySubject: "Early access inquiry — Calibre",
  },
  {
    id: "adrish",
    name: "Adrish",
    tag: "Highlight · Stealth Desktop Co-Pilot",
    highlight: true,
    specs: ["6.1 MB Rust + Tauri", "NSWindowSharingNone", "Dual Metal Whisper"],
    lines: [
      "Live coding and system design, right beneath your webcam.",
      "Unseen by screen share. Before vs After — nothing leaks through.",
    ],
    action: "Request Early Access",
    inquirySubject: "Early access inquiry — Adrish",
  },
  {
    id: "cardvault",
    name: "CardVault",
    tag: "Offline Android Wallet",
    specs: ["AES-256-GCM Tink", "NFC EMV + OCR", "Zero Network"],
    lines: [
      "Every physical card, encrypted 100% offline on Android.",
      "Hardware Keystore encryption, NFC tap-to-read, and 3D tilt-and-flip cards.",
    ],
    action: "Request Early Access",
    inquirySubject: "Early access inquiry — CardVault",
  },
  {
    id: "audio",
    name: "Audio Amigos",
    tag: "Live Script-to-Voice Studio",
    specs: ["Multi-Speaker Scripts", "48 kHz Stereo", "Web Studio"],
    lines: [
      "Turn plain text prompts into voice-ready studio audio.",
      "Structured scripts and natural narration for demos, learning, and media.",
    ],
    action: "Open Audio Amigos",
    href: "https://audiosamigos.technitedminds.com",
  },
];

export type MoreScreenKey = "horby" | "prompt" | "wificam" | "waterbud" | "hasdeo" | "founder";

export interface WorkItem {
  name: string;
  note: string;
  href?: string;
  /** Every entry raises its own bespoke 3D visual screen on hover/focus. */
  screen: MoreScreenKey;
}

/** The "More work" list — every item has a dedicated 3D screen and musical sound feedback. */
export const more: { title: string; items: WorkItem[] } = {
  title: "More work",
  items: [
    {
      name: "Horby",
      note: "Private AI dictation · macOS, Win & Linux",
      href: "https://github.com/sahuadarsh0/horby",
      screen: "horby",
    },
    {
      name: "Prompt Optimizer",
      note: "Gemini prompt studio · Live",
      href: "https://promptoptimizer.technitedminds.com",
      screen: "prompt",
    },
    {
      name: "WifiCam Studio",
      note: "4K Android-to-PC webcam · Rust",
      href: "https://github.com/sahuadarsh0/wificam",
      screen: "wificam",
    },
    {
      name: "WaterBud",
      note: "WearOS hydration reminder",
      href: "https://github.com/sahuadarsh0/WaterBud",
      screen: "waterbud",
    },
    {
      name: "HasdeoApp",
      note: "Grocery & commerce · Android",
      href: "https://github.com/TechnitedMinds/HasdeoApp",
      screen: "hasdeo",
    },
    {
      name: "Adarsh Sahu",
      note: "Founder, Technited Minds · Android @ Lenskart",
      href: "https://www.linkedin.com/in/sahuadarsh0/",
      screen: "founder",
    },
  ],
};

export const contact = {
  title: "Let’s build.",
  text: "Applied AI products, native apps, and custom engineering. Share your brief and we’ll reply with next steps.",
  /** Spelled in 3D keys on the final screen. */
  spelled: "HELLO",
};

/** Contextual interactive hints in the bottom-left corner. */
export const hints = {
  typeName: "Type your name. Go on.",
  typeNameTouch: "Type your name",
  typing: "The keys spell it. Keep typing.",
  locked: "Stealth shield active — click or type to test.",
  lockedTouch: "Stealth shield active — tap the keys.",
  stopped: (n: number) => `${n} ${n === 1 ? "touch" : "touches"} stopped. Invisible to screen share.`,
  vaultUnlock: "Click screen to unlock CardVault.",
  vaultUnlockTouch: "Tap screen to unlock CardVault.",
  vaultFlip: "Click card to flip 3D front / back.",
  vaultFlipTouch: "Tap card to flip front / back.",
};
