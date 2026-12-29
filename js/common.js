"use strict";
/* 职途 ZHITU 公共逻辑：数据加载、状态标识、本地存储 */
const ZHITU = (() => {
  const LS_JOBS = "zhitu_jobs_override";
  const LS_FAV = "zhitu_favorites";
  const LS_PROFILE = "zhitu_profile";
  const LS_HISTORY = "zhitu_history";
  const EDU_RANK = { "不限": 0, "大专": 1, "本科": 2, "硕士": 3, "博士": 4 };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function today() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function parseDate(s) { if (!s) return null; const p = String(s).split("-").map(Number); if (p.length !== 3 || p.some(isNaN)) return null; return new Date(p[0], p[1] - 1, p[2]); }
  function daysTo(s) { const d = parseDate(s); if (!d) return null; return Math.round((d - today()) / 86400000); }

  /* 状态标识：已截止 > 即将截止(≤7天) 与核验状态并列展示 */
  function statusBadges(job) {
    const out = [];
    const d = daysTo(job.deadline);
    if (d !== null && d < 0) out.push('<span class="badge b-closed">已截止</span>');
    else if (d !== null && d <= 7) out.push('<span class="badge b-soon">即将截止</span>');
    if (job.verification === "官方已核验") out.push('<span class="badge b-verified">官方已核验</span>');
    else out.push('<span class="badge b-pending">来源待核验</span>');
    return out.join(" ");
  }
  function isExpired(job) { const d = daysTo(job.deadline); return d !== null && d < 0; }

  async function loadJobs() {
    try {
      const raw = localStorage.getItem(LS_JOBS);
      if (raw) { const j = JSON.parse(raw); if (Array.isArray(j)) return j; if (j && Array.isArray(j.jobs)) return j.jobs; }
    } catch (e) { /* 本地覆盖损坏时回退到数据文件 */ }
    const res = await fetch("data/jobs.json", { cache: "no-cache" });
    if (!res.ok) throw new Error("数据文件加载失败：" + res.status);
    const data = await res.json();
    return Array.isArray(data) ? data : (data.jobs || []);
  }
  function saveJobsOverride(jobs) { localStorage.setItem(LS_JOBS, JSON.stringify(jobs)); }
  function clearJobsOverride() { localStorage.removeItem(LS_JOBS); }
  function hasOverride() { return !!localStorage.getItem(LS_JOBS); }

  function getFavs() { try { return JSON.parse(localStorage.getItem(LS_FAV) || "[]"); } catch (e) { return []; } }
  function toggleFav(id) {
    const f = getFavs(); const i = f.indexOf(id);
    if (i >= 0) f.splice(i, 1); else f.push(id);
    localStorage.setItem(LS_FAV, JSON.stringify(f));
    return f.includes(id);
  }
  function getProfile() { try { return JSON.parse(localStorage.getItem(LS_PROFILE) || "{}"); } catch (e) { return {}; } }
  function saveProfile(p) { localStorage.setItem(LS_PROFILE, JSON.stringify(p)); }
  function pushHistory(id) {
    let h = []; try { h = JSON.parse(localStorage.getItem(LS_HISTORY) || "[]"); } catch (e) { h = []; }
    h = [id].concat(h.filter(x => x !== id)).slice(0, 50);
    localStorage.setItem(LS_HISTORY, JSON.stringify(h));
  }
  function getHistory() { try { return JSON.parse(localStorage.getItem(LS_HISTORY) || "[]"); } catch (e) { return []; } }

  /* 智能匹配（硬性条件优先）：
     1) 已截止直接排除；2) 学历：用户学历等级须 >= 岗位要求（岗位“不限”视为通过）；
     3) 经验：岗位要求应届生而用户非应届、或岗位要求年限而用户为应届，降权说明；
     4) 意向城市/企业性质/专业关键词命中加分。返回 {score, reasons[]}，score<0 表示硬性不符。 */
  function matchJob(job, profile) {
    const reasons = [];
    if (isExpired(job)) return { score: -1, reasons: ["已截止"] };
    let score = 0;
    const need = EDU_RANK[job.education] ?? 0;
    const have = EDU_RANK[profile.education] ?? 0;
    if (profile.education) {
      if (have < need) return { score: -1, reasons: ["学历不符：岗位要求" + job.education + "及以上"] };
      reasons.push("学历符合"); score += 30;
    }
    if (profile.city && job.city && (job.city.includes(profile.city) || (job.location || "").includes(profile.city))) { reasons.push("意向城市命中"); score += 25; }
    if (profile.companyType && job.companyType === profile.companyType) { reasons.push("意向企业性质命中"); score += 20; }
    if (profile.major && job.major && job.major.includes(profile.major)) { reasons.push("专业关键词命中"); score += 25; }
    if (job.experience === "应届生" && profile.isFresh === "yes") { reasons.push("应届生岗位匹配"); score += 10; }
    if (job.verification === "官方已核验") { reasons.push("官方已核验"); score += 5; }
    return { score, reasons };
  }

  return { esc, daysTo, statusBadges, isExpired, loadJobs, saveJobsOverride, clearJobsOverride, hasOverride, getFavs, toggleFav, getProfile, saveProfile, pushHistory, getHistory, matchJob, EDU_RANK };
})();
