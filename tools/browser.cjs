// Optional browser test utility. Node 22+ and Edge/Chrome; no npm dependencies.
const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function waitFor(fn, predicate = Boolean, timeout = 12000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const value = await fn();
    if (predicate(value)) return value;
    await delay(70);
  }
  throw new Error(`Timeout: ${fn.toString().slice(0, 180)}`);
}

async function launch() {
  const root = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Temp', 'opencode') : os.tmpdir();
  const profile = await fs.mkdtemp(path.join(root, 'portfolio-browser-'));
  const executable = process.env.BROWSER_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const child = spawn(executable, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--disable-background-networking', '--window-size=1440,1000', 'about:blank'
  ], { stdio: 'ignore' });
  let launchError;
  child.on('error', error => { launchError = error; });
  const address = await waitFor(async () => {
    if (launchError) throw launchError;
    return fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '');
  });
  const pages = await (await fetch(`http://127.0.0.1:${address.split('\n')[0].trim()}/json/list`)).json();
  const socket = new WebSocket(pages.find(page => page.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  let id = 0;
  const pending = new Map();
  const errors = [];
  const failures = [];
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails);
    if (message.method === 'Network.responseReceived' && message.params.response.status >= 400) failures.push(message.params.response.url);
    if (!pending.has(message.id)) return;
    pending.get(message.id)(message);
    pending.delete(message.id);
  });
  const cdp = (method, params = {}) => new Promise((resolve, reject) => {
    id++;
    pending.set(id, message => message.error ? reject(message.error) : resolve(message.result));
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const output = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (output.exceptionDetails) throw new Error(output.exceptionDetails.exception?.description || output.exceptionDetails.text);
    return output.result.value;
  };
  await cdp('Runtime.enable');
  await cdp('Page.enable');
  await cdp('Network.enable');
  await cdp('Page.bringToFront');
  return {
    cdp, evaluate, errors, failures,
    click: selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`),
    async viewport(width, height = 950, mobile = false) {
      await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    },
    async navigate(url) {
      await cdp('Page.navigate', { url });
      await waitFor(() => evaluate('location.href').catch(() => ''), value => value === url || value === `${url}/`);
      await waitFor(() => evaluate('document.readyState').catch(() => ''), value => value === 'complete');
      await evaluate('document.fonts.ready');
    },
    async screenshot(filename, selector) {
      const options = { format: 'png', captureBeyondViewport: Boolean(selector) };
      if (selector) {
        options.clip = await evaluate(`(() => {
          const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
          return {x:Math.max(0,r.x+scrollX),y:Math.max(0,r.y+scrollY),width:r.width,height:r.height,scale:1};
        })()`);
      }
      const image = await cdp('Page.captureScreenshot', options);
      await fs.writeFile(filename, Buffer.from(image.data, 'base64'));
    },
    close() { socket.close(); child.kill(); }
  };
}

module.exports = { launch, waitFor, delay };
