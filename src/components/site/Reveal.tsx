import { motion, type HTMLMotionProps } from "framer-motion";

export function Reveal({ delay = 0, y = 32, ...props }: HTMLMotionProps<"div"> & { delay?: number; y?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
      {...props}
    />
  );
}

export function ImageReveal({ src, alt, className = "", width, height, eager }: { src: string; alt: string; className?: string; width: number; height: number; eager?: boolean }) {
  return (
    <div className={`group relative overflow-hidden ${className}`}>
      <motion.img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={eager ? "eager" : "lazy"}
        initial={{ scale: 1.15, opacity: 0 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        className="img-mono h-full w-full object-cover group-hover:scale-[1.04]"
      />
    </div>
  );
}
