// PriceTrackPro - Content Script
// Runs on Amazon product pages to extract and display price information

// Check if we're on an Amazon product page
function isAmazonProductPage() {
  const url = window.location.href;
  const amazonDomains = [
    'amazon.com', 'amazon.ca', 'amazon.co.uk', 'amazon.de',
    'amazon.fr', 'amazon.it', 'amazon.es', 'amazon.co.jp',
    'amazon.in', 'amazon.com.au', 'amazon.com.mx', 'amazon.com.br'
  ];
  
  return amazonDomains.some(domain => url.includes(domain)) && 
         (url.includes('/dp/') || url.includes('/gp/product/'));
}

// Check if we're on an Amazon wishlist page
function isAmazonWishlistPage() {
  const url = window.location.href;
  const pathname = window.location.pathname;
  const amazonDomains = [
    'amazon.com', 'amazon.ca', 'amazon.co.uk', 'amazon.de',
    'amazon.fr', 'amazon.it', 'amazon.es', 'amazon.co.jp',
    'amazon.in', 'amazon.com.au', 'amazon.com.mx', 'amazon.com.br'
  ];
  
  const isAmazon = amazonDomains.some(domain => url.includes(domain));
  
  // More flexible wishlist detection - handles /wishlist, /wishlist/, /wishlist?ref=, etc.
  const isWishlist = pathname.includes('/wishlist') || 
                     pathname.includes('/registry/wishlist') || 
                     url.includes('/hz/wishlist') ||
                     url.includes('/gp/registry/wishlist');
  
  return isAmazon && isWishlist;
}

// Extract product information from Amazon page
function extractProductInfo() {
  try {
    // Get ASIN
    const asin = extractASIN();
    if (!asin) return null;
    
    // Get product title
    const titleElement = document.querySelector('#productTitle, #title');
    const title = titleElement ? titleElement.textContent.trim() : 'Unknown Product';
    
    // Get current price
    const price = extractPrice();
    if (!price) return null;
    
    // Get product image
    const imageElement = document.querySelector('#landingImage, #imgBlkFront, #main-image');
    const image = imageElement ? imageElement.src : '';
    
    // Get product URL
    const url = window.location.href.split('?')[0]; // Remove query params
    
    return {
      asin,
      title,
      currentPrice: price,
      image,
      url,
      currency: extractCurrency(),
      domain: window.location.hostname
    };
  } catch (error) {
    console.error('Error extracting product info:', error);
    return null;
  }
}

// Extract ASIN from page
function extractASIN() {
  // Try multiple methods to get ASIN
  
  // Method 1: From URL
  const urlMatch = window.location.href.match(/\/dp\/([A-Z0-9]{10})/i) ||
                   window.location.href.match(/\/gp\/product\/([A-Z0-9]{10})/i);
  if (urlMatch) return urlMatch[1];
  
  // Method 2: From page data
  const asinInput = document.querySelector('input[name="ASIN"]');
  if (asinInput) return asinInput.value;
  
  // Method 3: From meta data
  const metaASIN = document.querySelector('meta[name="keywords"]');
  if (metaASIN) {
    const content = metaASIN.getAttribute('content');
    const match = content.match(/[A-Z0-9]{10}/);
    if (match) return match[0];
  }
  
  return null;
}

// Extract price from page
function extractPrice() {
  // Try multiple selectors for price
  const priceSelectors = [
    '.a-price .a-offscreen',
    '#priceblock_ourprice',
    '#priceblock_dealprice',
    '.a-price-whole',
    '#price_inside_buybox',
    '.priceToPay .a-offscreen'
  ];
  
  for (const selector of priceSelectors) {
    const element = document.querySelector(selector);
    if (element) {
      const priceText = element.textContent.trim();
      const price = parseFloat(priceText.replace(/[^0-9.]/g, ''));
      if (!isNaN(price) && price > 0) {
        return price;
      }
    }
  }
  
  return null;
}

// Extract currency from page
function extractCurrency() {
  const domain = window.location.hostname;
  
  const currencyMap = {
    'amazon.com': 'USD',
    'amazon.ca': 'CAD',
    'amazon.co.uk': 'GBP',
    'amazon.de': 'EUR',
    'amazon.fr': 'EUR',
    'amazon.it': 'EUR',
    'amazon.es': 'EUR',
    'amazon.co.jp': 'JPY',
    'amazon.in': 'INR',
    'amazon.com.au': 'AUD',
    'amazon.com.mx': 'MXN',
    'amazon.com.br': 'BRL'
  };
  
  return currencyMap[domain] || 'USD';
}

