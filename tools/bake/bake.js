// Sprite baker: renders a .glb model (optionally animated) from the side into a
// transparent PNG strip. Driven by tools/bake.mjs through headless Chrome.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const loader = new GLTFLoader();

window.bake = async function bake({ file, anim = null, frames = 1, w = 128, h = 128, yaw = Math.PI / 2, pitch = 0.12, pad = 0.06 }) {
  const gltf = await loader.loadAsync(`./models/${file}`);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a6a, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(2, 4, 5);
  scene.add(sun);
  const root = gltf.scene;
  root.rotation.y = yaw;
  scene.add(root);

  let mixer = null, clip = null;
  if (anim) {
    clip = gltf.animations.find((a) => a.name === anim);
    if (!clip) throw new Error(`no anim ${anim} in ${file}: ${gltf.animations.map((a) => a.name)}`);
    mixer = new THREE.AnimationMixer(root);
    mixer.clipAction(clip).play();
  }
  const pose = (i) => {
    if (mixer) mixer.setTime((i / frames) * clip.duration);
    root.updateMatrixWorld(true);
  };

  // Camera looks along -z, tilted down by `pitch`. Fit a box that holds every frame.
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 100);
  cam.rotation.x = -pitch;
  cam.updateMatrixWorld(true);
  const inv = cam.matrixWorldInverse;
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  for (let i = 0; i < frames; i++) {
    pose(i);
    root.traverse((o) => {
      if (!o.isMesh) return;
      const pos = o.geometry.attributes.position;
      const step = Math.max(1, Math.floor(pos.count / 4000));
      for (let k = 0; k < pos.count; k += step) {
        o.getVertexPosition(k, v);
        v.applyMatrix4(o.matrixWorld).applyMatrix4(inv);
        box.expandByPoint(v);
      }
    });
  }
  const bw = box.max.x - box.min.x, bh = box.max.y - box.min.y;
  const scale = Math.max(bw / w, bh / h) * (1 + pad * 2);
  const cx = (box.min.x + box.max.x) / 2;
  const bottom = box.min.y - scale * h * pad * 0.5; // feet near the bottom edge
  cam.left = cx - (scale * w) / 2; cam.right = cx + (scale * w) / 2;
  cam.bottom = bottom; cam.top = bottom + scale * h;
  cam.updateProjectionMatrix();

  renderer.setPixelRatio(1);
  renderer.setSize(w, h);
  const out = document.createElement('canvas');
  out.width = w * frames; out.height = h;
  const ctx = out.getContext('2d');
  for (let i = 0; i < frames; i++) {
    pose(i);
    renderer.render(scene, cam);
    ctx.drawImage(renderer.domElement, i * w, 0);
  }
  return out.toDataURL('image/png');
};
window.bakeReady = true;
