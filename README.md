# Bookhub

Bookhub is a responsive discovery platform for books, audiobooks, video books, and articles. It combines the original product requirements with the current **Next.js App Router** implementation and preserves the existing Supabase/Postgres data direction and Prisma schema.

## Product capabilities and frontend routes

| Product requirement | Frontend implementation |
| --- | --- |
| Home / discovery feed | `/` — curated discovery, featured catalogue, recommendations and responsive navigation |
| Account creation and sign in | `/` — email/password and Google OAuth entry points through Supabase Auth |
| Category and format preferences | `/` onboarding/preferences plus `/categories` topic explorer |
| Search and filters | `/search` — query by title, author, topic; filter by format/category; sort results |
| Book details | `/book/[id]` — title metadata, description, save action and format-specific actions |
| Audiobook and video player | `/player/[id]` — HTML media controls when a licensed content URL is configured; otherwise an explicit unavailable state |
| News, interviews and sponsored content | `/news` and `/news/[id]` — editorial cards, article reading view, visible sponsored labels |
| Saved titles | `/library` — local browser shelf with remove action |
| Reading history | `/history` — existing history route |
| Community | `/community` — existing community route |

The homepage keeps the existing dark-denim visual language, account onboarding, personalized discovery, catalogue search controls, and mobile navigation. New routes reuse the same design tokens and responsive styles.

## Application architecture

```text
app/
├── layout.tsx
├── page.tsx                 # auth, preferences and discovery
├── globals.css              # shared dark-denim design system
├── book/[id]/page.tsx        # book and catalogue item details
├── categories/page.tsx       # category explorer
├── search/page.tsx           # search and filtering
├── player/[id]/page.tsx      # audiobook / video player
├── news/page.tsx             # news, interviews and sponsored cards
├── news/[id]/page.tsx        # article reading view
├── library/page.tsx          # saved titles
├── history/                  # reading history
└── community/                # community
lib/
├── supabase.ts               # browser-safe Supabase client
└── bookhub-data.ts           # typed sample catalogue and editorial fixtures
Back-end/
├── prisma/schema.prisma      # server-side Prisma representation
└── supabase/                 # SQL source for policies, functions and migrations
prisma.config.ts
next.config.ts
.env.example
```

## Data ownership and integration boundaries

- **GitHub** stores source code and history.
- **Vercel** builds and hosts the Next.js application.
- **Supabase Auth** owns identities and sessions.
- **Supabase PostgreSQL** is the source of truth for profiles, private profile preferences, catalogue records, bookmarks, follows, messages, reading history, user activity, cache, and user data.
- **Prisma** is the server-side ORM for PostgreSQL; it is not a second database. Do not import database credentials or server Prisma code into browser components.
- The included catalogue and editorial content are illustrative fixtures. Search, filters, detail views, category exploration, and saved-title interactions work against this sample data.
- The Next.js `/library` saved-title interface uses browser local storage. The separate HTML frontend syncs bookmarks and reading history through the owner-scoped `bookmarks` and `reading_history` tables when signed in, while retaining local access.
- The player routes only play media when a licensed audio/video URL is configured. Bookhub does not stream copyrighted full books, audio, or video without the relevant provider and rights.

## Backend schema and API map

The Next.js application uses the Supabase Data API directly from browser-safe client code; repository searches did not identify custom Next.js `app/api/**/route.ts` handlers. Supabase Auth handles identity, and PostgreSQL RLS is the authorization boundary.

| Feature | Supabase object | Access model |
| --- | --- | --- |
| Public catalogue | `books`, `articles` | Read-only to anon/authenticated |
| Public identity directory | `profiles`, `community_profiles` | Identity columns only; community view uses SECURITY INVOKER |
| Onboarding preferences | `profile_preferences` | Authenticated owner only |
| Saved-item data | `bookmarks` | Authenticated owner only; HTML frontend syncs when signed in, Next.js library remains local |
| Community follows | `profile_follows` | Follower/target visibility, follower writes |
| Private messages | `direct_messages` | Sender/recipient only; recipient may update `read_at` |
| Reading history | `reading_history` | Authenticated owner only |
| Activity/cache/data | `user_activity`, `user_cache`, `user_data` | Owner-scoped RLS |
| Session audit data | `user_sessions` | Server-only; no browser API grants |

Production SQL changes are recorded under `Back-end/supabase/migrations/`. The live project has applied the preferences/indexes, community/history, backend repair, profile-preferences privacy, and profile-preferences Realtime migrations. The legacy `public."E-book"` table is intentionally retained, but API privileges are revoked because its purpose is unknown.

