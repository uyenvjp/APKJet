# Guest smoke/boot timings
From bundle root, concatenate dist/arm/os-{0,1,2,3,4,5,6}.bin as base.erofs.
Run `cd qa; node bench.mjs ../dist/demo/orbit.apk interpreter`.
For the real owner APK put it beside the bundle separately; never push it
to this repo. For GPU disk smoke, concatenate dist/arm/gpu/os-* in order
and set APKJET_TEST_DISK to its absolute path. That test uses software
fallback and does not measure GPU. The sample scene is static; the
reported first-frame and changed-frame numbers are not gameplay FPS.
