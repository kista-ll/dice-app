import * as THREE from "https://unpkg.com/three@0.180.0/build/three.module.js";

const SUPPORTED_SIDES = [6, 8, 10, 12];

const diceCountSelect = document.getElementById("diceCount");
const diceSidesSelect = document.getElementById("diceSides");
const rollButton = document.getElementById("rollButton");
const summary = document.getElementById("summary");
const diceList = document.getElementById("diceList");
const total = document.getElementById("total");
const sceneContainer = document.getElementById("scene");

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
sceneContainer.appendChild(renderer.domElement);

camera.position.set(0, 7.8, 12.2);
camera.lookAt(0, 0.3, 0);

const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
scene.add(ambientLight);

const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
keyLight.position.set(6, 10, 4);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.left = -12;
keyLight.shadow.camera.right = 12;
keyLight.shadow.camera.top = 12;
keyLight.shadow.camera.bottom = -12;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.6);
fillLight.position.set(-8, 5, -2);
scene.add(fillLight);

const tableMaterial = new THREE.MeshStandardMaterial({
  color: 0xd7dee9,
  roughness: 0.98,
  metalness: 0.02
});
const table = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), tableMaterial);
table.rotation.x = -Math.PI / 2;
table.position.y = -0.8;
table.receiveShadow = true;
scene.add(table);

const backWall = new THREE.Mesh(
  new THREE.PlaneGeometry(24, 12),
  new THREE.MeshBasicMaterial({ color: 0xf8fbff, transparent: true, opacity: 0.55 })
);
backWall.position.set(0, 5.1, -8.9);
scene.add(backWall);

const diceGroup = new THREE.Group();
scene.add(diceGroup);

const animationState = {
  dice: [],
  rolling: false,
  startedAt: 0,
  durationMs: 1650
};

function populateSelect(selectElement, values, defaultValue) {
  for (const value of values) {
    const option = document.createElement("option");
    option.value = String(value);
    option.textContent = String(value);
    if (value === defaultValue) {
      option.selected = true;
    }
    selectElement.appendChild(option);
  }
}

function populateRangeSelect(selectElement, start, end, defaultValue) {
  for (let value = start; value <= end; value += 1) {
    const option = document.createElement("option");
    option.value = String(value);
    option.textContent = String(value);
    if (value === defaultValue) {
      option.selected = true;
    }
    selectElement.appendChild(option);
  }
}

function rollDie(sides) {
  const maxUint32PlusOne = 0x100000000;
  const acceptableRange = Math.floor(maxUint32PlusOne / sides) * sides;
  const randomArray = new Uint32Array(1);

  let randomValue;
  do {
    crypto.getRandomValues(randomArray);
    randomValue = randomArray[0];
  } while (randomValue >= acceptableRange);

  return (randomValue % sides) + 1;
}

function rollDice(count, sides) {
  return Array.from({ length: count }, () => rollDie(sides));
}

function easeOutCubic(value) {
  return 1 - Math.pow(1 - value, 3);
}

function easeOutBack(value) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(value - 1, 3) + c1 * Math.pow(value - 1, 2);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function createRoundedCanvasTexture(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 244);

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 128px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(text), 128, 132);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createD6Materials() {
  const materials = [];
  for (let face = 1; face <= 6; face += 1) {
    materials.push(new THREE.MeshStandardMaterial({
      map: createRoundedCanvasTexture(face),
      roughness: 0.55,
      metalness: 0.1
    }));
  }
  return materials;
}

