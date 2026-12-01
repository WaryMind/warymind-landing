/**
 * Single source of truth for site-wide content: metadata, navigation,
 * products, contact. Edit here — components read from this file.
 */

export const site = {
  name: "WaryMind",
  legalName: "WaryMind, Inc.",
  url: "https://warymind.com",
  /** Company positioning — used for SEO, structured data and the hero eyebrow. */
  category: "AI-Native Cybersecurity Company",
  positioning:
    "WaryMind is an AI-native cybersecurity company building intelligent security products for modern infrastructure.",
  title: "WaryMind — AI-Native Cybersecurity Company",
  description:
    "WaryMind is an AI-native cybersecurity company building intelligent security products for modern infrastructure: WaryMind IR, SupremeHost and LeakWatch.",
  tagline: "Security intelligence for modern infrastructure.",
  locale: "en_US",
  themeColor: "#060a13",
  ogImage: "/og.png",
  foundingYear: 2026,

  email: "info@warymind.com",
  /**
   * Where vulnerability reports go: published in /.well-known/security.txt and on /security.
   * This mailbox must exist and be read (or forward to someone who does) before launch.
   */
  securityEmail: "security@warymind.com",

  /**
   * Overview video. Leave `null` until the 1-minute video exists — the
   * "Watch Overview" dialog then shows a "coming soon" state with a contact CTA.
   * Accepts a YouTube embed URL (https://www.youtube-nocookie.com/embed/<id>)
   * or a same-origin .mp4 path.
   */
  overviewVideo: null as string | null,

  social: {
    // TODO(warymind): replace with real profile URLs.
    linkedin: "https://www.linkedin.com/company/warymind",
    github: "https://github.com/warymind",
    x: "https://x.com/warymindcom",
    youtube: "https://www.youtube.com/@warymind",
  },
} as const;

export type NavLink = { label: string; href: string; description?: string };
export type NavItem = { label: string; href?: string; children?: NavLink[] };

