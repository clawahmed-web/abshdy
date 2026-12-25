const DIALECTS = new Set(["postgresql", "mysql", "sqlite"]);
const MAX_PLAN_LENGTH = 32_000;
const MAX_ERROR_LENGTH = 16_000;

function invalid(reason) {
  return { ok: false, reason };
}

export function reviewExecutionPlan(source, dialect) {
  const plan = typeof source === "string" ? source.trim() : "";
  if (!DIALECTS.has(dialect)) return invalid("invalid_dialect");
  if (!plan) return invalid("empty_input");
  if (plan.length > MAX_PLAN_LENGTH) return invalid("input_too_long");

  const codes = new Set();
  if (dialect === "postgresql") {
    if (/\bSeq Scan on\b/i.test(plan)) codes.add("plan_pg_seq_scan");
    if (/\bIndex(?: Only)? Scan\b/i.test(plan)) codes.add("plan_pg_index_scan");
    if (/\bSort Method:\s*external\b/i.test(plan)) codes.add("plan_pg_disk_sort");
    if (/\bactual time=/i.test(plan)) codes.add("plan_actual_metrics");
    if (/\bcost=[^\r\n]*\brows=/i.test(plan)) codes.add("plan_estimated_metrics");
  } else if (dialect === "mysql") {
    if (/\btype\s*[:=]\s*ALL\b|"access_type"\s*:\s*"ALL"/i.test(plan)) codes.add("plan_mysql_full_scan");
    if (/\bUsing temporary\b|"using_temporary_table"\s*:\s*true/i.test(plan)) codes.add("plan_mysql_temp_table");
    if (/\bUsing filesort\b|"using_filesort"\s*:\s*true/i.test(plan)) codes.add("plan_mysql_filesort");
    if (/\bkey\s*[:=]\s*(?!null\b|NULL\b)[\w.$`-]+/i.test(plan)) codes.add("plan_mysql_index");
    if (/\brows\s+examined\b/i.test(plan)) codes.add("plan_actual_metrics");
  } else {
    if (/\bSCAN(?:\s+TABLE)?\s+[\w"`[\]]+/i.test(plan)) codes.add("plan_sqlite_scan");
    if (/\bSEARCH(?:\s+TABLE)?\s+[\w"`[\]]+\s+USING\s+(?:COVERING\s+)?INDEX\b/i.test(plan)) codes.add("plan_sqlite_index_search");
    if (/\bUSE TEMP B-TREE\b/i.test(plan)) codes.add("plan_sqlite_temp_btree");
  }
  if (!codes.size) codes.add("plan_unrecognized");
  return { ok: true, dialect, codes: [...codes], caveat: "plan_offline_caveat" };
}

const POSTGRES_ERRORS = [
  [/\b23505\b/, "error_unique"], [/\b23503\b/, "error_foreign_key"],
  [/\b42P01\b/, "error_missing_table"], [/\b42703\b/, "error_missing_column"],
  [/\b42601\b/, "error_syntax"], [/\b57014\b/, "error_cancelled"],
  [/\b40P01\b/, "error_deadlock"], [/\b40001\b/, "error_serialization"],
  [/\b28P01\b/, "error_authentication"], [/\b08(?:001|006)\b/, "error_connection"]
];
const MYSQL_ERRORS = [
  [/\b(?:ER_DUP_ENTRY|ERROR\s+1062|1062\s*\(23000\))\b/i, "error_unique"],
  [/\b(?:1451|1452)\b/, "error_foreign_key"], [/\b(?:ERROR\s+)?1146\b/i, "error_missing_table"],
  [/\b(?:ERROR\s+)?1054\b/i, "error_missing_column"], [/\b(?:ERROR\s+)?1064\b/i, "error_syntax"],
  [/\b(?:ERROR\s+)?1213\b/i, "error_deadlock"], [/\b(?:ERROR\s+)?1205\b/i, "error_lock_timeout"],
  [/\b(?:ERROR\s+)?1045\b/i, "error_authentication"], [/\b(?:ERROR\s+)?(?:2002|2003|2006)\b/i, "error_connection"]
];

export function diagnoseDatabaseError(source, dialect) {
  const message = typeof source === "string" ? source.trim() : "";
  if (!DIALECTS.has(dialect)) return invalid("invalid_dialect");
  if (!message) return invalid("empty_input");
  if (message.length > MAX_ERROR_LENGTH) return invalid("input_too_long");

  let code = "error_unknown";
  if (dialect === "postgresql") code = POSTGRES_ERRORS.find(([pattern]) => pattern.test(message))?.[1] || code;
  if (dialect === "mysql") code = MYSQL_ERRORS.find(([pattern]) => pattern.test(message))?.[1] || code;
  if (dialect === "sqlite") {
    const rules = [
      [/\bunique constraint failed\b/i, "error_unique"],
      [/\bforeign key constraint failed\b/i, "error_foreign_key"],
      [/\bno such table\b/i, "error_missing_table"], [/\bno such column\b/i, "error_missing_column"],
      [/\bsyntax error\b/i, "error_syntax"], [/\b(?:database is locked|database is busy)\b/i, "error_lock_timeout"],
      [/\b(?:not authorized|authorization denied)\b/i, "error_authentication"],
      [/\b(?:unable to open database file|disk I\/O error)\b/i, "error_connection"]
    ];
    code = rules.find(([pattern]) => pattern.test(message))?.[1] || code;
  }
  return { ok: true, dialect, code, followUp: "error_offline_followup" };
}
