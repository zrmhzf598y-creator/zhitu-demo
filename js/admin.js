"use strict";
const { esc, statusBadges, isExpired } = ZHITU;
let JOBS = [];
const FIELDS = [
  ["title", "招聘岗位*", "text"], ["company", "企业名称*", "text"],
  ["companyType", "企业性质", "select:央企,国企,外企,民企,事业单位"],
  ["city", "工作城市", "text"], ["location", "工作地点", "text"],
  ["education", "学历要求", "select:不限,大专,本科,硕士,博士"],
  ["major", "专业要求", "text"], ["ageRequirement", "年龄要求", "text"],
  ["experience", "工作经验", "select:不限,应届生,1年,3年及以上"],
  ["recruitType", "招聘类型", "select:校招,社招,实习"],
  ["headcount", "招聘人数", "number"], ["salaryText", "薪资待遇", "text"],
  ["publishedDate", "发布时间", "date"], ["deadline", "报名截止", "date"],
  ["announcement", "公告摘要", "textarea"], ["applyUrl", "官方报名入口", "text"],
  ["sourceName", "信息来源", "text"], ["sourceUrl", "来源链接", "text"],
  ["verification", "核验状态", "select:来源待核验,官方已核验"],
  ["lastVerifiedDate", "最后核验日期", "date"],
["recommended","推荐岗位","select:false,true"]
];
function persist() { ZHITU.saveJobsOverride(JOBS); draw(); }
function status(msg) {
  document.getElementById("statusLine").textContent =
    "当前共 " + JOBS.length + " 条" + (ZHITU.hasOverride() ? "（含本地未导出修改，导出后覆盖 data/jobs.json 发布）" : "（与 data/jobs.json 一致）") + (msg ? " · " + msg : "");
}
function draw() {
  status();
  const tb = document.getElementById("rows");
  tb.innerHTML = JOBS.map(j =>
    "<tr><td><b>" + esc(j.title) + "</b><br>" + esc(j.company) + "</td><td>" + esc(j.companyType) + "</td><td>" +
    esc(j.city) + "</td><td>" + esc(j.deadline || "—") + "</td><td>" + statusBadges(j) + "</td>" +
    '<td><button class="btn ghost small" data-edit="' + j.id + '">编辑</button> ' +
    '<button class="btn danger small" data-del="' + j.id + '">删除</button></td></tr>').join("") ||
    '<tr><td colspan="6">暂无岗位，点击“添加岗位”录入。</td></tr>';
  tb.querySelectorAll("[data-edit]").forEach(b => b.addEventListener("click", () => openEditor(JOBS.find(j => String(j.id) === b.dataset.edit))));
  tb.querySelectorAll("[data-del]").forEach(b => b.addEventListener("click", () => {
    const j = JOBS.find(x => String(x.id) === b.dataset.del);
    if (confirm("确认删除「" + (j ? j.title : "") + "」？")) { JOBS = JOBS.filter(x => String(x.id) !== b.dataset.del); persist(); }
  }));
}
function openEditor(job) {
  const isNew = !job;
  const j = job || { id: Date.now(), companyType: "民企", education: "不限", experience: "不限", recruitType: "社招", verification: "来源待核验", recommended: false };
  const ed = document.getElementById("editor");
  ed.innerHTML = '<div class="form"><h2 class="sec">' + (isNew ? "添加岗位" : "编辑岗位") + "</h2>" +
    FIELDS.map(f => {
      const v = j[f[0]] == null ? "" : String(j[f[0]]);
      let input;
      if (f[2].startsWith("select:")) {
        input = '<select data-k="' + f[0] + '">' + f[2].slice(7).split(",").map(o =>
          '<option value="' + esc(o) + '"' + (v === o ? " selected" : "") + ">" + (f[0] === "recommended" ? (o === "true" ? "是" : "否") : esc(o)) + "</option>").join("") + "</select>";
      } else if (f[2] === "textarea") input = '<textarea data-k="' + f[0] + '" rows="5">' + esc(v) + "</textarea>";
      else input = '<input type="' + f[2] + '" data-k="' + f[0] + '" value="' + esc(v) + '">';
      return '<div class="frow"><label>' + f[1] + "</label>" + input + "</div>";
    }).join("") +
    '<div class="actions"><button class="btn" id="saveJob">保存</button><button class="btn ghost" id="cancelJob">取消</button></div></div>';
  ed.scrollIntoView({ behavior: "smooth" });
  ed.querySelector("#cancelJob").addEventListener("click", () => { ed.innerHTML = ""; });
  ed.querySelector("#saveJob").addEventListener("click", () => {
    const out = { id: j.id };
    ed.querySelectorAll("[data-k]").forEach(inp => { out[inp.dataset.k] = inp.value.trim(); });
    if (!out.title || !out.company) { alert("岗位和企业名称必填。"); return; }
    if (out.verification === "官方已核验" && (!out.sourceUrl || !out.lastVerifiedDate)) {
      alert("标“官方已核验”必须填写来源链接和最后核验日期。未核实的请保持“来源待核验”。"); return;
    }
    out.headcount = out.headcount ? Number(out.headcount) : null;
    out.publishedDate = out.publishedDate || null;
    out.deadline = out.deadline || null;
    out.lastVerifiedDate = out.lastVerifiedDate || null;
    out.recommended = out.recommended === "true";
    if (isNew) JOBS.unshift(out);
    else JOBS = JOBS.map(x => String(x.id) === String(out.id) ? out : x);
    ed.innerHTML = ""; persist(); status("已保存（本地）");
  });
}
document.getElementById("addBtn").addEventListener("click", () => openEditor(null));
document.getElementById("expireBtn").addEventListener("click", () => {
  const before = JOBS.length;
  JOBS = JOBS.filter(j => !isExpired(j));
  persist(); status("已下架过期岗位 " + (before - JOBS.length) + " 条");
});
document.getElementById("exportBtn").addEventListener("click", () => {
  const payload = { version: 1, updatedAt: new Date().toISOString().slice(0, 10), jobs: JOBS };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "jobs.json"; a.click();
  URL.revokeObjectURL(a.href);
  status("已导出 jobs.json，覆盖站点 data/jobs.json 后重新发布即可");
});
document.getElementById("importFile").addEventListener("change", e => {
  const file = e.target.files[0]; if (!file) return;
  file.text().then(t => {
    const data = JSON.parse(t);
    const jobs = Array.isArray(data) ? data : data.jobs;
    if (!Array.isArray(jobs)) throw new Error("格式不正确：需要数组或 {jobs:[...]}");
    JOBS = jobs; persist(); status("已导入 " + jobs.length + " 条");
  }).catch(err => alert("导入失败：" + err.message));
});
document.getElementById("resetBtn").addEventListener("click", () => {
  if (!confirm("清除本地修改，恢复为 data/jobs.json 的版本？")) return;
  ZHITU.clearJobsOverride();
  ZHITU.loadJobs().then(jobs => { JOBS = jobs; draw(); status("已恢复"); });
});
ZHITU.loadJobs().then(jobs => { JOBS = jobs; draw(); }).catch(err => status("加载失败：" + err.message));
