# AG LiveChat Assistant Chrome Extension

An AI-powered assistant for **LiveChat agents** that injects **Summarise Chat** and **Suggest Reply** buttons directly into the LiveChat UI, powered by Anthropic Claude AI.

---

## 📁 Folder Structure

```
LiveChatAssistant/
├── manifest.json       ← Extension config (MV3)
├── background.js       ← Service worker: secure API relay + Claude calls
├── content.js          ← Injects toolbar buttons into LiveChat UI
├── styles.css          ← Button + modal styles
├── popup.html          ← Settings popup (API key input)
├── popup.js            ← Popup logic
└── icons/
    └── icon128.svg     ← Extension icon
```

---

## 🚀 Installation

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `LiveChatAssistant/` folder
5. The extension will appear in your toolbar

---

## 🔑 Adding Your API Key

1. Click the **LiveChat Assistant** icon in the Chrome toolbar
2. Enter your Anthropic API key (starts with `sk-ant-`)
3. Click **Save API Key**
4. You'll see "API key is set ✓"

**Get your API key:** https://console.anthropic.com/account/keys

---

## 💡 How to Use

### In any LiveChat conversation:

**Summarise Chat button:**
1. Open any active chat at `my.livechatinc.com`
2. Find the **"Summarise Chat"** button (blue/purple) near the bottom of the chat
3. Click it → AI reads the entire conversation and shows:
   - Customer issue
   - Actions taken so far
   - Current status
   - Pending items

**Suggest Reply button:**
1. Click **"Suggest Reply"** (green) in the same toolbar
2. AI generates 3 tailored reply options based on the conversation
3. Each option appears as a **clickable card**
4. Click any card → it's instantly pasted into the chat input box
5. Review, edit if needed, then send

---

## 🧪 How to Test Locally

1. Log in to `my.livechatinc.com`
2. Open any active chat
3. Look for the blue **"Summarise Chat"** and green **"Suggest Reply"** buttons near the bottom
4. Click either button and wait for the AI response (usually 2–5 seconds)

---

## 🔧 Troubleshooting

| Problem | Solution |
|---|---|
| Buttons don't appear | Refresh the LiveChat page after installing |
| Buttons disappear after clicking elsewhere | They'll reappear when LiveChat re-renders — wait 1–2 seconds |
| "API key not set" error | Click the extension icon and save your key |
| "Invalid API key" | Check your key at console.anthropic.com |
| Buttons appear in wrong position | The extension uses multiple fallback strategies to find anchor points |
| Reply not pasting | Click the card again, or copy and paste manually |

---

## ⚙️ How it Works

1. **Content script** (`content.js`) monitors the LiveChat DOM using `MutationObserver`
2. When the chat footer is rendered, it injects a toolbar next to the "Add tag" button
3. When you click a button, it extracts all visible chat messages from the page
4. It sends the chat history to `background.js` (service worker)
5. The service worker calls Claude API with a tailored prompt
6. The result is displayed in a modal with clickable reply cards

---

## 🔒 Security Notes

- API key stored in `chrome.storage.sync` (browser-encrypted)
- Only `background.js` makes API calls — content scripts never access the raw key
- Extension only activates on `my.livechatinc.com`

---

*Built with Manifest V3 · Powered by Anthropic Claude*
