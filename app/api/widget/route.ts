import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: Request) {
    const { searchParams, origin } = new URL(request.url);
    const domain = searchParams.get('domain') || '';
    const key = searchParams.get('key') || '';
    const site = domain ? db.getSiteByDomain(domain) : undefined;

    if (!site || !site.verified || site.apiKey !== key) {
        return new NextResponse('console.warn("Server Monitor widget: domain is not verified.");', {
            status: 403,
            headers: {
                'Content-Type': 'application/javascript; charset=utf-8',
                'Cache-Control': 'no-store'
            }
        });
    }

    const payload = JSON.stringify({
        endpoint: `${origin}/api/target?domain=${encodeURIComponent(site.domain)}&key=${encodeURIComponent(site.apiKey)}`,
        captchaEndpoint: `${origin}/api/captcha?domain=${encodeURIComponent(site.domain)}&key=${encodeURIComponent(site.apiKey)}`
    });

    const script = `
(function () {
  var config = ${payload};
  var overlayId = "server-monitor-captcha";

  var removeCaptcha = function () {
    var existing = document.getElementById(overlayId);
    if (existing) existing.remove();
  };

  var showCaptcha = function () {
    if (document.getElementById(overlayId)) return;

    fetch(config.captchaEndpoint, { method: "GET", mode: "cors", cache: "no-store" })
      .then(function (response) { return response.json(); })
      .then(function (data) {
        if (!data.success) return;

        var wrap = document.createElement("div");
        wrap.id = overlayId;
        wrap.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:rgba(9,9,11,.58);display:flex;align-items:center;justify-content:center;font-family:Arial,sans-serif;";
        wrap.innerHTML = '' +
          '<form style="width:min(360px,calc(100vw - 32px));background:#fff;color:#111;border-radius:10px;border:1px solid #ddd;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.25)">' +
          '<div style="font-size:18px;font-weight:700;margin-bottom:8px">Security check</div>' +
          '<div style="font-size:14px;color:#52525b;margin-bottom:14px">Too many requests were detected from your IP. Solve this to continue.</div>' +
          '<label style="display:block;font-size:13px;font-weight:700;margin-bottom:6px">' + data.question + ' =</label>' +
          '<input name="answer" autocomplete="off" inputmode="numeric" style="box-sizing:border-box;width:100%;height:40px;border:1px solid #d4d4d8;border-radius:8px;padding:0 10px;font-size:16px" />' +
          '<button type="submit" style="width:100%;height:40px;margin-top:12px;border:0;border-radius:8px;background:#18181b;color:#fff;font-weight:700;cursor:pointer">Verify</button>' +
          '<div data-error style="min-height:18px;margin-top:10px;color:#b91c1c;font-size:13px"></div>' +
          '</form>';

        var form = wrap.querySelector("form");
        var input = wrap.querySelector("input");
        var error = wrap.querySelector("[data-error]");

        form.addEventListener("submit", function (event) {
          event.preventDefault();
          error.textContent = "";

          fetch(config.captchaEndpoint, {
            method: "POST",
            mode: "cors",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ answer: input.value })
          })
            .then(function (response) { return response.json().then(function (body) { return { ok: response.ok, body: body }; }); })
            .then(function (result) {
              if (!result.ok) {
                error.textContent = result.body.message || "Captcha failed.";
                return;
              }

              removeCaptcha();
              send();
            })
            .catch(function () {
              error.textContent = "Captcha check failed.";
            });
        });

        document.body.appendChild(wrap);
        input.focus();
      });
  };

  var send = function () {
    try {
      var url = config.endpoint + "&path=" + encodeURIComponent(window.location.pathname);
      fetch(url, { method: "GET", mode: "cors", cache: "no-store", credentials: "omit" })
        .then(function (response) {
          if (response.status === 429) {
            showCaptcha();
          }
        });
    } catch (error) {}
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", send, { once: true });
  } else {
    send();
  }
})();
`.trim();

    return new NextResponse(script, {
        headers: {
            'Content-Type': 'application/javascript; charset=utf-8',
            'Cache-Control': 'public, max-age=300'
        }
    });
}
