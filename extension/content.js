// Listen for messages from the popup
chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
    if (request.action === "scrape") {
        const data = scrapeProductData();
        sendResponse({ data: data });
    }
});

function scrapeProductData() {
    const getText = (selector) => {
        const el = document.querySelector(selector);
        return el ? el.innerText.trim() : null;
    };

    const getAttribute = (selector, attr) => {
        const el = document.querySelector(selector);
        return el ? el.getAttribute(attr) : null;
    };

    const getPrice = () => {
        // Try multiple price selectors
        let price = getText('.a-price .a-offscreen');
        if (!price) price = getText('#priceblock_ourprice');
        if (!price) price = getText('#priceblock_dealprice');
        if (!price) price = getText('.priceToPay .a-price-whole'); // Sometimes separate components

        // Fallback: look for generic price class
        if (!price) {
            const whole = getText('.a-price-whole');
            const fraction = getText('.a-price-fraction');
            const symbol = getText('.a-price-symbol');
            if (whole) {
                price = (symbol || '') + whole + (fraction ? '.' + fraction : '');
            }
        }
        return price;
    };

    const getImages = () => {
        // Strategy 1: Scrape the thumbnail strip (Gallery) - Preferred for multiple images
        // We filter out video thumbnails (class videoBlockIngress) to get only images
        const thumbnails = document.querySelectorAll('#altImages li.item:not(.videoBlockIngress) img');
        if (thumbnails.length > 0) {
            const urls = Array.from(thumbnails).map(img => {
                let src = img.src;
                // Remove resolution modifiers to get high-res (e.g. ._SS40_.jpg -> ._SL1500_.jpg)
                return src.replace(/\._[A-Z0-9+,]+_(\.[a-z]{3,4})$/i, '._SL1500_$1');
            }).filter(url => url);

            // Remove duplicates
            return [...new Set(urls)];
        }

        // Strategy 2: Try dynamic image data on main image (Fallback if no thumbnails found)
        const imgWrapper = document.querySelector('#landingImage') || document.querySelector('#imgWrapper img');
        if (imgWrapper) {
            const dynamicData = imgWrapper.getAttribute('data-a-dynamic-image');
            if (dynamicData) {
                try {
                    const json = JSON.parse(dynamicData);
                    return Object.keys(json);
                } catch (e) { }
            }
            if (imgWrapper.src) return [imgWrapper.src];
        }

        return [];
    };

    const getAttributes = () => {
        const attrs = {};

        // Type 1: Table format
        const rows = document.querySelectorAll('#productDetails_techSpec_section_1 tr, #prodDetails tr');
        rows.forEach(row => {
            const th = row.querySelector('th');
            const td = row.querySelector('td');
            if (th && td) {
                attrs[th.innerText.trim()] = td.innerText.trim();
            }
        });

        // Type 2: Bullet list format (Detail Bullets)
        const bullets = document.querySelectorAll('#detailBullets_feature_div li');
        bullets.forEach(li => {
            const spans = li.querySelectorAll('span');
            if (spans.length >= 2) {
                const key = spans[0].innerText.replace(':', '').trim();
                const val = spans[1].innerText.trim();
                if (key && val) attrs[key] = val;
            }
        });

        return attrs;
    };

    const getAbout = () => {
        // feature-bullets
        const bullets = document.querySelectorAll('#feature-bullets li span.a-list-item');
        if (bullets.length > 0) {
            return Array.from(bullets).map(b => b.innerText.trim()).filter(t => t);
        }
        return [];
    };

    const getVariations = () => {
        let variations = {
            colors: [],
            sizes: []
        };

        // Strategy 1: Parse Twister JSON (Most reliable for all options)
        const scriptTags = document.querySelectorAll('script[type="a-state"]');
        for (const script of scriptTags) {
            const stateAttr = script.getAttribute('data-a-state');
            if (stateAttr && stateAttr.includes('desktop-twister-sort-filter-data')) {
                try {
                    const json = JSON.parse(script.innerText);

                    if (json.sortedDimValuesForAllDims) {
                        const dims = json.sortedDimValuesForAllDims;

                        if (dims.color_name) {
                            variations.colors = dims.color_name.map(v => v.dimensionValueDisplayText).filter(v => v);
                        }
                        if (dims.size_name) {
                            variations.sizes = dims.size_name.map(v => v.dimensionValueDisplayText).filter(v => v);
                        }
                    }
                } catch (e) {
                    console.error("Error parsing twister data", e);
                }
                break;
            }
        }

        // Strategy 2: Fallback to DOM scraping if JSON failed or empty
        if (variations.colors.length === 0) {
            const colorNodes = document.querySelectorAll('#variation_color_name li, #inline-twister-row-color_name li');
            variations.colors = Array.from(colorNodes).map(li => {
                const img = li.querySelector('img');
                if (img && img.alt) return img.alt;
                return li.innerText.trim();
            }).filter(t => t);
        }

        if (variations.sizes.length === 0) {
            const sizeNodes = document.querySelectorAll('#variation_size_name li, #inline-twister-row-size_name li');
            variations.sizes = Array.from(sizeNodes).map(li => li.innerText.trim()).filter(t => t);
        }

        // De-duplicate just in case
        variations.colors = [...new Set(variations.colors)];
        variations.sizes = [...new Set(variations.sizes)];

        return variations;
    };

    const getDescription = () => {
        const selectors = [
            '#productDescription',
            '.aplus-v2 .aplus-module-wrapper',
            '.aplus-v2',
            '#aplus'
        ];

        for (const selector of selectors) {
            const el = document.querySelector(selector);
            if (el) {
                return el.innerText.trim();
            }
        }
        return null;
    };

    const getManufacturerImages = () => {
        // Look for images in A+ content sections
        // Use a broader selector to catch different A+ versions
        const imgs = document.querySelectorAll('.aplus-v2 img, .aplus-module img, #aplus img');

        let imageUrls = [];

        imgs.forEach(img => {
            let src = null;

            // 1. Check data-src (often used for lazy loading)
            if (img.hasAttribute('data-src')) {
                src = img.getAttribute('data-src');
            }
            // 2. Check data-a-dynamic-image (JSON with resolutions)
            else if (img.hasAttribute('data-a-dynamic-image')) {
                try {
                    const data = JSON.parse(img.getAttribute('data-a-dynamic-image'));
                    const keys = Object.keys(data);
                    if (keys.length > 0) src = keys[keys.length - 1]; // Pick last (usually largest) or first
                } catch (e) { }
            }

            // 3. Fallback to src, but filter out placeholders
            if (!src) {
                src = img.src;
            }

            // Filter out common placeholders
            if (src && !src.includes('grey-pixel') && !src.includes('transparent-pixel') && src.trim() !== '') {
                imageUrls.push(src);
            }
        });

        return [...new Set(imageUrls)]; // Deduplicate
    };

    const getTableMap = (selector) => {
        const map = {};
        const rows = document.querySelectorAll(`${selector} tr`);
        rows.forEach(row => {
            const th = row.querySelector('th');
            const td = row.querySelector('td');
            if (th && td) {
                map[th.innerText.trim()] = td.innerText.trim();
            }
        });
        return map;
    };

    const getTechnicalDetails = () => {
        const details = getTableMap('#productDetails_techSpec_section_1');
        return Object.keys(details).length > 0 ? details : {};
    };

    const getAdditionalInfo = () => {
        // Usually found in #productDetails_detailBullets_sections1 or similar
        const info = getTableMap('#productDetails_detailBullets_sections1');
        return Object.keys(info).length > 0 ? info : {};
    };

    const getBoxContents = () => {
        // Fallback: check technical details or attributes for "Included Components" or "What's in the box"
        const potentialKeys = ['Included Components', 'What is in the box?', 'Box Contents', 'Package Contents'];

        // Check attributes/tech specs first
        const techSpecs = getTableMap('#productDetails_techSpec_section_1');
        for (const key of potentialKeys) {
            if (techSpecs[key]) return techSpecs[key];
        }

        // Check bullet points
        const bullets = document.querySelectorAll('#feature-bullets li span.a-list-item');
        for (const bullet of bullets) {
            const text = bullet.innerText;
            for (const key of potentialKeys) {
                if (text.toLowerCase().includes(key.toLowerCase())) {
                    return text;
                }
            }
        }

        // Check Additional Info
        const addInfo = getTableMap('#productDetails_detailBullets_sections1');
        for (const key of potentialKeys) {
            if (addInfo[key]) return addInfo[key];
        }

        return '';
    };

    const variations = getVariations();

    const data = {
        productName: getText('#productTitle'),
        brand: getText('#bylineInfo') || getText('#brand'),
        price: getPrice(),
        mrp: getText('.a-text-price .a-offscreen') || getText('#priceblock_saladoprice'),
        description: getDescription(),
        color: getText('#variation_color_name span.selection') || getText('#variation_color_name'),
        size: getText('#variation_size_name span.selection') || getText('#variation_size_name'),
        availableColors: variations.colors,
        availableSizes: variations.sizes,
        aboutThisItem: getAbout(),
        productAttributes: getAttributes(), // Keeping original for backward comaptibility/breadth
        technicalDetails: getTechnicalDetails(),
        additionalInformation: getAdditionalInfo(),
        boxContents: getBoxContents(),
        manufacturerImages: getManufacturerImages(),
        imageLinks: getImages(),
        url: window.location.href,
        scrapedAt: new Date().toISOString()
    };

    return data;
}
