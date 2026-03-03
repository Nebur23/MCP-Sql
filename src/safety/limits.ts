const toNumber = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const limits = {
  readOnlyMode: String(process.env.READ_ONLY_MODE || "true").toLowerCase() === "true",
  queryTimeoutMs: toNumber(process.env.QUERY_TIMEOUT_MS, 20000),
  maxRows: toNumber(process.env.MAX_ROWS, 500),
  schemaMaxTables: toNumber(process.env.SCHEMA_MAX_TABLES, 15),
  describeSampleRows: toNumber(process.env.DESCRIBE_SAMPLE_ROWS, 5),
};

