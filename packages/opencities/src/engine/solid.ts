import type * as THREE from "three";

/**
 * Makes the finished picture solid. Soft edges, such as those of leaves, leave their alpha in the canvas,
 * and the page behind the map would shine through them as pale specks, most of all at night.
 * One clear of only the alpha costs far less than blending every leaf, because leaves overlap many times.
 */
export function solid(renderer: THREE.WebGLRenderer) {
  const gl = renderer.getContext(), { color } = renderer.state.buffers;
  // three.js remembers these two, so leave both as it thinks they are.
  color.setMask(true);
  color.setClear(0, 0, 0, 1, false);
  gl.colorMask(false, false, false, true);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.colorMask(true, true, true, true);
}
