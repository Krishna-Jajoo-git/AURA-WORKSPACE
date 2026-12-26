/**
 * Built-in read-only health check tool for `aura-connector`.
 */
export const healthCheckTool = {
  description: 'Return process uptime and health status of the connected app.',
  scope: 'read',
  inputSchema: { type: 'object', properties: {} },
  handler: async () => ({
    status: 'ok',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  }),
};

/**
 * Create read-only PostgreSQL MCP tools (`get_schema`, `run_readonly_query`)
 * enforced via `BEGIN TRANSACTION READ ONLY` and `statement_timeout`.
 */
export const createReadonlyDbTools = (pool, { maxRows = 200, timeoutMs = 5000 } = {}) => {
  if (!pool || typeof pool.connect !== 'function') {
    throw new Error('createReadonlyDbTools requires a pg Pool instance.');
  }

  return {
    get_schema: {
      description: 'Inspect public PostgreSQL tables and columns.',
      scope: 'read',
      inputSchema: { type: 'object', properties: {} },
      handler: async () => {
        const result = await pool.query(
          `SELECT table_name, column_name, data_type, is_nullable
           FROM information_schema.columns
           WHERE table_schema = 'public'
           ORDER BY table_name, ordinal_position`
        );

        const tables = {};
        for (const row of result.rows) {
          if (!tables[row.table_name]) {
            tables[row.table_name] = [];
          }
          tables[row.table_name].push({
            column: row.column_name,
            type: row.data_type,
            nullable: row.is_nullable === 'YES',
          });
        }

        return { tables };
      },
    },

    run_readonly_query: {
      description: 'Execute a read-only SQL query against PostgreSQL with row and timeout caps.',
      scope: 'read',
      inputSchema: {
        type: 'object',
        properties: {
          sql: { type: 'string' },
        },
        required: ['sql'],
      },
      handler: async ({ sql } = {}) => {
        if (!sql || typeof sql !== 'string' || !sql.trim()) {
          throw new Error('A non-empty SQL string is required.');
        }

        const safeTimeout = Math.min(Math.max(Number(timeoutMs) || 5000, 500), 15000);
        const safeLimit = Math.min(Math.max(Number(maxRows) || 200, 1), 500);
        const client = await pool.connect();

        try {
          await client.query('BEGIN TRANSACTION READ ONLY');
          await client.query(`SET LOCAL statement_timeout = ${safeTimeout}`);

          const start = Date.now();
          const result = await client.query(sql);
          const durationMs = Date.now() - start;

          await client.query('COMMIT');

          const rows = result.rows.slice(0, safeLimit);
          const columns = result.fields ? result.fields.map((f) => f.name) : [];

          return {
            columns,
            rows,
            rowCount: rows.length,
            truncated: result.rows.length > safeLimit,
            durationMs,
          };
        } catch (err) {
          await client.query('ROLLBACK').catch(() => {});
          throw err;
        } finally {
          client.release();
        }
      },
    },
  };
};
