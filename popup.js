/**
 * popup.js – shared popup logic for both extensions
 * Handles: API key save/load, status display, show/hide toggle
 */

const apiKeyInput = document.getElementById('apiKey');
const saveBtn = document.getElementById('saveBtn');
const statusBadge = document.getElementById('statusBadge');
const statusText = document.getElementById('statusText');
const saveFeedback = document.getElementById('saveFeedback');
const toggleEye = document.getElementById('toggleEye');

// Load existing key on open
chrome.storage.sync.get(['openaiApiKey'], ({ openaiApiKey }) => {
  if (openaiApiKey) {
    apiKeyInput.value = openaiApiKey;
    setStatus(true);
  }
});

// Save key
saveBtn.addEventListener('click', () => {
  const key = apiKeyInput.value.trim();

  if (!key) {
    saveFeedback.textContent = '⚠️ Please enter an API key.';
    saveFeedback.style.color = '#ef4444';
    return;
  }

  if (!key.startsWith('sk-')) {
    saveFeedback.textContent = '⚠️ Key should start with sk-';
    saveFeedback.style.color = '#ef4444';
    return;
  }

  chrome.storage.sync.set({ openaiApiKey: key }, () => {
    setStatus(true);
    saveFeedback.textContent = '✓ API key saved successfully!';
    saveFeedback.style.color = '#16a34a';
    setTimeout(() => saveFeedback.textContent = '', 3000);
  });
});

// Toggle show/hide
toggleEye.addEventListener('click', () => {
  const isPassword = apiKeyInput.type === 'password';
  apiKeyInput.type = isPassword ? 'text' : 'password';
  document.getElementById('eyeIcon').setAttribute('stroke', isPassword ? '#059669' : 'currentColor');
});

// Update status badge
function setStatus(hasKey) {
  if (hasKey) {
    statusBadge.className = 'status ok';
    statusText.textContent = 'API key is set ✓';
  } else {
    statusBadge.className = 'status missing';
    statusText.textContent = 'API key not set';
  }
}
