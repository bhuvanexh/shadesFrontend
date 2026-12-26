import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  ACESFilmicToneMapping,
  CircleGeometry,
  Color,
  CustomBlending,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  MeshLambertMaterial,
  MeshPhongMaterial,
  OneFactor,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Points,
  RGBADepthPacking,
  Raycaster,
  RingGeometry,
  Scene,
  ShaderMaterial,
  SrcAlphaFactor,
  Vector2,
  Vector3,
  WebGLRenderer,
  ZeroFactor,
} from 'three';
import {
  CAMERA_FAR,
  FRAMES,
  HALF as S,
  SLOTS,
  VIEWS,
  WALL as H,
  clampLook,
  frame,
  packSheet,
} from './contents';
import {
  COVERS,
  NOTES_AT,
  SCREEN_AT,
  STUBS_AT,
  HIP,
  JOINTS,
  buildRoom,
  buildShell,
  buildSleeper,
  buildWalker,
  fairyLights,
  tapBoxes,
} from './furniture';
import { BED, catAt, napLength, outingsFor, planTrip, turnTowards } from './cat';
import { PALETTES } from './roomTaste';
import Kit from './kit';
import { KINDS, enliven } from './outdoors';
import {
  CELLS,
  SURFACE,
  drawAdd,
  drawCover,
  drawNotes,
  drawPrint,
  drawScreen,
  paintBeam,
  paintBlob,
  paintNeon,
  paintSurfaces,
  paintView,
  paintWall,
  seeded,
  textureOf,
} from './paint';

// The room's 3D view (Phase 54). One canvas, about a dozen draw calls, and nothing is drawn while
// nothing moves, so a room nobody is looking at costs the phone nothing. Slow phones get fewer pixels,
// never fewer frames. The small movements (snow, the cat, a record) run at a reduced rate and rest
// when nobody is there. React only calls the functions this returns.

const DEG = Math.PI / 180;
const FOV = 24;
const POP = 0.5; // seconds for one piece to pop in
const PLAIN = { w: 1, h: 1, cells: { plain: [0, 0, 1, 1] } };

const MOODS = {
  night: {
    exposure: 1.22,
    sky: '#9a86ff',
    ground: '#4a2436',
    fill: 1.5,
    sun: '#9fb2ff',
    sunPower: 1.5,
    from: [3.5, 6, 4.5],
    wall: '#7059a6',
    shell: '#38285a',
    edge: '#ff9ecb',
    lamps: 1,
    neon: '#ff4a97',
    beam: '#8ea6ff',
    patch: 0.34,
    shaft: 0.1,
    floorShade: 0.62,
  },
  gold: {
    exposure: 0.95,
    sky: '#ffe9cf',
    ground: '#c98a6a',
    fill: 1.75,
    sun: '#ffc182',
    sunPower: 2.9,
    from: [5, 4.2, 3.2],
    wall: '#e58f78',
    shell: '#b9604f',
    edge: '#fff0d8',
    lamps: 0.22,
    neon: '#ff5a8a',
    beam: '#ffe0a0',
    patch: 0.5,
    shaft: 0.2,
    floorShade: 0.4,
  },
  rain: {
    exposure: 1.15,
    sky: '#9ad9e4',
    ground: '#27414a',
    fill: 1.6,
    sun: '#aee2ec',
    sunPower: 1.2,
    from: [3.5, 6, 4.5],
    wall: '#34898f',
    shell: '#1f4d59',
    edge: '#ffd08a',
    lamps: 1,
    neon: '#ffb04a',
    beam: '#a8e4ee',
    patch: 0.16,
    shaft: 0.06,
    floorShade: 0.58,
  },
};

