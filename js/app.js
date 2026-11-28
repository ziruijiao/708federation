// ============================================================
//  708班联合会 · 前端交互（路由 / 文章列表 / 详情 / 加密投稿）
// ============================================================

var currentZone = 'fun';          // 当前分区：fun=娱乐区, academic=学术区
var currentSource = 'all';        // 列表来源筛选：all / official / submission
var currentArticleZone = 'fun';  // 详情页所属分区（用于返回）

// ---------- 工具 ----------
function escapeHtml(str) {
  var d = document.createElement('div');
  d.textContent = (str == null ? '' : String(str));
  return d.innerHTML;
}

function getExcerpt(md) {
  if (!md) return '';
  var text = String(md)
    .replace(/[#*>`\[\]()!\-]/g, '')
    .replace(/\n+/g, ' ')
    .trim();
  return text.substring(0, 140) + (text.length > 140 ? '...' : '');
}

function getArticleTags(a) {
  var tags = Array.isArray(a.tags) ? a.tags.slice() : [];
  if (a.source === 'submission' && tags.indexOf('用户投稿') === -1) {
    tags.unshift('用户投稿');
  }
  if (tags.length === 0) tags.push(a.zone === 'academic' ? '学术区' : '娱乐区');
  return tags;
}

function zoneName(zone) {
  return zone === 'academic' ? '学术区' : '娱乐区';
}
function sourceName(source) {
  return source === 'submission' ? '用户投稿' : '官方';
}

// ---------- 移动端菜单 ----------
function toggleNav() {
  var nav = document.getElementById('mainNav');
  if (nav) nav.classList.toggle('open');
}

// ---------- 路由 ----------
function navigate(page, param) {
  document.querySelectorAll('.page').forEach(function (p) { p.classList.remove('active'); });
  var target = document.getElementById('page-' + page);
  if (target) target.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  var nav = document.getElementById('mainNav');
  if (nav) nav.classList.remove('open');

  var navKey = page;
  if (page === 'zone') {
    currentZone = (param === 'academic' ? 'academic' : 'fun');
    navKey = currentZone;
  }
  if (page === 'article-detail') {
    navKey = currentArticleZone;
  }
  document.querySelectorAll('.main-nav a[data-nav]').forEach(function (a) {
    a.classList.toggle('active', a.getAttribute('data-nav') === navKey);
  });

  if (page === 'home') renderHomeArticles();
  if (page === 'zone') setZone(currentZone);
  if (page === 'article-detail') renderArticleDetail(param);
  if (page === 'submit') initSubmit();
}

// ---------- 首页最新文章 ----------
function renderHomeArticles() {
  var el = document.getElementById('homeArticleList');
  if (!el) return;
  if (!window.articles || articles.length === 0) {
    el.innerHTML = '<div class="article-empty">暂无文章</div>';
    return;
  }
  var sorted = articles
    .map(function (a, i) { return { a: a, i: i }; })
    .sort(function (x, y) { return (y.a.date || '').localeCompare(x.a.date || ''); });
  el.innerHTML = sorted.slice(0, 4).map(function (it) { return articleCardHTML(it.a, it.i); }).join('');
}

// ---------- 分区列表 ----------
function setZone(zone) {
  currentZone = (zone === 'academic' ? 'academic' : 'fun');
  currentSource = 'all';

  var title = document.getElementById('zoneTitle');
  var sub = document.getElementById('zoneSub');
  if (currentZone === 'fun') {
    title.textContent = '娱乐区';
    sub.textContent = '轻松有趣的校园日常、活动与创意作品。';
  } else {
    title.textContent = '学术区';
    sub.textContent = '学习方法、知识总结、读书心得与学术经验交流。';
  }

  var search = document.getElementById('articleSearch');
  if (search) search.value = '';

  document.querySelectorAll('#sourceTabs .filter-tab').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-source') === 'all');
  });
  renderZoneArticles();
}

function switchSourceTab(source) {
  currentSource = source;
  document.querySelectorAll('#sourceTabs .filter-tab').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-source') === source);
  });
  renderZoneArticles();
}

function getZoneArticles() {
  var kw = '';
  var searchEl = document.getElementById('articleSearch');
  if (searchEl) kw = searchEl.value.trim().toLowerCase();

  return articles.map(function (a, i) { return { a: a, i: i }; }).filter(function (it) {
    if ((it.a.zone || 'fun') !== currentZone) return false;
    if (currentSource !== 'all' && (it.a.source || 'official') !== currentSource) return false;
    if (kw) {
      var t = (it.a.title || '').toLowerCase();
      var c = (it.a.content || '').toLowerCase();
      if (t.indexOf(kw) === -1 && c.indexOf(kw) === -1) return false;
    }
    return true;
  });
}

function renderZoneArticles() {
  var el = document.getElementById('zoneArticleList');
  if (!el) return;
  var list = getZoneArticles();
  if (list.length === 0) {
    var tip = '该分区暂无文章，欢迎投稿。';
    if (currentSource === 'submission') tip = '该分区还没有投稿文章，点击右上角“我要投稿”参与吧！';
    else if (currentSource === 'official') tip = '该分区暂无官方文章。';
    el.innerHTML = '<div class="article-empty">' + tip + '</div>';
    return;
  }
  el.innerHTML = list.map(function (it) { return articleCardHTML(it.a, it.i); }).join('');
}

