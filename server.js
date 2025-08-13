import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import Fuse from "fuse.js";

import { scrapeswiggy } from "./scrapers/swiggy.js";
import { scrapezepto } from "./scrapers/zepto.js";
import { scrapezeptosupersaver } from "./scrapers/zeptosupersaver.js";
import { scrapebbnow } from "./scrapers/bbnow.js";
import { scrapeblinkit } from "./scrapers/blinkit.js";
import { scrapeamazonfresh } from "./scrapers/amazonfresh.js";

const app = express();
const PORT = 5000;
app.use(cors());
app.use(express.json());

app.get("/compare", async (req, res) => {
  const search = req.query.query;
  const { latitude, longitude } = req.query;

  if (!search) {
    return res.status(400).json({ error: "There is no input to compare" });
  }
  if (!latitude || !longitude) {
    return res.status(400).json({ error: "No coordinates" });
  }

  try {
    // Reverse geocode from OpenStreetMap
    const geoRes = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`,
      {
        headers: {
          "User-Agent": "GroceryGuru/1.0 (groceryguru.help@gmail.com)",
        },
      }
    );

    const data = await geoRes.json();
    const address = data?.address?.suburb || "new delhi";
    const pin = data?.address?.postcode || "110001";
    const location = `${address} ${pin}`; // Final location string

    // Scrape from all platforms
    const [sproducts, blproducts, bbproducts, zproducts, zsproducts, afproducts] =
      await Promise.all([
        scrapeswiggy(search),
        scrapeblinkit(search),
        scrapebbnow(search),
        scrapezepto(search, location), // location passed here
        scrapezeptosupersaver(search),
        scrapeamazonfresh(search),
      ]);

    const allproducts = [
      ...zproducts.map((e) => ({ ...e, source: "zepto" })),
      ...zsproducts.map((e) => ({ ...e, source: "zeptosupersaver" })),
      ...bbproducts.map((e) => ({ ...e, source: "bbnow" })),
      ...sproducts.map((e) => ({ ...e, source: "swiggy" })),
      ...blproducts.map((e) => ({ ...e, source: "blinkit" })),
      ...afproducts.map((e) => ({ ...e, source: "amazonfresh" })),
    ];

    // Fuse.js grouping
    const fuse = new Fuse(allproducts, {
      keys: ["title", "weight"],
      threshold: 0.3,
    });

    const grouped = {};
    allproducts.forEach((product) => {
      const matches = fuse.search(`${product.title} ${product.weight}`);
      let groupKey = `${product.title} ${product.weight}`;
      if (matches.length > 0) {
        const bestMatch = matches[0].item;
        groupKey = `${bestMatch.title} ${bestMatch.weight}`;
      }
      if (!grouped[groupKey]) {
        grouped[groupKey] = [];
      }
      grouped[groupKey].push(product);
    });

    res.json({ grouped });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "SERVER UNDER MAINTENANCE" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at ${PORT}`);
});
