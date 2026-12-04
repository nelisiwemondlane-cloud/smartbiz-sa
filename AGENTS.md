<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Rules
- Render the official uploaded logo through the shared BrandLogo component and CDN asset pointer, preserving proportions, so every placement uses the same artwork. Use BrandSymbol where only the symbol is wanted, and BrandLogo's onLight variant on light surfaces; never crop or redraw the artwork to make a variant.
- Subscription entitlements are verified by authenticated server functions; inventory mutations also require Pro through restrictive RLS, while all owner record reads stay available. Only trusted payment verification or privileged administration writes subscriptions; checkout redirects never activate plans.
- Keep plan prices and HTTPS checkout links in the client-safe plan configuration; empty links fail safely without pretending payment succeeded. Subscription access expires at the verified period end and requires active status.
- Authorize invoice PDF preparation on the server, generate the prepared PDF in the browser, and expose public print only through a token-scoped entitlement lookup; browser-native copying/printing of readable records cannot be prevented.
- Keep financial reporting calculations in a database-independent module and gate advanced report presentation, never basic transaction records or Dashboard totals.
- Generate invoice PDFs from the current invoice data in the browser, prepare the file before the download click, and share through a phone-safe delivery helper so downloads preserve user activation.

- Keep the invoice-to-sale sync in the `setInvoiceStatus` server function, not in the UI, so a paid invoice lands on the Dashboard exactly once and can be undone cleanly.
- Suggested prices come from profit margin (profit as a share of the selling price), never markup, because that is the figure the owner quotes with.
- Public invoice views are read through a security-definer lookup keyed on an unguessable share token; never widen a policy to let anonymous users select invoices.
- Keep money maths (pricing, invoice totals, stock value) in plain `src/lib/*.ts` modules with no database client import, so server functions, components and tests all share one calculation.
- Keep the onboarding welcome dismissal in browser storage keyed by account id, never a database column, so a blocked or failed write shows the popup again instead of hiding the dashboard.
- Keep Marketing Assistant under the authenticated route tree; verify Pro server-side before AI calls and scope any local drafts by account until durable storage is safe, preserving existing customer records.
