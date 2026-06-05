const DEFAULT_BASE_URL = 'http://127.0.0.1:3003';
const ATTACK_IP = '203.0.113.77';
const REQUEST_DELAY_MS = 40;

const baseUrl = process.argv[2] || DEFAULT_BASE_URL;
const targetUrl = new URL('/api/target', baseUrl);
const captchaUrl = new URL('/api/captcha', baseUrl);
const unblockUrl = new URL('/api/unblock', baseUrl);

let allowedCount = 0;
let captchaCount = 0;
let blockedCount = 0;
let errorCount = 0;
let captchaSolved = false;
let isSolvingCaptcha = false;

function assertLocalTarget(url) {
    const hostname = new URL(url).hostname;
    const allowedHosts = new Set(['localhost', '127.0.0.1', '0.0.0.0']);

    if (!allowedHosts.has(hostname)) {
        console.error('Refusing to run: this demo attack is limited to localhost only.');
        console.error(`Received target host: ${hostname}`);
        process.exit(1);
    }
}

function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function requestJson(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            'x-forwarded-for': ATTACK_IP,
            ...(options.headers || {})
        }
    });
    const text = await response.text();
    let body = {};

    try {
        body = text ? JSON.parse(text) : {};
    } catch {
        body = { raw: text.slice(0, 120) };
    }

    return { response, body };
}

function solveQuestion(question) {
    const parts = question.split('+').map((part) => Number(part.trim()));
    return String(parts.reduce((sum, value) => sum + value, 0));
}

async function solveCaptcha() {
    if (isSolvingCaptcha || captchaSolved) return;

    isSolvingCaptcha = true;

    try {
        const challenge = await requestJson(captchaUrl);
        if (!challenge.body.question) {
            throw new Error('Captcha question was not returned');
        }

        const answer = solveQuestion(challenge.body.question);
        const result = await requestJson(captchaUrl, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ answer })
        });

        if (!result.response.ok) {
            throw new Error(result.body.message || 'Captcha failed');
        }

        captchaSolved = true;
        console.log(`\nCaptcha solved: ${challenge.body.question} = ${answer}`);
    } catch (error) {
        errorCount++;
        console.log(`\nCaptcha error: ${error instanceof Error ? error.message : 'unknown error'}`);
    } finally {
        isSolvingCaptcha = false;
    }
}

async function resetDemoIp() {
    await requestJson(unblockUrl, {
        method: 'POST',
        body: JSON.stringify({ ip: ATTACK_IP })
    });
}

async function sendAttackRequest() {
    const { response, body } = await requestJson(targetUrl);

    if (response.status === 200) {
        allowedCount++;
        process.stdout.write('.');
        return true;
    }

    if (response.status === 429 || body.captchaRequired) {
        captchaCount++;
        process.stdout.write('C');
        await solveCaptcha();
        return true;
    }

    if (response.status === 403) {
        blockedCount++;
        process.stdout.write('B');
        return false;
    }

    errorCount++;
    process.stdout.write('?');
    return true;
}

async function main() {
    assertLocalTarget(baseUrl);
    await resetDemoIp();

    console.log(`Safe local attack simulation started: ${targetUrl}`);
    console.log(`Spoofed demo IP: ${ATTACK_IP}`);
    console.log('Legend: . allowed, C captcha required, B blocked');

    while (blockedCount === 0) {
        const shouldContinue = await sendAttackRequest();

        if (!shouldContinue) break;
        await wait(REQUEST_DELAY_MS);
    }

    console.log('\n\nSimulation finished.');
    console.log(`Allowed: ${allowedCount}`);
    console.log(`Captcha required: ${captchaCount}`);
    console.log(`Blocked: ${blockedCount}`);
    console.log(`Errors: ${errorCount}`);
    console.log('Open the dashboard to show logs, captcha checks, and the blocked IP list.');
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
