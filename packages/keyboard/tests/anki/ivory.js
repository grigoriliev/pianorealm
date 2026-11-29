(name => {
    window.ivoryReviewerCheck = null;
    window.ivoryReviewerSvg = null;
    const Keyboard = Pianorealm.Keyboard;
    const container = document.querySelector('#qa').appendChild(document.createElement('section'));
    const fullSeams = Array.from({ length: 8 }, (_, index) => {
        const x = 410 + 1464 * index;
        const c = 24 + 12 * index;
        return [[x - 12.75, 540.25, c - 1], [x + 0.25, 540.25, null], [x + 12.25, 540.25, c]];
    }).flat();
    const fixtures = {
        partial: {
            range: { from: 63, to: 66 }, width: 349.5, nativeWidth: 844,
            notes: [64, 66], patches: [[300, 620, 22, 115], [605, 370, 28, 95]],
            // Playable centers, context whites, the F-sharp cap silhouette and the E–F seam.
            probes: [[198.25, 230.25, 63], [310.25, 580.25, 64], [520.25, 580.25, 65], [617.25, 220.25, 66],
                [90.25, 640.25, null], [713.25, 640.25, null], [570.25, 220.25, null], [572.25, 220.25, 66],
                [618.25, 415.25, 66], [618.25, 430.25, null], [618.25, 465.25, 65], [422.25, 700.25, null]],
            overlays: { E4: [{ type: 'circle', size: 44, depth: 0.69, color: '#23c6ec' }] },
        },
        full: {
            range: { from: 21, to: 108 }, width: 759.5, nativeWidth: 10868,
            notes: [21, 24, 61, 64, 71, 72, 85, 108], batch: [21, 61, 71, 85],
            patches: [[68, 620, 70, 115], [480, 620, 70, 115], [4977, 350, 60, 115], [5294, 620, 70, 115],
                [6129, 620, 70, 115], [6336, 620, 70, 115], [7905, 350, 60, 115], [10728, 620, 70, 115]],
            probes: [[25.25, 540.25, 21], [10842.75, 540.25, 108], [-0.25, 540.25, null], [10868.25, 540.25, null], ...fullSeams],
            overlays: {
                A0: [{ type: 'circle', size: 44, depth: 0.69, color: '#23c6ec' }],
                C8: [{ type: 'circle', size: 44, depth: 0.69, color: '#e22177' }],
            },
        },
    };
    const { range, width, nativeWidth, notes, batch, patches, probes, overlays } = fixtures[name];
    const expectedColors = Object.values(overlays).flat().map(overlay => overlay.color);
    const size = (width, nativeWidth) => ({ mode: 'fixed', width, height: width * 750 / nativeWidth });
    const options = { skin: 'ivory', range, labels: { mode: 'note' }, overlays };
    const piano = new Keyboard({ ...options, container, sizing: size(width, nativeWidth), animation: { enabled: false } });
    const require = (condition, message) => { if (!condition) throw Error(message); };
    const same = (a, b) => a.length === b.length && a.every((value, index) => value === b[index]);

    function hits(canvas, nativeWidth, points) {
        const bounds = canvas.getBoundingClientRect();
        const scale = bounds.width / nativeWidth;
        return points.map(([x, y]) => piano.getNoteAtPoint(bounds.left + x * scale, bounds.top + y * scale));
    }

    async function drawSvg(root, width, height) {
        const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)], { type: 'image/svg+xml' }));
        try {
            const image = new Image();
            image.src = url;
            await image.decode();
            const native = document.createElement('canvas');
            native.width = image.naturalWidth;
            native.height = image.naturalHeight;
            native.getContext('2d').drawImage(image, 0, 0);
            const fitted = document.createElement('canvas');
            fitted.width = width;
            fitted.height = height;
            const context = fitted.getContext('2d');
            context.drawImage(native, 0, 0, width, height);
            return context.getImageData(0, 0, width, height).data;
        } finally {
            URL.revokeObjectURL(url);
        }
    }

    async function check() {
        await piano.whenReady();
        const canvas = container.querySelector('canvas');
        const svg = container.querySelector('svg');
        const labelCount = range.to - range.from + 1;
        require(canvas?.width > 0 && svg?.getAttribute('viewBox') === `0 0 ${nativeWidth} 750`, 'Ivory Canvas and SVG mount');
        if (name === 'full') {
            const bounds = canvas.getBoundingClientRect();
            require(bounds.left >= 0 && bounds.right <= document.documentElement.clientWidth, 'Full range fits within the reviewer');
        }
        const liveOverlays = [...svg.querySelectorAll('[data-layer="overlays"] circle')];
        require(svg.querySelectorAll('[data-layer="labels"] text').length === labelCount
            && same(liveOverlays.map(circle => circle.getAttribute('fill')), expectedColors)
            && liveOverlays.every(circle => circle.getBoundingClientRect().width > 0), 'Live labels and overlays');
        require(matchMedia('(prefers-reduced-motion: no-preference)').matches, 'Expected motion preference');

        const expected = probes.map(([, , note]) => note);
        const checkHits = () => {
            const actual = hits(canvas, nativeWidth, probes);
            require(same(actual, expected), 'Photographed hits: ' + JSON.stringify(actual));
            return actual;
        };
        const photographedHits = checkHits();
        const context = canvas.getContext('2d');
        const samples = () => patches.map(([x, y, w, h]) => context.getImageData(
            Math.floor(x * canvas.width / nativeWidth), Math.floor(y * canvas.height / 750),
            Math.ceil(w * canvas.width / nativeWidth), Math.ceil(h * canvas.height / 750),
        ).data);
        const pixels = () => context.getImageData(0, 0, canvas.width, canvas.height).data;
        const rest = samples();
        const restPixels = pixels();
        piano.setPressedKeys(notes);
        const held = samples();
        const heldPixels = pixels();
        require(held.every((pose, index) => !same(pose, rest[index])), 'Each chord key changes at the pressed endpoint');
        piano.clearPressedKeys();
        piano.setOptions({ animation: { enabled: true } });

        const initialNotes = new Set(batch);
        const later = notes.filter(note => !initialNotes.has(note));
        function observeTravel(from, to, advance) {
            return new Promise((resolve, reject) => {
                const intermediate = notes.map(() => 0);
                let staggered = false;
                const deadline = performance.now() + 3000;
                function nextFrame() {
                    try {
                        const current = samples();
                        for (const [index, patch] of current.entries()) {
                            if (!same(patch, from[index]) && !same(patch, to[index])) intermediate[index]++;
                        }
                        checkHits();
                        if (advance && notes.some((note, index) => initialNotes.has(note) && intermediate[index] > 0)) {
                            staggered = notes.every((note, index) => initialNotes.has(note) || same(current[index], from[index]));
                            advance();
                            advance = undefined;
                        }
                        if (current.every((patch, index) => same(patch, to[index]))) return resolve({ intermediate, staggered });
                        require(performance.now() < deadline, 'Ivory travel did not settle');
                        requestAnimationFrame(nextFrame);
                    } catch (error) { reject(error); }
                }
                requestAnimationFrame(nextFrame);
            });
        }

        piano.setPressedKeys(batch ?? notes);
        const press = await observeTravel(rest, held, batch && (() => piano.setPressedKeys(notes)));
        piano.setPressedKeys(batch ? later : []);
        const release = await observeTravel(held, rest, batch && (() => piano.clearPressedKeys()));
        require([...press.intermediate, ...release.intermediate].every(count => count > 0),
            `Missing intermediate frames (press ${press.intermediate}, release ${release.intermediate})`);
        require(!batch || (press.staggered && release.staggered), 'Observe the first batch moving while the second stays put');

        piano.setOptions({ animation: { enabled: false } });
        piano.setPressedKeys(notes);
        const exporting = Keyboard.renderToSVGAsync({ ...options, pressedKeys: piano.getPressedKeys(), idPrefix: 'anki-ivory-' + name });
        piano.clearPressedKeys();
        const xml = await exporting;
        const exported = new DOMParser().parseFromString(xml, 'image/svg+xml').documentElement;
        require(exported.localName === 'svg' && !exported.querySelector('script')
            && exported.querySelector('[data-ivory-texture][href^="data:image/png;base64,"]'), 'Scriptless SVG with embedded Ivory pixels');
        const exportedOverlays = [...exported.querySelectorAll('[data-layer="overlays"] circle')];
        require(same(exportedOverlays.map(circle => circle.getAttribute('fill')), expectedColors)
            && exported.querySelectorAll('[data-layer="labels"] text').length === labelCount
            && exported.querySelectorAll('[data-pressed-indicator][display="inline"]').length === notes.length,
            'Exported labels, overlays and chord markers');
        const overlayPoints = exportedOverlays.map(circle => ['cx', 'cy'].map(attribute => Math.floor(Number(circle.getAttribute(attribute)))));
        for (const layer of exported.querySelectorAll('[data-layer], [data-pressed-indicator]')) layer.remove();
        require(same(await drawSvg(exported, canvas.width, canvas.height), heldPixels), 'Exported artwork matches the settled mounted chord');
        require(same(pixels(), restPixels), 'Export preserves the current live rest frame');

        const result = { name, range, notes, press: press.intermediate, release: release.intermediate, photographedHits, overlayPoints,
            fitted: [canvas.width, canvas.height], dpr: devicePixelRatio, svgSize: [nativeWidth, 750], svgCharacters: xml.length,
            labelCount, settledSvgParity: true, origin: location.origin };
        if (name === 'partial') {
            piano.setOptions({ range: { from: 60, to: 83 }, sizing: size(599.5, 2928) });
            await piano.whenReady();
            result.octaveSeam = hits(container.querySelector('canvas'), 2928, [[1460.25, 540.25], [1464.25, 540.25], [1470.25, 540.25]]);
            require(same(result.octaveSeam, [71, null, 72]), 'B4–C5 photographed seam: ' + JSON.stringify(result.octaveSeam));
        } else {
            result.staggered = press.staggered && release.staggered;
        }
        window.ivoryReviewerSvg = xml;
        return result;
    }

    check().then(result => { window.ivoryReviewerCheck = result; }, error => {
        window.ivoryReviewerCheck = { error: String(error.stack || error) };
    }).finally(() => {
        piano.destroy();
        container.remove();
    });
})
