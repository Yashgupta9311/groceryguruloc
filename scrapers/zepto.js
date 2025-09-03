import puppeteer from "puppeteer";

export async function scrapezepto(search, location) {
  const url = `https://www.zeptonow.com/search?query=${encodeURIComponent(search)}`;
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();

  await page.setUserAgent(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/111.0.0.0 Safari/537.36"
  );

  // Helper delay function (to replace page.waitForTimeout)
  const delay = (ms) => new Promise((res) => setTimeout(res, ms));

  // Step 1: Open Zepto homepage to set location
  await page.goto("https://www.zeptonow.com/", { waitUntil: "networkidle2" });

  try {
    await page.waitForSelector('button[aria-label="Select Location"]', { timeout: 5000 });
    await page.click('button[aria-label="Select Location"]');

    await page.waitForSelector('input[placeholder="Search a new address"]', { timeout: 5000 });
    await page.type('input[placeholder="Search a new address"]', location, { delay: 100 });

    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");

    // Wait for location update
    await delay(2000);

   
    
  } catch (err) {
    console.log("Location setting failed, using default:", err.message);
  }

  // Step 2: Go to search page for products
  await page.goto(url, { waitUntil: "networkidle2" });
  await delay(1500); // Give time for updated prices to load
  await page.waitForSelector('div[data-variant="basic"]', { timeout: 5000 });

  // Step 3: Scrape product details
  const products = await page.$$eval('div[data-variant="basic"]', (items) =>
    items.map((item) => {
      const title =
        item.querySelector('div[data-slot-id="ProductName"] span')?.innerText.trim() || "";
      const price =
        item.querySelector('div[data-slot-id="Price"] p')?.innerText.replace("₹", "").trim() ||
        "null";
      const mrp =
        item.querySelector('div[data-slot-id="Price"] p:nth-child(2)')?.innerText.replace("₹", "").trim() ||
        price;
      const weight =
        item.querySelector('div[data-slot-id="PackSize"] span')?.innerText.trim() || "null";
      const image = item.querySelector("img")?.src || "";
      const rating =
        item.querySelector('[data-slot-id="RatingInformation"] ._rating_1dpeb_1')?.innerText ||
        "";
      const link = "https://www.zeptonow.com" + item.closest('a')?.getAttribute('href') || '';

      return { title, price, mrp, weight, image, rating, link };
    })
  );

  await browser.close();
  return products;
}
