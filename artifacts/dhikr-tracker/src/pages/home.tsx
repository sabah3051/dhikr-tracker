import { useState } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Check, RotateCcw } from "lucide-react";
import {
  useGetDhikrSummary,
  getGetDhikrSummaryQueryKey,
  useCreateDhikrEntry,
  useDeleteDhikrEntry,
} from "@workspace/api-client-react";
import type { DhikrTypeProgress } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/hooks/use-toast";
import { dhikrMeta, fmt, todayISO, useInvalidateDhikr } from "@/lib/dhikr";

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const rise = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.45,
      ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
    },
  },
};

const PERIWINKLE_AURA = {
  titleFontClass: "display-syne",
  titleSizeClass: "text-2xl sm:text-[1.85rem]",
  bodyFontClass: "font-jakarta",
  outerInk: "#1E1B5E",
  panelAccents: ["#A5B4FC", "#C4B5FD", "#67E8F9"] as const,
  titleColors: ["#2E2A8A", "#5B3FD9", "#0E7490"] as const,
  glowShadows: [
    "0 6px 20px -4px rgba(46, 42, 138, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.38)",
    "0 6px 20px -4px rgba(91, 63, 217, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.38)",
    "0 6px 20px -4px rgba(14, 116, 144, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.38)",
  ] as const,
};

const MILESTONES = [1000, 5000, 10000, 25000, 50000, 75000, 100000];

function nextMilestoneFor(total: number): number | null {
  return MILESTONES.find((m) => total < m) ?? null;
}

