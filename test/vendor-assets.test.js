const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const { VENDOR_PACKAGES, getVendorFile } = require("../lib/vendor-assets");

const projectRoot = path.resolve(__dirname, "..");

test("vendor packages expose only configured dependencies", () => {
  assert.deepEqual(VENDOR_PACKAGES, [
    "bootstrap",
    "bootstrap-icons",
    "chart.js",
    "sortablejs"
  ]);
  assert.equal(getVendorFile("express", "index.js"), null);
});

test("admin vendor URLs resolve to installed files", () => {
  const html = fs.readFileSync(path.join(projectRoot, "public/admin.html"), "utf8");
  const vendorUrls = [...html.matchAll(/(?:src|href)=["']vendor\/([^"']+)["']/g)]
    .map(match => match[1]);

  assert.ok(vendorUrls.length > 0);
  vendorUrls.forEach(url => {
    const packageName = url.split("/")[0];
    const relativePath = url.slice(packageName.length + 1);
    const configuredPath = getVendorFile(packageName, relativePath);
    assert.ok(configuredPath, `unconfigured vendor URL: ${url}`);
    const filePath = path.join(projectRoot, "node_modules", ...configuredPath.split("/"));
    assert.ok(fs.existsSync(filePath), `missing local vendor asset: ${filePath}`);
  });
});

test("Bootstrap Icons relative fonts resolve locally", () => {
  const cssPath = path.join(projectRoot, "node_modules/bootstrap-icons/font/bootstrap-icons.min.css");
  const css = fs.readFileSync(cssPath, "utf8");
  const fontUrls = [...css.matchAll(/url\(([^)]+)\)/g)]
    .map(match => match[1].replace(/["']/g, ""))
    .filter(url => !url.startsWith("data:") && !/^https?:/.test(url));

  assert.ok(fontUrls.length > 0);
  fontUrls.forEach(url => {
    const fontPath = path.resolve(path.dirname(cssPath), url.split("?")[0]);
    assert.ok(fs.existsSync(fontPath), `missing icon font: ${fontPath}`);
  });
});
