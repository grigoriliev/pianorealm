(() => {
    const Keyboard = Pianorealm.Keyboard;
    const container = document.body.appendChild(document.createElement('div'));
    const options = {
        view: 'front-perspective', skin: 'realistic', range: { from: 60, to: 71 },
        sizing: { mode: 'fixed', width: 280, height: 116 },
    };
    const piano = new Keyboard({ ...options, container, animation: { duration: 240, easing: 'linear' } });
    const root = container.querySelector('svg');
    const notes = [64, 66];
    const face = note => root.querySelector(`[data-note="${note}"]`).nextElementSibling.nextElementSibling;
    const points = () => notes.map(note => face(note).getAttribute('points'));
    const parse = markup => new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
    const require = (condition, message) => { if (!condition) throw Error(message); };
    const same = (a, b) => a.every((value, index) => value === b[index]);
    const checkHits = () => {
        const hit = (x, y) => {
            const scale = 0.94 / (1 - 0.06 * y / 100);
            const point = new DOMPoint(70 + (x - 70) * scale, 0.58 * y * scale)
                .matrixTransform(root.getScreenCTM());
            return piano.getNoteAtPoint(point.x, point.y);
        };
        const corner = new DOMPoint(1, 1).matrixTransform(root.getScreenCTM());
        const hits = [hit(20, 30), hit(20, 80), hit(26, 30), piano.getNoteAtPoint(corner.x, corner.y)];
        require(hits[0] === 61 && hits[1] === 62 && hits[2] === 62 && hits[3] === null, 'Projected hits: ' + hits);
        return hits;
    };
    const frames = (from, to) => new Promise((resolve, reject) => {
        const intermediate = notes.map(() => false);
        const deadline = performance.now() + 1800;
        let checkedHits = false;
        function sample() {
            const current = points();
            current.forEach((sample, i) => { intermediate[i] ||= sample !== from[i] && sample !== to[i]; });
            if (!checkedHits && intermediate.every(Boolean)) {
                try {
                    checkHits();
                    checkedHits = true;
                } catch (error) {
                    reject(error);
                    return;
                }
            }
            if (same(current, to)) resolve(intermediate);
            else if (performance.now() >= deadline) reject(Error('Front travel failed to settle'));
            else requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
    });
    async function check() {
        require(matchMedia('(prefers-reduced-motion: no-preference)').matches, 'Expected motion preference');
        const hits = checkHits();
        const prefix = root.getAttribute('data-pianorealm-motion');
        const svg = parse(Keyboard.renderToSVG({ ...options, pressedKeys: notes, idPrefix: prefix }));
        const rest = points();
        const target = notes.map(note => svg.querySelector(`[data-note="${note}"]`)
            .nextElementSibling.nextElementSibling.getAttribute('points'));
        require(rest.every((value, i) => value !== target[i]), 'Equal rest and pressed faces');
        piano.setPressedKeys(notes);
        const press = await frames(rest, target);
        require(press.every(Boolean), 'No intermediate press frame');
        checkHits();
        const markup = root.outerHTML.replace(/ data-pianorealm-motion="[^"]*"/, '')
            .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
        require(parse(markup).isEqualNode(svg), 'Static SVG differs from the mounted endpoints');
        piano.clearPressedKeys();
        const release = await frames(target, rest);
        require(release.every(Boolean), 'No intermediate release frame');
        checkHits();
        return { notes, hits, press, release, settledSvgParity: true };
    }
    check().then(result => { window.frontPerspectiveCheck = result; }, error => {
        window.frontPerspectiveCheck = { error: String(error) };
    }).finally(() => {
        piano.destroy();
        container.remove();
    });
})()
