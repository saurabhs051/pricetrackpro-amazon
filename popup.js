// PriceTrackPro - Popup Script
// Handles popup UI interactions and data display

let currentProduct = null;
let currentChart = null;
let currentPeriod = 7;

// Initialize popup when opened
document.addEventListener('DOMContentLoaded', async () => {
  await loadCurrentProduct();
  setupEventListeners();
  setupTabs();
  loadAlerts();
  loadTrackedProducts();
});

// Setup event listeners
function setupEventListeners() {
  // Refresh button
  document.getElementById('refreshBtn')?.addEventListener('click', () => {
    loadCurrentProduct();
    showToast('Refreshed!', 'success');
  });
  
  // Settings button
  document.getElementById('settingsBtn')?.addEventListener('click', () => {
    // Could open settings page
    showToast('Settings coming soon!', 'info');
  });
  
  // Track/Stop tracking buttons
  document.getElementById('trackPriceBtn')?.addEventListener('click', trackCurrentProduct);
  document.getElementById('stopTrackingBtn')?.addEventListener('click', stopTrackingProduct);
  
  // Chart period filters
  document.querySelectorAll('.chart-filter').forEach(button => {
    button.addEventListener('click', (e) => {
      document.querySelectorAll('.chart-filter').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      currentPeriod = e.target.dataset.period === 'all' ? 'all' : parseInt(e.target.dataset.period);
      updateChart();
    });
  });
  
  // Set alert button
  document.getElementById('setAlertBtn')?.addEventListener('click', setAlert);
  
  // Clear all tracked products
  document.getElementById('clearAllBtn')?.addEventListener('click', clearAllTracked);
}

// Setup tab navigation
function setupTabs() {
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', (e) => {
      const targetTab = e.currentTarget.dataset.tab;
      
      // Update active tab
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      e.currentTarget.classList.add('active');
      
      // Update active content
      document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
      });
      document.getElementById(`${targetTab}Tab`).classList.add('active');
    });
  });
}

// Load current product from active tab
async function loadCurrentProduct() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab || !isAmazonProductPage(tab.url)) {
      showNotAmazonState();
      return;
    }
    
    // Get product info from content script
    const response = await chrome.tabs.sendMessage(tab.id, { action: 'getProductInfo' });
    
    if (response && response.success && response.product) {
      currentProduct = response.product;
      await displayProductInfo(currentProduct);
    } else {
      showNotAmazonState();
    }
  } catch (error) {
    console.error('Error loading product:', error);
    showNotAmazonState();
  }
}

// Check if URL is Amazon product page
function isAmazonProductPage(url) {
  if (!url) return false;
  const amazonDomains = [
    'amazon.com', 'amazon.ca', 'amazon.co.uk', 'amazon.de',
    'amazon.fr', 'amazon.it', 'amazon.es', 'amazon.co.jp',
    'amazon.in', 'amazon.com.au', 'amazon.com.mx', 'amazon.com.br'
  ];
  return amazonDomains.some(domain => url.includes(domain)) && 
         (url.includes('/dp/') || url.includes('/gp/product/'));
}

// Show "not on Amazon" state
function showNotAmazonState() {
  document.getElementById('notAmazon').classList.remove('hidden');
  document.getElementById('productInfo').classList.add('hidden');
}

// Display product information
async function displayProductInfo(product) {
  document.getElementById('notAmazon').classList.add('hidden');
  document.getElementById('productInfo').classList.remove('hidden');
  
  // Set product details
  document.getElementById('productImage').src = product.image || 'icons/icon128.png';
  document.getElementById('productTitle').textContent = product.title;
  document.getElementById('currentPrice').textContent = `$${product.currentPrice.toFixed(2)}`;
  
  // Check if product is being tracked
  const result = await chrome.storage.local.get(['trackedProducts']);
  const trackedProducts = result.trackedProducts || {};
  const trackedProduct = trackedProducts[product.asin];
  
  if (trackedProduct) {
    // Product is tracked - show stop button and stats
    document.getElementById('trackPriceBtn').classList.add('hidden');
    document.getElementById('stopTrackingBtn').classList.remove('hidden');
    
    // Display NEW FEATURES: Deal Score & Price Drop
    displayDealScore(trackedProduct);
    displayPriceDrop(trackedProduct);
    
    displayPriceStats(trackedProduct);
    displayPriceChart(trackedProduct);
  } else {
    // Product not tracked - show track button
    document.getElementById('trackPriceBtn').classList.remove('hidden');
    document.getElementById('stopTrackingBtn').classList.add('hidden');
    
    // Hide new feature containers
    document.getElementById('dealScoreContainer').classList.add('hidden');
    document.getElementById('priceDropContainer').classList.add('hidden');
    
    displayPriceStats(null);
  }
}