function buildPentagonalTrapezohedronGeometry() {
  const topY = 1.22;
  const ringY = 0.38;
  const ringRadius = 0.98;
  const bottomY = -1.22;
  const top = new THREE.Vector3(0, topY, 0);
  const bottom = new THREE.Vector3(0, bottomY, 0);

  const upperRing = [];
  const lowerRing = [];

  for (let index = 0; index < 5; index += 1) {
    const upperAngle = (index / 5) * Math.PI * 2;
    const lowerAngle = upperAngle + Math.PI / 5;

    upperRing.push(new THREE.Vector3(
      Math.cos(upperAngle) * ringRadius,
      ringY,
      Math.sin(upperAngle) * ringRadius
    ));

    lowerRing.push(new THREE.Vector3(
      Math.cos(lowerAngle) * ringRadius,
      -ringY,
      Math.sin(lowerAngle) * ringRadius
    ));
  }

  const positions = [];

  function pushTriangle(a, b, c) {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  }

  for (let index = 0; index < 5; index += 1) {
    const next = (index + 1) % 5;

    // face 1,3,5,7,9
    pushTriangle(top, upperRing[index], lowerRing[index]);
    pushTriangle(top, lowerRing[index], upperRing[next]);

    // face 2,4,6,8,10
    pushTriangle(bottom, lowerRing[index], upperRing[next]);
    pushTriangle(bottom, upperRing[next], lowerRing[next]);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.scale(0.78, 0.78, 0.78);
  return geometry;
}

function createGeometryForSides(sides) {
  switch (sides) {
    case 6:
      return new THREE.BoxGeometry(1.35, 1.35, 1.35, 1, 1, 1);
    case 8:
      return new THREE.OctahedronGeometry(1.18, 0);
    case 10:
      return buildPentagonalTrapezohedronGeometry();
    case 12:
      return new THREE.DodecahedronGeometry(1.12, 0);
    default:
      throw new Error(`unsupported sides: ${sides}`);
  }
}

function createMaterialForSides(sides) {
  if (sides === 6) {
    return createD6Materials();
  }

  return new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.52,
    metalness: 0.1
  });
}

function extractUniqueFaceNormals(geometry) {
  const nonIndexed = geometry.toNonIndexed();
  const position = nonIndexed.getAttribute("position");
  const map = new Map();

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1);
    c.fromBufferAttribute(position, i + 2);

    ab.subVectors(b, a);
    ac.subVectors(c, a);
    normal.crossVectors(ab, ac).normalize();

    const key = [
      Math.round(normal.x * 1000),
      Math.round(normal.y * 1000),
      Math.round(normal.z * 1000)
    ].join(",");

    if (!map.has(key)) {
      map.set(key, normal.clone());
    }
  }

  return [...map.values()];
}

function sortNormalsForStableOrder(normals) {
  return [...normals].sort((left, right) => {
    if (Math.abs(left.y - right.y) > 1e-6) {
      return right.y - left.y;
    }

    const leftAngle = Math.atan2(left.z, left.x);
    const rightAngle = Math.atan2(right.z, right.x);
    return leftAngle - rightAngle;
  });
}

function quaternionForFaceUp(normal, yawAngle) {
  const up = new THREE.Vector3(0, 1, 0);
  const base = new THREE.Quaternion().setFromUnitVectors(normal.clone().normalize(), up);
  const yaw = new THREE.Quaternion().setFromAxisAngle(up, yawAngle);
  return yaw.multiply(base);
}

function buildTargetQuaternionMap(sides, geometry, mesh) {
  if (sides === 6) {
    const map = new Map();
    map.set(1, quaternionForFaceUp(new THREE.Vector3( 1, 0, 0), 0));
    map.set(2, quaternionForFaceUp(new THREE.Vector3(-1, 0, 0), 0));
    map.set(3, quaternionForFaceUp(new THREE.Vector3( 0, 1, 0), 0));
    map.set(4, quaternionForFaceUp(new THREE.Vector3( 0,-1, 0), 0));
    map.set(5, quaternionForFaceUp(new THREE.Vector3( 0, 0, 1), 0));
    map.set(6, quaternionForFaceUp(new THREE.Vector3( 0, 0,-1), 0));
    return map;
  }

  const faces = getFaceData(geometry);
  const grouped = sortFaceGroups(groupFacesByNormal(faces));

  // ラベル生成
  grouped.forEach((face, index) => {
    const label = createNumberSprite(index + 1);
    label.position.copy(face.center.clone().multiplyScalar(1.12));
    label.scale.set(0.55, 0.55, 0.55);
    const lookTarget = label.position.clone().add(face.normal);
    label.lookAt(lookTarget);
    mesh.add(label);
  });

  const map = new Map();
  grouped.forEach((face, index) => {
    map.set(index + 1, quaternionForFaceUp(face.normal, 0));
  });

  return map;
}

