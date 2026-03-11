import React from 'react';
import { motion } from 'motion/react';

interface ImpactParticlesProps {
  type: 'long' | 'short';
}

export const ImpactParticles: React.FC<ImpactParticlesProps> = ({ type }) => {
  const color = type === 'long' ? '#00f2ea' : '#ff0050';
  const particles = Array.from({ length: 8 });

  return (
    <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
      {particles.map((_, i) => {
        const angle = (i / particles.length) * Math.PI * 2;
        const distance = 80 + Math.random() * 120;
        const x = Math.cos(angle) * distance;
        const y = Math.sin(angle) * distance;

        return (
          <motion.div
            key={i}
            initial={{ 
              x: '50%', 
              y: '50%', 
              scale: 0, 
              opacity: 1,
              left: '-3px',
              top: '-3px'
            }}
            animate={{ 
              x: `calc(50% + ${x}px)`, 
              y: `calc(50% + ${y}px)`, 
              scale: [0, 1.2, 0],
              opacity: 0 
            }}
            transition={{ 
              duration: 0.5, 
              ease: "easeOut" 
            }}
            className="absolute w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
          />
        );
      })}
    </div>
  );
};