// Display Deal Score (NEW FEATURE)
function displayDealScore(trackedProduct) {
  const container = document.getElementById('dealScoreContainer');
  
  if (!trackedProduct.dealScore) {
    container.classList.add('hidden');
    return;
  }
  
  const ds = trackedProduct.dealScore;
  
  container.innerHTML = `
    <div class="deal-score-badge" style="background: ${ds.color}15; border-color: ${ds.color};">
      <div class="deal-score-header">
        <span class="deal-score-emoji">${ds.emoji}</span>
        <span class="deal-score-title" style="color: ${ds.color};">${ds.badge}</span>
        <span class="deal-score-number" style="background: ${ds.color}; color: white;">${ds.score}/100</span>
      </div>
      <p class="deal-score-message">${ds.message}</p>
    </div>
  `;
  
  container.classList.remove('hidden');
}

// Display Price Drop Badge (NEW FEATURE)
function displayPriceDrop(trackedProduct) {
  const container = document.getElementById('priceDropContainer');
  
  if (!trackedProduct.priceDrop || !trackedProduct.priceDrop.isSignificant) {
    container.classList.add('hidden');
    return;
  }
  
  const pd = trackedProduct.priceDrop;
  
  container.innerHTML = `
    <div class="price-drop-badge-popup">
      <div class="price-drop-main">
        <span class="price-drop-emoji">🔥</span>
        <span class="price-drop-percentage">↓ ${pd.dropPercentage.toFixed(0)}% OFF</span>
      </div>
      <p class="price-drop-savings">Save $${pd.dropAmount.toFixed(2)} from $${pd.fromPrice.toFixed(2)}</p>
    </div>
  `;
  
  container.classList.remove('hidden');
}

// Display price statistics
function displayPriceStats(trackedProduct) {
  if (!trackedProduct || !trackedProduct.priceHistory || trackedProduct.priceHistory.length === 0) {
    document.getElementById('lowestPrice').textContent = '--';
    document.getElementById('highestPrice').textContent = '--';
    document.getElementById('averagePrice').textContent = '--';
    document.getElementById('trackedSince').textContent = '--';
    return;
  }
  
  const prices = trackedProduct.priceHistory.map(h => h.price);
  const lowest = Math.min(...prices);
  const highest = Math.max(...prices);
  const average = prices.reduce((a, b) => a + b, 0) / prices.length;
  
  document.getElementById('lowestPrice').textContent = `$${lowest.toFixed(2)}`;
  document.getElementById('highestPrice').textContent = `$${highest.toFixed(2)}`;
  document.getElementById('averagePrice').textContent = `$${average.toFixed(2)}`;
  
  const trackedSince = new Date(trackedProduct.trackedSince);
  const daysAgo = Math.floor((Date.now() - trackedProduct.trackedSince) / (1000 * 60 * 60 * 24));
  document.getElementById('trackedSince').textContent = daysAgo === 0 ? 'Today' : `${daysAgo}d ago`;
  
  // Show price change
  if (prices.length > 1) {
    const firstPrice = prices[0];
    const currentPrice = prices[prices.length - 1];
    const change = currentPrice - firstPrice;
    const changePercent = (change / firstPrice) * 100;
    
    const priceChangeInfo = document.getElementById('priceChangeInfo');
    const priceChangeText = document.getElementById('priceChangeText');
    
    if (change !== 0) {
      priceChangeInfo.classList.remove('hidden');
      const arrow = change > 0 ? '↑' : '↓';
      const color = change > 0 ? '#EF4444' : '#10B981';
      priceChangeText.textContent = `${arrow} $${Math.abs(change).toFixed(2)} (${Math.abs(changePercent).toFixed(1)}%)`;
      priceChangeText.style.color = color;
    }
  }
}

// Display price chart
function displayPriceChart(trackedProduct) {
  if (!trackedProduct || !trackedProduct.priceHistory || trackedProduct.priceHistory.length === 0) {
    return;
  }
  
  updateChart();
}

