// Playwright where it is installed. Where only a Chrome is, the few calls that tex.cjs needs, made with that.
try { module.exports = require('playwright'); } catch {
  const { spawnSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
  const run = (program, args) => { const r = spawnSync(program, args, { encoding: 'utf8' }); return !r.error && r.status === 0 ? null : r.error?.message ?? r.stderr; };
  const chrome = [process.env.OPEN_CAPTIONS_CHROME, 'studio-chrome', 'chromium', 'google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((c) => c && run(c, ['--version']) === null);
  if (!chrome) throw new Error('No Chrome found: put its path in OPEN_CAPTIONS_CHROME.');
  const newPage = async ({ viewport }) => {
    let size = viewport, html = '';
    return {
      setViewportSize: async (s) => { size = s; }, setContent: async (h) => { html = h; }, evaluate: async () => {},
      screenshot: async ({ path: to }) => {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tex-')), page = path.join(dir, 'page.html'), png = path.join(dir, 'page.png');
        fs.writeFileSync(page, `<!doctype html><meta charset="utf-8">${html}`);
        const failed = run(chrome, ['--headless', '--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1', '--virtual-time-budget=2000', `--window-size=${size.width},${size.height}`, `--screenshot=${png}`, `file://${page}`])
          ?? run('ffmpeg', ['-v', 'error', '-y', '-i', png, '-q:v', '2', to]);
        fs.rmSync(dir, { recursive: true });
        if (failed !== null) throw new Error(failed);
      },
    };
  };
  module.exports = { chromium: { launch: async () => ({ newPage, close: async () => {} }) } };
}
