const PREFIX = 'linknest.v1.';
const USERS_KEY = `${PREFIX}users`;
const ACTIVE_KEY = `${PREFIX}activeUser`;
const MOCK_LOGIN_EMAIL = 'student@gmail.com';
const STARTER_LINKS = [
  { id: 'portal', title: '中央 Portal', url: 'https://portal.ncu.edu.tw/login', description: '校園入口與個人服務', icon: 'P', tone: 'blue' },
  { id: 'eeclass', title: '中央 eeClass', url: 'https://ncueeclass.ncu.edu.tw/', description: '課程與線上學習', icon: 'e', tone: 'mint' }
];

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function write(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
function userKey(uid) { return `${PREFIX}data.${uid}`; }

export const mockAuth = {
  currentUser() {
    const user = read(ACTIVE_KEY, null);
    if (user && (user.email || '').toLowerCase() !== MOCK_LOGIN_EMAIL) {
      localStorage.removeItem(ACTIVE_KEY);
      return null;
    }
    return user;
  },
  signIn({ email, displayName }) {
    const normalized = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw new Error('請輸入有效的電子郵件格式');
    if (normalized !== MOCK_LOGIN_EMAIL) throw new Error('此展示版僅允許使用預設測試帳號 student@gmail.com 登入');
    const users = read(USERS_KEY, {});
    const uid = users[normalized]?.uid || `mock_${btoa(unescape(encodeURIComponent(normalized))).replace(/[^a-z0-9]/gi, '').slice(0, 24)}`;
    const user = { uid, email: normalized, displayName: displayName?.trim() || normalized.split('@')[0], photoURL: '' };
    users[normalized] = user; write(USERS_KEY, users); write(ACTIVE_KEY, user);
    this.ensureUser(user);
    return user;
  },
  signOut() { localStorage.removeItem(ACTIVE_KEY); },
  ensureUser(user) {
    const key = userKey(user.uid);
    if (!localStorage.getItem(key)) {
      write(key, {
        categories: [
          { id: 'study', name: '課程學習', order: 0, createdAt: Date.now() },
          { id: 'life', name: '校園生活', order: 1, createdAt: Date.now() },
          { id: 'research', name: '研究資源', order: 2, createdAt: Date.now() }
        ],
        bookmarks: [
          { id: 'demo-1', title: '校務系統服務專區', url: 'https://www.ncu.edu.tw/', categoryId: 'life', isFavorite: true, order: 0, createdAt: Date.now(), updatedAt: Date.now() },
          { id: 'demo-2', title: '中央圖書館', url: 'https://www.lib.ncu.edu.tw/', categoryId: 'research', isFavorite: false, order: 1, createdAt: Date.now(), updatedAt: Date.now() }
        ], vault: null
      });
    }
  },
  deleteAccount(uid) {
    localStorage.removeItem(userKey(uid));
    const users = read(USERS_KEY, {});
    Object.keys(users).forEach(email => { if (users[email].uid === uid) delete users[email]; });
    write(USERS_KEY, users); this.signOut();
  }
};

export const mockData = {
  snapshot(uid) { return read(userKey(uid), { categories: [], bookmarks: [], vault: null }); },
  save(uid, data) { write(userKey(uid), data); window.dispatchEvent(new CustomEvent('linknest:data', { detail: { uid } })); },
  subscribe(uid, callback) {
    const local = event => { if (event.detail?.uid === uid) callback(this.snapshot(uid)); };
    const remote = event => { if (event.key === userKey(uid)) callback(this.snapshot(uid)); };
    window.addEventListener('linknest:data', local); window.addEventListener('storage', remote);
    return () => { window.removeEventListener('linknest:data', local); window.removeEventListener('storage', remote); };
  },
  exportCSV(uid) {
    const { categories, bookmarks } = this.snapshot(uid);
    const categoryName = new Map(categories.map(c => [c.id, c.name]));
    const quote = value => `"${String(value ?? '').replaceAll('"', '""')}"`;
    const rows = [['名稱', 'URL', '分類', '最愛', '排序', '更新時間'], ...bookmarks.map(b => [b.title, b.url, categoryName.get(b.categoryId) || '未分類', b.isFavorite ? '是' : '否', b.order ?? 0, new Date(b.updatedAt || b.createdAt).toISOString()])];
    return '\ufeff' + rows.map(row => row.map(quote).join(',')).join('\r\n');
  }
};

export { STARTER_LINKS };
