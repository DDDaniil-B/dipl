'use client';

import { useState } from 'react';
import { ShieldCheck, ShieldOff, Ban, GripHorizontal } from 'lucide-react';

export default function ControlPanel({ protectionEnabled, onToggleProtection, onRefresh }: { protectionEnabled: boolean, onToggleProtection: (enabled: boolean) => void, onRefresh: () => void }) {
    const [ipToBlock, setIpToBlock] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleToggle = async () => {
        setIsLoading(true);
        try {
            await fetch('/api/control/toggle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ enabled: !protectionEnabled }),
            });
            onToggleProtection(!protectionEnabled);
            onRefresh();
        } finally {
            setIsLoading(false);
        }
    };

    const handleBlock = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!ipToBlock) return;
        setIsLoading(true);
        try {
            await fetch('/api/block', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ip: ipToBlock }),
            });
            setIpToBlock('');
            onRefresh();
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm p-6 w-full">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <GripHorizontal className="w-5 h-5 text-zinc-500" />
                Control Panel
            </h3>

            <div className="flex flex-col gap-6">
                {/* Protection Toggle */}
                <div className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg">
                    <div>
                        <h4 className="font-medium">Global Protection</h4>
                        <p className="text-sm text-zinc-500">Enable automated rate limiting and blocking</p>
                    </div>
                    <button
                        onClick={handleToggle}
                        disabled={isLoading}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${protectionEnabled
                                ? 'bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400'
                                : 'bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400'
                            }`}
                    >
                        {protectionEnabled ? (
                            <>
                                <ShieldCheck className="w-4 h-4" /> Enabled
                            </>
                        ) : (
                            <>
                                <ShieldOff className="w-4 h-4" /> Disabled
                            </>
                        )}
                    </button>
                </div>

                {/* Manual Block */}
                <form onSubmit={handleBlock} className="flex gap-2">
                    <input
                        type="text"
                        placeholder="Enter IP to block (e.g., 127.0.0.1)"
                        value={ipToBlock}
                        onChange={(e) => setIpToBlock(e.target.value)}
                        className="flex-1 px-4 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                        type="submit"
                        disabled={isLoading || !ipToBlock}
                        className="flex items-center gap-2 px-6 py-2 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-lg hover:opacity-90 disabled:opacity-50 font-medium"
                    >
                        <Ban className="w-4 h-4" /> Block IP
                    </button>
                </form>
            </div>
        </div>
    );
}
