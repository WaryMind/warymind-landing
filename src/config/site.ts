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
    // product card tile: "ir" = the WaryMind IR logo component (IrLogo.astro) in a pill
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
    tagline: "Host security, hardening and continuous monitoring.",
    tags: ["EDR", "Hardening", "Compliance"],
    accent: "host", // blue / cyan
    // product card tile: the SupremeHost logo (sentinel shield) as an image in the round tile
    logo: "/images/products/supremehost-logo.svg",
    visual: "/images/products/supremehost.svg",
    href: "/products/supremehost",
    overview:
      "SupremeHost secures the hosts your infrastructure runs on, with hardening, continuous monitoring and endpoint detection and response managed from one fleet view.",
    capabilities: [
      {
        title: "Fleet view",
        body: "Every host grouped by role, with its health, open alerts and enrollment status visible at a glance.",
      },
      {
        title: "Detection and monitoring",
        body: "Continuous monitoring of each host, with open alerts ranked from critical to low.",
      },
      {
        title: "Hardening and compliance",
        body: "Host hardening and compliance tracking across the whole fleet, from one console.",
      },
      {
        title: "Agent lifecycle",
        body: "Register, approve and update host agents from the console, from bootstrap to active.",
      },
    ],
  },
  {
    id: "leakwatch",
    name: "LeakWatch",
    tagline: "Network device and firmware security testing.",
    tags: ["Device Audit", "Firmware", "Data Leakage"],
    accent: "leak", // violet
    // product card tile: the LeakWatch logo (droplet + eye, design/tools/build_leakwatch_logo.py)
    logo: "/images/products/leakwatch-logo.svg",
    visual: "/images/products/leakwatch.svg",
    href: "/products/leakwatch",
    overview:
      "LeakWatch tests network devices and their firmware for security weaknesses and data leakage.",
    capabilities: [
      {
        title: "Device audit",
        body: "Assess routers and other network devices for security weaknesses in how they are built and configured.",
      },
      {
        title: "Firmware analysis",
        body: "Analyse device firmware for vulnerabilities, with each finding and an overall risk score.",
      },
      {
        title: "Data leakage",
        body: "Find where a device exposes data it should not.",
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
    description: "Harden and monitor every host.",
  },
  {
    label: "Device Security",
    href: "/products/leakwatch",
    description: "Audit network devices and firmware.",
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
