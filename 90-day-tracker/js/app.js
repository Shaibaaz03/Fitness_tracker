const $ = (id) => document.getElementById(id);
let S = { cfg: null, log: {}, th: "auto" };
try {
  const r = JSON.parse(localStorage.getItem("fl90"));
  if (r && r.log) S = Object.assign(S, r);
} catch (e) {}
const save = () => {
  try {
    localStorage.setItem("fl90", JSON.stringify(S));
  } catch (e) {}
};
const p2 = (n) => String(n).padStart(2, "0");
const fmt = (d) => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
const parse = (s) => {
  const a = s.split("-");
  return new Date(+a[0], a[1] - 1, +a[2]);
};
const addD = (s, k) => {
  const d = parse(s);
  d.setDate(d.getDate() + k);
  return fmt(d);
};
const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const today = () => fmt(new Date());
const num = (v) => (v === "" || v == null || isNaN(+v) ? null : +v);
const f0 = (v) => Math.round(v).toLocaleString("en");
const f1 = (v) => (Math.round(v * 10) / 10).toString();
const sum = (a) => a.reduce((x, y) => x + y, 0);
let tab = S.cfg ? "home" : "set",
  editD = null,
  delD = null;
const f2 = (v) => (Math.round(v * 100) / 100).toString();
function theme() {
  if (S.th === "auto") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", S.th);
}
function dayN() {
  return S.cfg ? Math.max(1, Math.min(90, diff(S.cfg.start, today()) + 1)) : 1;
}
function rows(n) {
  const r = [];
  for (let i = 0; i < n; i++) {
    const d = addD(S.cfg.start, i),
      e = S.log[d] || {};
    r.push({ i, d, s: e.s ?? null, w: e.w ?? null, m: e.m ?? null, a: e.a ?? null, t: e.t || "" });
  }
  return r;
}
const stride = () => (S.cfg.h ? (S.cfg.h * 0.415) / 100 : 0.75);

/* ---------- core stats ---------- */
function core() {
  const c = S.cfg,
    n = dayN(),
    R0 = rows(n).filter((r) => diff(r.d, today()) >= 0),
    L0 = R0.filter((r) => r.s != null),
    g = c.goal;
  const o = { c, n, R0, L0, g, tot: sum(L0.map((r) => r.s)) };
  o.avg = L0.length ? o.tot / L0.length : 0;
  o.hit = L0.filter((r) => r.s >= g).length;
  let cur = 0,
    i = R0.length - 1;
  if (R0[i] && R0[i].s == null) i--;
  for (; i >= 0 && R0[i].s != null && R0[i].s >= g; i--) cur++;
  let best = 0,
    run = 0;
  R0.forEach((r) => {
    if (r.s != null && r.s >= g) {
      run++;
      best = Math.max(best, run);
    } else run = 0;
  });
  o.cur = cur;
  o.best = best;
  o.km = (o.tot * stride()) / 1000;
  o.kcal = o.tot * 0.04;
  o.max = L0.length ? Math.max(...L0.map((r) => r.s)) : 0;
  const pts = [
    { i: 0, w: c.sw },
    ...R0.filter((r) => r.w != null && r.i > 0).map((r) => ({ i: r.i, w: r.w })),
  ];
  o.pts = pts;
  o.last = pts[pts.length - 1];
  o.lost = c.sw - o.last.w;
  o.slope = null;
  if (pts.length >= 3) {
    const mx = sum(pts.map((p) => p.i)) / pts.length,
      my = sum(pts.map((p) => p.w)) / pts.length,
      dx = sum(pts.map((p) => (p.i - mx) ** 2));
    if (dx) o.slope = sum(pts.map((p) => (p.i - mx) * (p.w - my))) / dx;
  }
  return o;
}
function badges(o) {
  const q = (t, e, d, ok) => ({ t, e, d, ok });
  return [
    q("First log", "👟", "Log a day", o.L0.length >= 1),
    q("10K day", "🔟", "10,000 steps in a day", o.max >= 10000),
    q("Goal hit", "🎯", "Reach your goal once", o.hit >= 1),
    q("3-day streak", "🔥", "3 goal days in a row", o.best >= 3),
    q("7-day streak", "⚡", "7 goal days in a row", o.best >= 7),
    q("21-day streak", "🏅", "21 goal days in a row", o.best >= 21),
    q("100 km", "📏", "100 km walked", o.km >= 100),
    q("500 km", "🏔️", "500 km walked", o.km >= 500),
    q("1M steps", "🚀", "1,000,000 steps", o.tot >= 1e6),
    q("2 kg down", "⚖️", "Lose 2 kg", o.lost >= 2),
    q("5 kg down", "💪", "Lose 5 kg", o.lost >= 5),
    q("Goal weight", "🏆", "Reach goal weight", o.last.w <= o.c.gw),
  ];
}

/* ---------- charts ---------- */
const W = 340,
  H = 170,
  L = 34,
  R = 34,
  T = 8,
  B = 20;
