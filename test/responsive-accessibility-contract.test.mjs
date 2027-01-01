import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const html = await readFile(new URL("web/index.html", root), "utf8");
const css = await readFile(new URL("web/style.css", root), "utf8");

test("web shell declares a device-width viewport and semantic application landmarks", () => {
  assert.match(html, /<meta\s+name=["']viewport["']\s+content=["']width=device-width,\s*initial-scale=1["']/i);
  assert.match(html, /<aside\b[^>]*class=["'][^"']*sidebar/i);
  assert.match(html, /<main\b/i);
  assert.match(html, /id=["']app-shell["'][^>]*\binert\b[^>]*aria-hidden=["']true["']/i);
});

test("keyboard focus remains visible for primary controls", () => {
  assert.match(css, /button:focus-visible[^\{]*,\s*input:focus-visible[^\{]*,\s*select:focus-visible[^\{]*,\s*textarea:focus-visible/);
  assert.match(css, /outline:\s*(?!none)[^;]+/);
});

test("compact layouts have explicit tablet, phone, and narrow-phone breakpoints", () => {
  assert.match(css, /@media\s*\(max-width:\s*850px\)/);
  assert.match(css, /@media\s*\(max-width:\s*560px\)/);
  assert.match(css, /@media\s*\(max-width:\s*360px\)/);
  assert.match(css, /\.app-shell\s*\{\s*grid-template-columns:\s*1fr\s*;/);
  assert.match(css, /\.workspace-metrics,\s*\.workspace-shortcuts\s*\{\s*grid-template-columns:\s*minmax\(0,1fr\)/);
});

test("reduced-motion preference disables decorative workspace animation", () => {
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)[^{]*\{[^}]*\.workspace-avatar\s+\*\s*\{\s*animation:\s*none\s*!important/s);
});

test("dialogs and asynchronous status regions expose accessible semantics", () => {
  assert.match(html, /<dialog\b[^>]*id=["']secret-code-dialog["']/);
  assert.match(html, /id=["']auth-notice["'][^>]*role=["']status["']/);
  assert.match(html, /id=["']messages["'][^>]*aria-live=["']polite["']/);
});
