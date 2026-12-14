import { useMemo, useState } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Pencil, Trash2, Search } from "lucide-react";
import {
  useListDhikrEntries,
  getListDhikrEntriesQueryKey,
  useUpdateDhikrEntry,
  useDeleteDhikrEntry,
} from "@workspace/api-client-react";
import type { DhikrEntry, DhikrType } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import {
  DHIKR,
  dhikrMeta,
  fmt,
  prettyDate,
  todayISO,
  useInvalidateDhikr,
} from "@/lib/dhikr";

function EditDialog({
  entry,
  onClose,
}: {
  entry: DhikrEntry | null;
  onClose: () => void;
}) {
  const [count, setCount] = useState("");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [forId, setForId] = useState<number | null>(null);
  if (entry && forId !== entry.id) {
    setForId(entry.id);
    setCount(String(entry.count));
    setDate(entry.entryDate);
    setNote(entry.note ?? "");
  }
  const update = useUpdateDhikrEntry();
  const invalidate = useInvalidateDhikr();
  const { toast } = useToast();
  const n = Number(count);
  const valid = Number.isInteger(n) && n >= 1 && n <= 100000 && !!date;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entry || !valid) return;
    update.mutate(
      { id: entry.id, data: { count: n, entryDate: date, note: note.trim() || null } },
      {
        onSuccess: () => {
          invalidate();
          toast({ title: "Entry updated" });
          setForId(null);
          onClose();
        },
        onError: () =>
          toast({ title: "Could not save changes", variant: "destructive" }),
      },
    );
  };

  return (
    <Dialog
      open={!!entry}
      onOpenChange={(o) => {
        if (!o) {
          setForId(null);
          onClose();
        }
      }}
    >
      <DialogContent className="rounded-[2rem] bg-card border-[1.5px] border-primary/25">
        <DialogHeader>
          <DialogTitle className="foundry-heading text-2xl font-bold text-foreground">
            Edit{" "}
            <span className="foundry-display text-primary">
              {entry ? dhikrMeta(entry.type).label : ""}
            </span>
          </DialogTitle>
          <DialogDescription>
            Update the count, date, or note for this recitation.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <input
            inputMode="numeric"
            value={count}
            onChange={(e) =>
              setCount(e.target.value.replace(/[^\d]/g, "").slice(0, 6))
            }
            data-testid="input-edit-count"
            className="w-full bg-transparent foundry-display text-6xl font-bold text-primary outline-none border-b-2 border-primary/25 focus:border-primary pb-1"
          />
          <input
            type="date"
            value={date}
            max={todayISO()}
            onChange={(e) => setDate(e.target.value)}
            data-testid="input-edit-date"
            className="w-full rounded-2xl border-[1.5px] border-primary/20 bg-white/80 px-3.5 py-2.5 font-mono text-sm"
          />
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="Note (optional)"
            data-testid="input-edit-note"
            className="w-full rounded-2xl border-[1.5px] border-primary/20 bg-white/80 px-3.5 py-2.5 text-sm resize-none"
          />
          <button
            type="submit"
            disabled={!valid || update.isPending}
            data-testid="button-save-edit"
            className="w-full rounded-full bg-primary text-white font-semibold py-3 disabled:opacity-40 active:scale-[.98] transition"
          >
            {update.isPending ? "Saving..." : "Save changes"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function History() {
  const [type, setType] = useState<DhikrType | "all">("all");
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [editing, setEditing] = useState<DhikrEntry | null>(null);
  const [deleting, setDeleting] = useState<DhikrEntry | null>(null);

  const params = useMemo(
    () => ({
      limit: 500,
      ...(type !== "all" ? { type } : {}),
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    }),
    [type, from, to],
  );
  const { data, isLoading, isError, refetch } = useListDhikrEntries(params, {
    query: { queryKey: getListDhikrEntriesQueryKey(params) },
  });
  const del = useDeleteDhikrEntry();
  const invalidate = useInvalidateDhikr();
  const { toast } = useToast();

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (data ?? []).filter(
      (e) =>
        !s ||
        (e.note ?? "").toLowerCase().includes(s) ||
        dhikrMeta(e.type).label.toLowerCase().includes(s) ||
        e.entryDate.includes(s) ||
        String(e.count).includes(s),
    );
  }, [data, q]);

  const sum = filtered.reduce((a, e) => a + e.count, 0);

  const confirmDelete = () => {
    if (!deleting) return;
    del.mutate(
      { id: deleting.id },
      {
        onSuccess: () => {
          invalidate();
          toast({ title: "Entry removed" });
          setDeleting(null);
        },
        onError: () =>
          toast({ title: "Could not delete entry", variant: "destructive" }),
      },
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/"
            data-testid="link-back"
            className="inline-flex items-center gap-1.5 graphic-pill rounded-full px-4 py-1.5 text-xs font-semibold text-primary hover:bg-primary hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Tracker
          </Link>
          <h1 className="foundry-heading text-4xl md:text-5xl font-bold text-foreground mt-3">
            Recitation{" "}
            <span className="foundry-display text-primary">Journal</span>
          </h1>
          <p
            className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground mt-1.5"
            data-testid="text-filtered-sum"
          >
            {filtered.length} entries · {fmt(sum)} total recitations
          </p>
        </div>
      </div>

      <div className="graphic-card rounded-[2rem] p-4 md:p-5 flex flex-col lg:flex-row gap-3 lg:items-center">
        <div className="flex flex-wrap gap-2">
          {(
            [{ type: "all", label: "All" }, ...DHIKR] as {
              type: DhikrType | "all";
              label: string;
            }[]
          ).map((d) => (
            <button
              key={d.type}
              onClick={() => setType(d.type)}
              data-testid={`button-filter-${d.type}`}
              className={`px-4 py-2 rounded-full text-sm font-medium border-[1.5px] transition ${
                type === d.type
                  ? "bg-primary text-white border-primary"
                  : "border-primary/25 bg-white/70 text-foreground hover:bg-secondary"
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search notes, dates, counts"
            data-testid="input-search"
            className="w-full rounded-full border-[1.5px] border-primary/20 bg-white/80 pl-10 pr-4 py-2 text-sm outline-none focus:border-primary"
          />
        </div>
        <div className="flex gap-2 items-center font-mono text-xs">
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            data-testid="input-from"
            className="rounded-full border-[1.5px] border-primary/20 bg-white/80 px-3 py-2"
          />
          <span className="text-muted-foreground">to</span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            data-testid="input-to"
            className="rounded-full border-[1.5px] border-primary/20 bg-white/80 px-3 py-2"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="graphic-card rounded-[2rem] p-10 text-center">
          <p className="foundry-heading text-2xl font-bold text-foreground">
            Could not load entries.
          </p>
          <button
            onClick={() => refetch()}
            className="mt-4 rounded-full bg-primary text-white px-5 py-2 text-sm font-semibold"
            data-testid="button-retry"
          >
            Try again
          </button>
        </div>
      ) : !filtered.length ? (
        <div className="graphic-card rounded-[2rem] p-12 text-center">
          <p className="foundry-display text-3xl font-bold text-primary">
            No entries found
          </p>
          <p className="text-muted-foreground mt-2 text-sm">
            {data?.length
              ? "Try adjusting your search or date filters."
              : "Log a daily recitation on the tracker to see it here."}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          <AnimatePresence initial={true}>
            {filtered.map((e, i) => {
              const m = dhikrMeta(e.type);
              return (
                <motion.li
                  key={e.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: { delay: Math.min(i, 12) * 0.03 },
                  }}
                  exit={{ opacity: 0, x: -30 }}
                  className="graphic-card rounded-2xl p-4 md:px-6 flex items-center gap-4 group"
                  data-testid={`row-entry-${e.id}`}
                >
                  <span
                    className="w-1.5 self-stretch rounded-full"
                    style={{ background: m.tone }}
                  />
                  <div className="w-24 shrink-0 hidden sm:block">
                    <div className="foundry-display text-3xl font-bold text-primary leading-none">
                      {e.entryDate.slice(8)}
                    </div>
                    <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mt-0.5">
                      {new Date(e.entryDate + "T00:00:00").toLocaleDateString(
                        "en-GB",
                        { month: "short", year: "numeric" },
                      )}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-foreground font-semibold">
                      {m.label}
                    </div>
                    <div className="text-xs text-muted-foreground truncate sm:hidden">
                      {prettyDate(e.entryDate)}
                    </div>
                    {e.note && (
                      <div className="text-sm text-muted-foreground truncate">
                        {e.note}
                      </div>
                    )}
                  </div>
                  <div
                    className="font-mono text-xl font-semibold text-primary"
                    data-testid={`text-count-${e.id}`}
                  >
                    {fmt(e.count)}
                  </div>
                  <div className="flex gap-1 md:opacity-0 group-hover:opacity-100 transition">
                    <button
                      onClick={() => setEditing(e)}
                      className="p-2 rounded-full hover:bg-secondary text-primary"
                      data-testid={`button-edit-${e.id}`}
                      aria-label="Edit"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleting(e)}
                      className="p-2 rounded-full hover:bg-destructive/10 text-destructive"
                      data-testid={`button-delete-${e.id}`}
                      aria-label="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      <EditDialog entry={editing} onClose={() => setEditing(null)} />
      <AlertDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
      >
        <AlertDialogContent className="rounded-[2rem] bg-card border-[1.5px] border-primary/25">
          <AlertDialogHeader>
            <AlertDialogTitle className="foundry-heading text-2xl font-bold text-foreground">
              Delete this entry?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleting &&
                `${fmt(deleting.count)} ${dhikrMeta(deleting.type).label} on ${prettyDate(deleting.entryDate)} will be removed from your totals.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              className="rounded-full"
              data-testid="button-cancel-delete"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(ev) => {
                ev.preventDefault();
                confirmDelete();
              }}
              className="rounded-full bg-destructive text-white"
              data-testid="button-confirm-delete"
            >
              {del.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
