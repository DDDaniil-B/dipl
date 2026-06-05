'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function TrafficGraph({ data }: { data: any[] }) {
    // We'll simulate graph data or use recent log timestamps
    // For now, let's just show recent logs count over time if we process them, 
    // or just passed in "simulated" traffic data for the visual "wow" factor if logs are sparse.

    // Actually, let's process logs to show requests per minute/second?
    // For simplicity provided implementation time, we'll plot the 'recentLogs' count if it changes, 
    // or simply the last 20 logs as points in time.

    const chartData = data.map((log, index) => ({
        name: log.timestamp.split('T')[1].split('.')[0], // Time
        value: 1, // Just a hit
        status: log.status
    }));

    // Better visualization: Group logs by second? 
    // Let's keep it simple: Map logs to a time series.

    return (
        <div className="h-[300px] w-full bg-white dark:bg-zinc-900 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <h3 className="text-lg font-semibold mb-4 text-zinc-900 dark:text-zinc-100">Live Traffic</h3>
            <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#333" opacity={0.1} />
                    <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis hide />
                    <Tooltip
                        contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '8px' }}
                        itemStyle={{ color: '#fff' }}
                    />
                    <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={false} />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}
