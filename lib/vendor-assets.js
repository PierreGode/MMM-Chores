const VENDOR_PACKAGES = [
  "bootstrap",
  "bootstrap-icons",
  "chart.js",
  "sortablejs"
];

function getVendorFile(packageName, relativePath) {
  if (!VENDOR_PACKAGES.includes(packageName)) return null;
  return [packageName, relativePath].filter(Boolean).join("/");
}

module.exports = {
  VENDOR_PACKAGES,
  getVendorFile
};
