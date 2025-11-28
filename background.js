// PriceTrackPro - Background Service Worker
// Handles alarms, notifications, and price checking

// Constants
const CHECK_INTERVAL = 60; // Check prices every 60 minutes
const NOTIFICATION_SOUND = true;

// Initialize extension
chrome.runtime.onInstalled.addListener((details) => {
  console.log('PriceTrackPro installed:', details.reason);
  
  // Set up periodic price checking
  chrome.alarms.create('checkPrices', {
    periodInMinutes: CHECK_INTERVAL
  });
  
  // Initialize storage with default values
  chrome.storage.local.get(['settings'], (result) => {
    if (!result.settings) {
      chrome.storage.local.set({
        settings: {
          notifications: true,
          checkInterval: CHECK_INTERVAL,
          currency: 'USD',
          soundEnabled: true
        }
      });
    }
  });
});

// Listen for alarms
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'checkPrices') {
    checkAllTrackedPrices();
  }
});

// Check all tracked products for price changes
async function checkAllTrackedPrices() {
  try {
    const result = await chrome.storage.local.get(['trackedProducts', 'priceAlerts']);
    const trackedProducts = result.trackedProducts || {};
    const priceAlerts = result.priceAlerts || {};
    
    for (const [asin, product] of Object.entries(trackedProducts)) {
      await checkProductPrice(asin, product, priceAlerts[asin]);
    }
  } catch (error) {
    console.error('Error checking prices:', error);
  }
}

// Check individual product price
async function checkProductPrice(asin, product, alert) {
  try {
    // In a real implementation, you'd fetch from Amazon or a price API
    // For now, we'll simulate price changes (in production, use actual scraping or API)
    
    const currentPrice = product.currentPrice;
    const priceHistory = product.priceHistory || [];
    
    // Check if alert should be triggered
    if (alert) {
      let shouldNotify = false;
      let message = '';
      
      if (alert.targetPrice && currentPrice <= alert.targetPrice) {
        shouldNotify = true;
        message = `Price dropped to $${currentPrice.toFixed(2)}! (Target: $${alert.targetPrice.toFixed(2)})`;
      } else if (alert.percentageDrop) {
        const originalPrice = priceHistory[0]?.price || currentPrice;
        const dropPercentage = ((originalPrice - currentPrice) / originalPrice) * 100;
        
        if (dropPercentage >= alert.percentageDrop) {
          shouldNotify = true;
          message = `Price dropped by ${dropPercentage.toFixed(1)}%! Now $${currentPrice.toFixed(2)}`;
        }
      }
      
      if (shouldNotify) {
        sendPriceAlert(product, message);
      }
    }
  } catch (error) {
    console.error('Error checking product price:', error);
  }
}

// Send price drop notification
function sendPriceAlert(product, message) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: 'Price Alert! 🎉',
    message: `${product.title.substring(0, 50)}...\n${message}`,
    priority: 2,
    requireInteraction: true,
    buttons: [
      { title: 'View on Amazon' },
      { title: 'Dismiss' }
    ]
  }, (notificationId) => {
    // Store notification data for click handling
    chrome.storage.local.set({
      [`notification_${notificationId}`]: {
        url: product.url,
        asin: product.asin
      }
    });
  });
}

// Handle notification clicks
chrome.notifications.onClicked.addListener((notificationId) => {
  chrome.storage.local.get([`notification_${notificationId}`], (result) => {
    const data = result[`notification_${notificationId}`];
    if (data && data.url) {
      chrome.tabs.create({ url: data.url });
      chrome.notifications.clear(notificationId);
    }
  });
});

// Handle notification button clicks
chrome.notifications.onButtonClicked.addListener((notificationId, buttonIndex) => {
  if (buttonIndex === 0) {
    // "View on Amazon" button
    chrome.storage.local.get([`notification_${notificationId}`], (result) => {
      const data = result[`notification_${notificationId}`];
      if (data && data.url) {
        chrome.tabs.create({ url: data.url });
      }
    });
  }
  chrome.notifications.clear(notificationId);
});

