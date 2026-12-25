# Muchera Connect end-to-end encryption architecture

**Status:** No-cost pilot proposal / implementation gate  
**Date:** 2026-12-25  
**Scope:** Muchera Connect project conversations, files, and voice notes

## Decision

Use the Matrix client-server protocol with `matrix-js-sdk` and its Rust/WebAssembly crypto backend (`initRustCrypto`) for browser-side end-to-end encryption. For a no-VPS pilot, evaluate the public `matrix.org` homeserver rather than deploying a server. Keep Supabase as the system of record for projects, quotes, payments, ownership, and workflow state. Supabase must not store or process new message plaintext. This is not approval to silently create Matrix accounts or switch production traffic.

Do not implement a custom cryptographic protocol with Web Crypto primitives, and do not adopt `mls-ts` / MLS4RN for production at this time. MLS4RN documents that it is a functional prototype, has not had an independent security audit, and still lists authenticated identities and transcript consistency as incomplete. OpenMLS is a mature RFC 9420 Rust implementation, but its WASM target is not listed as a tested platform and the project does not provide a production-ready browser JS integration in the OpenMLS project itself.

The Matrix JavaScript SDK documents browser E2EE through the Rust `matrix-sdk-crypto` WASM implementation, IndexedDB-backed crypto state, device verification, and secret storage. This gives Muchera an existing browser E2EE stack rather than requiring us to invent group key management.

## System boundaries

- **Supabase remains authoritative** for project IDs, project membership eligibility, client/admin roles, quotes, payments, project status, and non-message business records.
- **Matrix carries private conversation content**: encrypted text events, encrypted file/voice-note payloads, encrypted room state, and encrypted membership events.
- **Browser devices perform encryption/decryption** using the Matrix Rust crypto implementation. A Matrix homeserver relays/stores encrypted events and encrypted media; it must not receive plaintext message bodies or file keys.
- **A trusted authentication bridge is required** to bind the authenticated Supabase user to exactly one authorised Matrix identity/device session. Never trust a browser-supplied Matrix user ID or project room ID as proof of project membership.
- **Email notifications stay content-free.** PR #377 removed the plaintext preview from the Muchera Connect message email payload/template. Keep subject/body generic; do not include message text, quoted text, attachment names, or voice-note transcripts.

## Why not MLS4RN for production yet

MLS4RN's own security and limitations documentation says it is a functional prototype and not yet hardened for production traffic; the SDK has not undergone an independent security audit, authenticated identities and transcript consistency remain in progress, and the WASM boundary can still panic on malformed input. Its underlying OpenMLS cryptography is mature, but that does not make the surrounding SDK production-ready. Revisit only after those gaps are closed and independently assessed.

## No-cost public homeserver constraints

The matrix.org Foundation currently publishes free-plan limits of 10 MB per attachment and 100 MB data usage per day (with additional rolling-period limits); these limits can change. The Foundation's current homeserver terms require users to be at least 18 and to have a valid verified email address. Account registration is controlled by the homeserver and may require interactive authentication, verification, or other anti-abuse steps. Muchera must not bypass those controls or create hidden accounts without the user's informed consent. These restrictions make matrix.org suitable only for a limited, opt-in pilot after registration, eligibility, attachment-size, and usage checks—not a guaranteed invisible production backend.

If embedded account creation cannot be completed through a supported, user-consented flow, offer a one-time “Connect encrypted account” step. The user should not need to use a separate Matrix app after linking, but must understand that their encrypted account and data are hosted by the Matrix.org Foundation and are subject to its terms and limits. Do not promise `@muchera.co.ke` identities on the public server.

## Identity, devices, and recovery

1. Each signed-in Supabase account maps to a stable Matrix user identity through the trusted authentication bridge.
2. Each browser/device receives a distinct Matrix device ID and its own cryptographic state. Do not share one device's private keys between users or devices.
3. Enable Matrix Rust crypto once per browser client and persist crypto state in the SDK's IndexedDB store. Enforce a single Matrix client instance per IndexedDB crypto store to avoid state corruption.
4. Set up Matrix secret storage and encrypted key backup. Recovery must be based on a user-held recovery key/passphrase; the server must never hold a master decryption key.
5. Require device verification/cross-signing before trusting newly added devices. Show unverified-device warnings and provide a device-management/revocation screen.
6. When a device is revoked or a project participant is removed, remove it from the relevant encrypted room and verify that membership changes rotate the room's encryption state. Existing members must receive and apply the resulting encrypted state transition.

## Project-room authorization

