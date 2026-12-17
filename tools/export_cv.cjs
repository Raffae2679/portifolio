const fs = require('node:fs/promises');
const path = require('node:path');
const { launch } = require('./browser.cjs');

(async () => {
  const browser = await launch();
  try {
    const base = process.env.PORTFOLIO_URL || 'http://localhost:5500';
    await browser.navigate(`${base}/curriculo.html`);
    await browser.cdp('Emulation.setEmulatedMedia', { media: 'print' });
    const output = await browser.cdp('Page.printToPDF', {
      printBackground: true, preferCSSPageSize: true, displayHeaderFooter: false
    });
    const filename = path.join(__dirname, '..', 'curriculo-raffael-morais.pdf');
    await fs.writeFile(filename, Buffer.from(output.data, 'base64'));
    console.log(`Public CV saved: ${filename}`);
  } finally { browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
