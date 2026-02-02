document.addEventListener('DOMContentLoaded', function () {
    const scrapeBtn = document.getElementById('scrapeBtn');
    const statusDiv = document.getElementById('status');
    const resultsDiv = document.getElementById('results');
    const downloadBtn = document.getElementById('downloadBtn');

    let scrapedData = null;

    scrapeBtn.addEventListener('click', function () {
        statusDiv.textContent = "Scraping...";
        resultsDiv.style.display = 'none';
        downloadBtn.style.display = 'none';

        const copyBtn = document.getElementById('copyBtn');
        if (copyBtn) copyBtn.style.display = 'none';

        // Query active tab
        chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
            if (tabs.length === 0) {
                statusDiv.textContent = "Error: No active tab found.";
                return;
            }

            const activeTab = tabs[0];

            // Send message to content script
            chrome.tabs.sendMessage(activeTab.id, { action: "scrape" }, function (response) {
                if (chrome.runtime.lastError) {
                    // Try to inject script dynamically if not present
                    statusDiv.textContent = "Injecting script...";

                    chrome.scripting.executeScript({
                        target: { tabId: activeTab.id },
                        files: ["content.js"]
                    }, () => {
                        if (chrome.runtime.lastError) {
                            statusDiv.textContent = "Error: Please reload the page. " + chrome.runtime.lastError.message;
                            return;
                        }

                        // Retry sending message
                        chrome.tabs.sendMessage(activeTab.id, { action: "scrape" }, function (response) {
                            if (response && response.data) {
                                scrapedData = response.data;
                                displayResults(scrapedData);
                                statusDiv.textContent = "Scrape complete!";
                            } else {
                                statusDiv.textContent = "Error: Could not scrape data even after injection.";
                            }
                        });
                    });
                    return;
                }

                if (response && response.data) {
                    scrapedData = response.data;
                    displayResults(scrapedData);
                    statusDiv.textContent = "Scrape complete!";
                } else {
                    statusDiv.textContent = "Error: No data received.";
                }
            });
        });
    });

    downloadBtn.addEventListener('click', function () {
        if (!scrapedData) return;

        const blob = new Blob([JSON.stringify(scrapedData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'amazon_product_data.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    });

    const copyBtn = document.getElementById('copyBtn');
    copyBtn.addEventListener('click', function () {
        if (!scrapedData) return;

        const jsonString = JSON.stringify(scrapedData, null, 2);
        navigator.clipboard.writeText(jsonString).then(() => {
            const originalText = copyBtn.textContent;
            copyBtn.textContent = "Copied!";
            setTimeout(() => {
                copyBtn.textContent = originalText;
            }, 2000);
        }).catch(err => {
            console.error('Failed to copy: ', err);
            statusDiv.textContent = "Error: Failed to copy to clipboard";
        });
    });

    function displayResults(data) {
        resultsDiv.innerHTML = '';

        const createField = (label, value) => {
            if (!value) return;
            if (Array.isArray(value) && value.length === 0) return;
            if (typeof value === 'object' && Object.keys(value).length === 0) return;

            const div = document.createElement('div');
            div.innerHTML = `<div class="field-label">${label}</div>`;

            const valDiv = document.createElement('div');
            valDiv.className = 'field-value';

            if (Array.isArray(value)) {
                valDiv.innerHTML = `<ul>${value.map(v => `<li>${v}</li>`).join('')}</ul>`;
            } else if (typeof value === 'object') {
                valDiv.innerHTML = `<pre>${JSON.stringify(value, null, 2)}</pre>`;
            } else {
                valDiv.textContent = value;
            }

            div.appendChild(valDiv);
            resultsDiv.appendChild(div);
        };

        createField('Name', data.productName);
        createField('Brand', data.brand);
        createField('Price', data.price);
        createField('MRP', data.mrp);
        createField('Color', data.color);
        createField('Available Colors', data.availableColors);
        createField('Size', data.size);
        createField('Available Sizes', data.availableSizes);
        createField('Description', data.description);
        createField('Attributes', data.productAttributes);
        createField('Technical Details', data.technicalDetails);
        createField('Additional Info', data.additionalInformation);
        createField('In the Box', data.boxContents);
        createField('Manufacturer Images', data.manufacturerImages);
        createField('About', data.aboutThisItem);
        createField('Images', data.imageLinks); // Might be too many urls, maybe show count or first few

        resultsDiv.style.display = 'block';
        downloadBtn.style.display = 'block';
        copyBtn.style.display = 'block';
    }
});
