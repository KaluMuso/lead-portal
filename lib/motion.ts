import type { Variants } from "framer-motion";

/** Stagger container — fades in children, 50ms apart. */
export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05, delayChildren: 0.04 },
  },
};

/** Each item slides up 12px and fades in. */
export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
  },
};

/** Page-level container — slightly more pronounced enter. */
export const pageContainer: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: "easeOut", when: "beforeChildren" },
  },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.35 } },
};

export const cardHover = {
  rest: { y: 0, boxShadow: "0 1px 2px rgba(0,0,0,0.04)" },
  hover: {
    y: -2,
    boxShadow: "0 12px 32px -16px rgba(0,0,0,0.18)",
    transition: { duration: 0.2, ease: "easeOut" },
  },
};
