// Deletes rows and everything that references them, following foreign keys downward. Tests call procedures that
// create rows the factories never saw (answers, photos, sessions), so cleanup removes a test tenant or user whole.
import { createRequire } from "node:module";

const require = createRequire(new URL("../../../../../packages/db/package.json", import.meta.url));
const { Client } = require("pg");

const referencesSql = `
  select child_ns.nspname as schema, child.relname as "table", child_col.attname as "column",
         exists (select 1 from pg_attribute a where a.attrelid = child.oid and a.attname = 'id' and not a.attisdropped) as has_id
  from pg_constraint c
  join pg_class parent on parent.oid = c.confrelid
  join pg_namespace parent_ns on parent_ns.oid = parent.relnamespace
  join pg_class child on child.oid = c.conrelid
  join pg_namespace child_ns on child_ns.oid = child.relnamespace
  join pg_attribute child_col on child_col.attrelid = c.conrelid and child_col.attnum = c.conkey[1]
  join pg_attribute parent_col on parent_col.attrelid = c.confrelid and parent_col.attnum = c.confkey[1]
  where c.contype = 'f' and array_length(c.conkey, 1) = 1 and parent_col.attname = 'id'
    and parent_ns.nspname = $1 and parent.relname = $2`;

const quote = (name) => `"${name.replaceAll('"', '""')}"`;

export async function purge(schema, table, ids) {
  if (!ids.length) return;
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  const references = new Map();
  const referencing = async (s, t) => {
    const key = `${s}.${t}`;
    if (!references.has(key)) references.set(key, (await client.query(referencesSql, [s, t])).rows);
    return references.get(key);
  };
  const remove = async (s, t, rowIds, depth) => {
    if (!rowIds.length || depth > 12) return;
    for (const child of await referencing(s, t)) {
      const target = `${quote(child.schema)}.${quote(child.table)}`;
      if (child.has_id) {
        const self = child.schema === s && child.table === t;
        const { rows } = await client.query(`select id from ${target} where ${quote(child.column)} = any($1)${self ? " and not (id = any($1))" : ""}`, [rowIds]);
        await remove(child.schema, child.table, rows.map((row) => row.id), depth + 1);
      } else {
        await client.query(`delete from ${target} where ${quote(child.column)} = any($1)`, [rowIds]);
      }
    }
    await client.query(`delete from ${quote(s)}.${quote(t)} where id = any($1)`, [rowIds]);
  };
  try {
    await remove(schema, table, ids, 0);
  } finally {
    await client.end();
  }
}
