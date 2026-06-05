import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
    const stats = db.getStats();
    return NextResponse.json({ sites: stats.sites });
}

export async function POST(request: Request) {
    const { domain, targetUrl } = await request.json();

    if (!domain || typeof domain !== 'string') {
        return NextResponse.json(
            { success: false, message: 'Domain required' },
            { status: 400 }
        );
    }

    try {
        const site = db.addSite(domain, targetUrl);

        return NextResponse.json({
            success: true,
            site,
            message: 'Domain added. Add the TXT record and run verification.'
        });
    } catch (error) {
        return NextResponse.json(
            {
                success: false,
                message: error instanceof Error ? error.message : 'Could not add domain'
            },
            { status: 400 }
        );
    }
}
