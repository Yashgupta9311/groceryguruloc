import puppeteer from 'puppeteer';
import puppeteerex from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';

puppeteerex.use(StealthPlugin());

export async function scrapeblinkit(search) {
const url = `https://blinkit.com/s/?q=${encodeURIComponent(search)}`;

const browser = await puppeteer.launch();
const page = await browser.newPage();

await page.setUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/111.0.0.0 Safari/537.36");


await page.goto(url, { waitUntil: 'networkidle2' });

await page.waitForSelector('div[role="button"][tabindex="0"]')

const products = await page.$$eval('div[role="button"][tabindex="0"]', (items) => {
  return items.map(item => {
    const title = item.querySelector('div.tw-text-300.tw-font-semibold.tw-line-clamp-2')?.innerText || '';
    const price = item.querySelector('div.tw-text-200.tw-font-semibold')?.innerText || 'null';
    const weight = item.querySelector('div.tw-text-200.tw-font-medium')?.innerText || 'null';
    const image = item.querySelector('div.tw-overflow-hidden.tw-flex.tw-flex-col img')?.src || '';
const link=""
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
