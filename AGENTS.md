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
- Generate invoice PDFs from the current invoice data in the browser, prepare the file before the download click, and share through a phone-safe delivery helper so downloads preserve user activation.

- Keep the invoice-to-sale sync in the `setInvoiceStatus` server function, not in the UI, so a paid invoice lands on the Dashboard exactly once and can be undone cleanly.
- Suggested prices come from profit margin (profit as a share of the selling price), never markup, because that is the figure the owner quotes with.
- Public invoice views are read through a security-definer lookup keyed on an unguessable share token; never widen a policy to let anonymous users select invoices.
- Keep money maths (pricing, invoice totals, stock value) in plain `src/lib/*.ts` modules with no database client import, so server functions, components and tests all share one calculation.