const scale = (min, max) => (v) => T + (H - T - B) * (1 - (v - min) / (max - min || 1));
function grid(min, max, Y, fm) {
  let o = "";
  for (let k = 0; k <= 4; k++) {
    const v = min + ((max - min) * k) / 4,
      y = Y(v);
    o += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="var(--ln)"/><text x="${L - 4}" y="${y + 3}" text-anchor="end">${fm(v)}</text>`;
  }
  return o;
}
function rlab(min, max, Y, fm) {
  let o = "";
  for (let k = 0; k <= 4; k++) {
    const v = min + ((max - min) * k) / 4;
    o += `<text x="${W - R + 4}" y="${Y(v) + 3}">${fm(v)}</text>`;
  }
  return o;
}
function xl(N, c) {
  let o = "";
  const st = Math.max(1, Math.ceil(N / 6)),
    bw = (W - L - R) / N;
  for (let i = 0; i < N; i += st) {
    const x = c ? L + bw * (i + 0.5) : L + (W - L - R) * (N < 2 ? 0.5 : i / (N - 1));
    o += `<text x="${x}" y="${H - 6}" text-anchor="middle">${i + 1}</text>`;
  }
  return o;
}
const xp = (i, N) => L + (W - L - R) * (N < 2 ? 0.5 : i / (N - 1));
function path(v, Y, N) {
  let d = "",
    on = false;
  v.forEach((x, i) => {
    if (x == null) return;
    d += (on ? "L" : "M") + xp(i, N).toFixed(1) + " " + Y(x).toFixed(1);
    on = true;
  });
  return d;
}
const dots = (v, Y, N, c) =>
  v
    .map((x, i) => (x == null ? "" : `<circle cx="${xp(i, N)}" cy="${Y(x)}" r="2.4" fill="${c}"/>`))
    .join("");
const wrap = (b) => `<svg viewBox="0 0 ${W} ${H}">${b}</svg>`;
function bars(v, g, Y, N, op) {
  const bw = (W - L - R) / N;
  return v
    .map((x, i) =>
      x == null
        ? ""
        : `<rect x="${L + bw * i + 0.5}" y="${Y(x)}" width="${Math.max(1, bw - 1)}" height="${Y(0) - Y(x)}" rx="1.5" fill="${x >= g ? "var(--ac)" : "var(--ms)"}" opacity="${op || 1}"/>`,
    )
    .join("");
}
const gl = (g, Y) =>
  `<line x1="${L}" x2="${W - R}" y1="${Y(g)}" y2="${Y(g)}" stroke="var(--tx)" stroke-dasharray="4 3" opacity=".5"/>`;
const card = (t, b, n) => `<div class="card"><h2>${t}</h2>${b}<div class="lg">${n}</div></div>`;
function charts() {
  const o = core(),
    n = o.n,
    N = Math.max(7, n),
    g = o.g,
    c = o.c,
    RR = rows(N).map((r) => (diff(r.d, today()) >= 0 ? r : { ...r, s: null, w: null, a: null }));
  const st = RR.map((r) => r.s),
    wt = RR.map((r) => r.w),
    smax = Math.max(g * 1.2, ...st.filter((v) => v != null)),
    Ys = scale(0, smax),
    sf = (v) => (v >= 1000 ? (v / 1000).toFixed(0) + "k" : Math.round(v));
  let out =
    exCard() +
    card(
      "Daily steps",
      wrap(grid(0, smax, Ys, sf) + bars(st, g, Ys, N) + gl(g, Ys) + xl(N, true)),
      "Orange = goal reached, grey = below. Dashed line = goal. X axis = day.",
    );
  const ma = st.map((_, i) => {
    const a = st.slice(Math.max(0, i - 6), i + 1).filter((v) => v != null);
    return a.length ? sum(a) / a.length : null;
  });
  out += card(
    "7-day average steps",
    wrap(
      grid(0, smax, Ys, sf) +
        gl(g, Ys) +
        `<path d="${path(ma, Ys, N)}" fill="none" stroke="var(--ac)" stroke-width="2.5" stroke-linejoin="round"/>` +
        xl(N),
    ),
    "Smooths good and bad days so the trend is clear.",
  );
  const w90 = rows(90).map((r) => (diff(r.d, today()) >= 0 ? r.w : null)),
    all = [...w90.filter((v) => v != null), c.sw, c.gw],
    wmin = Math.floor(Math.min(...all) - 1),
    wmax = Math.ceil(Math.max(...all) + 1),
    Yw = scale(wmin, wmax);
  out += card(
    "Weight vs plan",
    wrap(
      grid(wmin, wmax, Yw, f1) +
        `<line x1="${xp(0, 90)}" y1="${Yw(c.sw)}" x2="${xp(89, 90)}" y2="${Yw(c.gw)}" stroke="var(--tx)" stroke-dasharray="4 3" opacity=".5"/><path d="${path(w90, Yw, 90)}" fill="none" stroke="var(--bl)" stroke-width="2.5" stroke-linejoin="round"/>` +
        dots(w90, Yw, 90, "var(--bl)") +
        xl(90),
    ),
    "All 90 days. Dashed line = straight path from start to goal weight.",
  );
  const wk = [];
  for (let k = 0; k * 7 < N; k++) {
    const a = st.slice(k * 7, k * 7 + 7).filter((v) => v != null);
    wk.push(a.length ? sum(a) / a.length : null);
  }
  const NW = Math.max(wk.length, 4),
    bw = (W - L - R) / NW,
    wm = Math.max(g * 1.2, ...wk.filter((v) => v != null)),
    Yk = scale(0, wm);
  out += card(
    "Weekly average steps",
    wrap(
      grid(0, wm, Yk, sf) +
        wk
          .map((v, i) =>
            v == null
              ? ""
              : `<rect x="${L + bw * i + 6}" y="${Yk(v)}" width="${bw - 12}" height="${Yk(0) - Yk(v)}" rx="4" fill="${v >= g ? "var(--ac)" : "var(--ms)"}"/><text x="${L + bw * (i + 0.5)}" y="${Yk(v) - 3}" text-anchor="middle">${sf(v)}</text>`,
          )
          .join("") +
        gl(g, Yk) +
        Array.from(
          { length: NW },
          (_, i) =>
            `<text x="${L + bw * (i + 0.5)}" y="${H - 6}" text-anchor="middle">W${i + 1}</text>`,
        ).join(""),
    ),
    "Average per logged day in each 7-day block.",
  );
  out += card(
    "Steps and weight together",
    wrap(
      grid(0, smax, Ys, sf) +
        bars(st, g, Ys, N, 0.4) +
        rlab(wmin, wmax, Yw, f1) +
        `<path d="${path(wt, Yw, N)}" fill="none" stroke="var(--bl)" stroke-width="2.5" stroke-linejoin="round"/>` +
        dots(wt, Yw, N, "var(--bl)") +
        xl(N, true),
    ),
    "Bars (left axis) = steps. Blue line (right axis) = weight in kg. Look for weight dipping after high-step weeks.",
  );
  const wa = RR.map((r) => r.a);
  if (wa.filter((v) => v != null).length > 1) {
    const av = wa.filter((v) => v != null),
      a0 = Math.floor(Math.min(...av) - 1),
      a1 = Math.ceil(Math.max(...av) + 1),
      Ya = scale(a0, a1);
    out += card(
      "Waist",
      wrap(
        grid(a0, a1, Ya, f1) +
          `<path d="${path(wa, Ya, N)}" fill="none" stroke="var(--ac)" stroke-width="2.5"/>` +
          dots(wa, Ya, N, "var(--ac)") +
          xl(N),
      ),
      "Waist in cm. Often moves even when the scale stalls.",
    );
  }
  const A = rows(90);
  let hm = "";
  A.forEach((r, i) => {
    const x = 2 + (i % 15) * 22.4,
      y = 2 + Math.floor(i / 15) * 21,
      past = diff(r.d, today()) >= 0,
      k = r.s == null ? 0 : Math.min(1, r.s / g);
    hm += `<rect x="${x}" y="${y}" width="20" height="18" rx="4" fill="${k ? "var(--ac)" : "none"}" fill-opacity="${0.25 + k * 0.75}" stroke="var(--ln)" opacity="${past ? 1 : 0.4}"/>`;
  });
  return (
    out +
    card(
      "Consistency map",
      `<svg viewBox="0 0 340 128">${hm}</svg>`,
      "One square per day, 15 per row. Darker = closer to or above goal.",
    )
  );
}

/* ---------- explorer ---------- */
let ex = { m: "steps", r: "week" };
const MET = {
  steps: { u: "steps", col: "var(--ac)", k: 1 },
  kcal: { u: "kcal", col: "#e8a500", k: 0.04 },
  weight: { u: "kg", col: "var(--bl)" },
};
function exSet(k, v) {
  ex[k] = v;
  $("ex").innerHTML = exHtml();
}
const exCard = () => `<div class="card" id="ex">${exHtml()}</div>`;
function exHtml() {
  const o = core(),
    c = o.c,
    n = o.n,
    g = o.g,
    m = ex.m,
    r = ex.r,
    M = MET[m],
    wt = m === "weight",
    A = rows(90);
  const seg = (k, l) =>
    `<div class="seg">${l.map((x) => `<button class="${ex[k] === x[0] ? "on" : ""}" onclick="exSet('${k}','${x[0]}')">${x[1]}</button>`).join("")}</div>`;
  let h =
    "<h2>Explorer</h2>" +
    seg("m", [
      ["steps", "Steps"],
      ["kcal", "Calories"],
      ["weight", "Weight"],
    ]) +
    seg("r", [
      ["day", "Day"],
      ["week", "Week"],
      ["month", "Month"],
      ["all", "Overall"],
    ]);
  if (!o.R0.length) return h + '<div class="sub">Your plan has not started yet.</div>';
  const len = { day: 1, week: 7, month: 30, all: 90 }[r],
    lab = { day: "Today", week: "This week", month: "This month", all: "Overall" }[r];
  const val = (x) => (x.s == null ? null : x.s * (M.k || 1)),
    cb = Math.floor((n - 1) / len) * len,
    ce = Math.min(89, cb + len - 1),
    per = A.slice(cb, Math.min(ce, n - 1) + 1);
  let ach,
    tar,
    txt,
    sub,
    st3,
    lw = null;
  if (!wt) {
    ach = sum(per.map((x) => val(x) || 0));
    tar = g * M.k * (ce - cb + 1);
    txt = f0(ach) + " " + M.u;
    sub = "of " + f0(tar) + " target";
    const cnt = per.filter((x) => x.s != null).length;
    st3 = [
      [f0(ach), "total " + M.u],
      [f0(cnt ? ach / cnt : 0), "avg per logged day"],
      [f0(Math.max(0, ...per.map((x) => val(x) || 0))), "best day"],
    ];
  } else {
    let base = c.sw;
    if (cb > 0) for (let k = 0; k < cb; k++) if (A[k].w != null && k > 0) base = A[k].w;
    const inn = per.filter((x) => x.w != null);
    lw = inn.length ? inn[inn.length - 1].w : null;
    ach = lw == null ? 0 : base - lw;
    tar = ((c.sw - c.gw) / 90) * (ce - cb + 1);
    txt = lw == null ? "No weigh-in" : (ach >= 0 ? "−" : "+") + f1(Math.abs(ach)) + " kg";
    sub = lw == null ? "in this period" : "of " + f1(tar) + " kg planned";
    st3 = [
      [lw == null ? "–" : f1(lw), "latest kg"],
      [lw == null ? "–" : (ach >= 0 ? "−" : "+") + f1(Math.abs(ach)), "kg change"],
      [f1(Math.max(0, o.last.w - c.gw)), "kg to goal"],
    ];
  }
  const pct = tar > 0 ? Math.max(0, ach) / tar : 0,
    C = 2 * Math.PI * 58;
  h += `<div class="ring"><svg viewBox="0 0 140 140"><circle cx="70" cy="70" r="58" fill="none" stroke="var(--ln)" stroke-width="12"/><circle cx="70" cy="70" r="58" fill="none" stroke="${M.col}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C * Math.min(1, pct)} ${C}" transform="rotate(-90 70 70)"/><text class="rt" x="70" y="78" text-anchor="middle">${Math.round(pct * 100)}%</text></svg><div><div class="sub">${lab}</div><b style="font-size:21px">${txt}</b><div class="sub">${sub}</div></div></div><div class="st" style="margin:10px 0">${st3.map((x) => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join("")}</div>`;
  let labs = [],
    vals = [];
  if (r === "day") {
    for (let i = Math.max(0, n - 14); i < n; i++) {
      labs.push(i + 1);
      vals.push(wt ? A[i].w : val(A[i]));
    }
  } else if (r === "all") {
    let cum = 0;
    for (let i = 0; i < n; i++) {
      labs.push(i + 1);
      if (wt) vals.push(A[i].w);
      else {
        cum += val(A[i]) || 0;
        vals.push(cum);
      }
    }
  } else {
    for (let b = 0; b * len < n; b++) {
      const s0 = b * len,
        bk = A.slice(s0, Math.min(s0 + len, n));
      labs.push((r === "week" ? "W" : "M") + (b + 1));
      if (wt) {
        const z = bk.filter((x) => x.w != null);
        vals.push(z.length ? z[z.length - 1].w : null);
      } else {
        const z = bk.filter((x) => x.s != null);
        vals.push(z.length ? sum(z.map(val)) : null);
      }
    }
  }
  const N = vals.length,
    vv = vals.filter((v) => v != null);
  if (!vv.length) return h + '<div class="sub">No data in this view yet.</div>';
  const tg = wt
    ? r === "all"
      ? vals.map((_, i) => c.sw - ((c.sw - c.gw) * i) / 89)
      : []
    : vals.map((_, i) => g * M.k * (r === "all" ? i + 1 : r === "day" ? 1 : len));
  let mn, mx;
  if (wt) {
    const a = [...vv];
    if (r === "all") a.push(c.sw, c.gw);
    mn = Math.floor(Math.min(...a) - 0.5);
    mx = Math.ceil(Math.max(...a) + 0.5);
  } else {
    mn = 0;
    mx = Math.max(1, ...vv, ...tg) * 1.1;
  }
  const Y = scale(mn, mx),
    fv = (v) =>
      wt ? f1(v) : v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 1) + "k" : Math.round(v);
  const pp = vals.map((v, i) => (v == null ? null : [xp(i, N), Y(v)])).filter(Boolean),
    d = pp.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("");
  const area = wt
    ? ""
    : `<path d="${d}L${pp[pp.length - 1][0]} ${Y(mn)}L${pp[0][0]} ${Y(mn)}Z" fill="${M.col}" opacity=".13"/>`;
  const tp = tg.length
    ? `<path d="${tg.map((v, i) => (i ? "L" : "M") + xp(i, N).toFixed(1) + " " + Y(v).toFixed(1)).join("")}" fill="none" stroke="var(--tx)" stroke-dasharray="4 3" opacity=".5"/>`
    : "";
  let xs = "";
  const sp = Math.ceil(N / 7);
  for (let i = 0; i < N; i += sp)
    xs += `<text x="${xp(i, N)}" y="${H - 6}" text-anchor="middle">${labs[i]}</text>`;
  const cap =
    {
      day: "Last 14 days, one point per day.",
      week: "One point per week.",
      month: "One point per 30-day block.",
      all: wt
        ? "Every day so far. Dashed line = planned path to goal weight."
        : "Running total since day 1. Dashed line = target pace.",
    }[r] +
    (wt || r === "all" ? "" : " Dashed line = target.") +
    (m === "kcal" ? " Calories are estimated from steps (about 0.04 kcal per step)." : "") +
    (wt
      ? " Ring = loss in this period divided by the planned loss for it."
      : " Ring = achieved divided by target for this period.");
  return (
    h +
    wrap(
      grid(mn, mx, Y, fv) +
        area +
        tp +
        `<path d="${d}" fill="none" stroke="${M.col}" stroke-width="2.5" stroke-linejoin="round"/>` +
        dots(vals, Y, N, M.col) +
        xs,
    ) +
    `<div class="lg">${cap}</div>`
  );
}

/* ---------- report ---------- */
function report() {
  const o = core(),
    { c, L0, R0, g } = o;
  if (!L0.length)
    return `<div class="card"><h2>Report</h2>Log a few days to see your report.</div>`;
  const avgOf = (a) => {
    const x = a.filter((r) => r.s != null);
    return x.length ? sum(x.map((r) => r.s)) / x.length : null;
  };
  const l7 = avgOf(R0.slice(-7)),
    p7 = avgOf(R0.slice(-14, -7)),
    bestD = L0.reduce((a, b) => (b.s > a.s ? b : a));
  let bw = 0;
  for (let k = 0; k < R0.length; k += 7)
    bw = Math.max(bw, sum(R0.slice(k, k + 7).map((r) => r.s || 0)));
  const T0 = L0.filter((r) => r.m),
    tm = sum(T0.map((r) => r.m)),
    tk = (sum(T0.map((r) => r.s)) * stride()) / 1000,
    last = o.last,
    planW = c.sw - ((c.sw - c.gw) * last.i) / 89,
    slope = o.slope,
    proj = slope != null ? last.w + slope * (89 - last.i) : null,
    need = 89 - last.i > 0 ? ((last.w - c.gw) / (89 - last.i)) * 7 : 0;
  let h = `<div class="card"><h2>Activity</h2><div class="st"><div><b>${f0(o.avg)}</b><span>avg steps/day</span></div><div><b>${o.hit}/${L0.length}</b><span>goal days (${Math.round((o.hit / L0.length) * 100)}%)</span></div><div><b>${o.cur}</b><span>streak (best ${o.best})</span></div><div><b>${f0(o.tot)}</b><span>total steps</span></div><div><b>${f1(o.km)}</b><span>km (est.)</span></div><div><b>${f0(o.kcal)}</b><span>kcal (rough)</span></div></div></div>`;
  h += `<div class="card"><h2>Weight</h2><div class="st"><div><b>${f1(last.w)}</b><span>latest kg</span></div><div><b>${o.lost >= 0 ? "−" : "+"}${f1(Math.abs(o.lost))}</b><span>kg since start</span></div><div><b>${f1(Math.max(0, last.w - c.gw))}</b><span>kg to goal</span></div></div></div>`;
  if (T0.length)
    h += `<div class="card"><h2>Pace (days with minutes)</h2><div class="st"><div><b>${f0(sum(T0.map((r) => r.s)) / tm)}</b><span>steps / min</span></div><div><b>${f1(tm / tk)}</b><span>min per km</span></div><div><b>${f1(tk / (tm / 60))}</b><span>km/h</span></div></div></div>`;
  h += `<div class="card"><h2>Personal records</h2><div class="st"><div><b>${f0(bestD.s)}</b><span>best day (day ${bestD.i + 1})</span></div><div><b>${f0(bw)}</b><span>best week steps</span></div><div><b>${o.best}</b><span>longest streak</span></div></div></div>`;
  const ins = [
    o.avg >= g
      ? `You are averaging ${f0(o.avg)} steps, above your ${f0(g)} goal.`
      : `You are averaging ${f0(o.avg)} steps, ${f0(g - o.avg)} short of your ${f0(g)} goal. A 10-minute walk adds about 1,000 steps.`,
  ];
  if (l7 != null && p7 != null) {
    const d = l7 - p7;
    ins.push(
      Math.abs(d) < 300
        ? `Last 7 days (${f0(l7)}/day) are steady versus the week before.`
        : d > 0
          ? `Last 7 days are up ${f0(d)} steps/day on the week before.`
          : `Last 7 days are down ${f0(-d)} steps/day on the week before.`,
    );
  }
  if (last.i > 0)
    ins.push(
      last.w <= planW
        ? `Weight is ${f1(planW - last.w)} kg ahead of the straight-line plan.`
        : `Weight is ${f1(last.w - planW)} kg behind the straight-line plan.`,
    );
  if (slope != null) {
    const wr = -slope * 7;
    ins.push(
      `Trend: ${wr >= 0 ? "losing" : "gaining"} about ${f1(Math.abs(wr))} kg/week. At this rate you reach ${f1(proj)} kg on day 90 (goal ${f1(c.gw)}).`,
    );
    if (need > wr + 0.05)
      ins.push(`You need about ${f1(need)} kg/week from here to hit your goal.`);
    if (wr > 1)
      ins.push("Losing more than about 1 kg/week is hard to sustain, so do not chase it.");
  } else ins.push("Log weight on at least 3 different days to see a trend and projection.");

  return (
    h +
    `<div class="card"><h2>Summary</h2><ul>${ins.map((x) => `<li>${x}</li>`).join("")}</ul></div>`
  );
}

/* ---------- views ---------- */
function homeView() {
  const o = core(),
    c = o.c,
    n = o.n,
    started = diff(c.start, today()) >= 0,
    t = S.log[today()] || {},
    s = t.s || 0,
    p = Math.min(1, s / o.g),
    C = 2 * Math.PI * 58;
  let h = `<div class="hero"><small>DAY</small><div class="big">${started ? n : 0}<span> / 90</span></div><div class="bar"><i style="width:${started ? (n / 90) * 100 : 0}%"></i></div><div class="hs"><div><b>🔥 ${o.cur}</b><br>day streak</div><div><b>${o.lost >= 0 ? "−" : "+"}${f1(Math.abs(o.lost))} kg</b><br>since start</div><div><b>${f1(o.km)}</b><br>km walked</div></div></div>`;
  if (!started)
    return (
      h +
      `<div class="card">Your plan starts in ${-diff(c.start, today())} days. You can change the date in Settings.</div>`
    );
  h += `<div class="card"><h2>Today</h2><div class="ring"><svg viewBox="0 0 140 140"><circle cx="70" cy="70" r="58" fill="none" stroke="var(--ln)" stroke-width="12"/><circle cx="70" cy="70" r="58" fill="none" stroke="var(--ac)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C * p} ${C}" transform="rotate(-90 70 70)"/><text class="rt" x="70" y="74" text-anchor="middle">${f0(s)}</text><text class="rs" x="70" y="92" text-anchor="middle">of ${f0(o.g)}</text></svg><div><b style="font-size:17px">${s >= o.g ? "Goal reached 🎉" : f0(o.g - s) + " to go"}</b><div class="sub">${s >= o.g ? "Nice work today." : "About " + f1(((o.g - s) * stride()) / 1000) + " km left."}</div></div></div>
${unitSeg()}<div class="qa">${(S.un === "km" ? [1, 2, 3, 5] : [500, 1000, 2000, 5000]).map((k) => `<button onclick="qa(${S.un === "km" ? Math.round((k * 1000) / stride()) : k})">+${S.un === "km" ? k + " km" : k >= 1000 ? k / 1000 + "k" : k}</button>`).join("")}</div>
<div class="g" style="margin-top:10px"><input id="qi" type="number" inputmode="decimal" step="any" placeholder="${S.un === "km" ? "Add km" : "Add steps"}"><button style="margin:0" onclick="qa(qv())">Add</button></div>${s > 0 ? `<div style="display:flex;gap:8px;margin-top:10px">${S.la && S.la.d === today() ? `<button class="s" style="flex:1" onclick="undoQ()">Undo last add</button>` : ""}<button class="s" style="flex:1" onclick="clrS()">${clrC ? "Tap again to clear" : "Clear today steps"}</button></div>` : ""}</div>`;

  let wk = "";
  const hh = 70;
  for (let k = 6; k >= 0; k--) {
    const d = addD(today(), -k),
      v = (S.log[d] || {}).s || 0,
      r = Math.min(1, v / o.g);
    wk += `<div><i style="height:${Math.max(4, r * hh)}px;background:${v >= o.g ? "var(--ac)" : "var(--ms)"}"></i>${"SMTWTFS"[parse(d).getDay()]}</div>`;
  }
  const wsum = sum(Array.from({ length: 7 }, (_, k) => (S.log[addD(today(), -k)] || {}).s || 0));
  h += `<div class="card"><h2>Last 7 days · ${f0(wsum)} steps</h2><div class="wk">${wk}</div></div>`;
  h += shareCard();
  const b = badges(o);
  h += `<div class="card"><h2>Badges · ${b.filter((x) => x.ok).length}/${b.length}</h2><div class="bd">${b.map((x, i) => `<div class="b ${x.ok ? "" : "lk"}" title="${x.d}" ${x.ok ? `onclick="shareBadge(${i})" style="cursor:pointer"` : ""}><big>${x.e}</big>${x.t}${x.ok ? " ↗" : ""}<div class="sub" style="font-weight:400">${x.d}</div></div>`).join("")}</div></div>`;
  return h;
}
function logView() {
  const e = editD ? S.log[editD] || {} : {},
    d = editD || today(),
    n = dayN(),
    list = rows(n)
      .filter((r) => diff(r.d, today()) >= 0 && (r.s != null || r.w != null || r.a != null))
      .reverse()
      .slice(0, 30);
  return `<button class="s" style="margin-bottom:10px" onclick="location.hash='set'">← Settings</button><div class="card"><h2>${editD ? "Edit entry" : "Add entry"}</h2><div class="g"><div class="w"><label>Date</label><input type="date" id="fd" value="${d}" min="${S.cfg.start}" max="${today()}"></div>
<div class="w">${unitSeg()}</div><div><label id="fl">${S.un === "km" ? "Distance (km)" : "Steps"}</label><input id="fs" type="number" inputmode="decimal" step="any" value="${e.s == null ? "" : S.un === "km" ? f2((e.s * stride()) / 1000) : e.s}"></div><div><label>Weight (kg)</label><input id="fw" type="number" inputmode="decimal" step="0.1" value="${e.w ?? ""}"></div>
<div><label>Waist (cm)</label><input id="fa" type="number" inputmode="decimal" step="0.1" value="${e.a ?? ""}"></div><div><label>Minutes walked</label><input id="fm" type="number" inputmode="numeric" value="${e.m ?? ""}"></div>
<div class="w"><label>Note</label><input id="ft" maxlength="80" value="${(e.t || "").replace(/"/g, "&quot;")}"></div></div><button onclick="addE()">Save</button></div>
<div class="card"><h2>History</h2>${list.length ? list.map((r) => `<div class="row"><div><b>Day ${r.i + 1}</b> <span class="sub">${r.d}</span><br>${[r.s != null ? f0(r.s) + " steps (" + f1((r.s * stride()) / 1000) + " km)" : "", r.w != null ? r.w + " kg" : "", r.a != null ? r.a + " cm waist" : "", r.m ? r.m + " min" : ""].filter(Boolean).join(" · ")}${r.t ? '<br><span class="sub">' + r.t.replace(/</g, "&lt;") + "</span>" : ""}</div><div><button class="s" onclick="ed('${r.d}')">Edit</button> <button class="s" onclick="rm('${r.d}')">${delD === r.d ? "Confirm" : "Delete"}</button></div></div>`).join("") : '<span class="sub">Nothing logged yet.</span>'}</div>`;
}
function setView() {
  const c = S.cfg || { start: today(), sw: "", gw: "", goal: 10000, h: "" };
  return `${S.cfg ? '<div class="card"><h2>Log</h2><div class="sub" style="margin-bottom:10px">Add or edit steps, weight, waist and notes, and see your history.</div><button style="margin:0" onclick="location.hash=\'log\'">Open log</button></div>' : ""}<div class="card"><h2>${S.cfg ? "Plan settings" : "Set up your 90 days"}</h2><div class="g"><div class="w"><label>Start date</label><input type="date" id="cs" value="${c.start}"></div>
<div><label>Start weight (kg)</label><input id="csw" type="number" inputmode="decimal" step="0.1" value="${c.sw}"></div><div><label>Goal weight (kg)</label><input id="cgw" type="number" inputmode="decimal" step="0.1" value="${c.gw}"></div>
<div><label>Daily step goal</label><input id="cg" type="number" inputmode="numeric" value="${c.goal}"></div><div><label>Height (cm)</label><input id="ch" type="number" inputmode="numeric" value="${c.h || ""}"></div></div><button onclick="saveC()">Save</button></div>
${
  S.cfg
    ? `<div class="card"><h2>Appearance</h2><div class="th">${["auto", "light", "dark"].map((x) => `<button class="${S.th === x ? "on" : ""}" onclick="setT('${x}')">${x[0].toUpperCase() + x.slice(1)}</button>`).join("")}</div></div>
<div class="card"><h2>Backup</h2><div class="sub">Copy this text somewhere safe. Paste it below to restore.</div><textarea readonly>${JSON.stringify(S).replace(/</g, "&lt;")}</textarea><textarea id="im" placeholder="Paste backup here"></textarea><button class="s" style="margin-top:8px" onclick="imp()">Restore</button></div>`
    : ""
}`;
}
function render() {
  theme();
  let h =
    tab === "home"
      ? homeView()
      : tab === "log"
        ? logView()
        : tab === "charts"
          ? charts()
          : tab === "rep"
            ? report()
            : setView();
  $("v").innerHTML = h;
  $("n").innerHTML = S.cfg
    ? [
        ["home", "⌂", "Home"],
        ["charts", "◔", "Charts"],
        ["rep", "☰", "Report"],
        ["set", "⚙", "Settings"],
      ]
        .map(
          (t) =>
            `<a href="#${t[0]}" class="${tab === t[0] || (t[0] === "set" && tab === "log") ? "on" : ""}"><i>${t[1]}</i>${t[2]}</a>`,
        )
        .join("")
    : "";
  if (editD && tab === "log") {
    const e = S.log[editD] || {};
    $("ft").value = e.t || "";
  }
}
function go() {
  const t = (location.hash || "").slice(1);
  if (S.cfg && ["home", "log", "charts", "rep", "set"].includes(t)) tab = t;
  editD = null;
  delD = null;
  clrC = false;
  render();
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", go);
function addE() {
  const d = $("fd").value,
    s0 = num($("fs").value),
    s = s0 != null && S.un === "km" ? Math.round((s0 * 1000) / stride()) : s0,
    w = num($("fw").value),
    a = num($("fa").value),
    m = num($("fm").value),
    t = $("ft").value.trim();
  if (!d || (s == null && w == null && a == null)) return;
  const o = S.log[d] || {};
  if (s != null) o.s = s;
  if (w != null) o.w = w;
  if (a != null) o.a = a;
  if (m != null) o.m = m;
  if (t) o.t = t;
  S.log[d] = o;
  save();
  editD = null;
  render();
}
function qa(k) {
  if (!k || k <= 0) return;
  const d = today(),
    o = S.log[d] || {};
  o.s = (o.s || 0) + k;
  S.log[d] = o;
  S.la = { d, k };
  save();
  render();
}
let clrC = false;
function tidy(d) {
  if (S.log[d] && !Object.keys(S.log[d]).length) delete S.log[d];
}
function undoQ() {
  const a = S.la;
  if (!a) return;
  const o = S.log[a.d];
  if (o) {
    o.s = Math.max(0, (o.s || 0) - a.k);
    if (!o.s) delete o.s;
    tidy(a.d);
  }
  S.la = null;
  save();
  render();
}
function clrS() {
  if (!clrC) {
    clrC = true;
    render();
    return;
  }
  const d = today(),
    o = S.log[d];
  if (o) {
    delete o.s;
    tidy(d);
  }
  S.la = null;
  clrC = false;
  save();
  render();
}
async function sendCv(cv, text) {
  let file = null;
  try {
    const bl = await new Promise((r) => cv.toBlob(r, "image/png"));
    file = new File([bl], "my-badge.png", { type: "image/png" });
  } catch (e) {}
  try {
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], text });
      return;
    }
  } catch (e) {
    if (e && e.name === "AbortError") return;
  }
  showOv(cv.toDataURL("image/png"), text);
}
function shareBadge(i) {
  const o = core(),
    b = badges(o)[i];
  if (!b || !b.ok) return;
  const cv = document.createElement("canvas");
  cv.width = 1080;
  cv.height = 1920;
  const x = cv.getContext("2d"),
    F = "-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif",
    gr = x.createLinearGradient(0, 0, 1080, 1920);
  gr.addColorStop(0, "#2c2c31");
  gr.addColorStop(1, "#101012");
  x.fillStyle = gr;
  x.fillRect(0, 0, 1080, 1920);
  x.fillStyle = "#fc4c02";
  x.fillRect(0, 0, 1080, 18);
  x.textAlign = "center";
  x.font = "800 46px " + F;
  x.fillText("90-DAY CHALLENGE", 540, 200);
  x.beginPath();
  x.arc(540, 800, 360, 0, Math.PI * 2);
  x.fillStyle = "rgba(252,76,2,.14)";
  x.fill();
  x.lineWidth = 14;
  x.strokeStyle = "#fc4c02";
  x.stroke();
  x.font = "340px " + F;
  x.textBaseline = "middle";
  x.fillText(b.e, 540, 800);
  x.textBaseline = "alphabetic";
  x.fillStyle = "#fc4c02";
  x.font = "700 44px " + F;
  x.fillText("BADGE UNLOCKED", 540, 1330);
  x.fillStyle = "#fff";
  x.font = "800 110px " + F;
  x.fillText(b.t, 540, 1460);
  x.fillStyle = "#b4b4be";
  x.font = "600 46px " + F;
  x.fillText(b.d, 540, 1540);
  x.fillStyle = "#6d6d78";
  x.font = "600 36px " + F;
  x.fillText("Day " + o.n + " of 90", 540, 1780);
  sendCv(cv, "Badge unlocked: " + b.t + " (" + b.d + "). Day " + o.n + " of my 90-day challenge.");
}
function unitSeg() {
  return `<div class="seg un"><button data-u="steps" class="${S.un === "km" ? "" : "on"}" onclick="setUn('steps')">Steps</button><button data-u="km" class="${S.un === "km" ? "on" : ""}" onclick="setUn('km')">Km</button></div>`;
}
function setUn(u) {
  if (u === (S.un || "steps")) return;
  const el = $("fs"),
    v = el ? num(el.value) : null;
  S.un = u;
  save();
  if (tab === "home") {
    render();
    return;
  }
  if (el) {
    el.value =
      v == null ? "" : u === "km" ? f2((v * stride()) / 1000) : Math.round((v * 1000) / stride());
    $("fl").textContent = u === "km" ? "Distance (km)" : "Steps";
  }
  document
    .querySelectorAll(".un button")
    .forEach((b) => b.classList.toggle("on", b.dataset.u === u));
}
function qv() {
  const v = num($("qi").value);
  return v == null ? null : S.un === "km" ? Math.round((v * 1000) / stride()) : Math.round(v);
}
/* ---------- share ---------- */
function shareCard() {
  return `<div class="card"><h2>Share your progress</h2><div class="sub" style="margin-bottom:10px">Creates a story-size image you can post or send to friends. Tap any unlocked badge below to share it on its own.</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px"><button style="margin:0" onclick="shareIt('today')">Today</button><button style="margin:0" onclick="shareIt('week')">Week</button><button style="margin:0" onclick="shareIt('all')">Overall</button></div></div>`;
}
function shareData(kind) {
  const o = core(),
    n = o.n,
    A = rows(90),
    sk = (x) => x.s || 0,
    km = (s) => f1((s * stride()) / 1000);
  let big, unit, title, st;
  if (kind === "today") {
    const s = sk(A[n - 1]);
    big = f0(s);
    unit = "steps today";
    title = "TODAY";
    st = [
      [km(s), "km"],
      [f0(s * 0.04), "kcal"],
      [Math.round(Math.min(1, s / o.g) * 100) + "%", "of goal"],
    ];
  } else if (kind === "week") {
    const a = A.slice(Math.max(0, n - 7), n),
      s = sum(a.map(sk));
    big = f0(s);
    unit = "steps this week";
    title = "LAST 7 DAYS";
    st = [
      [km(s), "km"],
      [f0(s / a.length), "avg / day"],
      [a.filter((x) => x.s >= o.g).length + "/" + a.length, "goal days"],
    ];
  } else {
    big = (o.lost >= 0 ? "−" : "+") + f1(Math.abs(o.lost));
    unit = "kg since day 1";
    title = "OVERALL";
    st = [
      [f0(o.tot), "steps"],
      [f1(o.km), "km"],
      [o.cur + "", "day streak"],
    ];
  }
  return {
    big,
    unit,
    title,
    st,
    n,
    text:
      `Day ${n} of my 90-day challenge: ${big} ${unit} · ` +
      st.map((x) => x[0] + " " + x[1]).join(" · "),
  };
}
function rr(x, a, b, w, h, r) {
  x.beginPath();
  x.moveTo(a + r, b);
  x.arcTo(a + w, b, a + w, b + h, r);
  x.arcTo(a + w, b + h, a, b + h, r);
  x.arcTo(a, b + h, a, b, r);
  x.arcTo(a, b, a + w, b, r);
  x.closePath();
  x.fill();
}
function drawCard(d) {
  const cv = document.createElement("canvas");
  cv.width = 1080;
  cv.height = 1920;
  const x = cv.getContext("2d"),
    F = "-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif",
    gr = x.createLinearGradient(0, 0, 1080, 1920);
  gr.addColorStop(0, "#2c2c31");
  gr.addColorStop(1, "#101012");
  x.fillStyle = gr;
  x.fillRect(0, 0, 1080, 1920);
  x.fillStyle = "#fc4c02";
  x.fillRect(0, 0, 1080, 18);
  x.textAlign = "left";
  x.font = "800 46px " + F;
  x.fillText("90-DAY CHALLENGE", 90, 200);
  x.fillStyle = "#b4b4be";
  x.font = "600 40px " + F;
  x.fillText(d.title, 90, 262);
  x.fillStyle = "#46464e";
  rr(x, 90, 340, 900, 20, 10);
  x.fillStyle = "#fc4c02";
  rr(x, 90, 340, Math.max(20, (900 * d.n) / 90), 20, 10);
  x.fillStyle = "#fff";
  x.font = "700 46px " + F;
  x.fillText("Day " + d.n + " of 90", 90, 440);
  x.font = "800 " + (d.big.length > 6 ? 190 : 250) + "px " + F;
  x.fillText(d.big, 90, 880);
  x.fillStyle = "#fc4c02";
  x.font = "700 54px " + F;
  x.fillText(d.unit.toUpperCase(), 90, 968);
  d.st.forEach((s, i) => {
    const px = 90 + i * 310;
    x.fillStyle = "rgba(255,255,255,.08)";
    rr(x, px, 1180, 280, 210, 28);
    x.fillStyle = "#fff";
    x.font = "800 64px " + F;
    x.textAlign = "center";
    x.fillText(s[0], px + 140, 1290);
    x.fillStyle = "#b4b4be";
    x.font = "600 32px " + F;
    x.fillText(s[1], px + 140, 1345);
  });
  x.textAlign = "left";
  x.fillStyle = "#6d6d78";
  x.font = "600 34px " + F;
  x.fillText("Every step counts", 90, 1780);
  return cv;
}
async function shareIt(kind) {
  const d = shareData(kind),
    cv = drawCard(d);
  let file = null;
  try {
    const bl = await new Promise((r) => cv.toBlob(r, "image/png"));
    file = new File([bl], "my-progress.png", { type: "image/png" });
  } catch (e) {}
  try {
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], text: d.text });
      return;
    }
  } catch (e) {
    if (e && e.name === "AbortError") return;
  }
  showOv(cv.toDataURL("image/png"), d.text);
}
function showOv(src, text) {
  let o = $("ov");
  if (o) o.remove();
  o = document.createElement("div");
  o.id = "ov";
  o.dataset.t = text;
  o.innerHTML = `<div class="ovb"><img src="${src}" alt="Progress card"><div class="sub" style="color:#ddd;margin:8px 0">Press and hold the image to save it, then add it to your story.</div><button onclick="msg()">Send as message</button><button class="s" style="width:100%;margin-top:8px" onclick="$('ov').remove()">Close</button></div>`;
  document.body.appendChild(o);
}
function msg() {
  const t = $("ov").dataset.t;
  if (navigator.share) {
    navigator.share({ text: t }).catch(() => {});
  } else window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank");
}
function ed(d) {
  editD = d;
  render();
  window.scrollTo(0, 0);
}
function rm(d) {
  if (delD === d) {
    delete S.log[d];
    delD = null;
    save();
  } else delD = d;
  render();
}
function setT(x) {
  S.th = x;
  save();
  render();
}
function saveC() {
  const sw = num($("csw").value),
    gw = num($("cgw").value),
    goal = num($("cg").value);
  if (!sw || !gw || !goal || !$("cs").value) return;
  S.cfg = { start: $("cs").value, sw, gw, goal, h: num($("ch").value) };
  save();
  tab = "home";
  location.hash = "home";
  render();
}
function imp() {
  try {
    const o = JSON.parse($("im").value);
    if (o && o.cfg && o.log) {
      S = Object.assign({ th: "auto" }, o);
      save();
      tab = "home";
      location.hash = "home";
      render();
    }
  } catch (e) {}
}
go();
