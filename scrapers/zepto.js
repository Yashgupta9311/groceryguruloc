import puppeteer from "puppeteer";

export async function scrapezepto(search, location) {
  const browser = await puppeteer.launch({
headless:false,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  page.setDefaultNavigationTimeout(60000); // increase nav timeout

  await page.setUserAgent(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/117.0.0.0 Safari/537.36"
  );

  const delay = ms => new Promise(res => setTimeout(res, ms));

  // Auto-scroll until products stop loading
  async function autoScrollUntilEnd(page) {
    let prevCount = 0;
    let stableLoops = 0;
    while (stableLoops < 2) {
      const currentCount = await page.$$eval('div[data-variant="basic"]', items => items.length);
      if (currentCount === prevCount) {
        stableLoops++;
      } else {
        stableLoops = 0;
        prevCount = currentCount;
      }
      await page.evaluate(() => window.scrollBy(0, window.innerHeight));
      await delay(800);
    }
  }

  try {
    // 1. Set location
    await page.goto("https://www.zeptonow.com/", { waitUntil: "domcontentloaded" });
    await page.waitForSelector('button[aria-label="Select Location"]', { timeout: 10000 });
    await page.click('button[aria-label="Select Location"]');
    await page.waitForSelector('input[placeholder="Search a new address"]', { timeout: 10000 });
    await page.type('input[placeholder="Search a new address"]', location, { delay: 100 });
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await delay(3000);
    console.log(`Location set to: ${location}`);

    // 2. Go to search page
    const url = `https://www.zeptonow.com/search?query=${encodeURIComponent(search)}`;
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForSelector('div[data-variant="basic"]', { timeout: 20000 });

    // 3. Scroll fully until no new products load
    await autoScrollUntilEnd(page);

    // 4. Loosen price check – wait for SOME prices not ALL
    await page.waitForFunction(() => {
      const prices = document.querySelectorAll('div[data-slot-id="Price"] p');
      return prices.length > 0;
    }, { timeout: 15000 }).catch(() => console.warn("Price check skipped after timeout"));

    await delay(1500); // small buffer

    // 5. Scrape products
    let products = await page.$$eval('div[data-variant="basic"]', (items) =>
      items.map(item => {
        const title = item.querySelector('div[data-slot-id="ProductName"] span')?.innerText.trim() || "";

        let price = item.querySelector('div[data-slot-id="Price"] p')?.innerText.trim() || "null";
        let mrp = item.querySelector('div[data-slot-id="Price"] p:nth-child(2)')?.innerText.trim() || price;

        const offerText = item.querySelector('div._base_oilfk_1 span:last-child')?.innerText.trim() || "";
        const offerAmount = offerText.includes("₹") ? parseFloat(offerText.replace(/[₹,%]/g, '')) : null;

        const mrpNum = parseFloat(mrp.replace(/[₹,%]/g, '')) || 0;
        let priceNum = parseFloat(price.replace(/[₹,%]/g, '')) || 0;

        if (offerAmount !== null && mrpNum > 0) {
          const expectedPrice = mrpNum - offerAmount;
          if (Math.abs(priceNum - expectedPrice) > 1) {
            priceNum = expectedPrice;
          }
        }

        const weight = item.querySelector('div[data-slot-id="PackSize"] span')?.innerText.trim() || "null";
        const image = item.querySelector("img")?.src || "";
        const rating = item.querySelector('[data-slot-id="RatingInformation"] ._rating_1dpeb_1')?.innerText || "";

        // safer link selector – grab first <a> inside card
const link = "https://www.zeptonow.com" + item.closest('a')?.getAttribute('href') || '';

        return { title, price: priceNum, mrp: mrpNum, offer: offerText, weight, image, rating, link };
      })
    );

    // 6. Deduplicate by link
    const seen = new Set();
    products = products.filter(p => {
      if (!p.link || seen.has(p.link)) return false;
      seen.add(p.link);
      return true;
    });

    console.log(`✅ Found ${products.length} unique products`);
    return products;

  } catch (err) {
    console.error("Error during scraping:", err);
    return [];
  } finally {
    await browser.close();
  }
}