function getFaceData(geometry) {
  const source = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const position = source.getAttribute("position");

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const center = new THREE.Vector3();

  const faces = [];

  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1);
    c.fromBufferAttribute(position, i + 2);

    ab.subVectors(b, a);
    ac.subVectors(c, a);
    normal.crossVectors(ab, ac).normalize();

    center.copy(a).add(b).add(c).multiplyScalar(1 / 3);

    faces.push({
      normal: normal.clone(),
      center: center.clone()
    });
  }

  return faces;
}

function groupFacesByNormal(faces) {
  const groups = new Map();

  for (const face of faces) {
    const key = [
      Math.round(face.normal.x * 1000),
      Math.round(face.normal.y * 1000),
      Math.round(face.normal.z * 1000)
    ].join(",");

    if (!groups.has(key)) {
      groups.set(key, {
        normal: face.normal.clone(),
        centers: []
      });
    }

    groups.get(key).centers.push(face.center.clone());
  }

  return [...groups.values()].map((group) => {
    const center = new THREE.Vector3();
    for (const value of group.centers) {
      center.add(value);
    }
    center.multiplyScalar(1 / group.centers.length);

    return {
      normal: group.normal,
      center
    };
  });
}

function sortFaceGroups(faceGroups) {
  return [...faceGroups].sort((left, right) => {
    if (Math.abs(left.normal.y - right.normal.y) > 1e-6) {
      return right.normal.y - left.normal.y;
    }

    const leftAngle = Math.atan2(left.normal.z, left.normal.x);
    const rightAngle = Math.atan2(right.normal.z, right.normal.x);
    return leftAngle - rightAngle;
  });
}

function createNumberSprite(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 120px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(text), 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  return new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, transparent: true })
  );
}

function attachFaceLabels(mesh, sides, geometry) {
  if (sides === 6) return;

  const faces = getFaceData(geometry);
  const grouped = sortFaceGroups(groupFacesByNormal(faces));

  grouped.forEach((face, index) => {
    const label = createNumberSprite(index + 1);
    label.position.copy(face.center.clone().multiplyScalar(1.12));
    label.scale.set(0.55, 0.55, 0.55);

    const outward = face.normal.clone().normalize();
    const lookTarget = label.position.clone().add(outward);
    label.lookAt(lookTarget);

    mesh.add(label);
  });

  return grouped;
}

function createDie(sides, position) {
  const geometry = createGeometryForSides(sides);
  const material = createMaterialForSides(sides);
  const mesh = new THREE.Mesh(geometry, material);

  mesh.castShadow = true;
  mesh.position.copy(position);

  const targetQuaternionMap = buildTargetQuaternionMap(sides, geometry, mesh);

  return {
    mesh,
    sides,
    targetQuaternionMap,
    currentResult: null,
    startPosition: position.clone(),
    endPosition: position.clone(),
    startQuaternion: new THREE.Quaternion(),
    endQuaternion: new THREE.Quaternion(),
    jitter: Math.random()
  };
}

function disposeObject3D(object) {
  object.traverse((child) => {
    if (child.geometry) {
      child.geometry.dispose();
    }

    if (child.material) {
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      for (const material of materials) {
        if (material.map) material.map.dispose();
        material.dispose();
      }
    }
  });
}

function clearDice() {
  for (const die of animationState.dice) {
    diceGroup.remove(die.mesh);
    disposeObject3D(die.mesh);
  }

  animationState.dice = [];
}

function computeGridPositions(count) {
  const positions = [];
  const columns = Math.min(4, Math.ceil(Math.sqrt(count)));
  const rows = Math.ceil(count / columns);
  const gapX = count === 1 ? 0 : 2.3;
  const gapZ = count <= 2 ? 0 : 2.2;

  const xStart = -((columns - 1) * gapX) / 2;
  const zStart = -((rows - 1) * gapZ) / 2;

  for (let index = 0; index < count; index += 1) {
    const column = index % columns;
    const row = Math.floor(index / columns);
    positions.push(new THREE.Vector3(
      xStart + column * gapX,
      0.1,
      zStart + row * gapZ
    ));
  }

  return positions;
}

function rebuildDice(count, sides) {
  clearDice();

  const positions = computeGridPositions(count);
  animationState.dice = positions.map((position) => createDie(sides, position));

  for (const die of animationState.dice) {
    diceGroup.add(die.mesh);
    die.mesh.position.copy(die.endPosition);
    die.mesh.rotation.set(0.35, 0.4, 0);
  }
}

