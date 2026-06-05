import { resolveTxt } from 'dns/promises';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(
    request: Request,
    { params }: { params: { id: string } }
) {
    const site = db.getSiteById(params.id);
    const { searchParams } = new URL(request.url);
    const localMode = searchParams.get('mode') === 'local';

    if (!site) {
        return NextResponse.json(
            { success: false, message: 'Domain not found' },
            { status: 404 }
        );
    }

    if (localMode && process.env.NODE_ENV === 'development' && site.domain.endsWith('.local')) {
        const updatedSite = db.markSiteVerified(site.id);

        return NextResponse.json({
            success: true,
            site: updatedSite,
            message: 'Local dev domain verified without DNS.'
        });
    }

    try {
        const records = await resolveTxt(site.verificationRecordName);
        const values = records.map((record) => record.join(''));
        const isVerified = values.includes(site.verificationRecordValue);

        if (!isVerified) {
            const updatedSite = db.markSiteVerificationFailed(
                site.id,
                `TXT record found, but value did not match ${site.verificationRecordValue}`
            );

            return NextResponse.json(
                {
                    success: false,
                    site: updatedSite,
                    message: 'TXT record was not found or has a different value.'
                },
                { status: 400 }
            );
        }

        const updatedSite = db.markSiteVerified(site.id);

        return NextResponse.json({
            success: true,
            site: updatedSite,
            message: 'Domain verified successfully.'
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'DNS lookup failed';
        const updatedSite = db.markSiteVerificationFailed(site.id, message);

        return NextResponse.json(
            {
                success: false,
                site: updatedSite,
                message: 'TXT record is not visible in DNS yet.'
            },
            { status: 400 }
        );
    }
}
