/**
 * content.js – LiveChat Assistant Extension
 *
 * Injects four buttons into the LiveChat UI:
 *   1. Summarise Chat   – summarises the conversation
 *   2. Suggest Reply    – gives 3 reply options (uses AI Persona if set)
 *   3. Didik AI         – lets the user define/update the AI's reply style
 *   4. Tech Help        – analyses the chat and surfaces step-by-step technical
 *                         troubleshooting guidance from the internal wiki
 *
 * Buttons are injected near the "Add tag" button at the bottom of the chat,
 * and re-injected automatically if LiveChat's SPA re-renders the footer.
 */

// ─── Constants ───────────────────────────────────────────────────────────────
const NS = 'ag-lc'; // Namespace prefix to avoid style/class conflicts

// ─── State ───────────────────────────────────────────────────────────────────
let modalEl = null;

// ─── Boot ────────────────────────────────────────────────────────────────────
init();

function init() {
  tryInject();
  // Watch for LiveChat SPA re-renders
  const observer = new MutationObserver(debounce(tryInject, 800));
  observer.observe(document.body, { childList: true, subtree: true });
}

// ─── Find the best anchor point and inject toolbar ───────────────────────────
function tryInject() {
  if (document.querySelector(`.${NS}-toolbar`)) return; // Already injected

  // Strategy 1: anchor next to "Add tag" button
  const addTagBtn = findButtonByText('Add tag');
  if (addTagBtn) {
    addTagBtn.parentElement.insertBefore(buildToolbar(), addTagBtn.nextSibling);
    return;
  }

  // Strategy 2: attach to the chat input footer container
  const chatInput = document.querySelector('#chat-feed-text-area-id, [id*="chat-feed-text-area"]');
  if (chatInput) {
    let container = chatInput.parentElement;
    for (let i = 0; i < 5; i++) {
      if (container?.parentElement) container = container.parentElement;
    }
    if (container) { container.appendChild(buildToolbar()); return; }
  }

  // Strategy 3: generic chat footer fallback
  const footer = document.querySelector('[class*="chat-footer"], [class*="reply-area"], [class*="message-input"]');
  if (footer) footer.appendChild(buildToolbar());
}

// ─── Build the AG Assistant Toolbar ──────────────────────────────────────────
function buildToolbar() {
  const toolbar = document.createElement('div');
  toolbar.className = `${NS}-toolbar`;

  // Label
  const label = document.createElement('span');
  label.className = `${NS}-toolbar-label`;
  label.textContent = '✨ AG Assistant';
  toolbar.appendChild(label);

  // ── Button 1: Summarise Chat ──
  const summaryBtn = document.createElement('button');
  summaryBtn.className = `${NS}-btn ${NS}-btn-summary`;
  summaryBtn.innerHTML = `
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
      <line x1="21" y1="6" x2="3" y2="6"/><line x1="15" y1="12" x2="3" y2="12"/><line x1="17" y1="18" x2="3" y2="18"/>
    </svg>
    Summarise Chat
  `;
  summaryBtn.addEventListener('click', () => handleSummarise(summaryBtn));
  toolbar.appendChild(summaryBtn);

  // ── Button 2: Suggest Reply ──
  const suggestBtn = document.createElement('button');
  suggestBtn.className = `${NS}-btn ${NS}-btn-suggest`;
  suggestBtn.innerHTML = `
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
    Suggest Reply
  `;
  suggestBtn.addEventListener('click', () => handleSuggestReply(suggestBtn));
  toolbar.appendChild(suggestBtn);

  // ── Button 3: Didik AI ──
  const educateBtn = document.createElement('button');
  educateBtn.className = `${NS}-btn ${NS}-btn-educate`;
  educateBtn.innerHTML = `
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12"/>
      <path d="M2 3h6l2 3-3 2a11 11 0 0 0 5 5l2-3 3 2v6"/>
    </svg>
    Didik AI
  `;
  educateBtn.addEventListener('click', () => showEducateModal());
  toolbar.appendChild(educateBtn);

  // ── Button 4: Tech Help ──
  const techBtn = document.createElement('button');
  techBtn.className = `${NS}-btn ${NS}-btn-tech`;
  techBtn.innerHTML = `
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
    </svg>
    Tech Help
  `;
  techBtn.addEventListener('click', () => handleTechHelp(techBtn));
  toolbar.appendChild(techBtn);

  // ── Button 5: Create Ticket ──
  const ticketBtn = document.createElement('button');
  ticketBtn.className = `${NS}-btn ${NS}-btn-ticket`;
  ticketBtn.innerHTML = `
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
    </svg>
    Create Ticket
  `;
  ticketBtn.addEventListener('click', () => handleCreateTicket(ticketBtn));
  toolbar.appendChild(ticketBtn);

  // ── Button 6: Memorise Chat ──
  const memoryBtn = document.createElement('button');
  memoryBtn.className = `${NS}-btn ${NS}-btn-memory`;
  memoryBtn.innerHTML = `
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
      <path d="M12 2a9 9 0 0 0-9 9c0 4.97 4.03 9 9 9s9-4.03 9-9a9 9 0 0 0-9-9z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    </svg>
    Memorise
  `;
  memoryBtn.addEventListener('click', () => handleMemorise(memoryBtn));
  toolbar.appendChild(memoryBtn);

  return toolbar;
}

