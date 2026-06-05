import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: Request) {
    const { enabled } = await request.json();
    const newState = db.toggleProtection(enabled);
    return NextResponse.json({ success: true, enabled: newState });
}