function articleCardHTML(a, i) {
  var summary = escapeHtml(getExcerpt(a.content));
  var tags = getArticleTags(a).map(function (t) {
    var cls = (t === '用户投稿') ? 'article-tag tag-sub' : 'article-tag';
    return '<span class="' + cls + '">' + escapeHtml(t) + '</span>';
  }).join('');

  return ''
    + '<div class="article-item" onclick="navigate(\'article-detail\', ' + i + ')">'
    +   '<div class="article-meta-line">' + escapeHtml(zoneName(a.zone)) + ' · ' + escapeHtml(sourceName(a.source)) + ' · ' + escapeHtml(a.date || '未标注日期') + '</div>'
    +   '<h3>' + escapeHtml(a.title || '无标题') + '</h3>'
    +   '<div class="summary">' + summary + '</div>'
    +   tags
    + '</div>';
}

// ---------- 文章详情 ----------
function renderArticleDetail(index) {
  var a = articles[index];
  var box = document.getElementById('articleDetail');
  if (!a || !box) return;

  currentArticleZone = (a.zone === 'academic' ? 'academic' : 'fun');

  var tags = getArticleTags(a).map(function (t) {
    var cls = (t === '用户投稿') ? 'article-tag tag-sub' : 'article-tag';
    return '<span class="' + cls + '">' + escapeHtml(t) + '</span>';
  }).join('');

  var bodyHtml;
  if (window.marked && typeof window.marked.parse === 'function') {
    bodyHtml = window.marked.parse(a.content || '');
  } else if (window.markdownLite && typeof window.markdownLite.parse === 'function') {
    bodyHtml = window.markdownLite.parse(a.content || '');
  } else {
    bodyHtml = '<p>文章内容无法加载，请检查网络或脚本权限。</p>';
  }

  box.innerHTML = ''
    + '<h1>' + escapeHtml(a.title || '无标题') + '</h1>'
    + '<div class="meta">'
    +   escapeHtml(a.date || '未标注日期') + ' · ' + escapeHtml(zoneName(a.zone)) + ' · ' + escapeHtml(sourceName(a.source))
    +   (a.author ? ' · 作者：' + escapeHtml(a.author) : '')
    +   '<br>' + tags
    + '</div>'
    + '<div class="article-body">' + bodyHtml + '</div>';
}

// ---------- 投稿 ----------
function initSubmit() {
  var dateEl = document.getElementById('submitDate');
  if (dateEl && !dateEl.value) {
    var t = new Date();
    dateEl.value = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  }
  var cb = document.getElementById('agreeCheck');
  if (cb) cb.checked = false;
  var box = document.getElementById('submitResult');
  if (box) { box.textContent = ''; box.classList.remove('show'); }
  toggleSubmitActions();
}

function toggleSubmitActions() {
  var cb = document.getElementById('agreeCheck');
  var checked = !!(cb && cb.checked);
  document.getElementById('submitActions').style.display = checked ? 'flex' : 'none';
  document.getElementById('submitEmailHint').style.display = checked ? 'block' : 'none';
  if (!checked) {
    var box = document.getElementById('submitResult');
    if (box) { box.classList.remove('show'); box.textContent = ''; }
  }
}

function selectedZone() {
  var r = document.querySelector('input[name="submitZone"]:checked');
  return (r && r.value === 'academic') ? 'academic' : 'fun';
}

function generateSubmitCode() {
  var title = document.getElementById('submitTitle').value.trim();
  var date = document.getElementById('submitDate').value.trim();
  var content = document.getElementById('submitContent').value;
  var author = document.getElementById('submitAuthor').value.trim();

  if (!title) { alert('请填写文章标题'); return; }
  if (!content.trim()) { alert('文章内容不能为空'); return; }

  var zone = selectedZone();
  var box = document.getElementById('submitResult');
  box.textContent = '正在生成加密文本...';
  box.classList.add('show');

  var payload = { zone: zone, title: title, date: date, content: content, author: author, t: Date.now() };

  function finish(key) {
    try {
      var code = JZR.encrypt(payload, key);
      box.textContent = code;
      box.classList.add('show');
    } catch (e) {
      box.textContent = '生成失败：' + e.message;
      box.classList.add('show');
    }
  }

  fetch('key.txt', { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
    .then(function (k) { finish((k || '').trim() || JZR.DEFAULT_KEY); })
    .catch(function () { finish(JZR.DEFAULT_KEY); });
}

function copySubmitCode() {
  var box = document.getElementById('submitResult');
  if (!box.classList.contains('show') || box.textContent.indexOf('JZR1:') !== 0) {
    alert('请先生成有效的加密文本');
    return;
  }
  var label = selectedZone() === 'academic' ? '学术区' : '娱乐区';
  navigator.clipboard.writeText(box.textContent).then(function () {
    alert('加密文本已复制！请发送到 zirui@goodemail.de5.net，邮件标题注明「投稿-' + label + '」。');
  }).catch(function () {
    alert('复制失败，请手动选择文本复制');
  });
}

// ---------- 页脚复制 QQ 群号 ----------
function copyQQ() {
  var qq = '309210413';
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(qq).then(function () {
      alert('QQ 群号已复制：' + qq);
    }).catch(function () {
      prompt('请手动复制 QQ 群号：', qq);
    });
  } else {
    prompt('请手动复制 QQ 群号：', qq);
  }
}

// ---------- 初始化 ----------
window.addEventListener('DOMContentLoaded', function () {
  var homeNav = document.querySelector('.main-nav a[data-nav="home"]');
  if (homeNav) homeNav.classList.add('active');
  renderHomeArticles();
});
