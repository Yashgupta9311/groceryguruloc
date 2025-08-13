import puppeteer from 'puppeteer';

export async function scrapezeptosupersaver(search) {
  const url = `https://www.zeptonow.com/search?query=${encodeURIComponent(search)}`;
  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();

  await page.setViewport({ width: 1200, height: 800 });
  await page.setUserAgent(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/111.0.0.0 Safari/537.36"
  );

  await page.goto(url, { waitUntil: 'networkidle2' });

    await page.waitForSelector('button.w-full'),
    await page.click('button.w-full')

    await page.waitForSelector('div[data-variant="super-saver"]')

  // Wait for supersaver cards
  await page.waitForSelector('div[data-variant="super-saver"]');

  const products = await page.$$eval('div[data-variant="super-saver"]', (cards) => {
    return cards.map(card => {
      const title = card.querySelector('div[data-slot-id="ProductName"] span')?.innerText.trim() || '';
      const price = card.querySelector('div[data-slot-id="SuperSaverPrice"] div:nth-child(1)')?.innerText.replace('₹', '').trim() || '';
      const mrp = card.querySelector('div[data-slot-id="SuperSaverPrice"] div:nth-child(2) span')?.innerText.replace('₹', '').trim() || price;
      const weight = card.querySelector('div[data-slot-id="PackSize"] span')?.innerText.trim() || '';
      const image = card.querySelector('img')?.src || '';
      const link = "https://www.zeptonow.com" + (card.closest('a')?.getAttribute('href') || '');

      return {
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
  return products;
}
