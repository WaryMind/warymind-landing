/**
 * /contact form → a structured email in the visitor's own email app (the site has no backend).
 * - `?product=<id>` pre-selects that product's checkbox.
 * - Validates name, work email and company; marks invalid fields with aria-invalid and focuses
 *   the first one.
 * - Opens mailto:<data-to> with a subject and a plain-text body. Navigation (not a form submit),
 *   so it is unaffected by the CSP `form-action 'self'`.
 */
const form = document.querySelector<HTMLFormElement>("[data-contact-form]");

if (form) {
  const to = form.dataset.to ?? "";
  const error = form.querySelector<HTMLElement>("[data-contact-error]");

  const wanted = new URLSearchParams(location.search).get("product");
  if (wanted) {
    const box = form.querySelector<HTMLInputElement>(`input[data-product-id="${CSS.escape(wanted)}"]`);
    if (box) box.checked = true;
  }

  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | null;
  const value = (name: string) => field(name)?.value.trim() ?? "";

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const required = ["name", "email", "company"];
    const invalid = required.filter((name) => {
      const el = field(name);
      const bad = !el || !el.value.trim() || (el.type === "email" && !el.checkValidity());
      el?.setAttribute("aria-invalid", String(bad));
      return bad;
    });
    if (error) error.hidden = invalid.length === 0;
    if (invalid.length) {
      field(invalid[0])?.focus();
      return;
    }

    const interests = Array.from(
      form.querySelectorAll<HTMLInputElement>('input[name="product"]:checked'),
      (box) => box.value,
    );
    const lines = [
      `Name: ${value("name")}`,
      `Work email: ${value("email")}`,
      `Company: ${value("company")}`,
      `Role: ${value("role") || "-"}`,
      `Interested in: ${interests.join(", ") || "Not sure yet"}`,
      "",
      value("message") || "(no message)",
      "",
      "Sent from the request-a-demo form on warymind.com",
    ];
    const subject = `Demo request: ${value("company")}${interests.length ? ` (${interests.join(", ")})` : ""}`;

    location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
  });

  // clear the error state as soon as a field is corrected
  form.addEventListener("input", (event) => {
    const el = event.target as HTMLInputElement;
    if (el.getAttribute("aria-invalid") === "true" && el.value.trim() && el.checkValidity()) {
      el.setAttribute("aria-invalid", "false");
    }
  });
}
