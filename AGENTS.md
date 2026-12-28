<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Architecture
- Use TanStack file routes for discovery, listings, property details, shortlist and guides; shared portal UI lives in src/components so navigation stays consistent.
- Keep the illustrative catalogue and pure filtering helpers in src/lib/properties.ts until live inventory is connected; sample listings must be identified as samples.

- Lovable Cloud owns account profiles, listings, shortlists and private photo storage; all browser reads and mutations use the generated client with RLS, so private data stays owner-scoped.
- AccountProvider owns the sole auth subscription and cache invalidation; public account screens show a sign-in invitation without fetching private data while signed out.
- Marketplace role checks and review/contact mutations are enforced by Lovable Cloud functions and triggers; client controls are not authority, so users cannot self-grant trust or bypass review.

- Featured boosts are one-time purchases: authenticated server functions prepare checkout, and provider-confirmed transactions activate placement atomically; keep test and live dates separate so test purchases never promote live listings.
- Public listing media uses short-lived server-issued links after checking published status, exact attached paths and the listing owner's folder; anonymous clients have no direct storage read policy.

- Sitemap static URLs derive from explicit route staticData.sitemap decisions via src/lib/sitemap.ts; exclude private workflows and generic/sample detail pages so discovery stays focused.

- AI home matching uses server-only AI Gateway embeddings of authoritative published listing fields and a bounded current-page candidate set; keep sample labels and do not interpret similarity as verification.

- The AI property agent keeps one continuous conversation per account in agent_messages, streamed from a server route that verifies the seeker's bearer token and grounds replies in the published catalogue; the browser never supplies the conversation or the listing data.
