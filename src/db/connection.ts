import { readFileSync } from "node:fs";
import path from "node:path";
import knex, { type Knex } from "knex";
import { buildPoolConfig } from "./pool";
import {
  createSqlServerKnexConfig,
  type SqlServerDatabaseConfig,
} from "./drivers/sqlserver";

type SupportedDatabaseType = "sqlserver" | "postgres" | "mysql" | "sqlite";

export interface DatabaseRegistryEntry {
  name: string;
  type: SupportedDatabaseType;
  host?: string;
  port?: number | string;
  user?: string;
  password?: string;
  database?: string;
  filename?: string;
  encrypt?: boolean | string;
  trustServerCertificate?: boolean | string;
}

interface RegistryFile {
  databases: DatabaseRegistryEntry[];
}

class ConnectionManager {
  private static instance: ConnectionManager | null = null;
  private readonly clients = new Map<string, Knex>();
  private readonly configs = new Map<string, DatabaseRegistryEntry>();
  private loaded = false;

  static getInstance(): ConnectionManager {
    if (!ConnectionManager.instance) {
      ConnectionManager.instance = new ConnectionManager();
    }
    return ConnectionManager.instance;
  }

  private loadRegistry(): void {
    if (this.loaded) {
      return;
    }

    const registryPath = path.resolve(process.cwd(), "config", "databases.json");
    const raw = readFileSync(registryPath, "utf8");
    const parsed = JSON.parse(raw) as RegistryFile;

    for (const entry of parsed.databases || []) {
      this.configs.set(entry.name, this.resolveEnvPlaceholders(entry));
    }

    this.loaded = true;
  }

  private resolveEnvValue(value: unknown): unknown {
    if (typeof value !== "string") {
      return value;
    }

    const envPattern = /^\$\{([A-Z0-9_]+)\}$/i;
    const match = value.match(envPattern);
    if (!match) {
      return value;
    }

    const envName = match[1];
    const resolved = process.env[envName];
    if (resolved === undefined) {
      throw new Error(`Missing environment variable: ${envName}`);
    }
    return resolved;
  }

  private resolveEnvPlaceholders(entry: DatabaseRegistryEntry): DatabaseRegistryEntry {
    const resolved: DatabaseRegistryEntry = {
      ...entry,
      host: this.resolveEnvValue(entry.host) as string | undefined,
      port: this.resolveEnvValue(entry.port) as number | string | undefined,
      user: this.resolveEnvValue(entry.user) as string | undefined,
      password: this.resolveEnvValue(entry.password) as string | undefined,
      database: this.resolveEnvValue(entry.database) as string | undefined,
      filename: this.resolveEnvValue(entry.filename) as string | undefined,
      encrypt: this.resolveEnvValue(entry.encrypt) as boolean | string | undefined,
      trustServerCertificate: this.resolveEnvValue(
        entry.trustServerCertificate
      ) as boolean | string | undefined,
    };

    if (typeof resolved.port === "string") {
      const parsedPort = Number(resolved.port);
      if (!Number.isFinite(parsedPort)) {
        throw new Error(`Invalid port value for database "${entry.name}"`);
      }
      resolved.port = parsedPort;
    }

    if (typeof resolved.encrypt === "string") {
      resolved.encrypt = resolved.encrypt.toLowerCase() === "true";
    }

    if (typeof resolved.trustServerCertificate === "string") {
      resolved.trustServerCertificate =
        resolved.trustServerCertificate.toLowerCase() === "true";
    }

    return resolved;
  }

  listDatabases(): Array<{ name: string; type: SupportedDatabaseType }> {
    this.loadRegistry();
    return [...this.configs.values()].map((config) => ({
      name: config.name,
      type: config.type,
    }));
  }

  getConfig(name: string): DatabaseRegistryEntry {
    this.loadRegistry();
    const config = this.configs.get(name);
    if (!config) {
      throw new Error(`Unknown database connection: ${name}`);
    }
    return config;
  }

  get(name: string): Knex {
    this.loadRegistry();

    const existing = this.clients.get(name);
    if (existing) {
      return existing;
    }

    const config = this.getConfig(name); // get the config DatabaseRegistryEntry, which will throw if the name is invalid
    const pool = buildPoolConfig();
    let client: Knex;

    switch (config.type) {
      case "sqlserver": {
        if (!config.host || !config.port || !config.user || !config.password || !config.database) {
          throw new Error(`Invalid SQL Server config for connection: ${name}`);
        }
        const knexConfig = createSqlServerKnexConfig(
          {
            type: "sqlserver",
            host: config.host,
            port: config.port,
            user: config.user,
            password: config.password,
            database: config.database,
            encrypt: config.encrypt,
            trustServerCertificate: config.trustServerCertificate,
          } as SqlServerDatabaseConfig,
          pool
        );
        client = knex(knexConfig);
        break;
      }
      case "postgres":
      case "mysql":
      case "sqlite":
        throw new Error(`${config.type} is not implemented in this MVP. Use sqlserver.`);
      default:
        throw new Error(`Unsupported database type: ${(config as DatabaseRegistryEntry).type}`);
    }

    this.clients.set(name, client);
    return client;
  }

  async closeAll(): Promise<void> {
    const shutdown = [...this.clients.values()].map((client) => client.destroy());
    await Promise.all(shutdown);
    this.clients.clear();
  }
}

export const connectionManager = ConnectionManager.getInstance();
