(function () {
    const memoryStore = {};
    const safeGet = k => { try { return localStorage.getItem(k); } catch (e) { return memoryStore[k] || null; } };
    const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { memoryStore[k] = v; } };
    const safeDel = k => { try { localStorage.removeItem(k); } catch (e) { delete memoryStore[k]; } };

    // Auth elements
    let authMode = 'login';
    const authScreen = document.getElementById('authScreen');
    const mainApp = document.getElementById('mainApp');
    const loginTab = document.getElementById('loginTab');
    const signupTab = document.getElementById('signupTab');
    const nameGroup = document.getElementById('nameGroup');
    const authSubmitBtn = document.getElementById('authSubmitBtn');
    const authError = document.getElementById('authError');
    const logoutBtn = document.getElementById('logoutBtn');

    function setAuthMode(mode) {
        authMode = mode;
        authError.textContent = '';
        loginTab.classList.toggle('active', mode === 'login');
        signupTab.classList.toggle('active', mode === 'signup');
        nameGroup.classList.toggle('hidden', mode !== 'signup');
        authSubmitBtn.textContent = mode === 'signup' ? 'دروستکردنی هەژمار' : 'چوونەژوورەوە';
    }

    function openApp(user) {
        const safeName = (user && user.name) ? user.name.trim() : 'عومەر سەعدوڵا';
        authScreen.classList.add('hidden');
        mainApp.classList.remove('hidden');
        document.getElementById('myNameDisplay').textContent = safeName;
        document.getElementById('myNameInput').value = safeName;
        document.getElementById('myAvatar').textContent = safeName.charAt(0);
    }

    loginTab.addEventListener('click', () => setAuthMode('login'));
    signupTab.addEventListener('click', () => setAuthMode('signup'));

    authSubmitBtn.addEventListener('click', () => {
        const name = document.getElementById('authName').value.trim();
        const email = document.getElementById('authEmail').value.trim().toLowerCase();
        const password = document.getElementById('authPassword').value.trim();

        if (!email || !password || (authMode === 'signup' && !name)) {
            authError.textContent = 'تکایە هەموو خانەکان پڕ بکەرەوە!';
            return;
        }

        let users = [];
        try { users = JSON.parse(safeGet('naz_users')) || []; } catch (e) { users = []; }

        if (authMode === 'signup') {
            if (users.some(u => u.email === email)) {
                authError.textContent = 'ئەم ئیمەیڵە پێشتر تۆمار کراوە!';
                return;
            }
            const newUser = { name, email, password };
            users.push(newUser);
            safeSet('naz_users', JSON.stringify(users));
            safeSet('naz_current', JSON.stringify(newUser));
            openApp(newUser);
        } else {
            const found = users.find(u => u.email === email && u.password === password);
            if (!found) {
                // ئەگەر هەژمار نەبوو، بە ئاسانی داوای دروستکردنی هەژمار دەکات
                authError.textContent = 'ئیمەیڵ یان پاسۆرد هەڵەیە! سەرەتا هەژماری نوێ دروست بکە.';
                return;
            }
            safeSet('naz_current', JSON.stringify(found));
            openApp(found);
        }
    });

    logoutBtn.addEventListener('click', () => {
        safeDel('naz_current');
        mainApp.classList.add('hidden');
        authScreen.classList.remove('hidden');
        document.getElementById('authPassword').value = '';
    });

    // App data
    const people = [
        { name: "نازدار", age: 23, city: "هەولێر", bio: "حەزم لە قاوە، شەوانی هەولێر و گەشتکردنە.", letter: "ن" },
        { name: "ئاڤان", age: 25, city: "سلێمانی", bio: "خوێندکاری زانکۆ، ئارەزووی مۆسیقا و شیعر.", letter: "ئ" },
        { name: "شەهلا", age: 22, city: "دهۆک", bio: "سادە و ڕووخۆش، بەدوای گفتوگۆی قووڵدا دەگەڕێم.", letter: "ش" },
        { name: "دڵنیا", age: 24, city: "کەرکووک", bio: "هاوڕێیەتییەکی ڕاستگۆ و پڕ لە پێکەنین.", letter: "د" },
        { name: "هێڤی", age: 21, city: "هەولێر", bio: "وێنەگرتنی مۆبایل و سروشتی کوردستان.", letter: "ه" },
        { name: "ڕۆژین", age: 26, city: "هەڵەبجە", bio: "ئارام، خوێنەر و حەزم لە فیلمی کۆنە.", letter: "ڕ" }
    ];

    let currentIdx = 0;
    let activeUser = people[0];

    const cityFilter = document.getElementById('cityFilter');
    const storiesStrip = document.getElementById('storiesStrip');
    const profileList = document.getElementById('profileList');
    const deckCounter = document.getElementById('deckCounter');
    const navBtns = document.querySelectorAll('.nav-btn');
    const screens = document.querySelectorAll('.screen');

    const chatAvatar = document.getElementById('chatAvatar');
    const chatUserName = document.getElementById('chatUserName');
    const chatMessages = document.getElementById('chatMessages');
    const chatInput = document.getElementById('chatInput');
    const sendChatBtn = document.getElementById('sendChatBtn');
    const backToDiscover = document.getElementById('backToDiscover');

    const videoModal = document.getElementById('videoModal');
    const startVideoBtn = document.getElementById('startVideoBtn');
    const endVideoBtn = document.getElementById('endVideoBtn');
    const videoAvatar = document.getElementById('videoAvatar');
    const videoName = document.getElementById('videoName');

    const saveProfileBtn = document.getElementById('saveProfileBtn');
    const saveStatus = document.getElementById('saveStatus');

    function showScreen(id) {
        screens.forEach(s => s.classList.remove('active'));
        document.getElementById(id).classList.add('active');
        navBtns.forEach(b => b.classList.toggle('active', b.dataset.target === id));
    }

    function renderStories() {
        storiesStrip.innerHTML = '';
        people.forEach(u => {
            const chip = document.createElement('div');
            chip.className = 'story-chip';
            chip.innerHTML = `<div class="story-ring"><div class="story-inner">${u.letter}</div></div><span>${u.name}</span>`;
            chip.addEventListener('click', () => openChat(u));
            storiesStrip.appendChild(chip);
        });
    }

    function renderDeck() {
        const city = cityFilter.value;
        const list = city === 'هەمووان' ? people : people.filter(u => u.city === city);
        if (currentIdx >= list.length) currentIdx = 0;

        profileList.innerHTML = '';
        if (!list.length) {
            profileList.innerHTML = '<p style="color:#9ca3af">هیچ کەسێک لەم شارە نەدۆزرایەوە.</p>';
            deckCounter.textContent = '0 / 0';
            return;
        }

        const u = list[currentIdx];
        activeUser = u;
        const card = document.createElement('div');
        card.className = 'hero-card';
        card.innerHTML = `
            <div class="hero-bg-letter">${u.letter}</div>
            <div class="hero-content">
                <div class="hero-badge">● ئۆنلاین لە ${u.city}</div>
                <div class="hero-name">${u.name}، ${u.age}</div>
                <div class="hero-city">📍 ${u.city}</div>
                <div class="hero-bio">${u.bio}</div>
                <div class="hero-actions">
                    <button type="button" class="action-circle btn-skip">✕</button>
                    <button type="button" class="action-circle btn-chat">💬 چات</button>
                    <button type="button" class="action-circle btn-like">♥</button>
                </div>
            </div>
        `;

        card.querySelector('.btn-skip').addEventListener('click', () => { currentIdx = (currentIdx + 1) % list.length; renderDeck(); });
        card.querySelector('.btn-chat').addEventListener('click', () => openChat(u));
        card.querySelector('.btn-like').addEventListener('click', () => { currentIdx = (currentIdx + 1) % list.length; renderDeck(); });
        profileList.appendChild(card);
        deckCounter.textContent = `${currentIdx + 1} / ${list.length}`;
    }

    function openChat(u) {
        activeUser = u;
        chatAvatar.textContent = u.letter;
        chatUserName.textContent = `${u.name} • ${u.city}`;
        chatMessages.innerHTML = '';
        addMsg(`سڵاو! من ${u.name}م لە ${u.city}. چۆنیت؟`, 'received');
        showScreen('chatScreen');
    }

    function addMsg(text, type) {
        const div = document.createElement('div');
        div.className = `msg ${type}`;
        div.textContent = text;
        chatMessages.appendChild(div);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function sendMsg() {
        const t = chatInput.value.trim();
        if (!t) return;
        addMsg(t, 'sent');
        chatInput.value = '';
        setTimeout(() => addMsg(`پەیامەکەت گەیشت بە ${activeUser.name}!`, 'received'), 600);
    }

    cityFilter.addEventListener('change', () => { currentIdx = 0; renderDeck(); });
    navBtns.forEach(b => b.addEventListener('click', () => showScreen(b.dataset.target)));
    backToDiscover.addEventListener('click', () => showScreen('discoverScreen'));
    sendChatBtn.addEventListener('click', sendMsg);
    chatInput.addEventListener('keypress', e => { if (e.key === 'Enter') sendMsg(); });

    startVideoBtn.addEventListener('click', () => {
        videoAvatar.textContent = activeUser.letter;
        videoName.textContent = activeUser.name;
        videoModal.classList.remove('hidden');
    });
    endVideoBtn.addEventListener('click', () => videoModal.classList.add('hidden'));

    saveProfileBtn.addEventListener('click', () => {
        const name = document.getElementById('myNameInput').value.trim() || 'عومەر سەعدوڵا';
        const city = document.getElementById('myCityInput').value;
        document.getElementById('myNameDisplay').textContent = name;
        document.getElementById('myAvatar').textContent = name.charAt(0);
        document.getElementById('myCityDisplay').textContent = `${city} • ئۆنلاین`;
        saveStatus.textContent = 'پڕۆفایلەکەت نوێ کرایەوە!';
        setTimeout(() => { saveStatus.textContent = ''; }, 2000);
    });

    // دەستپێکردن
    renderStories();
    renderDeck();

    try {
        const saved = JSON.parse(safeGet('naz_current'));
        if (saved) openApp(saved);
    } catch (e) {}
})();
