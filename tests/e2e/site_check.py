"""Browser test of the built website. Start it first: cd frontend && npm run build && npm start

python tests/e2e/site_check.py [base_url] [screenshot_dir]
The video is a generated test pattern. With PRISM_STUB=1 the 24 MB encoder is replaced by a tiny random
network so the flow can be tested offline; the temporal head and all reasoning stay real.
"""
import os
import subprocess
import sys

from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000"
OUT = sys.argv[2] if len(sys.argv) > 2 else "/tmp"
CLIP = "/tmp/prism_clip.webm"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=size=640x360:rate=10:duration=40", "-c:v", "libvpx", "-b:v", "500k", CLIP], check=True)


def stub():
    import numpy as np
    import onnx
    from onnx import TensorProto as T, helper as h, numpy_helper as nh
    r = np.random.default_rng(0)
    W = (r.normal(size=(384, 3, 14, 14)) / 14).astype("f4")
    n = [h.make_node("Conv", ["pixel_values", "W"], ["c"], strides=[14, 14]), h.make_node("Reshape", ["c", "s"], ["f"]), h.make_node("Transpose", ["f"], ["p"], perm=[0, 2, 1]),
         h.make_node("ReduceMean", ["p"], ["m"], axes=[1], keepdims=1), h.make_node("Concat", ["m", "p"], ["last_hidden_state"], axis=1)]
    g = h.make_graph(n, "g", [h.make_tensor_value_info("pixel_values", T.FLOAT, [1, 3, 224, 224])], [h.make_tensor_value_info("last_hidden_state", T.FLOAT, [1, 257, 384])],
                     [nh.from_array(W, "W"), nh.from_array(np.array([1, 384, 256]), "s")])
    return h_model(h, g)


def h_model(h, g):
    m = h.make_model(g, opset_imports=[h.make_opsetid("", 17)]); m.ir_version = 8
    return m.SerializeToString()


with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"])
    c = b.new_context(viewport={"width": 1360, "height": 900})
    photos = os.environ.get("PRISM_PHOTOS")  # folder with local copies, for machines that cannot reach Unsplash
    if photos:
        c.route("https://images.unsplash.com/**", lambda r: r.fulfill(path=f"{photos}/{r.request.url.split('/')[3].split('?')[0]}.jpg", headers={"access-control-allow-origin": "*"}))
    if os.environ.get("PRISM_STUB"):
        body = stub()
        c.route("https://huggingface.co/**", lambda r: r.fulfill(body=body, headers={"access-control-allow-origin": "*"}) if r.request.url.endswith(".onnx") else r.abort())
    pg, errs = c.new_page(), []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    for path in ("/", "/activity", "/errors", "/research", "/rsi", "/about", "/analyze"):
        r = pg.goto(BASE + path, wait_until="networkidle"); assert r.status == 200, path
        assert pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"overflow {path}"
        pg.screenshot(path=f"{OUT}/desk{path.replace('/', '_')}.png", full_page=True)
    print("isolated (threads):", pg.evaluate("crossOriginIsolated"))
    pg.locator("select").select_option("Ramen")
    pg.get_by_test_id("file").set_input_files({"name": "notes.txt", "mimeType": "text/plain", "buffer": b"x"})
    assert "Please choose a video file" in pg.locator("[role=alert]:not([id])").first.inner_text()
    pg.get_by_test_id("file").set_input_files(CLIP)
    pg.get_by_role("button", name="Analyze", exact=True).click()
    pg.get_by_text("Analysis complete.").wait_for(timeout=300000)
    pg.get_by_role("heading", name="Procedure timeline").wait_for()
    st = pg.locator("ol button")
    print("steps shown:", st.count())
    if st.count():
        st.first.click(); pg.get_by_text("Amber regions look most like").wait_for(timeout=20000)
    pg.screenshot(path=f"{OUT}/desk_analyzed.png", full_page=True)
    pg.get_by_role("link", name="Mistakes", exact=True).click(); pg.get_by_role("heading", name="Possibly skipped steps").wait_for()
    pg.screenshot(path=f"{OUT}/desk_errors_done.png", full_page=True)
    pg.get_by_role("link", name="Steps", exact=True).click(); pg.get_by_role("heading", name="Step transitions").wait_for()
    pg.screenshot(path=f"{OUT}/desk_activity_done.png", full_page=True)
    pg.goto(BASE + "/", wait_until="networkidle")
    pg.get_by_role("button", name="Correct order", exact=True).click(); pg.get_by_text("Everything looks right").wait_for()
    pg.get_by_role("button", name="Skip a step").click(); pg.get_by_text("Skipped: stir the egg").wait_for()
    pg.get_by_test_id("file").set_input_files(CLIP); pg.wait_for_url("**/analyze"); assert pg.get_by_role("button", name="Analyze", exact=True).is_enabled()
    pg.set_viewport_size({"width": 390, "height": 844})
    for path in ("/", "/analyze", "/research", "/rsi"):
        pg.goto(BASE + path, wait_until="networkidle")
        w = pg.evaluate("[document.documentElement.scrollWidth, innerWidth]"); assert w[0] <= w[1], (path, w)
        pg.screenshot(path=f"{OUT}/mob{path.replace('/', '_')}.png", full_page=True)
    errs = [e for e in errs if "PRISM_Research_Paper" not in e]
    print("console errors:", errs); assert not errs
    print("OK"); b.close()
