"use strict";
/* Resume Builder — live preview, 4 templates, completeness checklist,
   ATS text copy, JSON import/export, print-to-PDF. localStorage only. */

var STORAGE_KEY = "resume-builder-v1";
var THEME_KEY = "resume-builder-theme";

var ACCENTS = [
  { name: "Red pencil", value: "#b3402a" },
  { name: "Deep teal", value: "#14655a" },
  { name: "Ink navy", value: "#274268" },
  { name: "Olive", value: "#5c6647" },
  { name: "Mustard", value: "#a8741a" },
  { name: "Plum", value: "#6d3355" },
  { name: "Charcoal", value: "#2b2b2b" }
];
var SKILL_SUGGESTIONS = ["JavaScript", "HTML & CSS", "React", "Node.js", "Git & GitHub",
  "Python", "SQL", "Figma", "REST APIs", "Excel", "Communication", "Problem solving"];
var VERBS = ["Built", "Shipped", "Led", "Cut", "Grew", "Automated", "Designed",
  "Launched", "Improved", "Saved", "Mentored", "Delivered"];
var SUMMARY_STARTERS = [
  "Frontend developer with {X} years of experience building fast, mobile-first web apps. I care about clean interfaces, honest performance numbers, and shipping on time. Currently looking for a role where I can own features end to end.",
  "Detail-oriented professional with experience in {your field}. Known for turning messy problems into simple systems and for finishing what I start. Seeking a team where quality and speed both matter.",
  "Recent graduate with hands-on project experience in {your field}. Built and deployed {N} live projects, comfortable learning new tools quickly, and eager to contribute from week one."
];

function uid() { return "id" + Math.random().toString(36).slice(2, 9); }
function blankExperience() {
  return { id: uid(), role: "", org: "", location: "", start: "", end: "", current: false, bullets: "" };
}
function blankProject() {
  return { id: uid(), name: "", link: "", tech: "", desc: "" };
}
function blankEducation() {
  return { id: uid(), degree: "", school: "", location: "", start: "", end: "", note: "" };
}
function blankState() {
  return {
    basics: { name: "", title: "", email: "", phone: "", location: "", website: "", summary: "" },
    experience: [blankExperience()],
    projects: [blankProject()],
    education: [blankEducation()],
    skills: [],
    extras: { languages: "", certifications: "" },
    settings: {
      template: "classic", accent: "#b3402a", density: "comfortable",
      show: { experience: true, projects: true, education: true, skills: true }
    },
    isSample: false
  };
}
function sampleState() {
  var s = blankState();
  s.isSample = true;
  s.basics = {
    name: "Aarav Sharma",
    title: "Frontend Developer",
    email: "aarav.sharma@example.com",
    phone: "+91 90000 00000",
    location: "Pune, India",
    website: "github.com/aaravsharma",
    summary: "Frontend developer with 3 years of experience building fast, mobile-first web apps used by 40,000+ monthly visitors. I care about clean interfaces, honest performance numbers, and shipping on time. Looking for a product team where I can own features end to end."
  };
  s.experience = [
    { id: uid(), role: "Frontend Developer", org: "Brightcart", location: "Pune", start: "Jan 2024", end: "", current: true,
      bullets: "Cut checkout page load time 42% by lazy-loading images and trimming unused CSS\nBuilt a reusable component library used across 6 product surfaces\nShipped a mobile-first redesign that lifted conversion 18% in one quarter" },
    { id: uid(), role: "Web Development Intern", org: "Studio North", location: "Remote", start: "Jun 2023", end: "Dec 2023", current: false,
      bullets: "Delivered 9 client landing pages with HTML, CSS and vanilla JavaScript\nAutomated image compression, saving the team ~3 hours a week" }
  ];
  s.projects = [
    { id: uid(), name: "Expense Tracker", link: "github.com/aaravsharma/expense-tracker", tech: "JavaScript · localStorage · Chart-free CSS bars",
      desc: "Mobile-first money tracker with category breakdowns, search and dark mode. 300+ stars on GitHub." },
    { id: uid(), name: "Pomodoro Focus Timer", link: "github.com/aaravsharma/pomodoro-timer", tech: "JavaScript · WebAudio · Notifications API",
      desc: "Focus timer with task estimates, daily goals and a weekly chart. Works fully offline." }
  ];
  s.education = [
    { id: uid(), degree: "B.Tech, Computer Science", school: "Savitribai Phule Pune University", location: "Pune", start: "2019", end: "2023", note: "CGPA 8.7 · Final-year project: real-time bus tracking for campus routes" }
  ];
  s.skills = ["JavaScript", "HTML & CSS", "React", "Git & GitHub", "REST APIs", "Figma", "Responsive design", "Web performance"];
  s.extras = { languages: "English, Hindi, Marathi", certifications: "Meta Front-End Developer Certificate (2024)" };
  return s;
}

