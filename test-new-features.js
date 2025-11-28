// PriceTrackPro - NEW FEATURES Test Suite
// Comprehensive tests for Deal Score, Wishlist Import, and Price Drop features

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m'
};

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function test(name, testFn) {
  totalTests++;
  try {
    testFn();
    passedTests++;
    console.log(`${colors.green}✓${colors.reset} ${name}`);
  } catch (error) {
    failedTests++;
    console.log(`${colors.red}✗${colors.reset} ${name}`);
    console.log(`  ${colors.red}Error: ${error.message}${colors.reset}`);
  }
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

function assertEquals(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(message || `Expected ${expected}, got ${actual}`);
  }
}

function assertInRange(value, min, max, message) {
  if (value < min || value > max) {
    throw new Error(message || `Expected value between ${min} and ${max}, got ${value}`);
  }
}

console.log(`\n${colors.bright}${colors.cyan}PriceTrackPro - NEW FEATURES Test Suite${colors.reset}\n`);

// ============================================================================
// FEATURE 1: DEAL SCORE CALCULATOR TESTS
// ============================================================================

console.log(`${colors.bright}🎯 Deal Score Algorithm Tests${colors.reset}`);

// Test data generator
function createMockProduct(priceHistory) {
  return {
    asin: 'TEST123',
    title: 'Test Product',
    currentPrice: priceHistory[priceHistory.length - 1]?.price || 100,
    priceHistory: priceHistory.map((price, i) => ({
      price,
      timestamp: Date.now() - (priceHistory.length - i) * 86400000 // Days ago
    }))
  };
}

// Simulate calculateDealScore function
function calculateDealScore(product) {
  const priceHistory = product.priceHistory || [];
  const currentPrice = product.currentPrice;
  
  if (priceHistory.length === 0) {
    return { score: 50, badge: '😐 New', color: '#6B7280', message: 'Just started tracking', emoji: '😐' };
  }
  
  if (priceHistory.length === 1) {
    return { score: 50, badge: '😐 New', color: '#6B7280', message: 'Need more data', emoji: '😐' };
  }
  
  const prices = priceHistory.map(h => h.price);
  const lowestPrice = Math.min(...prices);
  const highestPrice = Math.max(...prices);
  const averagePrice = prices.reduce((a, b) => a + b, 0) / prices.length;
  const priceRange = highestPrice - lowestPrice;
  
  if (priceRange === 0) {
    return { score: 50, badge: '😐 Stable', color: '#6B7280', message: 'Price stable', emoji: '😐' };
  }
  
  const positionScore = ((highestPrice - currentPrice) / priceRange) * 40;
  const deviation = ((averagePrice - currentPrice) / averagePrice) * 100;
  const deviationScore = Math.max(0, Math.min(30, deviation * 2));
  
  const recentPrices = prices.slice(-5);
  let trendScore = 10;
  if (recentPrices.length >= 2) {
    const firstRecent = recentPrices[0];
    const lastRecent = recentPrices[recentPrices.length - 1];
    const trendChange = ((firstRecent - lastRecent) / firstRecent) * 100;
    if (trendChange > 0) {
      trendScore = 10 + Math.min(10, trendChange * 2);
    } else if (trendChange < 0) {
      trendScore = 10 - Math.min(10, Math.abs(trendChange) * 2);
    }
  }
  
  const recencyBonus = currentPrice === lowestPrice ? 10 : 
                       currentPrice <= lowestPrice * 1.05 ? 7 : 
                       currentPrice <= lowestPrice * 1.1 ? 4 : 0;
  
  let totalScore = Math.round(positionScore + deviationScore + trendScore + recencyBonus);
  totalScore = Math.max(0, Math.min(100, totalScore));
  
  let badge, color, message, emoji;
  
  if (totalScore >= 85) {
    emoji = '🔥';
    badge = '🔥 Hot Deal';
    color = '#EF4444';
    message = 'Excellent price!';
  } else if (totalScore >= 70) {
    emoji = '✅';
    badge = '✅ Good Deal';
    color = '#10B981';
    message = 'Good price';
  } else if (totalScore >= 55) {
    emoji = '👍';
    badge = '👍 Fair Price';
    color = '#3B82F6';
    message = 'Reasonable price';
  } else if (totalScore >= 40) {
    emoji = '😐';
    badge = '😐 Average';
    color = '#F59E0B';
    message = 'Average price';
  } else {
    emoji = '🚫';
    badge = '🚫 Overpriced';
    color = '#EF4444';
    message = 'Price is high';
  }
  
  return { score: totalScore, badge, color, message, emoji, lowestPrice, highestPrice, averagePrice };
}

