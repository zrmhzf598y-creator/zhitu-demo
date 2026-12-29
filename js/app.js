"use strict";
const { esc, statusBadges, daysTo, isExpired } = ZHITU;
let JOBS = [];
const state = { view: "home", keyword: "", companyType: "", city: "", education: "", major: "", salary: "", recruitType: "", experience: "", publishedWithin: "", deadlineWithin: "", detailId: null };
const HOT_CITIES = ["北京", "上海", "广州", "深圳", "杭州", "成都", "武汉", "西安", "南京", "郑州"];

function jobCard(job, extra) {
  const d = daysTo(job.deadline);
  const dl = job.deadline ? (d < 0 ? "已于 " + job.deadline + " 截止" : "报名截止 " + job.deadline + (d === 0 ? "（今天）" : "（还剩 " + d + " 天）")) : "截止日期以官方公告为准";
  return '<article class="job" data-id="' + job.id + '"><h3>' + esc(job.title) + '</h3>' +
    '<div class="co">' + esc(job.company) + '</div>' +
    '<div class="meta"><span class="tag">' + esc(job.companyType) + '</span><span class="tag">' + esc(job.city || "城市见公告") + '</span>' +
    '<span class="tag">' + esc(job.education || "不限") + '</span><span class="tag">' + esc(job.recruitType || "") + '</span>' +
    (job.salaryText ? '<span class="tag">' + esc(job.salaryText) + '</span>' : "") + statusBadges(job) + '</div>' +
    '<div class="deadline">' + esc(dl) + '</div>' + (extra || "") + '</article>';
}
function bindCards(root) {
  root.querySelectorAll(".job").forEach(el => el.addEventListener("click", () => { location.hash = "#/job/" + el.dataset.id; }));
}
function sorted(jobs) {
  return jobs.slice().sort((a, b) => String(b.publishedDate || "").localeCompare(String(a.publishedDate || "")));
}

function renderHome(el) {
  const active = JOBS.filter(j => !isExpired(j));
  const latest = sorted(active).slice(0, 6);
  const rec = active.filter(j => j.recommended).slice(0, 6);
  const entries = [
    ["央企国企", "中央企业与地方国企", "央企"], ["外企招聘", "外资与合资企业", "外企"],
    ["事业单位", "机关事业单位公开招聘", "事业单位"], ["民营企业", "民企与上市公司", "民企"]
  ];
  el.innerHTML =
    '<section><div class="grid">' + entries.map(e =>
      '<button class="entry" data-type="' + e[2] + '">' + e[0] + '<span>' + e[1] + '</span></button>').join("") + '</div></section>' +
    '<section><h2 class="sec">应届生专区 <a href="#/hall" data-fresh="1">查看全部 ›</a></h2>' +
    (active.filter(j => j.experience === "应届生" || j.recruitType === "校招").slice(0, 3).map(j => jobCard(j)).join("") || '<div class="empty">暂无应届生岗位</div>') + '</section>' +
    '<section><h2 class="sec">热门城市</h2><div class="chips">' + HOT_CITIES.map(c =>
      '<button class="chip" data-city="' + c + '">' + c + '</button>').join("") + '</div></section>' +
    '<section><h2 class="sec">推荐岗位</h2>' + (rec.map(j => jobCard(j)).join("") || '<div class="empty">暂无推荐岗位</div>') + '</section>' +
    '<section><h2 class="sec">最新招聘 <a href="#/hall">招聘大厅 ›</a></h2>' + (latest.map(j => jobCard(j)).join("") || '<div class="empty">暂无招聘信息</div>') + '</section>';
  el.querySelectorAll(".entry").forEach(b => b.addEventListener("click", () => { resetFilters(); state.companyType = b.dataset.type === "央企" ? "" : b.dataset.type; state.keyword = b.dataset.type === "央企" ? "" : ""; if (b.dataset.type === "央企") state.companyType = "央企"; location.hash = "#/hall"; render(); }));
  el.querySelectorAll("[data-city]").forEach(b => b.addEventListener("click", () => { resetFilters(); state.city = b.dataset.city; location.hash = "#/hall"; render(); }));
  const fresh = el.querySelector("[data-fresh]");
  if (fresh) fresh.addEventListener("click", () => { resetFilters(); state.experience = "应届生"; });
  bindCards(el);
}

