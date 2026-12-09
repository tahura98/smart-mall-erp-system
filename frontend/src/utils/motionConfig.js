/**
 * Total Office Center (TOC) Executive Motion System
 * Smooth, calm, non-jarring physics & cubic-bezier choreography.
 */

export const EASE_SMOOTH = [0.22, 1, 0.36, 1];
export const EASE_EXIT = [0.4, 0, 1, 1];

export const GENTLE_SPRING = {
  type: 'spring',
  stiffness: 260,
  damping: 28,
  mass: 0.9,
};

export const SOFT_SPRING = {
  type: 'spring',
  stiffness: 220,
  damping: 26,
  mass: 0.95,
};

export const PAGE_TRANSITION = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.38, ease: EASE_SMOOTH },
};

export const STAGGER_CONTAINER = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.04,
    },
  },
};

export const STAGGER_ITEM = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.34,
      ease: EASE_SMOOTH,
    },
  },
};

export const MODAL_BACKDROP = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.24, ease: EASE_SMOOTH },
};

export const MODAL_PANEL = {
  initial: { opacity: 0, scale: 0.97, y: 8 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.97, y: 6 },
  transition: { duration: 0.28, ease: EASE_SMOOTH },
};

export const TOAST_TRANSITION = {
  initial: { opacity: 0, x: 28, scale: 0.97 },
  animate: { opacity: 1, x: 0, scale: 1 },
  exit: { opacity: 0, x: 24, scale: 0.97 },
  transition: { duration: 0.28, ease: EASE_SMOOTH },
};

export const TABLE_FADE = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.22, ease: EASE_SMOOTH },
};
