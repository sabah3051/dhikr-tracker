import type { ReactNode } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { BluePlasmaBackground } from "@/components/blue-plasma-bg";
import { FloatingArtElements } from "@/components/canvas-elements";

export function Layout({ children }: { children: ReactNode }) {
  const [loc] = useLocation();

  return (
    <div className="min-h-[100dvh] relative overflow-x-hidden flex items-center justify-center py-8 sm:py-12 px-4 sm:px-6 md:px-10">
      <BluePlasmaBackground />
      <div className="tactile-texture-overlay" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-6xl mx-auto">
        <div className="relative p-4 sm:p-6 md:p-8">
          <FloatingArtElements />

          <AnimatePresence mode="wait">
            <motion.main
              key={loc}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10"
            >
              {children}
            </motion.main>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