### Storage upload prerequisite

The replacement Edge Function `storage-upload` is deployed as version 7 with JWT verification enabled. Its source is `supabase/functions/storage-upload/index.ts`. It expects a **private** bucket named `bookhub-uploads`, a 50 MiB file limit, and the MIME types listed in its source. The bucket is not yet present in the live project: create it and apply `Back-end/supabase/storage_policies.sql` through Supabase Storage > Policies before uploads can work. Do not make this bucket public.

## Local development with Termux

Install Node.js 22 or later and Git in Termux, then clone the repository:

```bash
pkg update && pkg upgrade -y
pkg install git nodejs-lts -y
gh auth login
gh repo clone 2580de/E-book
cd E-book
npm install
cp .env.example .env.local
npm run dev
```

Open the local address printed by Next.js. In Acode, open the same `E-book` folder; edits saved in Acode are visible to Git in Termux because both operate on the same directory. Do not keep a second independent copy if you expect changes to synchronize.

## Environment configuration

Set these values in `.env.local` for local development and in Vercel project environment settings for Preview/Production:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publishable/anon key only)

The Prisma CLI may also require server-only `DATABASE_URL` and `DIRECT_URL`. Never place database passwords, service-role keys, or other secrets in variables prefixed with `NEXT_PUBLIC_`, source control, screenshots, or chat messages.

Enable Email authentication in Supabase. To enable Google sign-in, configure the Google provider in Supabase Auth and add the correct deployed origin/callback URLs to Supabase and Google Cloud.

## Database safety and production readiness

The live project now has five recorded additive migrations. No existing table or column was dropped. The legacy `public."E-book"` table was retained and made inaccessible to browser API roles pending investigation.

Remaining production checks:
1. Create the private `bookhub-uploads` bucket and apply the per-user Storage policies.
2. Enable leaked-password protection in Supabase Auth.
3. Verify account isolation with two test accounts and confirm email/Google OAuth redirect settings.
4. Connect trusted catalogue/article sources and validate publisher/content rights before enabling media playback.
5. Complete end-to-end sign-in, preferences, bookmarks, community, messages, and history tests after the Vercel change is deployed.

## Deploying to Vercel

1. Import this GitHub repository into Vercel.
2. Use the Next.js framework preset.
3. Configure the environment variables above for Preview and Production.
4. Review the generated Preview deployment from each pull request before merging to `main`.

## Prisma — server-side only

Prisma sits alongside the Next.js application for server-side database access, schema introspection, and generated client code. It must not be imported into browser components.

Useful commands:

```bash
npm run db:validate
npm run db:pull
npm run db:generate
npm run build
npm run lint
```

Prefer reviewing SQL changes and RLS policies in Supabase, then use `prisma db pull` to resync the Prisma schema. Prisma migrations do not manage Supabase Row Level Security policies.

## Notes on sample content

The sample catalogue, editorial copy, ratings, and CSS-generated covers are for interface demonstration. They are not claims about real publications, reviews, or publisher availability. Sponsored examples are explicitly labelled. Replace fixtures with verified records and licensed media providers before production launch.

## License

This project is licensed under the [MIT License](LICENSE).

## Configuration status

The committed `.env.example` is a template, not a working environment file. Copy it to `.env.local` and replace the example values with credentials from the correct Supabase project before enabling authentication or database access. Keep `.env.local` out of Git.

Required values for the current Next.js application:

- `NEXT_PUBLIC_SUPABASE_URL` — the Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — the project's publishable/anon key; never use the service-role key in browser code.
- `DATABASE_URL` — server-only PostgreSQL connection string for the Prisma runtime.
- `DIRECT_URL` — server-only direct PostgreSQL connection string for Prisma operations that require a direct connection.

The HTML frontend under `Front-end/assets` is served and built with Vite. Its public Supabase configuration uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; run `npm run legacy:dev` for local development or `npm run legacy:build` to create the static site in `dist/`. Both the HTML and Next.js applications use only the public anon/publishable key in browser code. Catalogue records, account preferences, bookmarks, and reading history use Supabase Data API tables with their existing row-level security policies; saved items and progress also remain available locally.

Vite embeds its `VITE_` values at build time, so provide both variables in the static deployment's build environment. A build without them intentionally uses the sample catalogue and browser-local library only.

A local fallback database URL in `prisma.config.ts` exists only to allow Prisma generation/validation without connecting to a real database. It is not a configured Supabase database connection.
