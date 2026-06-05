import fs from 'fs';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'db.json');

export interface LogEntry {
    id: string;
    siteId?: string; // Link log to a site
    ip: string;
    timestamp: string;
    method: string;
    path: string;
    status: 'allowed' | 'blocked' | 'captcha_required' | 'captcha_passed';
    reason?: string;
}

export interface Site {
    id: string;
    domain: string;
    targetUrl: string;
    apiKey: string;
    protectionEnabled: boolean;
    verificationToken: string;
    verificationRecordName: string;
    verificationRecordValue: string;
    verified: boolean;
    verifiedAt?: string;
    lastVerificationError?: string;
    createdAt: string;
}

export interface DatabaseSchema {
    sites: Site[];
    logs: LogEntry[];
    blockedIPs: string[]; // Global blocklist for simplicity, could be per-site
    protectionEnabled: boolean; // Global master switch
    requestCounts: Record<string, { count: number; lastRequest: number; captchaVerifiedAt?: number }>;
    captchaChallenges: Record<string, { question: string; answer: string; expiresAt: number }>;
}

function readDb(): DatabaseSchema {
    try {
        if (!fs.existsSync(DB_PATH)) {
            return { sites: [], logs: [], blockedIPs: [], protectionEnabled: true, requestCounts: {}, captchaChallenges: {} };
        }
        const data = fs.readFileSync(DB_PATH, 'utf-8');
        const parsed = JSON.parse(data) as DatabaseSchema;
        let migrated = false;

        if (!parsed.sites) {
            parsed.sites = [];
            migrated = true;
        }
        if (!parsed.logs) {
            parsed.logs = [];
            migrated = true;
        }
        if (!parsed.blockedIPs) {
            parsed.blockedIPs = [];
            migrated = true;
        }
        if (typeof parsed.protectionEnabled !== 'boolean') {
            parsed.protectionEnabled = true;
            migrated = true;
        }
        if (!parsed.requestCounts) {
            parsed.requestCounts = {};
            migrated = true;
        }
        if (!parsed.captchaChallenges) {
            parsed.captchaChallenges = {};
            migrated = true;
        }

        parsed.sites = parsed.sites.map((site) => {
            const domain = normalizeDomain(site.domain);
            const verification = createVerificationFields(domain);
            const nextSite = {
                ...site,
                domain,
                targetUrl: site.targetUrl || `https://${domain}`,
                verificationToken: site.verificationToken || verification.verificationToken,
                verificationRecordName: site.verificationRecordName || verification.verificationRecordName,
                verificationRecordValue: site.verificationRecordValue || verification.verificationRecordValue,
                verified: Boolean(site.verified)
            };

            if (
                nextSite.domain !== site.domain ||
                !site.targetUrl ||
                !site.verificationToken ||
                !site.verificationRecordName ||
                !site.verificationRecordValue ||
                typeof site.verified !== 'boolean'
            ) {
                migrated = true;
            }

            return nextSite;
        });

        if (migrated) {
            fs.writeFileSync(DB_PATH, JSON.stringify(parsed, null, 2), 'utf-8');
        }

        return parsed;
    } catch (error) {
        return { sites: [], logs: [], blockedIPs: [], protectionEnabled: true, requestCounts: {}, captchaChallenges: {} };
    }
}

function writeDb(data: DatabaseSchema) {
    try {
        fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
    } catch (error) {
        console.error("Failed to write DB", error);
    }
}

function normalizeDomain(domain: string) {
    return domain
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .split('/')[0]
        .split(':')[0];
}

function isValidDomain(domain: string) {
    return /^(?!-)(?:[a-z0-9-]{1,63}\.)+(?:[a-z]{2,63}|local)$/.test(domain);
}

function createVerificationFields(domain: string) {
    const token = crypto.randomUUID().replace(/-/g, '');

    return {
        verificationToken: token,
        verificationRecordName: `_server-monitor.${domain}`,
        verificationRecordValue: `server-monitor-verify=${token}`
    };
}

function getCaptchaKey(ip: string, siteId?: string) {
    return `${siteId || 'global'}:${ip}`;
}

