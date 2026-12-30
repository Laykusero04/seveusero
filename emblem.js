// The SJU initials inside a cut crystal, in the About section. Drag to turn it.
// The still picture (assets/my-images/emblem.webp) stays whenever this cannot run.

import { canUse3D, createStage, edgeMaterial, iceMaterial, loadThree, shardGeometry } from './crystal-stage.js';

const host = document.getElementById('emblem');

const W = 0.6; // letter width
const H = 0.92; // letter height
const T = 0.17; // stroke thickness
const GAP = 0.15;
const LETTERS = [
    // S
    [[0, 0], [W, 0], [W, H / 2 + T / 2], [T, H / 2 + T / 2], [T, H - T], [W, H - T], [W, H], [0, H],
        [0, H / 2 - T / 2], [W - T, H / 2 - T / 2], [W - T, T], [0, T]],
    // J
    [[0, 0], [W, 0], [W, H], [W - T, H], [W - T, T], [T, T], [T, H * 0.4], [0, H * 0.4]],
    // U
    [[0, 0], [W, 0], [W, H], [W - T, H], [W - T, T], [T, T], [T, H], [0, H]]
];

export function buildEmblem(THREE, pointer) {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 40);
    camera.position.z = 7.8;
    const emblem = new THREE.Group();
    scene.add(emblem);

    // Hexagonal gem lying on its side, so its flat faces look forward and back
    const profile = [[0, -0.5], [1.36, -0.5], [1.64, -0.3], [1.82, -0.05], [1.82, 0.05], [1.64, 0.3], [1.36, 0.5], [0, 0.5]];
    const gemShape = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 6);
    gemShape.rotateY(Math.PI / 2);
    gemShape.rotateX(Math.PI / 2);
    emblem.add(
        new THREE.Mesh(gemShape, iceMaterial(THREE, { pointer })),
        new THREE.LineSegments(new THREE.EdgesGeometry(gemShape, 12), edgeMaterial(THREE, 0.9))
    );

    const word = new THREE.Group();
    const letterIce = iceMaterial(THREE, { pointer, deep: 0x8fdcff, ice: 0xffffff, solid: true });
    const total = LETTERS.length * W + (LETTERS.length - 1) * GAP;
    LETTERS.forEach((points, i) => {
        const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
        const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: false });
        geometry.translate(i * (W + GAP) - total / 2, -H / 2, -0.12);
        word.add(new THREE.Mesh(geometry, letterIce));
    });
    word.scale.setScalar(0.96);
    emblem.add(word);

    // Small shards circling the outside of the gem
    const orbit = new THREE.Group();
    scene.add(orbit);
    const shard = shardGeometry(THREE);
    const shardOutline = new THREE.EdgesGeometry(shard, 12);
    const shards = [0, 1, 2, 3, 4].map((i) => {
        const group = new THREE.Group();
        group.add(
            new THREE.Mesh(shard, iceMaterial(THREE, { pointer })),
            new THREE.LineSegments(shardOutline, edgeMaterial(THREE, 0.6))
        );
        group.scale.setScalar(0.12 + (i % 3) * 0.035);
        orbit.add(group);
        return group;
    });

    let time = 0;
    function pose(delta, turn = 0, tilt = 0) {
        time += delta;
        emblem.rotation.y = -0.45 * Math.cos(time * 0.5) + turn;
        emblem.rotation.x = 0.12 + tilt;
        emblem.position.y = Math.sin(time * 0.8) * 0.05;
        shards.forEach((group, i) => {
            const angle = (i / shards.length) * Math.PI * 2 + 0.5 + time * 0.12;
            group.position.set(Math.cos(angle) * 2.12, Math.sin(angle) * 2.12, 0);
            group.rotation.set(0, 0, angle - Math.PI / 2);
            group.children.forEach((part) => { part.rotation.y = time * 0.8 + i; });
        });
    }
    return { scene, camera, pose };
}

async function start() {
    const THREE = await loadThree();
    const pointer = new THREE.Vector2(0, 0);
    const { scene, camera, pose } = buildEmblem(THREE, pointer);

    let turn = 0;
    let tilt = 0;
    let spin = 0; // keeps turning for a moment after letting go
    let drag = null;

    const canvas = createStage(THREE, host, {
        scene,
        camera,
        pointer,
        onFrame(delta) {
            if (!drag) {
                turn += spin * delta;
                spin *= Math.exp(-delta * 2.5);
                // Settle with the letters facing forward again
                const front = Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
                const ease = 1 - Math.exp(-delta * 1.2);
                turn += (front - turn) * ease;
                tilt -= tilt * ease;
            }
            pose(delta, turn, tilt);
        }
    });

    canvas.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp };
        spin = 0;
        canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const moved = (e.clientX - drag.x) * 0.01;
        const seconds = Math.max((e.timeStamp - drag.time) / 1000, 0.001);
        turn += moved;
        tilt = Math.min(Math.max(tilt + (e.clientY - drag.y) * 0.006, -0.7), 0.7);
        spin = Math.min(Math.max(moved / seconds, -8), 8);
        drag.x = e.clientX;
        drag.y = e.clientY;
        drag.time = e.timeStamp;
    });
    const release = (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        // Held still before letting go: do not throw it
        if (e.timeStamp - drag.time > 100) spin = 0;
        drag = null;
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
}

// Load only when the visitor gets close to it
if (host && canUse3D) {
    const near = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        start().catch((error) => console.warn('3D emblem not available:', error.message));
    }, { rootMargin: '600px 0px' });
    near.observe(host);
}
