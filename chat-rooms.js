(function () {
  const style = document.createElement('style');
  style.textContent = `
    #chatRoomsBar{display:flex;gap:6px;flex-shrink:0;margin:4px 0}
    .room-btn{flex:1;padding:7px;border-radius:10px;border:1px solid rgba(34,197,94,.25);background:#111a15;color:#9ca3af;font-weight:700;font-size:12.5px;cursor:pointer}
    .room-btn.active{background:#22c55e;color:#041109;border-color:#22c55e}
  `;
  document.head.appendChild(style);

  const chatListScreen = document.getElementById('chatListScreen');
  const chatStoriesStrip = document.getElementById('chatStoriesStrip');
  if (!chatListScreen || !chatStoriesStrip) return;

  const bar = document.createElement('div');
  bar.id = 'chatRoomsBar';
  bar.innerHTML = `
    <button type="button" class="room-btn active" data-room="all">هەمووان</button>
    <button type="button" class="room-btn" data-room="male">♂ نێر</button>
    <button type="button" class="room-btn" data-room="female">♀ مێ</button>
  `;
  chatListScreen.insertBefore(bar, chatStoriesStrip);

  let chatRoomFilter = 'all';
  const normG = g => {
    const v = String(g || '').trim().toLowerCase();
    if (['male', 'm', 'نێر', 'man'].includes(v)) return 'male';
    if (['female', 'f', 'مێ', 'woman'].includes(v)) return 'female';
    return '';
  };

  bar.querySelectorAll('.room-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      chatRoomFilter = btn.dataset.room;
      bar.querySelectorAll('.room-btn').forEach(x => x.classList.toggle('active', x === btn));
      if (typeof window.renderChatList === 'function') window.renderChatList();
    });
  });

  if (typeof renderChatList === 'function') {
    const orig = renderChatList;
    renderChatList = function () {
      if (chatRoomFilter !== 'all' && Array.isArray(remoteProfiles)) {
        const snapshot = remoteProfiles;
        remoteProfiles = snapshot.filter(u => normG(u.gender) === chatRoomFilter);
        try { return orig.apply(this, arguments); } finally { remoteProfiles = snapshot; }
      }
      return orig.apply(this, arguments);
    };
  }
})();
