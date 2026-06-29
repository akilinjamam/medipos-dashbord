import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

/**
 * Reveal wrapper for charts: fades + slides the chart in when it mounts (i.e.
 * when its data finishes loading and the `ResponsiveContainer` renders). Pairs
 * with Recharts' own series draw-animation for a smooth entrance. Respects the
 * user's reduced-motion preference automatically (framer-motion).
 */
export function ChartReveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut', delay }}
    >
      {children}
    </motion.div>
  );
}