// Update chart based on current period
function updateChart() {
  if (!currentProduct) return;
  
  chrome.storage.local.get(['trackedProducts'], (result) => {
    const trackedProducts = result.trackedProducts || {};
    const trackedProduct = trackedProducts[currentProduct.asin];
    
    if (!trackedProduct || !trackedProduct.priceHistory) return;
    
    let priceHistory = trackedProduct.priceHistory;
    
    // Filter by period
    if (currentPeriod !== 'all') {
      const cutoff = Date.now() - (currentPeriod * 24 * 60 * 60 * 1000);
      priceHistory = priceHistory.filter(h => h.timestamp >= cutoff);
    }
    
    if (priceHistory.length === 0) return;
    
    const canvas = document.getElementById('priceChart');
    const ctx = canvas.getContext('2d');
    
    // Destroy existing chart
    if (currentChart) {
      currentChart.destroy();
    }
    
    // Prepare data
    const labels = priceHistory.map(h => {
      const date = new Date(h.timestamp);
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    });
    
    const prices = priceHistory.map(h => h.price);
    
    // Create chart
    currentChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Price',
          data: prices,
          borderColor: '#FF6B35',
          backgroundColor: 'rgba(255, 107, 53, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: '#FF6B35',
          pointBorderColor: '#fff',
          pointBorderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: '#1F2937',
            titleColor: '#F9FAFB',
            bodyColor: '#F9FAFB',
            borderColor: '#374151',
            borderWidth: 1,
            padding: 12,
            displayColors: false,
            callbacks: {
              label: (context) => `$${context.parsed.y.toFixed(2)}`
            }
          }
        },
        scales: {
          x: {
            grid: {
              display: false
            },
            ticks: {
              color: '#6B7280',
              font: {
                size: 11
              }
            }
          },
          y: {
            grid: {
              color: '#E5E7EB',
              drawBorder: false
            },
            ticks: {
              color: '#6B7280',
              font: {
                size: 11
              },
              callback: (value) => `$${value.toFixed(0)}`
            }
          }
        }
      }
    });
  });
}

// Track current product
async function trackCurrentProduct() {
  if (!currentProduct) return;
  
  const button = document.getElementById('trackPriceBtn');
  button.disabled = true;
  button.textContent = 'Tracking...';
  
  try {
    const response = await chrome.runtime.sendMessage({
      action: 'trackProduct',
      product: currentProduct
    });
    
    if (response && response.success) {
      showToast('Product tracked successfully!', 'success');
      await loadCurrentProduct();
      await loadTrackedProducts();
    } else {
      showToast('Error tracking product', 'error');
      button.disabled = false;
      button.textContent = 'Track This Product';
    }
  } catch (error) {
    console.error('Error:', error);
    showToast('Error tracking product', 'error');
    button.disabled = false;
    button.textContent = 'Track This Product';
  }
}

// Stop tracking product
async function stopTrackingProduct() {
  if (!currentProduct) return;
  
  if (!confirm('Stop tracking this product?')) return;
  
  try {
    const response = await chrome.runtime.sendMessage({
      action: 'stopTracking',
      asin: currentProduct.asin
    });
    
    if (response && response.success) {
      showToast('Stopped tracking', 'info');
      await loadCurrentProduct();
      await loadTrackedProducts();
    } else {
      showToast('Error stopping tracking', 'error');
    }
  } catch (error) {
    console.error('Error:', error);
    showToast('Error stopping tracking', 'error');
  }
}

// Set price alert
async function setAlert() {
  if (!currentProduct) return;
  
  const targetPrice = parseFloat(document.getElementById('alertPrice').value);
  const percentageDrop = parseInt(document.getElementById('alertPercentage').value);
  
  if (!targetPrice && !percentageDrop) {
    showToast('Enter a target price or percentage', 'error');
    return;
  }
  
  const alert = {};
  if (targetPrice && targetPrice > 0) {
    alert.targetPrice = targetPrice;
  }
  if (percentageDrop && percentageDrop > 0) {
    alert.percentageDrop = percentageDrop;
  }
  
  try {
    const response = await chrome.runtime.sendMessage({
      action: 'setAlert',
      asin: currentProduct.asin,
      alert: alert
    });
    
    if (response && response.success) {
      showToast('Alert set!', 'success');
      document.getElementById('alertPrice').value = '';
      document.getElementById('alertPercentage').value = '';
      await loadAlerts();
    } else {
      showToast('Error setting alert', 'error');
    }
  } catch (error) {
    console.error('Error:', error);
    showToast('Error setting alert', 'error');
  }
}

