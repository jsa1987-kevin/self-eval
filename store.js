// ===== 统一数据层 =====
// 自动适配两种运行环境：
//   1) 有后端（本地 python run_demo.py 或自建 API）→ 走 /api/*
//   2) 纯静态托管（GitHub Pages）→ 自动降级为浏览器 localStorage
(function (global) {
  const API = (typeof API_BASE === 'string' && API_BASE) ? API_BASE : '';
  const LOCAL_KEY = (typeof LOCAL_RECORDS_KEY === 'string') ? LOCAL_RECORDS_KEY : 'eval_records';
  const SUB_KEY = (typeof SUBMITTER_ID_KEY === 'string') ? SUBMITTER_ID_KEY : 'eval_submitter_id';
  const AUTH_KEY = (typeof ADMIN_AUTH_KEY === 'string') ? ADMIN_AUTH_KEY : 'eval_admin_auth';

  let modePromise = null;
  let mode = null;

  // 探测后端是否可用
  function detect() {
    if (modePromise) return modePromise;
    modePromise = (async () => {
      try {
        const res = await fetch(API + '/api/my-record', { credentials: 'same-origin' });
        if (res.ok) {
          const json = await res.json();
          if (json && json.code === 0) {
            mode = 'api';
            return mode;
          }
        }
      } catch (e) { /* 静态托管下会走到这里 */ }
      mode = 'local';
      return mode;
    })();
    return modePromise;
  }

  function isLocal() { return mode === 'local'; }

  function nowStr() {
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function readLocal() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]'); } catch (e) { return []; }
  }
  function writeLocal(list) { localStorage.setItem(LOCAL_KEY, JSON.stringify(list)); }

  function getSubmitterId() {
    let id = localStorage.getItem(SUB_KEY);
    if (!id) {
      id = 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      localStorage.setItem(SUB_KEY, id);
    }
    return id;
  }

  async function getMyRecord() {
    await detect();
    if (!isLocal()) {
      const res = await fetch(API + '/api/my-record', { credentials: 'same-origin' });
      const json = await res.json();
      return json.data || null;
    }
    const sid = getSubmitterId();
    return readLocal().find(r => r.submitterId === sid) || null;
  }

  async function submit(formData) {
    await detect();
    if (!isLocal()) {
      const res = await fetch(API + '/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(formData)
      });
      return res.json();
    }
    const sid = getSubmitterId();
    const list = readLocal();
    const idx = list.findIndex(r => r.submitterId === sid);
    const t = nowStr();
    if (idx >= 0) {
      list[idx] = Object.assign({}, list[idx], formData, { updateTime: t });
      writeLocal(list);
      return { code: 0, action: 'update' };
    }
    list.unshift(Object.assign({}, formData, { submitterId: sid, createTime: t, updateTime: t }));
    writeLocal(list);
    return { code: 0, action: 'create' };
  }

  async function adminLogin(password) {
    await detect();
    if (!isLocal()) {
      const res = await fetch(API + '/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ password })
      });
      return res.json();
    }
    if (password === ADMIN_PASSWORD) {
      sessionStorage.setItem(AUTH_KEY, '1');
      return { code: 0, message: '登录成功' };
    }
    return { code: 401, message: '密码错误' };
  }

  async function adminCheck() {
    await detect();
    if (!isLocal()) {
      const res = await fetch(API + '/api/admin/check', { credentials: 'same-origin' });
      const json = await res.json();
      return !!(json && json.isAdmin);
    }
    return sessionStorage.getItem(AUTH_KEY) === '1';
  }

  async function adminAll() {
    await detect();
    if (!isLocal()) {
      const res = await fetch(API + '/api/admin/all', { credentials: 'same-origin' });
      return res.json();
    }
    const list = readLocal();
    return { code: 0, data: list, total: list.length };
  }

  async function adminStats() {
    await detect();
    if (!isLocal()) {
      const res = await fetch(API + '/api/admin/stats', { credentials: 'same-origin' });
      return res.json();
    }
    const list = readLocal();
    const avg = list.length
      ? Math.round(list.reduce((s, r) => s + (Number(r.score) || 0), 0) / list.length)
      : 0;
    const today = new Date().toISOString().slice(0, 10);
    const todayCount = list.filter(r => (r.updateTime || '').slice(0, 10) === today).length;
    return { code: 0, total: list.length, avgScore: avg, todayCount };
  }

  async function adminLogout() {
    await detect();
    if (!isLocal()) {
      document.cookie = 'admin_token=; Path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    }
    sessionStorage.removeItem(AUTH_KEY);
  }

  async function exportCSV() {
    await detect();
    if (!isLocal()) {
      const res = await fetch(API + '/api/admin/export', { credentials: 'same-origin' });
      if (!res.ok) throw new Error('导出失败');
      return await res.blob();
    }
    const list = readLocal();
    const headers = ['序号', '姓名', '入职时间', 'Leader', '自评分值', '自我评价', '提交时间', '最后更新'];
    const esc = v => {
      if (v === null || v === undefined) return '';
      const s = String(v).replace(/"/g, '""');
      return /[",\n]/.test(s) ? `"${s}"` : s;
    };
    const rows = list.map((r, i) => [
      i + 1, esc(r.name), esc(r.joinDate), esc(r.leaderName), r.score ?? '',
      esc(r.selfEvaluation), esc(r.createTime), esc(r.updateTime)
    ].join(','));
    const csv = '\uFEFF' + headers.join(',') + '\n' + rows.join('\n');
    return new Blob([csv], { type: 'text/csv;charset=utf-8' });
  }

  global.Store = {
    detect, isLocal, getMyRecord, submit, adminLogin, adminCheck,
    adminAll, adminStats, adminLogout, exportCSV
  };
})(window);
