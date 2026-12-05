(() => {
  const STORAGE_KEY = 'hamsobat.chats.v1';
  const THEME_KEY = 'hamsobat.theme';
  const $ = (selector) => document.querySelector(selector);
  const chatList = $('#chatList');
  const messagesEl = $('#messages');
  const welcome = $('#welcome');
  const input = $('#messageInput');
  const form = $('#chatForm');
  const sendButton = $('#sendButton');
  const toast = $('#toast');
  let chats = loadChats();
  let activeId = null;
  let toastTimer;
  let replyTimer;

  function loadChats() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(saved) ? saved.filter((chat) => chat && chat.id && Array.isArray(chat.messages)) : [];
    } catch { return []; }
  }
  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(chats)); }
    catch { showToast('ذخیره‌سازی در این مرورگر در دسترس نیست.'); }
  }
  function newId() { return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }
  function currentChat() { return chats.find((chat) => chat.id === activeId); }
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
  }
  function makeNewChat() {
    clearTimeout(replyTimer);
    activeId = null;
    messagesEl.replaceChildren();
    welcome.hidden = false;
    input.value = '';
    resizeInput();
    sendButton.disabled = false;
    renderChatList();
    input.focus();
    closeMobileSidebar();
  }
  function renderChatList(query = $('#searchInput').value.trim().toLocaleLowerCase('fa')) {
    chatList.replaceChildren();
    const ordered = [...chats].sort((a, b) => b.updatedAt - a.updatedAt);
    const filtered = ordered.filter((chat) => chat.title.toLocaleLowerCase('fa').includes(query));
    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-history';
      empty.textContent = query ? 'گفتگویی پیدا نشد.' : 'هنوز گفتگویی ندارید.';
      chatList.append(empty);
      return;
    }
    for (const chat of filtered) {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = `history-item${chat.id === activeId ? ' active' : ''}`;
      item.title = chat.title;
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      icon.setAttribute('viewBox', '0 0 24 24');
      icon.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M7 4.5h10A2.5 2.5 0 0 1 19.5 7v7a2.5 2.5 0 0 1-2.5 2.5h-4l-5 3v-3H7A2.5 2.5 0 0 1 4.5 14V7A2.5 2.5 0 0 1 7 4.5Z');
      icon.append(path);
      const label = document.createElement('span');
      label.textContent = chat.title;
      item.append(icon, label);
      item.addEventListener('click', () => openChat(chat.id));
      chatList.append(item);
    }
  }
  function openChat(id) {
    clearTimeout(replyTimer);
    const chat = chats.find((item) => item.id === id);
    if (!chat) return;
    activeId = id;
    welcome.hidden = true;
    messagesEl.replaceChildren();
    chat.messages.forEach((message, index) => appendMessage(message.role, message.text, false, index));
    renderChatList();
    scrollToBottom();
    closeMobileSidebar();
  }
  function appendMessage(role, text, animate = true, index = null) {
    const wrapper = document.createElement('article');
    wrapper.className = `message ${role}`;
    if (!animate) wrapper.style.animation = 'none';
    const avatar = document.createElement('div');
    avatar.className = `message-avatar ${role === 'user' ? 'user-avatar' : ''}`;
    avatar.textContent = role === 'user' ? 'م' : '✳';
    const content = document.createElement('div');
    content.className = 'message-content';
    const body = document.createElement('div');
    body.className = 'message-text';
    body.textContent = text;
    content.append(body);
    if (role === 'assistant') {
      const meta = document.createElement('div');
      meta.className = 'message-meta';
      meta.textContent = 'پاسخ نمونه · نسخه آزمایشی';
      content.append(meta);
      const tools = document.createElement('div');
      tools.className = 'message-tools';
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.textContent = 'کپی پاسخ';
      copy.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(text); showToast('پاسخ کپی شد.'); }
        catch { showToast('کپی در این مرورگر ممکن نیست.'); }
      });
      tools.append(copy);
      content.append(tools);
    }
    wrapper.append(avatar, content);
    if (index === null) messagesEl.append(wrapper);
    else messagesEl.append(wrapper);
    return wrapper;
  }
  function setTyping(show) {
    const existing = $('#typingIndicator');
    if (!show) { existing?.remove(); return; }
    if (existing) return;
    const row = document.createElement('div');
    row.className = 'message assistant';
    row.id = 'typingIndicator';
    const avatar = document.createElement('div');
    avatar.className = 'message-avatar'; avatar.textContent = '✳';
    const dots = document.createElement('div'); dots.className = 'typing-dots';
    for (let i = 0; i < 3; i++) dots.append(document.createElement('i'));
    row.append(avatar, dots); messagesEl.append(row); scrollToBottom();
  }
  function sampleReply(prompt) {
    const normalized = prompt.toLocaleLowerCase('fa');
    if (/سلام|درود|خوبی|وقت بخیر/.test(normalized)) return 'سلام! خوش اومدی 🌿\n\nاین یک نمونه‌ی تعاملی از رابط گفتگوست. هنوز به مدل هوش مصنوعی وصل نیستم؛ می‌تونی ظاهر و جریان گفتگو را امتحان کنی.';
    if (/بازنویسی|متن|ایمیل|نوشتن|نامه/.test(normalized)) return 'حتماً—برای بازنویسی، متن را بفرست و اگر لحن خاصی مدنظرت هست (مثلاً رسمی، صمیمی یا کوتاه) بگو.\n\nیادآوری: این نسخه نمایشی است و تولید متن هوشمند در آن فعال نیست.';
    if (/برنامه|روز|عادت|زمان/.test(normalized)) return 'برای شروع، کارها را به سه دسته تقسیم کن: ضروری، مهم و قابل‌تعویق. سپس برای هر کار یک بازه‌ی کوتاه و واقع‌بینانه بگذار و بینشان استراحت در نظر بگیر.\n\nاین پاسخ فقط نمونه‌ای ثابت برای نمایش رابط است؛ این نسخه هنوز به مدل هوش مصنوعی متصل نیست.';
    if (/یاد بگیر|توضیح|مثال|مفهوم/.test(normalized)) return 'می‌تونم در نسخه‌ی کامل مفاهیم را مرحله‌به‌مرحله و با مثال توضیح بدهم. برای این نمونه، یک موضوع مشخص بنویس تا جریان گفتگو را امتحان کنی.\n\nنکته: پاسخ‌های این دمو از هوش مصنوعی تولید نمی‌شوند.';
    return 'پیامت در رابط ثبت شد و اینجا در همین مرورگر نگه‌داری می‌شود. برای دریافت پاسخ واقعی، باید یک سرویس مدل زبانی را به بک‌اند امن متصل کرد؛ این نسخه صرفاً رابط کاربری و پاسخ‌های نمونه را نمایش می‌دهد.\n\nمی‌تونی از کارت‌های شروع سریع برای دیدن چند نمونه‌ی دیگر استفاده کنی.';
  }
  function makeTitle(text) {
    const clean = text.replace(/\s+/g, ' ').trim();
    return clean.length > 26 ? `${clean.slice(0, 26)}…` : clean;
  }
  function sendMessage(text) {
    const value = text.trim();
    if (!value || sendButton.disabled) return;
    welcome.hidden = true;
    if (!activeId) {
      activeId = newId();
      chats.unshift({ id: activeId, title: makeTitle(value), updatedAt: Date.now(), messages: [] });
    }
    const chat = currentChat();
    if (!chat) return;
    chat.messages.push({ role: 'user', text: value });
    chat.updatedAt = Date.now();
    appendMessage('user', value);
    input.value = '';
    resizeInput();
    sendButton.disabled = true;
    renderChatList();
    setTyping(true);
    scrollToBottom();
    persist();
    replyTimer = setTimeout(() => {
      setTyping(false);
      const response = sampleReply(value);
      chat.messages.push({ role: 'assistant', text: response });
      chat.updatedAt = Date.now();
      appendMessage('assistant', response);
      sendButton.disabled = false;
      renderChatList();
      persist();
      scrollToBottom();
      input.focus();
    }, 750 + Math.random() * 500);
  }
  function resizeInput() {
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 150)}px`;
  }
  function scrollToBottom() {
    requestAnimationFrame(() => { const area = $('#conversation'); area.scrollTop = area.scrollHeight; });
  }
  function closeMobileSidebar() {
    $('#sidebar').classList.remove('open');
    $('#mobileScrim').classList.remove('show');
  }
  function exportConversation() {
    const chat = currentChat();
    if (!chat || !chat.messages.length) { showToast('گفتگویی برای خروجی گرفتن وجود ندارد.'); return; }
    const content = [`هم‌صحبت — ${chat.title}`, '', ...chat.messages.map((message) => `${message.role === 'user' ? 'شما' : 'دستیار (نمونه)'}:\n${message.text}\n`)].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${chat.title.replace(/[\\/:*?"<>|]/g, '-').slice(0, 30) || 'گفتگو'}.txt`;
    link.click(); URL.revokeObjectURL(link.href);
    showToast('خروجی گفتگو آماده شد.');
  }

  form.addEventListener('submit', (event) => { event.preventDefault(); sendMessage(input.value); });
  input.addEventListener('input', resizeInput);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage(input.value); }
  });
  $('#newChat').addEventListener('click', makeNewChat);
  $('#promptGrid').addEventListener('click', (event) => {
    const card = event.target.closest('[data-prompt]');
    if (card) { input.value = card.dataset.prompt; resizeInput(); input.focus(); }
  });
  $('#searchInput').addEventListener('input', (event) => renderChatList(event.target.value.trim().toLocaleLowerCase('fa')));
  $('#clearHistory').addEventListener('click', () => {
    if (!chats.length) { showToast('تاریخچه از قبل خالی است.'); return; }
    chats = []; activeId = null; persist(); makeNewChat(); showToast('تاریخچه‌ی گفتگوها پاک شد.');
  });
  $('#exportButton').addEventListener('click', exportConversation);
  $('#attachButton').addEventListener('click', () => showToast('افزودن فایل در نسخه‌ی بعدی فعال می‌شود.'));
  $('#profileButton').addEventListener('click', () => showToast('این نسخه بدون حساب کاربری اجرا می‌شود.'));
  $('#themeToggle').addEventListener('click', () => {
    document.body.classList.toggle('light');
    localStorage.setItem(THEME_KEY, document.body.classList.contains('light') ? 'light' : 'dark');
  });
  $('#openSidebar').addEventListener('click', () => { $('#sidebar').classList.add('open'); $('#mobileScrim').classList.add('show'); });
  $('#closeSidebar').addEventListener('click', closeMobileSidebar);
  $('#mobileScrim').addEventListener('click', closeMobileSidebar);
  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); makeNewChat(); }
    if (event.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) { event.preventDefault(); $('#searchInput').focus(); }
    if (event.key === 'Escape') closeMobileSidebar();
  });

  if (localStorage.getItem(THEME_KEY) === 'light') document.body.classList.add('light');
  renderChatList();
})();
