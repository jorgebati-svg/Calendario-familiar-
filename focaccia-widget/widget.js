// Focaccia calculator. The same formulas as the website: people, flour or pans in, grams out.
// The motif: a pan from above, cut into 1 piece for each person that the dough feeds.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const P = (light, dark) => ({ light, dark });
const GROUND = P("#FFFFFF", "#1B1D1F"), TRAY = P("#D9DDDC", "#3E4246"), INK = P("#16181A", "#ECEEEF"), GRAY = P("#4A4E52", "#B9BDC1");
const ORANGE = P("#FF7A1A", "#FF8A3D"), ON_ORANGE = "#16181A";

// Baker's percentages
const WATER = 78, SALT = 2.2, OIL = 5, LOAD = 0.55;
const PROOFS = { same: { name: "Same-day", yeast: 1.2, time: "3–4 h" }, night: { name: "Overnight", yeast: 0.5, time: "10–12 h" }, cold: { name: "Cold retard", yeast: 0.2, time: "24–48 h, fridge" } };
const SERVINGS = { Snack: 90, "Side dish": 150, "Main meal": 250 };
const AMOUNTS = { people: { name: "People", min: 1, max: 20, step: 1 }, flour: { name: "Flour", min: 100, max: 2000, step: 50 }, pans: { name: "Pans", min: 1, max: 6, step: 1 } };

// "33 x 23" is a rectangular pan, "30" a round one. Anything else: the usual pan
const panOf = text => {
  const n = (String(text ?? "").replace(/,/g, ".").match(/\d+(\.\d+)?/g) ?? []).map(Number).filter(v => v >= 5 && v <= 100);
  if (n.length >= 2) return { area: n[0] * n[1], name: n[0] + " × " + n[1] + " cm" };
  if (n.length === 1) return { area: Math.PI * (n[0] / 2) ** 2, name: n[0] + " cm round" };
  return { area: 33 * 23, name: "33 × 23 cm" };
};

const recipe = ctx => {
  const s = ctx.state, set = settingsOf(ctx), each = SERVINGS[set.option] ?? 150, pan = panOf(set.text), yeast = PROOFS[s.proof]?.yeast ?? 1;
  const percent = 100 + WATER + SALT + OIL + yeast;
  const flour = s.by === "flour" ? s.flour : (s.by === "pans" ? pan.area * LOAD * s.pans : s.people * each) / percent * 100;
  const total = flour * percent / 100;
  return { total, pan, pans: s.by === "pans" ? s.pans : Math.max(1, Math.round(total / (pan.area * LOAD))), feeds: Math.max(1, Math.round(total / each)), rows: [["Flour", 100], ["Water", WATER], ["Salt", SALT], ["Olive oil", OIL], ["Yeast", yeast]].map(([name, p]) => ({ name, p, g: flour * p / 100 })) };
};

const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const grams = (g, ctx) => new Intl.NumberFormat(ctx.locale, { maximumFractionDigits: g < 10 ? 1 : 0 }).format(g) + " g";

const panDrawing = (w, h, n) => {
  const pad = 4, gap = 2, iw = w - 2 * pad, ih = h - 2 * pad, lines = Math.max(n > 3 && ih >= 60 ? 2 : 1, Math.min(n, Math.round(Math.sqrt(n * ih / iw))));
  const ph = (ih - (lines - 1) * gap) / lines, cut = Array.from({ length: lines }, (_, i) => Math.floor((n + i) / lines));
  return ZStack({ width: w, height: h, label: "Pan cut into " + n + (n === 1 ? " piece" : " pieces") }, RoundedRectangle({ radius: 10, fill: TRAY }),
    VStack({ spacing: gap }, cut.map(k => HStack({ spacing: gap }, Array.from({ length: k }, () => RoundedRectangle({ radius: Math.min(6, ph / 4), fill: ORANGE, width: (iw - (k - 1) * gap) / k, height: ph, accentable: true }))))));
};