function trimLogs(data: DatabaseSchema) {
    if (data.logs.length > 1000) data.logs = data.logs.slice(-1000);
}

function createCaptchaChallenge() {
    const left = crypto.getRandomValues(new Uint32Array(1))[0] % 9 + 2;
    const right = crypto.getRandomValues(new Uint32Array(1))[0] % 9 + 2;

    return {
        question: `${left} + ${right}`,
        answer: String(left + right),
        expiresAt: Date.now() + 5 * 60 * 1000
    };
}

export const db = {
    getStats: () => {
        const data = readDb();
        return {
            sites: data.sites || [],
            totalRequests: data.logs.length,
            blockedCount: data.blockedIPs.length,
            captchaCount: data.logs.filter((log) => log.status === 'captcha_required').length,
            protectionEnabled: data.protectionEnabled,
            recentLogs: data.logs.slice(-50).reverse(),
            blockedIPs: data.blockedIPs
        };
    },

    addSite: (domain: string, targetUrl?: string) => {
        const data = readDb();
        const normalizedDomain = normalizeDomain(domain);

        if (!isValidDomain(normalizedDomain)) {
            throw new Error('Invalid domain');
        }

        const existingSite = data.sites?.find((site) => site.domain === normalizedDomain);

        if (existingSite) {
            return existingSite;
        }

        const verification = createVerificationFields(normalizedDomain);
        const newSite: Site = {
            id: crypto.randomUUID(),
            domain: normalizedDomain,
            targetUrl: targetUrl || `https://${normalizedDomain}`,
            apiKey: crypto.randomUUID(), // Simple key generation
            protectionEnabled: true,
            ...verification,
            verified: false,
            createdAt: new Date().toISOString()
        };
        // Initialize sites array if not exists
        if (!data.sites) data.sites = [];
        data.sites.push(newSite);
        writeDb(data);
        return newSite;
    },

    removeSite: (id: string) => {
        const data = readDb();
        if (data.sites) {
            data.sites = data.sites.filter(s => s.id !== id);
            writeDb(data);
        }
    },

    getSiteByDomain: (domain: string) => {
        const data = readDb();
        const normalizedDomain = normalizeDomain(domain);
        return data.sites ? data.sites.find(s => s.domain === normalizedDomain) : undefined;
    },

    getSiteById: (id: string) => {
        const data = readDb();
        return data.sites ? data.sites.find(s => s.id === id) : undefined;
    },

    markSiteVerified: (id: string) => {
        const data = readDb();
        const site = data.sites?.find(s => s.id === id);

        if (!site) return undefined;

        site.verified = true;
        site.verifiedAt = new Date().toISOString();
        site.lastVerificationError = undefined;
        writeDb(data);

        return site;
    },

    markSiteVerificationFailed: (id: string, error: string) => {
        const data = readDb();
        const site = data.sites?.find(s => s.id === id);

        if (!site) return undefined;

        site.verified = false;
        site.lastVerificationError = error;
        writeDb(data);

        return site;
    },

    toggleProtection: (enabled: boolean) => {
        const data = readDb();
        data.protectionEnabled = enabled;
        writeDb(data);
        return data.protectionEnabled;
    },

    blockIP: (ip: string) => {
        const data = readDb();
        if (!data.blockedIPs.includes(ip)) {
            data.blockedIPs.push(ip);
            writeDb(data);
        }
    },

    unblockIP: (ip: string) => {
        const data = readDb();
        data.blockedIPs = data.blockedIPs.filter((blocked) => blocked !== ip);
        if (data.requestCounts[ip]) {
            delete data.requestCounts[ip];
        }
        Object.keys(data.captchaChallenges || {}).forEach((key) => {
            if (key.endsWith(`:${ip}`)) {
                delete data.captchaChallenges[key];
            }
        });
        writeDb(data);
    },

    createCaptcha: (ip: string, siteId?: string) => {
        const data = readDb();
        const key = getCaptchaKey(ip, siteId);
        const existing = data.captchaChallenges[key];

        if (existing && existing.expiresAt > Date.now()) {
            return { question: existing.question, expiresAt: existing.expiresAt };
        }

        const challenge = createCaptchaChallenge();
        data.captchaChallenges[key] = challenge;
        writeDb(data);

        return { question: challenge.question, expiresAt: challenge.expiresAt };
    },

    verifyCaptcha: (ip: string, answer: string, siteId?: string) => {
        const data = readDb();
        const key = getCaptchaKey(ip, siteId);
        const challenge = data.captchaChallenges[key];
        const now = Date.now();
        const timestamp = new Date().toISOString();

        if (!challenge || challenge.expiresAt < now) {
            delete data.captchaChallenges[key];
            writeDb(data);
            return { success: false, reason: 'Captcha expired' };
        }

        if (challenge.answer !== answer.trim()) {
            data.logs.push({ id: crypto.randomUUID(), siteId, ip, timestamp, method: 'POST', path: '/api/captcha', status: 'captcha_required', reason: 'Captcha failed' });
            trimLogs(data);
            writeDb(data);
            return { success: false, reason: 'Captcha answer is incorrect' };
        }

        const record = data.requestCounts[ip] || { count: 0, lastRequest: now };
        record.count = 0;
        record.lastRequest = now;
        record.captchaVerifiedAt = now;
        data.requestCounts[ip] = record;
        delete data.captchaChallenges[key];
        data.logs.push({ id: crypto.randomUUID(), siteId, ip, timestamp, method: 'POST', path: '/api/captcha', status: 'captcha_passed', reason: 'Captcha passed' });
        trimLogs(data);
        writeDb(data);

        return { success: true };
    },

    checkRequest: (ip: string, method: string, path: string, siteId?: string): { allowed: boolean; reason?: string; captchaRequired?: boolean } => {
        const data = readDb();
        const now = Date.now();
        const timestamp = new Date().toISOString();

        // 1. Check if IP is manually blocked
        if (data.blockedIPs.includes(ip)) {
            data.logs.push({ id: crypto.randomUUID(), siteId, ip, timestamp, method, path, status: 'blocked', reason: 'IP Blocked' });
            trimLogs(data);
            writeDb(data);
            return { allowed: false, reason: 'IP Blocked' };
        }

        // 2. Rate Limiting Logic
        if (data.protectionEnabled) {
            const windowMs = 60 * 1000;
            const captchaThreshold = 60;
            const maxRequestsAfterCaptcha = 100;
            const captchaValidityMs = 15 * 60 * 1000;

            const record = data.requestCounts[ip] || { count: 0, lastRequest: now };

            if (now - record.lastRequest > windowMs) {
                record.count = 1;
                record.lastRequest = now;
            } else {
                record.count++;
            }

            data.requestCounts[ip] = record;
            const hasFreshCaptcha = Boolean(record.captchaVerifiedAt && now - record.captchaVerifiedAt < captchaValidityMs);

            if (record.count > captchaThreshold && !hasFreshCaptcha) {
                const challenge = createCaptchaChallenge();
                data.captchaChallenges[getCaptchaKey(ip, siteId)] = challenge;
                data.logs.push({ id: crypto.randomUUID(), siteId, ip, timestamp, method, path, status: 'captcha_required', reason: 'Suspicious traffic - captcha required' });
                trimLogs(data);
                writeDb(data);
                return { allowed: false, reason: 'Captcha Required', captchaRequired: true };
            }

            if (record.count > maxRequestsAfterCaptcha && hasFreshCaptcha) {
                if (!data.blockedIPs.includes(ip)) {
                    data.blockedIPs.push(ip);
                }
                data.logs.push({ id: crypto.randomUUID(), siteId, ip, timestamp, method, path, status: 'blocked', reason: 'Rate Limit After Captcha (Auto)' });
                trimLogs(data);
                writeDb(data);
                return { allowed: false, reason: 'Rate Limit Exceeded After Captcha (Auto-Blocked)' };
            }
        }

        data.logs.push({ id: crypto.randomUUID(), siteId, ip, timestamp, method, path, status: 'allowed' });
        trimLogs(data);
        writeDb(data);

        return { allowed: true };
    }
};
