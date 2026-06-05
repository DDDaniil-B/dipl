import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
};

export async function OPTIONS() {
    return new NextResponse(null, { headers: corsHeaders });
}

export async function GET(request: Request) {
    // Simulate IP detection (in local dev, likely ::1 or 127.0.0.1)
    const forwardedFor = request.headers.get('x-forwarded-for');
    const ip = forwardedFor ? forwardedFor.split(',')[0] : '127.0.0.1';
    const { searchParams } = new URL(request.url);
    const domain = searchParams.get('domain');
    const key = searchParams.get('key');
    const pagePath = searchParams.get('path');
    let siteId: string | undefined;

    if (domain) {
        const site = db.getSiteByDomain(domain);

        if (!site || !site.verified || site.apiKey !== key) {
            return NextResponse.json(
                { error: 'Forbidden', reason: 'Domain is not verified or API key is invalid' },
                { status: 403, headers: corsHeaders }
            );
        }

        siteId = site.id;
    }

    const result = db.checkRequest(ip, 'GET', pagePath || (domain ? `/api/target:${domain}` : '/api/target'), siteId);

    if (!result.allowed) {
        if (result.captchaRequired) {
            return NextResponse.json(
                {
                    error: 'Captcha Required',
                    reason: result.reason,
                    captchaRequired: true,
                    captchaUrl: `/api/captcha${domain && key ? `?domain=${encodeURIComponent(domain)}&key=${encodeURIComponent(key)}` : ''}`
                },
                { status: 429, headers: corsHeaders }
            );
        }

        return NextResponse.json(
            { error: 'Forbidden', reason: result.reason },
            { status: 403, headers: corsHeaders }
        );
    }

    return NextResponse.json({
        message: 'Request Accepted',
        timestamp: new Date().toISOString(),
        ip: ip
    }, { headers: corsHeaders });
}
