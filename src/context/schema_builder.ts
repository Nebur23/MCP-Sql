import { connectionManager } from "../db/connection";
import { describeSqlServerTable, listSqlServerTables } from "../db/drivers/sqlserver";
import { limits } from "../safety/limits";

const inferPurpose = (tableName: string): string => {
  const lower = tableName.toLowerCase();
  if (lower.includes("user")) return "Likely stores user identities or profiles.";
  if (lower.includes("order")) return "Likely stores customer purchase transactions.";
  if (lower.includes("product")) return "Likely stores product catalog data.";
  if (lower.includes("invoice")) return "Likely stores billing records.";
  if (lower.includes("log")) return "Likely stores event/audit logs.";
  return "General business table.";
};

export const buildSchemaContext = async (
  database: string,
  focusQuestion?: string,
  maxTables?: number
): Promise<string> => {
  const db = connectionManager.get(database);
  const tables = await listSqlServerTables(db);
  const tableLimit = Math.max(1, maxTables ?? limits.schemaMaxTables);
  const selected = tables.slice(0, tableLimit);

  const sections: string[] = [];
  sections.push(`# Schema Context for "${database}"`);
  if (focusQuestion) {
    sections.push(`Focus question: ${focusQuestion}`);
  }
  sections.push("");
  sections.push(`Total tables discovered: ${tables.length}`);
  sections.push(`Tables included in this context: ${selected.length}`);
  sections.push("");

  for (const table of selected) {
    const details = await describeSqlServerTable(
      db,
      table.schema,
      table.table,
      Math.min(2, limits.describeSampleRows)
    );
    sections.push(`## ${details.schema}.${details.table}`);
    sections.push(`Purpose hint: ${inferPurpose(details.table)}`);
    sections.push(`Estimated rows: ${table.rowCount}`);
    sections.push("Columns:");
    for (const column of details.columns) {
      sections.push(
        `- ${column.name} (${column.dataType}${column.maxLength ? `:${column.maxLength}` : ""})${
          column.isNullable ? " nullable" : " not null"
        }`
      );
    }
    if (details.foreignKeys.length > 0) {
      sections.push("FK hints:");
      for (const fk of details.foreignKeys) {
        sections.push(
          `- ${fk.column} -> ${fk.referencesSchema}.${fk.referencesTable}.${fk.referencesColumn}`
        );
      }
    }
    sections.push("");
  }

  return sections.join("\n");
};

