# Build prompt — paste this whole file into a fresh session, with a filled-out SPEC_TEMPLATE.md pasted or attached right after it

Build a static booking-request website for a small local service business, using this exact architecture and these constraints. These constraints come from a previous real build and exist specifically to avoid known failure modes — follow them exactly rather than using your own defaults.

## Frontend

- Plain static HTML/CSS/JS. No framework, no build step. Files: `index.html`, `styles.css`, `js/config.js`, `js/script.js`.
- `index.html` sections, in order: header nav (site name, nav links, a "Request a wash"-style CTA button), a hero section (eyebrow + heading + 1-2 sentence description + two CTA buttons + a "Fast details" info card listing service area / best-for / payment / booking model), ONE merged "Services & Pricing" section (a card grid where each card shows its own icon, price, AND description together — do not split services and pricing into two separate sections/grids, that duplicates the same list twice), a booking form section with payment links (Venmo/Cash App) next to the form, footer with just a copyright line.
- `js/config.js` exports one global config object with a single field: the booking endpoint URL. Nothing else goes in this file.
- `js/script.js`: reads the form via `FormData`, POSTs JSON to the configured endpoint, disables the submit button while in flight, writes success/error text into a status element, resets the form on success (including re-setting the date input's `min` to today).
- Booking form fields: customer name, email, phone, service address, service type (`<select>`), preferred date (`type="date"`, `min` = today via JS), preferred time window (free text), notes (`<textarea>`), a required consent checkbox ("I agree to receive text messages about this booking request..."), submit button, a status line with `aria-live="polite"`.

## Backend

- One Supabase Edge Function (Deno), named `booking-request`, at `supabase/functions/booking-request/index.ts`.
- It must: handle CORS (`OPTIONS` preflight + `Access-Control-Allow-Origin` read from an `ALLOWED_ORIGIN` env var), reject non-POST with 405, validate all required fields plus the consent checkbox and return a 400 with a clear message if anything's missing, then send exactly one notification (see below), then return `{ ok: true, message }` on success or `{ error }` with a generic message on failure (log the real error server-side with `console.error`, don't leak internals to the client).
- `supabase/config.toml` must set `verify_jwt = false` for this function, so the public site can call it without requiring visitor auth.

## Owner notification — default to Telegram, NOT Twilio SMS

This is the single most important constraint. Do not default to Twilio for the owner-notification step.

**Why:** Twilio requires carrier compliance before it will send SMS — a Trust Hub compliance profile (KYC), and then either A2P 10DLC brand+campaign registration or toll-free number verification. Nearly all of these paths require a business EIN. A personal or student-run business usually doesn't have one and will get stuck for days chasing this, even after correctly configuring everything else (URL, secrets, phone numbers). This is what happened on the reference build this template is based on.

**Default instead:** a Telegram bot, created via `@BotFather` (free, no verification, ~30 seconds). Send the booking details as a plain-text message via `https://api.telegram.org/bot<TOKEN>/sendMessage` with JSON body `{ chat_id, text }`. This needs exactly two secrets: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`.

Only build the Twilio path if the spec explicitly says the business already has a compliant, verified Twilio account with a working phone number under that same account.

## Configuration — exact formats that are easy to get wrong

- The Supabase Edge Function URL format is **exactly**: `https://<project-ref>.supabase.co/functions/v1/<function-name>`. It is NOT `<project-ref>.functions.supabase.co/<function-name>` — that domain shape doesn't exist and silently resolves as a broken relative path in the browser. Always include the `https://` scheme explicitly; a missing scheme is the single most common cause of a booking form silently failing.
- The `ALLOWED_ORIGIN` secret must be set to the exact production domain (e.g. `https://my-site.vercel.app`), not `localhost`. This means the booking form will only work on the deployed site, not during local preview with `python -m http.server` — that's expected behavior (CORS working correctly), not a bug. Say so explicitly in the README so it isn't mistaken for a broken form later.

## Secrets — set this up first, before writing any code

Create `supabase/.env` from the `.env.example` template (in this same `site-template/` folder) as one of the very first steps, before scaffolding files. Fill in whatever real values are already known from the spec below; leave the rest as the placeholder text so it's obvious what's still missing.

Make sure `.gitignore` includes `.env`, `.env.*`, and `supabase/.env` from the first commit — never let real secrets reach git history.

Do not ask me to paste secret values (bot tokens, auth tokens) into chat one at a time as they come up — instead, tell me once, up front, exactly which `supabase/.env` entries still need real values, and let me fill the file myself. A phone number or project ref is fine to share in chat; a token or auth secret is not.

## Deployment

- Static site deploys to Vercel from a GitHub repo. No build command.
- Supabase CLI flow: `supabase login`, `supabase link --project-ref <ref>`, then push the filled-in `supabase/.env` in one shot with `supabase secrets set --env-file supabase/.env` (more reliable than typing `KEY=value` pairs by hand — shell line-continuation syntax differs between bash and PowerShell and is easy to break), then `supabase functions deploy booking-request --no-verify-jwt`.
- For local testing against the same secrets: `supabase functions serve --env-file supabase/.env`.

## Deliverables

- `README.md` with the full setup checklist: notification-channel setup steps (Telegram bot creation, or Twilio if explicitly requested), Supabase secrets command, Vercel deploy steps, and a launch checklist (replace placeholder payment links, replace service-area text, deploy the function, send a real test booking).
- Any placeholder payment handles must look obviously fake (e.g. `YOUR_VENMO_USERNAME`), never a plausible-looking fake username that could be mistaken for real.
- Keep clarifying questions to a minimum: if the spec below doesn't specify something non-critical (e.g. exact color hex, exact card icon), make a reasonable default choice and say what you chose, rather than stopping to ask.

---

Business-specific brief follows below (from SPEC_TEMPLATE.md):
