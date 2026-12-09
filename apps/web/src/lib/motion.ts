export const MOTORSPORT_EASE = [0.22, 1, 0.36, 1] as const;

export const pageTransition = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.32,
      ease: MOTORSPORT_EASE,
    },
  },
};

export const tabPanelTransition = {
  initial: { opacity: 0, y: 12 },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.28,
      ease: MOTORSPORT_EASE,
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: {
      duration: 0.18,
      ease: MOTORSPORT_EASE,
    },
  },
};

export const drawerOverlayTransition = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { duration: 0.22, ease: MOTORSPORT_EASE },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.18, ease: MOTORSPORT_EASE },
  },
};

export const drawerPanelTransition = {
  initial: { x: "100%" },
  animate: {
    x: 0,
    transition: { duration: 0.32, ease: MOTORSPORT_EASE },
  },
  exit: {
    x: "100%",
    transition: { duration: 0.24, ease: MOTORSPORT_EASE },
  },
};

export const modalOverlayTransition = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.16 } },
};

export const modalContentTransition = {
  initial: { opacity: 0, scale: 0.96, y: 12 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.28, ease: MOTORSPORT_EASE },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 8,
    transition: { duration: 0.18, ease: MOTORSPORT_EASE },
  },
};

export const dropdownTransition = {
  initial: { opacity: 0, y: -6, scale: 0.98 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.2, ease: MOTORSPORT_EASE },
  },
  exit: {
    opacity: 0,
    y: -4,
    scale: 0.98,
    transition: { duration: 0.15, ease: MOTORSPORT_EASE },
  },
};

export const sectionReveal = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.52,
      ease: MOTORSPORT_EASE,
    },
  },
};

export const staggerContainer = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.06,
    },
  },
};

export const staggerItem = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.42,
      ease: MOTORSPORT_EASE,
    },
  },
};
