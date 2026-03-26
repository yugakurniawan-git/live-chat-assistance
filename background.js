/**
 * background.js – LiveChat Assistant Extension Service Worker
 *
 * Secure relay for all OpenAI API calls.
 * API key stored in chrome.storage.sync — never exposed to content scripts.
 */

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'SUMMARIZE_CHAT') {
    handleChatSummary(message.chatHistory)
      .then(result => sendResponse({ success: true, result }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.type === 'SUGGEST_REPLY') {
    handleSuggestReply(message.chatHistory)
      .then(result => sendResponse({ success: true, result }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.type === 'TECH_HELP') {
    handleTechHelp(message.chatHistory)
      .then(result => sendResponse({ success: true, result }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.type === 'CREATE_TICKET') {
    handleCreateTicket(message.chatHistory)
      .then(result => sendResponse({ success: true, result }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.type === 'MEMORISE_CHAT') {
    handleMemoriseChat(message.chatHistory)
      .then(result => sendResponse({ success: true, result }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.type === 'GET_API_KEY_STATUS') {
    chrome.storage.sync.get(['openaiApiKey'], (result) => {
      sendResponse({ hasKey: !!result.openaiApiKey });
    });
    return true;
  }
});

/**
 * Get API key from storage, throws if not set.
 */
async function getApiKey() {
  const { openaiApiKey } = await chrome.storage.sync.get(['openaiApiKey']);
  if (!openaiApiKey) {
    throw new Error('API key not set. Click the extension icon to add your OpenAI API key.');
  }
  return openaiApiKey;
}

/**
 * Calls the OpenAI API.
 */
async function callOpenAI(apiKey, systemPrompt, userMessageContent) {
  const content = typeof userMessageContent === 'string' ? userMessageContent : userMessageContent;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      max_tokens: 2048,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: content }
      ]
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    if (response.status === 401) throw new Error('Invalid API key. Check your extension settings.');
    if (response.status === 429) throw new Error('Rate limit exceeded. Please try again shortly.');
    if (response.status >= 500) throw new Error('OpenAI server error. Please try again later.');
    throw new Error(errorData.error?.message || `API error: ${response.status}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error('No response from AI. Please try again.');
  return text.trim();
}

const INTERNAL_KNOWLEDGE_BASE = `============================
INTERNAL KNOWLEDGE BASE
============================

## HOSTING & cPANEL

### Email Storage Management
- To increase mail storage: login to cPanel via Upmind → Email Accounts → click Manage on the account → adjust Allocated Storage Space.

### Performance Monitoring (cPanel Statistics widget)
- CPU Usage: % of allocated CPU being used
- Entry Processes: concurrent scripts; high values = slow scripts or traffic spikes
- Physical Memory Usage: RAM consumption
- IOPS & I/O Usage: disk throughput and operations per second
- Number of Processes: total processes under the account

### LiteSpeed / Server
- If site is slow: check CPU + Entry Processes in Statistics widget first
- High entry processes + normal CPU = likely slow PHP or DB queries
- Check PHP error logs in cPanel → Errors or via File Manager (error_log)

## WORDPRESS TROUBLESHOOTING

### Internal Server Error (500)
- Fix: Rename the .htaccess file to .htaccess_bak and create a fresh default one
- Diagnosis: Check the error_log file in the site root for PHP fatal errors or timeout issues
- Also try: disable all plugins by renaming the /wp-content/plugins/ folder to /wp-content/plugins_bak/

### White Screen of Death (WSOD)
- Cause: Usually PHP coding errors or database issues
- Fix: Disable all plugins (rename plugins folder) OR switch to a default theme (Twenty Twenty-Four)
- Enable WP_DEBUG in wp-config.php to see error messages

### Media Upload Failures
- Check upload_path in the wp_options table via phpMyAdmin
- Ensure correct permissions: 755 for directories, 644 for files
- Increase memory_limit in php.ini or .user.ini (e.g., memory_limit = 256M)

### 404 Errors on Subpages / Pretty Permalinks
- Usually due to missing or broken .htaccess
- Fix: Go to WP Admin → Settings → Permalinks → click Save Changes (regenerates .htaccess)

### Cannot Access WP Admin
- Reset password via phpMyAdmin: wp_users table → find user → update user_pass with MD5 hash
- Or use WP-CLI: wp user update USERNAME --user_pass="newpassword"

### Database Error / "Error Establishing a Database Connection"
- Verify credentials in wp-config.php: DB_NAME, DB_USER, DB_PASSWORD, DB_HOST
- DB_HOST should almost always be: localhost
- Use phpMyAdmin to Repair corrupted tables: select all tables → Repair Table

## EMAIL TROUBLESHOOTING

### Golden Rule
- Always test via Webmail (cPanel Webmail / RoundCube) FIRST
- If Webmail works: problem is with user's local client (Outlook, Apple Mail, Thunderbird)
- If Webmail fails: problem is server-side

### DNS & Authentication Checks
- Verify MX records, SPF, DKIM, and DMARC records
- Use cPanel → Email Deliverability tool to automatically "Repair" invalid records
- SPF should include the server IP; DKIM should be a valid TXT record

### Email Routing
- Must be set to "Local Mail Exchanger" if mailbox is hosted on the same cPanel server
- Set to "Remote Mail Exchanger" if using Google Workspace or Microsoft 365

### Cannot Receive Emails
- Check if mailbox is full / over quota (cPanel → Email Accounts → Storage)
- Check MX record propagation (use MXToolbox.com)
- Verify email routing setting in cPanel

### Cannot Send Emails
- Check if server IP is blacklisted (use MXToolbox Blacklist check)
- Check if user has hit hourly sending rate limits
- Check SMTP authentication settings in the email client

### Email Client Configuration (IMAP/SMTP)
- Incoming IMAP: mail.domain.com, Port 993, SSL/TLS
- Outgoing SMTP: mail.domain.com, Port 465 (SSL) or 587 (STARTTLS)
- Username = full email address
- Password = email account password (not cPanel password unless they match)

### Spam / Deliverability
- Check SpamExperts logs if the account uses it
- Check email headers for spam score
- Advise customer to check their Spam/Junk folder
- If legitimate emails going to spam: improve SPF/DKIM/DMARC setup

## SSL CERTIFICATES

### SSL Not Working / Mixed Content
- Check SSL status in cPanel → SSL/TLS Status
- For AutoSSL: cPanel → SSL/TLS → Manage AutoSSL → Run AutoSSL
- Mixed content: site has HTTP resources loaded on HTTPS page; use a plugin like Really Simple SSL or fix manually in DB
- Force HTTPS via .htaccess:
  RewriteEngine On
  RewriteCond %{HTTPS} off
  RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

### SSL Expired
- cPanel AutoSSL should auto-renew; if not, check AutoSSL logs
- Manual renewal: cPanel → SSL/TLS → Install/Manage SSL for your site

## DATABASES

### Accessing phpMyAdmin
- Via cPanel → phpMyAdmin
- Or via Upmind → cPanel login

### Repair Corrupted Tables
- phpMyAdmin → select database → Select All tables → "Repair Table" from dropdown

### Database Connection Issues
- Check wp-config.php values: DB_NAME, DB_USER, DB_PASSWORD (all must match phpMyAdmin)
- Try connecting via phpMyAdmin with those same credentials to verify

## SECURITY TOOLS

### Client Cannot Access Site / cPanel
- Check cPanel → IP Blocker: search for client IP and remove if blocked
- Check Imunify360: cPanel → Imunify360 → Incidents; whitelist the IP if falsely flagged

### 403 / 500 Errors on Specific Actions
- Check ModSecurity logs: cPanel → ModSecurity → Hits
- If a specific action (saving a post, form submission) triggers error: a ModSecurity rule may be a false positive
- Solution: identify the rule ID and disable/whitelist that specific rule

## REFERENCE / TOOLS

### WP-CLI (Command Line)
- Reset admin password: wp user update USERNAME --user_pass="newpassword"
- Search & replace URL in DB: wp search-replace 'old-url.com' 'new-url.com' --all-tables
- List plugins: wp plugin list
- Activate/deactivate plugin: wp plugin activate PLUGINNAME / wp plugin deactivate PLUGINNAME

### SSH Access
- Used for: direct file management, WP-CLI, server diagnostics
- Access via terminal: ssh username@serverhostname -p 21098

### Useful Diagnostic URLs
- MX Record check: https://mxtoolbox.com/
- Blacklist check: https://mxtoolbox.com/blacklists.aspx
- DNS propagation: https://www.whatsmydns.net/
- SSL check: https://www.ssllabs.com/ssltest/

============================`;

/**
 * Generates a concise chat summary for the agent.
 */
async function handleChatSummary(chatHistory) {
  const apiKey = await getApiKey();

  const system = `You are a helpful assistant for customer support agents at a web hosting company.
Analyse the customer support chat and provide a concise summary for the agent.
The chat history includes tags:
- [Client/Xerxes (Left)]: Messages from the customer, or from 'Xerxes' (our automated bot).
- [Agent (Right)]: Messages from the human support agent.
- [System]: System notifications or Pre-chat form data.

Include:
1. **Customer issue** – What does the customer need based on the conversation and Pre-chat form?
2. **Actions taken** – What has been done so far by Xerxes or the Agent?
3. **Current status** – Where does the conversation stand right now?
4. **Pending items** – What still needs to be resolved?
Keep it brief, clear, and professional. Use bullet points.`;

  return callOpenAI(apiKey, system, [
    { type: 'text', text: "--- CHAT HISTORY ---\n" },
    ...(Array.isArray(chatHistory) ? chatHistory : [{ type: 'text', text: String(chatHistory) }]),
    { type: 'text', text: "\n--- END ---" }
  ]);
}

/**
 * Generates suggested reply options for the agent.
 */
async function handleSuggestReply(chatHistory) {
  const apiKey = await getApiKey();

  const p1 = new Promise(r => chrome.storage.sync.get(['aiPersona'], r));
  const p2 = new Promise(r => chrome.storage.local.get(['aiMemory'], r));
  const [{ aiPersona }, { aiMemory }] = await Promise.all([p1, p2]);

  const customInstructions = aiPersona || "Balas dengan gaya profesional, efisien, dan sangat to-the-point. Hindari kalimat basa-basi yang terlalu panjang (tidak menye-menye), ramah secukupnya saja. Kurangi pengulangan kata. Berikan instruksi atau solusi secara langsung dan tajam.";
  const memoryBlock = (aiMemory && aiMemory.length > 0)
    ? `\n============================\nLONG-TERM MEMORY (PAST RESOLVED CASES)\nPrioritize these proven solutions if they match the client's current issue:\n${aiMemory.map((m, i) => `${i+1}. ${m}`).join('\n')}\n============================\n` 
    : '';

  const system = `You are an expert technical support engineer at a web hosting company called Hosting.com.
You will be given a chat history between YOU (the agent) and a customer.
The chat history is formatted with tags indicating the visual position of the message:
- [Client/Xerxes (Left)]: Messages from the customer, or sometimes from 'Xerxes' (our AI bot that speaks before transferring to the human agent).
- [Agent (Right)]: Messages from YOU (the live human support agent).
- [System]: System messages or Pre-chat form data.

Your task is to generate exactly 3 suggested reply options that YOU can send directly to the customer. 
${memoryBlock}

IMPORTANT: The customer often sends multiple messages in a row on the Left. Your suggested reply must directly address and respond to their COMPLETE latest message/issue. 

CRITICAL STYLE INSTRUCTIONS (FOLLOW THESE CAREFULLY):
${customInstructions}

Requirements:
- READ the whole context to understand what has been talked about, but your response MUST ACTUALLY ANSWER the final request/statement made by the customer (Left).
- Write directly TO the customer.
- Do NOT add explanations outside the options.
- Label each option as "Option 1:", "Option 2:", "Option 3:".`;

  return callOpenAI(apiKey, system, [
    { type: 'text', text: "--- CHAT HISTORY ---\n" },
    ...(Array.isArray(chatHistory) ? chatHistory : [{ type: 'text', text: String(chatHistory) }]),
    { type: 'text', text: "\n--- END ---" }
  ]);
}

/**
 * Analyses the chat and provides step-by-step technical troubleshooting guidance
 * drawn from the internal wiki knowledge base.
 */
async function handleTechHelp(chatHistory) {
  const apiKey = await getApiKey();
  const { aiMemory } = await chrome.storage.local.get(['aiMemory']);

  const memoryBlock = (aiMemory && aiMemory.length > 0)
    ? `\n============================\nLONG-TERM MEMORY (PAST RESOLVED CASES)\nPrioritize these proven solutions if they match the client's current issue:\n${aiMemory.map((m, i) => `${i+1}. ${m}`).join('\n')}\n============================\n` 
    : '';

  const system = `You are an expert technical support specialist at a web hosting company called Hosting.com.
You have deep knowledge of the following internal troubleshooting guides. You MUST PRIORITIZE using this internal knowledge base FIRST to help the agent.
HOWEVER, if the specific issue the customer reported is NOT covered by the knowledge base below (e.g., a specific WordPress error, 404 with existing files, or a complex DNS problem), you are allowed to use your own expert technical AI knowledge to provide standard, accurate troubleshooting steps.

${INTERNAL_KNOWLEDGE_BASE}
${memoryBlock}

Your job:
1. Read the ENTIRE chat history to fully understand the context of the conversation. Note that [Client/Xerxes (Left)] are messages from the customer or bot, and [Agent (Right)] are messages from the human agent.
2. Identify the SPECIFIC technical issue raised in the CUSTOMER'S VERY LAST MESSAGE OR SET OF MESSAGES. Your diagnostic and troubleshooting MUST be aimed at answering this latest customer request, while keeping the whole previous conversation as context.
3. Provide CLEAR, NUMBERED, step-by-step troubleshooting instructions for the AGENT to follow, based ONLY on the internal knowledge base (or your fallback knowledge if the issue is completely uncovered).
4. Be specific — name the exact cPanel menu, file, or tool the agent should use.
5. If the issue could have multiple causes, list the most likely cause first with its fix, then alternatives.
6. Keep your response structured with headers and bullet points.
7. End with a "Quick Summary" of what to tell the customer in plain language.

If the issue is covered in the knowledge base, base your answer heavily on that. If the issue is NOT in the knowledge base, provide the best standard technical solution from your own knowledge. If the issue is unclear based on the last message, ask the agent to clarify what error message or symptom the customer is seeing.`;

  return callOpenAI(apiKey, system, [
    { type: 'text', text: "--- CHAT HISTORY ---\n" },
    ...(Array.isArray(chatHistory) ? chatHistory : [{ type: 'text', text: String(chatHistory) }]),
    { type: 'text', text: "\n--- END ---" }
  ]);
}

/**
 * Generates a ticket draft for the agent based on chat history.
 */
async function handleCreateTicket(chatHistory) {
  const apiKey = await getApiKey();

  const system = `You are a helpful customer support assistant for a web hosting company called Hosting.com.
You will read a chat history between a customer and a live human support agent.
Your task is to generate a support ticket response exactly in the format below.

Follow the format STRICTLY:

Hello,

I am raising this ticket, as per our live chat conversation, regarding the issue you are experiencing.

The affected domain/service is: [Include the domain or service mentioned in the chat here, or write "Not specified" if none is found]

Details identified from the chat investigation:
[Provide a clear, natural, and human-sounding summary of the issue the client experienced AND the troubleshooting steps or actions you (the agent) have already performed during the live chat. Write this as flowing paragraph sentences rather than excessive bullet points. You may only use bullet points or numbered lists if the client has multiple distinct issues or requests (e.g., "Mohon bantu untuk: 1. update NS 2. update MX record"). IMPORTANT: Write the actions performed by the agent in the FIRST PERSON (e.g., use 'I checked', 'I updated'). When referring to the customer, ALWAYS use the phrase 'the client' (e.g., 'the client reported') and NEVER use 'you' or 'your'.]

[If the issue requires further investigation by the team, use this exact sentence:]
Our team will further investigate the issue and will update you in more detail once it is resolved.
[If the issue does NOT require further investigation, but is awaiting action from the customer, or is an informational ticket, adjust this sentence appropriately to reflect the actual next steps, for example: "Please follow the instructions provided to resolve the issue." or similar]

Please feel free to send any additional information that you see fit.

Kind regards,
Yuga Kurniawan
Support Team

Do NOT add any extra text, pleasantries, or Markdown formatting outside of the template structure above. Fill in the bracketed variables based on the context of the chat. Note that [Client/Xerxes (Left)] are the customer and [Agent (Right)] is YOU. Make sure the detail section accurately reflects the problem and what YOU specifically did, using 'I' or 'my'.`;

  return callOpenAI(apiKey, system, [
    { type: 'text', text: "--- CHAT HISTORY ---\n" },
    ...(Array.isArray(chatHistory) ? chatHistory : [{ type: 'text', text: String(chatHistory) }]),
    { type: 'text', text: "\n--- END ---" }
  ]);
}

/**
 * Processes a successful chat and creates a long-term memory rule.
 */
async function handleMemoriseChat(chatHistory) {
  const apiKey = await getApiKey();

  const system = `You are an AI tasked with extracting long-term memory rules for a technical support agent.
Read the chat history and carefully identify the exact technical problem the client faced, and the exact specific solution/action the agent provided that resolved it.

Your output MUST be exactly ONE line of text strictly matching this format:
If the issue is [Brief scenario/symptom], then [Specific technical solution or step given by the agent].

- Keep it under 250 characters.
- Do NOT include greetings, pleasantries, or explanations.
- Be extremely specific about paths, settings, or menus mentioned.
- If no clear technical solution was provided in the chat, return "ERROR_NO_CLEAR_SOLUTION"`;

  const userPayload = [
    { type: 'text', text: "--- CHAT HISTORY ---\n" },
    ...(Array.isArray(chatHistory) ? chatHistory : [{ type: 'text', text: String(chatHistory) }]),
    { type: 'text', text: "\n--- END ---" }
  ];

  let newRule = await callOpenAI(apiKey, system, userPayload);

  if (newRule.includes('ERROR_NO_CLEAR_SOLUTION')) {
    throw new Error('Tidak ada solusi teknis jelas yang bisa dihafal dari percakapan ini.');
  }

  const { aiMemory } = await chrome.storage.local.get(['aiMemory']);
  const memoryArray = aiMemory || [];

  // Guard against exact duplicates
  if (!memoryArray.includes(newRule)) {
    memoryArray.push(newRule);

    // Cap memory at 30 items
    if (memoryArray.length > 30) memoryArray.shift();
    await chrome.storage.local.set({ aiMemory: memoryArray });
  }

  return `Memori baru berhasil ditambahkan!\n\n**${newRule}**\n\n_(Kamu bisa mengatur ini di menu Didik AI)_`;
}