/* ---------- state load/save ---------- */
var state;
try {
  var raw = localStorage.getItem(STORAGE_KEY);
  state = raw ? normalise(JSON.parse(raw)) : sampleState();
} catch (e) { state = sampleState(); }

function normalise(s) {
  var base = blankState();
  if (!s || typeof s !== "object") return base;
  base.basics = Object.assign(base.basics, s.basics || {});
  base.extras = Object.assign(base.extras, s.extras || {});
  ["experience", "projects", "education"].forEach(function (k) {
    if (Array.isArray(s[k])) base[k] = s[k].map(function (item) {
      var blank = k === "experience" ? blankExperience() : k === "projects" ? blankProject() : blankEducation();
      return Object.assign(blank, item || {});
    });
  });
  if (Array.isArray(s.skills)) base.skills = s.skills.filter(function (x) { return typeof x === "string"; });
  if (s.settings) {
    base.settings.template = s.settings.template || base.settings.template;
    base.settings.accent = s.settings.accent || base.settings.accent;
    base.settings.density = s.settings.density || base.settings.density;
    base.settings.show = Object.assign(base.settings.show, s.settings.show || {});
  }
  base.isSample = !!s.isSample;
  return base;
}

var savedTimer = null;
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* storage full/blocked */ }
  var note = document.getElementById("savedNote");
  note.textContent = "✓ Saved just now";
  note.classList.add("show");
  clearTimeout(savedTimer);
  savedTimer = setTimeout(function () { note.classList.remove("show"); }, 2200);
}

/* ---------- helpers ---------- */
function $(sel, root) { return (root || document).querySelector(sel); }
function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
function esc(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function lines(str) {
  return String(str || "").split("\n").map(function (l) { return l.replace(/^[•\-*]\s*/, "").trim(); })
    .filter(Boolean);
}
var toastTimer = null;
function toast(msg) {
  var t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2800);
}
function copyText(text, doneMsg) {
  function fallback() {
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); toast(doneMsg); }
    catch (e) { toast("Copy failed — select and copy manually."); }
    document.body.removeChild(ta);
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () { toast(doneMsg); }, fallback);
  } else fallback();
}

