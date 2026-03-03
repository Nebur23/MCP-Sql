const WRITE_KEYWORDS = [
  "insert",
  "update",
  "delete",
  "drop",
  "alter",
  "truncate",
  "create",
  "merge",
  "exec",
  "execute",
];

const startsWithReadableStatement = (sql: string): boolean =>
  /^(select|with)\b/i.test(sql.trim());

export const assertQueryAllowed = (sql: string, readOnlyMode: boolean): void => {
  const normalized = sql.trim().toLowerCase();
  if (!normalized) {
    throw new Error("Query is empty.");
  }

  if (!readOnlyMode) {
    return;
  }

  if (!startsWithReadableStatement(sql)) {
    throw new Error("READ_ONLY_MODE is enabled. Only SELECT/CTE queries are allowed.");
  }

  for (const keyword of WRITE_KEYWORDS) {
    const pattern = new RegExp(`\\b${keyword}\\b`, "i");
    if (pattern.test(normalized)) {
      throw new Error(`Blocked in READ_ONLY_MODE: keyword "${keyword.toUpperCase()}" detected.`);
    }
  }
};