- Create one private encrypted Matrix room per Muchera project.
- The server-side bridge creates rooms and invites only the client account that owns the project and authorised Muchera staff.
- Before every room mapping/invite operation, check project ownership and admin role using Supabase server-side authorization.
- Store only the Matrix room ID and non-sensitive sync metadata against the project. Do not store room access tokens, recovery keys, or private key material in Supabase.
- Prevent arbitrary room joins, public room directory listing, guest access, and unauthorised room invites.
- On project participant changes, reconcile Matrix membership from the authoritative Supabase project membership and audit the action without logging message content.

## Message and attachment data flow

1. The browser composes a message and sends it through the Matrix SDK.
2. The SDK encrypts it before network transmission. The homeserver stores/relays the encrypted event only.
3. The recipient's verified device decrypts locally and renders the message.
4. Files and voice notes are encrypted client-side using the Matrix SDK's encrypted media flow. Do not upload plaintext files to Supabase Storage or expose plaintext signed URLs for encrypted chat attachments.
5. Reactions, replies, edits, typing/presence, and read receipts must be reviewed individually. Any content-bearing event must be encrypted; metadata-only features must not leak message text.
6. Search is local over decrypted messages only. Do not implement server-side plaintext search or index message bodies.

## Legacy data and cutover

Existing rows in `project_messages`, their `metadata.reply_to` snapshots, and existing objects in `project-workroom-files` were created before E2EE and are plaintext unless separately proven otherwise. They cannot be made retroactively end-to-end encrypted by changing the new-message code.

- Keep legacy conversations clearly labelled **Not end-to-end encrypted** and read-only after cutover.
- Start a new encrypted Matrix room for each project when all authorised participants have enrolled and verified devices.
- Do not silently copy legacy plaintext into a new room. If historical migration is later offered, it must be a client-side export/import performed on an authorised device, with explicit user consent and verification before old plaintext is deleted.
- Existing attachment objects remain legacy plaintext until an explicit, verified migration/deletion process is completed.
- Never show the E2EE lock on a legacy conversation.

## Cutover gates (all required)

- [ ] For the no-cost pilot, matrix.org registration and terms are verified for the intended users; free-tier attachment/data limits are enforced in the UI. If this is not viable, stop rather than silently falling back to plaintext.
- [ ] Supabase-to-Matrix authentication bridge implemented and threat-modelled; users cannot mint arbitrary Matrix identities or tokens.
- [ ] Private project room provisioning and membership reconciliation tested against Supabase ownership/RLS rules.
- [ ] Browser crypto initialisation, persistent IndexedDB state, encrypted secret storage, recovery, device verification, and device revocation implemented.
- [ ] Two independent browser profiles/devices can exchange messages while a homeserver/database inspection sees ciphertext only.
- [ ] Attachments and voice notes are encrypted before upload; downloaded ciphertext cannot be opened without authorised room keys.
- [ ] Message previews, quoted bodies, logs, analytics, error reporting, notifications, and server functions contain no plaintext.
- [ ] Tests cover unverified devices, revoked devices, removed participants, replay/out-of-order delivery, offline sync, key recovery, and lost-device scenarios.
- [ ] Security review by an independent reviewer before production enablement.
- [ ] UI distinguishes **Encrypted**, **Waiting for device verification**, and **Legacy — not encrypted**. Do not imply encryption when the client crypto subsystem is unavailable.

## Threat model and limitations

E2EE protects message and file contents from the Supabase database, Matrix homeserver, storage operators, and network intermediaries, assuming the clients and identity binding are trustworthy. It does not hide metadata such as account/room relationships, message timing, traffic volume, or IP addresses from the homeserver. It cannot protect plaintext displayed on a compromised/unlocked device, screenshots, malicious browser extensions, compromised application JavaScript, or compromised dependencies. Production delivery must therefore include strict CSP/dependency controls, HTTPS, secure session handling, and content-free telemetry.

## References

- Matrix JS SDK E2EE setup: https://matrix-org.github.io/matrix-js-sdk/
- Matrix.org homeserver plans and usage limits: https://matrix.org/homeserver/pricing/
- Matrix.org homeserver terms: https://matrix.org/legal/terms-and-conditions/
- Matrix client-server registration specification: https://spec.matrix.org/latest/client-server-api/
- Matrix Rust crypto WASM: https://matrix-org.github.io/matrix-sdk-crypto-wasm/
- MLS4RN browser guide: https://mls4rn.dev/docs/guide/browser
- MLS4RN security model: https://mls4rn.dev/docs/guide/security
- MLS4RN limitations: https://mls4rn.dev/docs/guide/limitations
- OpenMLS (RFC 9420): https://github.com/openmls/openmls