// ─── Summarise Handler ────────────────────────────────────────────────────────
async function handleSummarise(btn) {
  const originalHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<div class="${NS}-spinner"></div> Summarising…`;

  try {
    const chatHistory = await extractChatHistory();

    chrome.runtime.sendMessage({ type: 'SUMMARIZE_CHAT', chatHistory }, (response) => {
      btn.disabled = false;
      btn.innerHTML = originalHTML;

      if (chrome.runtime.lastError || !response?.success) {
        showModal('Chat Summary', null, response?.error || chrome.runtime.lastError?.message || 'Something went wrong.');
      } else {
        showModal('Chat Summary', response.result);
      }
    });
  } catch (err) {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
    showModal('Error', null, "Failed to read chat: " + err.message);
  }
}

// ─── Tech Help Handler ───────────────────────────────────────────────────────
async function handleTechHelp(btn) {
  const originalHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<div class="${NS}-spinner"></div> Analysing…`;

  try {
    const chatHistory = await extractChatHistory();

    chrome.runtime.sendMessage({ type: 'TECH_HELP', chatHistory }, (response) => {
      btn.disabled = false;
      btn.innerHTML = originalHTML;

      if (chrome.runtime.lastError || !response?.success) {
        showModal('🔧 Tech Help', null, response?.error || chrome.runtime.lastError?.message || 'Something went wrong.');
      } else {
        showModal('🔧 Tech Help', response.result);
      }
    });
  } catch (err) {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
    showModal('Error', null, "Failed to read chat: " + err.message);
  }
}

// ─── Create Ticket Handler ───────────────────────────────────────────────────
async function handleCreateTicket(btn) {
  const originalHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<div class="${NS}-spinner"></div> Generating…`;

  try {
    const chatHistory = await extractChatHistory();

    chrome.runtime.sendMessage({ type: 'CREATE_TICKET', chatHistory }, (response) => {
      btn.disabled = false;
      btn.innerHTML = originalHTML;

      if (chrome.runtime.lastError || !response?.success) {
        showModal('🎫 Create Ticket', null, response?.error || chrome.runtime.lastError?.message || 'Something went wrong.');
      } else {
        showModal('🎫 Create Ticket', response.result);
      }
    });
  } catch (err) {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
    showModal('Error', null, "Failed to read chat: " + err.message);
  }
}

// ─── Suggest Reply Handler ────────────────────────────────────────────────────
async function handleSuggestReply(btn) {
  const originalHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<div class="${NS}-spinner"></div> Thinking…`;

  try {
    const chatHistory = await extractChatHistory();

    chrome.runtime.sendMessage({ type: 'SUGGEST_REPLY', chatHistory }, (response) => {
      btn.disabled = false;
      btn.innerHTML = originalHTML;

      if (chrome.runtime.lastError || !response?.success) {
        showModal('Suggested Replies', null, response?.error || chrome.runtime.lastError?.message || 'Something went wrong.');
      } else {
        showModal('Suggested Replies', response.result);
      }
    });
  } catch (err) {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
    showModal('Error', null, "Failed to read chat: " + err.message);
  }
}