/** Lets a material's shape pop in, piece by piece, from the time `uT` (the `aPop` attribute says when). */
const popping = (material, uT) => {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uT = uT;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aPop;\nuniform float uT;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float pk = clamp((uT - aPop.w) / ${POP.toFixed(2)}, 0.0, 1.0) - 1.0;
        transformed = aPop.xyz + (transformed - aPop.xyz) * (1.0 + 2.2 * pk * pk * pk + 1.2 * pk * pk);`,
      );
  };
  material.customProgramCacheKey = () => 'pop';
  return material;
};

const ART_W = 2048;
const SPINES = ['#d1495b', '#edae49', '#2d6a8f', '#e8dcc6', '#3a7d6b', '#8a4f7d', '#e07a4b'];
/** Everything on the sheet, about as big as it gets on screen close up (`fine`: less on weak phones). */
const artCells = (fine) => {
  const cell = (id, w, h) => ({ id, w: Math.round(w * fine), h: Math.round(h * fine) });
  return [
    cell('films0', 512, 768),
    ...Array.from({ length: FRAMES - 1 }, (_, i) => cell(`films${i + 1}`, 384, 576)),
    ...Array.from({ length: SLOTS.books }, (_, i) => cell(`books${i}`, 248, 372)),
    ...Array.from({ length: SLOTS.music }, (_, i) =>
      i ? cell(`music${i}`, 320, 320) : cell('music0', 480, 480),
    ),
    cell('notes', 640, 525),
    cell('screen', 768, 444),
    { id: 'plain', w: 24, h: 24 },
    // Colours for the filler spines: painted, so the covers' own glow doesn't bleach them.
    ...SPINES.map((_, i) => ({ id: `spine${i}`, w: 24, h: 24 })),
  ];
};

/**
 * Light added to what is behind it, without marking the clear sky as solid. Three's own additive
 * blending adds to the canvas's alpha too, which drew black boxes where a glow crossed the wall's top.
 */
const GLOW = Object.freeze({
  transparent: true,
  blending: CustomBlending,
  blendSrc: SrcAlphaFactor,
  blendDst: OneFactor,
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
  depthWrite: false,
});

/**
 * createDiorama(host, options) → the controls below. Throws when the browser has no WebGL.
 *   still       — reduced motion: no pop-in, no flights, no rain or spin
 *   lowEnd      — weak phone: fewer pixels, a smaller shadow
 *   objects, palette — what this person's taste brings and the colours it sets (roomTaste.js)
 *   onTap(id, item)  — id is a part of the room or null (empty space); item is [list, index] on a cover
 */
export default function createDiorama(
  host,
  { still = false, lowEnd = false, objects = [], palette = 'classic', onTap, onFirstTouch },
) {
  const gl = new WebGLRenderer({ antialias: !lowEnd, alpha: true, powerPreference: 'default' });
  const canvas = gl.domElement;
  canvas.className = 'dio-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);
  // Full sharpness while things stand still; while they move, a slow phone draws fewer pixels.
  const sharp = Math.min(window.devicePixelRatio || 1, lowEnd ? 1.5 : 2);
  let quick = sharp;
  let ratio = sharp;
  gl.setPixelRatio(ratio);
  gl.toneMapping = ACESFilmicToneMapping;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = PCFSoftShadowMap;
  gl.shadowMap.autoUpdate = false;

  const scene = new Scene();
  const cam = new PerspectiveCamera(FOV, 1, 1, CAMERA_FAR);
  const uT = { value: still ? 99 : -1 };
  const trash = new Set();
  const own = (x) => {
    trash.add(x);
    return x;
  };
  const mesh = (geo, mat, { cast = false, receive = false, order = 0 } = {}) => {
    const m = new Mesh(own(geo), own(mat));
    m.castShadow = cast;
    m.receiveShadow = receive;
    m.renderOrder = order;
    m.frustumCulled = false;
    if (cast) {
      m.customDepthMaterial = popping(
        new MeshDepthMaterial({ depthPacking: RGBADepthPacking }),
        uT,
      );
      own(m.customDepthMaterial);
    }
    scene.add(m);
    return m;
  };

  // ── The room itself ──
  let things = objects;
  let clothId = palette;
  let cloth = PALETTES[palette] || PALETTES.classic;
  /** Every piece of furniture as merged shapes. popAt(object) → when it pops in, if not in turn. */
  const furniture = (popAt) => {
    const k = new Kit({ ...SURFACE, cells: CELLS });
    buildRoom(k, { palette: cloth, objects: things, popAt });
    return k;
  };
  const kit = furniture();
  const matte = mesh(
    kit.geometry('matte'),
    popping(
      new MeshLambertMaterial({ map: own(paintSurfaces(cloth.rug)), vertexColors: true }),
      uT,
    ),
    { cast: true, receive: true },
  );
  const shine = mesh(
    kit.geometry('shine'),
    popping(new MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: '#8f7f70' }), uT),
    { cast: true, receive: true },
  );
  const lit = mesh(
    kit.geometry('lit'),
    popping(new MeshBasicMaterial({ vertexColors: true, toneMapped: false }), uT),
  );
  const blob = own(paintBlob());
  const soft = mesh(
    kit.geometry('soft'),
    popping(
      new MeshBasicMaterial({
        map: blob,
        color: '#000',
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
      uT,
    ),
    { order: 1 },
  );
  const popEnd = kit.count * 0.06 + 0.2 + POP;

  const wallKit = new Kit(PLAIN);
  wallKit.sheetOf(S * 2, H, '#fff', 0, H / 2, -S + 0.002, { cell: 'full' });
  // Mirrored, so the darkness sits in the corner on both walls.
  const leftWall = new PlaneGeometry(S * 2, H);
  leftWall.attributes.uv.array.forEach((v, i, a) => {
    if (i % 2 === 0) a[i] = 1 - v;
  });
  wallKit.add(leftWall, '#fff', -S + 0.002, H / 2, 0, { r: [0, Math.PI / 2, 0], cell: 'full' });
  const walls = mesh(
    wallKit.geometry('matte'),
    new MeshLambertMaterial({ map: own(paintWall()) }),
    { receive: true },
  );
  const shellKit = new Kit(PLAIN);
  buildShell(shellKit);
  const shell = mesh(shellKit.geometry('matte'), new MeshLambertMaterial(), { cast: false });
  const edgeKit = new Kit(PLAIN);
  edgeKit.box(S * 2 + 0.15, 0.018, 0.145, '#fff', 0, H + 0.014, -S - 0.071, 0.004);
  edgeKit.box(0.145, 0.018, S * 2 + 0.15, '#fff', -S - 0.071, H + 0.014, 0, 0.004);
  const edge = mesh(edgeKit.geometry('matte'), new MeshBasicMaterial());

  // ── Light: the view outside, what it throws on the floor, neon, glows ──
  const views = {};
  const viewOf = (m) => (views[m] ||= own(paintView(m)));
  const uTime = { value: 0 };
  const uKind = { value: 0 };
  const outside = mesh(
    new PlaneGeometry(1.12, 1.26),
    enliven(new MeshBasicMaterial({ toneMapped: false }), uTime, uKind),
  );
  outside.position.set(0.27, 1.84, -S + 0.012);
  const beamKit = new Kit(PLAIN);
  const half = (geo, right) => {
    const uv = geo.attributes.uv.array;
    for (let i = 0; i < uv.length; i += 2) uv[i] = uv[i] / 2 + (right ? 0.5 : 0);
    return geo;
  };
  const patch = half(new PlaneGeometry(1.5, 1.7), false);
  const pp = patch.attributes.position;
  for (let i = 0; i < pp.count; i += 1) pp.setX(i, pp.getX(i) + (pp.getY(i) + 0.85) * -0.32);
  beamKit.add(patch, '#fff', 0.5, 0.032, -0.02, {
    r: [-Math.PI / 2, 0, 0],
    cell: 'full',
    bin: 'patch',
  });
  for (const x of [-0.24, 0.24])
    beamKit.add(half(new PlaneGeometry(0.62, 2.3), true), '#fff', 0.3 + x, 1.1, -0.98, {
      r: [-0.72, 0, 0],
      cell: 'full',
      bin: 'shaft',
    });
  const beamTex = own(paintBeam());
  const added = () => ({ ...GLOW, map: beamTex, toneMapped: false });
  const patchM = mesh(
    beamKit.geometry('patch'),
    new MeshBasicMaterial({ ...added(), polygonOffset: true, polygonOffsetFactor: -4 }),
    { order: 2 },
  );
  const shaftM = mesh(beamKit.geometry('shaft'), new MeshBasicMaterial({ ...added(), side: 2 }), {
    order: 4,
  });
  const neon = mesh(
    new PlaneGeometry(1.96, 0.42),
    new MeshBasicMaterial({ ...GLOW, toneMapped: false }),
    { order: 3 },
  );
  neon.position.set(0.52, 2.9, -S + 0.03);

  const glowAt = [
    // x, y, z, size in metres, colour, which light it belongs to
    [0.08, 1.18, -S + 0.34, 0.85, '#ffb765', 0.36],
    [-0.35, 0.6, 1.32, 1.05, '#ff9b52', 0.55],
    [-0.35, 0.62, 1.32, 0.4, '#ffd0a0', 0.5],
    ...fairyLights().bulbs.map((p) => [p.x + 0.02, p.y - 0.02, p.z + 0.02, 0.26, '#ffbf66', 0.7]),
  ];
  const glowGeo = new BufferGeometry();
  const put = (name, size, pick) =>
    glowGeo.setAttribute(name, new BufferAttribute(new Float32Array(glowAt.flatMap(pick)), size));
  put('position', 3, (g) => g.slice(0, 3));
  put('color', 3, (g) => new Color(g[4]).toArray());
  put('info', 2, (g) => [g[3], g[5]]);
  const glows = new Points(
    own(glowGeo),
    own(
      new ShaderMaterial({
        uniforms: { uScale: { value: 1 }, uPower: { value: 1 }, uTime },
        vertexShader: `attribute vec2 info; attribute vec3 color; varying vec3 vC; varying float vA; uniform float uScale; uniform float uTime;
          void main() { vC = color; vA = info.y * (info.x < 0.3 ? 0.78 + 0.22 * sin(uTime * 1.4 + position.x * 7.0 + position.z * 5.0) : 1.0); vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = info.x * uScale / -mv.z; gl_Position = projectionMatrix * mv;
          // Depth is judged from a little nearer, so a wall doesn't cut the glow in front of it in half.
          vec4 nearer = projectionMatrix * (mv + vec4(0.0, 0.0, 0.34, 0.0));
          gl_Position.z = nearer.z / nearer.w * gl_Position.w; }`,
        fragmentShader: `varying vec3 vC; varying float vA; uniform float uPower;
          void main() { float d = 1.0 - min(1.0, length(gl_PointCoord - 0.5) * 2.0); gl_FragColor = vec4(vC * d * d * d * vA * uPower, 1.0);
          #include <colorspace_fragment>
          }`,
        ...GLOW,
      }),
    ),
  );
  glows.renderOrder = 5;
  glows.frustumCulled = false;
  scene.add(glows);

  const hemi = new HemisphereLight();
  const sun = new DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(lowEnd ? 1024 : 1536);
  Object.assign(sun.shadow.camera, {
    left: -3.2,
    right: 3.2,
    top: 3.6,
    bottom: -2.6,
    near: 1,
    far: 14,
  });
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  const lampL = new PointLight('#ffb060', 0, 4.4, 1.7);
  lampL.position.set(0.12, 1.12, -S + 0.72);
  const bedL = new PointLight('#ff9348', 0, 3.6, 1.6);
  bedL.position.set(-0.28, 0.86, 1.3);
  const neonL = new PointLight('#ff4b96', 0, 3.9, 1.6);
  neonL.position.set(0.5, 2.8, -S + 0.55);
  scene.add(hemi, sun, lampL, bedL, neonL);

  // ── The record on the player ──
  const deck = new Group();
  deck.position.set(-S + 0.26, 0.673, -0.72);
  const disc = new CylinderGeometry(0.155, 0.155, 0.008, 44);
  const vinylKit = new Kit(PLAIN);
  vinylKit.add(disc, '#100d16', 0, 0, 0);
  for (const r of [0.075, 0.095, 0.115, 0.135])
    vinylKit.add(new RingGeometry(r, r + 0.0025, 40), '#4a4258', 0, 0.0046, 0, {
      r: [-Math.PI / 2, 0, 0],
    });
  vinylKit.add(new CircleGeometry(0.052, 26), '#ff5c9e', 0, 0.005, 0, { r: [-Math.PI / 2, 0, 0] });
  vinylKit.sheetOf(0.104, 0.016, '#ffe37a', 0, 0.0056, 0, { r: [-Math.PI / 2, 0, 0] });
  const vinyl = mesh(
    vinylKit.geometry('matte'),
    new MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: '#99a' }),
  );
  const armKit = new Kit(PLAIN);
  armKit.tube(0.018, 0.018, 0.04, '#d9a450', 0, 0, 0, { seg: 12 });
  armKit.tube(0.006, 0.006, 0.24, '#e8c58a', 0, 0.015, 0.12, { r: [Math.PI / 2, 0, 0], seg: 8 });
  armKit.box(0.02, 0.014, 0.04, '#1f1a2a', 0, 0.012, 0.24, 0.004);
  const arm = mesh(
    armKit.geometry('matte'),
    new MeshPhongMaterial({ vertexColors: true, shininess: 80 }),
  );
  const armSpin = new Group();
  deck.add(vinyl);
  armSpin.position.set(-0.11, 0.012, -0.24);
  armSpin.rotation.y = Math.PI / 2;
  armSpin.add(arm);
  deck.add(armSpin);
  scene.add(deck);

  // ── The cat: curled up, or on its feet with every joint turned on the graphics chip ──
  const sleepKit = new Kit(PLAIN);
  sleepKit.pop = [0, 0, 0, 0.5];
  buildSleeper(sleepKit);
  const sleeper = mesh(
    sleepKit.geometry('matte'),
    popping(new MeshLambertMaterial({ vertexColors: true }), uT),
    { cast: true, receive: true },
  );
  sleeper.position.set(BED.x, BED.y, BED.z);
  sleeper.rotation.y = BED.heading;
  const walkKit = new Kit(PLAIN);
  buildWalker(walkKit);
  const joints = Array.from({ length: 7 }, () => new Vector2()); // x: up and down, y: side to side
  const walkMat = new MeshLambertMaterial({
    vertexColors: true,
    emissive: '#6b3a14',
    emissiveIntensity: 0.55,
  });
  walkMat.onBeforeCompile = (shader) => {
    shader.uniforms.uJoint = { value: joints };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec4 aPop;
        uniform vec2 uJoint[7];
        vec3 bend(vec3 v, vec2 a) {
          v.xy = mat2(cos(a.x), sin(a.x), -sin(a.x), cos(a.x)) * v.xy;
          v.xz = mat2(cos(a.y), -sin(a.y), sin(a.y), cos(a.y)) * v.xz;
          return v;
        }`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nvec2 joint = uJoint[int(aPop.w + 0.5)];\nobjectNormal = bend(objectNormal, joint);',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed = aPop.xyz + bend(transformed - aPop.xyz, joint);',
      );
  };
  walkMat.customProgramCacheKey = () => 'cat';
  const walker = mesh(walkKit.geometry('matte'), walkMat, { receive: true });
  const cat = new Group();
  const tilt = new Group();
  walker.position.set(-HIP[0], -HIP[1], 0);
  tilt.add(walker);
  cat.add(tilt);
  cat.visible = false;
  scene.add(cat);
  // Its shadow is a soft patch that follows it: redrawing real shadows every frame would cost far more.
  const catShade = mesh(
    new PlaneGeometry(0.52, 0.3),
    new MeshBasicMaterial({
      map: blob,
      color: '#000',
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
    { order: 2 },
  );
  catShade.rotation.order = 'YXZ';
  catShade.visible = false;
  let trip = null;
  let outings = 0;
  const rugTaken = () => things.some((o) => o.slot === 'rug');
  let ways = outingsFor(rugTaken());
  let nap = napLength(0);
  let out = 0;
  let heading = 0;
  let surprise = 0;
  const CAT = 1.18;
  const wakeCat = () => {
    if (trip) {
      surprise = 0.35;
      return;
    }
    trip = planTrip(outings === 0 ? 0 : ways[Math.floor(Math.random() * ways.length)]);
    outings += 1;
    out = 0;
    heading = 1.25;
    sleeper.visible = false;
    cat.visible = true;
    redrawShadow();
  };
  const moveCat = (dt, t) => {
    if (!trip) {
      const b = 1 + Math.sin(t * 1.7) * 0.022;
      sleeper.scale.set(1 + (1 - b) * 0.4, b, 1 + (b - 1) * 0.6);
      nap -= dt;
      if (nap < 0 && clock > popEnd) wakeCat();
      return;
    }
    out += dt;
    if (out >= trip.length) {
      trip = null;
      nap = napLength(outings);
      cat.visible = false;
      catShade.visible = false;
      sleeper.visible = true;
      redrawShadow();
      return;
    }
    const c = catAt(trip, out);
    surprise = Math.max(0, surprise - dt);
    const hop = Math.sin((surprise / 0.35) * Math.PI) * 0.07;
    heading = turnTowards(heading, c.heading, dt * (c.air ? 12 : 4.5));
    const ground = c.y > 0.02 ? c.y : 0.026;
    const swing = Math.sin((c.stride / 0.25) * Math.PI * 2) * (c.stride ? 0.5 : 0);
    const lean = c.sit * 0.42;
    cat.position.set(c.x, ground + hop + Math.abs(swing) * 0.008, c.z);
    cat.rotation.y = heading;
    cat.scale.set(CAT, CAT * (0.6 + 0.4 * c.up), CAT);
    tilt.position.set(HIP[0], HIP[1] - c.sit * 0.062, 0);
    tilt.rotation.z = lean + c.air * 0.12;
    const set = (name, up, side = 0) => joints[JOINTS[name]].set(up, side);
    set('head', -lean * 0.8 + Math.sin(t * 0.9) * 0.05, Math.sin(t * 0.6) * (c.sit ? 0.5 : 0.12));
    set('frontLeft', swing - lean + c.air * 0.9);
    set('frontRight', -swing - lean + c.air * 0.7);
    set('backLeft', -swing + c.sit * (1.4 - lean) - c.air * 0.8);
    set('backRight', swing + c.sit * (1.4 - lean) - c.air * 1);
    set('tail', c.sit * 0.7 - lean, Math.sin(t * (c.sit ? 1.6 : 3)) * 0.45);
    catShade.visible = ground < 0.3;
    catShade.position.set(c.x, (ground < 0.1 ? 0.027 : ground) + 0.002, c.z);
    catShade.rotation.set(-Math.PI / 2, heading, 0);
    catShade.material.opacity = 0.5 * (1 - c.air * 0.6);
  };

  // ── Snow drifting round the box at night ──
  let snow = null;
  const makeSnow = () => {
    const rnd = seeded(53);
    const at = [];
    while (at.length < 110 * 3) {
      const [x, z] = [-5 + rnd() * 9, -5 + rnd() * 9];
      if (x > -S - 0.2 && z > -S - 0.2 && x < S + 0.2 && z < S + 0.2) continue;
      at.push(x, rnd() * 8, z);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
    snow = new Points(
      own(g),
      own(
        new ShaderMaterial({
          uniforms: { uTime, uScale: glows.material.uniforms.uScale },
          vertexShader: `uniform float uTime; uniform float uScale; void main() { vec3 p = position;
            p.y = mod(position.y - uTime * (0.32 + fract(position.x * 7.3) * 0.2), 8.0) - 2.4;
            p.x += sin(uTime * 0.5 + position.z * 3.0) * 0.18; vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = (0.035 + fract(position.z * 5.1) * 0.035) * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`,
          fragmentShader:
            'void main() { float d = 1.0 - min(1.0, length(gl_PointCoord - 0.5) * 2.0); gl_FragColor = vec4(0.9, 0.92, 1.0, d * 0.62); }',
          transparent: true,
          depthWrite: false,
        }),
      ),
    );
    snow.frustumCulled = false;
    scene.add(snow);
  };

  // ── Rain round the box ──
  let rain = null;
  const makeRain = () => {
    const rnd = seeded(31);
    const n = lowEnd ? 160 : 300;
    const at = new Float32Array(n * 6);
    for (let i = 0; i < n; i += 1) {
      let x = -5 + rnd() * 9;
      const z = -5 + rnd() * 9;
      if (x > -S - 0.1 && z > -S - 0.1 && x < S + 0.1 && z < S + 0.1) x -= 4.2;
      const y = rnd() * 8;
      at.set([x, y, z, x, y + 0.17, z], i * 6);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(at, 3));
    const uFall = { value: 0 };
    rain = new LineSegments(
      own(g),
      own(
        new ShaderMaterial({
          uniforms: { uFall },
          vertexShader: `uniform float uFall; void main() { vec3 p = position; float top = (gl_VertexID % 2) == 1 ? 0.17 : 0.0;
            p.y = mod(position.y - top - uFall, 8.0) - 2.2 + top; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
          fragmentShader: 'void main() { gl_FragColor = vec4(0.72, 0.92, 0.96, 0.3); }',
          transparent: true,
          depthWrite: false,
        }),
      ),
    );
    rain.frustumCulled = false;
    scene.add(rain);
  };

  // ── What's theirs: covers, notes, the monitor ──
  const { rects, height: ART_H } = packSheet(artCells(lowEnd ? 0.66 : 1), ART_W);
  const artCanvas = document.createElement('canvas');
  artCanvas.width = ART_W;
  artCanvas.height = ART_H;
  const pen = artCanvas.getContext('2d');
  const artTex = own(textureOf(artCanvas));
  // The walls are seen at a slant: without this a poster goes soft from across the room.
  artTex.anisotropy = Math.min(lowEnd ? 4 : 12, gl.capabilities.getMaxAnisotropy());
  const artSheet = { w: ART_W, h: ART_H, cells: rects };
  const artMat = popping(
    new MeshLambertMaterial({
      map: artTex,
      vertexColors: true,
      emissive: '#ffffff',
      emissiveMap: artTex,
      emissiveIntensity: 0.2,
    }),
    uT,
  );
  const artMesh = mesh(new BufferGeometry(), artMat, { cast: true, receive: true });
  const screen = mesh(
    new BufferGeometry(),
    popping(new MeshBasicMaterial({ map: artTex, toneMapped: false }), uT),
  );
  const lift = mesh(new BufferGeometry(), artMat.clone(), { cast: false });
  lift.material.onBeforeCompile = artMat.onBeforeCompile;
  lift.material.customProgramCacheKey = artMat.customProgramCacheKey;
  lift.material.emissiveIntensity = 0.42;
  lift.visible = false;
  let counts = { films: 0, books: 0, music: 0, stubs: 0 };
  let nameTex = null;
  let sign = '';
  let growEnd = 0; // something new is popping in until then
  const drawnAs = {}; // what each place on the sheet shows now
  const news = new Set(); // places whose cover has just arrived
  let sendTimer = 0;

  const cover = (k, slot, cell, still0) =>
    k.piece(
      ...slot.p,
      0,
      () => {
        k.add(new PlaneGeometry(slot.w, slot.h), '#fff', 0, 0, 0, { r: slot.r, cell });
        // The face sits just in front of its frame or pages.
        const back = new Kit(artSheet);
        back.box(
          slot.w * (slot.d > 0.02 ? 1.05 : 1.01),
          slot.h * (slot.d > 0.02 ? 1.035 : 1.01),
          slot.d,
          slot.frame,
          0,
          0,
          -slot.d / 2 - 0.0015,
          0.005,
        );
        k.add(back.geometry('matte'), slot.frame, 0, 0, 0, { r: slot.r });
      },
      { still: still0, delay: news.has(cell) ? clock + 0.12 : null },
    );

  const layOut = () => {
    const k = new Kit(artSheet);
    k.count = 8;
    // Every frame and most of the crate are always there; only real covers can be picked.
    const drawn = {
      films: FRAMES,
      books: counts.books,
      music: counts.music ? Math.max(counts.music, 4) : 0,
    };
    for (const list of ['films', 'books', 'music'])
      for (let i = 0; i < drawn[list]; i += 1) cover(k, COVERS[list][i], `${list}${i}`);
    // Where no book faces out, a few spines stand instead.
    for (let i = counts.books; i < SLOTS.books; i += 1) {
      const { p, h } = COVERS.books[i];
      for (let n = 0; n < 5; n += 1) {
        const tall = 0.25 + ((i * 7 + n * 5) % 6) * 0.019;
        k.box(
          0.036,
          tall,
          0.19,
          '#fff',
          p[0] - 0.085 + n * 0.041,
          p[1] - h / 2 + tall / 2 - 0.004,
          p[2] - 0.085,
          0.004,
          { cell: `spine${(i * 3 + n) % SPINES.length}` },
        );
      }
    }
    k.sheetOf(NOTES_AT.w, NOTES_AT.h, '#fff', ...NOTES_AT.p, { cell: 'notes' });
    // A stub for every plan they've been to.
    STUBS_AT.slice(0, counts.stubs).forEach(({ p, tilt }, i) =>
      k.box(0.112, 0.062, 0.004, '#fff', ...p, 0.002, {
        r: [0, 0, tilt],
        cell: `spine${i % SPINES.length}`,
      }),
    );
    artMesh.geometry.dispose();
    artMesh.geometry = own(k.geometry('matte'));
    const s = new Kit(artSheet);
    s.pop = [0.66, 0, -S + 0.36, 0.18];
    s.sheetOf(SCREEN_AT.w, SCREEN_AT.h, '#fff', ...SCREEN_AT.p, { cell: 'screen' });
    screen.geometry.dispose();
    screen.geometry = own(s.geometry('matte'));
  };

  // Your own empty spots: an "Add" card, or one of our prints when the room is photographed.
  let invites = [];
  const drawInvites = (asPrints = false) =>
    invites.forEach(([rect, label], i) =>
      asPrints ? drawPrint(pen, rect, i + 1) : drawAdd(pen, rect, label),
    );

  /** Paints a place on the sheet, unless it already shows exactly that. */
  const paint = (cell, what, draw) => {
    if (drawnAs[cell] === what) return false;
    drawnAs[cell] = what;
    draw(rects[cell]);
    return true;
  };
  /** Pictures arrive one by one; the sheet is sent to the graphics chip at most every 220 ms. */
  const sendSoon = () => {
    if (dead || sendTimer) return;
    sendTimer = window.setTimeout(() => {
      sendTimer = 0;
      if (dead) return;
      artTex.needsUpdate = true;
      ask();
    }, 220);
  };
  /** The room is standing: what changes from now on pops in by itself. */
  const settled = () => !still && clock > popEnd;

  const setContents = (next) => {
    invites = [];
    news.clear();
    pen.fillStyle = '#fff';
    pen.fillRect(rects.plain.x - 4, rects.plain.y - 4, rects.plain.w + 8, rects.plain.h + 8);
    SPINES.forEach((c, i) => {
      const { x, y, w, h } = rects[`spine${i}`];
      pen.fillStyle = c;
      pen.fillRect(x - 4, y - 4, w + 8, h + 8);
    });
    paint('notes', JSON.stringify([next.notes, next.notesEmpty]), (r) =>
      drawNotes(pen, r, next.notes, next.notesEmpty),
    );
    paint('screen', JSON.stringify(next.screen), (r) => drawScreen(pen, r, next.screen));
    const was = JSON.stringify(counts);
    for (const list of ['films', 'books', 'music']) {
      const items = next[list].slice(0, SLOTS[list]);
      items.forEach((item, i) => {
        const cell = `${list}${i}`;
        const what = `${item.title}|${item.thumbUrl}`;
        const fresh = paint(cell, what, (r) =>
          drawCover(pen, r, item, () => drawnAs[cell] === what).then((came) => came && sendSoon()),
        );
        if (fresh && settled()) news.add(cell);
      });
      counts = { ...counts, [list]: items.length };
      const frames = list === 'films' ? FRAMES : list === 'music' ? SLOTS.music : 0;
      for (let i = items.length; i < frames; i += 1) {
        const print = i + (list === 'music' ? 3 : 0);
        paint(`${list}${i}`, `print ${print}`, (r) => drawPrint(pen, r, print));
      }
      // Your own empty spot invites you.
      if (next.editable && items.length < Math.min(5, SLOTS[list])) {
        const label = items.length
          ? 'Add'
          : { films: 'Add a film', books: 'Add a book', music: 'Add music' }[list];
        invites.push([rects[`${list}${items.length}`], label]);
        drawnAs[`${list}${items.length}`] = `invite ${label}`;
        counts[list] += 1;
      }
    }
    drawInvites();
    counts.stubs = Math.min(STUBS_AT.length, next.stubs || 0);
    vinyl.visible = next.music.length > 0;
    if (JSON.stringify(counts) !== was || news.size || !artMesh.geometry.attributes.position)
      layOut();
    if (news.size) growEnd = clock + 0.2 + POP;
    artTex.needsUpdate = true;
    redrawShadow();
  };
  const lightSign = () => {
    nameTex?.dispose();
    nameTex = paintNeon(sign, MOODS[mood].neon);
    neon.material.map = nameTex;
    neon.material.needsUpdate = true;
    ask();
  };
  /** The name in neon over the window. */
  const setName = (name) => {
    if (name === sign) return;
    sign = name;
    lightSign();
  };
  /** Their taste changed: other objects, maybe other colours. Only what is new pops in. */
  const furnish = (nextThings, nextCloth) => {
    const spot = (o) => `${o.id} ${o.slot}`;
    const had = new Set(things.map(spot));
    const same = nextThings.length === had.size && nextThings.every((o) => had.has(spot(o)));
    if (same && nextCloth === clothId) return;
    const recolour = nextCloth !== clothId;
    things = nextThings;
    clothId = nextCloth;
    cloth = PALETTES[nextCloth] || PALETTES.classic;
    const k = furniture(
      still || clock > popEnd ? (o) => (still || had.has(spot(o)) ? -9 : clock + 0.12) : undefined,
    );
    for (const [m, bin] of [
      [matte, 'matte'],
      [shine, 'shine'],
      [lit, 'lit'],
      [soft, 'soft'],
    ]) {
      m.geometry.dispose();
      trash.delete(m.geometry);
      m.geometry = own(k.geometry(bin));
    }
    if (recolour) {
      const old = matte.material.map;
      matte.material.map = own(paintSurfaces(cloth.rug));
      old.dispose();
      trash.delete(old);
      setMood(mood);
    }
    boxes = boxesNow();
    ways = outingsFor(rugTaken());
    if (settled()) growEnd = clock + 0.2 + POP;
    redrawShadow();
  };

  // ── Mood and lights ──
  let mood = 'night';
  let lamps = true;
  let flicker = 1;
  let playing = false;
  let beat = 0;
  const light = () => {
    const m = MOODS[mood];
    const on = (lamps ? 1 : 0.04) * m.lamps;
    lampL.intensity = 5.2 * on;
    bedL.intensity = 4.4 * on;
    neonL.intensity = 4 * on * flicker * (1 + beat * 0.5);
    neon.material.color.setScalar((lamps ? 1 : 0.14) * flicker * (1 + beat * 0.15));
    glows.material.uniforms.uPower.value =
      Math.min(1, on * (m.lamps < 1 ? 1.4 : 1)) * (1 + beat * 0.3);
    lit.material.color.setScalar(lamps ? 1 : 0.35);
    screen.material.color.setScalar(lamps ? 1 : 0.4);
  };
  const setMood = (next) => {
    mood = MOODS[next] ? next : 'night';
    const m = MOODS[mood];
    gl.toneMappingExposure = m.exposure;
    hemi.color.set(m.sky);
    hemi.groundColor.set(m.ground);
    sun.color.set(m.sun);
    sun.position.set(...m.from);
    walls.material.color.set(m.wall).offsetHSL(cloth.hue, 0, 0);
    shell.material.color.set(m.shell).offsetHSL(cloth.hue, 0, 0);
    edge.material.color.set(m.edge);
    neonL.color.set(m.neon);
    outside.material.map = viewOf(mood);
    outside.material.needsUpdate = true;
    patchM.material.color.set(m.beam).multiplyScalar(m.patch);
    shaftM.material.color.set(m.beam).multiplyScalar(m.shaft);
    soft.material.opacity = m.floorShade;
    if (mood === 'rain' && !rain) makeRain();
    if (rain) rain.visible = mood === 'rain';
    uKind.value = KINDS.indexOf(mood);
    if (mood === 'night' && !snow && !lowEnd && !still) makeSnow();
    if (snow) snow.visible = mood === 'night';
    if (sign) lightSign();
    setLamps(lamps);
    redrawShadow();
  };
  const setLamps = (on) => {
    lamps = on;
    const m = MOODS[mood];
    hemi.intensity = m.fill * (on ? 1 : 0.62);
    sun.intensity = m.sunPower * (on ? 1 : 0.8);
    light();
    ask();
  };
  const redrawShadow = () => {
    gl.shadowMap.needsUpdate = true;
    ask();
  };

  // ── Camera ──
  let view = 'room';
  let insets = {};
  let size = { w: 1, h: 1 };
  const look = { az: 0, el: 0, zoom: 1 };
  const cur = { x: 0, y: 1.5, z: 0, az: still ? 45 : 80, el: still ? 29 : 42, r: 27, dx: 0, dy: 0 };
  const goal = { ...cur };
  const aim = (jump = false) => {
    const v = VIEWS[view];
    const f = frame(view, size, insets, FOV);
    [goal.x, goal.y, goal.z] = v.t;
    goal.az = v.az + look.az;
    goal.el = v.el + look.el;
    goal.r = f.r / look.zoom;
    goal.dx = f.dx;
    goal.dy = f.dy;
    if (jump) Object.assign(cur, goal);
    ask();
  };
  const place = () => {
    const a = cur.az * DEG;
    const e = cur.el * DEG;
    cam.position.set(
      cur.x + cur.r * Math.sin(a) * Math.cos(e),
      cur.y + cur.r * Math.sin(e),
      cur.z + cur.r * Math.cos(a) * Math.cos(e),
    );
    cam.lookAt(cur.x, cur.y, cur.z);
    cam.setViewOffset(size.w, size.h, cur.dx, cur.dy, size.w, size.h);
  };
  const setView = (id, nextInsets) => {
    if (id !== view) Object.assign(look, { az: 0, el: 0, zoom: 1 });
    view = VIEWS[id] ? id : 'room';
    if (nextInsets) insets = nextInsets;
    // Close up, the beam from the window would be a plain wedge in front of the lens.
    shaftM.visible = view === 'room';
    if (view === 'room') pick(null);
    aim(still);
  };

  // ── A picked cover leans out towards you ──
  let picked = null;
  let lifted = 0;
  const pick = (list, i = 0) => {
    const slot = list && COVERS[list]?.[i];
    if (!slot || i >= counts[list]) {
      picked = null;
      ask();
      return;
    }
    picked = slot;
    lifted = 0;
    const k = new Kit(artSheet);
    cover(k, { ...slot, p: [0, 0, 0] }, `${list}${i}`, true);
    lift.geometry.dispose();
    lift.geometry = own(k.geometry('matte'));
    lift.visible = true;
    ask();
  };

  // ── The loop: runs only while something moves ──
  let raf = 0;
  let last = 0;
  let clock = still ? 99 : 0;
  let slow = 0.016;
  let frames = 0;
  let shown = false;
  let dead = false;
  // After two minutes with nobody touching anything, the small movements rest until someone does.
  let seen = performance.now();
  const REST_AFTER = 120_000;
  const ask = () => {
    if (raf || dead || !shown) return;
    last = 0;
    raf = requestAnimationFrame(tick);
  };
  const tick = (now) => {
    raf = 0;
    if (dead) return;
    const gap = last ? (now - last) / 1000 : 0.016;
    const opening = clock < popEnd + 0.8;
    const growing = clock < growEnd;
    let moving = opening || growing;
    for (const p of Object.keys(cur))
      if (Math.abs(goal[p] - cur[p]) > (p[0] === 'd' ? 0.4 : 0.0015)) moving = true;
    if (picked ? lifted < 1 : lift.visible) moving = true;
    const ambient = !still && (playing || trip || now - seen < REST_AFTER);
    // Small movements don't need every frame: 30 a second for the cat, a record or rain, 20 for snow.
    const every = trip || playing || mood === 'rain' ? 0.031 : 0.048;
    if (!moving && ambient && gap < (lowEnd ? every * 1.5 : every)) {
      last ||= now;
      raf = requestAnimationFrame(tick);
      return;
    }
    last = now;
    const dt = Math.min(0.1, gap);
    const ease = still ? 1 : 1 - Math.exp(-dt * 5.2);
    for (const p of Object.keys(cur)) {
      const d = goal[p] - cur[p];
      cur[p] = Math.abs(d) > (p[0] === 'd' ? 0.4 : 0.0015) ? cur[p] + d * ease : goal[p];
    }
    clock += dt;
    if (growing) {
      uT.value = clock;
      gl.shadowMap.needsUpdate = true;
    }
    if (opening) {
      uT.value = clock;
      const t = clock - popEnd * 0.6;
      const was = flicker;
      flicker = t < 0 ? 0 : [1, 0.15, 1, 0.3, 1][Math.min(4, Math.floor(t / 0.09))];
      if (was !== flicker) light();
      gl.shadowMap.needsUpdate = true;
    }
    if (picked || lift.visible) {
      lifted += ((picked ? 1 : 0) - lifted) * (still ? 1 : ease * 1.4);
      if (Math.abs((picked ? 1 : 0) - lifted) < 0.01) lifted = picked ? 1 : 0;
      if (picked) lift.userData.slot = picked;
      const { p, n } = lift.userData.slot;
      lift.position.set(...p).addScaledVector(new Vector3(...n), 0.004 + lifted * 0.13);
      lift.scale.setScalar(1 + lifted * 0.1);
      if (!lifted && !picked) lift.visible = false;
    }
    if (!still) {
      uTime.value = (now / 1000) % 3600;
      moveCat(dt, now / 1000);
    }
    if (playing && !still) {
      vinyl.rotation.y -= dt * 3.5;
      beat = Math.max(0, Math.sin(now * 0.0088)) ** 5;
      light();
    }
    armSpin.rotation.y += ((playing ? 1.02 : 1.72) - armSpin.rotation.y) * ease;
    if (mood === 'rain' && rain && !still) rain.material.uniforms.uFall.value = (now / 1000) * 5.5;
    const wanted = moving && !opening ? quick : sharp;
    if (wanted !== ratio) {
      ratio = wanted;
      gl.setPixelRatio(ratio);
      glows.material.uniforms.uScale.value = glowScale();
    }
    place();
    gl.render(scene, cam);
    frames += 1;
    // A slow phone draws fewer pixels rather than fewer frames.
    if (moving && !opening) {
      slow = slow * 0.95 + Math.min(0.06, gap) * 0.05;
      if (slow > 0.026 && quick > 1) {
        quick = Math.max(1, quick - 0.25);
        slow = 0.016;
      }
    }
    if ((moving || ambient) && !document.hidden) raf = requestAnimationFrame(tick);
  };

  const glowScale = () => (size.h * ratio) / (2 * Math.tan((FOV * DEG) / 2));
  const resize = () => {
    size = { w: host.clientWidth || 1, h: host.clientHeight || 1 };
    cam.aspect = size.w / size.h;
    cam.updateProjectionMatrix();
    gl.setSize(size.w, size.h, false);
    glows.material.uniforms.uScale.value = glowScale();
    aim(!shown);
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(host);
  const wake = () => {
    seen = performance.now();
    if (!document.hidden) ask();
  };
  document.addEventListener('visibilitychange', wake);
  const SIGNS = ['pointerdown', 'pointermove', 'keydown'];
  SIGNS.forEach((e) => window.addEventListener(e, wake, { passive: true }));

  // ── Touch: drag turns the room, pinch or wheel comes closer, a tap picks ──
  const ray = new Raycaster();
  const point = new Vector2();
  const boxesNow = () =>
    tapBoxes(things).map(([id, c, s]) => [
      id,
      new Box3().setFromCenterAndSize(new Vector3(...c), new Vector3(...s)),
    ]);
  let boxes = boxesNow();
  const coverBox = (slot) => {
    const deep = 0.06;
    const flat = Math.abs(slot.n[0]) > 0.9;
    const slant = Math.abs(slot.n[0]) > 0.1 && !flat;
    return new Box3().setFromCenterAndSize(
      new Vector3(...slot.p),
      slant
        ? new Vector3(slot.w * 0.8, slot.h, slot.w * 0.6)
        : new Vector3(flat ? deep : slot.w, slot.h, flat ? slot.w : deep),
    );
  };
  const hit = new Vector3();
  const hit2 = new Vector3();
  const catBox = new Box3();
  const catSize = new Vector3(0.36, 0.3, 0.36);
  const under = (e) => {
    const r = canvas.getBoundingClientRect();
    point.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(point, cam);
    let best = null;
    const test = (box, answer, bias = 0) => {
      if (!ray.ray.intersectBox(box, hit)) return;
      const d = hit.distanceTo(cam.position) - bias;
      if (!best || d < best.d) best = { d, ...answer };
    };
    for (const [id, box] of boxes) test(box, { id });
    const at = trip ? cat.position : sleeper.position;
    test(catBox.setFromCenterAndSize(hit2.copy(at).setY(at.y + 0.1), catSize), { id: 'cat' }, 0.4);
    for (const list of ['films', 'books', 'music'])
      for (let i = 0; i < counts[list]; i += 1)
        test(coverBox(COVERS[list][i]), { id: list, item: [list, i] }, 0.35);
    return best;
  };
  const fingers = new Map();
  let start = null;
  let pinch = 1;
  const spread = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y) || 1;
  };
  const down = (e) => {
    if (e.button > 0) return;
    canvas.setPointerCapture?.(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    start =
      fingers.size === 1
        ? { x: e.clientX, y: e.clientY, az: look.az, el: look.el, moved: false }
        : null;
    if (fingers.size === 2) pinch = spread() / look.zoom;
  };
  const move = (e) => {
    if (!fingers.has(e.pointerId)) {
      if (e.pointerType === 'mouse') canvas.style.cursor = under(e) ? 'pointer' : '';
      return;
    }
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 2) {
      look.zoom = Math.max(0.85, Math.min(2.6, spread() / pinch));
      aim();
      return;
    }
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!start.moved && Math.hypot(dx, dy) > 8) {
      start.moved = true;
      onFirstTouch?.();
    }
    if (!start.moved) return;
    [look.az, look.el] = clampLook(view, start.az - dx * 0.24, start.el + dy * 0.16);
    aim();
  };
  const up = (e) => {
    fingers.delete(e.pointerId);
    const tapped = start && !start.moved;
    start = null;
    if (!tapped || e.type === 'pointercancel') return;
    const found = under(e);
    if (found?.id === 'cat') {
      if (!still) wakeCat();
      onFirstTouch?.();
      return;
    }
    onTap?.(found?.id || null, found?.item || null);
  };
  const wheel = (e) => {
    e.preventDefault();
    look.zoom = Math.max(0.85, Math.min(2.6, look.zoom * Math.exp(-e.deltaY * 0.001)));
    aim();
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', wheel, { passive: false });

  resize();
  return {
    setContents,
    setName,
    furnish,
    setMood,
    setLamps,
    setView,
    pick,
    setPlaying: (on) => {
      playing = on;
      if (!on) {
        beat = 0;
        light();
      }
      ask();
    },
    /** Turn the room a step (arrow keys). */
    nudge: (deg) => {
      [look.az, look.el] = clampLook(view, look.az + deg, look.el);
      aim(still);
    },
    /** Start drawing, once the first contents and mood are in. */
    show: () => {
      shown = true;
      ask();
    },
    /**
     * A still of the whole room, w × h px, for sharing: a canvas with a clear background. `insets`
     * keep the room out of the parts the words go on. The screen keeps what it was showing.
     */
    snapshot: (w, h, shotInsets = {}) => {
      const kept = { size, view, insets, cur: { ...cur }, goal: { ...goal }, look: { ...look } };
      const keptPop = uT.value;
      const seenLift = lift.visible;
      const uGlow = glows.material.uniforms.uScale;
      const keptGlow = uGlow.value;
      uT.value = 99;
      flicker = 1;
      light();
      lift.visible = false;
      shaftM.visible = true;
      size = { w, h };
      view = 'room';
      insets = shotInsets;
      Object.assign(look, { az: 0, el: 0, zoom: 1 });
      gl.setPixelRatio(1);
      gl.setSize(w, h, false);
      uGlow.value = h / (2 * Math.tan((FOV * DEG) / 2));
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      aim(true);
      place();
      gl.shadowMap.needsUpdate = true;
      if (invites.length) {
        drawInvites(true);
        artTex.needsUpdate = true;
      }
      gl.render(scene, cam);
      const still2d = document.createElement('canvas');
      still2d.width = w;
      still2d.height = h;
      still2d.getContext('2d').drawImage(canvas, 0, 0);
      // Back to what was on screen.
      if (invites.length) {
        drawInvites();
        artTex.needsUpdate = true;
      }
      uT.value = keptPop;
      lift.visible = seenLift;
      ({ size, view, insets } = kept);
      shaftM.visible = view === 'room';
      Object.assign(look, kept.look);
      gl.setPixelRatio(ratio);
      gl.setSize(size.w, size.h, false);
      uGlow.value = keptGlow;
      cam.aspect = size.w / size.h;
      cam.updateProjectionMatrix();
      Object.assign(goal, kept.goal);
      Object.assign(cur, kept.cur);
      place();
      gl.shadowMap.needsUpdate = true;
      gl.render(scene, cam);
      ask();
      return still2d;
    },
    stats: () => ({
      frames,
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      ratio,
    }),
    dispose: () => {
      dead = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(sendTimer);
      watcher.disconnect();
      document.removeEventListener('visibilitychange', wake);
      SIGNS.forEach((e) => window.removeEventListener(e, wake));
      nameTex?.dispose();
      trash.forEach((x) => x.dispose());
      gl.dispose();
      // Hand the memory back at once: the globe needs it.
      gl.forceContextLoss();
      canvas.remove();
    },
  };
}
