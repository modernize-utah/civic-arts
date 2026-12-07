"use server";

import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import {
  checkMapping,
  FIELDS,
  FILE_PROBLEM_TEXT,
  MAPPING_PROBLEM_TEXT,
  mapRows,
  readContactFile,
  type FieldKey,
  type Mapping,
} from "@/lib/imports/csv";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FIELD_KEYS = new Set<string>(FIELDS.map((f) => f.key));

// What the upload form shows after a refusal. Contact data never goes in the address bar.
export type UploadState = {
  problem?: string;
  earlier?: { id: string; at: string; by: string | null };
};

const DB_PROBLEM: Record<string, string> = {
  empty_file: FILE_PROBLEM_TEXT.empty,
  too_many_rows: FILE_PROBLEM_TEXT["too-many-rows"],
  invalid_org: "Not imported. Choose an active organization.",
  invalid_rows: "Not imported. The rows could not be read. Check the file and try again.",
  "not-allowed": "Not imported. Only administrators can import contacts.",
};

// Steps 1 to 3: every check from the upload screen runs again here, then the database checks each row.
export async function previewImport(_prev: UploadState, formData: FormData): Promise<UploadState> {
  const org = String(formData.get("organization_id") ?? "");
  const file = formData.get("file");
  if (!UUID.test(org)) return { problem: DB_PROBLEM.invalid_org };
  if (!(file instanceof File) || file.size === 0) return { problem: FILE_PROBLEM_TEXT.empty };

  const bytes = Buffer.from(await file.arrayBuffer());
  const read = readContactFile(file.name, file.type, file.size, bytes.toString("utf8"));
  if (!read.ok) {
    const cols = read.columns?.length ? ` Columns: ${read.columns.join(", ")}.` : "";
    return { problem: FILE_PROBLEM_TEXT[read.problem] + cols };
  }

  const mapping: Mapping = read.headings.map((_, i) => {
    const v = String(formData.get(`map_${i}`) ?? "");
    return FIELD_KEYS.has(v) ? (v as FieldKey) : "";
  });
  const mp = checkMapping(mapping);
  if (mp) return { problem: MAPPING_PROBLEM_TEXT[mp] };

  // The fingerprint is of the file's content, not its name (criterion 2).
  const hash = createHash("sha256").update(bytes).digest("hex");
  const rows = mapRows(read.body, read.rowNumbers, mapping);

  const db = await createClient();
  const { data, error } = await db.rpc("preview_contact_import", {
    p_org: org,
    p_file_name: file.name,
    p_file_hash: hash,
    p_rows: rows,
  });
  if (error) {
    const key = Object.keys(DB_PROBLEM).find((k) => error.message?.includes(k)) ?? errorCode(error);
    return { problem: DB_PROBLEM[key] ?? "Not imported. Something went wrong. Please try again." };
  }
  const r = data as { result: string; batch_id: string; earlier_at?: string; earlier_by?: string | null };
  if (r.result === "duplicate") {
    return {
      problem: "Not imported. This file was already imported into this organization.",
      earlier: { id: r.batch_id, at: r.earlier_at ?? "", by: r.earlier_by ?? null },
    };
  }
  redirect(`/imports/${r.batch_id}${r.result === "reopened" ? "?msg=import-reopened" : ""}`);
}

// Step 4: all ready rows, or none.
export async function commitImport(formData: FormData) {
  const id = String(formData.get("batch_id") ?? "");
  if (!UUID.test(id)) redirect("/imports");
  const db = await createClient();
  const { data, error } = await db.rpc("commit_contact_import", { p_batch: id });
  if (error) {
    redirect(`/imports/${id}?msg=${/not_previewed/.test(error.message) ? "import-not-open" : errorCode(error)}`);
  }
  redirect(`/imports/${id}?msg=${(data as { result: string }).result === "committed" ? "import-committed" : "import-failed"}`);
}

export async function cancelImport(formData: FormData) {
  const id = String(formData.get("batch_id") ?? "");
  if (!UUID.test(id)) redirect("/imports");
  const db = await createClient();
  const { error } = await db.rpc("cancel_contact_import", { p_batch: id });
  if (error) {
    redirect(`/imports/${id}?msg=${/not_previewed/.test(error.message) ? "import-not-open" : errorCode(error)}`);
  }
  redirect(`/imports/${id}?msg=import-cancelled`);
}