function resetFilters() {
  Object.assign(state, { keyword: "", companyType: "", city: "", education: "", major: "", salary: "", recruitType: "", experience: "", publishedWithin: "", deadlineWithin: "" });
}
function applyFilters() {
  return sorted(JOBS).filter(j => {
    if (state.keyword) {
      const hay = [j.title, j.company, j.city, j.location, j.major, j.companyType].join(" ");
      if (!hay.includes(state.keyword)) return false;
    }
    if (state.companyType) {
      if (state.companyType === "央企" || state.companyType === "国企") { if (j.companyType !== state.companyType) return false; }
      else if (j.companyType !== state.companyType) return false;
    }
    if (state.city && !(j.city === state.city || (j.location || "").includes(state.city))) return false;
    if (state.education && (ZHITU.EDU_RANK[j.education] ?? 0) > (ZHITU.EDU_RANK[state.education] ?? 0)) return false;
    if (state.major && !(j.major || "").includes(state.major)) return false;
    if (state.salary && !(j.salaryText || "").includes(state.salary)) return false;
    if (state.recruitType && j.recruitType !== state.recruitType) return false;
    if (state.experience && j.experience !== state.experience) return false;
    if (state.publishedWithin) { const d = daysTo(j.publishedDate); if (d === null || d < -Number(state.publishedWithin)) return false; }
    if (state.deadlineWithin) { const d = daysTo(j.deadline); if (d === null || d < 0 || d > Number(state.deadlineWithin)) return false; }
    return true;
  });
}
function sel(name, label, options, val) {
  return '<div class="frow"><label>' + label + '</label><select data-f="' + name + '">' +
    options.map(o => '<option value="' + esc(o[0]) + '"' + (String(val) === String(o[0]) ? " selected" : "") + '>' + esc(o[1]) + '</option>').join("") + '</select></div>';
}
function renderHall(el) {
  const cities = Array.from(new Set(JOBS.map(j => j.city).filter(Boolean))).sort();
  el.innerHTML = '<div class="filters">' +
    '<div class="frow"><label>关键词</label><input type="text" data-f="keyword" placeholder="岗位 / 企业 / 专业" value="' + esc(state.keyword) + '" style="flex:1"></div>' +
    sel("companyType", "企业性质", [["", "全部"], ["央企", "央企"], ["国企", "国企"], ["外企", "外企"], ["民企", "民企"], ["事业单位", "事业单位"]], state.companyType) +
    sel("city", "工作城市", [["", "全国"]].concat(cities.map(c => [c, c])), state.city) +
    sel("education", "我的学历", [["", "不限"], ["大专", "大专"], ["本科", "本科"], ["硕士", "硕士"], ["博士", "博士"]], state.education) +
    '<div class="frow"><label>专业</label><input type="text" data-f="major" placeholder="如：计算机（留空不限）" value="' + esc(state.major) + '" style="flex:1"></div>' +
    '<div class="frow"><label>薪资</label><input type="text" data-f="salary" placeholder="关键词，如 8000（留空不限）" value="' + esc(state.salary) + '" style="flex:1"></div>' +
    sel("recruitType", "招聘类型", [["", "全部"], ["校招", "校招"], ["社招", "社招"], ["实习", "实习"]], state.recruitType) +
    sel("experience", "工作经验", [["", "不限"], ["应届生", "应届生"], ["1年", "1年"], ["3年及以上", "3年及以上"]], state.experience) +
    sel("publishedWithin", "发布时间", [["", "不限"], ["7", "近7天"], ["30", "近30天"], ["90", "近90天"]], state.publishedWithin) +
    sel("deadlineWithin", "报名截止", [["", "不限"], ["7", "7天内截止"], ["30", "30天内截止"]], state.deadlineWithin) +
    '<button class="btn ghost small" id="clearF">清空筛选</button></div><div id="hallList"></div>';
  const list = el.querySelector("#hallList");
  function draw() {
    const r = applyFilters();
    list.innerHTML = '<p class="note" style="margin:0 0 10px">共 ' + r.length + ' 条</p>' +
      (r.map(j => jobCard(j)).join("") || '<div class="empty">没有符合条件的岗位，换个筛选试试。</div>');
    bindCards(list);
  }
  el.querySelectorAll("[data-f]").forEach(inp => inp.addEventListener("input", () => { state[inp.dataset.f] = inp.value.trim(); draw(); }));
  el.querySelector("#clearF").addEventListener("click", () => { resetFilters(); renderHall(el); });
  draw();
}

