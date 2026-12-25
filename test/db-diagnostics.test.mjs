import { test } from "node:test";
import assert from "node:assert/strict";
import { diagnoseDatabaseError, reviewExecutionPlan } from "../web/db-diagnostics.js";

test("explains common PostgreSQL scan, disk sort, and estimated/actual plan markers", () => {
  const result = reviewExecutionPlan([
    "Sort  (cost=0.00..35.50 rows=25 width=8)",
    "  Sort Method: external merge  Disk: 1024kB",
    "  -> Seq Scan on orders  (cost=0.00..35.50 rows=25 width=8) (actual time=0.08..0.90 rows=30 loops=1)"
  ].join("\n"), "postgresql");
  assert.equal(result.ok, true);
  assert.deepEqual(result.codes, ["plan_pg_seq_scan", "plan_pg_disk_sort", "plan_actual_metrics", "plan_estimated_metrics"]);
  assert.equal(result.caveat, "plan_offline_caveat");
});

test("explains common MySQL table scan, temporary table, filesort, and index markers", () => {
  const result = reviewExecutionPlan("type: ALL\nkey: idx_orders_customer\nExtra: Using temporary; Using filesort", "mysql");
  assert.deepEqual(result.codes, ["plan_mysql_full_scan", "plan_mysql_temp_table", "plan_mysql_filesort", "plan_mysql_index"]);
});

test("recognizes SQLite indexed searches and temporary sort structures", () => {
  const result = reviewExecutionPlan("SEARCH TABLE orders USING COVERING INDEX idx_orders_customer (customer_id=?)\nUSE TEMP B-TREE FOR ORDER BY", "sqlite");
  assert.deepEqual(result.codes, ["plan_sqlite_index_search", "plan_sqlite_temp_btree"]);
});

test("returns a restrained note for unrecognized plan formats and rejects invalid input", () => {
  assert.deepEqual(reviewExecutionPlan("opaque custom output", "postgresql").codes, ["plan_unrecognized"]);
  assert.equal(reviewExecutionPlan("", "postgresql").reason, "empty_input");
  assert.equal(reviewExecutionPlan("SELECT 1", "oracle").reason, "invalid_dialect");
  assert.equal(reviewExecutionPlan("x".repeat(32_001), "mysql").reason, "input_too_long");
});

test("classifies common PostgreSQL SQLSTATEs without returning the submitted message", () => {
  const result = diagnoseDatabaseError("ERROR: duplicate key value violates unique constraint users_email_key SQLSTATE 23505", "postgresql");
  assert.equal(result.code, "error_unique");
  assert.equal(JSON.stringify(result).includes("users_email_key"), false);
});

test("classifies MySQL errors and does not echo credentials from an error string", () => {
  assert.equal(diagnoseDatabaseError("ERROR 1213: Deadlock found", "mysql").code, "error_deadlock");
  const auth = diagnoseDatabaseError("ERROR 1045 access denied password='private-test-secret'", "mysql");
  assert.equal(auth.code, "error_authentication");
  assert.equal(JSON.stringify(auth).includes("private-test-secret"), false);
});

test("classifies SQLite constraint, schema, and lock errors", () => {
  assert.equal(diagnoseDatabaseError("UNIQUE constraint failed: users.email", "sqlite").code, "error_unique");
  assert.equal(diagnoseDatabaseError("no such table: orders", "sqlite").code, "error_missing_table");
  assert.equal(diagnoseDatabaseError("database is locked", "sqlite").code, "error_lock_timeout");
});

test("keeps unknown errors general and rejects oversized or empty messages", () => {
  assert.equal(diagnoseDatabaseError("vendor-specific failure", "postgresql").code, "error_unknown");
  assert.equal(diagnoseDatabaseError("", "mysql").reason, "empty_input");
  assert.equal(diagnoseDatabaseError("x".repeat(16_001), "sqlite").reason, "input_too_long");
});
