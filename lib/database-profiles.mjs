const PORTS = Object.freeze({ postgresql: 5432, mysql: 3306 });

export function validateDatabaseProfile(input) {
  const name = String(input?.name || "").trim().replace(/\s+/g, " ");
  const engine = String(input?.engine || "");
  const database = String(input?.database || "").trim();
  const username = String(input?.username || "").trim();
  const password = String(input?.password || "");
  const host = String(input?.host || "127.0.0.1").trim().toLowerCase();
  const port = input?.port === undefined || input?.port === null || input?.port === "" ? PORTS[engine] : Number(input.port);
  if (!name || name.length > 60) return { error: "Profile name must be 1–60 characters." };
  if (!Object.hasOwn(PORTS, engine)) return { error: "Choose PostgreSQL or MySQL." };
  if (!database || database.length > 128 || /[\r\n\0]/.test(database)) return { error: "Database name must be 1–128 characters." };
  if (!username || username.length > 128 || /[\r\n\0]/.test(username)) return { error: "Database username must be 1–128 characters." };
  if (password.length < 1 || password.length > 512) return { error: "Database password must be 1–512 characters." };
  if (!new Set(["127.0.0.1", "::1"]).has(host)) return { error: "Only a loopback database host is allowed." };
  if (!Number.isInteger(port) || port < 1 || port > 65535) return { error: "Database port must be between 1 and 65,535." };
  if (input.accessMode !== undefined && input.accessMode !== "read-only") return { error: "Only read-only database profiles are allowed." };
  return { profile: { name, engine, host, port, database, username, accessMode: "read-only", password } };
}

export function publicDatabaseProfile(profile) {
  return {
    id: profile.id, name: profile.name, engine: profile.engine, host: profile.host,
    port: profile.port, database: profile.database, username: profile.username,
    accessMode: "read-only", hasCredential: Boolean(profile.credential), createdAt: profile.createdAt
  };
}
