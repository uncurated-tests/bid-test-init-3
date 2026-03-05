## Best practices for developing on Vercel

These defaults are optimized for AI coding agents (and humans) working on apps that deploy to Vercel.

- Treat Vercel Functions as stateless + ephemeral (no durable RAM/FS, no background daemons), use Blob or marketplace integrations for preserving state
- Edge Functions (standalone) are deprecated; prefer Vercel Functions (Node.js by default; use Edge only when needed)
- Store secrets in Vercel Environment Variables; never in git or `NEXT_PUBLIC_*`
- Sync env + project settings with `vercel env pull` / `vercel pull` when you need local/offline parity
- On the Edge runtime, stick to Web APIs (`fetch`, `Request`, `Response`); avoid Node-only modules
- Use `waitUntil` for post-response work; avoid the deprecated Function `context` parameter
- Set Function regions near your primary data source; avoid cross-region DB/service roundtrips
- Don’t start new projects on Vercel KV/Postgres (both discontinued); use Marketplace Redis/Postgres instead
- Tune Fluid Compute knobs (e.g., `maxDuration`, memory/CPU) for long I/O-heavy calls (LLMs, APIs)
- Use Runtime Cache for fast **regional** caching + tag invalidation (don’t treat it as global KV)
- Use ISR + caching headers; rely on request collapsing to prevent cache stampedes on revalidation
- Use Cron Jobs for schedules; cron runs in UTC and triggers your production URL via HTTP GET
- Use Vercel Blob for uploads/media; choose public vs private stores up-front
- Use Edge Config for small, globally-read config (feature flags, redirects, IP blocks)
- Provision Marketplace native integrations with `vercel integration add` (CI/agent-friendly)
- If Enable Deployment Protection is enabled, use a bypass secret to directly access them
- Add OpenTelemetry via `@vercel/otel` on Node; don’t expect OTEL support on the Edge runtime
- Enable Web Analytics + Speed Insights early (Vercel Agent can automate setup via PR)
- Use AI Gateway + AI SDK for model routing, budgets, usage monitoring, and provider failover
- For durable agent loops or untrusted code: use Workflow (pause/resume/state) + Sandbox; use Vercel MCP for secure infra access