function Sparkle({
  className = "w-5 h-5",
  fill = "#2E2A8A",
  stroke = "#1E1B5E",
}: {
  className?: string;
  fill?: string;
  stroke?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 1.5C12.9 7.4 16.6 11.1 22.5 12C16.6 12.9 12.9 16.6 12 22.5C11.1 16.6 7.4 12.9 1.5 12C7.4 11.1 11.1 7.4 12 1.5Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PanelSparkles({
  tone,
  accent,
  ink,
  idx,
  burst,
}: {
  tone: string;
  accent: string;
  ink: string;
  idx: number;
  burst: boolean;
}) {
  return (
    <>
      <motion.div
        animate={
          burst
            ? { scale: [1, 1.6, 1], rotate: [0, 90, 0] }
            : { scale: [1, 1.14, 1], rotate: [-5, 5, -5] }
        }
        transition={
          burst
            ? { duration: 0.65, ease: "easeOut" }
            : { duration: 4.8 + idx * 0.7, repeat: Infinity, ease: "easeInOut" }
        }
        className="pointer-events-none select-none absolute -top-3.5 -left-3 z-20"
      >
        <Sparkle className="w-7 h-7 drop-shadow-sm" fill="#FFFFFF" stroke={ink} />
      </motion.div>

      <motion.div
        animate={
          burst
            ? { scale: [1, 1.55, 1], rotate: [0, -75, 0] }
            : { scale: [1, 1.18, 1], rotate: [0, 12, 0] }
        }
        transition={
          burst
            ? { duration: 0.65, ease: "easeOut" }
            : { duration: 5.4 + idx * 0.6, repeat: Infinity, ease: "easeInOut" }
        }
        className="pointer-events-none select-none absolute -top-3.5 right-6 z-20 flex items-start gap-0.5"
      >
        <Sparkle className="w-6 h-6 drop-shadow-sm" fill={accent} stroke={ink} />
        <Sparkle
          className="w-3.5 h-3.5 mt-3 drop-shadow-sm"
          fill="#FFFFFF"
          stroke={ink}
        />
      </motion.div>

      <motion.div
        animate={
          burst
            ? { scale: [1, 1.5, 1], rotate: [0, 75, 0] }
            : { scale: [1, 1.12, 1], rotate: [4, -6, 4] }
        }
        transition={
          burst
            ? { duration: 0.65, ease: "easeOut" }
            : { duration: 6 + idx * 0.5, repeat: Infinity, ease: "easeInOut" }
        }
        className="pointer-events-none select-none absolute -bottom-3.5 left-8 z-20 flex items-end gap-0.5"
      >
        <Sparkle className="w-5 h-5 drop-shadow-sm" fill="#FFFFFF" stroke={ink} />
        <Sparkle
          className="w-3.5 h-3.5 mb-2 drop-shadow-sm"
          fill={accent}
          stroke={ink}
        />
      </motion.div>

      <motion.div
        animate={
          burst
            ? { scale: [1, 1.6, 1], rotate: [0, -90, 0] }
            : { scale: [1, 1.16, 1], rotate: [-4, 8, -4] }
        }
        transition={
          burst
            ? { duration: 0.65, ease: "easeOut" }
            : { duration: 5 + idx * 0.8, repeat: Infinity, ease: "easeInOut" }
        }
        className="pointer-events-none select-none absolute -bottom-3 -right-3 z-20"
      >
        <Sparkle className="w-7 h-7 drop-shadow-sm" fill={tone} stroke="#FFFFFF" />
      </motion.div>
    </>
  );
}

function HorizontalDhikrBoard({
  item,
  i,
}: {
  item: DhikrTypeProgress;
  i: number;
}) {
  const m = dhikrMeta(item.type);
  const pct = Math.min(100, item.percentComplete);
  const preset = PERIWINKLE_AURA;
  const accent = preset.panelAccents[i % 3];
  const titleColor = preset.titleColors[i % 3];
  const activeGlow = preset.glowShadows[i % 3];
  const nextMilestone = nextMilestoneFor(item.total);

  const [count, setCount] = useState("");
  const [sealed, setSealed] = useState<number | null>(null);
  const [burst, setBurst] = useState(false);

  const create = useCreateDhikrEntry();
  const del = useDeleteDhikrEntry();
  const invalidate = useInvalidateDhikr();
  const { toast } = useToast();

  const n = Number(count);
  const valid = Number.isInteger(n) && n >= 1 && n <= 100000;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || create.isPending) return;
    create.mutate(
      {
        data: {
          type: item.type,
          count: n,
          entryDate: todayISO(),
          note: null,
        },
      },
      {
        onSuccess: (created) => {
          invalidate();
          setSealed(n);
          setBurst(true);
          setCount("");
          setTimeout(() => setSealed(null), 1300);
          setTimeout(() => setBurst(false), 750);

          toast({
            title: `Added ${fmt(n)} ${m.label}`,
            description: "Saved to today's recitations.",
            action: (
              <ToastAction
                altText="Undo entry"
                onClick={() => {
                  del.mutate(
                    { id: created.id },
                    {
                      onSuccess: () => {
                        invalidate();
                        toast({ title: `Undid ${fmt(n)} ${m.label}` });
                      },
                    },
                  );
                }}
              >
                Undo
              </ToastAction>
            ),
          });
        },
        onError: () =>
          toast({
            title: "Could not save count",
            description: "Please try again.",
            variant: "destructive",
          }),
      },
    );
  };

  return (
    <motion.div
      variants={rise}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
      className={`graphic-card ${preset.bodyFontClass} rounded-[1.85rem] px-6 py-5 md:px-8 md:py-5 relative overflow-visible`}
      style={{
        borderColor: preset.outerInk,
        boxShadow: `0 0 0 3px ${accent}, 0 0 0 5.5px ${preset.outerInk}, 0 20px 44px -20px rgba(20, 18, 86, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.95)`,
      }}
      data-testid={`card-progress-${item.type}`}
    >
      <PanelSparkles
        tone={titleColor}
        accent={accent}
        ink={preset.outerInk}
        idx={i}
        burst={burst}
      />

      <div className="grid md:grid-cols-[1.28fr_1fr] gap-5 md:gap-8 items-center">
        {/* Left side: Title & Arabic byline, milestone progress bar, tabular counters */}
        <div className="text-left">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-muted-foreground">
              0{i + 1} / 100K
            </span>
            <h2
              className={`${preset.titleFontClass} ${preset.titleSizeClass} leading-[1.06]`}
              style={{ color: titleColor }}
            >
              {item.label || m.label}
            </h2>
            {item.type !== "tasbih_fatima" && (
              <span
                dir="rtl"
                lang="ar"
                className="arabic-text text-xs sm:text-sm leading-relaxed text-[#1E1B5E]/85 ml-1"
                data-testid={`text-arabic-${item.type}`}
              >
                {m.arabic}
              </span>
            )}
          </div>

          {item.type === "tasbih_fatima" && (
            <p
              dir="rtl"
              lang="ar"
              className="arabic-text text-xs sm:text-sm leading-relaxed mt-1 text-[#1E1B5E]/85"
              data-testid={`text-arabic-${item.type}`}
            >
              {m.arabic}
            </p>
          )}

          {/* Progress bar with subtle 25k / 50k / 75k milestone ticks */}
          <div
            className="mt-3 relative w-full rounded-full bg-primary/10 h-3 overflow-hidden border border-primary/15"
            aria-hidden="true"
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(pct, item.total > 0 ? 2 : 0)}%` }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full relative z-10"
              style={{ backgroundColor: titleColor }}
            />
            {[25, 50, 75].map((mark) => (
              <span
                key={mark}
                className="absolute top-0 bottom-0 w-px bg-[#1E1B5E]/20 z-20 pointer-events-none"
                style={{ left: `${mark}%` }}
              />
            ))}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
            <div className="flex items-baseline gap-3">
              <div
                className="font-mono text-base font-semibold text-[#1E1B5E] tabular-nums"
                data-testid={`text-total-${item.type}`}
              >
                {fmt(item.total)}{" "}
                <span className="text-muted-foreground font-normal">
                  / {fmt(item.goal)}
                </span>
              </div>
              {nextMilestone && (
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground hidden sm:inline tabular-nums">
                  Next: {fmt(nextMilestone)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-5">
              <Link
                href="/history"
                title="View or edit entries in Journal"
                data-testid={`link-today-${item.type}`}
                className="group inline-flex items-baseline gap-1.5 rounded-full px-2 py-0.5 -mx-2 hover:bg-primary/10 transition"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground group-hover:text-[#1E1B5E] transition">
                  Today
                </span>
                <span className="font-mono text-sm font-semibold text-[#1E1B5E] tabular-nums underline decoration-primary/25 underline-offset-4 group-hover:decoration-primary">
                  {fmt(item.todayCount)}
                </span>
              </Link>
              <div className="inline-flex items-baseline gap-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                  Left
                </span>
                <span className="font-mono text-sm font-semibold text-[#1E1B5E] tabular-nums">
                  {fmt(item.remaining)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right side: Direct entry with >=44px touch targets & luminous active Add state */}
        <form
          onSubmit={submit}
          className="md:border-l md:border-primary/15 md:pl-7 flex flex-col gap-2.5"
          data-testid={`form-log-${item.type}`}
        >
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1 flex items-center">
              <input
                id={`input-count-${item.type}`}
                inputMode="numeric"
                value={count}
                onChange={(e) =>
                  setCount(e.target.value.replace(/[^\d]/g, "").slice(0, 6))
                }
                placeholder="0"
                aria-label={`Add ${m.label} recitations`}
                data-testid={`input-count-${item.type}`}
                className="w-full min-h-[48px] rounded-2xl bg-white/90 border-[1.5px] border-primary/25 focus:border-primary px-4 py-2 foundry-display text-3xl font-bold text-[#1E1B5E] placeholder:text-primary/25 outline-none transition-colors pr-10 tabular-nums"
              />
              {count && (
                <button
                  type="button"
                  onClick={() => setCount("")}
                  className="absolute right-2 p-2 rounded-full text-muted-foreground hover:text-primary hover:bg-secondary transition"
                  data-testid={`button-clear-${item.type}`}
                  aria-label="Clear count"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>

            <motion.button
              whileTap={{ scale: 0.96 }}
              type="submit"
              disabled={!valid || create.isPending}
              data-testid={`button-log-${item.type}`}
              className="shrink-0 min-h-[48px] rounded-full px-6 py-3 text-sm font-semibold tracking-tight text-white disabled:opacity-40 transition-all tabular-nums"
              style={{
                backgroundColor: titleColor,
                boxShadow: valid ? activeGlow : "none",
              }}
            >
              {create.isPending ? "Saving..." : valid ? `Add ${fmt(n)}` : "Add"}
            </motion.button>
          </div>

          <div className="flex gap-1.5 flex-wrap items-center">
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground mr-1">
              Quick add
            </span>
            {[33, 100, 313, 1000].map((q) => (
              <button
                type="button"
                key={q}
                onClick={() => setCount(String((Number(count) || 0) + q))}
                data-testid={`button-add-${item.type}-${q}`}
                className="min-h-[34px] font-mono text-xs font-medium px-3 py-1 rounded-full border border-primary/25 bg-white/85 text-[#1E1B5E] hover:bg-[#1E1B5E] hover:text-white active:scale-95 transition tabular-nums"
              >
                +{q}
              </button>
            ))}
          </div>
        </form>
      </div>

      <AnimatePresence>
        {sealed !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center gap-4 text-white rounded-[1.7rem] z-30"
            style={{ backgroundColor: `${titleColor}F2` }}
            data-testid={`status-logged-${item.type}`}
          >
            <motion.div
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 280, damping: 18 }}
              className="w-12 h-12 rounded-full border-2 border-white/80 flex items-center justify-center"
            >
              <Check className="w-6 h-6" />
            </motion.div>
            <div className="text-left">
              <p className="foundry-display text-4xl font-bold leading-none tabular-nums">
                +{fmt(sealed)}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.24em] mt-1 text-white/85">
                Added to {m.label}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function Home() {
  const {
    data: s,
    isLoading,
    isError,
    refetch,
  } = useGetDhikrSummary({
    query: { queryKey: getGetDhikrSummaryQueryKey() },
  });

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="show"
      className="py-1 space-y-5"
    >
      <motion.div
        variants={rise}
        className="flex items-center justify-center"
      >
        <div
          className="graphic-pill inline-flex items-center gap-2.5 rounded-full px-4 py-1.5 border-[1.75px] border-[#1E1B5E]"
          data-testid="brand-logo"
        >
          <img
            src={`${import.meta.env.BASE_URL}favicon.svg`}
            alt="Dhikr Tracker pixelated moon logo"
            className="w-6 h-6 [image-rendering:pixelated]"
          />
          <span className="display-syne text-sm font-bold tracking-tight text-[#1E1B5E]">
            Dhikr Tracker
          </span>
        </div>
      </motion.div>

      <section className="flex flex-col gap-5">
        {isLoading ? (
          [0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[164px] rounded-[1.85rem]" />
          ))
        ) : isError ? (
          <div className="graphic-card rounded-[1.85rem] p-8 text-center">
            <p className="foundry-heading text-xl font-bold text-foreground">
              Could not load your dhikr totals.
            </p>
            <button
              onClick={() => refetch()}
              className="mt-4 rounded-full bg-primary text-white px-5 py-2 text-sm font-semibold"
              data-testid="button-retry"
            >
              Try again
            </button>
          </div>
        ) : (
          s?.items.map((it, i) => (
            <HorizontalDhikrBoard key={it.type} item={it} i={i} />
          ))
        )}
      </section>
    </motion.div>
  );
}
