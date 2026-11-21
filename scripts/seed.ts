import { loadEnvConfig } from '@next/env';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Pool } from 'pg';
import { parse } from 'csv-parse/sync';

loadEnvConfig(process.cwd());

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is missing. Create .env.local in the project root.');
}

const pool = new Pool({ connectionString, connectionTimeoutMillis: 5000 });
const tables = [
  'customer_master', 'vendor_master', 'ar_invoices', 'ar_receipts',
  'ar_receipt_allocations', 'ar_adjustments', 'ap_invoices', 'ap_payments',
  'ap_payment_allocations', 'ap_adjustments', 'disputes',
  'collection_followups', 'payment_holds', 'business_calendar',
] as const;

function quoteIdentifier(identifier: string): string {
  return `"${identifier.replaceAll('"', '""')}"`;
}

async function main() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // All source tables are listed explicitly; CASCADE clears dependent rows as one reset.
    await client.query(`TRUNCATE TABLE ${tables.map(quoteIdentifier).join(', ')} RESTART IDENTITY CASCADE`);

    for (const table of tables) {
      const filePath = path.join(process.cwd(), 'data', `${table}.csv`);
      const csv = await readFile(filePath, 'utf8');
      const rows = parse(csv, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        bom: true,
      }) as Record<string, string>[];

      if (rows.length === 0) {
        console.warn(`${table}: no rows, skipped`);
        continue;
      }

      const columns = Object.keys(rows[0]);
      for (let start = 0; start < rows.length; start += 150) {
        const batch = rows.slice(start, start + 150);
        const values: (string | null)[] = [];
        const tuples = batch.map((row, rowIndex) => {
          const placeholders = columns.map((column, columnIndex) => {
            const value = row[column];
            values.push(value === '' || value === undefined ? null : value);
            return `$${rowIndex * columns.length + columnIndex + 1}`;
          });
          return `(${placeholders.join(', ')})`;
        });

        const columnSql = columns.map(quoteIdentifier).join(', ');
        await client.query(
          `INSERT INTO ${quoteIdentifier(table)} (${columnSql}) VALUES ${tuples.join(', ')}`,
          values,
        );
      }
      console.log(`${table}: ${rows.length} rows imported`);
    }

    await client.query('COMMIT');
    console.log('Seed completed successfully.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

main()
  .catch((error) => {
    console.error('Seed failed; all seed changes were rolled back.');
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
