import type { Knex } from "knex";

export const createPostgresKnexConfig = (): Knex.Config => {
  throw new Error("Postgres driver is not implemented yet in this MVP.");
};

