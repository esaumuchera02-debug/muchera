import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { duration, ease } from "@/lib/motion/tokens";


export function Reveal({ delay = 0, y = 24, ...props }: HTMLMotionProps<"div"> & { delay?: number; y?: number }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: reduceMotion ? 0 : duration.cinematic, delay: reduceMotion ? 0 : delay, ease: ease.out }}
      {...props}
    />
  );
}

export function ImageReveal({ src, alt, className = "", width, height, eager }: { src: string; alt: string; className?: string; width: number; height: number; eager?: boolean }) {
  const reduceMotion = useReducedMotion();

  return (
    <div className={`group relative overflow-hidden ${className}`}>
      <motion.img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={eager ? "eager" : "lazy"}
        initial={reduceMotion ? false : { scale: 1.08, opacity: 0 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: reduceMotion ? 0 : 1.05, ease: ease.out }}
        className="img-mono h-full w-full object-cover group-hover:scale-[1.035]"
      />
    </div>
  );
}