function renderDetail(el, id) {
  const job = JOBS.find(j => String(j.id) === String(id));
  if (!job) { el.innerHTML = '<div class="empty">岗位不存在或已下架。<br><a href="#/hall">返回招聘大厅</a></div>'; return; }
  ZHITU.pushHistory(job.id);
  const fav = ZHITU.getFavs().includes(job.id);
  const rows = [
    ["企业名称", job.company], ["企业性质", job.companyType], ["招聘岗位", job.title],
    ["招聘人数", job.headcount ? job.headcount + " 人" : "见官方公告"], ["学历要求", job.education || "不限"],
    ["专业要求", job.major || "见官方公告"], ["年龄要求", job.ageRequirement || "见官方公告"],
    ["工作经验", job.experience || "不限"], ["招聘类型", job.recruitType || ""],
    ["工作地点", job.location || job.city || "见官方公告"], ["薪资待遇", job.salaryText || "见官方公告"],
    ["发布时间", job.publishedDate || "见官方公告"], ["报名截止", job.deadline || "见官方公告"],
    ["信息来源", job.sourceName || ""], ["最后核验", job.lastVerifiedDate || "尚未核验"]
  ];
  el.innerHTML = '<div class="detail"><h1>' + esc(job.title) + '</h1><div class="meta">' + statusBadges(job) + '</div>' +
    '<dl class="kv">' + rows.map(r => "<dt>" + r[0] + "</dt><dd>" + esc(r[1]) + "</dd>").join("") + '</dl>' +
    '<h2 class="sec">官方招聘公告（摘要）</h2><div class="ann">' + esc(job.announcement || "详见官方公告。") + '</div>' +
    '<div class="actions">' +
    (job.applyUrl ? '<a class="btn" href="' + esc(job.applyUrl) + '" target="_blank" rel="noopener">官方报名入口</a>' : "") +
    (job.sourceUrl ? '<a class="btn ghost" href="' + esc(job.sourceUrl) + '" target="_blank" rel="noopener">查看信息来源</a>' : "") +
    '<button class="btn ghost" id="favBtn">' + (fav ? "已收藏 ★" : "收藏岗位 ☆") + '</button></div>' +
    '<p class="note">提示：报名请认准官方入口，不要向任何人缴纳报名费、培训费。标注“来源待核验”的信息请以官方公告为准。</p></div>';
  el.querySelector("#favBtn").addEventListener("click", e => {
    const on = ZHITU.toggleFav(job.id);
    e.target.textContent = on ? "已收藏 ★" : "收藏岗位 ☆";
  });
}

function renderFavs(el) {
  const favs = ZHITU.getFavs();
  const list = JOBS.filter(j => favs.includes(j.id));
  el.innerHTML = '<section><h2 class="sec">我的收藏</h2>' +
    (list.map(j => jobCard(j)).join("") || '<div class="empty">还没有收藏岗位。<br>在岗位详情页点“收藏岗位”即可保存到本机。</div>') + '</section>';
  bindCards(el);
}

