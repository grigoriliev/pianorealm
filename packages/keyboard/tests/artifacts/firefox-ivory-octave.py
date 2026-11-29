"""Compare the local Top-down prototype and its SVG download against Ivory."""

from base64 import b64encode
import json
from pathlib import Path
import re
import subprocess
import sys
import time

from firefox import run_firefox


package = Path(__file__).resolve().parents[2]
demo = package / "demo"
ivory = package.parents[1] / "demo" / "ivory-piano-face"


def build_fixture(scratch, bundled=False):
    standalone = (ivory / "piano_88_demo.html").read_bytes()
    reference = re.search(rb'<script type="module">(.*?)</script>', standalone, re.S)
    assert reference and b"customElements.define" in reference[1], "Missing standalone Ivory component"
    html = (demo / "ivory-octave.html").read_bytes()
    html = html.replace(b'<script type="module" src="./ivory-octave.ts"></script>', b"")
    if bundled:
        artifact = package / "dist/pianorealm-keyboard.umd.min.js"
        assert artifact.is_file(), "Run npm run build before checking bundled Ivory"
        scripts = (f'<script src="{artifact.as_uri()}"></script>'.encode()
                   + b'<script type="module">' + Path(__file__).with_name("ivory-bundled-fixture.js").read_bytes() + b"</script>")
    else:
        asset_dir = ivory / "piano_full"
        manifest = json.loads((asset_dir / "octave-manifest.json").read_text())
        pngs = sorted({"octave.png", *(key[field] for key in manifest["keys"] for field in ("atlas", "cavity"))})
        assets = {name: b64encode((asset_dir / name).read_bytes()).decode() for name in pngs}
        entry = scratch / "entry.ts"
        entry.write_text(f'import {json.dumps(str(demo / "ivory-octave.ts"))};\n'
                         f'export {{ PianoKeyboard }} from {json.dumps(str(package / "src/index.ts"))};\n')
        bundle = scratch / "bundle.js"
        subprocess.run([
            package / "node_modules/.bin/esbuild", entry,
            "--bundle", "--format=iife", "--global-name=IvoryTest", f"--outfile={bundle}",
        ], check=True)
        scripts = (b"<script>" + bundle.read_bytes() + b"</script>"
                   + b'<script type="module">const assets = ' + json.dumps(assets).encode() + b";\n"
                   + Path(__file__).with_name("ivory-benchmark.js").read_bytes() + b"\n"
                   + Path(__file__).with_name("ivory-octave-fixture.js").read_bytes() + b"</script>")
    html = html.replace(
        b"</body>",
        b'<div style="width:1464px"><reference-piano id="reference" start-note="C4" end-note="B4"'
        b' key-width="209"></reference-piano></div>'
        b'<script type="module">' + reference[1] + b"</script>" + scripts + b"</body>",
    )
    fixture = scratch / "fixture.html"
    fixture.write_bytes(html)
    return fixture


def verify(driver, url):
    driver.call("WebDriver:Navigate", url=url)
    deadline = time.monotonic() + 55
    while time.monotonic() < deadline:
        state = driver.evaluate(
            f"return location.href === {json.dumps(url)} && document.body "
            "? [document.body.dataset.failure, document.body.dataset.pass] : null;"
        )
        if state:
            error, summary = state
            assert not error, error
            if summary:
                print(summary, flush=True)
                return
        time.sleep(0.2)
    raise RuntimeError("Ivory parity checks timed out")


def capture(driver, mode, index):
    sizing = driver.call("WebDriver:ExecuteAsyncScript", args=[mode, index], script="""
        window.showIvoryFrame(arguments[0], arguments[1]).then(arguments[2]);
    """)["value"]
    return sizing, driver.call("WebDriver:TakeScreenshot", full=False)["value"]


def compare_captures(driver, actual, ivory, sizing):
    result = driver.call("WebDriver:ExecuteAsyncScript", args=[actual, ivory, sizing["width"], sizing["height"]], script="""
        const [actual, ivory, width, height, done] = arguments;
        async function crop(data) {
            const image = new Image();
            image.src = 'data:image/png;base64,' + data;
            await image.decode();
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(image, 0, 0);
            return ctx.getImageData(0, 0, width, height).data;
        }
        Promise.all([crop(actual), crop(ivory)]).then(([a, b]) => {
            let pixels = 0;
            let max = 0;
            for (let i = 0; i < a.length; i += 4) {
                const delta = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]),
                    Math.abs(a[i + 2] - b[i + 2]), Math.abs(a[i + 3] - b[i + 3]));
                if (delta) pixels++;
                max = Math.max(max, delta);
            }
            done({pixels, max});
        }, error => done({error: String(error)}));
    """)["value"]
    assert "error" not in result, result
    return result


def compare_mounted_capture(driver, direct_svg=True):
    for index in range(5):
        sizing, ivory = capture(driver, "reference", index)
        _, canvas = capture(driver, "canvas", index)
        result = compare_captures(driver, canvas, ivory, sizing)
        assert not result["pixels"], (sizing, result)
        print(f"PASS on-screen {sizing['label']} at DPR {sizing['dpr']}", flush=True)
        if direct_svg and sizing["label"] == "held":
            _, svg = capture(driver, "svg", index)
            result = compare_captures(driver, svg, ivory, sizing)
            print(f"Direct SVG control at DPR {sizing['dpr']}: {result}", flush=True)


def check(driver, directory):
    bundled = "--bundled" in sys.argv
    fixture = build_fixture(directory, bundled).as_uri()
    session = driver.call("WebDriver:NewSession", capabilities={"alwaysMatch": {}})
    print("Firefox", session["capabilities"]["browserVersion"], flush=True)
    driver.call("Marionette:SetContext", value="chrome")
    assert driver.evaluate(
        'Services.io.offline = true; Services.prefs.setIntPref("ui.prefersReducedMotion", 0);'
        'Services.prefs.setStringPref("layout.css.devPixelsPerPx", "1.0"); return Services.io.offline;'
    )
    driver.call("Marionette:SetContext", value="content")
    driver.call("WebDriver:SetWindowRect", width=1600, height=900)
    benchmark = "--benchmark" in sys.argv
    if not benchmark and not bundled:
        verify(driver, fixture)
    for dpr in (1, 2):
        driver.call("Marionette:SetContext", value="chrome")
        driver.evaluate(f'Services.prefs.setStringPref("layout.css.devPixelsPerPx", "{dpr}.0");')
        driver.call("Marionette:SetContext", value="content")
        if benchmark:
            verify(driver, f"{fixture}?dpr={dpr}&range=full&benchmark=1")
            continue
        for range_name in ("full", "two-octaves", "octave", "partial", "black-ends"):
            if bundled and range_name == "partial":
                continue
            verify(driver, f"{fixture}?dpr={dpr}&range={range_name}")
            compare_mounted_capture(driver, direct_svg=not bundled)


if __name__ == "__main__":
    if not (ivory / "piano_88_demo.html").is_file():
        raise SystemExit("This optional check needs the local demo/ivory-piano-face reference.")
    if len(sys.argv) >= 3 and sys.argv[1] == "--build-fixture":
        build_fixture(Path(sys.argv[2]), "--bundled" in sys.argv)
    else:
        run_firefox(check)
