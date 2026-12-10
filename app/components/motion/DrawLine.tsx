"use client";

import { motion } from "motion/react";
import { easeOut, lineDraw } from "./easing";

/**
 * Fine ligne horizontale qui se dessine de gauche à droite quand elle entre dans l'écran
 * (une seule fois). Réglages : lineDraw dans easing.ts.
 * "Réduire les animations" activé : la ligne s'affiche déjà tracée (MotionProvider).
 */
export default function DrawLine({ className = "" }: { className?: string }) {
  return (
    <motion.div
      aria-hidden="true"
      className={`h-px origin-left bg-neutral-500 ${className}`}
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: lineDraw.duration, delay: lineDraw.delay, ease: easeOut }}
    />
  );
}
