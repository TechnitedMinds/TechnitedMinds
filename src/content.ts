/** Everything the Technited Minds site says lives here. */

export const studio = {
  name: "Technited Minds",
  tagline: "Apps and tools built by Technited Minds.",
  email: "hello@technitedminds.com",
  phone: "+918817259080",
  phoneDisplay: "+91 88172 59080",
  whatsappNumber: "918817259080",
  github: "https://github.com/TechnitedMinds",
  twitter: "https://x.com/technitedminds",
  linkedin: "https://www.linkedin.com/in/sahuadarsh0/",
  founderGithub: "https://github.com/sahuadarsh0",
  headline: ["Apps & tools", "built to work."],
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
  specs: string[];
  lines: string[];
  action: string;
  href?: string;
  inquirySubject?: string;
}

/** Four flagship products in scroll order. Calibre and Adrish lead as highlights. */
export const products: ProductScene[] = [
  {
    id: "calibre",
    name: "Calibre",
    tag: "Highlight · Mock Interviews",
    highlight: true,
    specs: ["Live Voice", "Eye Contact", "Session Scorecard"],
    lines: [
      "Practice interviews on camera.",
      "Real-time voice, gaze tracking, and clear feedback.",
    ],
    action: "Request Early Access",
    inquirySubject: "Early access inquiry — Calibre",
  },
  {
    id: "adrish",
    name: "Adrish",
    tag: "Highlight · Interview Co-Pilot",
    highlight: true,
    specs: ["Mac Desktop", "Hidden on Screen Share", "Live Coding"],
    lines: [
      "Live coding help right below your camera.",
      "Hidden from screen share. Only you see it.",
    ],
    action: "Request Early Access",
    inquirySubject: "Early access inquiry — Adrish",
  },
  {
    id: "cardvault",
    name: "CardVault",
    tag: "Offline Android Wallet",
    specs: ["AES-256 Encrypted", "NFC & Camera Scan", "100% Offline"],
    lines: [
      "Keep all your cards safely offline on Android.",
      "Encrypted on your phone with zero internet access.",
    ],
    action: "Request Early Access",
    inquirySubject: "Early access inquiry — CardVault",
  },
  {
    id: "audio",
    name: "Audio Amigos",
    tag: "Audio Studio",
    specs: ["Script Builder", "Multi-Voice", "Web App"],
    lines: [
      "Turn plain text into voice-ready audio.",
      "Clean scripts and narration ready to share.",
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
  screen: MoreScreenKey;
}

export const more: { title: string; items: WorkItem[] } = {
  title: "More work",
  items: [
    {
      name: "Horby",
      note: "Desktop voice typing & notes",
      href: "https://github.com/sahuadarsh0/horby",
      screen: "horby",
    },
    {
      name: "Prompt Optimizer",
      note: "Prompt editor · Live",
      href: "https://promptoptimizer.technitedminds.com",
      screen: "prompt",
    },
    {
      name: "WifiCam Studio",
      note: "Android-to-PC 4K webcam",
      href: "https://github.com/sahuadarsh0/wificam",
      screen: "wificam",
    },
    {
      name: "WaterBud",
      note: "Wear OS water reminder",
      href: "https://github.com/sahuadarsh0/WaterBud",
      screen: "waterbud",
    },
    {
      name: "HasdeoApp",
      note: "Grocery shopping app",
      href: "https://github.com/TechnitedMinds/HasdeoApp",
      screen: "hasdeo",
    },
    {
      name: "Adarsh Sahu",
      note: "Founder · Android @ Lenskart",
      href: "https://www.linkedin.com/in/sahuadarsh0/",
      screen: "founder",
    },
  ],
};

export const contact = {
  title: "Let’s build.",
  text: "Have an app or product idea? Send a note and we’ll get back to you.",
  spelled: "HELLO",
};

export const hints = {
  hero: "Scroll to explore",
  locked: "Screen share shield on — click or type to test.",
  lockedTouch: "Screen share shield on — tap to test.",
  stopped: (n: number) => `${n} ${n === 1 ? "tap" : "taps"} blocked.`,
  vaultUnlock: "Click screen to unlock.",
  vaultUnlockTouch: "Tap screen to unlock.",
  vaultFlip: "Click card to flip.",
  vaultFlipTouch: "Tap card to flip.",
};