// ─── Memorise Chat Handler ───────────────────────────────────────────────────
async function handleMemorise(btn) {
  const originalHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<div class="${NS}-spinner"></div> Learning…`;

  try {
    const chatHistory = await extractChatHistory();

    chrome.runtime.sendMessage({ type: 'MEMORISE_CHAT', chatHistory }, (response) => {
      btn.disabled = false;
      btn.innerHTML = originalHTML;

      if (chrome.runtime.lastError || !response?.success) {
        showModal('🧠 Memory Bank', null, response?.error || chrome.runtime.lastError?.message || 'Something went wrong.');
      } else {
        showModal('🧠 Successfully Learned!', response.result);
      }
    });
  } catch (err) {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
    showModal('Error', null, "Failed to read chat: " + err.message);
  }
}

// ─── Didik AI Modal ───────────────────────────────────────────────────────────
function showEducateModal() {
  const p1 = new Promise(r => chrome.storage.sync.get(['aiPersona'], r));
  const p2 = new Promise(r => chrome.storage.local.get(['aiMemory'], r));

  Promise.all([p1, p2]).then(([{ aiPersona }, { aiMemory }]) => {
    const saved = aiPersona || '';
    const memStr = (aiMemory || []).join('\\n');

    // Build and open the modal
    removeModal();
    modalEl = document.createElement('div');
    modalEl.className = `${NS}-modal-overlay`;

    modalEl.innerHTML = `
      <div class="${NS}-modal">
        <div class="${NS}-modal-header">
          <h3>🎓 Didik Gaya Bicara AI</h3>
          <button class="${NS}-modal-close" id="${NS}-educate-close">✕</button>
        </div>
        <div class="${NS}-modal-body">
          <p style="font-size:12.5px;color:#64748b;line-height:1.65;margin-bottom:14px;">
            Tulis instruksi kustom supaya AI menjawab sesuai gaya-mu. Instruksi ini akan dipakai setiap kali kamu klik <strong>Suggest Reply</strong>.<br><br>
            Contoh:<br>
            • <em>"Panggil customer dengan nama depan saja"</em><br>
            • <em>"Gunakan British English, hindari singkatan"</em><br>
            • <em>"Jika customer marah, selalu mulai dengan empati dulu"</em>
          </p>
          <textarea
            id="${NS}-persona-input"
            placeholder="Tulis instruksi gaya bicara di sini…"
            style="
              width:100%;
              min-height:130px;
              border:1.5px solid #e2e8f0;
              border-radius:10px;
              padding:12px;
              font-family:inherit;
              font-size:13.5px;
              line-height:1.6;
              resize:vertical;
              outline:none;
              margin-bottom:14px;
              box-sizing:border-box;
            "
          >${saved}</textarea>

          <h4 style="margin: 0 0 8px 0; font-size: 13.5px; margin-top: 10px;">🧠 Ingatan Jangka Panjang AI (Memory Bank)</h4>
          <p style="font-size:12px;color:#64748b;margin-bottom:10px;line-height:1.5;">
            Lihat, ubah, atau hapus kasus yang sudah dihafal AI. <b>Satu baris = satu kasus.</b>
          </p>
          <textarea
            id="${NS}-memory-input"
            placeholder="Belum ada memori yang tersimpan."
            style="
              width:100%;
              min-height:130px;
              border:1.5px solid #e2e8f0;
              border-radius:10px;
              padding:12px;
              font-family:inherit;
              font-size:12.5px;
              line-height:1.6;
              resize:vertical;
              outline:none;
              margin-bottom:16px;
              box-sizing:border-box;
              background: #f8fafc;
              white-space: pre;
            "
          >${memStr}</textarea>

          <button
            id="${NS}-persona-save"
            style="
              display:block;
              width:100%;
              padding:11px;
              background:linear-gradient(135deg,#6366f1,#7c3aed);
              color:white;
              font-weight:700;
              font-size:13.5px;
              border:none;
              border-radius:10px;
              cursor:pointer;
              font-family:inherit;
            "
          >
            Simpan &amp; Terapkan
          </button>
          <p id="${NS}-persona-status" style="font-size:12px;text-align:center;margin-top:10px;min-height:18px;font-weight:500;"></p>
        </div>
      </div>
    `;

    document.body.appendChild(modalEl);
    requestAnimationFrame(() => modalEl?.classList.add(`${NS}-visible`));

    // Focus textarea
    const textarea = document.getElementById(`${NS}-persona-input`);
    if (textarea) setTimeout(() => textarea.focus(), 100);

    // Close button
    document.getElementById(`${NS}-educate-close`).addEventListener('click', removeModal);
    modalEl.addEventListener('click', (e) => { if (e.target === modalEl) removeModal(); });
    document.addEventListener('keydown', handleModalKeydown);

    // Save button
    document.getElementById(`${NS}-persona-save`).addEventListener('click', () => {
      const text = document.getElementById(`${NS}-persona-input`).value.trim();
      const memText = document.getElementById(`${NS}-memory-input`).value;
      const memArray = memText.split('\\n').map(l => l.trim()).filter(l => l.length > 0);

      const status = document.getElementById(`${NS}-persona-status`);
      const saveBtn = document.getElementById(`${NS}-persona-save`);

      saveBtn.textContent = 'Menyimpan…';
      saveBtn.disabled = true;

      chrome.storage.sync.set({ aiPersona: text }, () => {
        chrome.storage.local.set({ aiMemory: memArray }, () => {
          status.textContent = '✓ Tersimpan! Gaya & Memori AI telah diperbarui.';
          status.style.color = '#16a34a';
          setTimeout(removeModal, 1800);
        });
      });
    });
  });
}

// ─── Generic Modal (Summary & Suggest) ───────────────────────────────────────
function showModal(title, content, error = null) {
  removeModal();

  modalEl = document.createElement('div');
  modalEl.className = `${NS}-modal-overlay`;

  const bodyContent = error
    ? `<p class="${NS}-error">⚠️ ${escapeHtml(error)}</p>`
    : (title === 'Suggested Replies' ? buildReplyCards(content) : formatMarkdown(content));

  modalEl.innerHTML = `
    <div class="${NS}-modal">
      <div class="${NS}-modal-header">
        <h3>${escapeHtml(title)}</h3>
        <button class="${NS}-modal-close">✕</button>
      </div>
      <div class="${NS}-modal-body">${bodyContent}</div>
      <div class="${NS}-modal-footer">
        <button class="${NS}-copy-all-btn">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
          </svg>
          Copy All
        </button>
        <span class="${NS}-copy-feedback"></span>
      </div>
    </div>
  `;

  document.body.appendChild(modalEl);
  requestAnimationFrame(() => modalEl?.classList.add(`${NS}-visible`));

  modalEl.querySelector(`.${NS}-modal-close`).addEventListener('click', removeModal);
  modalEl.addEventListener('click', (e) => { if (e.target === modalEl) removeModal(); });
  document.addEventListener('keydown', handleModalKeydown);

  // Copy all
  const copyBtn = modalEl.querySelector(`.${NS}-copy-all-btn`);
  const copyFeedback = modalEl.querySelector(`.${NS}-copy-feedback`);
  if (copyBtn && content) {
    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(content).then(() => {
        copyFeedback.textContent = 'Copied!';
        setTimeout(() => (copyFeedback.textContent = ''), 2000);
      });
    });
  }

  // Reply cards: click to paste
  if (title === 'Suggested Replies') {
    modalEl.querySelectorAll(`.${NS}-reply-card`).forEach((card) => {
      card.addEventListener('click', () => {
        pasteIntoInput(card.dataset.reply);
        removeModal();
      });
    });
  }
}

function removeModal() {
  modalEl?.remove();
  modalEl = null;
  document.removeEventListener('keydown', handleModalKeydown);
}

function handleModalKeydown(e) {
  if (e.key === 'Escape') removeModal();
}

// ─── Extract FULL chat history from DOM ──────────────────────────────────────
async function extractChatHistory() {
  const textarea = document.querySelector(
    '#chat-feed-text-area-id, [id*="chat-feed-text-area"], [role="textbox"][contenteditable="true"]'
  );
  
  let container = null;
  if (textarea) {
    container = textarea.closest('main, [role="main"], section, [data-testid="chat-window"]');
    if (!container) {
      let node = textarea.parentElement;
      for (let i = 0; i < 5 && node && node !== document.body; i++) {
        node = node.parentElement;
      }
      container = node;
    }
  }

  if (!container) container = document.querySelector('[role="log"], [role="feed"], [aria-label*="chat" i], [aria-label*="messages" i]');
  if (!container) container = document.body;

  const containerRect = container.getBoundingClientRect();
  const containerCenter = containerRect.left + containerRect.width / 2;

  let chatItems = [];
  const walk = document.createTreeWalker(container, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null, false);
  let n;
  let lastSender = null;
  let currentContent = [];

  while ((n = walk.nextNode())) {
    let isImage = false;
    let txt = '';
    
    if (n.nodeType === Node.TEXT_NODE) {
      txt = n.nodeValue.trim();
      if (txt.length === 0) continue;
    } else if (n.nodeType === Node.ELEMENT_NODE && n.tagName === 'IMG') {
      if (n.width < 35 || n.height < 35) continue; // Skip tiny avatars
      isImage = true;
    } else {
      continue;
    }

    const targetEl = n.nodeType === Node.TEXT_NODE ? n.parentElement : n;
    if (!targetEl || targetEl.tagName === 'SCRIPT' || targetEl.tagName === 'STYLE' || targetEl.tagName === 'NOSCRIPT') continue;
    if (targetEl.closest(`.${NS}-toolbar, .${NS}-modal-overlay`)) continue;

    const rect = targetEl.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;

    let sender = 'System';
    if (rect.width < containerRect.width * 0.85) {
      const elCenter = rect.left + rect.width / 2;
      if (elCenter > containerCenter + 20) {
        sender = 'Agent (Right)';
      } else if (elCenter < containerCenter - 20) {
        sender = 'Client/Xerxes (Left)';
      }
    }

    let payloadItem = null;
    if (isImage) {
      try {
        const base64 = await getBase64ImageAsync(n);
        if (base64) {
          payloadItem = { type: 'image_url', image_url: { url: base64 } };
        }
      } catch (e) {
        console.error('Failed to parse image for AG Assistant', e);
      }
    } else {
      payloadItem = { type: 'text', text: txt };
    }

    if (!payloadItem) continue;

    if (sender === lastSender) {
      currentContent.push(payloadItem);
    } else {
      if (lastSender !== null) {
        chatItems.push({ sender: lastSender, content: currentContent });
      }
      lastSender = sender;
      currentContent = [payloadItem];
    }
  }
  
  if (lastSender !== null && currentContent.length > 0) {
    chatItems.push({ sender: lastSender, content: currentContent });
  }

  if (chatItems.length === 0) return [{ type: 'text', text: 'Unable to extract chat history from this view.' }];

  let startIndex = 0;
  for (let i = chatItems.length - 1; i >= 0; i--) {
    const textPieces = chatItems[i].content.filter(c => c.type === 'text').map(c => c.text.toLowerCase());
    if (textPieces.join(' ').includes('pre-chat form') || textPieces.join(' ').includes('pre chat form')) {
      startIndex = i;
      break;
    }
  }

  const relevantItems = chatItems.slice(startIndex);
  
  let finalPayload = [];
  for (const item of relevantItems) {
    finalPayload.push({ type: 'text', text: `[${item.sender}] ` });
    for (const block of item.content) {
      if (block.type === 'text') {
        finalPayload.push({ type: 'text', text: block.text + ' ' });
      } else if (block.type === 'image_url') {
        finalPayload.push(block);
      }
    }
    finalPayload.push({ type: 'text', text: '\\n' });
  }

  // Strip older items if payload is absurdly huge (very rough fallback)
  if (finalPayload.length > 200) {
    finalPayload = finalPayload.slice(-200);
    finalPayload.unshift({ type: 'text', text: '[...older messages truncated...]\\n' });
  }

  return finalPayload;
}

async function getBase64ImageAsync(imgEl) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = imgEl.naturalWidth || imgEl.width;
    canvas.height = imgEl.naturalHeight || imgEl.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(imgEl, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.7);
  } catch (e) {
    const resp = await fetch(imgEl.src);
    const blob = await resp.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  }
}

// ─── Paste into LiveChat input ────────────────────────────────────────────────
function pasteIntoInput(text) {
  const input = document.querySelector(
    '#chat-feed-text-area-id, [id*="chat-feed-text-area"], [role="textbox"][contenteditable="true"]'
  );
  if (input) {
    input.focus();
    document.execCommand('selectAll');
    document.execCommand('insertText', false, text);
  }
}

// ─── Build clickable reply option cards ──────────────────────────────────────
function buildReplyCards(content) {
  const options = content.split(/Option\s+\d+:/i).filter((s) => s.trim());
  if (options.length < 2) return formatMarkdown(content);

  return options
    .map((opt, i) => {
      const text = opt.trim();
      return `
        <div class="${NS}-reply-card" data-reply="${escapeAttr(text)}" title="Klik untuk paste ke chat">
          <div class="${NS}-reply-card-label">Option ${i + 1}</div>
          <div class="${NS}-reply-card-text">${escapeHtml(text)}</div>
          <div class="${NS}-reply-card-hint">👆 Klik untuk paste ke input chat</div>
        </div>
      `;
    })
    .join('');
}

// ─── Markdown formatter ───────────────────────────────────────────────────────
function formatMarkdown(text) {
  return `<div class="${NS}-markdown">${escapeHtml(text)
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/^#{1,3} (.+)$/gm, '<strong>$1</strong>')
    .replace(/^[-•] (.+)$/gm, '• $1')
    .replace(/\n/g, '<br>')
  }</div>`;
}

// ─── Utilities ────────────────────────────────────────────────────────────────
function findButtonByText(text) {
  return Array.from(document.querySelectorAll('button')).find(
    (btn) => btn.innerText?.trim().toLowerCase() === text.toLowerCase()
  );
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(str) {
  return String(str).replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}
