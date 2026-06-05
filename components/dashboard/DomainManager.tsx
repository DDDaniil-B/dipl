'use client';

import { CheckCircle2, Clipboard, Globe2, Loader2, ShieldAlert } from 'lucide-react';
import { useState } from 'react';

interface Site {
    id: string;
    domain: string;
    targetUrl: string;
    apiKey: string;
    verificationRecordName: string;
    verificationRecordValue: string;
    verified: boolean;
    verifiedAt?: string;
    lastVerificationError?: string;
}

export default function DomainManager({ sites, onRefresh }: { sites: Site[]; onRefresh: () => void }) {
    const [domain, setDomain] = useState('');
    const [busyId, setBusyId] = useState<string | null>(null);
    const [isAdding, setIsAdding] = useState(false);
    const [message, setMessage] = useState('');

    const addDomain = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!domain.trim()) return;

        setIsAdding(true);
        setMessage('');

        try {
            const response = await fetch('/api/domains', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ domain })
            });
            const data = await response.json();

            setMessage(data.message || 'Domain saved.');
            if (response.ok) {
                setDomain('');
                onRefresh();
            }
        } finally {
            setIsAdding(false);
        }
    };

    const verifyDomain = async (siteId: string) => {
        setBusyId(siteId);
        setMessage('');

        try {
            const response = await fetch(`/api/domains/${siteId}/verify`, { method: 'POST' });
            const data = await response.json();

            setMessage(data.message || (response.ok ? 'Domain verified.' : 'Verification failed.'));
            onRefresh();
        } finally {
            setBusyId(null);
        }
    };

    const verifyLocalDomain = async (siteId: string) => {
        setBusyId(siteId);
        setMessage('');

        try {
            const response = await fetch(`/api/domains/${siteId}/verify?mode=local`, { method: 'POST' });
            const data = await response.json();

            setMessage(data.message || (response.ok ? 'Local domain verified.' : 'Local verification failed.'));
            onRefresh();
        } finally {
            setBusyId(null);
        }
    };

    const copyText = async (text: string) => {
        await navigator.clipboard.writeText(text);
        setMessage('Copied to clipboard.');
    };

    return (
        <section className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm p-6">
            <div className="flex items-start justify-between gap-4 mb-5">
                <div>
                    <h3 className="text-lg font-semibold flex items-center gap-2 text-zinc-900 dark:text-zinc-100">
                        <Globe2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        Domains
                    </h3>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                        Attach a domain after DNS ownership verification.
                    </p>
                </div>
            </div>

            <form onSubmit={addDomain} className="flex flex-col sm:flex-row gap-2 mb-4">
                <input
                    type="text"
                    value={domain}
                    onChange={(event) => setDomain(event.target.value)}
                    placeholder="example.com"
                    className="min-w-0 flex-1 px-4 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                    type="submit"
                    disabled={isAdding || !domain.trim()}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-lg hover:opacity-90 disabled:opacity-50 font-medium"
                >
                    {isAdding && <Loader2 className="w-4 h-4 animate-spin" />}
                    Add domain
                </button>
            </form>

            {message && (
                <p className="mb-4 text-sm text-zinc-600 dark:text-zinc-300">{message}</p>
            )}

            <div className="space-y-3">
                {sites.length === 0 && (
                    <div className="text-sm text-zinc-500 dark:text-zinc-400 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg p-4">
                        No domains attached yet.
                    </div>
                )}

                {sites.map((site) => {
                    const widgetSnippet = `<script src="${typeof window === 'undefined' ? '' : window.location.origin}/api/widget?domain=${site.domain}&key=${site.apiKey}" async></script>`;

                    return (
                        <article key={site.id} className="border border-zinc-200 dark:border-zinc-800 rounded-lg p-4">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h4 className="font-semibold text-zinc-900 dark:text-zinc-100">{site.domain}</h4>
                                        <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium ${site.verified
                                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                            : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                                            }`}>
                                            {site.verified ? <CheckCircle2 className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                                            {site.verified ? 'Verified' : 'Pending DNS'}
                                        </span>
                                    </div>
                                    {site.verifiedAt && (
                                        <p className="text-xs text-zinc-500 mt-1">
                                            Verified {new Date(site.verifiedAt).toLocaleString()}
                                        </p>
                                    )}
                                </div>

                                <div className="flex flex-col sm:flex-row gap-2">
                                    <button
                                        onClick={() => verifyDomain(site.id)}
                                        disabled={busyId === site.id}
                                        className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50"
                                    >
                                        {busyId === site.id && <Loader2 className="w-4 h-4 animate-spin" />}
                                        Verify DNS
                                    </button>
                                    {!site.verified && site.domain.endsWith('.local') && (
                                        <button
                                            onClick={() => verifyLocalDomain(site.id)}
                                            disabled={busyId === site.id}
                                            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
                                        >
                                            {busyId === site.id && <Loader2 className="w-4 h-4 animate-spin" />}
                                            Verify locally
                                        </button>
                                    )}
                                </div>
                            </div>

                            {!site.verified && (
                                <div className="mt-4 grid gap-3 text-sm">
                                    <div className="grid gap-1">
                                        <span className="text-xs uppercase tracking-wide text-zinc-500">TXT name</span>
                                        <button
                                            type="button"
                                            onClick={() => copyText(site.verificationRecordName)}
                                            className="flex items-center justify-between gap-3 text-left font-mono bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2"
                                        >
                                            <span className="truncate">{site.verificationRecordName}</span>
                                            <Clipboard className="w-4 h-4 shrink-0 text-zinc-500" />
                                        </button>
                                    </div>
                                    <div className="grid gap-1">
                                        <span className="text-xs uppercase tracking-wide text-zinc-500">TXT value</span>
                                        <button
                                            type="button"
                                            onClick={() => copyText(site.verificationRecordValue)}
                                            className="flex items-center justify-between gap-3 text-left font-mono bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2"
                                        >
                                            <span className="truncate">{site.verificationRecordValue}</span>
                                            <Clipboard className="w-4 h-4 shrink-0 text-zinc-500" />
                                        </button>
                                    </div>
                                </div>
                            )}

                            {site.verified && (
                                <div className="mt-4 grid gap-1 text-sm">
                                    <span className="text-xs uppercase tracking-wide text-zinc-500">Widget snippet</span>
                                    <button
                                        type="button"
                                        onClick={() => copyText(widgetSnippet)}
                                        className="flex items-center justify-between gap-3 text-left font-mono bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2"
                                    >
                                        <span className="truncate">{widgetSnippet}</span>
                                        <Clipboard className="w-4 h-4 shrink-0 text-zinc-500" />
                                    </button>
                                </div>
                            )}

                            {site.lastVerificationError && !site.verified && (
                                <p className="mt-3 text-xs text-amber-700 dark:text-amber-300">
                                    Last DNS check: {site.lastVerificationError}
                                </p>
                            )}
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