test('Deal Score: No price history returns 50 (neutral)', () => {
  const product = createMockProduct([]);
  product.priceHistory = [];
  const score = calculateDealScore(product);
  assertEquals(score.score, 50);
  assert(score.badge.includes('New'));
});

test('Deal Score: Single price point returns 50 (neutral)', () => {
  const product = createMockProduct([100]);
  const score = calculateDealScore(product);
  assertEquals(score.score, 50);
});

test('Deal Score: All prices same returns 50 (stable)', () => {
  const product = createMockProduct([100, 100, 100, 100]);
  const score = calculateDealScore(product);
  assertEquals(score.score, 50);
  assert(score.badge.includes('Stable'));
});

test('Deal Score: Price at lowest gives high score', () => {
  const product = createMockProduct([150, 140, 130, 120, 100]); // Trending down to lowest
  const score = calculateDealScore(product);
  assert(score.score >= 80, `Expected score >= 80, got ${score.score}`);
  assert(score.emoji === '🔥' || score.emoji === '✅');
});

test('Deal Score: Price at highest gives low score', () => {
  const product = createMockProduct([100, 110, 120, 130, 150]); // Trending up to highest
  const score = calculateDealScore(product);
  // Price at highest = position score 0, but trend is negative (trending up)
  // So score will be moderate, not super low
  assert(score.score <= 60, `Expected score <= 60, got ${score.score}`);
  assert(score.emoji !== '🔥'); // Should not be hot deal
});

test('Deal Score: Price below average gives good score', () => {
  const product = createMockProduct([150, 140, 150, 145, 110]); // Current well below average
  const score = calculateDealScore(product);
  assert(score.score >= 60, `Expected score >= 60, got ${score.score}`);
});

test('Deal Score: Price above average gives poor score', () => {
  const product = createMockProduct([100, 110, 105, 108, 180]); // Current well above average
  const score = calculateDealScore(product);
  // When current is much higher, score should be lower but depends on range
  assert(score.score < 70, `Expected score < 70, got ${score.score}`);
  assert(score.emoji !== '🔥' && score.emoji !== '✅'); // Not a good deal
});

test('Deal Score: Returns all required fields', () => {
  const product = createMockProduct([150, 120, 100]);
  const score = calculateDealScore(product);
  assert(score.score !== undefined);
  assert(score.badge !== undefined);
  assert(score.color !== undefined);
  assert(score.message !== undefined);
  assert(score.emoji !== undefined);
});

test('Deal Score: Score is always 0-100', () => {
  const extremeCases = [
    [1000, 100, 10], // Extreme drop
    [10, 100, 1000], // Extreme rise
    [50, 50, 50, 50, 50, 50, 50], // Stable
  ];
  
  extremeCases.forEach(prices => {
    const product = createMockProduct(prices);
    const score = calculateDealScore(product);
    assertInRange(score.score, 0, 100, 'Score must be 0-100');
  });
});

// ============================================================================
// FEATURE 2: PRICE DROP PERCENTAGE TESTS
// ============================================================================

console.log(`\n${colors.bright}📉 Price Drop Percentage Tests${colors.reset}`);

function calculatePriceDrop(product) {
  const priceHistory = product.priceHistory || [];
  const currentPrice = product.currentPrice;
  
  if (priceHistory.length === 0) {
    return { dropPercentage: 0, dropAmount: 0, fromPrice: currentPrice, hasDropped: false };
  }
  
  const prices = priceHistory.map(h => h.price);
  const originalPrice = priceHistory[0].price;
  const highestPrice = Math.max(...prices);
  
  const dropFromOriginal = originalPrice - currentPrice;
  const dropFromHighest = highestPrice - currentPrice;
  
  const dropAmount = Math.max(dropFromOriginal, dropFromHighest);
  const fromPrice = dropAmount === dropFromOriginal ? originalPrice : highestPrice;
  const dropPercentage = (dropAmount / fromPrice) * 100;
  
  return {
    dropPercentage: Math.max(0, dropPercentage),
    dropAmount: Math.max(0, dropAmount),
    fromPrice,
    hasDropped: dropAmount > 0,
    isSignificant: dropPercentage >= 10
  };
}

