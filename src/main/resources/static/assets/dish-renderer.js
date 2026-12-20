import {
  DirectionalLight, GLTFLoader, HemisphereLight, OrbitControls, PCFSoftShadowMap,
  PerspectiveCamera, Scene, TextureLoader, WebGLRenderer
} from './vendor/three-viewer.js';

function disposeScene(scene) {
  const resources = new Set();
  scene.traverse(node => {
    if (node.geometry) resources.add(node.geometry);
    if (node.shadow) resources.add(node.shadow);
    if (!node.material) return;
    for (const mat of [node.material].flat()) {
      resources.add(mat);
      for (const value of Object.values(mat)) {
        if (value?.isTexture) resources.add(value);
      }
    }
  });
  for (const resource of resources) {
    if (resource.isTexture) resource.image?.close?.();
    resource.dispose();
  }
}

function light(scene) {
  const key = new DirectionalLight(0xffe6ca, 2.65);
  key.position.set(-3, 5, 3);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: .5, far: 12 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -.0004;
  key.shadow.normalBias = .012;
  const edge = new DirectionalLight(0xffd29c, 2.2);
  edge.position.set(1, 3, -4);
  scene.add(key, edge, new HemisphereLight(0xfff8ef, 0xc0ac9c, 1.65));
}

// The model is centered on the Y axis with a radius of about two units.
export async function mountDish(canvas, url, signal, onContextLost) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Model unavailable');
  const loader = new GLTFLoader();
  // Embedded GLB textures are blob images. Use the site's img-src policy
  // without requiring blob fetches in connect-src.
  loader.register(parser => {
    parser.textureLoader = new TextureLoader(loader.manager);
    return { name: 'MenuImageTextures' };
  });
  const model = await loader.parseAsync(await response.arrayBuffer(), '');
  const scene = new Scene();
  scene.add(model.scene);
  const camera = new PerspectiveCamera(32, 1, .1, 40);
  camera.position.set(3.28, 5.49, 5.77);
  let renderer, controls, observer;
  let frame = 0;
  function render() {
    frame = 0;
    if (!signal.aborted) renderer.render(scene, camera);
  }
  function schedule() {
    if (!frame && !signal.aborted) frame = requestAnimationFrame(render);
  }
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.fov = Math.atan(.298 * Math.max(1 / camera.aspect, .84)) * 360 / Math.PI;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    schedule();
  }
  function dispose() {
    signal.removeEventListener('abort', dispose);
    cancelAnimationFrame(frame);
    observer?.disconnect();
    controls?.removeEventListener('change', schedule);
    controls?.dispose();
    disposeScene(scene);
    renderer?.dispose();
    if (renderer && !renderer.getContext().isContextLost()) renderer.forceContextLoss();
  }
  try {
    // GLTF parsing cannot be aborted, so dispose even if navigation won the race.
    signal.throwIfAborted();
    model.scene.traverse(node => {
      if (node.isMesh) node.castShadow = node.receiveShadow = true;
    });
    light(scene);
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFSoftShadowMap;
    // Only the camera moves. Render on input and reuse the fixed lighting.
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    controls = new OrbitControls(camera, canvas);
    controls.target.set(0, .49, 0);
    controls.enablePan = false;
    controls.minDistance = 3.65;
    controls.maxDistance = 11;
    controls.minPolarAngle = .035;
    controls.maxPolarAngle = Math.PI * .485;
    controls.rotateSpeed = .72;
    controls.update();
    controls.saveState();
    controls.addEventListener('change', schedule);
    observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    cancelAnimationFrame(frame);
    render();
    canvas.addEventListener('webglcontextlost', onContextLost, { signal });
    signal.addEventListener('abort', dispose, { once: true });
    return {
      reset: () => controls.reset(),
      adjust(turn, tilt, zoom = 1) {
        const angle = controls.getAzimuthalAngle() + turn;
        const polar = Math.max(controls.minPolarAngle, Math.min(controls.maxPolarAngle, controls.getPolarAngle() + tilt));
        camera.position.setFromSphericalCoords(controls.getDistance() * zoom, polar, angle).add(controls.target);
        controls.update();
      }
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