/* ---------- editor rendering ---------- */
function field(label, bind, value, attrs) {
  return '<label class="field"><span>' + label + '</span><input type="text" data-bind="' + bind +
    '" value="' + esc(value) + '" ' + (attrs || "") + "></label>";
}
function entryTools(kind, idx, total) {
  return '<div class="entry-tools">' +
    '<button class="mini-btn" type="button" data-move="-1" data-kind="' + kind + '" data-idx="' + idx + '" ' + (idx === 0 ? "disabled" : "") + ' aria-label="Move up" title="Move up">↑</button>' +
    '<button class="mini-btn" type="button" data-move="1" data-kind="' + kind + '" data-idx="' + idx + '" ' + (idx === total - 1 ? "disabled" : "") + ' aria-label="Move down" title="Move down">↓</button>' +
    '<button class="mini-btn" type="button" data-duplicate="' + kind + '" data-idx="' + idx + '" aria-label="Duplicate" title="Duplicate">⧉</button>' +
    '<button class="mini-btn" type="button" data-remove="' + kind + '" data-idx="' + idx + '" aria-label="Delete" title="Delete">🗑</button>' +
    "</div>";
}
function renderExperience() {
  var wrap = document.getElementById("experienceList");
  if (!state.experience.length) {
    wrap.innerHTML = '<div class="empty-note">No roles yet. Internships, freelance, volunteering — it all counts.</div>';
    return;
  }
  wrap.innerHTML = state.experience.map(function (job, i) {
    var p = "experience." + i + ".";
    return '<div class="entry">' +
      '<div class="entry-head"><b>' + esc(job.role || job.org || ("Role " + (i + 1))) + "</b>" +
      entryTools("experience", i, state.experience.length) + "</div>" +
      '<div class="grid2">' +
        field("Job title", p + "role", job.role, 'placeholder="Frontend Developer"') +
        field("Company", p + "org", job.org, 'placeholder="Company name"') +
        field("Location", p + "location", job.location, 'placeholder="City / Remote"') +
        field("Start", p + "start", job.start, 'placeholder="Jan 2024"') +
      "</div>" +
      '<label class="current-row"><input type="checkbox" data-bind="' + p + 'current" ' + (job.current ? "checked" : "") + "> I currently work here</label>" +
      (job.current ? "" : field("End", p + "end", job.end, 'placeholder="Dec 2024"')) +
      '<label class="field"><span>Achievements <small>(one per line)</small></span>' +
      '<textarea rows="4" data-bind="' + p + 'bullets" placeholder="Cut page load time 42% by…&#10;Built…&#10;Shipped…">' +
      esc(job.bullets) + "</textarea></label>" +
      "</div>";
  }).join("");
}
function renderProjects() {
  var wrap = document.getElementById("projectsList");
  if (!state.projects.length) {
    wrap.innerHTML = '<div class="empty-note">No projects yet. One live link beats ten unfinished repos.</div>';
    return;
  }
  wrap.innerHTML = state.projects.map(function (proj, i) {
    var p = "projects." + i + ".";
    return '<div class="entry">' +
      '<div class="entry-head"><b>' + esc(proj.name || ("Project " + (i + 1))) + "</b>" +
      entryTools("projects", i, state.projects.length) + "</div>" +
      '<div class="grid2">' +
        field("Project name", p + "name", proj.name, 'placeholder="Expense Tracker"') +
        field("Link", p + "link", proj.link, 'placeholder="github.com/you/project"') +
      "</div>" +
      field("Tech used", p + "tech", proj.tech, 'placeholder="JavaScript · localStorage"') +
      '<label class="field"><span>What it does</span>' +
      '<textarea rows="2" data-bind="' + p + 'desc" placeholder="One or two lines. What problem, for whom, any numbers?">' +
      esc(proj.desc) + "</textarea></label>" +
      "</div>";
  }).join("");
}
function renderEducation() {
  var wrap = document.getElementById("educationList");
  if (!state.education.length) {
    wrap.innerHTML = '<div class="empty-note">No education added yet.</div>';
    return;
  }
  wrap.innerHTML = state.education.map(function (edu, i) {
    var p = "education." + i + ".";
    return '<div class="entry">' +
      '<div class="entry-head"><b>' + esc(edu.degree || edu.school || ("Education " + (i + 1))) + "</b>" +
      entryTools("education", i, state.education.length) + "</div>" +
      '<div class="grid2">' +
        field("Degree / course", p + "degree", edu.degree, 'placeholder="B.Tech, Computer Science"') +
        field("School / university", p + "school", edu.school, 'placeholder="University name"') +
        field("Start year", p + "start", edu.start, 'placeholder="2019"') +
        field("End year", p + "end", edu.end, 'placeholder="2023"') +
      "</div>" +
      field("Note <small>(optional)</small>", p + "note", edu.note, 'placeholder="CGPA, honours, relevant coursework…"') +
      "</div>";
  }).join("");
}
function renderSkills() {
  document.getElementById("skillTags").innerHTML = state.skills.map(function (skill, i) {
    return '<span class="tag">' + esc(skill) +
      '<button type="button" data-skill-remove="' + i + '" aria-label="Remove ' + esc(skill) + '">✕</button></span>';
  }).join("") || '<span class="hint" style="margin:0">No skills yet — add the ones you can defend in an interview.</span>';
  document.getElementById("skillSuggestions").innerHTML = SKILL_SUGGESTIONS.map(function (s) {
    var used = state.skills.some(function (x) { return x.toLowerCase() === s.toLowerCase(); });
    return '<button type="button" class="sug' + (used ? " used" : "") + '" data-skill-add="' + esc(s) + '">+ ' + esc(s) + "</button>";
  }).join("");
}
function syncBasicsInputs() {
  $all("[data-bind]").forEach(function (input) {
    var path = input.getAttribute("data-bind");
    if (path.indexOf("basics.") === 0 || path.indexOf("extras.") === 0) {
      var parts = path.split(".");
      input.value = state[parts[0]][parts[1]] || "";
    }
  });
  $all("[data-show]").forEach(function (box) {
    box.checked = !!state.settings.show[box.getAttribute("data-show")];
  });
}
function renderEditor() {
  syncBasicsInputs();
  renderExperience();
  renderProjects();
  renderEducation();
  renderSkills();
  document.getElementById("sampleBanner").hidden = !state.isSample;
}

