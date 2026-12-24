"use client";

import React, { useRef, useState } from "react";
import { cn } from "@/lib/utils";

export const TextHoverEffect = ({
  text,
  className,
}: {
  text: string;
  duration?: number;
  automatic?: boolean;
  className?: string;
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hovered, setHovered] = useState(false);
  const [maskPosition, setMaskPosition] = useState({ cx: "50%", cy: "50%" });

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const svgRect = svgRef.current?.getBoundingClientRect();
    if (!svgRect || !svgRect.width || !svgRect.height) return;
    setMaskPosition({
      cx: `${((e.clientX - svgRect.left) / svgRect.width) * 100}%`,
      cy: `${((e.clientY - svgRect.top) / svgRect.height) * 100}%`,
    });
  };

  // Adjust viewBox for longer text like "ALFA GULF" while keeping exact scale for shorter text
  const viewBox = text.length > 5 ? "0 10 520 80" : "0 10 300 80";

  return (
    <svg
      ref={svgRef}
      width="100%"
      height="100%"
      viewBox={viewBox}
      xmlns="http://www.w3.org/2000/svg"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onMouseMove={handleMouseMove}
      className={cn("select-none uppercase cursor-pointer", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="textGradient"
          gradientUnits="userSpaceOnUse"
          cx="50%"
          cy="50%"
          r="25%"
        >
          {hovered && (
            <>
              <stop offset="0%" stopColor="#cdd4f1" />
              <stop offset="25%" stopColor="#7d8dd5" />
              <stop offset="50%" stopColor="#3545a5" />
              <stop offset="75%" stopColor="#232d92" />
              <stop offset="100%" stopColor="#1e277b" />
            </>
          )}
        </linearGradient>

        <radialGradient
          id="revealMask"
          gradientUnits="userSpaceOnUse"
          r="20%"
          cx={maskPosition.cx}
          cy={maskPosition.cy}
        >
          <stop offset="0%" stopColor="white" />
          <stop offset="100%" stopColor="black" />
        </radialGradient>
        <mask id="textMask">
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="url(#revealMask)"
          />
        </mask>
      </defs>
      <text
        x="50%"
        y="50"
        textAnchor="middle"
        dominantBaseline="middle"
        strokeWidth="0.35"
        className="fill-brand stroke-brand font-[helvetica,Arial,sans-serif] text-7xl font-bold"
      >
        {text}
      </text>
      <text
        x="50%"
        y="50"
        textAnchor="middle"
        dominantBaseline="middle"
        strokeWidth="0.6"
        className="fill-transparent stroke-brand-hover font-[helvetica,Arial,sans-serif] text-7xl font-bold"
      >
        {text}
      </text>
      <text
        x="50%"
        y="50"
        textAnchor="middle"
        dominantBaseline="middle"
        fill="url(#textGradient)"
        stroke="url(#textGradient)"
        strokeWidth="0.45"
        mask="url(#textMask)"
        className="font-[helvetica,Arial,sans-serif] text-7xl font-bold transition-opacity duration-200"
        style={{ opacity: hovered ? 1 : 0 }}
      >
        {text}
      </text>
    </svg>
  );
};

export const FooterBackgroundGradient = () => {
  return (
    <div
      className="absolute inset-0 z-0 pointer-events-none"
      style={{
        background:
          "radial-gradient(125% 125% at 50% 10%, rgba(255, 255, 255, 0.95) 45%, rgba(35, 45, 146, 0.05) 100%)",
      }}
    />
  );
};