// Inject price tracker widget into Amazon page
function injectPriceWidget() {
  // Check if widget already exists
  if (document.getElementById('pricetrack-widget')) return;
  
  // Create widget container
  const widget = document.createElement('div');
  widget.id = 'pricetrack-widget';
  widget.className = 'pricetrack-widget';
  
  // Get product info
  const product = extractProductInfo();
  if (!product) return;
  
  // Check if product is being tracked
  chrome.storage.local.get(['trackedProducts'], (result) => {
    const trackedProducts = result.trackedProducts || {};
    const isTracked = trackedProducts[product.asin];
    
    let widgetHTML = `
      <div class="pricetrack-header">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path d="M3 3V21H21" stroke="#FF6B35" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M7 16L12 11L16 15L21 10" stroke="#FF6B35" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span class="pricetrack-title">PriceTrackPro</span>
      </div>
      
      <div class="pricetrack-content">`;
    
    if (isTracked) {
      // Show deal score and price drop badges
      const dealScore = isTracked.dealScore || { score: 50, badge: '😐 New', color: '#6B7280', message: 'Just started tracking' };
      const priceDrop = isTracked.priceDrop || { hasDropped: false, dropPercentage: 0 };
      
      widgetHTML += `
        <div class="pricetrack-status tracked">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M20 6L9 17L4 12" stroke="#10B981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <span>Tracking this product</span>
        </div>
        
        <!-- Deal Score Badge -->
        <div class="pricetrack-deal-score" style="background: ${dealScore.color}15; border-color: ${dealScore.color};">
          <div class="deal-score-badge" style="color: ${dealScore.color};">
            <span class="deal-score-emoji">${dealScore.emoji}</span>
            <span class="deal-score-text">${dealScore.badge}</span>
            <span class="deal-score-number">${dealScore.score}/100</span>
          </div>
          <div class="deal-score-message">${dealScore.message}</div>
        </div>
        
        <!-- Price Drop Badge (if significant) -->
        ${priceDrop.isSignificant ? `
          <div class="pricetrack-price-drop">
            <span class="price-drop-badge">↓ ${priceDrop.dropPercentage.toFixed(0)}% OFF</span>
            <span class="price-drop-text">Save $${priceDrop.dropAmount.toFixed(2)} from $${priceDrop.fromPrice.toFixed(2)}</span>
          </div>
        ` : ''}
        
        <div class="pricetrack-stats">
          <div class="stat">
            <span class="stat-label">Current</span>
            <span class="stat-value">$${product.currentPrice.toFixed(2)}</span>
          </div>
          ${isTracked.priceHistory && isTracked.priceHistory.length > 1 ? `
            <div class="stat">
              <span class="stat-label">Lowest</span>
              <span class="stat-value">$${Math.min(...isTracked.priceHistory.map(h => h.price)).toFixed(2)}</span>
            </div>
          ` : ''}
        </div>
        <button class="pricetrack-btn pricetrack-btn-secondary" id="pricetrack-view">
          View Price History
        </button>`;
    } else {
      widgetHTML += `
        <p class="pricetrack-desc">Get price drop alerts, deal scores, and track price history</p>
        <button class="pricetrack-btn pricetrack-btn-primary" id="pricetrack-start">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="margin-right: 6px;">
            <path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
          Start Tracking
        </button>`;
    }
    
    widgetHTML += `
      </div>
    `;
    
    widget.innerHTML = widgetHTML;
    
    // Insert widget near price section
    const priceSection = document.querySelector('#corePrice_feature_div, #corePriceDisplay_desktop_feature_div, #price');
    if (priceSection) {
      priceSection.parentNode.insertBefore(widget, priceSection.nextSibling);
      
      // Add event listeners
      const startBtn = document.getElementById('pricetrack-start');
      const viewBtn = document.getElementById('pricetrack-view');
      
      if (startBtn) {
        startBtn.addEventListener('click', () => {
          startTracking(product);
        });
      }
      
      if (viewBtn) {
        viewBtn.addEventListener('click', () => {
          chrome.runtime.sendMessage({ action: 'openPopup' });
        });
      }
    }
  });
}

