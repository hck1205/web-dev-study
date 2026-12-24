import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { pgTable, text, jsonb, integer, timestamp } from "drizzle-orm/pg-core";
import { and, eq, sql } from "drizzle-orm";
import type { Snapshot } from "../src/common/private-study/keys.ts";
export const learningSnapshots=pgTable("learning_snapshots",{
  ownerId:text("owner_id").primaryKey(),
  data:jsonb("data").$type<Snapshot>().notNull(),
  revision:integer("revision").notNull(),
  updatedAt:timestamp("updated_at",{withTimezone:true}).notNull().defaultNow()
});
export type RecordData={data:Snapshot;revision:number;updatedAt:string|null};
export interface StudyStore {
  read(owner:string):Promise<RecordData>;
  write(owner:string,base:number,data:Snapshot):Promise<RecordData|null>;
}
export function database(url:string):StudyStore {
  const db=drizzle(neon(url));
  const fields={data:learningSnapshots.data,revision:learningSnapshots.revision,updatedAt:learningSnapshots.updatedAt};
  const output=(row:{data:Snapshot;revision:number;updatedAt:Date}):RecordData=>({...row,updatedAt:row.updatedAt.toISOString()});
  return {
    async read(owner){
      const [row]=await db.select(fields).from(learningSnapshots).where(eq(learningSnapshots.ownerId,owner)).limit(1);
      return row?output(row):{data:{},revision:0,updatedAt:null};
    },
    async write(owner,base,data){
      // A revision predicate makes competing devices fail instead of silently overwriting.
      const rows=base===0
        ? await db.insert(learningSnapshots).values({ownerId:owner,data,revision:1}).onConflictDoNothing().returning(fields)
        : await db.update(learningSnapshots).set({data,revision:sql`${learningSnapshots.revision}+1`,updatedAt:new Date()}).where(and(eq(learningSnapshots.ownerId,owner),eq(learningSnapshots.revision,base))).returning(fields);
      return rows[0]?output(rows[0]):null;
    }
  };
}
