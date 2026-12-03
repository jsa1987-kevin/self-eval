// ======== 工具函数 ========
function showBanner(text, type = 'success') {
  const banner = document.getElementById('status-banner');
  const textEl = document.getElementById('banner-text');
  banner.className = 'banner banner-' + type;
  textEl.textContent = text;
  banner.classList.remove('hidden');
  clearTimeout(window.__bannerTimer);
  window.__bannerTimer = setTimeout(closeBanner, 4000);
}
function closeBanner() {
  document.getElementById('status-banner').classList.add('hidden');
}

function formatDate(date) {
  if (!date) return '';
  if (typeof date === 'string') return date.split('T')[0];
  return date;
}

// ======== 页面逻辑 ========
document.addEventListener('DOMContentLoaded', async () => {
  const form = document.getElementById('eval-form');
  const nameEl = document.getElementById('name');
  const joinDateEl = document.getElementById('joinDate');
  const leaderNameEl = document.getElementById('leaderName');
  const scoreEl = document.getElementById('score');
  const scoreVal = document.getElementById('score-val');
  const sliderFill = document.getElementById('slider-fill');
  const selfEvalEl = document.getElementById('selfEvaluation');
  const charCount = document.getElementById('char-count');
  const submitBtn = document.getElementById('submit-btn');
  const formTitle = document.getElementById('form-title');
  const formSubtitle = document.getElementById('form-subtitle');

  let hasRecord = false;

  // 滑块
  const updateSlider = () => {
    scoreVal.textContent = scoreEl.value + ' 分';
    sliderFill.style.width = scoreEl.value + '%';
  };
  scoreEl.addEventListener('input', updateSlider);
  updateSlider();

  // 字数
  selfEvalEl.addEventListener('input', () => {
    charCount.textContent = selfEvalEl.value.length + '/500';
  });

  // 加载已有记录
  try {
    const record = await Store.getMyRecord();
    if (record) {
      hasRecord = true;
      formTitle.textContent = '修改我的自评';
      formSubtitle.textContent = '您已提交过自评，可修改后保存';
      nameEl.value = record.name || '';
      joinDateEl.value = formatDate(record.joinDate);
      leaderNameEl.value = record.leaderName || '';
      scoreEl.value = record.score ?? 80;
      selfEvalEl.value = record.selfEvaluation || '';
      updateSlider();
      charCount.textContent = selfEvalEl.value.length + '/500';
      showBanner('已加载您之前填写的信息', 'success');
    }
  } catch (err) {
    console.warn('加载失败:', err);
  }

  // 提交
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = {
      name: nameEl.value.trim(),
      joinDate: joinDateEl.value,
      leaderName: leaderNameEl.value.trim(),
      score: Number(scoreEl.value),
      selfEvaluation: selfEvalEl.value.trim()
    };

    if (!formData.name) return showBanner('请填写姓名', 'error');
    if (!formData.joinDate) return showBanner('请选择加入公司时间', 'error');
    if (!formData.leaderName) return showBanner('请填写 Leader 姓名', 'error');
    if (!formData.selfEvaluation) return showBanner('请填写自我评价', 'error');

    submitBtn.disabled = true;
    submitBtn.textContent = '提交中...';

    try {
      const res = await Store.submit(formData);
      if (res.code === 0) {
        hasRecord = true;
        formTitle.textContent = '修改我的自评';
        formSubtitle.textContent = '您已提交过自评，可修改后保存';
        showBanner(res.action === 'create' ? '✅ 提交成功！感谢您的填写' : '✅ 修改已保存', 'success');
      } else {
        showBanner(res.message || '提交失败', 'error');
      }
    } catch (err) {
      showBanner('提交失败，请重试', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = hasRecord ? '保存修改' : '提交信息';
    }
  });
});