function renderResults(results, sides) {
  diceList.innerHTML = "";

  results.forEach((value, index) => {
    const item = document.createElement("li");
    item.className = "dice-item";

    const label = document.createElement("span");
    label.className = "dice-label";
    label.textContent = `${index + 1}個目`;

    const number = document.createElement("span");
    number.className = "dice-value";
    number.textContent = String(value);

    item.appendChild(label);
    item.appendChild(number);
    diceList.appendChild(item);
  });

  const sum = results.reduce((accumulator, current) => accumulator + current, 0);
  summary.textContent = `${results.length}個のd${sides}を振りました`;
  total.textContent = `合計: ${sum}`;
}

function startRoll() {
  if (animationState.rolling) return;

  const count = Number(diceCountSelect.value);
  const sides = Number(diceSidesSelect.value);

  if (animationState.dice.length !== count || animationState.dice[0]?.sides !== sides) {
    rebuildDice(count, sides);
  }

  const results = rollDice(count, sides);
  renderResults(results, sides);

  animationState.startedAt = performance.now();
  animationState.rolling = true;
  rollButton.disabled = true;

  animationState.dice.forEach((die, index) => {
    const result = results[index];
    const targetBase = die.targetQuaternionMap.get(result);

    die.currentResult = result;
    die.startPosition = die.mesh.position.clone();
    die.endPosition = die.endPosition || die.mesh.position.clone();
    die.startQuaternion.copy(die.mesh.quaternion);

    const extraYaw = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      (Math.PI / 8) * (index % 4)
    );

    // 開始姿勢だけランダムにする
    die.startQuaternion.copy(
      new THREE.Quaternion().setFromEuler(new THREE.Euler(
        Math.PI * Math.random() * 2,
        Math.PI * Math.random() * 2,
        Math.PI * Math.random() * 2
      ))
    );
    die.mesh.quaternion.copy(die.startQuaternion);

    // 停止姿勢は targetBase を基準にし、必要なら上向き軸まわりの yaw だけ加える
    die.endQuaternion.copy(extraYaw.clone().multiply(targetBase));
  });
}

function updateAnimation(now) {
  if (!animationState.rolling) return;

  const rawProgress = clamp((now - animationState.startedAt) / animationState.durationMs, 0, 1);
  const eased = easeOutCubic(rawProgress);
  const bounce = easeOutBack(rawProgress);

  animationState.dice.forEach((die, index) => {
    const lift = Math.sin(Math.min(rawProgress * 1.12, 1) * Math.PI) * (2.2 + index * 0.06);
    const driftX = Math.sin(rawProgress * Math.PI * 2 + die.jitter * 2) * 0.35;
    const driftZ = Math.cos(rawProgress * Math.PI * 2 + die.jitter * 2) * 0.28;

    die.mesh.position.lerpVectors(
      die.startPosition,
      die.endPosition.clone().add(new THREE.Vector3(driftX * (1 - eased), 0, driftZ * (1 - eased))),
      bounce
    );
    die.mesh.position.y = die.endPosition.y + lift;

    die.mesh.quaternion.copy(die.startQuaternion).slerp(die.endQuaternion, eased);
  });

  if (rawProgress >= 1) {
    animationState.rolling = false;
    rollButton.disabled = false;

    animationState.dice.forEach((die) => {
      die.mesh.position.copy(die.endPosition);
      die.mesh.quaternion.copy(die.endQuaternion);
    });
  }
}

function resizeRenderer() {
  const width = sceneContainer.clientWidth;
  const height = sceneContainer.clientHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

function animate(now = 0) {
  requestAnimationFrame(animate);
  updateAnimation(now);
  renderer.render(scene, camera);
}

populateRangeSelect(diceCountSelect, 1, 10, 1);
populateSelect(diceSidesSelect, SUPPORTED_SIDES, 6);

diceSidesSelect.addEventListener("change", () => {
  rebuildDice(Number(diceCountSelect.value), Number(diceSidesSelect.value));
});

diceCountSelect.addEventListener("change", () => {
  rebuildDice(Number(diceCountSelect.value), Number(diceSidesSelect.value));
});

rollButton.addEventListener("click", startRoll);
window.addEventListener("resize", resizeRenderer);

resizeRenderer();
rebuildDice(1, 6);
animate();