function renderProfile(el) {
  const p = ZHITU.getProfile();
  const hist = ZHITU.getHistory().map(id => JOBS.find(j => j.id === id)).filter(Boolean);
  el.innerHTML = '<div class="form"><h2 class="sec">个人求职档案（保存在本机）</h2>' +
    sel("education", "学历", [["", "请选择"], ["大专", "大专"], ["本科", "本科"], ["硕士", "硕士"], ["博士", "博士"]], p.education || "") +
    '<div class="frow"><label>专业</label><input type="text" data-p="major" value="' + esc(p.major || "") + '" placeholder="如：民航空中安全保卫"></div>' +
    '<div class="frow"><label>意向城市</label><input type="text" data-p="city" value="' + esc(p.city || "") + '" placeholder="如：郑州"></div>' +
    sel("companyType", "意向企业", [["", "不限"], ["央企", "央企"], ["国企", "国企"], ["外企", "外企"], ["民企", "民企"], ["事业单位", "事业单位"]], p.companyType || "") +
    sel("isFresh", "应届生", [["", "请选择"], ["yes", "是应届生"], ["no", "不是"]], p.isFresh || "") +
    '<button class="btn" id="saveP">保存并智能匹配</button>' +
    '<p class="note">匹配逻辑：先按硬性条件过滤（已截止排除、学历须达到岗位要求），再按意向城市、企业性质、专业关键词、应届生身份和核验状态打分排序。档案只存在你的浏览器里，不上传服务器。</p></div>' +
    '<section><h2 class="sec">为你匹配</h2><div id="matchList"></div></section>' +
    '<section><h2 class="sec">浏览记录</h2>' + (hist.map(j => jobCard(j)).join("") || '<div class="empty">暂无浏览记录</div>') + '</section>';
  el.querySelectorAll("select[data-f]").forEach(s => { s.dataset.p = s.dataset.f; s.removeAttribute("data-f"); });
  function drawMatch() {
    const prof = ZHITU.getProfile();
    const scored = JOBS.map(j => ({ j, m: ZHITU.matchJob(j, prof) })).filter(x => x.m.score >= 0)
      .sort((a, b) => b.m.score - a.m.score).slice(0, 10);
    const box = el.querySelector("#matchList");
    box.innerHTML = scored.map(x => jobCard(x.j, '<div class="match">匹配分 ' + x.m.score + ' · ' + esc(x.m.reasons.join("、") || "基础符合") + '</div>')).join("") ||
      '<div class="empty">暂无匹配岗位，先完善档案或放宽意向。</div>';
    bindCards(box);
  }
  el.querySelector("#saveP").addEventListener("click", () => {
    const prof = {};
    el.querySelectorAll("[data-p]").forEach(inp => { prof[inp.dataset.p] = inp.value.trim(); });
    ZHITU.saveProfile(prof); drawMatch();
  });
  drawMatch(); bindCards(el);
}

function render() {
  const hash = location.hash || "#/home";
  const main = document.getElementById("main");
  document.querySelectorAll("nav.tabbar button").forEach(b => b.classList.toggle("on", hash.startsWith(b.dataset.route)));
  window.scrollTo(0, 0);
  if (hash.startsWith("#/job/")) renderDetail(main, decodeURIComponent(hash.slice(6)));
  else if (hash.startsWith("#/hall")) renderHall(main);
  else if (hash.startsWith("#/fav")) renderFavs(main);
  else if (hash.startsWith("#/me")) renderProfile(main);
  else renderHome(main);
}

document.getElementById("searchBtn").addEventListener("click", () => {
  resetFilters(); state.keyword = document.getElementById("searchInput").value.trim();
  location.hash = "#/hall"; render();
});
document.getElementById("searchInput").addEventListener("keydown", e => { if (e.key === "Enter") document.getElementById("searchBtn").click(); });
document.querySelectorAll("nav.tabbar button").forEach(b => b.addEventListener("click", () => { location.hash = b.dataset.route; }));
window.addEventListener("hashchange", render);

ZHITU.loadJobs().then(jobs => { JOBS = jobs; render(); }).catch(err => {
  document.getElementById("main").innerHTML = '<div class="empty">数据加载失败：' + esc(err.message) + '<br>请确认 data/jobs.json 存在，或通过本地服务器打开（不要直接双击 html 文件）。</div>';
});
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
