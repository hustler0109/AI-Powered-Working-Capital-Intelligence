import { NextResponse } from 'next/server';
import { db, getDatabaseConfigError } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const configError = getDatabaseConfigError();
  if (configError) {
    return NextResponse.json(
      { status: 'error', database: 'not_configured', detail: configError },
      { status: 503 },
    );
  }

  try {
    const result = await db.query(
      'SELECT current_database() AS database, current_user AS user',
    );
    return NextResponse.json({
      status: 'ok',
      database: 'connected',
      databaseName: result.rows[0]?.database,
      databaseUser: result.rows[0]?.user,
    });
  } catch (error) {
    const detail =
      process.env.NODE_ENV === 'development'
        ? error instanceof Error
          ? error.message
          : String(error)
        : 'Database connection failed. Check the local PostgreSQL service and credentials.';
    return NextResponse.json(
      { status: 'error', database: 'unavailable', detail },
      { status: 503 },
    );
  }
}
