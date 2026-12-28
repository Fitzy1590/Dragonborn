---
paths:
  - "src/engine/storage/**"
  - "src/pwa/**"
  - "public/manifest.webmanifest"
  - "vite.config.ts"
---

# Saves, sync and PWA

- The database is `tollmere`, and the app id is `com.fitzy.tollmere`. Never open Dragonborn's database. Cache names and service worker scope are separate too.
- Every payload starts with a game id and a `schemaVersion`. Reject another game's save with a clear message.
- IndexedDB is the source of truth. Write a new save, verify it, then move the pointer. Keep the last three.
- Imported data is untrusted: check size, then checksum, then parse with the strict Zod schema. A failure leaves the current save untouched.
- Show both timestamps and ask before an import replaces a newer save.
- One QR code holds at most 2,953 bytes. Larger payloads become a numbered sequence.
- `BarcodeDetector` is not available on Windows. Fall back to `jsQR`, and always offer paste.
- WebRTC needs the offer and answer carried by hand. Without a relay server it works only on the same network. Label it that way.
- The service worker asks before it activates an update, and never reloads during a duel or a match.
- Diagnostic export redacts tokens, passkeys, passwords, keys and cookies as `[REDACTED]`.
