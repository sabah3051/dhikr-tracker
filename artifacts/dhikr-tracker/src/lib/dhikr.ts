import { useQueryClient } from "@tanstack/react-query";
import {
  getGetDhikrSummaryQueryKey,
  getGetDailyHistoryQueryKey,
  getListDhikrEntriesQueryKey,
} from "@workspace/api-client-react";
import type { DhikrType } from "@workspace/api-client-react";

export const DHIKR: {
  type: DhikrType;
  label: string;
  arabic: string;
  gloss: string;
  tone: string;
  glow: string;
}[] = [
  {
    type: "salawat",
    label: "Salawat",
    arabic: "صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ",
    gloss: "Blessings upon the Prophet",
    tone: "#14278F",
    glow: "rgba(20, 39, 143, 0.28)",
  },
  {
    type: "istighfar",
    label: "Istighfar",
    arabic: "اَسْتَغْفِرُاللهَ",
    gloss: "Seeking forgiveness",
    tone: "#2350F5",
    glow: "rgba(35, 80, 245, 0.28)",
  },
  {
    type: "tasbih_fatima",
    label: "Tasbih Fatima",
    arabic:
      "سُبْحَانَ اللّٰهِ وَالْحَمْدُ لِلّٰهِ وَلَا إِلٰهَ إِلَّا اللّٰهُ وَاللّٰهُ أَكْبَرُ",
    gloss: "The rosary of Fatima",
    tone: "#0B8FD8",
    glow: "rgba(11, 143, 216, 0.28)",
  },
];

export const dhikrMeta = (t: DhikrType) => DHIKR.find((d) => d.type === t)!;
export const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const prettyDate = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export function useInvalidateDhikr() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: getGetDhikrSummaryQueryKey() });
    qc.invalidateQueries({ queryKey: getGetDailyHistoryQueryKey() });
    qc.invalidateQueries({ queryKey: getListDhikrEntriesQueryKey() });
  };
}
