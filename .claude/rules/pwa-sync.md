---
paths:
  - "src/engine/storage/**"
  - "src/pwa/**"
  - "public/manifest.webmanifest"
---

# Saves, sync and PWA

- IndexedDB is the source of truth. Write a new save, verify it, then move the pointer. Keep the last three.
- Every save has a `schemaVersion` and a tested migration.
- Imported data is untrusted. Check size, checksum and schema before use. Never merge raw JSON into state.
- Show both timestamps and ask before an import replaces a newer save.
- One QR code holds at most 2,953 bytes. Larger payloads become an animated sequence with frame numbers.
- `BarcodeDetector` is not available on Windows. Fall back to `jsQR`, and always offer paste.
- WebRTC needs both offer and answer carried by hand (QR or paste). With no STUN or TURN it only works on the same network. Label it that way.
- The service worker precaches hashed assets and prompts before it activates an update. Never reload during a battle.
- Diagnostic export redacts tokens, keys, passwords and cookies as `[REDACTED]`.
