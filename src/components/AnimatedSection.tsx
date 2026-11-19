import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface AnimatedSectionProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  direction?: 'up' | 'down' | 'left' | 'right' | 'none';
  id?: string;
}

export const AnimatedSection: React.FC<AnimatedSectionProps> = ({
  children,
  className = '',
  delay = 0,
  direction = 'up',
  id,
}) => {
  const reducedMotion = useReducedMotion();
  const x = direction === 'left' ? 35 : direction === 'right' ? -35 : 0;
  const y = direction === 'up' ? 35 : direction === 'down' ? -35 : 0;
  return (
    <motion.section
      id={id}
      // Content is visible before observation. Only play the decorative entry
      // animation once the section intersects, regardless of its total height.
      initial={false}
      whileInView={reducedMotion ? { opacity: 1, x: 0, y: 0 } : { opacity: [0, 1], x: [x, 0], y: [y, 0] }}
      viewport={{ once: true, amount: 0 }}
      transition={{
        duration: reducedMotion ? 0 : 0.7,
        delay: reducedMotion ? 0 : delay,
        ease: [0.21, 0.47, 0.32, 0.98],
      }}
      className={className}
    >
      {children}
    </motion.section>
  );
};

export const FadeInItem: React.FC<{
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
}> = ({ children, className = '', delay = 0, yOffset = 25 }) => {
  const reducedMotion = useReducedMotion();
  return (
    <motion.div
      initial={false}
      whileInView={reducedMotion ? { opacity: 1, y: 0 } : { opacity: [0, 1], y: [yOffset, 0] }}
      viewport={{ once: true, amount: 0 }}
      transition={{
        duration: reducedMotion ? 0 : 0.6,
        delay: reducedMotion ? 0 : delay,
        ease: [0.21, 0.47, 0.32, 0.98],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};
