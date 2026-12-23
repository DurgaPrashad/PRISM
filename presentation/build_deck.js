// Builds presentation/PRISM_Presentation.pptx. Numbers come from results/summary.json.
const fs = require("fs"), path = require("path"), pptx = require("pptxgenjs");
// optional helper that writes the theme colours into the file; the slides are complete without it
const applyTheme = process.env.APPLY_THEME ? require(process.env.APPLY_THEME).applyTheme : async () => {};
const M = JSON.parse(fs.readFileSync(path.join(__dirname, "../results/summary.json")));
const T = JSON.parse(fs.readFileSync(path.join(__dirname, "text.json")));
const FIG = (n) => path.join(__dirname, "../assets/figures", n + ".png"), SHOT = (n) => path.join(__dirname, "../assets/screenshots", n + ".png");
const fill = (s) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in M)) throw new Error("missing " + k); return M[k]; });
const THEME = { name: "PRISM", headFontFace: "Calibri", bodyFontFace: "Calibri", colors: { dk1: "14213A", lt1: "FFFFFF", dk2: "0F2038", lt2: "F1F5F9", accent1: "2F5D8C", accent2: "E8A33D", accent3: "A9B7C8", accent4: "55637A", accent5: "6F93B8", accent6: "B87410", hlink: "2F5D8C", folHlink: "55637A" } };
const p = new pptx(), C = p.SchemeColor;
p.layout = "LAYOUT_WIDE"; p.title = "PRISM"; p.author = "Durga Prashad"; p.theme = { headFontFace: "Calibri", bodyFontFace: "Calibri" };
const num = { x: 12.3, y: 6.98, w: 0.6, h: 0.3, fontSize: 11, color: C.accent4, align: "right" };
p.defineSlideMaster({ title: "Dark", background: { color: C.text2 }, objects: [
  { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 1.55, w: 7.4, h: 2.1, fontSize: 40, bold: true, color: C.background1, align: "left", valign: "top", margin: 0 }, text: "" } },
  { placeholder: { options: { name: "body", type: "body", x: 0.8, y: 3.8, w: 7.2, h: 2.4, fontSize: 18, color: C.background1, align: "left", valign: "top", margin: 0 }, text: "" } }] });
p.defineSlideMaster({ title: "Content", background: { color: C.background1 }, slideNumber: num, objects: [
  { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.4, w: 12.1, h: 1.0, fontSize: 32, bold: true, color: C.text2, align: "left", valign: "middle", margin: 0 }, text: "" } },
  { text: { text: "PRISM", options: { x: 0.6, y: 6.98, w: 3, h: 0.3, fontSize: 11, color: C.accent4, margin: 0 } } }] });
const S = (i, sec, m = "Content") => { const s = p.addSlide({ masterName: m, sectionTitle: sec }); s.addText(fill(T[i].title), { placeholder: "title" }); s.addNotes(fill(T[i].notes)); return s; };
const tx = (s, t, o) => s.addText(t, Object.assign({ isTextBox: true, margin: 0, fontSize: 16, color: C.text1, valign: "top" }, o));
const list = (s, a, o) => tx(s, a.map((t, i) => ({ text: fill(t), options: { bullet: { indent: 14 }, breakLine: i < a.length - 1, paraSpaceAfter: 8 } })), o);
const card = (s, x, y, w, h, c = C.background2) => s.addShape(p.ShapeType.roundRect, { x, y, w, h, fill: { color: c }, line: { color: c, width: 0 }, rectRadius: 0.06, objectName: "Card" });
const size = (f) => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const img = (s, f, x, y, w, h, alt) => { const [a, b] = size(f), r = Math.min(w / a, h / b); s.addImage({ path: f, x: x + (w - a * r) / 2, y: y + (h - b * r) / 2, w: a * r, h: b * r, altText: alt }); };
const ref = (s, t) => tx(s, t, { x: 1.7, y: 6.98, w: 10.4, h: 0.3, fontSize: 11, color: C.accent4 });
const mark = (s, x, y, k) => [[25, 8, 14], [18, 22, 28], [21, 36, 42, 1], [4, 50, 56]].forEach(([a, b, w, e]) => s.addShape(p.ShapeType.roundRect, { x: x + a * k, y: y + b * k, w: w * k, h: 10 * k, rectRadius: 0.05, fill: { color: e ? C.accent2 : C.background1 }, line: { color: e ? C.accent2 : C.background1, width: 0 }, objectName: "PRISM mark" }));

