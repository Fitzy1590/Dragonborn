---
paths:
  - "src/engine/storage/**"
  - "src/pwa/**"
  - "public/manifest.webmanifest"
---

# Saves, sync and PWA

- IndexedDB is the source of truth. Write a new save, verify it, then move the pointer. Keep the last three.
- Every save has a `schemaVersion` and a tested migration.
- Imported data is untrusted. Check size, then checksum, then parse with the Zod save schema. Never merge raw JSON into state.
- Define the save once as a Zod schema and derive its type with `z.infer`. Use `safeParse`, strict objects and bounded numbers, strings and arrays. A failure leaves the current save untouched.
- Migrate old versions one step at a time, then parse the result with the current schema. Records read from IndexedDB take the same path.
- Keep `idb-keyval` behind `SaveSyncManager`. Nothing else imports it.
- Show both timestamps and ask before an import replaces a newer save.
- One QR code holds at most 2,953 bytes. Larger payloads become an animated sequence with frame numbers.
- `BarcodeDetector` is not available on Windows. Fall back to `jsQR`, and always offer paste.
- WebRTC needs both offer and answer carried by hand (QR or paste). With no STUN or TURN it only works on the same network. Label it that way.
- Treat each WebRTC data-channel message as an import: cap its size and run the same checks.
- The service worker precaches hashed assets and prompts before it activates an update. Never reload during a battle.
- Diagnostic export redacts tokens, keys, passwords and cookies as `[REDACTED]`.
