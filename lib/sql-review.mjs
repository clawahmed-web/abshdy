const MAX_SQL_LENGTH = 20000;
const WRITE_KEYWORDS = new Set([
  "INSERT", "UPDATE", "DELETE", "MERGE", "REPLACE", "UPSERT", "CREATE", "ALTER", "DROP",
  "TRUNCATE", "GRANT", "REVOKE", "EXEC", "EXECUTE", "CALL", "COPY", "LOCK", "VACUUM"
]);
const EXPLAIN_PREFIX = {
  postgresql: "EXPLAIN (COSTS, VERBOSE, FORMAT TEXT)",
  mysql: "EXPLAIN FORMAT=TRADITIONAL",
  sqlite: "EXPLAIN QUERY PLAN"
};

function tokenizeSql(sql) {
  const tokens = [];
  let semicolons = 0;
  for (let index = 0; index < sql.length;) {
    const char = sql[index];
    if (/\s/.test(char)) { index += 1; continue; }
    if (char === "-" && sql[index + 1] === "-") {
      index += 2;
      while (index < sql.length && sql[index] !== "\n" && sql[index] !== "\r") index += 1;
      continue;
    }
    if (char === "/" && sql[index + 1] === "*") {
      const close = sql.indexOf("*/", index + 2);
      if (close < 0) return { error: "SQL has an unterminated block comment." };
      index = close + 2;
      continue;
    }
    if (char === "'" || char === '"' || char === "`" || char === "[") {
      const closeChar = char === "[" ? "]" : char;
      let closed = false;
      index += 1;
      while (index < sql.length) {
        if (sql[index] === "\\" && char !== "[") { index += 2; continue; }
        if (sql[index] === closeChar) {
          if (sql[index + 1] === closeChar) { index += 2; continue; }
          index += 1;
          closed = true;
          break;
        }
        index += 1;
      }
      if (!closed) return { error: "SQL has an unterminated quoted value or identifier." };
      tokens.push({ type: "quoted", value: "" });
      continue;
    }
    if (char === ";") semicolons += 1;
    if (/[A-Za-z_]/.test(char)) {
      const start = index++;
      while (index < sql.length && /[A-Za-z0-9_$]/.test(sql[index])) index += 1;
      tokens.push({ type: "word", value: sql.slice(start, index).toUpperCase() });
      continue;
    }
    tokens.push({ type: char === ";" ? "semicolon" : "symbol", value: char });
    index += 1;
  }
  return { tokens, semicolons };
}

function blocked(reason) {
  return { eligibleForExplain: false, reason, explainSql: null };
}

export function reviewSql(source, dialect) {
  const sql = typeof source === "string" ? source.trim() : "";
  if (!sql) return blocked("Enter one SELECT query to review.");
  if (sql.length > MAX_SQL_LENGTH) return blocked("SQL is limited to 20,000 characters.");
  if (!Object.hasOwn(EXPLAIN_PREFIX, dialect)) return blocked("Choose PostgreSQL, MySQL, or SQLite for the EXPLAIN template.");

  const scan = tokenizeSql(sql);
  if (scan.error) return blocked(scan.error);
  const tokens = scan.tokens;
  if (!tokens.length) return blocked("Enter one SELECT query to review.");
  if (scan.semicolons > 1 || (scan.semicolons === 1 && tokens.at(-1)?.type !== "semicolon")) {
    return blocked("Only one SQL statement can be reviewed at a time.");
  }
  if (tokens[0].type !== "word" || tokens[0].value !== "SELECT") {
    return blocked("Only a direct SELECT is eligible. Writes, DDL, CTEs, procedures, and other statements are not analyzed here.");
  }
  const words = tokens.filter(token => token.type === "word").map(token => token.value);
  const writeKeyword = words.find(word => WRITE_KEYWORDS.has(word));
  if (writeKeyword) return blocked("The query contains a write or administrative keyword (" + writeKeyword + "); no EXPLAIN template was created.");
  if (words.includes("INTO")) return blocked("SELECT INTO can write data; this query is not eligible for EXPLAIN.");
  for (let index = 0; index < words.length - 1; index += 1) {
    if (words[index] === "FOR" && ["UPDATE", "SHARE", "KEY", "NO"].includes(words[index + 1])) {
      return blocked("Locking SELECT clauses are not eligible for this read-only review.");
    }
  }

  const statement = sql.replace(/;\s*$/, "");
  return {
    eligibleForExplain: true,
    dialect,
    explainSql: EXPLAIN_PREFIX[dialect] + "\n" + statement,
    warnings: [
      "Static review only: this tool does not parse against a live schema or connect to a database.",
      "The EXPLAIN template is not executed. Review it and run it yourself only on the intended local database.",
      "A SELECT may still be expensive or call a function with side effects; this heuristic cannot prove safety."
    ]
  };
}