/* ---------- preview rendering ---------- */
function dateRange(item) {
  var end = item.current ? "Present" : (item.end || "");
  if (item.start && end) return item.start + " – " + end;
  return item.start || end || "";
}
function renderPreview() {
  var b = state.basics, show = state.settings.show;
  var contact = [
    b.email && "✉ " + b.email,
    b.phone && "☎ " + b.phone,
    b.location && "⌖ " + b.location,
    b.website && "↗ " + b.website
  ].filter(Boolean);

  var html = '<div class="r-head">' +
    "<h1>" + (b.name ? esc(b.name) : '<span class="placeholder">Your Name</span>') + "</h1>" +
    (b.title ? '<p class="r-title">' + esc(b.title) + "</p>" : "") +
    (contact.length ? '<p class="r-contact">' + contact.map(function (c) {
      return "<span>" + esc(c) + "</span>";
    }).join("") + "</p>" : "") +
    "</div>";

  if (b.summary.trim()) {
    html += '<section><h2>Summary</h2><p class="r-summary">' + esc(b.summary.trim()) + "</p></section>";
  }

  var jobs = state.experience.filter(function (j) { return j.role || j.org; });
  if (show.experience && jobs.length) {
    html += "<section><h2>Experience</h2>" + jobs.map(function (job) {
      var bullets = lines(job.bullets);
      return '<div class="r-item"><div class="r-item-head"><div>' +
        '<span class="r-role">' + esc(job.role || "Role") + "</span>" +
        (job.org ? ' <span class="r-org">· ' + esc(job.org) + "</span>" : "") +
        (job.location ? ' <span class="r-org">· ' + esc(job.location) + "</span>" : "") +
        '</div><span class="r-dates">' + esc(dateRange(job)) + "</span></div>" +
        (bullets.length ? '<ul class="r-bullets">' + bullets.map(function (l) {
          return "<li>" + esc(l) + "</li>";
        }).join("") + "</ul>" : "") +
        "</div>";
    }).join("") + "</section>";
  }

  var projs = state.projects.filter(function (p) { return p.name; });
  if (show.projects && projs.length) {
    html += "<section><h2>Projects</h2>" + projs.map(function (proj) {
      return '<div class="r-item"><div class="r-item-head"><div>' +
        '<span class="r-role">' + esc(proj.name) + "</span>" +
        (proj.tech ? ' <span class="r-org">· ' + esc(proj.tech) + "</span>" : "") +
        "</div></div>" +
        (proj.desc ? '<p class="r-desc">' + esc(proj.desc) + "</p>" : "") +
        (proj.link ? '<p class="r-link">' + esc(proj.link) + "</p>" : "") +
        "</div>";
    }).join("") + "</section>";
  }

  var edus = state.education.filter(function (e) { return e.degree || e.school; });
  if (show.education && edus.length) {
    html += "<section><h2>Education</h2>" + edus.map(function (edu) {
      return '<div class="r-item"><div class="r-item-head"><div>' +
        '<span class="r-role">' + esc(edu.degree || edu.school) + "</span>" +
        (edu.degree && edu.school ? ' <span class="r-org">· ' + esc(edu.school) + "</span>" : "") +
        '</div><span class="r-dates">' + esc(dateRange(edu)) + "</span></div>" +
        (edu.note ? '<p class="r-desc">' + esc(edu.note) + "</p>" : "") +
        "</div>";
    }).join("") + "</section>";
  }

  if (show.skills && (state.skills.length || state.extras.languages || state.extras.certifications)) {
    html += "<section><h2>Skills</h2>";
    if (state.skills.length) {
      html += '<div class="r-skills">' + state.skills.map(function (s) {
        return "<span>" + esc(s) + "</span>";
      }).join("") + "</div>";
    }
    if (state.extras.languages.trim()) {
      html += '<p class="r-extra"><b>Languages:</b> ' + esc(state.extras.languages.trim()) + "</p>";
    }
    if (state.extras.certifications.trim()) {
      html += '<p class="r-extra"><b>Certifications:</b> ' + esc(state.extras.certifications.trim()) + "</p>";
    }
    html += "</section>";
  }

  var sheet = document.getElementById("sheet");
  sheet.className = "sheet tpl-" + state.settings.template +
    (state.settings.density === "compact" ? " density-compact" : "");
  sheet.style.setProperty("--accent", state.settings.accent);
  sheet.innerHTML = html;

  /* rough page-fit note: A4 at this scale ≈ 1050px of sheet height */
  var note = document.getElementById("pageNote");
  var h = sheet.scrollHeight;
  if (h > 1500) {
    note.textContent = "⚠ Looks like 2+ pages — trim or use Compact";
    note.classList.add("warn");
  } else if (h > 1080) {
    note.textContent = "Slightly over one page";
    note.classList.add("warn");
  } else {
    note.textContent = "Fits one page ✓";
    note.classList.remove("warn");
  }
}

