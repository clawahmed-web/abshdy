import assert from "node:assert/strict";
import { test } from "node:test";
import { reviewSql } from "../lib/sql-review.mjs";

test("builds a non-executed PostgreSQL EXPLAIN template for one SELECT", () => {
  const result = reviewSql("SELECT id FROM orders WHERE created_at > now()", "postgresql");
  assert.equal(result.eligibleForExplain, true);
  assert.match(result.explainSql, /^EXPLAIN \(COSTS, VERBOSE, FORMAT TEXT\)\nSELECT id FROM orders/);
  assert.equal(result.warnings.length, 3);
});

test("uses the selected MySQL and SQLite EXPLAIN forms", () => {
  assert.match(reviewSql("SELECT 1", "mysql").explainSql, /^EXPLAIN FORMAT=TRADITIONAL/);
  assert.match(reviewSql("SELECT 1", "sqlite").explainSql, /^EXPLAIN QUERY PLAN/);
});

test("rejects empty input, unknown dialects, and oversized SQL", () => {
  assert.equal(reviewSql("", "postgresql").eligibleForExplain, false);
  assert.match(reviewSql("SELECT 1", "oracle").reason, /Choose PostgreSQL/);
  assert.match(reviewSql("SELECT " + "x".repeat(20000), "sqlite").reason, /20,000/);
});

test("rejects writes, DDL, and non-SELECT statements", () => {
  for (const sql of ["UPDATE accounts SET enabled = 0", "DROP TABLE users", "DELETE FROM logs", "WITH x AS (SELECT 1) SELECT * FROM x"]) {
    assert.equal(reviewSql(sql, "postgresql").eligibleForExplain, false, sql);
  }
});

test("rejects SELECT INTO and locking reads", () => {
  assert.match(reviewSql("SELECT * INTO backup FROM users", "postgresql").reason, /SELECT INTO/);
  assert.match(reviewSql("SELECT * FROM users FOR SHARE", "postgresql").reason, /Locking SELECT/);
});

test("rejects multiple statements and internal statement separators", () => {
  assert.match(reviewSql("SELECT 1; DROP TABLE users", "sqlite").reason, /one SQL statement/);
  assert.match(reviewSql("SELECT 1; SELECT 2", "sqlite").reason, /one SQL statement/);
});

test("does not mistake semicolons and keywords inside quoted values for SQL commands", () => {
  const result = reviewSql("SELECT 'DELETE; UPDATE users' AS note;", "mysql");
  assert.equal(result.eligibleForExplain, true);
  assert.equal(result.explainSql, "EXPLAIN FORMAT=TRADITIONAL\nSELECT 'DELETE; UPDATE users' AS note");
});

test("ignores line and block comments when checking statement boundaries", () => {
  const result = reviewSql("/* DELETE; DROP TABLE x */ SELECT 1 -- UPDATE x\n;", "sqlite");
  assert.equal(result.eligibleForExplain, true);
  assert.match(result.explainSql, /^EXPLAIN QUERY PLAN\n/);
});

test("rejects unclosed comments and quoted values", () => {
  assert.match(reviewSql("SELECT 1 /* open", "sqlite").reason, /unterminated block comment/);
  assert.match(reviewSql("SELECT 'open", "sqlite").reason, /unterminated quoted/);
});

test("warns that static checks cannot prove UDF safety or query correctness", () => {
  const result = reviewSql("SELECT custom_side_effect()", "postgresql");
  assert.equal(result.eligibleForExplain, true);
  assert.match(result.warnings.join(" "), /cannot prove safety/);
  assert.match(result.warnings.join(" "), /connect to a database/);
});
