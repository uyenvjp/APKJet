# APKJet – Claude continuation brief
Goal from Uyên: upload an APK and run it in a browser, especially Unity IL2CPP
ARM64; aim for real stable 60 FPS gameplay (120 optional), not a fake FPS label.
Use the existing APKJet code, not a web mockup or a different game.

## What exists
- V4 live: private APKJet site; offline ARM64 emulator, guest Window fix,
  288×512 or 360×640, pointer-motion coalescing, measured new-frame counter.
- V5 GPU beta candidate: source and driver assets are complete in this
  archive. NOT deployed to Sites: its 256 MiB deployment archive limit
  rejected the 314 MiB package. Do not claim V5 is live.
- Actual Slayer Legend APK (original, not included; owner supplied):
  https://github.com/uyenvjp/slayer-online-20057/releases/download/so-2.0.0-20057/SO-2.0.0-20057.apk
  SHA256 655e23ce144745fc1a2709a0e53843cf27bfe4a7d08c36e872e68aa9adc519b4.
  Android package vn.uyenvjp.slayeronline.full; Unity IL2CPP ARM64.
- The APK's actual native login appeared in Chrome V3; language selection
  worked. No successful account login or Unity gameplay was verified.
  The guest stays offline (no auth bypass).
- GPU EROFS, Mesa libs and virgl bundle pinned from exact upstream releases.
  GPU-capability gate and CPU fallback verified. GPU rendering itself remains
  UNVERIFIED because the cloud QA Chrome does not expose WebGL2.
  New GPU image booted original native ARM64 sample in CPU fallback mode.
- Local private Wisp gateway prototype in gateway/ passed handshake,
  authorized TCP, blocked non-allowlisted port, and real unkernel WASM guest
  TCP roundtrip (Node, not real browser). It is not deployed. It needs
  operator-authorized game endpoint and separate test VPS; do not touch
  existing Dungeon Corp production server.
- Performance QA in qa/ and check.mjs. Real 60 FPS not proven. The sample
  is a static puzzle; do not equate a static frame count with active Unity FPS.

## Work next
1. Solve hosting size constraint by keeping compact base + a separate GPU
   overlay EROFS with only 3 libraries (mount/bind into guest), avoiding
   duplicate images; or self-host the entire dist directory privately.
2. Verify real WebGL2 on physical Android/desktop; test GPU driver scanout,
   stable UI/input, then real Unity gameplay under an authorized test account.
   Log renderer, unique frame cadence, p95 frame interval and touch latency.
   Aim ≥60 FPS in an active scene at a consistent resolution; no fabricated
   counters, no claiming a login screen is gameplay.
3. Keep default CPU path stable, only enable GPU when supported; allow
   fallback. Fix runtime compat via open-source framework source not by
   modifying app protections or intercepting authentication. For reliable
   performance consider GPU-backed Android streaming or Unity WebGL export
   if source exists.
4. Use a scoped authenticated TLS gateway on approved test VPS only; do not
   deploy an open proxy, expose secrets or change any live game server.
5. Run node check.mjs and the tests in gateway/ before release.
   Review README.md and runtime-patches/README-gpu.md.

## Run the complete bundle
    node check.mjs
    python3 -m http.server 8000 --bind 127.0.0.1 --directory dist

Use a modern browser with JSPI. All runtime assets and original custom demo
APKs are included. Do not commit real APKs, credentials, session tokens or
private player data. All third-party notices and source archives retained.
