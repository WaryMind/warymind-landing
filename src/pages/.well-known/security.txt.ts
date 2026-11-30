/**
 * /.well-known/security.txt (RFC 9116), generated at build time.
 *
 * Expires is set 364 days after the build, so every deploy renews it; if the site is not
 * rebuilt for a year the file correctly reports itself as stale. Contact comes from
 * site.securityEmail; Policy points at the disclosure page (src/pages/security.astro).
 * Not signed: add an OpenPGP signature + an Encryption: field once the team has a key.
 */
import type { APIRoute } from "astro";
import { site } from "@/config/site";

export const GET: APIRoute = () => {
  const expires = new Date(Date.now() + 364 * 24 * 60 * 60 * 1000);
  expires.setUTCHours(0, 0, 0, 0);

  const body = [
    `# ${site.name} security contact (RFC 9116).`,
    `# Report vulnerabilities in ${site.name} websites and products here; see the policy below.`,
    `Contact: mailto:${site.securityEmail}`,
    `Expires: ${expires.toISOString().replace(".000Z", "Z")}`,
    "Preferred-Languages: en, uz",
    `Canonical: ${site.url}/.well-known/security.txt`,
    `Policy: ${site.url}/security`,
    "",
  ].join("\n");

  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
