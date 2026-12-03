// ======== 状态 ========
let allRecords = [];

// ======== 登录 ========
async function loginAdmin() {
  const pwdEl = document.getElementById('admin-pwd');
  const pwd = pwdEl.value;
  if (!pwd) return alert('请输入密码');

  try {
    const res = await Store.adminLogin(pwd);
    if (res.code === 0) {
      pwdEl.value = '';
      enterAdmin();
    } else {
      alert(res.message || '密码错误');
    }
  } catch (e) {
    alert('登录失败，请重试');
  }
}

async function logout() {
  await Store.adminLogout();
  location.reload();
}

function enterAdmin() {
  document.getElementById('login-modal').classList.add('hidden');
  document.getElementById('admin-content').classList.remove('hidden');
  const logoutArea = document.getElementById('logout-area');
  logoutArea.classList.remove('hidden');
  logoutArea.style.display = 'inline';
  loadData();
}

// ======== 数据加载 ========
async function loadData() {
  try {
    const [allRes, statsRes] = await Promise.all([
      Store.adminAll(),
      Store.adminStats()
    ]);

    if (!allRes || allRes.code !== 0) {
      if (allRes && allRes.code === 403) { location.reload(); return; }
      throw new Error((allRes && allRes.message) || '加载失败');
    }

    allRecords = allRes.data || [];
    const stats = statsRes || {};

    document.getElementById('stat-total').textContent = stats.total ?? allRecords.length;
    document.getElementById('stat-avg').textContent = stats.avgScore ?? 0;
    document.getElementById('stat-today').textContent = stats.todayCount ?? 0;

    renderList();
  } catch (err) {
    console.error(err);
    document.getElementById('records-list').innerHTML =
      '<div class="empty-state"><div class="icon">😢</div><div>加载失败: ' +
      escapeHtml(err.message) + '</div></div>';
  }
}

// ======== 列表渲染 ========
function renderList() {
  const searchEl = document.getElementById('admin-search');
  const keyword = ((searchEl && searchEl.value) || '').trim();
  const list = keyword
    ? allRecords.filter(r =>
        (r.name || '').includes(keyword) ||
        (r.leaderName || '').includes(keyword))
    : allRecords;

  const container = document.getElementById('records-list');

  if (list.length === 0) {
    container.innerHTML = '<div class="empty-state"><div class="icon">📋</div><div>' +
      (keyword ? '没有匹配的记录' : '暂无数据') + '</div></div>';
    return;
  }

  container.innerHTML = list.map((r, i) => `
    <div class="record-card" data-idx="${i}">
      <div class="record-header">
        <span class="record-name">${escapeHtml(r.name || '匿名')}</span>
        <span class="record-score">${r.score ?? '-'}分</span>
      </div>
      <div class="record-meta">
        <span>👔 Leader: ${escapeHtml(r.leaderName || '-')}</span>
        <span>📅 入职: ${escapeHtml(r.joinDate || '-')}</span>
      </div>
      <div class="record-time">更新于 ${escapeHtml(r.updateTime || r.createTime || '-')}</div>
    </div>
  `).join('');

  // 绑定点击（避免把 JSON 塞进 onclick 造成转义问题）
  container.querySelectorAll('.record-card').forEach(el => {
    el.addEventListener('click', () => {
      showDetail(list[Number(el.dataset.idx)]);
    });
  });
}

// ======== 详情 ========
function showDetail(r) {
  if (!r) return;
  const content = document.getElementById('detail-content');
  content.innerHTML = `
    <div class="detail-card">
      <div class="detail-header">
        <div class="detail-avatar">${escapeHtml((r.name || '?')[0])}</div>
        <div>
          <div class="detail-name">${escapeHtml(r.name || '匿名')}</div>
          <div style="font-size:12px;color:#999;">
            提交: ${escapeHtml(r.createTime || '-')}
            ${r.updateTime && r.updateTime !== r.createTime ? ' | 更新: ' + escapeHtml(r.updateTime) : ''}
          </div>
        </div>
      </div>
      <div class="detail-item"><span class="label">入职时间</span><span class="value">${escapeHtml(r.joinDate || '-')}</span></div>
      <div class="detail-item"><span class="label">Leader</span><span class="value">${escapeHtml(r.leaderName || '-')}</span></div>
      <div class="detail-item"><span class="label">自评分值</span><span class="value" style="color:#4A90D9;font-weight:700;">${r.score ?? '-'} 分</span></div>
      <div style="margin-top:16px;">
        <div class="label" style="margin-bottom:8px;display:block;">📝 自我评价</div>
        <div class="eval-box">${escapeHtml(r.selfEvaluation || '(无)')}</div>
      </div>
    </div>
  `;
  document.getElementById('detail-modal').classList.remove('hidden');
  document.getElementById('admin-content').classList.add('hidden');
}

function closeDetail() {
  document.getElementById('detail-modal').classList.add('hidden');
  document.getElementById('admin-content').classList.remove('hidden');
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  const div = document.createElement('div');
  div.textContent = String(str);
  return div.innerHTML;
}

// ======== 导出 CSV ========
async function exportCSV() {
  const btn = document.querySelector('.export-btn');
  if (btn) { btn.disabled = true; btn.textContent = '导出中...'; }
  try {
    const blob = await Store.exportCSV();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `自评数据_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (err) {
    alert('导出失败: ' + err.message);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '📊 导出全部 CSV'; }
  }
}

// ======== 启动 ========
document.addEventListener('DOMContentLoaded', async () => {
  const searchEl = document.getElementById('admin-search');
  if (searchEl) searchEl.addEventListener('input', renderList);

  const loginBtn = document.getElementById('login-btn');
  if (loginBtn) loginBtn.addEventListener('click', loginAdmin);

  const pwdEl = document.getElementById('admin-pwd');
  if (pwdEl) pwdEl.addEventListener('keypress', e => {
    if (e.key === 'Enter') loginAdmin();
  });

  const isLoggedIn = await Store.adminCheck();
  if (isLoggedIn) {
    enterAdmin();
  } else {
    document.getElementById('login-modal').classList.remove('hidden');
  }
});
