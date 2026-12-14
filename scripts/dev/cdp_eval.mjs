// usage: [SIZE=1920,1080] [DPR=2 for a high-density screen] [BASE=https://site] [REDUCE=1 for the reduced-motion setting] node cdp_eval.mjs <dist-dir> <expression-file> <page> [page...]
// Evaluate an async expression on built pages in real time.
import { spawn } from "node:child_process";
import { rmSync, readFileSync } from "node:fs";
const [dist, exprFile, ...pages] = process.argv.slice(2);
const PORT = Number(process.env.PORT || 4593),
  DBG = Number(process.env.DBG || 9334);
const SIZE = process.env.SIZE || "1280,900";
// BASE=https://example.com evaluates against a deployed site instead of the local build (pages are then paths such as 'about')
const BASE = process.env.BASE || `http://localhost:${PORT}`;
const expr = readFileSync(exprFile, "utf8");
const srv = spawn("python3", ["-m", "http.server", String(PORT), "--directory", dist], {
  stdio: "ignore",
});
const profile = `${dist}/../.cdpprofile-${Date.now()}`;
const chrome = spawn(
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    `--user-data-dir=${profile}`,
    `--remote-debugging-port=${DBG}`,
    `--window-size=${SIZE}`,
    ...(process.env.DPR ? [`--force-device-scale-factor=${process.env.DPR}`] : []),
    ...(process.env.REDUCE ? ["--force-prefers-reduced-motion"] : []),
    "about:blank",
  ],
  { stdio: "ignore" },
);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function retry(fn) {
  for (let i = 0; i < 40; i++) {
    try {
      return await fn();
    } catch {
      await sleep(250);
    }
  }
  throw new Error("chrome not reachable");
}
try {
  for (const page of pages) {
    const target = await retry(async () =>
      (await fetch(`http://localhost:${DBG}/json/new?${BASE}/${page}`, { method: "PUT" })).json(),
    );
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener("open", r));
    const res = await new Promise((resolve) => {
      setTimeout(() => resolve({ result: { result: { value: "TIMEOUT" } } }), 45000);
      ws.addEventListener("message", (m) => {
        const d = JSON.parse(m.data);
        if (d.id === 1) resolve(d);
      });
      setTimeout(
        () =>
          ws.send(
            JSON.stringify({
              id: 1,
              method: "Runtime.evaluate",
              params: { expression: expr, awaitPromise: true, returnByValue: true },
            }),
          ),
        2500,
      );
    });
    console.log(page.padEnd(34), res.result?.result?.value ?? JSON.stringify(res).slice(0, 300));
    ws.close();
    await fetch(`http://localhost:${DBG}/json/close/${target.id}`);
  }
} finally {
  chrome.kill();
  srv.kill();
  await sleep(500);
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {
    // Profile cleanup is best effort after stopping Chrome.
  }
}
