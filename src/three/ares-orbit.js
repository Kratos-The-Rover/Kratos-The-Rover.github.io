import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const UP = new THREE.Vector3(0, 1, 0);
const FRONT = new THREE.Vector3(-1, 0, 0);
const MAX_ELEVATION = 89.9;
const MAX_ROCK = 14;
const WHEELS = ['wheel_front_left', 'wheel_front_right', 'wheel_rear_left', 'wheel_rear_right'];
const SAMPLE_STRIDE = 11;
const OUTLIER_QUANTILE = 0.003;

const { degToRad } = THREE.MathUtils;

function sampleVertices(object) {
  const points = [];
  const vertex = new THREE.Vector3();
  object.traverse((child) => {
    if (!child.isMesh) return;
    const positions = child.geometry.attributes.position;
    for (let i = 0; i < positions.count; i += SAMPLE_STRIDE) {
      points.push(vertex.fromBufferAttribute(positions, i).applyMatrix4(child.matrixWorld).toArray());
    }
  });
  return points;
}

function robustBounds(points) {
  const quantile = (axis, q) => {
    const values = points.map((p) => p[axis]).sort((a, b) => a - b);
    return values[Math.floor(q * (values.length - 1))];
  };
  const min = new THREE.Vector3(...[0, 1, 2].map((axis) => quantile(axis, OUTLIER_QUANTILE)));
  const max = new THREE.Vector3(...[0, 1, 2].map((axis) => quantile(axis, 1 - OUTLIER_QUANTILE)));
  return new THREE.Box3(min, max);
}

function prepareModel(scene) {
  const material = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, metalness: 0.85, roughness: 0.32, side: THREE.DoubleSide });
  scene.traverse((child) => {
    if (child.isMesh) child.material = material;
  });
  scene.rotation.x = -Math.PI / 2;
  scene.updateMatrixWorld(true);

  const bounds = robustBounds(sampleVertices(scene));
  const size = bounds.getSize(new THREE.Vector3());
  const scale = 2 / size.length();
  scene.scale.setScalar(scale);
  scene.position.copy(bounds.getCenter(new THREE.Vector3())).multiplyScalar(-scale);
  return (size.length() * scale) / 2;
}

export function mountAresOrbit(canvas, url) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  // A faint reflection so the black metal has highlights to pick up instead of reading flat.
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.6);
  scene.add(new THREE.HemisphereLight(0xc8d0ff, 0x000000, 1), keyLight);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const pivot = new THREE.Group();
  scene.add(pivot);

  let state = { az: 0, el: 0, spin: 0, dolly: 1 };
  let radius = 2;
  let ready = false;

  function render(next = state) {
    state = next;
    if (!ready) return;

    pivot.rotation.y = degToRad(state.spin);
    const rock = degToRad(MAX_ROCK) * (state.rock ?? 0);
    joints.forEach(({ node, axis, gain, rest }) => node.quaternion.copy(rest).multiply(new THREE.Quaternion().setFromAxisAngle(axis, rock * gain)));
    // `roll` turns every wheel about its axle (radians), as if the rover were driving.
    const roll = state.roll ?? 0;
    wheels.forEach(({ node, rest }) => node.quaternion.copy(rest).multiply(new THREE.Quaternion().setFromAxisAngle(AXLE, roll)));
    const elevation = degToRad(Math.min(state.el, MAX_ELEVATION));
    const around = FRONT.clone().applyAxisAngle(UP, degToRad(state.az));

    const halfVertical = degToRad(camera.fov / 2);
    const halfHorizontal = Math.atan(Math.tan(halfVertical) * camera.aspect);
    const distance = (radius / Math.sin(Math.min(halfVertical, halfHorizontal))) * (camera.aspect >= 1 ? 0.88 : 1.05) * (state.dolly ?? 1);

    // `focus` (0..1) slides the point we look at from the rover's centre down to the near wheel.
    const focus = state.focus ?? 0;
    const target = around.clone().multiplyScalar(0.55 * radius * focus).addScaledVector(UP, -0.22 * radius * focus);

    camera.position.copy(around).multiplyScalar(Math.cos(elevation)).addScaledVector(UP, Math.sin(elevation)).multiplyScalar(distance).add(target);
    camera.up.copy(around).multiplyScalar(-Math.sin(elevation)).addScaledVector(UP, Math.cos(elevation));
    camera.lookAt(target);
    // Keep the key light just above the camera's head, so the side we're looking at is always lit from above.
    keyLight.position.copy(camera.position).addScaledVector(camera.up, distance * 0.6);
    renderer.render(scene, camera);
  }

  new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    render();
  }).observe(canvas);

  // Joints that rock with `state.rock` (-1..1): the bogies pivot in opposite directions (as a
  // differential makes them) and the differential bar rolls between them.
  const joints = [];
  const wheels = [];
  const AXLE = new THREE.Vector3(0, 1, 0);
  const jointAxis = { bogey_left: [new THREE.Vector3(0, 1, 0), 1], bogey_right: [new THREE.Vector3(0, 1, 0), -1], differential: [new THREE.Vector3(1, 0, 0), -0.55] };

  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(url, ({ scene: model }) => {
    Object.entries(jointAxis).forEach(([name, [axis, gain]]) => {
      const node = model.getObjectByName(name);
      if (node) joints.push({ node, axis, gain, rest: node.quaternion.clone() });
    });
    WHEELS.forEach((name) => {
      const node = model.getObjectByName(name);
      if (node) wheels.push({ node, rest: node.quaternion.clone() });
    });
    radius = prepareModel(model);
    pivot.add(model);
    ready = true;
    render();
  });

  return { render };
}
