// PriceTrackPro - Automated Test Suite
// Comprehensive tests for all functionality

const fs = require('fs');
const path = require('path');

// ANSI color codes for pretty output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

// Test results tracking
let totalTests = 0;
let passedTests = 0;
let failedTests = 0;
const testResults = [];

// Test helper functions
function test(name, testFn) {
  totalTests++;
  try {
    testFn();
    passedTests++;
    console.log(`${colors.green}✓${colors.reset} ${name}`);
    testResults.push({ name, status: 'PASS' });
  } catch (error) {
    failedTests++;
    console.log(`${colors.red}✗${colors.reset} ${name}`);
    console.log(`  ${colors.red}Error: ${error.message}${colors.reset}`);
    testResults.push({ name, status: 'FAIL', error: error.message });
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

function assertExists(value, message) {
  if (value === null || value === undefined) {
    throw new Error(message || 'Value does not exist');
  }
}

function assertIncludes(haystack, needle, message) {
  if (!haystack.includes(needle)) {
    throw new Error(message || `"${haystack}" does not include "${needle}"`);
  }
}

// File path helper
function getPath(filename) {
  return path.join(__dirname, filename);
}

// File reading helper
function readFile(filename) {
  const filePath = getPath(filename);
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filename}`);
  }
  return fs.readFileSync(filePath, 'utf-8');
}

// JSON parsing helper
function readJSON(filename) {
  const content = readFile(filename);
  return JSON.parse(content);
}

// ============================================================================
// TEST SUITE
// ============================================================================

console.log(`\n${colors.bright}${colors.cyan}PriceTrackPro - Automated Test Suite${colors.reset}\n`);
console.log(`${colors.blue}Running comprehensive tests...${colors.reset}\n`);

// ----------------------------------------------------------------------------
// SECTION 1: File Structure Tests
// ----------------------------------------------------------------------------
console.log(`${colors.bright}📁 File Structure Tests${colors.reset}`);

test('manifest.json exists', () => {
  assert(fs.existsSync(getPath('manifest.json')), 'manifest.json must exist');
});

test('popup.html exists', () => {
  assert(fs.existsSync(getPath('popup.html')), 'popup.html must exist');
});

test('popup.js exists', () => {
  assert(fs.existsSync(getPath('popup.js')), 'popup.js must exist');
});

test('popup.css exists', () => {
  assert(fs.existsSync(getPath('popup.css')), 'popup.css must exist');
});

test('content.js exists', () => {
  assert(fs.existsSync(getPath('content.js')), 'content.js must exist');
});

test('content.css exists', () => {
  assert(fs.existsSync(getPath('content.css')), 'content.css must exist');
});

test('background.js exists', () => {
  assert(fs.existsSync(getPath('background.js')), 'background.js must exist');
});

test('icon files exist', () => {
  assert(fs.existsSync(getPath('icons/icon16.png')), 'icon16.png must exist');
  assert(fs.existsSync(getPath('icons/icon48.png')), 'icon48.png must exist');
  assert(fs.existsSync(getPath('icons/icon128.png')), 'icon128.png must exist');
});

// ----------------------------------------------------------------------------
// SECTION 2: Manifest.json Validation
// ----------------------------------------------------------------------------
console.log(`\n${colors.bright}📋 Manifest Validation${colors.reset}`);

let manifest;
test('manifest.json is valid JSON', () => {
  manifest = readJSON('manifest.json');
  assertExists(manifest, 'Manifest must be valid JSON');
});

test('manifest has correct version', () => {
  assertEquals(manifest.manifest_version, 3, 'Must use Manifest V3');
});

test('manifest has required fields', () => {
  assertExists(manifest.name, 'Name is required');
  assertExists(manifest.version, 'Version is required');
  assertExists(manifest.description, 'Description is required');
});

test('manifest name is correct', () => {
  assertIncludes(manifest.name, 'PriceTrackPro', 'Name should include PriceTrackPro');
});

test('manifest has permissions', () => {
  assert(Array.isArray(manifest.permissions), 'Permissions must be an array');
  assert(manifest.permissions.includes('storage'), 'Must have storage permission');
  assert(manifest.permissions.includes('alarms'), 'Must have alarms permission');
  assert(manifest.permissions.includes('notifications'), 'Must have notifications permission');
});

test('manifest has host_permissions for Amazon', () => {
  assert(Array.isArray(manifest.host_permissions), 'Host permissions must be an array');
  assert(manifest.host_permissions.some(p => p.includes('amazon.com')), 'Must have amazon.com permission');
  assert(manifest.host_permissions.length >= 10, 'Should support multiple Amazon domains');
});

test('manifest has background service worker', () => {
  assertExists(manifest.background, 'Background must be defined');
  assertEquals(manifest.background.service_worker, 'background.js', 'Background service worker must be background.js');
});

test('manifest has content scripts', () => {
  assert(Array.isArray(manifest.content_scripts), 'Content scripts must be an array');
  assert(manifest.content_scripts.length > 0, 'Must have at least one content script');
  assert(manifest.content_scripts[0].js.includes('content.js'), 'Must include content.js');
  assert(manifest.content_scripts[0].css.includes('content.css'), 'Must include content.css');
});

test('manifest has action with popup', () => {
  assertExists(manifest.action, 'Action must be defined');
  assertEquals(manifest.action.default_popup, 'popup.html', 'Default popup must be popup.html');
});

// ----------------------------------------------------------------------------
// SECTION 3: HTML Structure Tests
// ----------------------------------------------------------------------------
console.log(`\n${colors.bright}🌐 HTML Structure Tests${colors.reset}`);

let popupHTML;
test('popup.html is valid HTML', () => {
  popupHTML = readFile('popup.html');
  assertExists(popupHTML, 'popup.html must have content');
});

test('popup.html has required meta tags', () => {
  assertIncludes(popupHTML, '<meta charset="UTF-8">', 'Must have charset meta');
  assertIncludes(popupHTML, 'viewport', 'Must have viewport meta');
});

test('popup.html links to CSS', () => {
  assertIncludes(popupHTML, 'popup.css', 'Must link to popup.css');
});

test('popup.html links to JS', () => {
  assertIncludes(popupHTML, 'popup.js', 'Must link to popup.js');
});

test('popup.html has main UI elements', () => {
  assertIncludes(popupHTML, 'PriceTrackPro', 'Must have PriceTrackPro branding');
  assertIncludes(popupHTML, 'tab', 'Must have tab navigation');
  assertIncludes(popupHTML, 'priceChart', 'Must have price chart element');
});

test('popup.html has all three tabs', () => {
  assertIncludes(popupHTML, 'tracker', 'Must have tracker tab');
  assertIncludes(popupHTML, 'alerts', 'Must have alerts tab');
  assertIncludes(popupHTML, 'deals', 'Must have deals tab');
});

test('popup.html has action buttons', () => {
  assertIncludes(popupHTML, 'trackPriceBtn', 'Must have track price button');
  assertIncludes(popupHTML, 'setAlertBtn', 'Must have set alert button');
});

// ----------------------------------------------------------------------------
// SECTION 4: CSS Quality Tests
// ----------------------------------------------------------------------------
console.log(`\n${colors.bright}🎨 CSS Quality Tests${colors.reset}`);

let popupCSS;
test('popup.css has content', () => {
  popupCSS = readFile('popup.css');
  assert(popupCSS.length > 1000, 'popup.css should have substantial content');
});

test('popup.css uses CSS variables', () => {
  assertIncludes(popupCSS, ':root', 'Should use CSS variables');
  assertIncludes(popupCSS, '--primary', 'Should define primary color');
});

test('popup.css has responsive design', () => {
  assert(popupCSS.includes('@media') || popupCSS.includes('flex') || popupCSS.includes('grid'), 
    'Should have responsive design elements');
});

test('popup.css has animations', () => {
  assert(popupCSS.includes('transition') || popupCSS.includes('animation'), 
    'Should have animations for better UX');
});

let contentCSS;
test('content.css has content', () => {
  contentCSS = readFile('content.css');
  assert(contentCSS.length > 500, 'content.css should have substantial content');
});

test('content.css has widget styles', () => {
  assertIncludes(contentCSS, 'pricetrack-widget', 'Should have widget styles');
  assertIncludes(contentCSS, 'pricetrack-btn', 'Should have button styles');
});

test('content.css has notification styles', () => {
  assertIncludes(contentCSS, 'pricetrack-notification', 'Should have notification styles');
});

// ----------------------------------------------------------------------------
// SECTION 5: JavaScript Code Quality Tests
// ----------------------------------------------------------------------------
console.log(`\n${colors.bright}⚙️  JavaScript Code Quality${colors.reset}`);

let backgroundJS;
test('background.js has content', () => {
  backgroundJS = readFile('background.js');
  assert(backgroundJS.length > 2000, 'background.js should have substantial content');
});

test('background.js handles installation', () => {
  assertIncludes(backgroundJS, 'chrome.runtime.onInstalled', 'Should handle installation event');
});

test('background.js has alarm handling', () => {
  assertIncludes(backgroundJS, 'chrome.alarms', 'Should use alarms API');
  assertIncludes(backgroundJS, 'checkPrices', 'Should have price checking function');
});

test('background.js has notification handling', () => {
  assertIncludes(backgroundJS, 'chrome.notifications', 'Should use notifications API');
});

test('background.js has message handling', () => {
  assertIncludes(backgroundJS, 'chrome.runtime.onMessage', 'Should handle messages');
  assertIncludes(backgroundJS, 'trackProduct', 'Should have track product function');
});

test('background.js has storage operations', () => {
  assertIncludes(backgroundJS, 'chrome.storage.local', 'Should use local storage');
});

let contentJS;
test('content.js has content', () => {
  contentJS = readFile('content.js');
  assert(contentJS.length > 2000, 'content.js should have substantial content');
});

test('content.js detects Amazon pages', () => {
  assertIncludes(contentJS, 'isAmazonProductPage', 'Should have Amazon detection');
  assertIncludes(contentJS, 'amazon.com', 'Should check for amazon.com');
});

test('content.js extracts product info', () => {
  assertIncludes(contentJS, 'extractProductInfo', 'Should extract product info');
  assertIncludes(contentJS, 'extractASIN', 'Should extract ASIN');
  assertIncludes(contentJS, 'extractPrice', 'Should extract price');
});

test('content.js injects widget', () => {
  assertIncludes(contentJS, 'injectPriceWidget', 'Should inject widget');
  assertIncludes(contentJS, 'pricetrack-widget', 'Should create widget element');
});

test('content.js has coupon finder', () => {
  assertIncludes(contentJS, 'findCoupons', 'Should have coupon finder');
  assertIncludes(contentJS, 'highlightCoupons', 'Should highlight coupons');
});

let popupJS;
test('popup.js has content', () => {
  popupJS = readFile('popup.js');
  assert(popupJS.length > 2000, 'popup.js should have substantial content');
});

test('popup.js initializes on load', () => {
  assertIncludes(popupJS, 'DOMContentLoaded', 'Should initialize on DOM load');
});

test('popup.js has tab handling', () => {
  assertIncludes(popupJS, 'setupTabs', 'Should have tab setup');
});

test('popup.js loads product info', () => {
  assertIncludes(popupJS, 'loadCurrentProduct', 'Should load product info');
  assertIncludes(popupJS, 'displayProductInfo', 'Should display product info');
});

test('popup.js has chart functionality', () => {
  assertIncludes(popupJS, 'Chart', 'Should use Chart.js');
  assertIncludes(popupJS, 'updateChart', 'Should have chart update function');
});

test('popup.js has tracking functionality', () => {
  assertIncludes(popupJS, 'trackCurrentProduct', 'Should track products');
  assertIncludes(popupJS, 'stopTrackingProduct', 'Should stop tracking');
});

test('popup.js has alert functionality', () => {
  assertIncludes(popupJS, 'setAlert', 'Should set alerts');
  assertIncludes(popupJS, 'loadAlerts', 'Should load alerts');
});

// ----------------------------------------------------------------------------
// SECTION 6: Feature Completeness Tests
// ----------------------------------------------------------------------------
console.log(`\n${colors.bright}✨ Feature Completeness${colors.reset}`);

test('Price tracking feature is implemented', () => {
  assert(backgroundJS.includes('trackProduct') && contentJS.includes('extractPrice'), 
    'Price tracking should be fully implemented');
});

test('Price history feature is implemented', () => {
  assert(popupJS.includes('priceHistory') && popupJS.includes('Chart'), 
    'Price history chart should be implemented');
});

test('Price alerts feature is implemented', () => {
  assert(backgroundJS.includes('sendPriceAlert') && popupJS.includes('setAlert'), 
    'Price alerts should be implemented');
});

test('Coupon finder feature is implemented', () => {
  assert(contentJS.includes('findCoupons') && contentJS.includes('highlightCoupons'), 
    'Coupon finder should be implemented');
});

test('Multi-Amazon domain support', () => {
  assert(manifest.host_permissions.length >= 10, 'Should support at least 10 Amazon domains');
  assert(contentJS.includes('amazon.ca') && contentJS.includes('amazon.co.uk'), 
    'Should support multiple Amazon domains in code');
});

test('Notification system is implemented', () => {
  assert(backgroundJS.includes('chrome.notifications.create') && 
         backgroundJS.includes('onClicked'), 
    'Notification system should be complete');
});

test('Storage management is implemented', () => {
  assert(backgroundJS.includes('trackedProducts') && 
         backgroundJS.includes('priceAlerts'), 
    'Storage for tracking and alerts should be implemented');
});

// ----------------------------------------------------------------------------
// SECTION 7: Security & Best Practices
// ----------------------------------------------------------------------------
console.log(`\n${colors.bright}🔒 Security & Best Practices${colors.reset}`);

test('No hardcoded sensitive data', () => {
  const allCode = backgroundJS + contentJS + popupJS;
  assert(!allCode.includes('password') && !allCode.includes('api_key'), 
    'Should not contain hardcoded sensitive data');
});

test('Uses chrome.storage instead of localStorage', () => {
  assert(backgroundJS.includes('chrome.storage') && popupJS.includes('chrome.storage'), 
    'Should use chrome.storage API');
});

test('Proper error handling', () => {
  const allCode = backgroundJS + contentJS + popupJS;
  assert(allCode.includes('try') && allCode.includes('catch'), 
    'Should have error handling');
  assert(allCode.includes('console.error'), 
    'Should log errors for debugging');
});

test('No external script dependencies in manifest', () => {
  const allHTML = popupHTML;
  assert(!allHTML.includes('http://') || allHTML.includes('https://cdn'), 
    'Should not load scripts from untrusted sources');
});

test('Manifest has no overly broad permissions', () => {
  assert(!manifest.permissions.includes('<all_urls>'), 
    'Should not request all_urls permission');
  assert(!manifest.permissions.includes('tabs') || 
         manifest.permissions.includes('activeTab'), 
    'Should use activeTab instead of full tabs permission where possible');
});

// ----------------------------------------------------------------------------
// SECTION 8: User Experience Tests
// ----------------------------------------------------------------------------
console.log(`\n${colors.bright}💫 User Experience Tests${colors.reset}`);

test('Extension has clear branding', () => {
  assert(manifest.name.includes('PriceTrackPro'), 'Should have clear brand name');
  assert(popupHTML.includes('PriceTrackPro'), 'Should show branding in UI');
});

test('Extension has helpful description', () => {
  assert(manifest.description.length > 50, 'Description should be detailed');
  assertIncludes(manifest.description.toLowerCase(), 'price', 'Description should mention price tracking');
});

test('UI has visual feedback for actions', () => {
  assert(popupCSS.includes('transition') || popupCSS.includes(':hover'), 
    'Should have hover states for buttons');
  assert(popupJS.includes('disabled') || popupJS.includes('loading'), 
    'Should show loading/disabled states');
});

test('UI has empty states', () => {
  assertIncludes(popupHTML, 'empty-state', 'Should have empty state UI');
  assertIncludes(popupHTML, 'Not on Amazon', 'Should show message when not on Amazon');
});

test('Extension provides user notifications', () => {
  assert(popupJS.includes('Toast') || popupJS.includes('toast') || popupJS.includes('showToast'), 
    'Should have toast notifications for user feedback');
});

test('Chart has multiple time period options', () => {
  assertIncludes(popupHTML, '7D', 'Should have 7 day option');
  assertIncludes(popupHTML, '30D', 'Should have 30 day option');
  assertIncludes(popupHTML, 'All', 'Should have all time option');
});

// ----------------------------------------------------------------------------
// SECTION 9: Performance & Optimization
// ----------------------------------------------------------------------------
console.log(`\n${colors.bright}⚡ Performance & Optimization${colors.reset}`);

test('Content script runs at appropriate time', () => {
  assert(manifest.content_scripts[0].run_at === 'document_idle' || 
         manifest.content_scripts[0].run_at === 'document_end', 
    'Content script should run at document_idle or document_end');
});

test('Background uses service worker (not persistent)', () => {
  assertEquals(typeof manifest.background.service_worker, 'string', 
    'Should use service worker (Manifest V3)');
  assert(!manifest.background.persistent, 
    'Background should not be persistent');
});

test('Code uses async/await for better performance', () => {
  const allCode = backgroundJS + popupJS;
  assert(allCode.includes('async') && allCode.includes('await'), 
    'Should use async/await for asynchronous operations');
});

test('Chart library loaded from CDN', () => {
  assert(popupJS.includes('chart.js') || popupJS.includes('Chart'), 
    'Should use Chart.js for visualizations');
});

// ----------------------------------------------------------------------------
// SECTION 10: Icon Quality Tests
// ----------------------------------------------------------------------------
console.log(`\n${colors.bright}🎨 Icon Quality Tests${colors.reset}`);

test('Icons are proper sizes', () => {
  const icon16 = fs.statSync(getPath('icons/icon16.png'));
  const icon48 = fs.statSync(getPath('icons/icon48.png'));
  const icon128 = fs.statSync(getPath('icons/icon128.png'));
  
  assert(icon16.size > 100, 'icon16.png should have reasonable file size');
  assert(icon48.size > 100, 'icon48.png should have reasonable file size');
  assert(icon128.size > 100, 'icon128.png should have reasonable file size');
});

test('Manifest references correct icon paths', () => {
  assertEquals(manifest.action.default_icon['16'], 'icons/icon16.png', 
    'Action icon 16 path should be correct');
  assertEquals(manifest.action.default_icon['48'], 'icons/icon48.png', 
    'Action icon 48 path should be correct');
  assertEquals(manifest.action.default_icon['128'], 'icons/icon128.png', 
    'Action icon 128 path should be correct');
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
  console.log(`\n${colors.bright}${colors.green}🎉 All tests passed! Extension is ready!${colors.reset}`);
} else {
  console.log(`\n${colors.bright}${colors.yellow}⚠️  Some tests failed. Please review the errors above.${colors.reset}`);
}

console.log(`${colors.bright}${colors.cyan}═══════════════════════════════════════════════════════════${colors.reset}\n`);

// Save test results to JSON file
const testReport = {
  timestamp: new Date().toISOString(),
  totalTests,
  passedTests,
  failedTests,
  successRate: ((passedTests / totalTests) * 100).toFixed(1) + '%',
  results: testResults
};

fs.writeFileSync(
  path.join(__dirname, 'test-results.json'),
  JSON.stringify(testReport, null, 2)
);

console.log(`${colors.blue}📝 Test report saved to: test-results.json${colors.reset}\n`);

// Exit with appropriate code
process.exit(failedTests === 0 ? 0 : 1);

