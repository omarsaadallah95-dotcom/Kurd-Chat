(function () {
  const sb = window.supabaseClient;
  const PROFILES_TABLE = 'profiles';

  let chatGenderFilter = 'all'; // 'all' | 'male' | 'female'
  let profileGenderMap = new Map();

  function normGender(val) {
    const g = String(val || '').trim().toLowerCase().replace(/[\u200c\u200f]/g, '');
    if (['male', 'm', 'man', 'boy', 'نێر', 'نير', 'پیاو', 'کوڕ', 'كور', 'ذكر', 'رجل'].includes(g)) {
      return 'male';
    }
    if (['female', 'f', 'woman', 'girl', 'مێ', 'مى', 'ژن', 'کچ', 'كچ', 'انثى', 'أنثى', 'امرأة'].includes(g)) {
      return 'female';
    }
    return '';
  }

  function inferGender(obj) {
    if (!obj) return '';
    const direct = normGender(obj.gender);
    if (direct) return direct;

    const idKey = String(obj.id || '').trim();
    const emailKey = String(obj.email || obj.sender_email || '').trim().toLowerCase();
    const nameKey = String(obj.name || '').trim().toLowerCase();

    if (idKey && profileGenderMap.has('id:' + idKey)) return profileGenderMap.get('id:' + idKey);
    if (emailKey && profileGenderMap.has('email:' + emailKey)) return profileGenderMap.get('email:' + emailKey);
    if (nameKey && profileGenderMap.has('name:' + nameKey)) return profileGenderMap.get('name:' + nameKey);

    const text = `${obj.name || ''} ${obj.bio || ''}`;
    if (text.includes('♀') || /مێ|female|woman|girl|کچ/i.test(text)) return 'female';
    if (text.includes('♂') || /نێر|male|man|boy|کوڕ/i.test(text)) return 'male';
    return '';
  }

  async function refreshProfileGenderMap() {
    if (!sb) return;
    try {
      const { data, error } = await sb
        .from(PROFILES_TABLE)
        .select('id, email, name, gender, bio');
      if (error || !Array.isArray(data)) return;

      const nextMap = new Map();
      data.forEach((p) => {
        const g = normGender(p.gender) || inferGender({ name: p.name, bio: p.bio });
        if (!g) return;
        if (p.id) nextMap.set('id:' + String(p.id).trim(), g);
        if (p.email) nextMap.set('email:' + String(p.email).trim().toLowerCase(), g);
        if (p.name) nextMap.set('name:' + String(p.name).trim().toLowerCase(), g);
      });
      profileGenderMap = nextMap;
    } catch (_) {}
  }

  function detectButtonGender(btn) {
    const attr = (
      btn.dataset.chatGender ||
      btn.dataset.gender ||
      btn.getAttribute('data-filter') ||
      btn.value ||
      ''
    ).toLowerCase();
    if (attr === 'male' || attr === 'female' || attr === 'all') return attr;

    const txt = (btn.textContent || '').trim().toLowerCase();
    if (txt.includes('مێ') || txt.includes('♀') || txt.includes('female')) return 'female';
    if (txt.includes('نێر') || txt.includes('♂') || txt.includes('male')) return 'male';
    if (txt.includes('هەمووان') || txt.includes('all')) return 'all';
    return null;
  }

  function isChatGenderFilterBar(el) {
    if (!el || el.closest('#discoverScreen')) return false;
    const btns = [...el.querySelectorAll('button')];
    if (btns.length < 2) return false;
    const genders = btns.map(detectButtonGender).filter(Boolean);
    return genders.includes('male') && genders.includes('female');
  }

  function syncFilterButtonsUI() {
    document.querySelectorAll('button').forEach((btn) => {
      const parent = btn.parentElement;
      if (!parent || !isChatGenderFilterBar(parent)) return;
      const g = detectButtonGender(btn);
      if (!g) return;
      btn.classList.toggle('active', g === chatGenderFilter);
      btn.setAttribute('aria-pressed', String(g === chatGenderFilter));
    });
  }

  function findUserForElement(el) {
    const profiles = Array.isArray(window.remoteProfiles) ? window.remoteProfiles : [];
    const uid = el.dataset?.userId || el.dataset?.uid || el.getAttribute('data-user-id') || '';
    if (uid) {
      const found = profiles.find((u) => String(u.id) === String(uid));
      if (found) return found;
    }

    const nameEl =
      el.querySelector('.conv-name') ||
      el.querySelector('.story-chip span:last-child') ||
      el.querySelector('span') ||
      el;
    const rawName = (nameEl?.textContent || '')
      .replace(/●|•|ئۆنلاین|online/gi, '')
      .trim()
      .toLowerCase();

    if (!rawName) return null;
    return (
      profiles.find((u) => String(u.name || '').trim().toLowerCase() === rawName) ||
      profiles.find((u) => rawName.includes(String(u.name || '').trim().toLowerCase()) && (u.name || '').length > 1) ||
      null
    );
  }

  function applyFilterToContainers() {
    const containers = [
      document.getElementById('chatListContainer'),
      document.getElementById('chatStoriesStrip')
    ].filter(Boolean);

    containers.forEach((container) => {
      const items = [...container.children];
      items.forEach((item) => {
        if (item.tagName === 'P' || item.dataset.filterPlaceholder === '1') return;

        // ئەگەر خودی ئایتمەکە data-gender هەبێت
        const explicitGender = normGender(item.dataset?.gender || item.getAttribute('data-gender'));
        const user = findUserForElement(item);
        const resolvedGender = explicitGender || (user ? inferGender(user) : '');

        if (chatGenderFilter === 'all') {
          item.style.display = '';
          return;
        }

        // تەنها ئەوانەی ڕەگەزیان هاوتایە بمێننەوە؛ ئەگەر ڕەگەز نەزانراو بوو بیشارەوە تا تێکەڵ نەبێت
        item.style.display = resolvedGender === chatGenderFilter ? '' : 'none';
      });
    });

    // پاراستنی فلتەر لە ناو window بۆ هەر سکریپتێکی تر
    window.chatGenderFilter = chatGenderFilter;
    window.matchesChatGenderFilter = function (user) {
      if (chatGenderFilter === 'all') return true;
      return inferGender(user) === chatGenderFilter;
    };
  }

  function bindFilterClicks() {
    document.addEventListener(
      'click',
      (e) => {
        const btn = e.target.closest('button');
        if (!btn || btn.closest('#discoverScreen')) return;
        const parent = btn.parentElement;
        if (!parent || !isChatGenderFilterBar(parent)) return;

        const g = detectButtonGender(btn);
        if (!g) return;

        chatGenderFilter = g;
        syncFilterButtonsUI();
        applyFilterToContainers();
      },
      true
    );
  }

  function observeDomChanges() {
    const targets = [
      document.getElementById('chatListScreen'),
      document.getElementById('chatListContainer'),
      document.getElementById('chatStoriesStrip')
    ].filter(Boolean);

    if (!targets.length || typeof MutationObserver === 'undefined') return;

    let scheduled = false;
    const observer = new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        syncFilterButtonsUI();
        applyFilterToContainers();
      });
    });

    targets.forEach((t) => observer.observe(t, { childList: true, subtree: true }));
  }

  async function init() {
    bindFilterClicks();
    syncFilterButtonsUI();
    await refreshProfileGenderMap();
    applyFilterToContainers();
    observeDomChanges();

    if (sb) {
      sb.channel('chat-rooms-gender-sync')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: PROFILES_TABLE },
          async () => {
            await refreshProfileGenderMap();
            applyFilterToContainers();
          }
        )
        .subscribe();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