// Listen for messages from content script or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'trackProduct') {
    trackProduct(request.product).then(sendResponse);
    return true; // Will respond asynchronously
  } else if (request.action === 'stopTracking') {
    stopTracking(request.asin).then(sendResponse);
    return true;
  } else if (request.action === 'setAlert') {
    setAlert(request.asin, request.alert).then(sendResponse);
    return true;
  } else if (request.action === 'checkPrice') {
    getCurrentPrice(request.url).then(sendResponse);
    return true;
  } else if (request.action === 'calculateDealScore') {
    // Calculate deal score for a product
    const dealScore = calculateDealScore(request.product);
    sendResponse({ success: true, dealScore });
    return true;
  } else if (request.action === 'importWishlist') {
    // Import wishlist items
    importWishlist(request.items).then(sendResponse);
    return true;
  } else if (request.action === 'calculatePriceDrop') {
    // Calculate price drop percentage
    const priceDrop = calculatePriceDrop(request.product);
    sendResponse({ success: true, priceDrop });
    return true;
  }
});

// Track a new product
async function trackProduct(product) {
  try {
    const result = await chrome.storage.local.get(['trackedProducts']);
    const trackedProducts = result.trackedProducts || {};
    
    // Check if already tracking - if so, update price
    if (trackedProducts[product.asin]) {
      const existing = trackedProducts[product.asin];
      
      // Only add new price point if price changed
      const lastPrice = existing.priceHistory[existing.priceHistory.length - 1]?.price;
      if (lastPrice !== product.currentPrice) {
        existing.priceHistory.push({
          price: product.currentPrice,
          timestamp: Date.now()
        });
        existing.currentPrice = product.currentPrice;
      }
      
      // Calculate deal score
      existing.dealScore = calculateDealScore(existing);
      existing.priceDrop = calculatePriceDrop(existing);
      
      trackedProducts[product.asin] = existing;
      
      await chrome.storage.local.set({ trackedProducts });
      
      return { 
        success: true, 
        message: 'Product updated!',
        dealScore: existing.dealScore,
        priceDrop: existing.priceDrop
      };
    }
    
    // New product - add timestamp and initialize price history
    product.trackedSince = Date.now();
    product.priceHistory = product.priceHistory || [];
    
    // Add current price to history
    product.priceHistory.push({
      price: product.currentPrice,
      timestamp: Date.now()
    });
    
    // Calculate initial deal score (will be neutral for new products)
    product.dealScore = calculateDealScore(product);
    product.priceDrop = calculatePriceDrop(product);
    
    trackedProducts[product.asin] = product;
    
    await chrome.storage.local.set({ trackedProducts });
    
    return { 
      success: true, 
      message: 'Product tracked successfully!',
      dealScore: product.dealScore,
      priceDrop: product.priceDrop
    };
  } catch (error) {
    console.error('Error tracking product:', error);
    return { success: false, error: error.message };
  }
}

// Stop tracking a product
async function stopTracking(asin) {
  try {
    const result = await chrome.storage.local.get(['trackedProducts', 'priceAlerts']);
    const trackedProducts = result.trackedProducts || {};
    const priceAlerts = result.priceAlerts || {};
    
    delete trackedProducts[asin];
    delete priceAlerts[asin];
    
    await chrome.storage.local.set({ trackedProducts, priceAlerts });
    
    return { success: true, message: 'Stopped tracking product' };
  } catch (error) {
    console.error('Error stopping tracking:', error);
    return { success: false, error: error.message };
  }
}

// Set price alert
async function setAlert(asin, alert) {
  try {
    const result = await chrome.storage.local.get(['priceAlerts']);
    const priceAlerts = result.priceAlerts || {};
    
    priceAlerts[asin] = {
      ...alert,
      createdAt: Date.now()
    };
    
    await chrome.storage.local.set({ priceAlerts });
    
    return { success: true, message: 'Alert set successfully!' };
  } catch (error) {
    console.error('Error setting alert:', error);
    return { success: false, error: error.message };
  }
}

