import type { Knex } from "knex";

const toNumber = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const buildPoolConfig = (): Knex.PoolConfig => ({
  min: toNumber(process.env.DB_POOL_MIN, 0),
  max: toNumber(process.env.DB_POOL_MAX, 10),
  acquireTimeoutMillis: toNumber(process.env.DB_POOL_ACQUIRE_TIMEOUT_MS, 15000),
  idleTimeoutMillis: toNumber(process.env.DB_POOL_IDLE_TIMEOUT_MS, 10000),
});

