// src/components/JarvisOrb.tsx

import React, { useEffect, useState, useRef } from 'react';

interface RealisticEyeProps {
  isActive: boolean;
  audioLevel: number; // 0-100
}

const RealisticEye: React.FC<{ 
  isActive: boolean; 
  audioLevel: number; 
  side: 'left' | 'right';
}> = ({ isActive, audioLevel, side }) => {
  const [blink, setBlink] = useState(0); // 0 = open, 1 = closed
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  
  // Random Blinking
  useEffect(() => {
    if (!isActive) {
      setBlink(1); // Close eyes if inactive
      return;
    }

    const doBlink = () => {
      setBlink(1);
      setTimeout(() => setBlink(0), 150);
      scheduleBlink();
    };

    const scheduleBlink = () => {
      const delay = Math.random() * 4000 + 2000;
      setTimeout(doBlink, delay);
    };

    setBlink(0); // Open immediately on active
    scheduleBlink();
    return () => setBlink(1);
  }, [isActive]);

  // Random Gaze (Scanning)
  useEffect(() => {
    if (!isActive) return;
    
    const shiftGaze = () => {
      // Small micro-movements for realism
      const limit = 5; 
      const newX = (Math.random() - 0.5) * limit;
      const newY = (Math.random() - 0.5) * limit;
      setGaze({ x: newX, y: newY });
      setTimeout(shiftGaze, Math.random() * 2000 + 500);
    };
    shiftGaze();
  }, [isActive]);

  // Pupil reaction to audio (Smoothing)
  const pupilSize = isActive ? 12 + (audioLevel * 0.4) : 0;
  const glowOpacity = isActive ? 0.6 + (audioLevel * 0.01) : 0;
  
  // Eyelid position calculations
  // The shutter closes by increasing height. 0% height = Open, 50% height = Closed (meeting in middle)
  const shutterHeight = blink * 35; // Max 35 to cover half height (70 total)

  return (
    <div className="relative w-32 h-24 flex items-center justify-center overflow-hidden bg-black/40 rounded-xl border border-cyan-900/30 shadow-[0_0_15px_rgba(0,0,0,0.5)_inset]">
      
      {/* SVG Canvas */}
      <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
        
        {/* DEFS for Gradients */}
        <defs>
          <radialGradient id={`glow-${side}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="1" />
            <stop offset="60%" stopColor="#0891b2" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#000" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="shutter-grad" x1="0" x2="0" y1="0" y2="1">
             <stop offset="0%" stopColor="#0f172a" />
             <stop offset="50%" stopColor="#1e293b" />
             <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>

        {/* --- MOVING EYE GROUP --- */}
        <g style={{ transform: `translate(${gaze.x}px, ${gaze.y}px)`, transition: 'transform 0.4s ease-out' }}>
            
            {/* Outer Mechanical Ring (Static relative to eye) */}
            <circle cx="50" cy="50" r="35" stroke="#0e7490" strokeWidth="2" fill="none" opacity="0.6" />
            
            {/* Rotating Data Ring 1 (Clockwise) */}
            <circle cx="50" cy="50" r="42" stroke="#22d3ee" strokeWidth="1" fill="none" strokeDasharray="4 6" opacity="0.4">
               <animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="10s" repeatCount="indefinite" />
            </circle>

            {/* Rotating Data Ring 2 (Counter-Clockwise) */}
            <circle cx="50" cy="50" r="38" stroke="#22d3ee" strokeWidth="1" fill="none" strokeDasharray="10 10" opacity="0.3">
               <animateTransform attributeName="transform" type="rotate" from="360 50 50" to="0 50 50" dur="15s" repeatCount="indefinite" />
            </circle>

            {/* IRIS GLOW */}
            <circle cx="50" cy="50" r="28" fill={`url(#glow-${side})`} opacity={glowOpacity} />

            {/* PUPIL (Reacts to Audio) */}
            <circle 
                cx="50" 
                cy="50" 
                r={pupilSize} 
                fill="#000" 
                stroke="#22d3ee" 
                strokeWidth="2"
                className="transition-all duration-75 ease-out"
            />
            
            {/* Core Reflection (Highlight) */}
            <circle cx="58" cy="42" r="3" fill="white" opacity="0.8" />
        </g>

        {/* --- SHUTTERS (Eyelids) --- */}
        {/* Top Shutter */}
        <rect 
            x="0" 
            y="0" 
            width="100" 
            height={shutterHeight} 
            fill="url(#shutter-grad)" 
            stroke="#0e7490"
            strokeWidth="1"
            className="transition-all duration-150 ease-in-out"
        />
        {/* Bottom Shutter */}
        <rect 
            x="0" 
            y={100 - shutterHeight} 
            width="100" 
            height={shutterHeight} 
            fill="url(#shutter-grad)" 
            stroke="#0e7490"
            strokeWidth="1"
            className="transition-all duration-150 ease-in-out"
        />

      </svg>
    </div>
  );
};

const JarvisOrb: React.FC<RealisticEyeProps> = (props) => {
  return (
    <div className="flex gap-4 items-center justify-center p-4">
       <RealisticEye {...props} side="left" />
       <RealisticEye {...props} side="right" />
    </div>
  );
};

export default JarvisOrb;