// Get current price from Amazon page
async function getCurrentPrice(url) {
  try {
    // This would typically involve fetching the page or using an API
    // For demo purposes, we'll return a mock response
    return { success: true, price: null };
  } catch (error) {
    console.error('Error getting current price:', error);
    return { success: false, error: error.message };
  }
}

// ============================================================================
// FEATURE 1: GOOD DEAL SCORE CALCULATOR
// ============================================================================

/**
 * Calculate deal score (0-100) based on price history
 * Accounts for: price position, volatility, trends, recency
 * Returns: { score, badge, color, message }
 */
function calculateDealScore(product) {
  const priceHistory = product.priceHistory || [];
  const currentPrice = product.currentPrice;
  
  // Edge case: No history yet
  if (priceHistory.length === 0) {
    return {
      score: 50,
      badge: '😐 New',
      color: '#6B7280',
      message: 'Just started tracking - check back soon!',
      emoji: '😐'
    };
  }
  
  // Edge case: Only one data point
  if (priceHistory.length === 1) {
    return {
      score: 50,
      badge: '😐 New',
      color: '#6B7280',
      message: 'Need more data to calculate deal score',
      emoji: '😐'
    };
  }
  
  const prices = priceHistory.map(h => h.price);
  const lowestPrice = Math.min(...prices);
  const highestPrice = Math.max(...prices);
  const averagePrice = prices.reduce((a, b) => a + b, 0) / prices.length;
  const priceRange = highestPrice - lowestPrice;
  
  // Edge case: No price variation (all prices same)
  if (priceRange === 0) {
    return {
      score: 50,
      badge: '😐 Stable',
      color: '#6B7280',
      message: 'Price has been stable',
      emoji: '😐'
    };
  }
  
  // Calculate position score (0-40 points)
  // Where is current price relative to min/max?
  const positionScore = ((highestPrice - currentPrice) / priceRange) * 40;
  
  // Calculate deviation score (0-30 points)
  // How far below average?
  const deviation = ((averagePrice - currentPrice) / averagePrice) * 100;
  const deviationScore = Math.max(0, Math.min(30, deviation * 2));
  
  // Calculate trend score (0-20 points)
  // Is price trending down?
  const recentPrices = prices.slice(-5); // Last 5 data points
  let trendScore = 10; // Neutral
  if (recentPrices.length >= 2) {
    const firstRecent = recentPrices[0];
    const lastRecent = recentPrices[recentPrices.length - 1];
    const trendChange = ((firstRecent - lastRecent) / firstRecent) * 100;
    
    if (trendChange > 0) {
      // Trending down (good)
      trendScore = 10 + Math.min(10, trendChange * 2);
    } else if (trendChange < 0) {
      // Trending up (bad)
      trendScore = 10 - Math.min(10, Math.abs(trendChange) * 2);
    }
  }
  
  // Calculate recency bonus (0-10 points)
  // Reward if current price is at/near all-time low
  const recencyBonus = currentPrice === lowestPrice ? 10 : 
                       currentPrice <= lowestPrice * 1.05 ? 7 : 
                       currentPrice <= lowestPrice * 1.1 ? 4 : 0;
  
  // Total score
  let totalScore = Math.round(positionScore + deviationScore + trendScore + recencyBonus);
  totalScore = Math.max(0, Math.min(100, totalScore)); // Clamp to 0-100
  
  // Determine badge and color
  let badge, color, message, emoji;
  
  if (totalScore >= 85) {
    emoji = '🔥';
    badge = '🔥 Hot Deal';
    color = '#EF4444';
    message = 'Excellent price! Strong buy recommendation';
  } else if (totalScore >= 70) {
    emoji = '✅';
    badge = '✅ Good Deal';
    color = '#10B981';
    message = 'Good price - recommended to buy';
  } else if (totalScore >= 55) {
    emoji = '👍';
    badge = '👍 Fair Price';
    color = '#3B82F6';
    message = 'Reasonable price - decent time to buy';
  } else if (totalScore >= 40) {
    emoji = '😐';
    badge = '😐 Average';
    color = '#F59E0B';
    message = 'Average price - consider waiting';
  } else {
    emoji = '🚫';
    badge = '🚫 Overpriced';
    color = '#EF4444';
    message = 'Price is high - wait for better deal';
  }
  
  // Add percentage context
  const percentBelowMax = ((highestPrice - currentPrice) / highestPrice * 100).toFixed(0);
  const percentVsAvg = ((averagePrice - currentPrice) / averagePrice * 100).toFixed(0);
  
  if (currentPrice < averagePrice) {
    message += ` (${percentVsAvg}% below average)`;
  } else if (currentPrice > averagePrice) {
    message += ` (${Math.abs(percentVsAvg)}% above average)`;
  }
  
  return {
    score: totalScore,
    badge,
    color,
    message,
    emoji,
    percentBelowMax,
    percentVsAvg,
    lowestPrice,
    highestPrice,
    averagePrice
  };
}

