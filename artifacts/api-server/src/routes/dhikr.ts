import { Router, type IRouter } from "express";
import { and, desc, eq, gte, lte, type SQL } from "drizzle-orm";
import { db, dhikrEntriesTable } from "@workspace/db";
import {
  CreateDhikrEntryBody,
  DeleteDhikrEntryParams,
  GetDailyHistoryQueryParams,
  ListDhikrEntriesQueryParams,
  UpdateDhikrEntryBody,
  UpdateDhikrEntryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

const DHIKR_GOAL = 100_000;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const DHIKR_CONFIG = [
  { type: "salawat" as const, label: "Salawat" },
  { type: "istighfar" as const, label: "Istighfar" },
  { type: "tasbih_fatima" as const, label: "Tasbih Fatima" },
];

type DhikrType = (typeof DHIKR_CONFIG)[number]["type"];

function formatDateUTC(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDaysUTC(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return formatDateUTC(dt);
}

function serializeEntry(row: typeof dhikrEntriesTable.$inferSelect) {
  return {
    id: row.id,
    type: row.type as DhikrType,
    count: row.count,
    entryDate: row.entryDate,
    note: row.note ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

function computeCurrentStreak(datesSet: Set<string>, todayStr: string): number {
  if (datesSet.size === 0) return 0;
  let cursor = datesSet.has(todayStr) ? todayStr : addDaysUTC(todayStr, -1);
  if (!datesSet.has(cursor)) return 0;

  let streak = 0;
  while (datesSet.has(cursor)) {
    streak += 1;
    cursor = addDaysUTC(cursor, -1);
  }
  return streak;
}

router.get("/dhikr/summary", async (req, res) => {
  try {
    const rows = await db.select().from(dhikrEntriesTable);
    const todayStr = formatDateUTC(new Date());

    const allDates = new Set<string>();
    const totalsByType: Record<DhikrType, number> = {
      salawat: 0,
      istighfar: 0,
      tasbih_fatima: 0,
    };
    const todayByType: Record<DhikrType, number> = {
      salawat: 0,
      istighfar: 0,
      tasbih_fatima: 0,
    };
    const datesByType: Record<DhikrType, Set<string>> = {
      salawat: new Set(),
      istighfar: new Set(),
      tasbih_fatima: new Set(),
    };

    for (const row of rows) {
      const t = row.type as DhikrType;
      if (!(t in totalsByType)) continue;
      totalsByType[t] += row.count;
      datesByType[t].add(row.entryDate);
      allDates.add(row.entryDate);
      if (row.entryDate === todayStr) {
        todayByType[t] += row.count;
      }
    }

    const items = DHIKR_CONFIG.map(({ type, label }) => {
      const total = totalsByType[type];
      const remaining = Math.max(0, DHIKR_GOAL - total);
      const percentComplete = Number(
        Math.min(100, (total / DHIKR_GOAL) * 100).toFixed(2),
      );
      const daysLogged = datesByType[type].size;
      const dailyAverage =
        daysLogged > 0 ? Number((total / daysLogged).toFixed(1)) : 0;

      return {
        type,
        label,
        total,
        goal: DHIKR_GOAL,
        remaining,
        percentComplete,
        todayCount: todayByType[type],
        daysLogged,
        dailyAverage,
      };
    });

    const overallTotal = items.reduce((sum, item) => sum + item.total, 0);
    const overallGoal = DHIKR_GOAL * DHIKR_CONFIG.length;
    const overallPercentComplete = Number(
      Math.min(100, (overallTotal / overallGoal) * 100).toFixed(2),
    );
    const todayTotal = items.reduce((sum, item) => sum + item.todayCount, 0);
    const currentStreak = computeCurrentStreak(allDates, todayStr);

    res.json({
      overallTotal,
      overallGoal,
      overallPercentComplete,
      todayTotal,
      currentStreak,
      totalEntries: rows.length,
      items,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to load dhikr summary");
    res.status(500).json({ error: "Failed to load dhikr summary" });
  }
});

router.get("/dhikr/daily-history", async (req, res) => {
  try {
    const parsed = GetDailyHistoryQueryParams.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid days parameter" });
      return;
    }

    const days = parsed.data.days ?? 14;
    const todayStr = formatDateUTC(new Date());
    const startStr = addDaysUTC(todayStr, -(days - 1));

    const rows = await db
      .select()
      .from(dhikrEntriesTable)
      .where(
        and(
          gte(dhikrEntriesTable.entryDate, startStr),
          lte(dhikrEntriesTable.entryDate, todayStr),
        ),
      );

    const byDate = new Map<
      string,
      { salawat: number; istighfar: number; tasbih_fatima: number }
    >();

    for (let i = 0; i < days; i++) {
      const d = addDaysUTC(startStr, i);
      byDate.set(d, { salawat: 0, istighfar: 0, tasbih_fatima: 0 });
    }

    for (const row of rows) {
      const bucket = byDate.get(row.entryDate);
      if (!bucket) continue;
      if (row.type === "salawat") bucket.salawat += row.count;
      else if (row.type === "istighfar") bucket.istighfar += row.count;
      else if (row.type === "tasbih_fatima") bucket.tasbih_fatima += row.count;
    }

    const points = Array.from(byDate.entries()).map(([date, counts]) => ({
      date,
      salawat: counts.salawat,
      istighfar: counts.istighfar,
      tasbih_fatima: counts.tasbih_fatima,
      total: counts.salawat + counts.istighfar + counts.tasbih_fatima,
    }));

    res.json(points);
  } catch (err) {
    req.log.error({ err }, "Failed to load daily history");
    res.status(500).json({ error: "Failed to load daily history" });
  }
});

router.get("/dhikr/entries", async (req, res) => {
  try {
    const parsed = ListDhikrEntriesQueryParams.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid query parameters" });
      return;
    }

    const { type, from, to, limit } = parsed.data;
    const conditions: SQL[] = [];

    if (type) {
      conditions.push(eq(dhikrEntriesTable.type, type));
    }
    if (from) {
      if (!DATE_REGEX.test(from)) {
        res.status(400).json({ error: "Invalid from date format (YYYY-MM-DD)" });
        return;
      }
      conditions.push(gte(dhikrEntriesTable.entryDate, from));
    }
    if (to) {
      if (!DATE_REGEX.test(to)) {
        res.status(400).json({ error: "Invalid to date format (YYYY-MM-DD)" });
        return;
      }
      conditions.push(lte(dhikrEntriesTable.entryDate, to));
    }

    const baseQuery = db
      .select()
      .from(dhikrEntriesTable)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(
        desc(dhikrEntriesTable.entryDate),
        desc(dhikrEntriesTable.createdAt),
        desc(dhikrEntriesTable.id),
      );

    const rows = limit ? await baseQuery.limit(limit) : await baseQuery;
    res.json(rows.map(serializeEntry));
  } catch (err) {
    req.log.error({ err }, "Failed to list dhikr entries");
    res.status(500).json({ error: "Failed to list dhikr entries" });
  }
});

router.post("/dhikr/entries", async (req, res) => {
  try {
    const parsed = CreateDhikrEntryBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid dhikr entry payload" });
      return;
    }

    const { type, count, entryDate, note } = parsed.data;
    if (!DATE_REGEX.test(entryDate)) {
      res.status(400).json({ error: "entryDate must be in YYYY-MM-DD format" });
      return;
    }

    const [created] = await db
      .insert(dhikrEntriesTable)
      .values({
        type,
        count,
        entryDate,
        note: note?.trim() ? note.trim() : null,
      })
      .returning();

    res.status(201).json(serializeEntry(created));
  } catch (err) {
    req.log.error({ err }, "Failed to create dhikr entry");
    res.status(500).json({ error: "Failed to create dhikr entry" });
  }
});

router.patch("/dhikr/entries/:id", async (req, res) => {
  try {
    const paramsParsed = UpdateDhikrEntryParams.safeParse(req.params);
    if (!paramsParsed.success) {
      res.status(400).json({ error: "Invalid entry id" });
      return;
    }

    const bodyParsed = UpdateDhikrEntryBody.safeParse(req.body);
    if (!bodyParsed.success) {
      res.status(400).json({ error: "Invalid update payload" });
      return;
    }

    const updates: Partial<typeof dhikrEntriesTable.$inferInsert> = {};
    if (bodyParsed.data.count !== undefined) {
      updates.count = bodyParsed.data.count;
    }
    if (bodyParsed.data.entryDate !== undefined) {
      if (!DATE_REGEX.test(bodyParsed.data.entryDate)) {
        res
          .status(400)
          .json({ error: "entryDate must be in YYYY-MM-DD format" });
        return;
      }
      updates.entryDate = bodyParsed.data.entryDate;
    }
    if (bodyParsed.data.note !== undefined) {
      updates.note = bodyParsed.data.note?.trim()
        ? bodyParsed.data.note.trim()
        : null;
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ error: "No fields provided to update" });
      return;
    }

    const [updated] = await db
      .update(dhikrEntriesTable)
      .set(updates)
      .where(eq(dhikrEntriesTable.id, paramsParsed.data.id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Entry not found" });
      return;
    }

    res.json(serializeEntry(updated));
  } catch (err) {
    req.log.error({ err }, "Failed to update dhikr entry");
    res.status(500).json({ error: "Failed to update dhikr entry" });
  }
});

router.delete("/dhikr/entries/:id", async (req, res) => {
  try {
    const paramsParsed = DeleteDhikrEntryParams.safeParse(req.params);
    if (!paramsParsed.success) {
      res.status(400).json({ error: "Invalid entry id" });
      return;
    }

    const [deleted] = await db
      .delete(dhikrEntriesTable)
      .where(eq(dhikrEntriesTable.id, paramsParsed.data.id))
      .returning();

    if (!deleted) {
      res.status(404).json({ error: "Entry not found" });
      return;
    }

    res.json({ deleted: true, id: deleted.id });
  } catch (err) {
    req.log.error({ err }, "Failed to delete dhikr entry");
    res.status(500).json({ error: "Failed to delete dhikr entry" });
  }
});

export default router;