/* ---------- completeness ---------- */
function completeness() {
  var b = state.basics;
  var jobs = state.experience.filter(function (j) { return j.role && j.org; });
  var bulletCount = state.experience.reduce(function (n, j) { return n + lines(j.bullets).length; }, 0);
  var hasNumbers = state.experience.some(function (j) { return /\d/.test(j.bullets); });
  var checks = [
    { label: "Your name", done: !!b.name.trim(), tip: "Start with your name — top of the page, impossible to miss." },
    { label: "Target job title", done: !!b.title.trim(), tip: "Add the job title you want. Recruiters scan for it first." },
    { label: "Email address", done: /.+@.+\..+/.test(b.email), tip: "A working email — double-check the spelling." },
    { label: "Phone or location", done: !!(b.phone.trim() || b.location.trim()), tip: "Phone or city helps recruiters place you." },
    { label: "A link (GitHub / LinkedIn)", done: !!b.website.trim(), tip: "One link to proof of work beats three paragraphs of claims." },
    { label: "Summary (40+ characters)", done: b.summary.trim().length >= 40, tip: "Two or three lines of summary. Use the starter button if stuck." },
    { label: "At least one role", done: jobs.length >= 1, tip: "Add a role — internship, freelance and volunteering all count." },
    { label: "3+ achievement bullets", done: bulletCount >= 3, tip: "Aim for 3+ bullets per role: verb + what + result." },
    { label: "Numbers in your bullets", done: hasNumbers, tip: "Add a number somewhere: %, ₹, users, hours saved. Numbers get interviews." },
    { label: "A project with a link", done: state.projects.some(function (p) { return p.name && p.link; }), tip: "One project with a live link is your strongest evidence." },
    { label: "Education", done: state.education.some(function (e) { return e.degree || e.school; }), tip: "Add your education, even if it is still in progress." },
    { label: "5+ skills", done: state.skills.length >= 5, tip: "List 5–10 skills you could actually be interviewed on." }
  ];
  var done = checks.filter(function (c) { return c.done; }).length;
  return { checks: checks, pct: Math.round(done / checks.length * 100) };
}
function wordCount() {
  var parts = [state.basics.summary];
  state.experience.forEach(function (j) { parts.push(j.role, j.org, j.bullets); });
  state.projects.forEach(function (p) { parts.push(p.name, p.desc); });
  state.education.forEach(function (e) { parts.push(e.degree, e.school, e.note); });
  parts.push(state.skills.join(" "));
  return parts.join(" ").split(/\s+/).filter(Boolean).length;
}
function animateCount(el, target) {
  var from = parseInt(el.textContent, 10) || 0;
  if (from === target) { el.textContent = target; return; }
  var start = null, dur = 650;
  function step(ts) {
    if (!start) start = ts;
    var p = Math.min(1, (ts - start) / dur);
    var eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(from + (target - from) * eased);
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
function renderStats() {
  var c = completeness();
  document.getElementById("checklist").innerHTML = c.checks.map(function (check) {
    return '<li class="' + (check.done ? "done" : "") + '"><span class="mark">' +
      (check.done ? "✓" : "") + "</span>" + esc(check.label) + "</li>";
  }).join("");
  document.getElementById("scoreBar").style.width = c.pct + "%";
  var firstGap = c.checks.filter(function (x) { return !x.done; })[0];
  document.getElementById("scoreTip").textContent = firstGap
    ? "Next: " + firstGap.tip
    : "100% — this resume is ready to send. Print it, PDF it, go get the interview. 🎉";
  var words = wordCount();
  var summaryWords = state.basics.summary.trim() ? state.basics.summary.trim().split(/\s+/).length : 0;
  document.getElementById("summaryCount").textContent = summaryWords ? "(" + summaryWords + " words)" : "";
  var values = {
    score: c.pct,
    words: words,
    roles: state.experience.filter(function (j) { return j.role || j.org; }).length,
    skills: state.skills.length
  };
  $all("[data-stat]").forEach(function (el) {
    animateCount(el, values[el.getAttribute("data-stat")] || 0);
  });
}
function refresh() {
  renderPreview();
  renderStats();
  save();
}

/* ---------- binding ---------- */
function setPath(path, value) {
  var parts = path.split(".");
  var obj = state;
  for (var i = 0; i < parts.length - 1; i++) obj = obj[parts[i]];
  obj[parts[parts.length - 1]] = value;
}
document.getElementById("editor").addEventListener("input", function (e) {
  var input = e.target;
  var path = input.getAttribute("data-bind");
  if (!path) return;
  setPath(path, input.type === "checkbox" ? input.checked : input.value);
  if (state.isSample && path.indexOf("basics.") === 0) {
    /* editing basics of the sample means it is becoming theirs */
  }
  if (input.type === "checkbox") {
    /* "currently work here" toggles the End field */
    renderExperience();
  }
  refresh();
});
document.getElementById("editor").addEventListener("change", function (e) {
  var box = e.target;
  if (box.hasAttribute("data-show")) {
    state.settings.show[box.getAttribute("data-show")] = box.checked;
    refresh();
  }
});
document.getElementById("editor").addEventListener("click", function (e) {
  var btn = e.target.closest("button");
  if (!btn) return;
  var kind, idx;
  if (btn.hasAttribute("data-add")) {
    kind = btn.getAttribute("data-add");
    state[kind].push(kind === "experience" ? blankExperience() : kind === "projects" ? blankProject() : blankEducation());
    renderEditor(); refresh();
    var entries = $all("#" + kind + "List .entry");
    var last = entries[entries.length - 1];
    if (last) {
      last.scrollIntoView({ behavior: "smooth", block: "center" });
      var firstInput = last.querySelector("input");
      if (firstInput) setTimeout(function () { firstInput.focus(); }, 350);
    }
  } else if (btn.hasAttribute("data-remove")) {
    kind = btn.getAttribute("data-remove"); idx = +btn.getAttribute("data-idx");
    state[kind].splice(idx, 1);
    renderEditor(); refresh(); toast("Removed.");
  } else if (btn.hasAttribute("data-duplicate")) {
    kind = btn.getAttribute("data-duplicate"); idx = +btn.getAttribute("data-idx");
    var copy = JSON.parse(JSON.stringify(state[kind][idx]));
    copy.id = uid();
    state[kind].splice(idx + 1, 0, copy);
    renderEditor(); refresh(); toast("Duplicated — edit the copy.");
  } else if (btn.hasAttribute("data-move")) {
    kind = btn.getAttribute("data-kind"); idx = +btn.getAttribute("data-idx");
    var to = idx + (+btn.getAttribute("data-move"));
    if (to < 0 || to >= state[kind].length) return;
    var tmp = state[kind][idx];
    state[kind][idx] = state[kind][to];
    state[kind][to] = tmp;
    renderEditor(); refresh();
  } else if (btn.hasAttribute("data-skill-remove")) {
    state.skills.splice(+btn.getAttribute("data-skill-remove"), 1);
    renderSkills(); refresh();
  } else if (btn.hasAttribute("data-skill-add")) {
    addSkill(btn.getAttribute("data-skill-add"));
  }
});
function addSkill(raw) {
  var skill = String(raw || "").trim().replace(/,$/, "");
  if (!skill) return;
  if (state.skills.some(function (s) { return s.toLowerCase() === skill.toLowerCase(); })) {
    toast("“" + skill + "” is already on the list.");
    return;
  }
  if (state.skills.length >= 20) { toast("20 skills is plenty — quality over quantity."); return; }
  state.skills.push(skill);
  renderSkills(); refresh();
}
document.getElementById("skillInput").addEventListener("keydown", function (e) {
  if (e.key === "Enter" || e.key === ",") {
    e.preventDefault();
    addSkill(this.value);
    this.value = "";
  }
});
document.getElementById("verbRow").innerHTML = VERBS.map(function (v) {
  return '<button type="button" class="verb-chip" data-verb="' + v + '">' + v + "</button>";
}).join("");
document.getElementById("verbRow").addEventListener("click", function (e) {
  var chip = e.target.closest("[data-verb]");
  if (chip) copyText(chip.getAttribute("data-verb") + " ", "Copied “" + chip.getAttribute("data-verb") + "” — paste it into a bullet.");
});
var starterIdx = 0;
document.getElementById("summaryHelperBtn").addEventListener("click", function () {
  var starter = SUMMARY_STARTERS[starterIdx % SUMMARY_STARTERS.length];
  starterIdx++;
  if (state.basics.summary.trim() && state.basics.summary.trim() !== starter) {
    copyText(starter, "Starter copied — your summary was kept. Paste to replace.");
    return;
  }
  state.basics.summary = starter;
  syncBasicsInputs(); refresh();
  toast("Starter added — replace the {brackets} with your details.");
});

/* ---------- toolbar ---------- */
function syncToolbar() {
  $all("#templateSeg button").forEach(function (b) {
    b.classList.toggle("active", b.getAttribute("data-template") === state.settings.template);
  });
  $all("#densitySeg button").forEach(function (b) {
    b.classList.toggle("active", b.getAttribute("data-density") === state.settings.density);
  });
  $all("#accentSwatches .swatch").forEach(function (s) {
    s.classList.toggle("active", s.getAttribute("data-accent") === state.settings.accent);
  });
}
document.getElementById("accentSwatches").innerHTML = ACCENTS.map(function (a) {
  return '<button type="button" class="swatch" data-accent="' + a.value + '" title="' + a.name +
    '" aria-label="Accent: ' + a.name + '" style="background:' + a.value + '"></button>';
}).join("");
document.getElementById("templateSeg").addEventListener("click", function (e) {
  var btn = e.target.closest("[data-template]");
  if (!btn) return;
  state.settings.template = btn.getAttribute("data-template");
  syncToolbar(); refresh();
});
document.getElementById("densitySeg").addEventListener("click", function (e) {
  var btn = e.target.closest("[data-density]");
  if (!btn) return;
  state.settings.density = btn.getAttribute("data-density");
  syncToolbar(); refresh();
});
document.getElementById("accentSwatches").addEventListener("click", function (e) {
  var btn = e.target.closest("[data-accent]");
  if (!btn) return;
  state.settings.accent = btn.getAttribute("data-accent");
  syncToolbar(); refresh();
});

/* ---------- ATS text / export / import ---------- */
function atsText() {
  var b = state.basics, out = [];
  out.push((b.name || "Your Name").toUpperCase());
  if (b.title) out.push(b.title);
  var contact = [b.email, b.phone, b.location, b.website].filter(Boolean);
  if (contact.length) out.push(contact.join(" | "));
  if (b.summary.trim()) { out.push("", "SUMMARY", b.summary.trim()); }
  var jobs = state.experience.filter(function (j) { return j.role || j.org; });
  if (state.settings.show.experience && jobs.length) {
    out.push("", "EXPERIENCE");
    jobs.forEach(function (job) {
      out.push("", (job.role || "Role") + (job.org ? " — " + job.org : "") +
        (job.location ? ", " + job.location : "") +
        (dateRange(job) ? " (" + dateRange(job) + ")" : ""));
      lines(job.bullets).forEach(function (l) { out.push("- " + l); });
    });
  }
  var projs = state.projects.filter(function (p) { return p.name; });
  if (state.settings.show.projects && projs.length) {
    out.push("", "PROJECTS");
    projs.forEach(function (p) {
      out.push("", p.name + (p.tech ? " (" + p.tech + ")" : ""));
      if (p.desc) out.push(p.desc);
      if (p.link) out.push(p.link);
    });
  }
  var edus = state.education.filter(function (e) { return e.degree || e.school; });
  if (state.settings.show.education && edus.length) {
    out.push("", "EDUCATION");
    edus.forEach(function (e) {
      out.push("", (e.degree || e.school) + (e.degree && e.school ? " — " + e.school : "") +
        (dateRange(e) ? " (" + dateRange(e) + ")" : ""));
      if (e.note) out.push(e.note);
    });
  }
  if (state.settings.show.skills && state.skills.length) {
    out.push("", "SKILLS", state.skills.join(", "));
  }
  if (state.extras.languages.trim()) out.push("", "LANGUAGES", state.extras.languages.trim());
  if (state.extras.certifications.trim()) out.push("", "CERTIFICATIONS", state.extras.certifications.trim());
  return out.join("\n");
}
document.getElementById("copyAtsBtn").addEventListener("click", function () {
  copyText(atsText(), "ATS plain-text resume copied — paste it anywhere.");
});
document.getElementById("exportBtn").addEventListener("click", function () {
  var name = (state.basics.name || "resume").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
  var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name + "-resume.json";
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  toast("Backup downloaded — import it on any device.");
});
document.getElementById("importBtn").addEventListener("click", function () {
  document.getElementById("importFile").click();
});
document.getElementById("importFile").addEventListener("change", function () {
  var file = this.files && this.files[0];
  this.value = "";
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function () {
    try {
      var parsed = JSON.parse(String(reader.result));
      if (!parsed || typeof parsed !== "object" || !parsed.basics) throw new Error("bad file");
      state = normalise(parsed);
      renderEditor(); syncToolbar(); refresh();
      toast("Resume imported. Welcome back 👋");
    } catch (e) {
      toast("That file does not look like a Resume Builder backup.");
    }
  };
  reader.readAsText(file);
});

/* ---------- confirm modal (clear / sample) ---------- */
var pendingConfirm = null;
function askConfirm(title, text, confirmLabel, action) {
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalText").textContent = text;
  document.getElementById("modalConfirm").textContent = confirmLabel;
  document.getElementById("modalBackdrop").hidden = false;
  pendingConfirm = action;
  document.getElementById("modalCancel").focus();
}
function closeModal() {
  document.getElementById("modalBackdrop").hidden = true;
  pendingConfirm = null;
}
document.getElementById("modalCancel").addEventListener("click", closeModal);
document.getElementById("modalBackdrop").addEventListener("click", function (e) {
  if (e.target === this) closeModal();
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !document.getElementById("modalBackdrop").hidden) closeModal();
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p") {
    /* let the browser print dialog open; print CSS handles the rest */
  }
});
document.getElementById("modalConfirm").addEventListener("click", function () {
  var action = pendingConfirm;
  closeModal();
  if (action) action();
});
function clearAll() {
  var keep = state.settings;
  state = blankState();
  state.settings = keep;
  renderEditor(); syncToolbar(); refresh();
  toast("Fresh blank page. You have got this ✎");
}
document.getElementById("clearBtn").addEventListener("click", function () {
  askConfirm("Clear everything?",
    "This deletes the resume saved in this browser. Export a JSON backup first if you might want it back.",
    "Yes, clear it", clearAll);
});
document.getElementById("clearSampleBtn").addEventListener("click", clearAll);
document.getElementById("dismissSampleBtn").addEventListener("click", function () {
  state.isSample = false;
  document.getElementById("sampleBanner").hidden = true;
  save();
});
document.getElementById("sampleBtn").addEventListener("click", function () {
  askConfirm("Load the sample resume?",
    "This replaces what is currently saved in this browser with the fictional sample. Export a backup first if needed.",
    "Load sample", function () {
      state = sampleState();
      renderEditor(); syncToolbar(); refresh();
      toast("Sample loaded — poke around, then make it yours.");
    });
});

