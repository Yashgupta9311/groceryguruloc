import puppeteer from 'puppeteer';
import puppeteerex from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';

puppeteerex.use(StealthPlugin());

export async function scrapebbnow(search) {

const url = `https://www.bigbasket.com/ps/?q=${encodeURIComponent(search)}`;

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
await page.waitForSelector('div[class*="SKUDeck___StyledDiv"]')


const products = await page.$$eval('div[class*="SKUDeck___StyledDiv"]', (items) => {
  return items.map(item => {
    const label = item.querySelector('span[class*="BrandName"]')?.innerText || '';
    const ftitle = item.querySelector('h3.block')?.innerText || '';
    const title=`${label} ${ftitle}`.trim()
    const price = item.querySelector('span[class*="Pricing___StyledLabel"]')?.innerText || '';
    const mrp = item.querySelector('span[class*="Pricing___StyledLabel2"]')?.innerText || '';
    const weight = 
    item.querySelector('span.truncate')?.innerText || 
    item.querySelector('span[class*="PackChanger"]')?.innerText || 
    '';
    const image = item.querySelector('img')?.src || '';
    const link = item.querySelector('a.h-full')?.href || 'null';

    return {
      // label,
      title,
      price,
      mrp,
      weight,
      image,
      link
    };
  });
});


await browser.close();
return products
}
