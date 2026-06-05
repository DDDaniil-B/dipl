import { headers } from 'next/headers';
import { db } from '@/lib/db';
import { redirect } from 'next/navigation';

export default function Template({ children }: { children: React.ReactNode }) {
    const headersList = headers();
    // Simulate IP detection (in local dev, likely ::1 or 127.0.0.1)
    const forwardedFor = headersList.get('x-forwarded-for');
    const ip = forwardedFor ? forwardedFor.split(',')[0] : '127.0.0.1';

    // We use a specific path identifier for page loads to distinguish from API calls in logs
    const result = db.checkRequest(ip, 'GET', '[PAGE_VIEW]');

    if (!result.allowed) {
        return (
            <div className="flex h-screen w-full flex-col items-center justify-center bg-zinc-950 text-white p-4">
                <div className="max-w-md text-center space-y-6">
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-900/20">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 text-red-500">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
                        </svg>
                    </div>
                    <h1 className="text-3xl font-bold tracking-tight text-red-500">Access Denied</h1>
                    <div className="space-y-2 text-zinc-400">
                        <p>Your IP address has been temporarily blocked due to suspicious activity.</p>
                        <p className="font-mono text-sm bg-zinc-900 py-2 rounded border border-zinc-800">
                            IP: {ip}<br/>
                            Reason: {result.reason}
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}
