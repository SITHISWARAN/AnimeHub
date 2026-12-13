export const CINEMA_EASE = [0.22, 1, 0.36, 1];
export const SHARP_EASE = [0.16, 1, 0.3, 1];
export const MAGNETIC_SPRING = { stiffness: 260, damping: 22, mass: 0.45 };
export const POSTER_SPRING = { stiffness: 240, damping: 26, mass: 0.8 };

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function supportsFinePointer() {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false;
  }
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}
