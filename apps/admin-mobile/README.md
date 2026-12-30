# Muchera Origin Admin — Mobile

A separate, admin-only Android/iOS application built with React, Vite and Capacitor. It connects to the existing Muchera Supabase project; it does not create a second database or modify the public website.

## Local development

1. Copy `.env.example` to `.env.local`.
2. Set the same public Supabase URL and publishable key used by the Muchera web client. Never put a service-role key in this app.
3. Run `npm install`.
4. Run `npm run dev` for the browser preview.
5. Run `npm run build` before native sync.

## Native projects

After installing dependencies:

- Android: `npx cap add android`, then `npm run cap:sync` and `npm run cap:android`.
- iOS (macOS with Xcode): `npx cap add ios`, then `npm run cap:sync` and `npm run cap:ios`.

Native platform folders are generated locally and should be committed after they are created and reviewed. Store signing credentials must be configured outside source control.

## Security

The app requires a signed-in user and a successful `has_role` RPC check for the `admin` role before displaying any studio data. A failed or unavailable role check denies access. Supabase RLS remains the actual data-access boundary; the mobile UI check is not a replacement for RLS. The app uses only the public/publishable key and the user's own session.

## Scope

This is the foundation for the dedicated admin app. The first implementation milestone is secure sign-in and a native dashboard/project view. Messaging, notifications, finance and operational actions are added after their existing web workflows and permission checks have been mapped and tested.