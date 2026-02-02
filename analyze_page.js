const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'demo.html');

try {
  const html = fs.readFileSync(filePath, 'utf8');

  const patterns = {
    productTitle: /id="productTitle"[^>]*>\s*([\s\S]*?)\s*<\/span>/,
    brand: /id="bylineInfo"[^>]*href="[^"]*"\s*>\s*([\s\S]*?)\s*<\/a>/, // Brand usually in a link
    visitedBrand: /id="bylineInfo"[^>]*>\s*Visited the ([\s\S]*?) Store\s*<\/a>/, // "Visited the X Store"
    priceWhole: /class="a-price-whole"[^>]*>\s*([\s\S]*?)\s*<span/,
    priceSymbol: /class="a-price-symbol"[^>]*>\s*([\s\S]*?)\s*<\/span>/,
    aboutItems: /id="feature-bullets"[\s\S]*?<ul>([\s\S]*?)<\/ul>/,
    landingImage: /id="landingImage"[\s\S]*?data-a-dynamic-image="([^"]*)"/,
    color: /id="variation_color_name"[\s\S]*?<span class="selection">\s*([\s\S]*?)\s*<\/span>/,
    size: /id="variation_size_name"[\s\S]*?<span class="selection">\s*([\s\S]*?)\s*<\/span>/,
    mrp: /class="a-text-price"[\s\S]*?<span class="a-offscreen">\s*([\s\S]*?)\s*<\/span>/
  };

  console.log("Analyzing demo.html...");

  for (const [key, regex] of Object.entries(patterns)) {
    const match = html.match(regex);
    if (match) {
        let content = match[1].trim();
        // Clean up basic HTML tags if any
        content = content.replace(/<\/?[^>]+(>|$)/g, ""); 
        console.log(`[FOUND] ${key}: ${content.substring(0, 100)}...`);
    } else {
        console.log(`[MISSING] ${key}`);
    }
  }

  // Check for other pattern variations if needed
  // Images often in JSON in data-a-dynamic-image
} catch (err) {
  console.error("Error reading file:", err);
}
