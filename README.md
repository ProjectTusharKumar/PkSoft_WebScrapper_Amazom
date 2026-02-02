# Amazon Product Scraper - Implementation & Verification

I have built a web extension to scrape product details from Amazon pages. Use the guide below to test and install it.

## 1. Immediate Testing (No Installation Required)

To verify the scraping logic works on your provided `demo.html`:

1.  Open the file `h:\Tus4ar\Web_Scrapper_Amazon\test_on_demo.html` in your browser (Chrome, Edge, or Firefox).
2.  You will see a **"Scraper Test Output"** panel on the right side of the page.
3.  Wait 1 second, and the JSON data extracted from the page will appear in that panel.
4.  Check if `productName`, `price`, `brand`, and `attributes` are correctly populated.

## 2. Installing the Extension (For Real Use)

To use this on actual Amazon websites across browsers:

### Chrome / Edge
1.  Open **Extensions Management** page:
    *   Chrome: `chrome://extensions`
    *   Edge: `edge://extensions`
2.  Enable **Developer Mode** (toggle usually in top right).
3.  Click **Load unpacked**.
4.  Select the folder: `h:\Tus4ar\Web_Scrapper_Amazon\extension`.
5.  Go to any Amazon product page (or the `demo.html` file if you allow "Access to file URLs" in extension details).
6.  Click the extension icon (orange puzzle piece or custom icon) and click **"Scrape Product Data"**.

### Firefox
1.  Open `about:debugging#/runtime/this-firefox`.
2.  Click **Load Temporary Add-on...**.
3.  Select the `manifest.json` file inside `h:\Tus4ar\Web_Scrapper_Amazon\extension`.

## Project Structure
*   `extension/`: Contains the full source code for the extension.
    *   `manifest.json`: Configuration.
    *   `content.js`: scraping logic (selectors).
    *   `popup.html` & `popup.js`: The user interface.
*   `test_on_demo.html`: A self-contained test file with the scraping logic injected.
*   `demo.html`: Original source file.
