import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { and, eq, sql } from "drizzle-orm";
// server/private-db.ts
var learningSnapshots = pgTable("learning_snapshots", {
	ownerId: text("owner_id").primaryKey(),
	data: jsonb("data").$type().notNull(),
	revision: integer("revision").notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});
function database(url) {
	const db = drizzle(neon(url));
	const fields = {
		data: learningSnapshots.data,
		revision: learningSnapshots.revision,
		updatedAt: learningSnapshots.updatedAt
	};
	const output = (row) => ({
		...row,
		updatedAt: row.updatedAt.toISOString()
	});
	return {
		async read(owner) {
			const [row] = await db.select(fields).from(learningSnapshots).where(eq(learningSnapshots.ownerId, owner)).limit(1);
			return row ? output(row) : {
				data: {},
				revision: 0,
				updatedAt: null
			};
		},
		async write(owner, base, data) {
			const rows = base === 0 ? await db.insert(learningSnapshots).values({
				ownerId: owner,
				data,
				revision: 1
			}).onConflictDoNothing().returning(fields) : await db.update(learningSnapshots).set({
				data,
				revision: sql`${learningSnapshots.revision}+1`,
				updatedAt: /* @__PURE__ */ new Date()
			}).where(and(eq(learningSnapshots.ownerId, owner), eq(learningSnapshots.revision, base))).returning(fields);
			return rows[0] ? output(rows[0]) : null;
		}
	};
}
export { database };
