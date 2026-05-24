import { auth } from '@/auth/config';
import { db } from '@/db';
import { bulk_import_jobs } from '@/db/schema';
import { parseCSV, depositImportSchema, formatImportResults } from '@/lib/csv-parser';
import { v4 as uuid } from 'uuid';
import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/admin/deposits/bulk-import
 * Upload and validate CSV file for bulk deposit import
 * Returns validation report without saving to DB
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user || session.user.role !== 'admin_bumdes') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    // Validate file type
    if (!file.name.endsWith('.csv')) {
      return NextResponse.json(
        { error: 'Only CSV files are allowed' },
        { status: 400 }
      );
    }

    // Validate file size (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File size exceeds 50MB limit' },
        { status: 400 }
      );
    }

    const csvContent = await file.text();
    const lines = csvContent.split('\n').length;

    // Validate row count (max 10,000 rows)
    if (lines > 10001) {
      return NextResponse.json(
        { error: 'File contains more than 10,000 rows' },
        { status: 400 }
      );
    }

    // Parse and validate CSV
    const parseResult = parseCSV(csvContent, depositImportSchema);

    // Create job record for tracking
    const jobId = uuid();
    await db.insert(bulk_import_jobs).values({
      id: jobId,
      type: 'deposit_import',
      fileName: file.name,
      totalRecords: parseResult.valid.length + parseResult.errors.length,
      successCount: 0,
      failureCount: parseResult.errors.length,
      status: 'validation_complete',
      validationReport: JSON.stringify({
        valid: parseResult.valid.length,
        errors: parseResult.errors,
      }),
      createdBy: session.user.id,
    });

    const results = formatImportResults(parseResult.valid.length, parseResult.errors);

    return NextResponse.json({
      jobId,
      ...results,
      preview: parseResult.valid.slice(0, 5),
    });
  } catch (error: any) {
    console.error('[v0] Bulk import error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to process file' },
      { status: 400 }
    );
  }
}