export const products = [
  {
    id: "warymind-ir",
    name: "WaryMind IR",
    tagline: "AI-powered incident investigation and response.",
    tags: ["IR", "Threat Analysis", "Automation"],
    accent: "brand", // platinum
    // "ir" = the full WaryMind IR logo (IrLogo.astro, variant "full") stands in for the name on
    // the product card and the product page title (no compact logo + name text side by side)
    logo: "ir",
    visual: "/images/products/warymind-ir.svg",
    href: "/products/warymind-ir",
    // product page (src/pages/products/[id].astro). Overview = the brand kit's own product line.
    overview:
      "WaryMind IR investigates security incidents end to end for SOC teams and MSSPs. It shows the evidence behind every conclusion and takes action only when a human approves.",
    capabilities: [
      {
        title: "End-to-end investigation",
        body: "Follows an incident from the first alert to its root cause and brings the attack timeline and the entities involved into one view.",
      },
      {
        title: "Evidence behind every conclusion",
        body: "An AI analyst summarises what happened, and every finding links back to the evidence it is based on.",
      },
      {
        title: "Human-approved response",
        body: "Response actions are prepared for your analysts and run only after a person approves them.",
      },
    ],
  },
  {
    id: "supremehost",
    name: "SupremeHost",
    // copy follows the product repo (WaryMind/supremehost README.md + ARCHITECTURE.md §1, §4–§9)
    tagline: "Kernel-level threat detection for Linux server fleets.",
    tags: ["eBPF", "Linux", "Fleet Management"],
    accent: "host", // blue / cyan
    // product card tile: the SupremeHost logo (sentinel shield) as an image in the round tile
    logo: "/images/products/supremehost-logo.svg",
    visual: "/images/products/supremehost.svg",
    href: "/products/supremehost",
    overview:
      "SupremeHost detects threats on Linux servers at the kernel level and runs the whole fleet from one dashboard. Its own agent and a Tetragon eBPF sensor watch every server, and only alerts from rules proven in shadow mode reach your team on Telegram.",
    capabilities: [
      {
        title: "One dashboard for the fleet",
        body: "Import a server list, install the agent on every host in waves and keep agents and sensors current through signed, staged rollouts. Every change is audited.",
      },
      {
        title: "Kernel-level detection",
        body: "A Tetragon eBPF sensor on every host watches processes, network connections and file integrity, and catches reverse shells through independent signals, with live evidence from the host.",
      },
      {
        title: "Only proven alerts",
        body: "Every rule runs in shadow mode first. It pages on Telegram only after its alerts were reviewed, none was a false positive and an admin promoted it.",
      },
      {
        title: "Secure by design",
        body: "The agent only connects out and accepts only typed, signed commands, so a compromised server cannot run code across the fleet. A silent host or a stopped sensor raises its own alert.",
      },
    ],
  },
  {
    id: "leakwatch",
    name: "LeakWatch",
    // copy follows the product repo (WaryMind/leakwatch README.md + ARCHITECTURE.md §1–§6)
    tagline: "Pre-deployment data leakage testing for network hardware.",
    tags: ["Data Leakage", "Network Devices", "BMC"],
    accent: "leak", // violet
    // product card tile: the LeakWatch logo (hexagon badge, design/tools/build_leakwatch_logo.py)
    logo: "/images/products/leakwatch-logo.svg",
    visual: "/images/products/leakwatch.svg",
    href: "/products/leakwatch",
    overview:
      "LeakWatch shows where a switch, server or BMC sends data, and what of that data is visible, before the device goes into production. The device runs in an isolated testbed that treats it as hostile, so approval rests on evidence rather than vendor statements.",
    capabilities: [
      {
        title: "Isolated, trusted testbed",
        body: "The device meets a fake internet that never reveals it is a test, while a capture port with no IP records every frame as hashed, sealed evidence.",
      },
      {
        title: "Behaviour under stimulus",
        body: "ZTP, cloud registration, time shifts and data-plane traffic draw out phone-home calls, hardcoded IPs and beacons. TLS interception shows what a device sends when it skips certificate checks.",
      },
      {
        title: "Data-plane, firmware and server checks",
        body: "Canary traffic shows whether a switch copies the user data it forwards, firmware analysis looks for implant indicators, and on servers the OS view is compared with the wire to expose BMC and NIC traffic.",
      },
      {
        title: "Rules for production",
        body: "Each device gets a diffable passport, an HTML report, a MUD profile and Suricata rules that alert when it reaches the destinations it used on the bench.",
      },
    ],
  },
] as const;

export type Product = (typeof products)[number];

export const solutions: NavLink[] = [
  {
    label: "Incident Response",
    href: "/products/warymind-ir",
    description: "Investigate and contain incidents fast.",
  },
  {
    label: "Infrastructure Security",
    href: "/products/supremehost",
    description: "Detect threats on every Linux server.",
  },
  {
    label: "Device Security",
    href: "/products/leakwatch",
    description: "Test network hardware for data leaks.",
  },
  {
    label: "Security Assessment",
    href: "/contact",
    description: "Expert review of your environment.",
  },
];

export const company: NavLink[] = [
  { label: "About", href: "/about", description: "Who we are and how we build." },
  { label: "Research", href: "/#approach", description: "Our approach to security research." },
  {
    label: "Careers",
    href: `mailto:${site.email}?subject=Careers%20at%20WaryMind`,
    description: "Join the team.",
  },
];

export const nav: NavItem[] = [
  {
    label: "Products",
    children: products.map((p) => ({ label: p.name, href: p.href, description: p.tagline })),
  },
  { label: "Solutions", children: solutions },
  { label: "Research", href: "/#approach" },
  { label: "Company", children: company },
];

export const footerColumns: { title: string; links: NavLink[] }[] = [
  { title: "Products", links: products.map((p) => ({ label: p.name, href: p.href })) },
  { title: "Solutions", links: solutions.map(({ label, href }) => ({ label, href })) },
  { title: "Company", links: company.map(({ label, href }) => ({ label, href })) },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
      { label: "Security", href: "/security" },
    ],
  },
];

/** "Get in touch" / "Request a demo" target: the static request-a-demo page (src/pages/contact.astro). */
export const contactHref = "/contact";
