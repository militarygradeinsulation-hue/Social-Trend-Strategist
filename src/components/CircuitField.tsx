import React from 'react';

const Chip = ({ x, y, delay, duration, alt = false }: { x: number, y: number, delay: number, duration: number, alt?: boolean }) => (
  <g className={alt ? "chip-anim-alt" : "chip-anim"} style={{ animationDelay: `${delay}s`, animationDuration: `${duration}s` }}>
    <g transform={`translate(${x}, ${y}) scale(1.5)`}>
      <rect x="-15" y="-15" width="30" height="30" fill="none" stroke="hsl(var(--teal))" strokeWidth="2" opacity="0.8" />
      <rect x="-10" y="-10" width="20" height="20" fill="hsl(var(--amber))" opacity="0.6" />
      {/* Pins */}
      <line x1="-20" y1="-10" x2="-15" y2="-10" stroke="hsl(var(--teal))" opacity="0.8" />
      <line x1="-20" y1="0" x2="-15" y2="0" stroke="hsl(var(--teal))" opacity="0.8" />
      <line x1="-20" y1="10" x2="-15" y2="10" stroke="hsl(var(--teal))" opacity="0.8" />
      <line x1="15" y1="-10" x2="20" y2="-10" stroke="hsl(var(--teal))" opacity="0.8" />
      <line x1="15" y1="0" x2="20" y2="0" stroke="hsl(var(--teal))" opacity="0.8" />
      <line x1="15" y1="10" x2="20" y2="10" stroke="hsl(var(--teal))" opacity="0.8" />
      
      <line x1="-10" y1="-20" x2="-10" y2="-15" stroke="hsl(var(--teal))" opacity="0.8" />
      <line x1="0" y1="-20" x2="0" y2="-15" stroke="hsl(var(--teal))" opacity="0.8" />
      <line x1="10" y1="-20" x2="10" y2="-15" stroke="hsl(var(--teal))" opacity="0.8" />
      <line x1="-10" y1="15" x2="-10" y2="20" stroke="hsl(var(--teal))" opacity="0.8" />
      <line x1="0" y1="15" x2="0" y2="20" stroke="hsl(var(--teal))" opacity="0.8" />
      <line x1="10" y1="15" x2="10" y2="20" stroke="hsl(var(--teal))" opacity="0.8" />
    </g>
  </g>
);

export function CircuitField({ className = '' }: { className?: string }) {
  return (
    <div className={`pointer-events-none ${className}`}>
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1600 1000"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <g className="animate-cf-drift" stroke="hsl(var(--amber))" strokeWidth="1" fill="none">
          {/* Group 1 */}
          <path d="M 100,500 L 300,500 L 350,450 L 500,450" opacity="0.3" />
          <path d="M 100,500 L 300,500 L 350,450 L 500,450" strokeDasharray="10 20" className="animate-cf-pulse" />
          <circle cx="300" cy="500" r="3" fill="hsl(var(--amber))" className="animate-cf-twinkle" style={{ animationDelay: '1s' }} />
          <circle cx="350" cy="450" r="2" fill="hsl(var(--teal))" className="animate-cf-twinkle" style={{ animationDelay: '2s' }} />

          {/* Group 2 */}
          <path d="M 800,200 L 800,400 L 900,500 L 1200,500" opacity="0.2" />
          <path d="M 800,200 L 800,400 L 900,500 L 1200,500" strokeDasharray="15 30" className="animate-cf-pulse" style={{ animationDelay: '0.5s' }} />
          <circle cx="800" cy="400" r="4" fill="hsl(var(--amber))" className="animate-cf-twinkle" style={{ animationDelay: '0.5s' }} />
          <circle cx="900" cy="500" r="2" fill="hsl(var(--teal))" className="animate-cf-twinkle" style={{ animationDelay: '3s' }} />

          {/* Group 3 */}
          <path d="M 1400,800 L 1200,800 L 1100,700 L 1100,300" opacity="0.25" />
          <path d="M 1400,800 L 1200,800 L 1100,700 L 1100,300" strokeDasharray="5 15" className="animate-cf-pulse" style={{ animationDelay: '1s' }} />
          <circle cx="1200" cy="800" r="3" fill="hsl(var(--amber))" className="animate-cf-twinkle" style={{ animationDelay: '1.5s' }} />
          <circle cx="1100" cy="700" r="4" fill="hsl(var(--amber))" className="animate-cf-twinkle" style={{ animationDelay: '0s' }} />

          {/* Group 4 */}
          <path d="M 200,800 L 400,800 L 500,900 L 700,900" opacity="0.15" />
          <path d="M 200,800 L 400,800 L 500,900 L 700,900" strokeDasharray="8 24" className="animate-cf-pulse" style={{ animationDelay: '2s' }} />
          <circle cx="400" cy="800" r="2" fill="hsl(var(--teal))" className="animate-cf-twinkle" style={{ animationDelay: '0.8s' }} />
          <circle cx="500" cy="900" r="3" fill="hsl(var(--amber))" className="animate-cf-twinkle" style={{ animationDelay: '2.5s' }} />

          {/* Group 5 */}
          <path d="M 1300,100 L 1100,100 L 1000,200 L 1000,400" opacity="0.2" />
          <path d="M 1300,100 L 1100,100 L 1000,200 L 1000,400" strokeDasharray="12 28" className="animate-cf-pulse" style={{ animationDelay: '1.2s' }} />
          <circle cx="1100" cy="100" r="3" fill="hsl(var(--amber))" className="animate-cf-twinkle" style={{ animationDelay: '1.8s' }} />
          <circle cx="1000" cy="200" r="2" fill="hsl(var(--teal))" className="animate-cf-twinkle" style={{ animationDelay: '3.2s' }} />
        </g>
        
        {/* Floating Chips */}
        <g stroke="none" fill="none">
          <Chip x={200} y={100} delay={0} duration={20} />
          <Chip x={-200} y={400} delay={4} duration={25} />
          <Chip x={-100} y={800} delay={8} duration={30} />
          <Chip x={1600} y={900} delay={2} duration={22} alt />
          <Chip x={1800} y={300} delay={10} duration={28} alt />
          <Chip x={800} y={-200} delay={6} duration={24} />
          <Chip x={1400} y={-100} delay={14} duration={26} alt />
        </g>
      </svg>
    </div>
  );
}
