// 3D ice crystals behind the hero section. They drift apart as the page scrolls.
// The flat CSS crystals stay in place whenever this cannot (or should not) run.

import { canUse3D, createStage, edgeMaterial, iceMaterial, isPhone, loadThree, shardGeometry } from './crystal-stage.js';

const host = document.getElementById('hero-scene');

// x / y: position on screen (-1 to 1), z: depth, size, lean: tilt in radians, glow: brightness
const CRYSTALS = [
    // Shown on every screen
    { x: 0.98, y: -0.72, z: -1, size: 2.1, lean: -0.35, glow: 1 },
    { x: 0.3, y: 0.62, z: -3, size: 0.95, lean: 0.5, glow: 0.8 },
    { x: -0.95, y: -0.95, z: -2, size: 1.7, lean: 0.4, glow: 0.7 },
    { x: 0.93, y: 0.5, z: -4, size: 1.2, lean: 0.25, glow: 0.7 },
    { x: -0.92, y: 0.56, z: -5, size: 1.0, lean: -0.5, glow: 0.45 },
    // Larger screens only
    { x: 0.7, y: -0.98, z: -2, size: 1.7, lean: -0.12, glow: 0.9 },
    { x: 0.18, y: -0.5, z: -5, size: 1.1, lean: 0.35, glow: 0.6 },
    { x: 0.12, y: 0.15, z: -9, size: 0.9, lean: -0.3, glow: 0.5 },
    { x: -0.4, y: 0.88, z: -7, size: 0.9, lean: 0.7, glow: 0.45 },
    { x: -0.25, y: -0.92, z: -4, size: 1.0, lean: 0.2, glow: 0.55 },
    { x: 0.66, y: 0.92, z: -8, size: 1.1, lean: -0.6, glow: 0.5 }
];
const PHONE_CRYSTALS = 5;

async function start() {
    const THREE = await loadThree();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
    camera.position.z = 10;
    const pointer = new THREE.Vector2(0, 0);
    const world = new THREE.Group();
    scene.add(world);

    const shape = shardGeometry(THREE);
    const outline = new THREE.EdgesGeometry(shape, 12);
    const crystals = CRYSTALS.slice(0, isPhone ? PHONE_CRYSTALS : CRYSTALS.length).map((spec, i) => {
        const spinner = new THREE.Group();
        spinner.add(
            new THREE.Mesh(shape, iceMaterial(THREE, { pointer, glow: spec.glow })),
            new THREE.LineSegments(outline, edgeMaterial(THREE, 0.55 * spec.glow))
        );
        const crystal = new THREE.Group();
        crystal.add(spinner);
        crystal.scale.setScalar(spec.size * (isPhone ? 0.7 : 1));
        world.add(crystal);
        return { spec, crystal, spinner, baseX: 0, baseY: 0, phase: i * 1.7, speed: 0.1 + (i % 4) * 0.035 };
    });

    let time = 0;
    let spread = 0; // 0 at the top of the page, 1 once the hero has scrolled away

    createStage(THREE, host, {
        scene,
        camera,
        pointer,
        onResize() {
            crystals.forEach((c) => {
                const halfHeight = Math.tan((camera.fov * Math.PI) / 360) * (camera.position.z - c.spec.z);
                c.baseX = c.spec.x * halfHeight * camera.aspect;
                c.baseY = c.spec.y * halfHeight;
                c.crystal.position.set(c.baseX, c.baseY, c.spec.z);
            });
        },
        onFrame(delta) {
            time += delta;
            const scrolled = Math.min(Math.max(window.scrollY / host.clientHeight, 0), 1);
            spread += (scrolled - spread) * (1 - Math.exp(-delta * 6));
            world.rotation.y = pointer.x * 0.07;
            world.rotation.x = -pointer.y * 0.05;
            crystals.forEach((c) => {
                const side = c.spec.x < 0 ? -1 : 1;
                c.spinner.rotation.y = c.phase + time * c.speed + spread * 2.5;
                c.crystal.rotation.z = c.spec.lean - side * spread * 0.7;
                c.crystal.position.set(
                    c.baseX * (1 + spread * 0.25) + side * spread * 0.8,
                    c.baseY * (1 + spread * 0.2) + Math.sin(time * 0.4 + c.phase) * 0.14,
                    c.spec.z + spread * 1.5
                );
            });
        },
        onActive(on) {
            document.body.classList.toggle('hero-3d', on);
        }
    });
}

function startWhenIdle() {
    const run = () => start().catch((error) => console.warn('3D crystals not available:', error.message));
    if ('requestIdleCallback' in window) {
        requestIdleCallback(run, { timeout: 2000 });
    } else {
        setTimeout(run, 300);
    }
}

if (host && canUse3D) {
    if (document.readyState === 'complete') {
        startWhenIdle();
    } else {
        window.addEventListener('load', startWhenIdle, { once: true });
    }
}