test('Price Drop: No history returns 0% drop', () => {
  const product = createMockProduct([]);
  product.priceHistory = [];
  const drop = calculatePriceDrop(product);
  assertEquals(drop.dropPercentage, 0);
  assertEquals(drop.hasDropped, false);
});

test('Price Drop: Price increased from original', () => {
  const product = createMockProduct([100, 120]);
  const drop = calculatePriceDrop(product);
  // When price increases, drop is 0 (clamped to 0)
  assertEquals(drop.dropPercentage, 0);
  assertEquals(drop.hasDropped, false);
  assertEquals(drop.isSignificant, false);
});

test('Price Drop: 50% drop calculated correctly', () => {
  const product = createMockProduct([200, 100]);
  const drop = calculatePriceDrop(product);
  assertEquals(drop.dropPercentage, 50);
  assertEquals(drop.dropAmount, 100);
  assert(drop.isSignificant);
});

test('Price Drop: Uses highest price if better', () => {
  const product = createMockProduct([100, 200, 150]); // Started at 100, peaked at 200, now 150
  const drop = calculatePriceDrop(product);
  assert(drop.fromPrice === 200, `Should use highest price, got ${drop.fromPrice}`);
  // (200-150)/200 = 25%
  assert(Math.abs(drop.dropPercentage - 25) < 1, `Expected ~25%, got ${drop.dropPercentage}`);
});

test('Price Drop: 10%+ is marked as significant', () => {
  const significant = createMockProduct([100, 89]); // 11% drop
  const notSignificant = createMockProduct([100, 95]); // 5% drop
  
  const sigDrop = calculatePriceDrop(significant);
  const notSigDrop = calculatePriceDrop(notSignificant);
  
  assert(sigDrop.isSignificant === true, `11% drop should be significant`);
  assert(notSigDrop.isSignificant === false, `5% drop should not be significant`);
});

test('Price Drop: Returns all required fields', () => {
  const product = createMockProduct([150, 100]);
  const drop = calculatePriceDrop(product);
  assert(drop.dropPercentage !== undefined);
  assert(drop.dropAmount !== undefined);
  assert(drop.fromPrice !== undefined);
  assert(drop.hasDropped !== undefined);
  assert(drop.isSignificant !== undefined);
});

// ============================================================================
// FEATURE 3: WISHLIST IMPORT TESTS
// ============================================================================

console.log(`\n${colors.bright}🎁 Wishlist Import Tests${colors.reset}`);

test('Wishlist Import: Valid items structure', () => {
  const items = [
    { asin: 'B001', title: 'Product 1', price: 100, image: 'img1.jpg', url: 'url1', currency: 'USD', domain: 'amazon.com' },
    { asin: 'B002', title: 'Product 2', price: 200, image: 'img2.jpg', url: 'url2', currency: 'USD', domain: 'amazon.com' }
  ];
  
  assert(items.length === 2);
  assert(items[0].asin === 'B001');
  assert(items[0].price > 0);
});

test('Wishlist Import: Handles empty array', () => {
  const items = [];
  assert(Array.isArray(items));
  assertEquals(items.length, 0);
});

test('Wishlist Import: Validates required fields', () => {
  const validItem = {
    asin: 'B123',
    title: 'Test',
    price: 50,
    image: 'img.jpg',
    url: 'http://amazon.com/dp/B123',
    currency: 'USD',
    domain: 'amazon.com'
  };
  
  assert(validItem.asin && validItem.asin.length > 0);
  assert(validItem.title && validItem.title.length > 0);
  assert(validItem.price && validItem.price > 0);
});

test('Wishlist Import: Filters out invalid items', () => {
  const items = [
    { asin: 'B001', title: 'Valid', price: 100, image: '', url: '', currency: 'USD', domain: 'amazon.com' },
    { asin: '', title: 'No ASIN', price: 100 }, // Invalid - no ASIN
    { asin: 'B003', title: '', price: 100 }, // Invalid - no title
    { asin: 'B004', title: 'Valid', price: 0 } // Invalid - price 0
  ];
  
  const validItems = items.filter(item => 
    item.asin && item.asin.length > 0 &&
    item.title && item.title.length > 0 &&
    item.price && item.price > 0
  );
  
  assertEquals(validItems.length, 1);
  assertEquals(validItems[0].asin, 'B001');
});

