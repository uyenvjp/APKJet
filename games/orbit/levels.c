// SPDX-License-Identifier: GPL-3.0-only
// JNI function returning the board seed. The library has no libc dependency.
__attribute__((visibility("default")))
int Java_studio_apkjet_orbit_StarBoard_seed(void *env, void *object, int level){
  static const int patterns[10] = {16,257,84,387,231,285,126,469,495,511};
  return patterns[(level-1) % 10];
}
