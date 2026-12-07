/* Home price builder: job pills, room tiles, area stepper, office frequency. Feeds the form's service select and adds the
   choice to the description that is sent; the same choice appears in the forms as editable fields. Without JS the page shows the static starting price. */
(() => {
  "use strict";
  const box = document.getElementById("cena"), data = document.getElementById("builder-data");
  if (!box || !data) return;
  const B = JSON.parse(data.textContent);
  const $ = (s) => box.querySelector(s), $$ = (s) => Array.from(box.querySelectorAll(s));
  const forms = Array.from(document.querySelectorAll("[data-lead-form]"));
  const n = {};
  B.rooms.forEach((r) => { n[r.key] = r.start; });
  let job = "reg", area = 50, freq = B.freqs[1], choice = "";
  const money = (v) => B.fmt.replace("{n}", v);
  const price = () => {
    if (job === "off") return B.office;
    if (job === "reg") return money(B.regular[Math.min(3, Math.max(1, n.istaba)) - 1]);
    return money(Math.max(B.min, area * B.rate));
  };
  const details = () => {
    if (job === "off") return [area + " m²", freq.toLowerCase()];
    const out = B.rooms.filter((r) => n[r.key]).map((r) => n[r.key] + " " + (n[r.key] === 1 ? r.one : r.many));
    if (job !== "reg") out.push(area + " m²");
    return out;
  };
  const draw = (fill) => {
    const j = B.jobs[job];
    $$("[data-job]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.job === job)));
    $$(".room").forEach((el) => {
      const r = B.rooms.find((x) => x.key === el.dataset.room), c = n[r.key];
      el.classList.toggle("on", c > 0);
      el.querySelector(".count").textContent = c;
      el.querySelector(".tile").setAttribute("aria-label", r.name + ", " + B.chosen + ": " + c + ". " + B.add);
    });
    $(".rooms").hidden = job === "off";
    $(".freq").hidden = job !== "off";
    $(".area").hidden = job === "reg";
    $(".roomsnote").hidden = job !== "reg";
    $("#m2").textContent = area + " m²";
    const p = $("#price");
    p.classList.toggle("words", job === "off");
    p.textContent = price();
    $("#how").textContent = job === "reg" || job === "off" ? j.line : area * B.rate < B.min ? B.minimum : area + " m² × " + B.rate + " €/m²";
    if (!fill) return;
    choice = [j.line].concat(details(), job === "off" ? [] : [price()]).join(", ");
    forms.forEach((f) => { f.elements.service.value = j.option; });
    sync();
    $$(".freq .chip").forEach((c) => c.setAttribute("aria-pressed", String(c.textContent === freq)));
  };
  // The same choice as real, editable fields inside each form (phones show the form above the builder). The inputs have no
  // name attribute on purpose: the payload keeps its fields and the choice travels inside the description.
  const clampArea = (v) => Math.min(500, Math.max(15, Math.round(v) || 15));
  const setRoom = (r, v) => { n[r.key] = Math.min(r.max, Math.max(0, v)); draw(true); };
  const el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; };
  const btn = (text, label, fn) => { const x = el("button", "picks__btn", text); x.type = "button"; x.setAttribute("aria-label", label); x.addEventListener("click", fn); return x; };
  const panels = forms.map((f) => {
    const set = el("fieldset", "picks field--wide");
    set.hidden = true;
    set.append(el("legend", "picks__h", B.sel_h));
    const rooms = el("div", "picks__rooms"), outs = {};
    B.rooms.forEach((r) => {
      const row = el("div", "picks__row");
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", r.name);
      const out = el("output", "picks__n");
      outs[r.key] = out;
      const ctl = el("span", "picks__ctl");
      ctl.append(btn("−", B.remove + ": " + r.name, () => setRoom(r, n[r.key] - 1)), out, btn("+", B.add + ": " + r.name, () => setRoom(r, n[r.key] + 1)));
      row.append(el("span", "picks__name", r.name), ctl);
      rooms.append(row);
    });
    const areaRow = el("div", "picks__row");
    const input = el("input", "picks__area");
    input.type = "number"; input.inputMode = "numeric"; input.min = 15; input.max = 500; input.step = 1;
    input.id = f.id + "-m2";
    const lbl = el("label", "picks__name", B.area + ", m²");
    lbl.htmlFor = input.id;
    input.addEventListener("input", () => { const v = Number(input.value); if (v >= 15 && v <= 500) { area = Math.round(v); draw(true); } });
    input.addEventListener("change", () => { const v = clampArea(Number(input.value)); input.value = v; if (v !== area) { area = v; draw(true); } });
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); input.blur(); } });
    const actl = el("span", "picks__ctl");
    actl.append(btn("−", B.less, () => { area = clampArea(area - 5); draw(true); }), input, btn("+", B.more, () => { area = clampArea(area + 5); draw(true); }));
    areaRow.append(lbl, actl);
    const freqRow = el("div", "picks__row field");
    const sel = el("select", "picks__freq");
    sel.id = f.id + "-freq";
    B.freqs.forEach((x) => sel.append(el("option", "", x)));
    const flbl = el("label", "picks__name", B.freq_lbl);
    flbl.htmlFor = sel.id;
    sel.addEventListener("change", (e) => { e.stopPropagation(); freq = sel.value; draw(true); });
    freqRow.append(flbl, sel);
    const total = el("p", "picks__price");
    total.setAttribute("aria-live", "polite");
    const value = el("b");
    total.append(el("span", "", B.price_lbl), value);
    set.append(rooms, areaRow, freqRow, total);
    f.querySelector(".field--desc").before(set);
    return { set, rooms, outs, areaRow, input, freqRow, sel, value };
  });
  const sync = () => panels.forEach((p) => {
    p.set.hidden = !choice;
    p.rooms.hidden = job === "off";
    p.areaRow.hidden = job === "reg";
    p.freqRow.hidden = job !== "off";
    B.rooms.forEach((r) => { p.outs[r.key].textContent = n[r.key]; });
    if (document.activeElement !== p.input) p.input.value = area;
    p.sel.value = freq;
    p.value.textContent = price();
  });
  forms.forEach((f) => {
    // fires whenever site.js reads the form: the choice travels inside the description field
    f.addEventListener("formdata", (e) => {
      if (!choice) return;
      e.formData.set("description", [e.formData.get("description"), B.choice + ": " + choice].filter(Boolean).join("\n"));
    });
    f.elements.service.addEventListener("change", () => {
      const key = Object.keys(B.jobs).find((k) => B.jobs[k].option === f.elements.service.value);
      if (key) { job = key; draw(true); } else { choice = ""; sync(); }
    });
  });
  $$("[data-job]").forEach((b) => b.addEventListener("click", () => { job = b.dataset.job; draw(true); }));
  $$(".room").forEach((el) => {
    const r = B.rooms.find((x) => x.key === el.dataset.room), tile = el.querySelector(".tile");
    tile.addEventListener("click", () => { n[r.key] = n[r.key] >= r.max ? 0 : n[r.key] + 1; draw(true); });
    el.querySelector(".less").addEventListener("click", () => { n[r.key] = Math.max(0, n[r.key] - 1); draw(true); if (!n[r.key]) tile.focus(); });
  });
  $$(".step").forEach((b) => b.addEventListener("click", () => { area = Math.min(500, Math.max(15, area + Number(b.dataset.d))); draw(true); }));
  $$(".freq .chip").forEach((b) => b.addEventListener("click", () => {
    freq = b.textContent;
    draw(true);
  }));
  $(".tofm").addEventListener("click", (e) => {
    e.preventDefault();
    draw(true);
    panels[0].set.scrollIntoView({ block: "center" });
  });
  draw(false);
})();
