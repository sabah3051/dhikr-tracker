import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const dhikrEntriesTable = pgTable(
  "dhikr_entries",
  {
    id: serial("id").primaryKey(),
    type: text("type").notNull(), // 'salawat' | 'istighfar' | 'tasbih_fatima'
    count: integer("count").notNull(),
    entryDate: text("entry_date").notNull(), // YYYY-MM-DD
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("dhikr_entries_type_idx").on(table.type),
    index("dhikr_entries_entry_date_idx").on(table.entryDate),
  ],
);

export const insertDhikrEntrySchema = createInsertSchema(
  dhikrEntriesTable,
).omit({
  id: true,
  createdAt: true,
});

export type InsertDhikrEntry = z.infer<typeof insertDhikrEntrySchema>;
export type DhikrEntryRow = typeof dhikrEntriesTable.$inferSelect;
