// node tools/emeraldbay/karst/tide.mjs [hole] : a hole from its back tee at high tide, to out/tide-N.jpg (the review page opens at low)
import { openCourse, goHole } from '../../review/page.mjs';
const n = +(process.argv[2] || 3), { browser, page: pg, errs } = await openCourse('karst', { width: 960, height: 443, clean: true, init: () => {} });
await pg.evaluate(() => { const b = [...document.querySelectorAll('#suRolls button')].find(e => /high/i.test(e.textContent)); if (b) b.click(); return !!b; }).then(v => console.log('high tide picked', v));
await goHole(pg, n); await pg.evaluate(() => { window.__pose = null; __advance(1); });
await pg.screenshot({ path: new URL(`./out/tide-${n}.jpg`, import.meta.url).pathname, quality: 90, type: 'jpeg' }); console.log('errors', errs); await browser.close();