widget = {
  layout: 2,
  settings: {
    option: { title: "Serving size", type: "list", choices: ["Snack", "Side dish", "Main meal"], default: "Side dish" },
    text: { title: "Pan size in cm", type: "text", default: "33 x 23" },
  },
  initialState: { by: "people", people: 6, flour: 500, pans: 1, proof: "" },
  leftOut: { small: ["measure", "proof"], medium: ["measure", "proof"] },
  actions: {
    step(ctx, { way }) { const s = ctx.state, a = AMOUNTS[s.by]; s[s.by] = Math.max(a.min, Math.min(a.max, s[s.by] + way * a.step)); },
    measure(ctx, { by }) { ctx.state.by = by; },
    proof(ctx, { id }) { ctx.state.proof = ctx.state.proof === id ? "" : id; },   // a second tap goes back to the standard 1%
  },
  render(ctx) {
    const W = ctx.width, f = ctx.family, s = ctx.state, r = recipe(ctx), a = AMOUNTS[s.by], amount = s[s.by];
    const card = { containerBackground: { linear: [GROUND, GROUND] }, tint: ORANGE, color: INK, lineGap: 3, padding: 4, spacing: 0, align: "leading", ...FULL };
    const gap = Spacer({ minLength: 8 });

    const label = s.by === "pans" ? amount + (amount === 1 ? " focaccia pan" : " focaccia pans") : s.by === "flour" && f === "small" ? grams(amount, ctx) + " flour" : "Focaccia for " + r.feeds;
    const hero = (font, small = 15) => VStack({ align: "leading", spacing: 2, maxWidth: "infinity", frameAlign: "leading" },
      t(label, small, "regular", { color: GRAY, contentTransition: "numericText" }), t(grams(r.total, ctx), font, "bold", { contentTransition: "numericText", accentable: true }));

    const what = s.by === "flour" ? "flour" : a.name.toLowerCase();
    const step = (way, size) => Button({ action: "step", args: { way }, hidden: way < 0 ? amount <= a.min : amount >= a.max },
      Icon(way < 0 ? "minus" : "plus", { label: (way < 0 ? "Less " : "More ") + what, font: 17, weight: "bold", color: way < 0 ? INK : ON_ORANGE, height: 36, ...size, background: way < 0 ? TRAY : ORANGE, clip: "capsule" }));
    const stepper = size => HStack({ spacing: 8 }, step(-1, size), step(1, size));

    const pick = (name, on, action, args) => Button({ action, args, maxWidth: "infinity" },
      t(name, 13, "semibold", { color: on ? GROUND : INK, height: 32, maxWidth: "infinity", background: on ? INK : "clear", border: { color: on ? INK : { color: INK, opacity: 0.2 }, width: 1 }, clip: "capsule", label: name + (on ? ", selected" : "") }));
    const measures = HStack({ spacing: 8, margin: { horizontal: -4 } }, Object.entries(AMOUNTS).map(([by, m]) => pick(m.name, s.by === by, "measure", { by })));
    const proofs = HStack({ spacing: 8, margin: { horizontal: -4 } }, Object.entries(PROOFS).map(([id, p]) => pick(p.name, s.proof === id, "proof", { id })));

    const row = (name, value, font, height, percent) => HStack({ spacing: 8, height, maxWidth: "infinity" }, t(name, font, "regular", { color: GRAY, maxWidth: "infinity", frameAlign: "leading" }),
      percent ? t(percent, font, "regular", { color: GRAY, monospacedDigit: true }) : null, t(value, font, "semibold", { monospacedDigit: true, contentTransition: "numericText", ...(percent ? { width: 72, frameAlign: "trailing" } : {}) }));
    const rows = (font, height, percent) => VStack({ spacing: 0, maxWidth: "infinity" }, r.rows.map(x => row(x.name, grams(x.g, ctx), font, height, percent && new Intl.NumberFormat(ctx.locale).format(x.p) + "%")));

    if (f === "small") return VStack(card, hero(28, 13), gap, HStack({ margin: { horizontal: -4 } }, panDrawing(W - 32, 22, r.feeds)), gap,
      HStack({ margin: { horizontal: -4, bottom: -4 } }, stepper({ maxWidth: "infinity" })));

    if (f === "medium") return HStack({ ...card, align: "top", spacing: 20 },
      VStack({ align: "leading", spacing: 0, width: 138, maxHeight: "infinity" }, hero(28), gap, HStack({ margin: { leading: -4 } }, panDrawing(142, 20, r.feeds)), gap, HStack({ margin: { leading: -4, bottom: -4 } }, stepper({ width: 67 }))),
      VStack({ spacing: 0, ...FULL }, rows(13, 24)));

    const top = [HStack({ margin: { top: -4 } }, measures), gap, HStack({ spacing: 8 }, hero(34), HStack({ margin: { trailing: -4 } }, stepper({ width: 48, height: 40 })))];
    const tray = (w, h) => HStack({ margin: { horizontal: -4 } }, panDrawing(w, h, r.feeds));

    if (f === "large") return VStack(card, top, gap, tray(W - 32, 30), gap, rows(15, 26), gap, HStack({ margin: { bottom: -4 } }, proofs));

    // The oven guide for a classic focaccia, in the units of the iPhone
    const bake = [["Pans", r.pans + " of " + r.pan.name], ["Proof", PROOFS[s.proof]?.time ?? "Until doubled"], ["Oven", ctx.units.temperature === "fahrenheit" ? "425–450 °F" : "220–230 °C"], ["Bake", "20–25 min"]];
    const guide = VStack({ align: "leading", spacing: 0, maxWidth: "infinity" }, t("Bake it", 17, "semibold", { height: 28 }), bake.map(([name, value]) => row(name, value, 15, 24)));
    if (f === "extraWide") {
      const half = (W - 32 - 40) / 2;
      return HStack({ ...card, spacing: 32, align: "top" }, VStack({ align: "leading", spacing: 0, width: half, maxHeight: "infinity" }, top, gap, tray(half + 8, 120), gap, HStack({ margin: { bottom: -4 } }, proofs)),
        VStack({ align: "leading", spacing: 0, ...FULL }, rows(15, 34, true), gap, guide));
    }
    return VStack(card, top, gap, tray(W - 32, 72), gap, rows(15, 26, true), gap, proofs, gap, guide);
  },
  extraWide: ctx => widget.render(ctx),
};
