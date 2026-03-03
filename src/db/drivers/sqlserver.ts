import type { Knex } from "knex";

export interface SqlServerDatabaseConfig {
  type: "sqlserver";
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  encrypt?: boolean;
  trustServerCertificate?: boolean;
}

export interface TableSummary {
  schema: string;
  table: string;
  rowCount: number;
}

export interface TableDescription {
  schema: string;
  table: string;
  columns: Array<{
    name: string;
    dataType: string;
    isNullable: boolean;
    maxLength: number | null;
  }>;
  foreignKeys: Array<{
    column: string;
    referencesSchema: string;
    referencesTable: string;
    referencesColumn: string;
  }>;
  sampleRows: Record<string, unknown>[];
}

const assertValidIdentifier = (value: string, kind: "schema" | "table"): string => {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Invalid ${kind} identifier.`);
  }
  if (value.length > 128) {
    throw new Error(`Invalid ${kind} identifier length.`);
  }
  if (/[\u0000-\u001F]/.test(value)) {
    throw new Error(`Invalid ${kind} identifier characters.`);
  }
  return value;
};

const quoteIdentifier = (value: string): string => `[${value.replace(/]/g, "]]")}]`;

const normalizeRows = (rawResult: any): Record<string, unknown>[] => {
  if (Array.isArray(rawResult)) {
    return rawResult as Record<string, unknown>[];
  }
  if (Array.isArray(rawResult?.recordset)) {
    return rawResult.recordset as Record<string, unknown>[];
  }
  if (Array.isArray(rawResult?.[0])) {
    return rawResult[0] as Record<string, unknown>[];
  }
  return [];
};

export const createSqlServerKnexConfig = (
  config: SqlServerDatabaseConfig,
  pool: Knex.PoolConfig
): Knex.Config => ({
  client: "mssql",
  connection: {
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    options: {
      encrypt: config.encrypt ?? false,
      trustServerCertificate: config.trustServerCertificate ?? true,
    },
  },
  pool,
});

export const listSqlServerTables = async (db: Knex): Promise<TableSummary[]> => {
  const query = `
    SELECT
      s.name AS [schema],
      t.name AS [table],
      COALESCE(SUM(p.rows), 0) AS [row_count]
    FROM sys.tables t
    JOIN sys.schemas s ON s.schema_id = t.schema_id
    LEFT JOIN sys.partitions p ON p.object_id = t.object_id AND p.index_id IN (0, 1)
    GROUP BY s.name, t.name
    ORDER BY s.name, t.name;
  `;

  const rows = normalizeRows(await db.raw(query));
  return rows.map((row) => ({
    schema: String(row.schema),
    table: String(row.table),
    rowCount: Number(row.row_count ?? row.rowCount ?? row.rowcount) || 0,
  }));
};

export const describeSqlServerTable = async (
  db: Knex,
  schema: string,
  table: string,
  sampleLimit: number
): Promise<TableDescription> => {
  const safeSchema = assertValidIdentifier(schema, "schema");
  const safeTable = assertValidIdentifier(table, "table");
  const quotedSchema = quoteIdentifier(safeSchema);
  const quotedTable = quoteIdentifier(safeTable);

  const columnsQuery = `
    SELECT
      c.COLUMN_NAME AS name,
      c.DATA_TYPE AS dataType,
      c.IS_NULLABLE AS isNullable,
      c.CHARACTER_MAXIMUM_LENGTH AS maxLength
    FROM INFORMATION_SCHEMA.COLUMNS c
    WHERE c.TABLE_SCHEMA = ? AND c.TABLE_NAME = ?
    ORDER BY c.ORDINAL_POSITION;
  `;

  const fkQuery = `
    SELECT
      pc.name AS [column],
      sch2.name AS referencesSchema,
      rt.name AS referencesTable,
      rc.name AS referencesColumn
    FROM sys.foreign_key_columns fkc
    JOIN sys.tables pt ON pt.object_id = fkc.parent_object_id
    JOIN sys.schemas sch ON sch.schema_id = pt.schema_id
    JOIN sys.columns pc ON pc.object_id = fkc.parent_object_id AND pc.column_id = fkc.parent_column_id
    JOIN sys.tables rt ON rt.object_id = fkc.referenced_object_id
    JOIN sys.schemas sch2 ON sch2.schema_id = rt.schema_id
    JOIN sys.columns rc ON rc.object_id = fkc.referenced_object_id AND rc.column_id = fkc.referenced_column_id
    WHERE sch.name = ? AND pt.name = ?;
  `;

  const sampleQuery = `SELECT TOP (${Math.max(1, sampleLimit)}) * FROM ${quotedSchema}.${quotedTable};`;

  const [columnsRaw, foreignKeysRaw, sampleRaw] = await Promise.all([
    db.raw(columnsQuery, [safeSchema, safeTable]),
    db.raw(fkQuery, [safeSchema, safeTable]),
    db.raw(sampleQuery),
  ]);

  const columns = normalizeRows(columnsRaw).map((row) => ({
    name: String(row.name),
    dataType: String(row.dataType),
    isNullable: String(row.isNullable).toUpperCase() === "YES",
    maxLength:
      row.maxLength === null || row.maxLength === undefined
        ? null
        : Number(row.maxLength),
  }));

  const foreignKeys = normalizeRows(foreignKeysRaw).map((row) => ({
    column: String(row.column),
    referencesSchema: String(row.referencesSchema),
    referencesTable: String(row.referencesTable),
    referencesColumn: String(row.referencesColumn),
  }));

  const sampleRows = normalizeRows(sampleRaw);

  return {
    schema: safeSchema,
    table: safeTable,
    columns,
    foreignKeys,
    sampleRows,
  };
};

export const runSqlServerQuery = async (
  db: Knex,
  sql: string,
  maxRows: number
): Promise<{ rows: Record<string, unknown>[]; rowCount: number; truncated: boolean }> => {
  const rows = normalizeRows(await db.raw(sql));
  const clipped = rows.slice(0, maxRows);
  return {
    rows: clipped,
    rowCount: rows.length,
    truncated: rows.length > maxRows,
  };
};
