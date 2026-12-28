# APKJet GPU beta (experimental)
GPU beta uses the same Shiraz 0.385.0 runtime and original compatibility
framework patch. The published compact browser EROFS removes Mesa Gallium,
LLVM and DRI. The optional image restores exactly three unmodified libraries
from the same publisher's aarch64 desktop base:
* libLLVM.so.20.1
* libgallium-25.2.8-0ubuntu0.24.04.5.so
* swrast_dri.so

Sources and provenance:
- Shiraz 0.385.0 release manifest: https://shiraz.foo/release.json
- Original compatible image: https://shiraz.foo/base/Shiraz-Browser-Runtime-0.385.0-aarch64.erofs
  SHA-256 9165e119a07133d24c4c22bcd928813d0a83cd0616a45bccf0fc7817ab321135
- Original full base: https://shiraz.foo/base/Shiraz-Browser-Base-0.385.0-aarch64.AppImage
  SHA-256 78df6a760f714357a2c2ae69906f732bbb8131395bb0cfe245b177f110b67bf7
- Shiraz exact release source: https://github.com/spectre-oss/shiraz/releases/tag/v0.385.0
  included source archive, licenses and upstream scripts/make_browser_runtime.py.
- unkernel 0.3.0-261211-8c60aa6 exact npm archive
  https://registry.npmjs.org/unkernel/-/unkernel-0.3.0-261211-8c60aa6.tgz
  verified against upstream Shiraz landing/package-lock.json. virgl.mjs and
  virgl.wasm are unmodified package files. See unkernel source and notices.
- Mesa and LLVM are the Ubuntu 24.04 aarch64 packages bundled in the Shiraz
  base. The Mesa package version is 25.2.8-0ubuntu0.24.04.5;
  LLVM shared-library ABI is 20.1. Source and license info:
  https://launchpad.net/ubuntu/+source/mesa
  https://launchpad.net/ubuntu/+source/llvm-toolchain-20
  https://gitlab.freedesktop.org/mesa/mesa
  https://github.com/llvm/llvm-project

Reproduction (offline input files):
1. Verify both original hashes. Extract the EROFS base with erofs-utils
   1.8.6 fsck.erofs --extract=<dir>. Extract the three specified library paths
   with squashfs-tools unsquashfs -o 936456 from the aarch64 AppImage.
2. Copy only those three unchanged files into the extracted runtime usr/lib.
   All direct ELF DT_NEEDED dependencies are present in the base image.
3. Build with mkfs.erofs -zlz4hc,9 <gpu-runtime.erofs> <dir>, and split
   the result into 16 MiB chunks named arm/gpu/os-00, ... . UUID and time can
   differ on rebuild; update the pinned hash only after reviewing the tree.
4. Extract package/dist/virgl.mjs and package/dist/virgl.wasm from the pinned
   npm archive.
5. Run node check.mjs; the existing framework overlay still applies
   against the original pinned framework JAR.

Published candidate disk sha256 cd4fb7e3059726898048c00c825eecd764e765dbf47303db5a885386f6e6b11b.
The new image boots the ARM64 native sample using software fallback. The
cloud browser could not obtain WebGL2, so GPU output and 60 FPS on mobile
are NOT confirmed. GPU is opt-in, capability gated, and does not affect the
default CPU path. No network gateway or game authentication is enabled.