p.addSection({ title: "Problem" }); p.addSection({ title: "Method" }); p.addSection({ title: "Evidence" });
let s = S(0, "Problem", "Dark"); s.addText(fill(T[0].body), { placeholder: "body" }); mark(s, 8.7, 1.7, 0.06);
// 2 problem
s = S(1, "Problem"); T[1].cards.forEach(([h, b], i) => { const x = 0.6 + i * 3.08; card(s, x, 1.75, 2.85, 2.0); tx(s, h, { x: x + 0.25, y: 1.95, w: 2.4, h: 0.4, fontSize: 20, bold: true, color: C.text2 }); tx(s, b, { x: x + 0.25, y: 2.45, w: 2.4, h: 1.15 }); });
list(s, T[1].list, { x: 0.6, y: 4.2, w: 11.9, h: 2.3, fontSize: 18 });
// 3 related
s = S(2, "Problem"); const hd = (t) => ({ text: t, options: { bold: true, color: C.background1, fill: { color: C.text2 } } });
s.addTable([T[2].head.map(hd), ...T[2].rows.map((r) => r.map((c, j) => ({ text: c, options: { bold: j === 4, fill: { color: j === 4 ? C.background2 : C.background1 } } })))], { x: 0.6, y: 1.6, w: 12.1, colW: [3.1, 2.25, 2.25, 2.25, 2.25], rowH: 0.56, fontSize: 16, color: C.text1, valign: "middle", border: { type: "solid", pt: 0.5, color: "A9B7C8" }, objectName: "Comparison" });
tx(s, fill(T[2].gap), { x: 0.6, y: 5.75, w: 12.1, h: 0.95, fontSize: 18, bold: true, color: C.text2 }); ref(s, T[2].ref);
// 4 architecture
s = S(3, "Method"); img(s, FIG("architecture"), 0.6, 1.4, 12.1, 5.3, "PRISM architecture");
// 5 transformer
s = S(4, "Method"); img(s, FIG("vit"), 0.5, 1.5, 7.6, 2.6, "Vision transformer encoder"); img(s, FIG("causal_attention"), 0.5, 4.1, 4.9, 2.75, "Causal attention pattern"); list(s, T[4].list, { x: 8.4, y: 1.75, w: 4.3, h: 4.8, fontSize: 18 }); ref(s, T[4].ref);
// 6 reasoning
s = S(5, "Method"); img(s, FIG("reasoning"), 0.5, 1.45, 7.7, 3.4, "Task graph reasoning"); list(s, T[5].list, { x: 8.5, y: 1.75, w: 4.2, h: 4.9, fontSize: 18 });
card(s, 0.6, 5.2, 7.5, 1.4); tx(s, fill(T[5].call), { x: 0.85, y: 5.2, w: 7.0, h: 1.4, fontSize: 18, valign: "middle" });
// 7 score
s = S(6, "Method"); img(s, FIG("error_score"), 0.5, 1.45, 7.7, 3.3, "Error score"); list(s, T[6].list, { x: 8.5, y: 1.65, w: 4.2, h: 3.2, fontSize: 16 });
card(s, 0.6, 5.0, 12.1, 1.75); tx(s, [{ text: "Worked example, not a PRISM result: ", options: { bold: true } }, { text: T[6].ex }], { x: 0.85, y: 5.0, w: 11.6, h: 1.75, valign: "middle" });
// 8 data
s = S(7, "Evidence"); T[7].stats.forEach(([n, l], i) => { const y = 1.65 + i * 1.28; tx(s, fill(n), { x: 0.6, y, w: 2.2, h: 1.0, fontSize: 44, bold: true, color: C.accent1, valign: "middle" }); tx(s, fill(l), { x: 2.9, y, w: 3.4, h: 1.0, valign: "middle" }); });
card(s, 6.9, 1.65, 5.8, 4.95); tx(s, "How we test", { x: 7.2, y: 1.85, w: 5.2, h: 0.4, fontSize: 20, bold: true, color: C.text2 }); list(s, T[7].list, { x: 7.2, y: 2.4, w: 5.2, h: 4.1 }); ref(s, T[7].ref);
// 9 results
s = S(8, "Evidence"); const L = [["Next-step mismatch (PREGO-style)", M.DetPrego], ["Prototype threshold (EgoPED-style)", M.DetEgoped], ["Surprise only", M.DetSeq], ["Prototype only", M.DetProto], ["Graph only", M.DetGraph], ["PRISM", M.DetAUC]].reverse();
s.addChart(p.ChartType.bar, [{ name: "AUROC", labels: L.map((x) => x[0]), values: L.map((x) => +x[1]) }], { x: 0.5, y: 1.45, w: 7.4, h: 4.9, barDir: "bar", chartColors: ["E8A33D", "2F5D8C", "2F5D8C", "2F5D8C", "A9B7C8", "A9B7C8"], barGapWidthPct: 45, showTitle: true, title: "Wrong step vs. correct step, AUROC % (50 = chance)", titleFontSize: 14, titleColor: "14213A", titleFontFace: "+mn-lt", showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0.0", dataLabelFontSize: 14, dataLabelColor: "14213A", dataLabelFontFace: "+mn-lt", catAxisLabelFontSize: 13, catAxisLabelColor: "14213A", catAxisLabelFontFace: "+mn-lt", valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 100, valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: false, altText: "AUROC by method" });
list(s, T[8].list, { x: 8.3, y: 1.65, w: 4.4, h: 4.9, fontSize: 17 });
// 10 app + conclusion
s = S(9, "Evidence"); img(s, SHOT("dashboard"), 0.6, 1.5, 6.9, 5.2, "PRISM website after an analysis"); T[9].blocks.forEach(([h, a], i) => { const y = 1.5 + i * 1.78; tx(s, h, { x: 7.9, y, w: 4.8, h: 0.38, fontSize: 20, bold: true, color: C.text2 }); list(s, a, { x: 7.9, y: y + 0.44, w: 4.8, h: 1.3, fontSize: 15 }); });
(async () => { const f = path.join(__dirname, "PRISM_Presentation.pptx"); await p.writeFile({ fileName: f }); await applyTheme(f, THEME); })();
