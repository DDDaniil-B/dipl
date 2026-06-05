import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
};

function getIp(request: Request) {
    const forwardedFor = request.headers.get('x-forwarded-for');
    return forwardedFor ? forwardedFor.split(',')[0].trim() : '127.0.0.1';
}

function getVerifiedSite(request: Request) {
    const { searchParams } = new URL(request.url);
    const domain = searchParams.get('domain');
    const key = searchParams.get('key');

    if (!domain) return undefined;

    const site = db.getSiteByDomain(domain);

    if (!site || !site.verified || site.apiKey !== key) {
        return null;
    }

    return site;
}

export async function OPTIONS() {
    return new NextResponse(null, { headers: corsHeaders });
}

export async function GET(request: Request) {
    const site = getVerifiedSite(request);

    if (site === null) {
        return NextResponse.json(
            { success: false, message: 'Domain is not verified or API key is invalid' },
            { status: 403, headers: corsHeaders }
        );
    }

    const challenge = db.createCaptcha(getIp(request), site?.id);

    return NextResponse.json(
        { success: true, question: challenge.question, expiresAt: challenge.expiresAt },
        { headers: corsHeaders }
    );
}

export async function POST(request: Request) {
    const site = getVerifiedSite(request);

    if (site === null) {
        return NextResponse.json(
            { success: false, message: 'Domain is not verified or API key is invalid' },
            { status: 403, headers: corsHeaders }
        );
    }

    const { answer } = await request.json();

    if (typeof answer !== 'string') {
        return NextResponse.json(
            { success: false, message: 'Captcha answer required' },
            { status: 400, headers: corsHeaders }
        );
    }

    const result = db.verifyCaptcha(getIp(request), answer, site?.id);

    return NextResponse.json(
        result.success ? { success: true, message: 'Captcha passed' } : { success: false, message: result.reason },
        { status: result.success ? 200 : 400, headers: corsHeaders }
    );
}
