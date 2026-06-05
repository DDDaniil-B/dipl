import { Shield, ShieldAlert, Activity, CircleHelp } from 'lucide-react';

export default function StatusCard({ protectionEnabled, totalRequests, blockedCount, captchaCount }: { protectionEnabled: boolean, totalRequests: number, blockedCount: number, captchaCount: number }) {
    return (
        <div className="grid gap-4 md:grid-cols-4 w-full">
            <div className="p-6 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
                <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-full ${protectionEnabled ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                        <Shield className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">System Status</p>
                        <h3 className="text-2xl font-bold">{protectionEnabled ? 'Protected' : 'Vulnerable'}</h3>
                    </div>
                </div>
            </div>

            <div className="p-6 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
                <div className="flex items-center gap-4">
                    <div className="p-3 rounded-full bg-amber-100 text-amber-600">
                        <CircleHelp className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">Captcha Checks</p>
                        <h3 className="text-2xl font-bold">{captchaCount}</h3>
                    </div>
                </div>
            </div>

            <div className="p-6 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
                <div className="flex items-center gap-4">
                    <div className="p-3 rounded-full bg-blue-100 text-blue-600">
                        <Activity className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">Total Requests</p>
                        <h3 className="text-2xl font-bold">{totalRequests}</h3>
                    </div>
                </div>
            </div>

            <div className="p-6 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
                <div className="flex items-center gap-4">
                    <div className="p-3 rounded-full bg-orange-100 text-orange-600">
                        <ShieldAlert className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">Threats Blocked</p>
                        <h3 className="text-2xl font-bold">{blockedCount}</h3>
                    </div>
                </div>
            </div>
        </div>
    );
}