// Load alerts
async function loadAlerts() {
  const result = await chrome.storage.local.get(['priceAlerts', 'trackedProducts']);
  const priceAlerts = result.priceAlerts || {};
  const trackedProducts = result.trackedProducts || {};
  
  const alertsList = document.getElementById('alertsList');
  const noAlerts = document.getElementById('noAlerts');
  
  const alerts = Object.entries(priceAlerts);
  
  if (alerts.length === 0) {
    alertsList.innerHTML = '';
    noAlerts.classList.remove('hidden');
    return;
  }
  
  noAlerts.classList.add('hidden');
  
  alertsList.innerHTML = alerts.map(([asin, alert]) => {
    const product = trackedProducts[asin];
    if (!product) return '';
    
    const alertText = [];
    if (alert.targetPrice) {
      alertText.push(`Price drops below $${alert.targetPrice.toFixed(2)}`);
    }
    if (alert.percentageDrop) {
      alertText.push(`Price drops by ${alert.percentageDrop}%`);
    }
    
    return `
      <div class="alert-card">
        <div class="alert-info">
          <div class="alert-product">${product.title.substring(0, 50)}...</div>
          <div class="alert-condition">${alertText.join(' OR ')}</div>
        </div>
        <button class="alert-remove" data-asin="${asin}">✕</button>
      </div>
    `;
  }).join('');
  
  // Add remove listeners
  document.querySelectorAll('.alert-remove').forEach(button => {
    button.addEventListener('click', async (e) => {
      const asin = e.target.dataset.asin;
      await removeAlert(asin);
    });
  });
}

// Remove alert
async function removeAlert(asin) {
  const result = await chrome.storage.local.get(['priceAlerts']);
  const priceAlerts = result.priceAlerts || {};
  
  delete priceAlerts[asin];
  
  await chrome.storage.local.set({ priceAlerts });
  showToast('Alert removed', 'info');
  await loadAlerts();
}

// Load tracked products
async function loadTrackedProducts() {
  const result = await chrome.storage.local.get(['trackedProducts']);
  const trackedProducts = result.trackedProducts || {};
  
  const dealsList = document.getElementById('dealsList');
  const noDeals = document.getElementById('noDeals');
  
  const products = Object.values(trackedProducts);
  
  if (products.length === 0) {
    dealsList.innerHTML = '';
    noDeals.classList.remove('hidden');
    return;
  }
  
  noDeals.classList.add('hidden');
  
  dealsList.innerHTML = products.map(product => {
    const priceHistory = product.priceHistory || [];
    const currentPrice = priceHistory[priceHistory.length - 1]?.price || product.currentPrice;
    const lowestPrice = priceHistory.length > 0 ? Math.min(...priceHistory.map(h => h.price)) : currentPrice;
    const isLowest = currentPrice === lowestPrice;
    
    // Get deal score and price drop info
    const dealScore = product.dealScore || null;
    const priceDrop = product.priceDrop || null;
    
    return `
      <div class="deal-card" data-asin="${product.asin}">
        <img src="${product.image}" alt="" class="deal-image">
        <div class="deal-info">
          <div class="deal-title">${product.title.substring(0, 60)}...</div>
          
          <!-- Deal Score Mini Badge -->
          ${dealScore ? `
            <div class="deal-mini-score" style="background: ${dealScore.color}20; color: ${dealScore.color}; border-color: ${dealScore.color};">
              <span>${dealScore.emoji}</span>
              <span>${dealScore.score}/100</span>
            </div>
          ` : ''}
          
          <div class="deal-price">
            <span class="deal-current">$${currentPrice.toFixed(2)}</span>
            ${isLowest ? '<span class="deal-badge">Lowest Price!</span>' : ''}
            ${priceDrop && priceDrop.isSignificant ? `<span class="deal-badge deal-badge-drop">↓${priceDrop.dropPercentage.toFixed(0)}%</span>` : ''}
          </div>
          <button class="deal-view" data-url="${product.url}">View on Amazon →</button>
        </div>
      </div>
    `;
  }).join('');
  
  // Add click listeners
  document.querySelectorAll('.deal-view').forEach(button => {
    button.addEventListener('click', (e) => {
      const url = e.target.dataset.url;
      chrome.tabs.create({ url });
    });
  });
}

// Clear all tracked products
async function clearAllTracked() {
  if (!confirm('Remove all tracked products?')) return;
  
  await chrome.storage.local.set({ trackedProducts: {}, priceAlerts: {} });
  showToast('All products removed', 'info');
  await loadTrackedProducts();
  await loadAlerts();
}

// Show toast notification
function showToast(message, type = 'info') {
  // Create toast if it doesn't exist
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  
  toast.textContent = message;
  toast.className = `toast toast-${type} show`;
  
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

// Chart.js is loaded from local file (lib/chart.min.js) in popup.html
// No need to load from CDN anymore - fixes CSP errors!

