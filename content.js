console.log("VisaScout: V5 Loaded (US & UK Only)");

let companyData = {};
let dataLoaded = false;

const dataUrl = chrome.runtime.getURL('data.json');

// --- CONFIGURATION: STRICTLY US & UK ---
const FLAGS = {
    "US": "US",
    "UK": "UK",
    "BOTH": "US & UK" 
};

fetch(dataUrl)
    .then(response => response.json())
    .then(data => {
        companyData = data;
        dataLoaded = true;
        checkPage();
    })
    .catch(err => console.error("VisaScout: Error loading data", err));

function cleanName(name) {
    if (!name) return "";
    return name.toLowerCase()
        .replace(/\n/g, " ")
        .replace(/\s+(llc|ltd|inc|limited|corp|corporation|pvt|plc|group|holdings)\.?$/g, "")
        .replace(/[.,"\'-]/g, "")
        .trim();
}

function checkPage() {
    if (!dataLoaded) return;

    // List of places to find the company name on LinkedIn
    const selectors = [
        '.job-details-jobs-unified-top-card__company-name',
        '.job-details-jobs-unified-top-card__company-name a',
        '.job-card-container__company-name',
        '.artdeco-entity-lockup__subtitle', 
        '.jobs-unified-top-card__company-name'
    ];

    selectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        elements.forEach(element => {
            // Check if we ALREADY added a badge (prevent duplicates)
            const nextNode = element.nextSibling;
            if (nextNode && nextNode.classList && nextNode.classList.contains('visa-badge')) {
                return; 
            }

            if (element.dataset.visaChecked) return;

            let rawName = element.innerText || element.textContent;
            rawName = rawName.trim();
            if (!rawName) return;

            const searchName = cleanName(rawName);

            // Check our database
            if (companyData[searchName]) {
                const regionCode = companyData[searchName]; // "US", "UK", or "BOTH"
                injectBadge(element, true, regionCode);
            }
            
            element.dataset.visaChecked = "true";
        });
    });
}

function injectBadge(element, isSponsor, regionCode) {
    const badge = document.createElement("span");
    badge.className = "visa-badge";
    badge.style.marginLeft = "8px";
    
    if (isSponsor) {
        badge.classList.add("visa-badge-yes");
        
        // Use the FLAGS map to get the flag text
        // If it's "BOTH", it becomes "🇺🇸 US & 🇬🇧 UK"
        let displayText = FLAGS[regionCode] || regionCode;
        
        badge.innerHTML = `✅ ${displayText} Sponsor`;
    } else {
        // Optional: Uncomment below if you want to show "No Data" badges
        // badge.classList.add("visa-badge-no");
        // badge.innerHTML = `⚠️ No Data`;
    }

    // Insert the badge correctly
    if (element.tagName === 'A') {
        element.parentNode.insertBefore(badge, element.nextSibling);
    } else {
        element.appendChild(badge);
    }
}

// Watch for page changes (scrolling/navigation)
let timeout = null;
const observer = new MutationObserver((mutations) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => {
        checkPage();
    }, 500); 
});

observer.observe(document.body, {
    childList: true,
    subtree: true
});