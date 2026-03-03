import type { Knex } from "knex";

export const createSqliteKnexConfig = (): Knex.Config => {
  throw new Error("SQLite driver is not implemented yet in this MVP.");
};

