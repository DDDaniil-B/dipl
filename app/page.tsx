'use client';

import { useEffect, useState } from 'react';
import StatusCard from '@/components/dashboard/StatusCard';
import TrafficGraph from '@/components/dashboard/TrafficGraph';
import LogTable from '@/components/dashboard/LogTable';
import ControlPanel from '@/components/dashboard/ControlPanel';
import DomainManager from '@/components/dashboard/DomainManager';

interface SystemStats {
    sites: any[];
    totalRequests: number;
    blockedCount: number;
    captchaCount: number;
    protectionEnabled: boolean;
    recentLogs: any[];
    blockedIPs: string[];
}

export default function Home() {
    const [stats, setStats] = useState<SystemStats | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchStats = async () => {
        try {
            const res = await fetch('/api/status');
            if (res.ok) {
                const data = await res.json();
                setStats(data);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStats();
        const interval = setInterval(fetchStats, 2000); // Poll every 2s
        return () => clearInterval(interval);
    }, []);

    if (loading && !stats) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black text-zinc-500">
                Loading System Status...
            </div>
        );
    }

    // Fallback if stats fail to load initially
    const currentStats = stats || {
        totalRequests: 0,
        blockedCount: 0,
        captchaCount: 0,
        protectionEnabled: true,
        recentLogs: [],
        blockedIPs: [],
        sites: []
    };

    return (
        <main className="min-h-screen bg-zinc-50 dark:bg-black p-4 md:p-8 font-sans">
            <div className="max-w-7xl mx-auto space-y-6">
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">Server Protection Monitor</h1>
                        <p className="text-zinc-500 dark:text-zinc-400 mt-1">Real-time DDoS mitigation and traffic analysis</p>
                    </div>
                    <div className="flex items-center gap-2 text-sm bg-white dark:bg-zinc-900 px-3 py-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 shadow-sm">
                        <span className="relative flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
                        </span>
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">System Online</span>
                    </div>
                </header>

                <StatusCard
                    protectionEnabled={currentStats.protectionEnabled}
                    totalRequests={currentStats.totalRequests}
                    blockedCount={currentStats.blockedCount}
                    captchaCount={currentStats.captchaCount}
                />

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                        <TrafficGraph data={currentStats.recentLogs} />
                        <LogTable logs={currentStats.recentLogs} />
                    </div>

                    <div className="space-y-6">
                        <ControlPanel
                            protectionEnabled={currentStats.protectionEnabled}
                            onToggleProtection={(val) => setStats(prev => prev ? ({ ...prev, protectionEnabled: val }) : null)}
                            onRefresh={fetchStats}
                        />

                        <DomainManager
                            sites={currentStats.sites}
                            onRefresh={fetchStats}
                        />

                        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm p-6">
                            <h3 className="font-semibold mb-4 text-zinc-900 dark:text-zinc-100">Blocked IPs</h3>
                            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                                {currentStats.blockedIPs.length === 0 && <p className="text-sm text-zinc-500">No IPs blocked.</p>}
                                {currentStats.blockedIPs.map(ip => (
                                    <div key={ip} className="flex items-center justify-between text-sm p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg group hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors">
                                        <span className="font-mono text-zinc-700 dark:text-zinc-300">{ip}</span>
                                        <button
                                            onClick={async () => {
                                                await fetch('/api/unblock', { method: 'POST', body: JSON.stringify({ ip }) });
                                                fetchStats();
                                            }}
                                            className="text-xs text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-medium px-2 py-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                        >
                                            Unblock
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
