import { DatabaseSync } from "node:sqlite"
import { filterHistory, type HistoryProvider, type Snapshot } from "./index.js"

/** Store successive snapshots locally. Each database belongs to one route configuration. */
export function openHistory(path: string): HistoryProvider & {
  append(data: Snapshot): void
  prune(before: number): void
  close(): void
} {
  const db = new DatabaseSync(path)
  db.exec(`CREATE TABLE IF NOT EXISTS relay_history (
 kind TEXT, identity TEXT, time INTEGER, evidence INTEGER, record TEXT,
 PRIMARY KEY(kind,identity)
 );
 CREATE INDEX IF NOT EXISTS relay_time ON relay_history(time)`)
  const save = db.prepare(`INSERT INTO relay_history VALUES (?,?,?,?,?)
 ON CONFLICT(kind,identity) DO UPDATE SET evidence=excluded.evidence,record=excluded.record
 WHERE excluded.evidence>relay_history.evidence`)
  const read = db.prepare(
    "SELECT kind, record FROM relay_history WHERE time BETWEEN ? AND ? ORDER BY time",
  )
  return {
    append({ samples, spans }) {
      db.exec("BEGIN")
      try {
        for (const s of samples) {
          save.run(
            "sample",
            JSON.stringify([s.key, s.observedAt]),
            s.observedAt,
            0,
            JSON.stringify(s),
          )
        }

        for (const s of spans) {
          save.run(
            "span",
            JSON.stringify([s.key, s.traceId, s.spanId]),
            s.endedAt,
            s.log?.observedAt ?? -1,
            JSON.stringify(s),
          )
        }

        db.exec("COMMIT")
      } catch (error) {
        db.exec("ROLLBACK")
        throw error
      }
    },
    async query(range) {
      const snapshot: Snapshot = { samples: [], spans: [] }
      for (const row of read.iterate(range.from, range.to)) {
        const record = JSON.parse(String(row.record))
        if (row.kind === "sample") {
          snapshot.samples.push(record)
        } else {
          snapshot.spans.push(record)
        }
      }

      return filterHistory(snapshot, range)
    },
    prune(before) {
      db.prepare("DELETE FROM relay_history WHERE time < ?").run(before)
    },
    close() {
      db.close()
    },
  }
}
