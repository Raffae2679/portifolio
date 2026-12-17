const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const { launch, waitFor, delay } = require('../tools/browser.cjs');

const base = process.env.PORTFOLIO_URL || 'http://localhost:5500';
const output = process.env.LOCALAPPDATA
  ? path.join(process.env.LOCALAPPDATA, 'Temp', 'opencode', 'portfolio-validation')
  : path.join(require('node:os').tmpdir(), 'portfolio-validation');

(async () => {
  await fs.mkdir(output, { recursive: true });
  const browser = await launch();
  try {
    await browser.viewport(1440, 1000);
    await browser.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `
      window.__metrics = { lcp:0, cls:0, longTasks:0 };
      new PerformanceObserver(list => list.getEntries().forEach(e => window.__metrics.lcp=e.startTime))
        .observe({type:'largest-contentful-paint',buffered:true});
      new PerformanceObserver(list => list.getEntries().forEach(e => {if(!e.hadRecentInput) window.__metrics.cls+=e.value}))
        .observe({type:'layout-shift',buffered:true});
      new PerformanceObserver(list => window.__metrics.longTasks+=list.getEntries().length)
        .observe({type:'longtask',buffered:true});
    ` });
    await browser.navigate(`${base}/`);
    await delay(2200);
    const initial = await browser.evaluate(`({
      ...window.__metrics,
      requests:performance.getEntriesByType('resource').filter(r=>!r.name.includes('__reload')).length,
      transferBytes:performance.getEntriesByType('resource').reduce((sum,r)=>sum+r.transferSize,0)
    })`);
    console.log('Local initial-load measurements (not Lighthouse or field INP):', initial);
    assert.equal(await browser.evaluate('document.documentElement.lang'), 'pt-BR');
    assert.equal(await browser.evaluate('document.querySelectorAll("h1").length'), 1);
    assert.equal(await browser.evaluate('document.querySelectorAll("script[src^=\\"http\\"]").length'), 0);
    await browser.screenshot(path.join(output, 'desktop.png'));

    for (let i=0; i<5; i++) await browser.click('[data-flow-play]');
    assert.equal(await browser.evaluate('document.querySelectorAll(".flow-active").length'), 1);
    assert.match(await browser.evaluate('document.querySelector("[data-flow-status]").textContent'), /Entrada/);
    for (const details of ['#deflexai', '#autodoc', '#diario-at']) {
      await browser.click(`${details} .case-study > summary`);
      assert.equal(await browser.evaluate(`document.querySelector('${details} details').open`), true);
    }
    await browser.click('.project-archive > summary');
    for (const [category,count] of [['frontend',3],['backend',2],['dados',2],['todos',7]]) {
      await browser.click(`[data-filter="${category}"]`);
      assert.equal(await browser.evaluate('document.querySelectorAll(".archive-project:not([hidden])").length'), count);
      assert.equal(await browser.evaluate('document.querySelectorAll(".archive-filters [aria-pressed=true]").length'), 1);
    }
    await browser.click('[data-filter="dados"]');
    assert.match(await browser.evaluate('location.search'), /area=dados/);
    await browser.click('[data-filter="todos"]');
    for (let i=1; i<=4; i++) await browser.click(`.previous-experience details:nth-of-type(${i}) summary`);
    assert.equal(await browser.evaluate('document.querySelectorAll(".previous-experience details[open]").length'), 4);
    console.log('Project cases, deterministic DeflexAI pipeline, filters and career details: OK');

    const ids = await browser.evaluate('[...document.querySelectorAll("main section[id]")].map(s=>s.id)');
    for (const width of [320,375,390,640,768,899,900,1024,1440,1920]) {
      await browser.viewport(width, width<640?844:1000, width<640);
      for (const id of ids) {
        await browser.evaluate(`document.querySelector('#${id}').scrollIntoView({block:'start',behavior:'instant'})`);
        assert.equal(await browser.evaluate('document.documentElement.scrollWidth <= innerWidth'), true, `Page overflow at ${width}px in ${id}`);
      }
      if ([390,768,1440].includes(width)) {
        await delay(200);
        for (const id of ['projetos','sobre','trajetoria','formacao','lab','contato']) {
          await browser.evaluate(`document.querySelector('#${id}').scrollIntoView({block:'start',behavior:'instant'})`);
          await delay(700);
          await browser.screenshot(path.join(output, `${id}-${width}.png`), `#${id}`);
        }
      }
    }
    await waitFor(() => browser.evaluate('[...document.images].every(i=>i.complete && i.naturalWidth>0)'));
    assert.equal(await browser.evaluate('[...document.images].every(i=>i.hasAttribute("alt") && i.width>0)'), true);
    console.log('All sections at 10 viewport widths; real images loaded without horizontal overflow: OK');

    // Readability and actual foreground/background contrast, including opened disclosures.
    const contrastFailures = await browser.evaluate(`(() => {
      function parse(value) { return value.match(/[\\d.]+/g)?.map(Number) || []; }
      function luminance(rgb) { return rgb.slice(0,3).map(n=>{n/=255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4}).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0); }
      const failures=[];
      for(const el of document.querySelectorAll('p,h1,h2,h3,h4,a,button,small,span,li,summary,figcaption')) {
        if(!el.checkVisibility({checkVisibilityCSS:true}) || ![...el.childNodes].some(n=>n.nodeType===3 && n.textContent.trim()))continue;
        const style=getComputedStyle(el), color=parse(style.color);
        if(!color.length)continue;
        let parent=el, bg=[];
        while(parent) {
          const c=parse(getComputedStyle(parent).backgroundColor);
          if(c.length>=3 && (c[3]===undefined || c[3]===1)){bg=c;break;}
          parent=parent.parentElement;
        }
        if(!bg.length)bg=[12,16,17];
        const [a,b]=[luminance(color),luminance(bg)].sort((a,b)=>b-a);
        const ratio=(a+.05)/(b+.05);
        const large=parseFloat(style.fontSize)>=24 || (parseFloat(style.fontSize)>=18.66 && Number(style.fontWeight)>=700);
        if(ratio < (large?3:4.5)) failures.push({text:el.textContent.trim().slice(0,70),ratio:Math.round(ratio*100)/100});
      }
      return failures;
    })()`);
    assert.deepEqual(contrastFailures, []);
    console.log('Rendered text contrast checks: OK');

    await browser.viewport(390,844,true);
    await browser.evaluate('scrollTo({top:0,behavior:"instant"})');
    await browser.evaluate('document.querySelector(".menu-toggle").focus()');
    const space = type => browser.cdp('Input.dispatchKeyEvent',{type,key:' ',code:'Space',windowsVirtualKeyCode:32,...(type==='keyDown'?{text:' '}: {})});
    await space('keyDown'); await space('keyUp');
    await waitFor(()=>browser.evaluate('document.querySelector(".menu-toggle").getAttribute("aria-expanded")'),v=>v==='true');
    await browser.screenshot(path.join(output, 'mobile-menu.png'));
    await browser.cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    assert.equal(await browser.evaluate('document.activeElement.className'),'menu-toggle');
    assert.equal(await browser.evaluate('document.querySelector(".menu-toggle").getAttribute("aria-expanded")'),'false');
    await browser.click('.menu-toggle');
    await browser.click('.nav-links [href="#formacao"]');
    assert.equal(await browser.evaluate('document.querySelector(".menu-toggle").getAttribute("aria-expanded")'),'false');
    const tree = await browser.cdp('Accessibility.getFullAXTree');
    assert.ok(tree.nodes.some(n=>n.role?.value==='button' && n.name?.value==='Menu'));
    await browser.cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    assert.equal(await browser.evaluate('getComputedStyle(document.querySelector(".hero h1 span")).animationName'),'none');
    assert.equal(await browser.evaluate('getComputedStyle(document.documentElement).scrollBehavior'),'auto');
    await browser.cdp('Browser.grantPermissions',{origin:base,permissions:['clipboardReadWrite','clipboardSanitizedWrite']});
    await browser.click('[data-copy-email]');
    await waitFor(()=>browser.evaluate('document.querySelector("[data-copy-status]").textContent'));
    assert.equal(await browser.evaluate('navigator.clipboard.readText()'),'raffael.dutra23@gmail.com');
    console.log('Native keyboard controls, mobile menu, AX labels, reduced motion and copy: OK');

    // Validate every referenced local URL without navigating away from the site.
    const local = await browser.evaluate(`[...new Set([...document.querySelectorAll('[href],[src]')].flatMap(el=>[el.getAttribute('href'),el.getAttribute('src')]).filter(v=>v && !v.startsWith('#') && !/^(https?:|mailto:)/.test(v)))]`);
    for (const url of local) {
      const response = await fetch(new URL(url,`${base}/`),{method:'HEAD'});
      assert.equal(response.status,200, `Missing asset: ${url}`);
    }
    for(const url of ['Profile.pdf','src/img/projetos/img-tt.png','src/css/%2e%2e%2f%2e%2e%2fProfile.pdf','src/css/%2e%2e%5c%2e%2e%5cProfile.pdf','tools/dev_server.py']) {
      assert.equal((await fetch(`${base}/${url}`)).status,404, `Private file leaked: ${url}`);
    }
    console.log('Internal links, assets, CV download, private paths and encoded traversal: OK');

    await browser.navigate(`${base}/curriculo.html`);
    assert.equal(await browser.evaluate('document.documentElement.scrollWidth <= innerWidth'),true);
    assert.match(await browser.evaluate('document.body.textContent'),/Graduação concluída; colação de grau prevista para 2027/);
    await browser.cdp('Emulation.setScriptExecutionDisabled',{value:true});
    await browser.navigate(`${base}/`);
    assert.equal(await browser.evaluate('getComputedStyle(document.querySelector(".nav-links")).display')!=='none',true);
    assert.equal(await browser.evaluate('document.querySelector(".project-archive").open'),true);
    assert.equal(await browser.evaluate('document.querySelectorAll(".archive-project:not([hidden])").length'),7);
    assert.deepEqual(browser.errors,[]);
    assert.deepEqual(browser.failures,[]);
    console.log('No-JavaScript navigation, full archive fallback, console and resource errors: OK');
    console.log(`Screenshots: ${output}`);
  } finally { browser.close(); }
})().catch(error=> { console.error(error); process.exitCode=1; });
