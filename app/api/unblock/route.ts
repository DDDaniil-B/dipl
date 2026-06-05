import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: Request) {
    const { ip } = await request.json();
    if (ip) {
        db.unblockIP(ip);
        return NextResponse.json({ success: true, message: `IP ${ip} unblocked.` });
    }
    return NextResponse.json({ success: false, message: 'IP required' }, { status: 400 });
}
