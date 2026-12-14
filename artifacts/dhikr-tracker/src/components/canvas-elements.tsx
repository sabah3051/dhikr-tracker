import { motion } from "framer-motion";

export function HandDrawnStar({
  className = "w-9 h-9",
  fill = "#FFFFFF",
  stroke = "#1E1B5E",
}: {
  className?: string;
  fill?: string;
  stroke?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M24 3.5C25.8 14.5 31.2 21.1 44.5 23.8C32.1 26.2 25.9 32.8 23.6 44.5C21.5 32.9 15.1 26.4 3.5 24C14.8 21.6 21.7 15.1 24 3.5Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChromeStar({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="chromeStarGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="32%" stopColor="#C4B5FD" />
          <stop offset="68%" stopColor="#3730A3" />
          <stop offset="100%" stopColor="#1E1B5E" />
        </radialGradient>
      </defs>
      <path
        d="M24 2C25.8 15.2 32.8 22.2 46 24C32.8 25.8 25.8 32.8 24 46C22.2 32.8 15.2 25.8 2 24C15.2 22.2 22.2 15.2 24 2Z"
        fill="url(#chromeStarGrad)"
      />
    </svg>
  );
}

export function FloatingArtElements() {
  const base = import.meta.env.BASE_URL;

  return (
    <>
      {/* Hero Top-left: large 3D liquid-chrome & cobalt 4-point star */}
      <motion.img
        src={`${base}images/elem-star-chrome.png`}
        alt=""
        aria-hidden="true"
        animate={{ y: [0, -8, 0], rotate: [-5, 6, -5] }}
        transition={{ duration: 9.5, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none select-none absolute -top-10 -left-7 md:-left-14 w-28 h-28 md:w-36 md:h-36 object-contain z-30 drop-shadow-[0_16px_26px_rgba(20,18,86,0.38)]"
      />

      {/* Secondary Top-right: medium 3D translucent ice-blue crystal glass star */}
      <motion.img
        src={`${base}images/elem-star-glass.png`}
        alt=""
        aria-hidden="true"
        animate={{ y: [0, -7, 0], rotate: [0, 10, 0] }}
        transition={{ duration: 10.5, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none select-none absolute -top-9 -right-5 md:-right-11 w-24 h-24 md:w-28 md:h-28 object-contain z-30 drop-shadow-[0_14px_24px_rgba(20,18,86,0.32)]"
      />

      {/* Atmospheric Mid-left: smaller frosted lilac-glass & periwinkle 3D star */}
      <motion.img
        src={`${base}images/elem-star-lilac.png`}
        alt=""
        aria-hidden="true"
        animate={{ y: [0, 7, 0], rotate: [-7, 7, -7] }}
        transition={{ duration: 9.2, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none select-none absolute top-[46%] -left-9 xl:-left-14 -translate-y-1/2 w-20 h-20 xl:w-24 xl:h-24 object-contain z-20 opacity-95 hidden md:block drop-shadow-[0_12px_20px_rgba(20,18,86,0.32)]"
      />

      {/* Atmospheric Mid-right: smaller iridescent mint & lavender star cluster */}
      <motion.img
        src={`${base}images/elem-star-cluster.png`}
        alt=""
        aria-hidden="true"
        animate={{ y: [0, -6, 0], rotate: [-5, 7, -5] }}
        transition={{ duration: 8.5, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none select-none absolute top-[48%] -right-9 xl:-right-14 -translate-y-1/2 w-20 h-20 xl:w-24 xl:h-24 object-contain z-20 opacity-95 hidden md:block drop-shadow-[0_12px_20px_rgba(20,18,86,0.32)]"
      />

      {/* Secondary Bottom-left: medium 3D opalescent pearl & periwinkle 8-point star */}
      <motion.img
        src={`${base}images/elem-star-pearl.png`}
        alt=""
        aria-hidden="true"
        animate={{ y: [0, 7, 0], rotate: [-6, 6, -6] }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none select-none absolute -bottom-9 -left-5 md:-left-11 w-24 h-24 md:w-28 md:h-28 object-contain z-30 drop-shadow-[0_14px_24px_rgba(20,18,86,0.34)]"
      />

      {/* Hero Bottom-right: large 3D liquid-chrome & cobalt star */}
      <motion.img
        src={`${base}images/elem-star-chrome.png`}
        alt=""
        aria-hidden="true"
        animate={{ y: [0, -8, 0], rotate: [6, -6, 6] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none select-none absolute -bottom-11 -right-7 md:-right-14 w-28 h-28 md:w-36 md:h-36 object-contain z-30 drop-shadow-[0_16px_28px_rgba(20,18,86,0.38)]"
      />

      {/* Subtle distant sparkle accents for depth */}
      <motion.div
        animate={{ scale: [1, 1.15, 1], rotate: [0, 12, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none select-none absolute top-[21%] -right-5 z-20 opacity-85 hidden lg:block"
      >
        <ChromeStar className="w-7 h-7 drop-shadow-md" />
      </motion.div>

      <motion.div
        animate={{ scale: [1, 1.12, 1], rotate: [-8, 8, -8] }}
        transition={{ duration: 6.8, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none select-none absolute bottom-[22%] -left-5 z-20 opacity-85 hidden lg:block"
      >
        <HandDrawnStar className="w-7 h-7 drop-shadow-sm" />
      </motion.div>
    </>
  );
}