// ============================================================================
// FEATURE 2: AMAZON WISHLIST IMPORT
// ============================================================================

/**
 * Import products from Amazon wishlist
 */
async function importWishlist(wishlistItems) {
  try {
    const result = await chrome.storage.local.get(['trackedProducts']);
    const trackedProducts = result.trackedProducts || {};
    let imported = 0;
    let skipped = 0;
    
    for (const item of wishlistItems) {
      // Skip if already tracking
      if (trackedProducts[item.asin]) {
        skipped++;
        continue;
      }
      
      // Add to tracked products
      const product = {
        asin: item.asin,
        title: item.title,
        currentPrice: item.price,
        image: item.image,
        url: item.url,
        currency: item.currency || 'USD',
        domain: item.domain,
        trackedSince: Date.now(),
        priceHistory: [{
          price: item.price,
          timestamp: Date.now()
        }],
        importedFromWishlist: true
      };
      
      trackedProducts[item.asin] = product;
      imported++;
    }
    
    await chrome.storage.local.set({ trackedProducts });
    
    return {
      success: true,
      imported,
      skipped,
      total: wishlistItems.length,
      message: `Successfully imported ${imported} products! ${skipped > 0 ? `(${skipped} already tracked)` : ''}`
    };
  } catch (error) {
    console.error('Error importing wishlist:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// FEATURE 3: PRICE DROP PERCENTAGE CALCULATOR
// ============================================================================

/**
 * Calculate price drop percentage from original/highest
 */
function calculatePriceDrop(product) {
  const priceHistory = product.priceHistory || [];
  const currentPrice = product.currentPrice;
  
  if (priceHistory.length === 0) {
    return {
      dropPercentage: 0,
      dropAmount: 0,
      fromPrice: currentPrice,
      hasDropped: false
    };
  }
  
  const prices = priceHistory.map(h => h.price);
  const originalPrice = priceHistory[0].price; // First tracked price
  const highestPrice = Math.max(...prices);
  
  // Calculate drop from both original and highest
  const dropFromOriginal = originalPrice - currentPrice;
  const dropFromHighest = highestPrice - currentPrice;
  
  // Use whichever is more impressive
  const dropAmount = Math.max(dropFromOriginal, dropFromHighest);
  const fromPrice = dropAmount === dropFromOriginal ? originalPrice : highestPrice;
  const dropPercentage = (dropAmount / fromPrice) * 100;
  
  return {
    dropPercentage: Math.max(0, dropPercentage),
    dropAmount: Math.max(0, dropAmount),
    fromPrice,
    hasDropped: dropAmount > 0,
    isSignificant: dropPercentage >= 10 // 10%+ is significant
  };
}

// Analytics tracking (anonymous)
function trackEvent(category, action, label) {
  // Could integrate with privacy-respecting analytics here
  console.log('Event:', category, action, label);
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    checkAllTrackedPrices,
    checkProductPrice,
    sendPriceAlert,
    trackProduct,
    stopTracking,
    setAlert
  };
}

