import { createServer } from "vite";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, access, writeFile } from "node:fs/promises";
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
      if (path.includes("/auth/me") && location.search.includes("signedOut")) {
        return new Response(JSON.stringify({message:"Signed out"}), {status:401,headers:{"Content-Type":"application/json"}});
      }
      const links = [{short_code:"long".repeat(7), original_url:"https://example.com/" + "long".repeat(60), click_count:123, unique_visitors:45, created_at:"2026-01-01", expires_at:null}];
      const data = path.includes("/auth/me") ? {user:{id:1,name:"Long account name ".repeat(6)}} :
        path.includes("/my-urls") ? {urls:links,pagination:{total:1,totalPages:1}} :
        path.includes("/top-links") ? links :
        path.includes("/analytics/link/") ? links[0] :
        {total_links:1,total_clicks:123,unique_visitors:45,daily:Array.from({length:7},(_,i)=>({day:"2026-01-0"+(i+1),clicks:i*3}))};
      return new Response(JSON.stringify(data), {status:200,headers:{"Content-Type":"application/json"}});
    };
  ` });
  for (const width of [320, 375, 412, 768, 1024, 1280, 1366]) {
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
        if (view === "Overview") {
          if (process.argv.includes("--capture-layout") && [1024, 1280, 1366].includes(width)) {
            const metrics = await send("Page.getLayoutMetrics");
            const size = metrics.cssContentSize;
            const shot = await send("Page.captureScreenshot", {
              format: "png", captureBeyondViewport: true,
              clip: { x: 0, y: 0, width, height: Math.ceil(size.height), scale: 1 },
            });
            await writeFile(`dist/layout-${width}-${theme}.png`, Buffer.from(shot.data, "base64"));
          }
          const layout = await evaluate(`(() => {
            const title = document.querySelector(".top-link-title").getBoundingClientRect();
            const clicks = document.querySelector(".top-link-clicks").getBoundingClientRect();
            const alias = document.querySelector(".alias-wrap input").getBoundingClientRect();
            const prefix = document.querySelector(".alias-wrap > span").getBoundingClientRect();
            const wrap = document.querySelector(".alias-wrap").getBoundingClientRect();
            const nav = document.querySelector(".design-nav").getBoundingClientRect();
            const account = document.querySelector(".design-account").getBoundingClientRect();
            return { titleWidth: title.width, titleRight: title.right, clicksLeft: clicks.left,
              aliasWidth: alias.width, aliasFits: alias.left >= prefix.right && alias.right <= wrap.right,
              nav: [nav.left, nav.top, nav.right, nav.bottom],
              account: [account.left, account.top, account.right, account.bottom],
              headerFits: innerWidth < 760 || nav.bottom <= account.top || account.bottom <= nav.top ||
                nav.right <= account.left || account.right <= nav.left };
          })()`);
          assert.ok(layout.titleWidth > 0 && layout.titleRight <= layout.clicksLeft && layout.aliasWidth >= 90 &&
            layout.aliasFits && layout.headerFits,
            `${width} ${theme} overview layout: ${JSON.stringify(layout)}`);
        }
        if (width <= 600 && view === "Overview") {
          const fit = await evaluate(`(() => {
            const title = document.querySelector(".top-link-title");
            const sub = document.querySelector(".top-link-sub");
            const clicks = document.querySelector(".top-link-clicks");
            const alias = document.querySelector(".alias-wrap input");
            const prefix = document.querySelector(".alias-wrap > span");
            const wrap = document.querySelector(".alias-wrap");
            const inputRect = alias?.getBoundingClientRect();
            const prefixRect = prefix?.getBoundingClientRect();
            const wrapRect = wrap?.getBoundingClientRect();
            return { title: !!title && getComputedStyle(title).textOverflow === "ellipsis",
              sub: !!sub && getComputedStyle(sub).textOverflow === "ellipsis",
              clicks: !!clicks && clicks.getBoundingClientRect().right <= innerWidth,
              alias: !!alias && getComputedStyle(alias).fontSize === "16px" &&
                inputRect.width >= 90 && inputRect.left >= prefixRect.right &&
                inputRect.right <= wrapRect.right && wrapRect.right <= innerWidth };
          })()`);
          assert.ok(Object.values(fit).every(Boolean), `${width} ${theme}: ${JSON.stringify(fit)}`);
        }
      }
    }
    console.log(`${width}px passed in light and dark across all views`);
  }
  for (const width of [320, 375, 412, 1280]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: `http://127.0.0.1:${vite.config.server.port}/?signedOut=1` });
    for (let i = 0; i < 50 && !(await evaluate("!!document.querySelector('.design-header')")); i++) await pause(100);
    for (const theme of ["light", "dark"]) {
      await evaluate(`if(document.documentElement.dataset.theme !== "${theme}") document.querySelector(".theme-toggle").click()`);
      await pause(100);
      await evaluate(`(() => {
        if (innerWidth < 760) document.querySelector(".mobile-menu-toggle").click();
      })()`);
      await pause(100);
      await evaluate(`(() => {
        const buttons = document.querySelectorAll(innerWidth < 760 ? ".mobile-navigation button" : ".design-cta");
        [...buttons].find(button => button.textContent.trim() === (innerWidth < 760 ? "Create account" : "Get started")).click();
      })()`);
      await pause(100);
      const fields = await evaluate(`(() => {
        const dialog = document.querySelector(".auth-dialog");
        const bounds = dialog.getBoundingClientRect();
        return [...dialog.querySelectorAll("input")].map(input => {
          const rect = input.getBoundingClientRect();
          return {fits: rect.left >= bounds.left && rect.right <= bounds.right && bounds.right <= innerWidth,
            font: getComputedStyle(input).fontSize};
        });
      })()`);
      assert.equal(fields.length, 3);
      assert.ok(fields.every(field => field.fits && (width > 600 || field.font === "16px")),
        `${width} ${theme} account fields: ${JSON.stringify(fields)}`);
      await evaluate('document.querySelector(".dialog-close").click()');
      await pause(100);
    }
    console.log(`${width}px account fields passed in both themes`);
  }
} finally {
  socket?.close();
  browser?.kill();
  await vite.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
}
