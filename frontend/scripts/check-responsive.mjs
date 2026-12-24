import { createServer } from "vite";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, access } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const candidates = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].filter(Boolean);
let executable;
for (const path of candidates) {
  try { await access(path); executable = path; break; } catch {}
}
if (!executable) throw new Error("Set CHROME_PATH to a Chrome or Edge executable.");
const profile = await mkdtemp(join(tmpdir(), "shortform-layout-"));
const vite = await createServer({ server: { host: "127.0.0.1", port: 5179 } });
let browser, socket;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
try {
  await vite.listen();
  browser = spawn(executable, ["--headless=new", "--disable-gpu", "--no-sandbox", "--no-first-run", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
  let port;
  for (let i = 0; i < 100; i++) {
    try { port = (await readFile(join(profile, "DevToolsActivePort"), "utf8")).split("\n")[0]; break; } catch { await pause(100); }
  }
  if (!port) throw new Error("Browser did not start.");
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(pages.find((page) => page.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let sequence = 0;
  const pending = new Map();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    const callback = pending.get(message.id);
    if (callback) { pending.delete(message.id); message.error ? callback.reject(message.error) : callback.resolve(message.result); }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  await send("Page.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `
    window.fetch = async (url) => {
      const path = String(url);
      const links = [{short_code:"example", original_url:"https://example.com/" + "long".repeat(60), click_count:123, unique_visitors:45, created_at:"2026-01-01", expires_at:null}];
      const data = path.includes("/auth/me") ? {user:{id:1,name:"Test"}} :
        path.includes("/my-urls") ? {urls:links,pagination:{total:1,totalPages:1}} :
        path.includes("/top-links") ? links :
        path.includes("/analytics/link/") ? links[0] :
        {total_links:1,total_clicks:123,unique_visitors:45,daily:Array.from({length:7},(_,i)=>({day:"2026-01-0"+(i+1),clicks:i*3}))};
      return new Response(JSON.stringify(data), {status:200,headers:{"Content-Type":"application/json"}});
    };
  ` });
  for (const width of [375, 412, 768, 1280]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: `http://127.0.0.1:${vite.config.server.port}/` });
    for (let i = 0; i < 50 && !(await evaluate("!!document.querySelector('.design-header')")); i++) await pause(100);
    await pause(300);
    for (const theme of ["light", "dark"]) {
      await evaluate(`if(document.documentElement.dataset.theme !== "${theme}") document.querySelector(".theme-toggle").click()`);
      for (const view of ["Overview", "My links", "Analytics"]) {
        await evaluate(`if(innerWidth < 760 && !document.querySelector(".mobile-navigation")) document.querySelector(".mobile-menu-toggle").click()`);
        await pause(100);
        await evaluate(`(() => { const nav = document.querySelector(innerWidth < 760 ? ".mobile-navigation" : ".design-nav"); [...nav.querySelectorAll("button")].find(b=>b.textContent.trim() === ${JSON.stringify(view)}).click(); })()`);
        await pause(200);
        const metrics = await evaluate(`({width:innerWidth, scroll:document.documentElement.scrollWidth, offenders:[...document.querySelectorAll("body *")].filter(e=>e.getBoundingClientRect().right > innerWidth + 1 && getComputedStyle(e).position !== "absolute" && getComputedStyle(e).display !== "none").slice(0,5).map(e=>e.className?.baseVal ?? e.className)})`);
        assert.ok(metrics.scroll <= width, `${width} ${theme} ${view}: ${JSON.stringify(metrics)}`);
      }
    }
    console.log(`${width}px passed in light and dark across all views`);
  }
} finally {
  socket?.close();
  browser?.kill();
  await vite.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
}
