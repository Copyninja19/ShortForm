import { readFile } from "node:fs/promises";

const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
const lightBlock = css.match(/:root\s*\{([^}]*)\}/)?.[1];
const darkBlock = css.match(/:root\.dark\s*\{([^}]*)\}/)?.[1];
if (!lightBlock || !darkBlock)
  throw new Error("Could not find both :root and :root.dark theme blocks.");

function parseVariables(block, theme) {
  const vars = new Map();
  for (const [, name, raw] of block.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
    const value = raw.trim();
    if (new RegExp(`var\\(\\s*--${name}(?:\\s*[,)]|\\s*\\))`).test(value)) {
      throw new Error(`${theme}: --${name} references itself (${value}).`);
    }
    vars.set(name, value);
  }
  return vars;
}

const themes = {
  light: parseVariables(lightBlock, "light"),
  dark: parseVariables(darkBlock, "dark"),
};
const used = new Set(
  [...css.matchAll(/var\(\s*--([\w-]+)/g)].map((match) => match[1]),
);
let failed = false;
for (const [theme, vars] of Object.entries(themes)) {
  for (const name of used) {
    if (!vars.has(name)) {
      console.error(
        `${theme}: missing CSS variable --${name}, used in styles.css.`,
      );
      failed = true;
    }
  }
}

function resolve(name, vars, seen = new Set()) {
  if (seen.has(name))
    throw new Error(`Circular CSS variable reference: --${name}`);
  seen.add(name);
  const value = vars.get(name);
  if (!value) throw new Error(`Missing CSS variable --${name}`);
  const ref = value.match(/^var\(\s*--([\w-]+)\s*\)$/);
  return ref ? resolve(ref[1], vars, seen) : value;
}

function rgb(value) {
  const hex = value.match(/^#([\da-f]{3}|[\da-f]{6})$/i)?.[1];
  if (hex) {
    const full =
      hex.length === 3 ? [...hex].map((digit) => digit + digit).join("") : hex;
    return [0, 2, 4].map((index) => parseInt(full.slice(index, index + 2), 16));
  }
  const channels = value.match(
    /^rgba?\(\s*([\d.]+)[, ]+\s*([\d.]+)[, ]+\s*([\d.]+)/i,
  );
  if (channels) return channels.slice(1).map(Number);
  throw new Error(`Unsupported contrast color: ${value}`);
}

function luminance(value) {
  return rgb(value)
    .map((channel) => channel / 255)
    .map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    )
    .reduce(
      (sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index],
      0,
    );
}
function contrast(foreground, background) {
  const a = luminance(foreground),
    b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const tokenPairs = [
  ["text on bg", "text", "bg"],
  ["text on surface", "text", "surface"],
  ["mute on bg", "mute", "bg"],
  ["mute on surface", "mute", "surface"],
  ["mute2 on surface", "mute2", "surface"],
  ["inkfg on ink", "ink-fg", "ink"],
  ["acc on surface", "acc", "surface"],
  ["acc on bg", "acc", "bg"],
];
const fixedPairs = [
  ["#fff on coral button #c93c28", "#fff", "#c93c28"],
  ["#fff on coral button #a82d1c", "#fff", "#a82d1c"],
  ["#fff on CTA #c83b27", "#fff", "#c83b27"],
  ["#fff on CTA #a42b1a", "#fff", "#a42b1a"],
];

for (const [theme, vars] of Object.entries(themes)) {
  for (const [label, foreground, background] of tokenPairs) {
    try {
      const ratio = contrast(
        resolve(foreground, vars),
        resolve(background, vars),
      );
      if (ratio < 4.5) {
        console.error(
          `${theme}: ${label} is ${ratio.toFixed(2)}:1 (needs 4.5:1).`,
        );
        failed = true;
      } else console.log(`${theme}: ${label} ${ratio.toFixed(2)}:1`);
    } catch (error) {
      console.error(`${theme}: ${label}: ${error.message}`);
      failed = true;
    }
  }
  for (const [label, foreground, background] of fixedPairs) {
    const ratio = contrast(foreground, background);
    if (ratio < 4.5) {
      console.error(
        `${theme}: ${label} is ${ratio.toFixed(2)}:1 (needs 4.5:1).`,
      );
      failed = true;
    } else console.log(`${theme}: ${label} ${ratio.toFixed(2)}:1`);
  }
}
if (failed) process.exit(1);
console.log("Contrast and CSS variable checks passed.");
