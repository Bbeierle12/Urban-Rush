
import React, { useEffect, useRef } from 'react';

interface CityscapeIconProps {
  speed: number;
  color?: string;
}

const CityscapeIcon: React.FC<CityscapeIconProps> = ({ speed, color = 'text-gray-700' }) => {
  const pathRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    let x = 0;
    let animFrame: number;
    const animate = () => {
      x -= speed;
      if (pathRef.current) {
        pathRef.current.style.transform = `translateX(${x}px)`;
      }
      if (x < -2400) { // SVG width * 2
        x = 0;
      }
      animFrame = requestAnimationFrame(animate);
    };
    animFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animFrame);
  }, [speed]);

  return (
    <svg 
      className={`w-full h-full absolute bottom-0 left-0 ${color}`}
      viewBox="0 0 1200 300" 
      preserveAspectRatio="xMidYMax slice"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id="city" patternUnits="userSpaceOnUse" width="1200" height="300">
          <path
            fill="currentColor"
            d="M0 300 V200 H50 V150 H100 V220 H150 V100 H200 V300 Z
               M200 300 V180 H250 V120 H300 V250 H350 V150 H400 V300 Z
               M400 300 V100 H450 V200 H500 V50 H550 V210 H600 V300 Z
               M600 300 V250 H650 V180 H700 V260 H750 V120 H800 V300 Z
               M800 300 V140 H850 V240 H900 V110 H950 V200 H1000 V300 Z
               M1000 300 V170 H1050 V100 H1100 V230 H1150 V160 H1200 V300 Z"
          />
        </pattern>
      </defs>
      <rect ref={pathRef} fill="url(#city)" width="2400" height="300" />
    </svg>
  );
};

export default CityscapeIcon;
