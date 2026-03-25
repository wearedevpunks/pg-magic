import {
  pgTable,
  bigserial,
  text,
  integer,
  smallint,
  customType,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer }>({
  dataType() {
    return "bytea";
  },
});

export const videoFrames = pgTable(
  "video_frames",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    sessionId: text("session_id").notNull(),
    fromId: text("from_id").notNull(),
    toId: text("to_id").notNull(),
    seq: integer("seq").notNull(),
    width: smallint("width").notNull(),
    height: smallint("height").notNull(),
    jpeg: bytea("jpeg").notNull(),
    insertedAt: timestamp("inserted_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("idx_vf_lookup").on(t.toId, t.sessionId, t.seq)],
);

export const audioFrames = pgTable(
  "audio_frames",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    sessionId: text("session_id").notNull(),
    fromId: text("from_id").notNull(),
    toId: text("to_id").notNull(),
    seq: integer("seq").notNull(),
    sampleRate: integer("sample_rate").notNull(),
    samples: bytea("samples").notNull(),
    insertedAt: timestamp("inserted_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("idx_af_lookup").on(t.toId, t.sessionId, t.seq)],
);

export const presence = pgTable("presence", {
  userId: text("user_id").primaryKey(),
  displayName: text("display_name").notNull(),
  lastSeen: timestamp("last_seen", { withTimezone: true })
    .defaultNow()
    .notNull(),
  connectedAt: timestamp("connected_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