// Start tracking product
function startTracking(product) {
  const button = document.getElementById('pricetrack-start');
  if (button) {
    button.disabled = true;
    button.textContent = 'Tracking...';
  }
  
  chrome.runtime.sendMessage({
    action: 'trackProduct',
    product: product
  }, (response) => {
    if (response && response.success) {
      showNotification('Success! Price tracking started', 'success');
      setTimeout(() => {
        location.reload();
      }, 1000);
    } else {
      showNotification('Error starting tracking', 'error');
      if (button) {
        button.disabled = false;
        button.textContent = 'Start Tracking';
      }
    }
  });
}

// Show inline notification
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `pricetrack-notification pricetrack-notification-${type}`;
  notification.textContent = message;
  
  document.body.appendChild(notification);
  
  // Fade in
  setTimeout(() => {
    notification.classList.add('show');
  }, 100);
  
  // Remove after 3 seconds
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => {
      notification.remove();
    }, 300);
  }, 3000);
}

// Look for coupons on the page
function findCoupons() {
  const coupons = [];
  
  // Look for coupon checkboxes
  const couponCheckboxes = document.querySelectorAll('input[type="checkbox"][name^="coupon"]');
  couponCheckboxes.forEach(checkbox => {
    const label = checkbox.closest('label');
    if (label) {
      const text = label.textContent.trim();
      if (text.includes('%') || text.includes('off') || text.includes('Save')) {
        coupons.push({
          text: text,
          type: 'checkbox',
          element: checkbox
        });
      }
    }
  });
  
  // Look for promo codes
  const promoElements = document.querySelectorAll('[data-csa-c-type="coupon"], .promoPriceBlockMessage, .dealBadge');
  promoElements.forEach(element => {
    const text = element.textContent.trim();
    if (text && text.length > 0) {
      coupons.push({
        text: text,
        type: 'display',
        element: element
      });
    }
  });
  
  return coupons;
}

// Highlight available coupons
function highlightCoupons() {
  const coupons = findCoupons();
  
  if (coupons.length > 0) {
    coupons.forEach(coupon => {
      if (coupon.type === 'checkbox' && !coupon.element.checked) {
        // Highlight unchecked coupons
        coupon.element.closest('label')?.classList.add('pricetrack-highlight-coupon');
      }
    });
    
    // Show notification if coupons are available
    if (coupons.some(c => c.type === 'checkbox' && !c.element.checked)) {
      setTimeout(() => {
        showNotification(`💰 ${coupons.length} coupon(s) available! Check the boxes to save more.`, 'success');
      }, 1000);
    }
  }
}

// ============================================================================
// WISHLIST IMPORT FUNCTIONALITY
// ============================================================================

// Extract all wishlist items from current page
function extractWishlistItems() {
  const items = [];
  
  // Amazon wishlist has different selectors depending on the page type
  const itemSelectors = [
    '.g-item-sortable',  // New wishlist layout
    '[data-itemid]',      // Old wishlist layout  
    '.a-spacing-none.g-item-sortable-padding' // Alternative layout
  ];
  
  let itemElements = [];
  for (const selector of itemSelectors) {
    itemElements = document.querySelectorAll(selector);
    if (itemElements.length > 0) break;
  }
  
  itemElements.forEach(itemEl => {
    try {
      // Extract ASIN
      const asin = itemEl.getAttribute('data-itemid') || 
                   itemEl.getAttribute('data-id') ||
                   itemEl.querySelector('[data-asin]')?.getAttribute('data-asin') ||
                   itemEl.querySelector('a[href*="/dp/"]')?.href?.match(/\/dp\/([A-Z0-9]{10})/)?.[1];
      
      if (!asin) return;
      
      // Extract title
      const titleEl = itemEl.querySelector('a[id^="itemName"], h3 a, h2 a, .a-link-normal[title]');
      const title = titleEl?.textContent?.trim() || titleEl?.getAttribute('title') || 'Unknown Product';
      
      // Extract price
      let price = 0;
      const priceEl = itemEl.querySelector('.a-price .a-offscreen, .a-price-whole, [data-price]');
      if (priceEl) {
        const priceText = priceEl.textContent || priceEl.getAttribute('data-price');
        price = parseFloat(priceText.replace(/[^0-9.]/g, ''));
      }
      
      // Extract image
      const imgEl = itemEl.querySelector('img');
      const image = imgEl?.src || imgEl?.getAttribute('data-src') || '';
      
      // Extract URL
      const linkEl = itemEl.querySelector('a[href*="/dp/"]');
      const url = linkEl ? (linkEl.href.split('?')[0]) : `https://www.amazon.com/dp/${asin}`;
      
      // Only add if we have essential info
      if (asin && title && price > 0) {
        items.push({
          asin,
          title,
          price,
          image,
          url,
          currency: extractCurrency(),
          domain: window.location.hostname
        });
      }
    } catch (error) {
      console.error('Error extracting wishlist item:', error);
    }
  });
  
  return items;
}

