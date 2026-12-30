import * as THREE from "three";

/**
 * For anything with soft holes in it, such as leaves, blades of grass and railings.
 * Alpha says how much of a pixel is covered and must never reach the canvas: the page behind
 * would shine through the edges, as pale specks after dark. So the canvas keeps its own.
 */
export const cutout = {
  alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
} as const;
