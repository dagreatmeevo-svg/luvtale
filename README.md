# Luvtale

Luvtale is a polished MVP mini-website builder for one-page sites, inspired by Carrd and Framer. It includes a landing page, template gallery, live editor, saving, publishing, Supabase auth/storage schema, and a local demo fallback when Supabase credentials are not present.

## Stack

- Next.js App Router, TypeScript, Tailwind CSS
- Supabase Auth, Database, and Storage via `@supabase/ssr`
- Local storage fallback for demoing the builder before Supabase is configured

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Supabase setup

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local`.
3. Set:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
```

4. Apply `supabase/migrations/20260519000000_initial_luvtale_schema.sql` in the Supabase SQL editor, or install the Supabase CLI and run it as a migration.
5. Enable email OTP in Supabase Auth if it is not already enabled.

The migration creates:

- `profiles` with `free` / `paid` plan data
- `websites` with template id, content JSON, image references, published state, and slug
- `luvtale-assets` public storage bucket
- RLS policies for owners and public published pages
- Explicit Data API grants for recent Supabase projects

## MVP behavior

- Free plan: 3 templates, limited themes/sections, one published site.
- $3 plan: all templates, more themes/sections, multiple published sites.
- Publishing creates shareable routes under `/site/[slug]`.
- Without Supabase env vars, saving and publishing work in local demo mode for the current browser.

## Creative editor

The editor is locally unlocked for full testing. It supports mobile, tablet, and desktop canvases with drag, resize, rotate, duplicate, delete, layer ordering, undo/redo, multi-page editing, uploads, background styling, and published pages that use the same renderer.

Canvas blocks include text, buttons, images, shapes, stickers, YouTube embeds, audio/music, password screens, yes/no prompts, scratch reveals, countdowns, galleries, envelopes, and reaction widgets.

Recent editor polish includes:

- Custom editable slugs, preview-before-publish, copied share links, and saved/published status.
- Mobile editor panels for blocks, canvas, and settings so the builder is usable on narrow screens.
- Image/background fit, crop position, and zoom controls that render in both the editor and published site.
- YouTube controls for autoplay, mute, native controls, start time, and quick 16:9 sizing.
- Account-aware dashboard state, duplicate/delete project actions, reusable media thumbnails, and QR-code share panels.