// Inject wishlist import button
function injectWishlistImportButton() {
  // Check if button already exists
  if (document.getElementById('pricetrack-wishlist-import')) {
    console.log('PriceTrackPro: Import button already exists');
    return;
  }
  
  console.log('PriceTrackPro: Creating wishlist import button');
  
  // Create button
  const button = document.createElement('button');
  button.id = 'pricetrack-wishlist-import';
  button.className = 'pricetrack-wishlist-btn';
  button.innerHTML = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" style="margin-right: 8px;">
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
    <span>Import to PriceTrackPro</span>
    <span class="wishlist-count" id="wishlist-count-badge"></span>
  `;
  
  button.addEventListener('click', importWishlistToTracker);
  
  // Always append to body with fixed positioning (CSS handles position)
  document.body.appendChild(button);
  
  console.log('PriceTrackPro: Button injected into page');
  
  // Update count
  updateWishlistCount();
}

// Update wishlist item count on button
function updateWishlistCount() {
  const items = extractWishlistItems();
  const countBadge = document.getElementById('wishlist-count-badge');
  if (countBadge && items.length > 0) {
    countBadge.textContent = `(${items.length} items)`;
    countBadge.style.display = 'inline';
  }
}

// Import wishlist items to tracker
function importWishlistToTracker() {
  const button = document.getElementById('pricetrack-wishlist-import');
  if (!button) return;
  
  button.disabled = true;
  button.innerHTML = '<span>Importing...</span>';
  
  const items = extractWishlistItems();
  
  if (items.length === 0) {
    showNotification('No items found in wishlist', 'error');
    button.disabled = false;
    updateWishlistCount();
    return;
  }
  
  chrome.runtime.sendMessage({
    action: 'importWishlist',
    items: items
  }, (response) => {
    if (response && response.success) {
      showNotification(
        `✅ ${response.message}`,
        'success'
      );
      
      // Update button to show success
      button.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" style="margin-right: 8px;">
          <path d="M20 6L9 17L4 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>Imported ${response.imported} items!</span>
      `;
      
      setTimeout(() => {
        button.disabled = false;
        button.innerHTML = `
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" style="margin-right: 8px;">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <span>Import to PriceTrackPro</span>
          <span class="wishlist-count">(${items.length} items)</span>
        `;
      }, 3000);
    } else {
      showNotification('Error importing wishlist', 'error');
      button.disabled = false;
      updateWishlistCount();
    }
  });
}

// Initialize when page loads
function initialize() {
  console.log('PriceTrackPro: Initializing on page:', window.location.href);
  
  if (isAmazonProductPage()) {
    console.log('PriceTrackPro: Detected product page');
    // Small delay to ensure page is fully loaded
    setTimeout(() => {
      injectPriceWidget();
      highlightCoupons();
    }, 1000);
  } else if (isAmazonWishlistPage()) {
    console.log('PriceTrackPro: Detected wishlist page');
    // Inject wishlist import button
    setTimeout(() => {
      injectWishlistImportButton();
    }, 1500);
  } else {
    console.log('PriceTrackPro: Not a product or wishlist page');
  }
}

// Run on page load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize);
} else {
  initialize();
}

// Listen for AJAX page changes (Amazon uses AJAX for some navigation)
let lastUrl = location.href;
new MutationObserver(() => {
  const url = location.href;
  if (url !== lastUrl) {
    lastUrl = url;
    initialize();
  }
}).observe(document, { subtree: true, childList: true });

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getProductInfo') {
    const product = extractProductInfo();
    sendResponse({ success: true, product });
  } else if (request.action === 'refreshPrice') {
    const price = extractPrice();
    sendResponse({ success: true, price });
  }
  return true;
});

