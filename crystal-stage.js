// Shared by hero-crystals.js and emblem.js: the ice material, and a canvas that
// only draws while it can be seen.

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const saveData = navigator.connection && navigator.connection.saveData;

export const canUse3D = !reducedMotion.matches && !saveData;
export const isPhone = window.innerWidth <= 768;
export const loadThree = () => import('./vendor/three.min.js');

const vertexShader = `
    varying vec3 vView;
    void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        vView = p.xyz;
        gl_Position = projectionMatrix * p;
    }
`;

const fragmentShader = `
    uniform vec3 uDeep;
    uniform vec3 uIce;
    uniform vec2 uPointer;
    uniform float uGlow;
    uniform float uSolid;
    varying vec3 vView;
    void main() {
        // One normal per face gives the crystal its cut facets
        vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
        vec3 eye = normalize(-vView);
        if (dot(n, eye) < 0.0) n = -n;
        vec3 lamp = normalize(vec3(uPointer.x * 1.5 - 0.5, uPointer.y + 0.9, 0.8));
        float diffuse = max(dot(n, lamp), 0.0);
        float shine = pow(max(dot(n, normalize(lamp + eye)), 0.0), 40.0);
        float rim = pow(1.0 - max(dot(n, eye), 0.0), 2.0);
        vec3 color = mix(uDeep, uIce, diffuse * 0.45 + rim * 0.5) + vec3(0.55, 0.85, 1.0) * shine * 0.6;
        float alpha = 0.16 + diffuse * 0.2 + rim * 0.34 + shine * 0.35;
        gl_FragColor = vec4(color, mix(alpha * uGlow, 1.0, uSolid));
        #include <colorspace_fragment>
    }
`;

export function iceMaterial(THREE, { pointer, glow = 1, deep = 0x0068c9, ice = 0x3fd0ff, solid = false }) {
    return new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
            uDeep: { value: new THREE.Color(deep) },
            uIce: { value: new THREE.Color(ice) },
            uPointer: { value: pointer },
            uGlow: { value: glow },
            uSolid: { value: solid ? 1 : 0 }
        },
        transparent: !solid,
        depthWrite: solid,
        side: THREE.DoubleSide
    });
}

export function edgeMaterial(THREE, opacity) {
    return new THREE.LineBasicMaterial({
        color: 0x00d4ff,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
}

// Six-sided shard with a long point on top and a short one below
export function shardGeometry(THREE) {
    const profile = [[0, -1.25], [0.34, -0.75], [0.42, 0.45], [0, 1.45]];
    return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 6);
}

// onFrame(delta) runs before each drawing, onResize(width, height) when the size changes,
// onActive(on) when the scene comes into view, leaves it, or stops for good.
export function createStage(THREE, host, { scene, camera, pointer, onFrame, onResize, onActive }) {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isPhone ? 1.5 : 2));
    renderer.setClearColor(0x000000, 0);
    const canvas = renderer.domElement;

    function resize() {
        const width = host.clientWidth;
        const height = host.clientHeight;
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        if (onResize) onResize(width, height);
        renderer.render(scene, camera);
    }

    const target = { x: 0, y: 0 };
    window.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        target.x = (e.clientX / window.innerWidth) * 2 - 1;
        target.y = 1 - (e.clientY / window.innerHeight) * 2;
    }, { passive: true });

    let last = 0;
    let frame = 0;
    let onScreen = true;
    let stopped = false;

    function draw(now) {
        const delta = last ? Math.min((now - last) / 1000, 0.05) : 0;
        last = now;
        const ease = 1 - Math.exp(-delta * 3);
        pointer.x += (target.x - pointer.x) * ease;
        pointer.y += (target.y - pointer.y) * ease;
        onFrame(delta);
        renderer.render(scene, camera);
        frame = requestAnimationFrame(draw);
    }

    function update() {
        const run = onScreen && !document.hidden && !stopped;
        if (run && !frame) {
            last = 0;
            frame = requestAnimationFrame(draw);
        } else if (!run && frame) {
            cancelAnimationFrame(frame);
            frame = 0;
        }
        if (onActive) onActive(onScreen && !stopped);
    }

    // Go back to the flat version for good
    function stop() {
        stopped = true;
        update();
        canvas.remove();
    }

    onFrame(0);
    resize();
    host.appendChild(canvas);
    new ResizeObserver(resize).observe(host);
    new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        update();
    }).observe(host);
    document.addEventListener('visibilitychange', update);
    canvas.addEventListener('webglcontextlost', stop);
    reducedMotion.addEventListener('change', (e) => {
        if (e.matches) stop();
    });
    update();
    return canvas;
}
