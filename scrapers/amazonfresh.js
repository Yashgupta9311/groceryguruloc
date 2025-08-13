import puppeteer from 'puppeteer';
import puppeteerex from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';

puppeteerex.use(StealthPlugin());

export async function scrapeamazonfresh(search) {

    const url = `https://www.amazon.in/s?k=${encodeURIComponent(search)}&i=nowstore`;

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
    await page.waitForSelector('div.a-section.a-spacing-base')


    const products = await page.$$eval('div.a-section.a-spacing-base', (items) => {
        return items.map(item => {
            const title = item.querySelector('h2.a-size-base-plus span')?.innerText || '';
            const price = item.querySelector('span.a-price > span.a-offscreen')?.innerText || '';
            const weightMatch = title.match(/(\d+\s?(kg|g|ml|L))/i);
            const weight = weightMatch ? weightMatch[1] : '';
            const image = item.querySelector('img.s-image')?.src || '';
            const link = item.querySelector('a.a-link-normal')?.href || 'null';

            return {
              
                title,
                price,
                weight,
                image,
                link
            };
        });
    });


    await browser.close();
    return products
}
