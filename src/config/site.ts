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
    x: "https://x.com/warymind",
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
    href: "#warymind-ir",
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
    href: "#supremehost",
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
    href: "#leakwatch",
  },
] as const;

export type Product = (typeof products)[number];

export const solutions: NavLink[] = [
  {
    label: "Incident Response",
    href: "/#products",
    description: "Investigate and contain incidents fast.",
  },
  {
    label: "Infrastructure Security",
    href: "/#products",
    description: "Harden and monitor every host.",
  },
  {
    label: "Device Security",
    href: "/#products",
    description: "Audit network devices and firmware.",
  },
  {
    label: "Security Assessment",
    href: "/#contact",
    description: "Expert review of your environment.",
  },
];

export const company: NavLink[] = [
  { label: "About", href: "/#why", description: "Who we are and how we build." },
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
    children: products.map((p) => ({ label: p.name, href: `/${p.href}`, description: p.tagline })),
  },
  { label: "Solutions", children: solutions },
  { label: "Research", href: "/#approach" },
  { label: "Company", children: company },
];

export const footerColumns: { title: string; links: NavLink[] }[] = [
  { title: "Products", links: products.map((p) => ({ label: p.name, href: `/${p.href}` })) },
  { title: "Solutions", links: solutions.map(({ label, href }) => ({ label, href })) },
  { title: "Company", links: company.map(({ label, href }) => ({ label, href })) },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
];

export const contactHref = `mailto:${site.email}?subject=${encodeURIComponent("Inquiry via warymind.com")}`;