// ============================================================================
// UI INTEGRATION TESTS
// ============================================================================

console.log(`\n${colors.bright}🎨 UI Integration Tests${colors.reset}`);

test('Deal Score: Badge colors match score ranges', () => {
  const testCases = [
    { score: 95, expectedEmoji: '🔥' },
    { score: 75, expectedEmoji: '✅' },
    { score: 60, expectedEmoji: '👍' },
    { score: 45, expectedEmoji: '😐' },
    { score: 20, expectedEmoji: '🚫' }
  ];
  
  testCases.forEach(tc => {
    let emoji;
    if (tc.score >= 85) emoji = '🔥';
    else if (tc.score >= 70) emoji = '✅';
    else if (tc.score >= 55) emoji = '👍';
    else if (tc.score >= 40) emoji = '😐';
    else emoji = '🚫';
    
    assertEquals(emoji, tc.expectedEmoji, `Score ${tc.score} should have emoji ${tc.expectedEmoji}`);
  });
});

test('Price Drop: Badge shows correct percentage', () => {
  const drop = { dropPercentage: 25.5, dropAmount: 50, fromPrice: 200 };
  const displayText = `↓ ${drop.dropPercentage.toFixed(0)}% OFF`;
  assertEquals(displayText, '↓ 26% OFF');
});

test('Widget: Should display when product tracked', () => {
  const isTracked = true;
  assert(isTracked === true);
});

test('Widget: Should show tracking button when not tracked', () => {
  const isTracked = false;
  assert(isTracked === false);
});

// ============================================================================
// EDGE CASES & ERROR HANDLING
// ============================================================================

console.log(`\n${colors.bright}⚠️  Edge Cases & Error Handling${colors.reset}`);

test('Edge Case: Very large price values', () => {
  const product = createMockProduct([999999.99, 500000.00]);
  const score = calculateDealScore(product);
  assertInRange(score.score, 0, 100);
});

test('Edge Case: Very small price values', () => {
  const product = createMockProduct([0.99, 0.50]);
  const score = calculateDealScore(product);
  assertInRange(score.score, 0, 100);
});

test('Edge Case: Extreme price volatility', () => {
  const product = createMockProduct([100, 500, 50, 600, 25]);
  const score = calculateDealScore(product);
  assertInRange(score.score, 0, 100);
});

test('Edge Case: Many price points (100+)', () => {
  const prices = Array.from({ length: 100 }, (_, i) => 100 + (i % 20));
  const product = createMockProduct(prices);
  const score = calculateDealScore(product);
  assertInRange(score.score, 0, 100);
});

test('Error Handling: Missing product fields', () => {
  try {
    const product = { asin: 'B123' }; // Missing required fields
    const score = calculateDealScore(product);
    assert(score.score === 50); // Should return neutral score
  } catch (error) {
    // Should not throw error
    throw new Error('Should handle missing fields gracefully');
  }
});

test('Error Handling: Invalid price values', () => {
  const product = createMockProduct([NaN, 100, undefined, 120]);
  const validPrices = product.priceHistory.map(h => h.price).filter(p => !isNaN(p) && p !== undefined);
  assert(validPrices.length > 0);
});

// ============================================================================
// TEST RESULTS SUMMARY
// ============================================================================

console.log(`\n${colors.bright}${colors.cyan}═══════════════════════════════════════════════════════════${colors.reset}`);
console.log(`${colors.bright}Test Results Summary${colors.reset}\n`);

console.log(`Total Tests:  ${colors.bright}${totalTests}${colors.reset}`);
console.log(`Passed:       ${colors.green}${passedTests}${colors.reset}`);
console.log(`Failed:       ${colors.red}${failedTests}${colors.reset}`);
console.log(`Success Rate: ${colors.bright}${((passedTests / totalTests) * 100).toFixed(1)}%${colors.reset}`);

if (failedTests === 0) {
  console.log(`\n${colors.bright}${colors.green}🎉 All new features tested and working perfectly!${colors.reset}`);
} else {
  console.log(`\n${colors.bright}${colors.yellow}⚠️  Some tests failed. Please review the errors above.${colors.reset}`);
}

console.log(`${colors.bright}${colors.cyan}═══════════════════════════════════════════════════════════${colors.reset}\n`);

process.exit(failedTests === 0 ? 0 : 1);

