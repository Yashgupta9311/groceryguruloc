import puppeteer from 'puppeteer';
import puppeteerex from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';

puppeteerex.use(StealthPlugin());

export async function scrapeswiggy(search) {
  const url = `https://www.swiggy.com/instamart/search?custom_back=true&query=${encodeURIComponent(search)}`;

  const browser = await puppeteer.launch();
  const page = await browser.newPage();

 await page.setUserAgent(
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36"
);
await page.setExtraHTTPHeaders({
  "accept-language": "en-US,en;q=0.9",
});


  await page.goto(url, { waitUntil: 'networkidle2' });

  await page.waitForSelector('div[class*="XjYJe"]')






  const products = await page.$$eval('div[class*="XjYJe"]', (items) => {
    return items.map(item => {

      const title = item.querySelector('div[class*="novMV"]')?.innerText || '';
      const price = item.querySelector('div[class*="sc-aXZVg jLtxeJ _1bWTz"]')?.innerText || '';
      const mrp = item.querySelector('div[class*="sc-aXZVg doVisW _2KTMQ"]')?.innerText || `${price}`;
      const weight = item.querySelector('div[class*="sc-aXZVg entQHA _3eIPt"]')?.innerText || '';
      const image = item.querySelector('img[class*="sc-kAyceB kaxKFF _1NxA5"]')?.src || '';
      const link=""
      // const link = item.querySelector('a.h-full')?.href || '';

      return {

        title,
        price,
        image,
        mrp,
        weight
      , link
      };
    });
  });


  await browser.close();
  return products
}