/* ---------- print / theme / mobile tabs ---------- */
document.getElementById("printBtn").addEventListener("click", function () {
  var oldTitle = document.title;
  var name = (state.basics.name || "Resume").trim();
  document.title = name + " — Resume";
  window.print();
  setTimeout(function () { document.title = oldTitle; }, 600);
});
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.getElementById("themeBtn").textContent = theme === "dark" ? "☀️" : "🌙";
  try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* ignore */ }
}
document.getElementById("themeBtn").addEventListener("click", function () {
  var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  applyTheme(next);
  toast(next === "dark" ? "Dark editor — the sheet stays paper-white." : "Light editor.");
});
var savedTheme = null;
try { savedTheme = localStorage.getItem(THEME_KEY); } catch (e) { /* ignore */ }
if (savedTheme) applyTheme(savedTheme);
else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) applyTheme("dark");

var layout = document.getElementById("layout");
function setView(view) {
  layout.setAttribute("data-view", view);
  document.getElementById("tabEdit").classList.toggle("active", view === "edit");
  document.getElementById("tabPreview").classList.toggle("active", view === "preview");
  document.getElementById("tabEdit").setAttribute("aria-selected", view === "edit");
  document.getElementById("tabPreview").setAttribute("aria-selected", view === "preview");
  if (view === "preview") renderPreview();
}
document.getElementById("tabEdit").addEventListener("click", function () { setView("edit"); });
document.getElementById("tabPreview").addEventListener("click", function () { setView("preview"); });

/* ---------- reveal on scroll ---------- */
function initReveal() {
  var items = $all(".reveal");
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("in"); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var siblings = $all(".reveal", entry.target.parentElement);
      var idx = Math.max(0, siblings.indexOf(entry.target));
      entry.target.style.transitionDelay = Math.min(idx, 5) * 80 + "ms";
      entry.target.classList.add("in");
      io.unobserve(entry.target);
    });
  }, { threshold: 0.08 });
  items.forEach(function (el) { io.observe(el); });
}

/* ---------- init ---------- */
renderEditor();
syncToolbar();
renderPreview();
renderStats();
initReveal();
save();
