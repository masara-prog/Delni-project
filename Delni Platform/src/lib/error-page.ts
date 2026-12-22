// Shown by the server when a page cannot be rendered at all. Same look as the in-app error screen
// (components/StatusScreen.tsx), drawn with HTML and CSS only: the reload button is the one line of script.
export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <title>دلّني | حاول مجدداً</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="icon" href="/logo.png" type="image/png" />
    <style>
      * { box-sizing: border-box; }
      body { margin: 0; background: #F7F5F0; color: #0B1B2B; font: 15px/1.6 "Cairo", "Segoe UI", Tahoma, sans-serif; }
      .page { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 40px 16px; position: relative; overflow: hidden; }
      .blob { position: fixed; border-radius: 50%; pointer-events: none; animation: drift 14s ease-in-out infinite; }
      .blob.a { width: 480px; height: 480px; top: -160px; right: -130px; background: radial-gradient(circle, rgba(0,115,111,.16), transparent 65%); }
      .blob.b { width: 520px; height: 520px; bottom: -190px; left: -130px; background: radial-gradient(circle, rgba(217,107,39,.14), transparent 65%); animation-duration: 18s; animation-direction: reverse; }
      .card { position: relative; width: 100%; max-width: 400px; border-radius: 28px; background: #fff; text-align: center; padding: 28px 28px 24px;
        box-shadow: 0 0 0 1px rgba(0,0,0,.05), 0 30px 80px -40px rgba(11,27,43,.45); animation: rise .7s cubic-bezier(.2,.8,.2,1) both; }
      .logo { height: 44px; display: block; margin: 0 auto; }
      svg { width: 100%; max-width: 260px; height: auto; display: block; margin: 12px auto 0; }
      .dash { stroke-dasharray: 1 8; animation: dash 1.6s linear infinite; }
      .bus { offset-path: path("M20 66 C 70 66, 80 30, 135 34"); offset-rotate: 0deg; offset-distance: 100%; animation: drive 2.6s cubic-bezier(.45,0,.2,1) .3s both; }
      .sign { transform-box: fill-box; transform-origin: 50% 100%; animation: wobble 2.2s ease-in-out 2.2s infinite; }
      .flag { transform-box: fill-box; transform-origin: 0 50%; animation: wave 1.4s ease-in-out infinite; }
      .eyebrow { display: inline-block; margin-top: 8px; background: #E6F4F3; color: #00736F; border-radius: 999px; padding: 2px 10px; font-size: 10.5px; font-weight: 700; }
      h1 { margin: 10px 0 0; font-size: 19px; line-height: 1.4; font-weight: 800; }
      p.text { margin: 6px 0 0; color: #6B7A80; font-size: 13px; line-height: 1.8; }
      .actions { margin-top: 20px; display: flex; flex-direction: column; align-items: center; gap: 12px; }
      .btn { height: 44px; min-width: 190px; padding: 0 24px; border-radius: 999px; border: 0; font: inherit; font-size: 14px; font-weight: 700; cursor: pointer;
        background: #00736F; color: #fff; transition: background-color .15s, transform .1s; }
      .btn:hover { background: #0B4F57; } .btn:active { transform: scale(.97); }
      .quiet { font-size: 12.5px; font-weight: 600; color: #5B6B70; text-decoration: none; } .quiet:hover { color: #00736F; }
      @keyframes rise { from { opacity: 0; transform: translateY(18px) scale(.985); } to { opacity: 1; transform: none; } }
      @keyframes drift { 0%, 100% { transform: translate(0, 0) scale(1); } 50% { transform: translate(24px, 18px) scale(1.08); } }
      @keyframes dash { to { stroke-dashoffset: -36; } }
      @keyframes drive { 0% { offset-distance: 0%; } 70%, 100% { offset-distance: 100%; } }
      @keyframes wobble { 0%, 100% { transform: rotate(0); } 20% { transform: rotate(-6deg); } 40% { transform: rotate(5deg); } 60% { transform: rotate(-3deg); } 80% { transform: rotate(0); } }
      @keyframes wave { 0%, 100% { transform: skewY(0) scaleX(1); } 50% { transform: skewY(-6deg) scaleX(.9); } }
      @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; } }
    </style>
  </head>
  <body>
    <div class="blob a"></div><div class="blob b"></div>
    <div class="page">
      <div class="card">
        <img class="logo" src="/logo.png" alt="دلّني" />
          <svg viewBox="0 0 320 92" aria-hidden="true">
            <path class="dash" d="M20 66 C 70 66, 80 30, 135 34" fill="none" stroke="#00736F" stroke-width="3" stroke-linecap="round" />
            <path class="dash" d="M185 38 C 235 42, 250 70, 300 60" fill="none" stroke="#D96B27" stroke-opacity=".45" stroke-width="3" stroke-linecap="round" />
            <circle cx="20" cy="66" r="5" fill="#00736F" />
            <g transform="translate(160 36)"><g class="sign">
              <rect x="-15" y="-7" width="30" height="14" rx="4" fill="#fff" stroke="#D96B27" stroke-width="2" />
              <path d="M-10 -7 l6 14 M-1 -7 l6 14 M8 -7 l6 14" stroke="#D96B27" stroke-width="3" />
              <path d="M-11 7 v10 M11 7 v10" stroke="#5B6B70" stroke-width="2" stroke-linecap="round" />
            </g></g>
            <g class="bus"><g transform="translate(-14 -22)">
              <rect width="30" height="17" rx="5" fill="#00736F" />
              <rect x="4" y="4" width="7" height="5" rx="1.5" fill="#E6F4F3" /><rect x="13" y="4" width="7" height="5" rx="1.5" fill="#E6F4F3" />
              <rect x="22" y="4" width="5" height="7" rx="1.5" fill="#E6F4F3" />
              <circle cx="8" cy="18" r="3.2" fill="#0B1B2B" /><circle cx="23" cy="18" r="3.2" fill="#0B1B2B" />
            </g></g>
            <g transform="translate(300 60)">
              <path d="M0 0 V-30" stroke="#0B1B2B" stroke-width="2.2" stroke-linecap="round" />
              <path class="flag" d="M0 -30 h18 l-5 6 l5 6 h-18z" fill="#F59E0B" />
            </g>
          </svg>
          <span class="eyebrow">خلل مؤقت</span>
          <h1>تعذّر فتح الصفحة الآن</h1>
          <p class="text">حدث خلل مؤقت في الموقع. بياناتك محفوظة، أعد المحاولة بعد لحظات.</p>
          <div class="actions">
            <button class="btn" onclick="location.reload()">إعادة المحاولة</button>
            <a class="quiet" href="/">العودة إلى الرئيسية</a>
          </div>
      </div>
    </div>
  </body>
</html>`;
}
