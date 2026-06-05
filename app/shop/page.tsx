import Script from 'next/script';
import { db } from '@/lib/db';

export default function Shop() {
    const site = db.getSiteByDomain('test-site.local');
    const widgetSrc = site?.verified
        ? `/api/widget?domain=${site.domain}&key=${site.apiKey}`
        : null;

    return (
        <div className="min-h-screen bg-white text-black p-10 font-sans">
            {widgetSrc && <Script src={widgetSrc} strategy="afterInteractive" />}

            <header className="mb-10 border-b pb-4 flex justify-between items-center">
                <h1 className="text-4xl font-bold">My Awesome Shop</h1>
                <nav className="space-x-4 text-gray-600">
                    <a href="/" className="hover:text-black">Dashboard (Monitoring)</a>
                    <a href="#" className="text-black font-semibold">Shop</a>
                    <a href="#" className="hover:text-black">About</a>
                </nav>
            </header>

            <main className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {[1, 2, 3, 4, 5, 6].map((item) => (
                    <div key={item} className="border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
                        <div className="h-48 bg-gray-200 rounded mb-4 flex items-center justify-center text-gray-400">
                            Product Image {item}
                        </div>
                        <h2 className="text-xl font-semibold mb-2">Cool Product #{item}</h2>
                        <p className="text-gray-600 mb-4">This is a great product that you should buy. It has amazing features and quality.</p>
                        <div className="flex justify-between items-center">
                            <span className="text-lg font-bold">$99.00</span>
                            <button className="bg-black text-white px-4 py-2 rounded hover:bg-gray-800">
                                Add to Cart
                            </button>
                        </div>
                    </div>
                ))}
            </main>

            <footer className="mt-20 border-t pt-8 text-center text-gray-500">
                <p>&copy; 2024 My Awesome Shop. All rights reserved.</p>
                <p className="mt-2 text-sm text-green-600 flex items-center justify-center gap-1">
                    <span className="w-2 h-2 bg-green-500 rounded-full inline-block"></span>
                    Protected by Server Monitor
                </p>
            </footer>
        </div>
    );
}
