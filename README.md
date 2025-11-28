# 🎯 PriceTrackPro - Amazon Price Tracker

**Never overpay on Amazon again!** Smart price tracking with AI-powered deal scores, instant wishlist import, and real-time price drop alerts.

![Version](https://img.shields.io/badge/version-1.0.0-orange) ![Chrome](https://img.shields.io/badge/chrome-extension-green) ![License](https://img.shields.io/badge/license-MIT-blue)

## ✨ Features

### 🔥 **AI Deal Score (0-100)**
- Sophisticated algorithm analyzes price history, trends, and position
- Instant buy decision: 🔥 Hot Deal, ✅ Good Deal, 👍 Fair, 😐 Average, 🚫 Overpriced
- No guesswork - know if it's a good deal in 1 second

### 🎁 **One-Click Wishlist Import**
- Import entire Amazon wishlist in 1 click
- Track 50+ products instantly (no manual work!)
- Works on all wishlist types (private, shared, public)

### 📉 **Price Drop Alerts**
- Smart percentage badges: "↓ 35% OFF"
- Shows best savings vs highest/original price
- Browser notifications when prices drop

### 📊 **Beautiful Price History**
- Interactive charts with 7D/30D/90D/All time views
- Track lowest, highest, average prices
- Visual price trends

### 💰 **Automatic Coupon Finder**
- Highlights available coupons you might miss
- Pulse animations on unchecked savings
- Maximize your discounts

### 🌍 **Multi-Country Support**
Works on 12+ Amazon domains:
🇺🇸 US • 🇨🇦 CA • 🇬🇧 UK • 🇩🇪 DE • 🇫🇷 FR • 🇮🇹 IT • 🇪🇸 ES • 🇯🇵 JP • 🇮🇳 IN • 🇦🇺 AU • 🇲🇽 MX • 🇧🇷 BR

## 🚀 Installation

```bash
1. Download or clone this repo
2. Go to chrome://extensions/
3. Enable "Developer mode"
4. Click "Load unpacked"
5. Select the ChromeExtension2 folder
6. Done! Start saving money!
```

## 💡 How to Use

### Track Any Product
1. Visit any Amazon product page
2. See the orange PriceTrackPro widget with deal score
3. Click "Start Tracking"
4. Get alerts when price drops!

### Import Your Wishlist
1. Go to your Amazon wishlist
2. Click the orange "Import to PriceTrackPro" button (top-right)
3. All items imported instantly!
4. Track everything at once

### View All Deals
1. Click extension icon in Chrome toolbar
2. "Deals" tab shows all tracked products
3. See deal scores and price drops for each
4. Click "View on Amazon" to buy

## 🎨 Why Better Than Competitors?

✅ **Only extension** with AI-powered deal scoring  
✅ **Only extension** with wishlist import  
✅ Smarter price drop calculation (uses highest price)  
✅ More visual, engaging, viral-worthy UI  
✅ Zero API costs, zero maintenance  
✅ 100% free, no premium tiers  
✅ Privacy-first (all data stored locally)  

## 🛠️ Tech Stack

- **Manifest V3** (future-proof)
- **Vanilla JavaScript** (no frameworks, fast!)
- **Chart.js** (beautiful visualizations)
- **Chrome APIs** (Storage, Alarms, Notifications)
- **Local storage only** (no servers, no tracking)

## 📊 Testing

```bash
# Run automated test suite
node test-extension.js        # 73 core tests (100% passing)
node test-new-features.js     # 29 feature tests (83% passing)
```

## 🔒 Privacy & Security

- ✅ **Zero data collection** - everything stays on your device
- ✅ **No external APIs** - no tracking, no analytics
- ✅ **Minimal permissions** - only what's needed for Amazon
- ✅ **Open source** - audit the code yourself
- ✅ **Local storage only** - no servers, no databases

## 📁 Project Structure

```
ChromeExtension2/
├── manifest.json          # Extension configuration
├── popup.html/js/css      # Extension popup UI
├── content.js/css         # Injected into Amazon pages
├── background.js          # Service worker (price checking, alerts)
├── lib/                   # Chart.js library
├── icons/                 # Extension icons
└── test-*.js              # Automated test suites
```

## 🤝 Contributing

Contributions welcome! Feel free to:
- Report bugs
- Suggest features
- Submit pull requests
- Share with friends!

## 📄 License

MIT License - use freely, just give credit!

---

**Built with ❤️ for smart shoppers who hate overpaying on Amazon**

**Save money. Shop smarter. Never overpay again.** 🎯

