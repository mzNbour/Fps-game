import * as THREE from 'three';
import { buildAltMagazines } from './attachments';
import type { GunMaterialLibrary } from './materials';
import type { ArticulatedWeapon, WeaponId } from './types';

function extrudeProfile(
  pts: Array<[number, number]>,
  widthX: number,
  bevel = 0.002,
  steps = 1
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();

  const innerDepth = Math.max(0.001, widthX - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    steps,
    depth: innerDepth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -innerDepth / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function makeCylinderZ(
  rTop: number,
  rBot: number,
  length: number,
  radialSegments = 20
): THREE.CylinderGeometry {
  const geo = new THREE.CylinderGeometry(rTop, rBot, length, radialSegments);
  geo.rotateX(Math.PI / 2);
  return geo;
}

function addPicatinnyRail(
  parent: THREE.Object3D,
  mat: THREE.Material,
  zStart: number,
  zEnd: number,
  yBase: number,
  width = 0.021,
  slotPitch = 0.01,
  rotZ = 0,
  skinZone?: 'body' | 'accent'
): void {
  const railGroup = new THREE.Group();
  const len = Math.abs(zEnd - zStart);
  const zMid = (zStart + zEnd) / 2;

  const spine = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 0.004, len), mat);
  spine.position.set(0, 0.002, 0);
  if (skinZone) spine.userData.skinZone = skinZone;
  railGroup.add(spine);

  const count = Math.floor(len / slotPitch);
  const toothGeo = new THREE.BoxGeometry(width, 0.0045, slotPitch * 0.54);
  for (let i = 0; i < count; i++) {
    const z = -len / 2 + slotPitch * 0.5 + i * slotPitch;
    const tooth = new THREE.Mesh(toothGeo, mat);
    tooth.position.set(0, 0.0055, z);
    if (skinZone) tooth.userData.skinZone = skinZone;
    railGroup.add(tooth);
  }

  railGroup.position.set(0, yBase, zMid);
  railGroup.rotation.z = rotZ;
  parent.add(railGroup);
}

function tagSkin(obj: THREE.Object3D, zone: 'body' | 'accent'): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      if (!m.userData.skinZone) {
        m.userData.skinZone = zone;
      }
    }
  });
}

function finalizeShadows(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (mesh.userData.skinZone && !mesh.userData.defaultMat) {
        mesh.userData.defaultMat = mesh.material;
      }
    }
  });
}

// ============================================================================
// 1. M4 CARBINE (5.56x45mm NATO)
// ============================================================================
function buildM4Carbine(m: GunMaterialLibrary): ArticulatedWeapon {
  const root = new THREE.Group();

  // Lower Receiver (machined profile)
  const lowerPts: Array<[number, number]> = [
    [-0.085, 0.008],
    [0.095, 0.008],
    [0.095, -0.022],
    [0.055, -0.032],
    [-0.018, -0.032],
    [-0.038, -0.058],
    [-0.082, -0.058],
    [-0.085, -0.015],
  ];
  const lower = new THREE.Mesh(extrudeProfile(lowerPts, 0.032, 0.0025), m.anodizedReceiver);
  tagSkin(lower, 'body');
  root.add(lower);

  // Upper Receiver
  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.033, 0.034, 0.185), m.anodizedReceiver);
  upper.position.set(0, 0.024, 0.004);
  tagSkin(upper, 'body');
  root.add(upper);

  // Upper rail spine
  addPicatinnyRail(root, m.anodizedReceiver, -0.085, 0.092, 0.041, 0.021, 0.01, 0, 'accent');

  // Takedown & Pivot Pins + Hammer/Trigger Anti-Rotation Pins
  for (const pz of [-0.072, 0.082]) {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0034, 0.0034, 0.036, 10), m.parkerizedSteel);
    pin.rotation.z = Math.PI / 2;
    pin.position.set(0, -0.005, pz);
    root.add(pin);
  }
  for (const pz of [0.006, 0.032]) {
    const fcgPin = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.035, 8), m.chromeSteel);
    fcgPin.rotation.z = Math.PI / 2;
    fcgPin.position.set(0, -0.014, pz);
    root.add(fcgPin);
  }

  // Left-side Bolt Catch Paddle & Ambi Selector
  const boltCatch = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.016, 0.011), m.parkerizedSteel);
  boltCatch.position.set(-0.0175, 0.004, -0.014);
  root.add(boltCatch);

  const selector = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.007, 0.022), m.parkerizedSteel);
  selector.position.set(-0.018, -0.005, 0.056);
  selector.rotation.x = 0.4;
  root.add(selector);

  // Right-side Magazine Release Button & Fence
  const magRelease = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.009, 0.014), m.knurledSteel);
  magRelease.position.set(0.0175, -0.01, -0.026);
  root.add(magRelease);

  // Brass Deflector & Forward Assist on right side (+X)
  const deflector = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.016, 0.018), m.anodizedReceiver);
  deflector.position.set(0.018, 0.024, 0.036);
  deflector.rotation.y = 0.35;
  tagSkin(deflector, 'accent');
  root.add(deflector);

  const forwardAssist = new THREE.Mesh(makeCylinderZ(0.0062, 0.0065, 0.036, 12), m.knurledSteel);
  forwardAssist.position.set(0.019, 0.022, 0.064);
  forwardAssist.rotation.y = 0.25;
  root.add(forwardAssist);

  // Ejection port recess + reciprocating Bolt Carrier + Dust Cover
  const portCavity = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.015, 0.066), m.barrelBore);
  portCavity.position.set(0.015, 0.024, -0.016);
  root.add(portCavity);

  const bolt = new THREE.Group();
  const boltBody = new THREE.Mesh(makeCylinderZ(0.009, 0.009, 0.068, 16), m.chromeSteel);
  boltBody.position.set(0.009, 0.024, -0.016);
  bolt.add(boltBody);
  const carrierNotch = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.006, 0.026), m.parkerizedSteel);
  carrierNotch.position.set(0.017, 0.024, -0.02);
  bolt.add(carrierNotch);
  root.add(bolt);

  const dustCover = new THREE.Mesh(new THREE.BoxGeometry(0.0025, 0.015, 0.068), m.parkerizedSteel);
  dustCover.position.set(0.0175, 0.015, -0.016);
  dustCover.rotation.z = -Math.PI / 2.2;
  root.add(dustCover);

  // T-Charging Handle at rear of upper
  const chargingHandle = new THREE.Group();
  const chStem = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.006, 0.05), m.parkerizedSteel);
  chStem.position.set(0, 0.038, 0.088);
  const chTBar = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.008, 0.011), m.knurledSteel);
  chTBar.position.set(0, 0.038, 0.106);
  chargingHandle.add(chStem, chTBar);
  root.add(chargingHandle);

  // Trigger Guard & Articulated Trigger
  const guardBot = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.004, 0.044), m.anodizedReceiver);
  guardBot.position.set(0, -0.045, 0.01);
  tagSkin(guardBot, 'accent');
  root.add(guardBot);

  const trigger = new THREE.Mesh(
    extrudeProfile(
      [
        [0, 0],
        [0.005, 0],
        [0.008, -0.022],
        [0.002, -0.024],
      ],
      0.0045,
      0.0006
    ),
    m.parkerizedSteel
  );
  trigger.position.set(0, -0.016, 0.014);
  root.add(trigger);

  // Ergonomic A2 Pistol Grip with textured backstrap
  const gripPts: Array<[number, number]> = [
    [0.026, -0.025],
    [0.072, -0.025],
    [0.098, -0.115],
    [0.058, -0.122],
    [0.032, -0.058],
    [0.024, -0.048],
  ];
  const grip = new THREE.Mesh(extrudeProfile(gripPts, 0.027, 0.003), m.stippledPolymer);
  tagSkin(grip, 'accent');
  root.add(grip);

  // Receiver Endplate + Castle Nut
  const endPlate = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.034, 0.006), m.parkerizedSteel);
  endPlate.position.set(0, 0.014, 0.096);
  root.add(endPlate);

  const castleNut = new THREE.Mesh(makeCylinderZ(0.021, 0.021, 0.014, 12), m.knurledSteel);
  castleNut.position.set(0, 0.018, 0.105);
  root.add(castleNut);

  // Stock Mount (at Z = 0.095) holding Standard SOPMOD Buttstock
  const stockMount = new THREE.Group();
  stockMount.position.set(0, 0.006, 0.095);
  const stockStandardMesh = new THREE.Group();

  const bufferTube = new THREE.Mesh(makeCylinderZ(0.016, 0.016, 0.185, 18), m.anodizedReceiver);
  bufferTube.position.set(0, 0.012, 0.093);
  stockStandardMesh.add(bufferTube);

  const stockPts: Array<[number, number]> = [
    [0.035, 0.03],
    [0.195, 0.028],
    [0.2, -0.098],
    [0.17, -0.098],
    [0.135, -0.048],
    [0.05, -0.011],
  ];
  const stockBody = new THREE.Mesh(extrudeProfile(stockPts, 0.034, 0.003), m.mattePolymer);
  tagSkin(stockBody, 'body');
  stockStandardMesh.add(stockBody);

  for (const sx of [-0.016, 0.016]) {
    const cheek = new THREE.Mesh(makeCylinderZ(0.012, 0.014, 0.14, 14), m.mattePolymer);
    cheek.position.set(sx, 0.01, 0.12);
    tagSkin(cheek, 'body');
    stockStandardMesh.add(cheek);
  }
  const buttPad = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.126, 0.012), m.darkRubber);
  buttPad.position.set(0, -0.034, 0.201);
  stockStandardMesh.add(buttPad);

  const qdSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.042, 12), m.parkerizedSteel);
  qdSocket.rotation.z = Math.PI / 2;
  qdSocket.position.set(0, -0.042, 0.165);
  stockStandardMesh.add(qdSocket);

  stockMount.add(stockStandardMesh);
  root.add(stockMount);

  // Quad-Rail Handguard (Delta ring + vented shroud + 4 Picatinny rails)
  const deltaRing = new THREE.Mesh(makeCylinderZ(0.0235, 0.0265, 0.022, 20), m.knurledSteel);
  deltaRing.position.set(0, 0.022, -0.095);
  root.add(deltaRing);

  const hgCore = new THREE.Mesh(makeCylinderZ(0.021, 0.021, 0.175, 16), m.anodizedReceiver);
  hgCore.position.set(0, 0.022, -0.19);
  tagSkin(hgCore, 'body');
  root.add(hgCore);

  // Cooling vent slots along sides of handguard
  for (let i = 0; i < 6; i++) {
    for (const sx of [-0.0185, 0.0185]) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.006, 0.014), m.barrelBore);
      vent.position.set(sx, 0.031, -0.125 - i * 0.025);
      root.add(vent);
    }
  }

  addPicatinnyRail(root, m.anodizedReceiver, -0.275, -0.105, 0.041, 0.021, 0.01, 0, 'accent');
  addPicatinnyRail(root, m.anodizedReceiver, -0.275, -0.105, 0.002, 0.021, 0.01, Math.PI, 'accent');
  const leftRail = new THREE.Group();
  addPicatinnyRail(leftRail, m.anodizedReceiver, -0.275, -0.105, 0.02, 0.02, 0.01, 0, 'accent');
  leftRail.rotation.z = Math.PI / 2;
  leftRail.position.set(0, 0.022, 0);
  root.add(leftRail);

  const rightRail = new THREE.Group();
  addPicatinnyRail(rightRail, m.anodizedReceiver, -0.275, -0.105, 0.02, 0.02, 0.01, 0, 'accent');
  rightRail.rotation.z = -Math.PI / 2;
  rightRail.position.set(0, 0.022, 0);
  root.add(rightRail);

  // Stepped M4 Barrel + Gas Tube
  const gasTube = new THREE.Mesh(makeCylinderZ(0.0025, 0.0025, 0.21, 10), m.chromeSteel);
  gasTube.position.set(0, 0.036, -0.19);
  root.add(gasTube);

  const barrelRear = new THREE.Mesh(makeCylinderZ(0.0095, 0.0095, 0.25, 18), m.parkerizedSteel);
  barrelRear.position.set(0, 0.022, -0.21);
  root.add(barrelRear);

  const barrelStep = new THREE.Mesh(makeCylinderZ(0.0082, 0.0082, 0.165, 18), m.parkerizedSteel);
  barrelStep.position.set(0, 0.022, -0.39);
  root.add(barrelStep);

  // Muzzle Mount (at Z = -0.473) holding Standard A2 Birdcage Flash Hider
  const muzzleMount = new THREE.Group();
  muzzleMount.position.set(0, 0.022, -0.473);
  const muzzleStandardMesh = new THREE.Group();
  const flashHider = new THREE.Mesh(makeCylinderZ(0.0112, 0.0112, 0.044, 16), m.bluedSteel);
  flashHider.position.set(0, 0, -0.022);
  muzzleStandardMesh.add(flashHider);
  for (let i = 0; i < 4; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.0035, 0.02), m.barrelBore);
    slot.position.set(0, 0, -0.026);
    slot.rotation.z = (i * Math.PI) / 4;
    muzzleStandardMesh.add(slot);
  }
  const bore = new THREE.Mesh(makeCylinderZ(0.0045, 0.0045, 0.006, 12), m.barrelBore);
  bore.position.set(0, 0, -0.043);
  muzzleStandardMesh.add(bore);
  muzzleMount.add(muzzleStandardMesh);
  root.add(muzzleMount);

  // A2 Front Sight Tower + Bayonet Lug + Sling Swivel
  const fsBase = new THREE.Mesh(makeCylinderZ(0.012, 0.012, 0.038, 14), m.parkerizedSteel);
  fsBase.position.set(0, 0.022, -0.32);
  root.add(fsBase);

  const bayoLug = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.013, 0.026), m.parkerizedSteel);
  bayoLug.position.set(0, 0.006, -0.322);
  root.add(bayoLug);

  const slingLoop = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0018, 8, 14), m.parkerizedSteel);
  slingLoop.rotation.y = Math.PI / 2;
  slingLoop.position.set(0, -0.006, -0.315);
  root.add(slingLoop);

  const fsTowerPts: Array<[number, number]> = [
    [-0.335, 0.026],
    [-0.305, 0.026],
    [-0.312, 0.075],
    [-0.328, 0.075],
  ];
  root.add(new THREE.Mesh(extrudeProfile(fsTowerPts, 0.012, 0.0015), m.parkerizedSteel));

  for (const ex of [-0.007, 0.007]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.0025, 0.022, 0.012), m.parkerizedSteel);
    ear.position.set(ex, 0.086, -0.32);
    root.add(ear);
  }
  const frontPost = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.017, 0.003), m.parkerizedSteel);
  frontPost.position.set(0, 0.0835, -0.32);
  root.add(frontPost);
  const frontDot = new THREE.Mesh(new THREE.BoxGeometry(0.0018, 0.0025, 0.0032), m.tritiumGreen);
  frontDot.position.set(0, 0.0905, -0.32);
  root.add(frontDot);

  // Carry Handle Group (hidden automatically when optic is mounted)
  const carryHandle = new THREE.Group();
  const carryPts: Array<[number, number]> = [
    [-0.072, 0.044],
    [0.092, 0.044],
    [0.092, 0.098],
    [0.068, 0.098],
    [0.056, 0.077],
    [-0.036, 0.077],
    [-0.046, 0.056],
    [-0.072, 0.056],
  ];
  const chBody = new THREE.Mesh(extrudeProfile(carryPts, 0.019, 0.002), m.anodizedReceiver);
  tagSkin(chBody, 'accent');
  carryHandle.add(chBody);
  const carryTop = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.011, 0.142), m.anodizedReceiver);
  carryTop.position.set(0, 0.072, 0.008);
  tagSkin(carryTop, 'accent');
  carryHandle.add(carryTop);

  for (const wx of [-0.011, 0.011]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.022, 0.022), m.parkerizedSteel);
    wing.position.set(wx, 0.092, 0.084);
    carryHandle.add(wing);
  }
  const windageKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.01, 14), m.knurledSteel);
  windageKnob.rotation.z = Math.PI / 2;
  windageKnob.position.set(0.017, 0.086, 0.084);
  carryHandle.add(windageKnob);

  const peepRing = new THREE.Mesh(new THREE.TorusGeometry(0.0055, 0.0014, 8, 20), m.parkerizedSteel);
  peepRing.position.set(0, 0.092, 0.086);
  carryHandle.add(peepRing);
  root.add(carryHandle);

  // Tactical Picatinny Optic Riser
  const opticRailBridge = new THREE.Group();
  const riserBody = new THREE.Mesh(new THREE.BoxGeometry(0.021, 0.012, 0.135), m.anodizedReceiver);
  riserBody.position.set(0, 0.052, 0.005);
  opticRailBridge.add(riserBody);
  addPicatinnyRail(opticRailBridge, m.anodizedReceiver, -0.062, 0.072, 0.058, 0.021, 0.01);
  opticRailBridge.visible = false;
  root.add(opticRailBridge);

  // Optic & Grip Mounts
  const opticMount = new THREE.Group();
  opticMount.position.set(0, 0.064, 0.005);
  root.add(opticMount);

  const gripMount = new THREE.Group();
  gripMount.position.set(0, -0.002, -0.195);
  root.add(gripMount);

  // Curved STANAG 30-rd Magazine + Extended & Drum options
  const magazine = new THREE.Group();
  const stdMag = new THREE.Group();
  const magPts: Array<[number, number]> = [
    [-0.079, -0.035],
    [-0.025, -0.035],
    [-0.032, -0.11],
    [-0.048, -0.18],
    [-0.098, -0.168],
    [-0.084, -0.105],
  ];
  const stdMagMesh = new THREE.Mesh(extrudeProfile(magPts, 0.022, 0.002), m.parkerizedSteel);
  tagSkin(stdMagMesh, 'accent');
  stdMag.add(stdMagMesh);
  const magFloor = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.005, 0.056), m.mattePolymer);
  magFloor.position.set(0, -0.174, -0.073);
  magFloor.rotation.x = 0.22;
  stdMag.add(magFloor);

  const altMags = buildAltMagazines('m4', m);
  altMags.extended.visible = false;
  altMags.drum.visible = false;
  magazine.add(stdMag, altMags.extended, altMags.drum);
  root.add(magazine);

  const chamberRound = new THREE.Mesh(makeCylinderZ(0.004, 0.004, 0.032, 10), m.brass);
  chamberRound.position.set(0.008, 0.018, -0.02);
  root.add(chamberRound);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.022, -0.52);
  root.add(muzzlePoint);

  const ejectionPoint = new THREE.Object3D();
  ejectionPoint.position.set(0.02, 0.026, -0.014);
  root.add(ejectionPoint);

  finalizeShadows(root);

  return {
    root,
    bolt,
    boltRestPos: bolt.position.clone(),
    boltTravelZ: 0.058,
    chargingHandle,
    dustCover,
    trigger,
    magazine,
    magRestPos: magazine.position.clone(),
    magDropOffset: new THREE.Vector3(0, -0.22, 0.03),
    magMeshes: { standard: stdMag, extended: altMags.extended, drum: altMags.drum },
    opticMount,
    opticRestPos: opticMount.position.clone(),
    opticRailBridge,
    carryHandle,
    gripMount,
    gripRestPos: gripMount.position.clone(),
    stockMount,
    stockRestPos: stockMount.position.clone(),
    stockStandardMesh,
    muzzleMount,
    muzzleRestPos: muzzleMount.position.clone(),
    muzzleStandardMesh,
    muzzlePoint,
    ejectionPoint,
    chamberRound,
  };
}

// ============================================================================
// 2. AK-74 (5.45x39mm)
// ============================================================================
function buildAK74(m: GunMaterialLibrary): ArticulatedWeapon {
  const root = new THREE.Group();

  // Stamped steel receiver
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.033, 0.044, 0.215), m.bluedSteel);
  receiver.position.set(0, 0.008, 0.01);
  tagSkin(receiver, 'body');
  root.add(receiver);

  // Front & Rear Trunnion Steel Rivets (left & right walls)
  for (const sx of [-0.017, 0.017]) {
    for (const rz of [-0.088, -0.072, 0.095, 0.108]) {
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.0025, 8, 8), m.chromeSteel);
      rivet.position.set(sx, 0.004, rz);
      root.add(rivet);
    }
  }

  // Ribbed Top Dust Cover
  const dustCoverPts: Array<[number, number]> = [
    [-0.075, 0.028],
    [0.115, 0.028],
    [0.112, 0.046],
    [-0.068, 0.049],
  ];
  const dustCover = new THREE.Mesh(extrudeProfile(dustCoverPts, 0.031, 0.003), m.bluedSteel);
  tagSkin(dustCover, 'body');
  root.add(dustCover);

  for (let i = 0; i < 4; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.029, 0.003, 0.007), m.parkerizedSteel);
    rib.position.set(0, 0.0475, 0.02 + i * 0.02);
    root.add(rib);
  }

  // Characteristic AK Selector Lever on right (+X)
  const selector = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.011, 0.075), m.bluedSteel);
  selector.position.set(0.0185, 0.018, 0.032);
  selector.rotation.x = 0.08;
  root.add(selector);

  // Side optic dovetail rail on left (-X)
  const dovetail = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.014, 0.095), m.parkerizedSteel);
  dovetail.position.set(-0.018, 0.008, 0.025);
  root.add(dovetail);

  // Reciprocating Chrome Bolt Carrier + Curved Charging Handle
  const bolt = new THREE.Group();
  const boltCarrier = new THREE.Mesh(makeCylinderZ(0.009, 0.009, 0.075, 16), m.chromeSteel);
  boltCarrier.position.set(0.009, 0.025, -0.022);
  bolt.add(boltCarrier);
  const chargeHandle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.007, 0.012), m.chromeSteel);
  chargeHandle.position.set(0.024, 0.024, -0.045);
  chargeHandle.rotation.z = 0.15;
  bolt.add(chargeHandle);
  root.add(bolt);

  // Trigger Guard & Trigger + Mag Paddle Release
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.0035, 0.044), m.bluedSteel);
  guard.position.set(0, -0.042, 0.028);
  root.add(guard);

  const magLatch = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.016, 0.007), m.parkerizedSteel);
  magLatch.position.set(0, -0.028, -0.002);
  magLatch.rotation.x = -0.2;
  root.add(magLatch);

  const trigger = new THREE.Mesh(
    extrudeProfile(
      [
        [0, 0],
        [0.005, 0],
        [0.009, -0.023],
        [0.003, -0.024],
      ],
      0.004,
      0.0005
    ),
    m.parkerizedSteel
  );
  trigger.position.set(0, -0.014, 0.032);
  root.add(trigger);

  // Bakelite Pistol Grip
  const gripPts: Array<[number, number]> = [
    [0.056, -0.012],
    [0.095, -0.012],
    [0.128, -0.106],
    [0.088, -0.114],
  ];
  const grip = new THREE.Mesh(extrudeProfile(gripPts, 0.026, 0.003), m.bakelite);
  tagSkin(grip, 'accent');
  root.add(grip);

  // Stock Mount (at Z = 0.115) holding Laminated Wood Buttstock
  const stockMount = new THREE.Group();
  stockMount.position.set(0, 0.006, 0.115);
  const stockStandardMesh = new THREE.Group();

  const stockPts: Array<[number, number]> = [
    [0, 0.02],
    [0.23, 0.008],
    [0.23, -0.104],
    [0.2, -0.104],
    [0.01, -0.022],
  ];
  const woodStock = new THREE.Mesh(extrudeProfile(stockPts, 0.032, 0.004), m.laminatedWood);
  tagSkin(woodStock, 'body');
  stockStandardMesh.add(woodStock);

  const buttPlate = new THREE.Mesh(new THREE.BoxGeometry(0.033, 0.114, 0.008), m.parkerizedSteel);
  buttPlate.position.set(0, -0.048, 0.231);
  stockStandardMesh.add(buttPlate);

  const slingSwivel = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0018, 8, 14), m.parkerizedSteel);
  slingSwivel.position.set(-0.016, -0.068, 0.19);
  stockStandardMesh.add(slingSwivel);

  stockMount.add(stockStandardMesh);
  root.add(stockMount);

  // Laminated Wood Upper & Lower Handguard + Vents
  const lowerHgPts: Array<[number, number]> = [
    [-0.095, 0.022],
    [-0.265, 0.022],
    [-0.265, -0.016],
    [-0.095, -0.02],
  ];
  const lowerHg = new THREE.Mesh(extrudeProfile(lowerHgPts, 0.036, 0.005), m.laminatedWood);
  tagSkin(lowerHg, 'body');
  root.add(lowerHg);

  const upperHg = new THREE.Mesh(makeCylinderZ(0.015, 0.015, 0.15, 16), m.laminatedWood);
  upperHg.position.set(0, 0.034, -0.185);
  tagSkin(upperHg, 'body');
  root.add(upperHg);

  const retainer = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.044, 0.012), m.bluedSteel);
  retainer.position.set(0, 0.01, -0.268);
  root.add(retainer);

  // Gas Tube + 90-degree Gas Block + Accessory Lug
  const gasTube = new THREE.Mesh(makeCylinderZ(0.009, 0.009, 0.19, 14), m.bluedSteel);
  gasTube.position.set(0, 0.038, -0.22);
  root.add(gasTube);

  const gasBlock = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.04, 0.032), m.bluedSteel);
  gasBlock.position.set(0, 0.024, -0.325);
  root.add(gasBlock);

  // Barrel & Under-Barrel Cleaning Rod
  const barrel = new THREE.Mesh(makeCylinderZ(0.009, 0.009, 0.36, 18), m.bluedSteel);
  barrel.position.set(0, 0.016, -0.28);
  root.add(barrel);

  const cleaningRod = new THREE.Mesh(makeCylinderZ(0.0028, 0.0028, 0.34, 10), m.parkerizedSteel);
  cleaningRod.position.set(0, 0.0, -0.29);
  root.add(cleaningRod);

  // Muzzle Mount (at Z = -0.46) holding Iconic AK-74 2-Port Zig-Zag Muzzle Brake
  const muzzleMount = new THREE.Group();
  muzzleMount.position.set(0, 0.016, -0.46);
  const muzzleStandardMesh = new THREE.Group();

  const brakeCollar = new THREE.Mesh(makeCylinderZ(0.0155, 0.0155, 0.01, 16), m.bluedSteel);
  brakeCollar.position.set(0, 0, -0.004);
  muzzleStandardMesh.add(brakeCollar);

  const brakeBody = new THREE.Mesh(makeCylinderZ(0.0135, 0.0125, 0.074, 18), m.parkerizedSteel);
  brakeBody.position.set(0, 0, -0.035);
  muzzleStandardMesh.add(brakeBody);

  for (const pz of [-0.026, -0.052]) {
    const port = new THREE.Mesh(new THREE.BoxGeometry(0.029, 0.012, 0.011), m.barrelBore);
    port.position.set(0, 0, pz);
    muzzleStandardMesh.add(port);
  }
  const bore = new THREE.Mesh(makeCylinderZ(0.0046, 0.0046, 0.006, 12), m.barrelBore);
  bore.position.set(0, 0, -0.071);
  muzzleStandardMesh.add(bore);

  muzzleMount.add(muzzleStandardMesh);
  root.add(muzzleMount);

  // Tangent Rear Sight Block
  const rearSightBlock = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.054), m.bluedSteel);
  rearSightBlock.position.set(0, 0.054, -0.105);
  root.add(rearSightBlock);

  for (const sx of [-0.0065, 0.0065]) {
    const notchWall = new THREE.Mesh(new THREE.BoxGeometry(0.0085, 0.009, 0.009), m.bluedSteel);
    notchWall.position.set(sx, 0.068, -0.09);
    root.add(notchWall);
  }
  const notchFloor = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.004, 0.009), m.bluedSteel);
  notchFloor.position.set(0, 0.064, -0.09);
  root.add(notchFloor);

  // Front Sight Tower
  const fsBase = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.044, 0.026), m.bluedSteel);
  fsBase.position.set(0, 0.036, -0.445);
  root.add(fsBase);

  for (const ex of [-0.0065, 0.0065]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.0028, 0.02, 0.014), m.bluedSteel);
    ear.position.set(ex, 0.068, -0.445);
    root.add(ear);
  }
  const frontPost = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.016, 0.003), m.parkerizedSteel);
  frontPost.position.set(0, 0.064, -0.445);
  root.add(frontPost);
  const frontTip = new THREE.Mesh(new THREE.BoxGeometry(0.0018, 0.0025, 0.0032), m.tritiumGreen);
  frontTip.position.set(0, 0.0705, -0.445);
  root.add(frontTip);

  // Side Dovetail Scope Rail Bridge
  const opticRailBridge = new THREE.Group();
  const sideArm = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.048, 0.09), m.anodizedReceiver);
  sideArm.position.set(-0.02, 0.032, 0.018);
  opticRailBridge.add(sideArm);
  addPicatinnyRail(opticRailBridge, m.anodizedReceiver, -0.06, 0.08, 0.05, 0.021, 0.01);
  opticRailBridge.visible = false;
  root.add(opticRailBridge);

  const opticMount = new THREE.Group();
  opticMount.position.set(0, 0.056, 0.012);
  root.add(opticMount);

  const gripMount = new THREE.Group();
  gripMount.position.set(0, -0.02, -0.19);
  root.add(gripMount);

  // Bakelite Magazine (pivoted at front magwell lug)
  const magazine = new THREE.Group();
  magazine.position.set(0, -0.012, -0.075);
  const stdMag = new THREE.Group();
  const magPts: Array<[number, number]> = [
    [0.0, 0.0],
    [0.063, 0.0],
    [0.051, -0.083],
    [0.021, -0.163],
    [-0.037, -0.143],
    [-0.011, -0.076],
  ];
  const akStdMesh = new THREE.Mesh(extrudeProfile(magPts, 0.024, 0.0025), m.bakelite);
  tagSkin(akStdMesh, 'accent');
  stdMag.add(akStdMesh);
  const magBase = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.006, 0.064), m.parkerizedSteel);
  magBase.position.set(0, -0.153, -0.008);
  magBase.rotation.x = 0.32;
  stdMag.add(magBase);

  const altMags = buildAltMagazines('ak74', m);
  altMags.extended.visible = false;
  altMags.drum.visible = false;
  magazine.add(stdMag, altMags.extended, altMags.drum);
  root.add(magazine);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.016, -0.534);
  root.add(muzzlePoint);

  const ejectionPoint = new THREE.Object3D();
  ejectionPoint.position.set(0.022, 0.028, -0.018);
  root.add(ejectionPoint);

  finalizeShadows(root);

  return {
    root,
    bolt,
    boltRestPos: bolt.position.clone(),
    boltTravelZ: 0.075,
    trigger,
    magazine,
    magRestPos: magazine.position.clone(),
    magDropOffset: new THREE.Vector3(0, -0.24, -0.04),
    magMeshes: { standard: stdMag, extended: altMags.extended, drum: altMags.drum },
    opticMount,
    opticRestPos: opticMount.position.clone(),
    opticRailBridge,
    gripMount,
    gripRestPos: gripMount.position.clone(),
    stockMount,
    stockRestPos: stockMount.position.clone(),
    stockStandardMesh,
    muzzleMount,
    muzzleRestPos: muzzleMount.position.clone(),
    muzzleStandardMesh,
    muzzlePoint,
    ejectionPoint,
  };
}

// ============================================================================
// 3. M11A1 (.380 ACP SMG)
// ============================================================================
function buildM11A1(m: GunMaterialLibrary): ArticulatedWeapon {
  const root = new THREE.Group();

  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.034, 0.195), m.parkerizedSteel);
  upper.position.set(0, 0.026, -0.01);
  tagSkin(upper, 'body');
  root.add(upper);

  const lower = new THREE.Mesh(new THREE.BoxGeometry(0.037, 0.028, 0.165), m.anodizedReceiver);
  lower.position.set(0, -0.003, 0.005);
  tagSkin(lower, 'body');
  root.add(lower);

  // Stamped receiver pin rivets & selector switch
  for (const rz of [-0.055, 0.045]) {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.04, 10), m.chromeSteel);
    pin.rotation.z = Math.PI / 2;
    pin.position.set(0, 0.002, rz);
    root.add(pin);
  }
  const fireSelector = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.008, 0.018), m.parkerizedSteel);
  fireSelector.position.set(-0.02, 0.003, 0.015);
  root.add(fireSelector);

  const port = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.016, 0.044), m.barrelBore);
  port.position.set(0.017, 0.026, -0.032);
  root.add(port);

  // Open-Bolt reciprocating block + Knurled Top Charging Knob
  const bolt = new THREE.Group();
  const boltBlock = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.02, 0.056), m.chromeSteel);
  boltBlock.position.set(0, 0.026, -0.032);
  bolt.add(boltBlock);

  const topKnob = new THREE.Mesh(makeCylinderZ(0.0075, 0.0075, 0.014, 14), m.knurledSteel);
  topKnob.rotation.x = Math.PI / 2;
  topKnob.position.set(0, 0.048, -0.032);
  bolt.add(topKnob);
  root.add(bolt);

  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.003, 0.088), m.barrelBore);
  slot.position.set(0, 0.043, -0.005);
  root.add(slot);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.031, 0.105, 0.044), m.stippledPolymer);
  grip.position.set(0, -0.062, 0.028);
  grip.rotation.x = 0.08;
  tagSkin(grip, 'accent');
  root.add(grip);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.0035, 0.04), m.parkerizedSteel);
  guard.position.set(0, -0.038, -0.012);
  root.add(guard);

  const trigger = new THREE.Mesh(
    extrudeProfile(
      [
        [0, 0],
        [0.005, 0],
        [0.007, -0.02],
        [0.002, -0.02],
      ],
      0.004,
      0.0005
    ),
    m.parkerizedSteel
  );
  trigger.position.set(0, -0.014, -0.01);
  root.add(trigger);

  const opticRailBridge = new THREE.Group();
  addPicatinnyRail(opticRailBridge, m.anodizedReceiver, -0.068, 0.052, 0.043, 0.021, 0.01);
  opticRailBridge.visible = false;
  root.add(opticRailBridge);

  const opticMount = new THREE.Group();
  opticMount.position.set(0, 0.049, -0.008);
  root.add(opticMount);

  const gripMount = new THREE.Group();
  gripMount.position.set(0, -0.017, -0.072);
  root.add(gripMount);

  const magazine = new THREE.Group();
  const stdMag = new THREE.Group();
  const magStick = new THREE.Mesh(new THREE.BoxGeometry(0.021, 0.155, 0.031), m.bluedSteel);
  magStick.position.set(0, -0.145, 0.035);
  magStick.rotation.x = 0.08;
  tagSkin(magStick, 'accent');
  stdMag.add(magStick);
  const magFoot = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.006, 0.035), m.mattePolymer);
  magFoot.position.set(0, -0.222, 0.041);
  magFoot.rotation.x = 0.08;
  stdMag.add(magFoot);

  const altMags = buildAltMagazines('m11a1', m);
  altMags.extended.visible = false;
  altMags.drum.visible = false;
  magazine.add(stdMag, altMags.extended, altMags.drum);
  root.add(magazine);

  // Barrel + Muzzle Mount (at Z = -0.155) holding Coarse-Threaded Collar
  const barrel = new THREE.Mesh(makeCylinderZ(0.0085, 0.0085, 0.06, 16), m.bluedSteel);
  barrel.position.set(0, 0.024, -0.132);
  root.add(barrel);

  const muzzleMount = new THREE.Group();
  muzzleMount.position.set(0, 0.024, -0.155);
  const muzzleStandardMesh = new THREE.Group();

  const threadCollar = new THREE.Mesh(makeCylinderZ(0.012, 0.012, 0.024, 16), m.knurledSteel);
  threadCollar.position.set(0, 0, -0.01);
  muzzleStandardMesh.add(threadCollar);

  const bore = new THREE.Mesh(makeCylinderZ(0.0045, 0.0045, 0.006, 12), m.barrelBore);
  bore.position.set(0, 0, -0.023);
  muzzleStandardMesh.add(bore);
  muzzleMount.add(muzzleStandardMesh);
  root.add(muzzleMount);

  const strapHanger = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.038, 0.018), m.mattePolymer);
  strapHanger.position.set(0, -0.002, -0.145);
  root.add(strapHanger);

  // Stock Mount (at Z = 0.088) holding Collapsible Wire Stock
  const stockMount = new THREE.Group();
  stockMount.position.set(0, 0.006, 0.088);
  const stockStandardMesh = new THREE.Group();
  for (const wx of [-0.016, 0.016]) {
    const wire = new THREE.Mesh(makeCylinderZ(0.0028, 0.0028, 0.175, 10), m.parkerizedSteel);
    wire.position.set(wx, -0.004, 0.085);
    stockStandardMesh.add(wire);
  }
  const stockButt = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.068, 0.007), m.parkerizedSteel);
  stockButt.position.set(0, -0.03, 0.172);
  stockStandardMesh.add(stockButt);
  stockMount.add(stockStandardMesh);
  root.add(stockMount);

  const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.011, 0.004), m.parkerizedSteel);
  rearPlate.position.set(0, 0.048, 0.082);
  root.add(rearPlate);

  for (const px of [-0.006, 0.006]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.0065, 0.009, 0.004), m.parkerizedSteel);
    cheek.position.set(px, 0.058, 0.082);
    root.add(cheek);
  }

  const frontBlade = new THREE.Mesh(new THREE.BoxGeometry(0.0025, 0.016, 0.012), m.parkerizedSteel);
  frontBlade.position.set(0, 0.05, -0.098);
  root.add(frontBlade);
  const frontDot = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.0025, 0.003), m.tritiumWhite);
  frontDot.position.set(0, 0.0565, -0.093);
  root.add(frontDot);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.024, -0.18);
  root.add(muzzlePoint);

  const ejectionPoint = new THREE.Object3D();
  ejectionPoint.position.set(0.022, 0.028, -0.03);
  root.add(ejectionPoint);

  finalizeShadows(root);

  return {
    root,
    bolt,
    boltRestPos: bolt.position.clone(),
    boltTravelZ: 0.048,
    trigger,
    magazine,
    magRestPos: magazine.position.clone(),
    magDropOffset: new THREE.Vector3(0, -0.24, 0.02),
    magMeshes: { standard: stdMag, extended: altMags.extended, drum: altMags.drum },
    opticMount,
    opticRestPos: opticMount.position.clone(),
    opticRailBridge,
    gripMount,
    gripRestPos: gripMount.position.clone(),
    stockMount,
    stockRestPos: stockMount.position.clone(),
    stockStandardMesh,
    muzzleMount,
    muzzleRestPos: muzzleMount.position.clone(),
    muzzleStandardMesh,
    muzzlePoint,
    ejectionPoint,
  };
}

// ============================================================================
// 4. Kar98k (7.92x57mm Mauser Bolt-Action)
// ============================================================================
function buildKar98k(m: GunMaterialLibrary): ArticulatedWeapon {
  const root = new THREE.Group();

  // Main Walnut Forend & Wrist (up to Z = 0.175 where rear buttstock attaches)
  const foreStockPts: Array<[number, number]> = [
    [-0.45, 0.014],
    [-0.08, 0.018],
    [0.08, 0.015],
    [0.12, -0.008],
    [0.155, -0.034],
    [0.178, -0.024],
    [0.178, 0.012],
    [0.095, 0.018],
    [0.095, -0.006],
    [-0.45, -0.004],
  ];
  const walnutForend = new THREE.Mesh(extrudeProfile(foreStockPts, 0.038, 0.005), m.walnutWood);
  tagSkin(walnutForend, 'body');
  root.add(walnutForend);

  // Stock Mount (at Z = 0.175) holding Standard Walnut Buttstock + Sling Cutout + Buttplate
  const stockMount = new THREE.Group();
  stockMount.position.set(0, 0.006, 0.175);
  const stockStandardMesh = new THREE.Group();

  const rearStockPts: Array<[number, number]> = [
    [0, 0.006],
    [0.2, -0.002],
    [0.2, -0.092],
    [0.003, -0.03],
  ];
  const rearWalnut = new THREE.Mesh(extrudeProfile(rearStockPts, 0.038, 0.004), m.walnutWood);
  tagSkin(rearWalnut, 'body');
  stockStandardMesh.add(rearWalnut);

  const slingCutout = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.026), m.barrelBore);
  slingCutout.position.set(0, -0.042, 0.108);
  stockStandardMesh.add(slingCutout);

  const takedownDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.04, 12), m.parkerizedSteel);
  takedownDisc.rotation.z = Math.PI / 2;
  takedownDisc.position.set(0, -0.038, 0.142);
  stockStandardMesh.add(takedownDisc);

  const buttPlate = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.092, 0.008), m.parkerizedSteel);
  buttPlate.position.set(0, -0.047, 0.201);
  stockStandardMesh.add(buttPlate);

  stockMount.add(stockStandardMesh);
  root.add(stockMount);

  const upperWood = new THREE.Mesh(makeCylinderZ(0.0155, 0.017, 0.25, 16), m.walnutWood);
  upperWood.position.set(0, 0.02, -0.26);
  tagSkin(upperWood, 'body');
  root.add(upperWood);

  // Barrel Bands + Recoil Crossbolt + Bayonet Lug
  const recoilLug = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.041, 10), m.chromeSteel);
  recoilLug.rotation.z = Math.PI / 2;
  recoilLug.position.set(0, 0.006, -0.075);
  root.add(recoilLug);

  const rearBand = new THREE.Mesh(new THREE.BoxGeometry(0.041, 0.041, 0.015), m.bluedSteel);
  rearBand.position.set(0, 0.01, -0.24);
  root.add(rearBand);

  const frontBand = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.04, 0.024), m.bluedSteel);
  frontBand.position.set(0, 0.009, -0.44);
  root.add(frontBand);

  const bayonetLug = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.042), m.bluedSteel);
  bayonetLug.position.set(0, -0.005, -0.47);
  root.add(bayonetLug);

  // Mauser 98 Receiver Ring & Bridge
  const receiverFront = new THREE.Mesh(makeCylinderZ(0.0175, 0.0175, 0.07, 20), m.bluedSteel);
  receiverFront.position.set(0, 0.022, -0.068);
  tagSkin(receiverFront, 'accent');
  root.add(receiverFront);

  const receiverSides = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.145), m.bluedSteel);
  receiverSides.position.set(0, 0.018, 0.005);
  tagSkin(receiverSides, 'accent');
  root.add(receiverSides);

  // Trigger Guard & Floorplate + Capture Screws
  const floorplate = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.007, 0.13), m.bluedSteel);
  floorplate.position.set(0, -0.008, 0.01);
  root.add(floorplate);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.004, 0.042), m.bluedSteel);
  guard.position.set(0, -0.03, 0.055);
  root.add(guard);

  const trigger = new THREE.Mesh(
    extrudeProfile(
      [
        [0, 0],
        [0.005, 0],
        [0.007, -0.02],
        [0.002, -0.021],
      ],
      0.004,
      0.0005
    ),
    m.parkerizedSteel
  );
  trigger.position.set(0, -0.006, 0.058);
  root.add(trigger);

  // Articulated Mauser Bolt Group
  const bolt = new THREE.Group();
  bolt.position.set(0, 0.024, 0.0);

  const boltCylinder = new THREE.Mesh(makeCylinderZ(0.011, 0.011, 0.135, 18), m.chromeSteel);
  boltCylinder.position.set(0, 0, 0.012);
  bolt.add(boltCylinder);

  const boltShroud = new THREE.Mesh(makeCylinderZ(0.013, 0.013, 0.025, 16), m.bluedSteel);
  boltShroud.position.set(0, 0.002, 0.082);
  bolt.add(boltShroud);

  const flagSafety = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.014), m.bluedSteel);
  flagSafety.position.set(-0.004, 0.013, 0.088);
  bolt.add(flagSafety);

  const boltHandle = new THREE.Group();
  boltHandle.position.set(0, 0, 0.062);

  const handleStem = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.006, 0.008), m.chromeSteel);
  handleStem.position.set(0.014, -0.004, 0);
  handleStem.rotation.z = -0.45;
  boltHandle.add(handleStem);

  const handleDown = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.022, 0.008), m.chromeSteel);
  handleDown.position.set(0.024, -0.016, 0);
  boltHandle.add(handleDown);

  const handleKnob = new THREE.Mesh(new THREE.SphereGeometry(0.009, 14, 12), m.chromeSteel);
  handleKnob.position.set(0.025, -0.029, 0);
  boltHandle.add(handleKnob);

  bolt.add(boltHandle);
  root.add(bolt);

  // Stepped 24" Barrel & Cleaning Rod + Muzzle Mount
  const barrel = new THREE.Mesh(makeCylinderZ(0.0092, 0.0115, 0.515, 20), m.bluedSteel);
  barrel.position.set(0, 0.022, -0.338);
  root.add(barrel);

  const cleanRod = new THREE.Mesh(makeCylinderZ(0.0024, 0.0024, 0.16, 10), m.parkerizedSteel);
  cleanRod.position.set(0, 0.004, -0.48);
  root.add(cleanRod);

  const muzzleMount = new THREE.Group();
  muzzleMount.position.set(0, 0.022, -0.595);
  const muzzleStandardMesh = new THREE.Group();
  const crown = new THREE.Mesh(makeCylinderZ(0.0094, 0.0094, 0.008, 16), m.bluedSteel);
  crown.position.set(0, 0, -0.003);
  muzzleStandardMesh.add(crown);
  const bore = new THREE.Mesh(makeCylinderZ(0.0048, 0.0048, 0.006, 12), m.barrelBore);
  bore.position.set(0, 0, -0.006);
  muzzleStandardMesh.add(bore);
  muzzleMount.add(muzzleStandardMesh);
  root.add(muzzleMount);

  // Tangent Rear Sight Leaf
  const rearSightBase = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.016, 0.062), m.bluedSteel);
  rearSightBase.position.set(0, 0.039, -0.175);
  root.add(rearSightBase);

  for (const sx of [-0.0065, 0.0065]) {
    const notchCheek = new THREE.Mesh(new THREE.BoxGeometry(0.0085, 0.009, 0.012), m.bluedSteel);
    notchCheek.position.set(sx, 0.052, -0.155);
    root.add(notchCheek);
  }
  const notchFloor = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.004, 0.012), m.bluedSteel);
  notchFloor.position.set(0, 0.048, -0.155);
  root.add(notchFloor);

  // Hooded Front Sight Ramp & Barleycorn Blade
  const fsRamp = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.016, 0.028), m.bluedSteel);
  fsRamp.position.set(0, 0.036, -0.56);
  root.add(fsRamp);

  const fsBlade = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.014, 0.008), m.parkerizedSteel);
  fsBlade.position.set(0, 0.049, -0.56);
  root.add(fsBlade);

  const fsDot = new THREE.Mesh(new THREE.BoxGeometry(0.0018, 0.0024, 0.003), m.tritiumWhite);
  fsDot.position.set(0, 0.0545, -0.556);
  root.add(fsDot);

  const fsHood = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, 0.022, 16, 1, true, -Math.PI * 0.72, Math.PI * 1.44),
    m.bluedSteel
  );
  fsHood.rotation.set(Math.PI / 2, 0, Math.PI);
  fsHood.material = m.bluedSteel.clone();
  fsHood.material.side = THREE.DoubleSide;
  fsHood.position.set(0, 0.049, -0.56);
  root.add(fsHood);

  // Side-mount Mauser Scope Rail Bridge & Under-forend Grip Mount
  const opticRailBridge = new THREE.Group();
  const sideLug = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.028, 0.115), m.bluedSteel);
  sideLug.position.set(-0.018, 0.028, -0.042);
  opticRailBridge.add(sideLug);
  addPicatinnyRail(opticRailBridge, m.bluedSteel, -0.105, 0.02, 0.038, 0.021, 0.01);
  opticRailBridge.visible = false;
  root.add(opticRailBridge);

  const opticMount = new THREE.Group();
  opticMount.position.set(0, 0.044, -0.042);
  root.add(opticMount);

  const gripMount = new THREE.Group();
  gripMount.position.set(0, -0.005, -0.26);
  root.add(gripMount);

  // External Trench Magazine Extensions (inside `trenchMagGroup` if exploded? kept at magwell)
  const trenchStd = new THREE.Group();
  const trenchExt = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.044, 0.074), m.bluedSteel);
  trenchExt.position.set(0, -0.028, -0.002);
  trenchExt.visible = false;
  root.add(trenchExt);
  const trenchDrum = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.088, 0.076), m.bluedSteel);
  trenchDrum.position.set(0, -0.05, -0.002);
  trenchDrum.visible = false;
  root.add(trenchDrum);

  // Stripper clip / internal 5-rd magazine representation for reload animation
  const magazine = new THREE.Group();
  const clipStrip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.006, 0.068), m.chromeSteel);
  clipStrip.position.set(0, 0.06, -0.002);
  magazine.add(clipStrip);
  for (let i = 0; i < 5; i++) {
    const round = new THREE.Mesh(makeCylinderZ(0.0045, 0.005, 0.042, 10), m.brass);
    round.position.set(-0.008 + i * 0.004, 0.04, -0.002);
    magazine.add(round);
  }
  magazine.visible = false;
  root.add(magazine);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.022, -0.604);
  root.add(muzzlePoint);

  const ejectionPoint = new THREE.Object3D();
  ejectionPoint.position.set(0.014, 0.032, -0.006);
  root.add(ejectionPoint);

  finalizeShadows(root);

  return {
    root,
    bolt,
    boltRestPos: bolt.position.clone(),
    boltTravelZ: 0.095,
    boltHandle,
    trigger,
    magazine,
    magRestPos: new THREE.Vector3(0, 0, 0),
    magDropOffset: new THREE.Vector3(0, 0.09, 0),
    magMeshes: { standard: trenchStd, extended: trenchExt, drum: trenchDrum },
    opticMount,
    opticRestPos: opticMount.position.clone(),
    opticRailBridge,
    gripMount,
    gripRestPos: gripMount.position.clone(),
    stockMount,
    stockRestPos: stockMount.position.clone(),
    stockStandardMesh,
    muzzleMount,
    muzzleRestPos: muzzleMount.position.clone(),
    muzzleStandardMesh,
    muzzlePoint,
    ejectionPoint,
  };
}

// ============================================================================
// 5. GLOCK 17 (9x19mm Parabellum)
// ============================================================================
function buildGlock17(m: GunMaterialLibrary): ArticulatedWeapon {
  const root = new THREE.Group();

  // Polymer Frame with ergonomic grip angle, undercut, beavertail, Picatinny dustcover
  const framePts: Array<[number, number]> = [
    [-0.1, 0.012],
    [0.088, 0.012],
    [0.098, 0.002],
    [0.086, -0.018],
    [0.118, -0.105],
    [0.072, -0.114],
    [0.042, -0.022],
    [0.014, -0.016],
    [-0.01, -0.016],
    [-0.01, 0.002],
    [-0.1, 0.002],
  ];
  const frame = new THREE.Mesh(extrudeProfile(framePts, 0.027, 0.0025), m.stippledPolymer);
  tagSkin(frame, 'accent');
  root.add(frame);

  // Trigger Guard + Takedown Lock Tabs + Frame Pins
  const guardFront = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.024, 0.0045), m.mattePolymer);
  guardFront.position.set(0, -0.014, -0.016);
  guardFront.rotation.x = 0.15;
  root.add(guardFront);

  const guardBot = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.0045, 0.045), m.mattePolymer);
  guardBot.position.set(0, -0.025, 0.008);
  root.add(guardBot);

  for (const pz of [-0.024, 0.012, 0.075]) {
    const fpin = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.029, 8), m.chromeSteel);
    fpin.rotation.z = Math.PI / 2;
    fpin.position.set(0, 0.004, pz);
    root.add(fpin);
  }

  const railSlot = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.003, 0.005), m.barrelBore);
  railSlot.position.set(0, 0.001, -0.072);
  root.add(railSlot);

  // Articulated Trigger + Safety Dingus Blade
  const trigger = new THREE.Mesh(
    extrudeProfile(
      [
        [0, 0],
        [0.005, 0],
        [0.009, -0.018],
        [0.004, -0.019],
      ],
      0.006,
      0.0006
    ),
    m.mattePolymer
  );
  trigger.position.set(0, -0.002, 0.008);
  root.add(trigger);

  // Fixed Outer Barrel + Chamber Hood + Muzzle Mount
  const barrel = new THREE.Mesh(makeCylinderZ(0.0072, 0.0072, 0.145, 16), m.chromeSteel);
  barrel.position.set(0, 0.025, -0.032);
  root.add(barrel);

  const muzzleMount = new THREE.Group();
  muzzleMount.position.set(0, 0.025, -0.105);
  const muzzleStandardMesh = new THREE.Group();
  const barrelTip = new THREE.Mesh(makeCylinderZ(0.0072, 0.0072, 0.008, 14), m.chromeSteel);
  barrelTip.position.set(0, 0, -0.002);
  muzzleStandardMesh.add(barrelTip);
  const barrelBore = new THREE.Mesh(makeCylinderZ(0.0045, 0.0045, 0.006, 12), m.barrelBore);
  barrelBore.position.set(0, 0, -0.005);
  muzzleStandardMesh.add(barrelBore);
  muzzleMount.add(muzzleStandardMesh);
  root.add(muzzleMount);

  const chamberHood = new THREE.Mesh(new THREE.BoxGeometry(0.017, 0.016, 0.034), m.chromeSteel);
  chamberHood.position.set(0, 0.029, -0.015);
  root.add(chamberHood);

  const guideRod = new THREE.Mesh(makeCylinderZ(0.0042, 0.0042, 0.09, 12), m.parkerizedSteel);
  guideRod.position.set(0, 0.012, -0.056);
  root.add(guideRod);

  // Articulated Blowback Slide
  const bolt = new THREE.Group();

  const slideMain = new THREE.Mesh(new THREE.BoxGeometry(0.0255, 0.027, 0.196), m.parkerizedSteel);
  slideMain.position.set(0, 0.0275, -0.004);
  tagSkin(slideMain, 'body');
  bolt.add(slideMain);

  const slideTop = new THREE.Mesh(new THREE.BoxGeometry(0.021, 0.004, 0.196), m.parkerizedSteel);
  slideTop.position.set(0, 0.041, -0.004);
  tagSkin(slideTop, 'body');
  bolt.add(slideTop);

  // Extractor claw on right side of slide
  const extractor = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.006, 0.022), m.chromeSteel);
  extractor.position.set(0.013, 0.029, -0.002);
  bolt.add(extractor);

  const portCut = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.007, 0.034), m.barrelBore);
  portCut.position.set(0.007, 0.039, -0.016);
  bolt.add(portCut);

  for (let i = 0; i < 6; i++) {
    for (const sx of [-0.013, 0.013]) {
      const rearSer = new THREE.Mesh(new THREE.BoxGeometry(0.0014, 0.02, 0.0022), m.anodizedReceiver);
      rearSer.position.set(sx, 0.027, 0.052 + i * 0.0055);
      bolt.add(rearSer);

      const frontSer = new THREE.Mesh(new THREE.BoxGeometry(0.0014, 0.018, 0.0022), m.anodizedReceiver);
      frontSer.position.set(sx, 0.027, -0.088 + i * 0.0048);
      bolt.add(frontSer);
    }
  }

  for (const sx of [-0.0055, 0.0055]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.0085, 0.007), m.mattePolymer);
    post.position.set(sx, 0.047, 0.085);
    bolt.add(post);

    const whiteEdge = new THREE.Mesh(new THREE.BoxGeometry(0.0018, 0.006, 0.001), m.tritiumWhite);
    whiteEdge.position.set(sx * 0.7, 0.047, 0.089);
    bolt.add(whiteEdge);
  }
  const uBottom = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.0025, 0.007), m.mattePolymer);
  uBottom.position.set(0, 0.044, 0.085);
  bolt.add(uBottom);
  const uWhiteBot = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.0018, 0.001), m.tritiumWhite);
  uWhiteBot.position.set(0, 0.0445, 0.089);
  bolt.add(uWhiteBot);

  const frontPost = new THREE.Mesh(new THREE.BoxGeometry(0.0032, 0.008, 0.009), m.mattePolymer);
  frontPost.position.set(0, 0.045, -0.09);
  bolt.add(frontPost);
  const frontDot = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.0025, 0.0015), m.tritiumGreen);
  frontDot.position.set(0, 0.0465, -0.085);
  bolt.add(frontDot);

  // Optic Mount on reciprocating slide (RMR)
  const opticMount = new THREE.Group();
  opticMount.position.set(0, 0.043, 0.036);
  bolt.add(opticMount);

  root.add(bolt);

  // Slide Stop & Takedown Lever
  const slideStop = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.005, 0.018), m.parkerizedSteel);
  slideStop.position.set(-0.0145, 0.011, 0.012);
  root.add(slideStop);

  // Rear Stock / Stabilizer Brace Mount at beavertail
  const stockMount = new THREE.Group();
  stockMount.position.set(0, 0.002, 0.092);
  const stockStandardMesh = new THREE.Group();
  stockMount.add(stockStandardMesh);
  root.add(stockMount);

  const gripMount = new THREE.Group();
  gripMount.position.set(0, 0.001, -0.07);
  root.add(gripMount);

  // Removable 17-round Magazine + Extended & 33-rd Stick options
  const magazine = new THREE.Group();
  const stdMag = new THREE.Group();
  const magBody = new THREE.Mesh(new THREE.BoxGeometry(0.019, 0.11, 0.028), m.mattePolymer);
  magBody.position.set(0, -0.062, 0.081);
  magBody.rotation.x = -0.34;
  stdMag.add(magBody);

  const magFloor = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.007, 0.036), m.mattePolymer);
  magFloor.position.set(0, -0.112, 0.098);
  magFloor.rotation.x = -0.34;
  stdMag.add(magFloor);

  const altMags = buildAltMagazines('glock17', m);
  altMags.extended.visible = false;
  altMags.drum.visible = false;
  magazine.add(stdMag, altMags.extended, altMags.drum);
  root.add(magazine);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.025, -0.11);
  root.add(muzzlePoint);

  const ejectionPoint = new THREE.Object3D();
  ejectionPoint.position.set(0.014, 0.04, -0.016);
  root.add(ejectionPoint);

  finalizeShadows(root);

  return {
    root,
    bolt,
    boltRestPos: bolt.position.clone(),
    boltTravelZ: 0.044,
    trigger,
    magazine,
    magRestPos: magazine.position.clone(),
    magDropOffset: new THREE.Vector3(0, -0.2, 0.07),
    magMeshes: { standard: stdMag, extended: altMags.extended, drum: altMags.drum },
    opticMount,
    opticRestPos: opticMount.position.clone(),
    gripMount,
    gripRestPos: gripMount.position.clone(),
    stockMount,
    stockRestPos: stockMount.position.clone(),
    stockStandardMesh,
    muzzleMount,
    muzzleRestPos: muzzleMount.position.clone(),
    muzzleStandardMesh,
    muzzlePoint,
    ejectionPoint,
    lockSlideOnEmpty: true,
  };
}

// ============================================================================
// 6. REMINGTON M870 (12 Gauge Pump-Action Shotgun)
// ============================================================================
function buildM870(m: GunMaterialLibrary): ArticulatedWeapon {
  const root = new THREE.Group();

  // Steel Receiver
  const receiverPts: Array<[number, number]> = [
    [-0.095, -0.018],
    [0.105, -0.018],
    [0.105, 0.022],
    [0.088, 0.032],
    [-0.095, 0.032],
  ];
  const receiver = new THREE.Mesh(extrudeProfile(receiverPts, 0.034, 0.003), m.bluedSteel);
  tagSkin(receiver, 'body');
  root.add(receiver);

  // Receiver Pins & Crossbolt Safety
  for (const pz of [-0.01, 0.042]) {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.037, 10), m.chromeSteel);
    pin.rotation.z = Math.PI / 2;
    pin.position.set(0, -0.004, pz);
    root.add(pin);
  }

  // Right-side Ejection Port + Reciprocating Chrome Bolt
  const port = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.017, 0.072), m.barrelBore);
  port.position.set(0.016, 0.018, -0.02);
  root.add(port);

  const bolt = new THREE.Group();
  const boltCarrier = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.016, 0.074), m.chromeSteel);
  boltCarrier.position.set(0.007, 0.018, -0.02);
  bolt.add(boltCarrier);
  root.add(bolt);

  // Trigger Guard & Trigger
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.004, 0.048), m.bluedSteel);
  guard.position.set(0, -0.04, 0.056);
  root.add(guard);

  const trigger = new THREE.Mesh(
    extrudeProfile(
      [
        [0, 0],
        [0.005, 0],
        [0.008, -0.02],
        [0.002, -0.021],
      ],
      0.0045,
      0.0005
    ),
    m.parkerizedSteel
  );
  trigger.position.set(0, -0.016, 0.06);
  root.add(trigger);

  // Stock Mount (Z = 0.105) holding Classic Walnut Monte Carlo Shotgun Stock
  const stockMount = new THREE.Group();
  stockMount.position.set(0, 0.002, 0.105);
  const stockStandardMesh = new THREE.Group();
  const stockPts: Array<[number, number]> = [
    [0, 0.012],
    [0.055, -0.005],
    [0.24, -0.012],
    [0.24, -0.105],
    [0.205, -0.105],
    [0.072, -0.048],
    [0.045, -0.088],
    [0.012, -0.082],
    [0, -0.022],
  ];
  const walnutStock = new THREE.Mesh(extrudeProfile(stockPts, 0.033, 0.004), m.walnutWood);
  tagSkin(walnutStock, 'body');
  stockStandardMesh.add(walnutStock);

  const recoilPad = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.096, 0.018), m.darkRubber);
  recoilPad.position.set(0, -0.058, 0.247);
  stockStandardMesh.add(recoilPad);
  stockMount.add(stockStandardMesh);
  root.add(stockMount);

  // 18.5" Heavy Cylinder Barrel + Ventilated Top Rib + Magazine Tube
  const barrel = new THREE.Mesh(makeCylinderZ(0.0118, 0.0128, 0.46, 20), m.bluedSteel);
  barrel.position.set(0, 0.021, -0.325);
  tagSkin(barrel, 'accent');
  root.add(barrel);

  const magTube = new THREE.Mesh(makeCylinderZ(0.0108, 0.0108, 0.425, 18), m.bluedSteel);
  magTube.position.set(0, -0.004, -0.305);
  root.add(magTube);

  const magCap = new THREE.Mesh(makeCylinderZ(0.0122, 0.0122, 0.022, 16), m.knurledSteel);
  magCap.position.set(0, -0.004, -0.522);
  root.add(magCap);

  const barrelClamp = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.044, 0.018), m.parkerizedSteel);
  barrelClamp.position.set(0, 0.009, -0.495);
  root.add(barrelClamp);

  // Ribbed Walnut Pump Forend + Action Bars
  const pumpForend = new THREE.Group();
  pumpForend.position.set(0, -0.004, -0.26);
  const pumpBody = new THREE.Mesh(makeCylinderZ(0.021, 0.021, 0.175, 18), m.walnutWood);
  tagSkin(pumpBody, 'body');
  pumpForend.add(pumpBody);
  for (let i = 0; i < 6; i++) {
    const groove = new THREE.Mesh(makeCylinderZ(0.022, 0.022, 0.007, 16), m.darkRubber);
    groove.position.set(0, 0, -0.065 + i * 0.026);
    pumpForend.add(groove);
  }
  for (const sx of [-0.014, 0.014]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.006, 0.16), m.chromeSteel);
    bar.position.set(sx, 0.004, 0.115);
    pumpForend.add(bar);
  }
  root.add(pumpForend);

  // Brass Bead Front Sight & Rear Ghost Ring Sight (at Y = 0.0385)
  const frontRamp = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.009, 0.022), m.bluedSteel);
  frontRamp.position.set(0, 0.032, -0.53);
  root.add(frontRamp);
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 10, 10), m.brass);
  bead.position.set(0, 0.0385, -0.532);
  root.add(bead);

  const ghostRingBase = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.006, 0.018), m.parkerizedSteel);
  ghostRingBase.position.set(0, 0.032, 0.085);
  root.add(ghostRingBase);
  const ghostRing = new THREE.Mesh(new THREE.TorusGeometry(0.0055, 0.0014, 8, 18), m.parkerizedSteel);
  ghostRing.position.set(0, 0.0385, 0.085);
  root.add(ghostRing);

  // Optic Mount & Rail Bridge
  const opticRailBridge = new THREE.Group();
  addPicatinnyRail(opticRailBridge, m.anodizedReceiver, -0.075, 0.085, 0.031, 0.021, 0.01);
  opticRailBridge.visible = false;
  root.add(opticRailBridge);

  const opticMount = new THREE.Group();
  opticMount.position.set(0, 0.036, 0.005);
  root.add(opticMount);

  const gripMount = new THREE.Group();
  gripMount.position.set(0, -0.022, -0.26);
  root.add(gripMount);

  // Muzzle Mount at Z = -0.555
  const muzzleMount = new THREE.Group();
  muzzleMount.position.set(0, 0.021, -0.555);
  const muzzleStandardMesh = new THREE.Group();
  const muzzleCrown = new THREE.Mesh(makeCylinderZ(0.0124, 0.0124, 0.012, 18), m.bluedSteel);
  muzzleCrown.position.set(0, 0, -0.004);
  muzzleStandardMesh.add(muzzleCrown);
  const bore = new THREE.Mesh(makeCylinderZ(0.0085, 0.0085, 0.008, 14), m.barrelBore);
  bore.position.set(0, 0, -0.008);
  muzzleStandardMesh.add(bore);
  muzzleMount.add(muzzleStandardMesh);
  root.add(muzzleMount);

  // Magazine / 12-ga Shell Loader + Side-Saddle + Drum options
  const magazine = new THREE.Group();
  magazine.position.set(0, -0.014, -0.035);
  const stdMag = new THREE.Group();
  const redHullMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 });
  const lifterShell = new THREE.Mesh(makeCylinderZ(0.0085, 0.0085, 0.052, 14), redHullMat);
  lifterShell.position.set(0, -0.003, 0);
  const lifterRim = new THREE.Mesh(makeCylinderZ(0.009, 0.009, 0.01, 14), m.brass);
  lifterRim.position.set(0, -0.003, 0.024);
  stdMag.add(lifterShell, lifterRim);

  const altMags = buildAltMagazines('m870', m);
  altMags.extended.visible = false;
  altMags.drum.visible = false;
  magazine.add(stdMag, altMags.extended, altMags.drum);
  root.add(magazine);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.021, -0.568);
  root.add(muzzlePoint);

  const ejectionPoint = new THREE.Object3D();
  ejectionPoint.position.set(0.02, 0.022, -0.02);
  root.add(ejectionPoint);

  finalizeShadows(root);

  return {
    root,
    bolt,
    boltRestPos: bolt.position.clone(),
    boltTravelZ: 0.072,
    pumpForend,
    pumpRestZ: -0.26,
    trigger,
    magazine,
    magRestPos: magazine.position.clone(),
    magDropOffset: new THREE.Vector3(0, -0.15, 0.01),
    magMeshes: { standard: stdMag, extended: altMags.extended, drum: altMags.drum },
    opticMount,
    opticRestPos: opticMount.position.clone(),
    opticRailBridge,
    gripMount,
    gripRestPos: gripMount.position.clone(),
    stockMount,
    stockRestPos: stockMount.position.clone(),
    stockStandardMesh,
    muzzleMount,
    muzzleRestPos: muzzleMount.position.clone(),
    muzzleStandardMesh,
    muzzlePoint,
    ejectionPoint,
  };
}

// ============================================================================
// 7. StG44 (Sturmgewehr 44 - 7.92x33mm Kurz)
// ============================================================================
function buildStG44(m: GunMaterialLibrary): ArticulatedWeapon {
  const root = new THREE.Group();

  // Stamped steel upper receiver + cylindrical barrel shroud
  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.034, 0.21), m.bluedSteel);
  upper.position.set(0, 0.018, 0.005);
  tagSkin(upper, 'body');
  root.add(upper);

  const topSpine = new THREE.Mesh(makeCylinderZ(0.0155, 0.0155, 0.205, 16), m.bluedSteel);
  topSpine.position.set(0, 0.024, 0.005);
  tagSkin(topSpine, 'body');
  root.add(topSpine);

  const lower = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.024, 0.175), m.parkerizedSteel);
  lower.position.set(0, -0.009, 0.02);
  tagSkin(lower, 'accent');
  root.add(lower);

  // Pressed steel ventilated handguard shroud
  const shroud = new THREE.Mesh(makeCylinderZ(0.017, 0.019, 0.21, 16), m.parkerizedSteel);
  shroud.position.set(0, 0.016, -0.205);
  tagSkin(shroud, 'body');
  root.add(shroud);

  for (let i = 0; i < 4; i++) {
    for (const sx of [-0.015, 0.015]) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.007, 0.022), m.barrelBore);
      vent.position.set(sx, 0.018, -0.145 - i * 0.036);
      root.add(vent);
    }
  }

  // Right ejection port + hinged dust cover + Left charging handle (bolt)
  const port = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.015, 0.062), m.barrelBore);
  port.position.set(0.015, 0.018, -0.025);
  root.add(port);

  const dustCover = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.014, 0.064), m.parkerizedSteel);
  dustCover.position.set(0.017, 0.01, -0.025);
  dustCover.rotation.z = -Math.PI / 2.2;
  root.add(dustCover);

  const bolt = new THREE.Group();
  const boltBody = new THREE.Mesh(makeCylinderZ(0.009, 0.009, 0.065, 14), m.chromeSteel);
  boltBody.position.set(0.008, 0.018, -0.025);
  bolt.add(boltBody);
  const leftKnob = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.008, 0.014), m.knurledSteel);
  leftKnob.position.set(-0.022, 0.021, -0.048);
  bolt.add(leftKnob);
  root.add(bolt);

  // Trigger Guard, Trigger & Ribbed Bakelite/Wood Pistol Grip
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.004, 0.044), m.parkerizedSteel);
  guard.position.set(0, -0.042, 0.028);
  root.add(guard);

  const trigger = new THREE.Mesh(
    extrudeProfile(
      [
        [0, 0],
        [0.005, 0],
        [0.008, -0.021],
        [0.002, -0.022],
      ],
      0.004,
      0.0005
    ),
    m.parkerizedSteel
  );
  trigger.position.set(0, -0.016, 0.032);
  root.add(trigger);

  const gripPts: Array<[number, number]> = [
    [0.056, -0.016],
    [0.095, -0.016],
    [0.125, -0.105],
    [0.084, -0.112],
  ];
  const grip = new THREE.Mesh(extrudeProfile(gripPts, 0.027, 0.003), m.bakelite);
  tagSkin(grip, 'accent');
  root.add(grip);

  // Stock Mount (Z = 0.11) holding Iconic Straight Walnut Buttstock
  const stockMount = new THREE.Group();
  stockMount.position.set(0, 0.004, 0.11);
  const stockStandardMesh = new THREE.Group();
  const stockPts: Array<[number, number]> = [
    [0, 0.024],
    [0.23, 0.006],
    [0.23, -0.105],
    [0.205, -0.105],
    [0, -0.02],
  ];
  const woodStock = new THREE.Mesh(extrudeProfile(stockPts, 0.033, 0.004), m.walnutWood);
  tagSkin(woodStock, 'body');
  stockStandardMesh.add(woodStock);
  const buttPlate = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.112, 0.008), m.parkerizedSteel);
  buttPlate.position.set(0, -0.05, 0.232);
  stockStandardMesh.add(buttPlate);
  stockMount.add(stockStandardMesh);
  root.add(stockMount);

  // Barrel, Gas Block & Muzzle Mount (Z = -0.49)
  const gasTube = new THREE.Mesh(makeCylinderZ(0.0085, 0.0085, 0.25, 14), m.bluedSteel);
  gasTube.position.set(0, 0.031, -0.22);
  root.add(gasTube);

  const barrel = new THREE.Mesh(makeCylinderZ(0.0092, 0.0102, 0.22, 18), m.bluedSteel);
  barrel.position.set(0, 0.016, -0.385);
  root.add(barrel);

  const muzzleMount = new THREE.Group();
  muzzleMount.position.set(0, 0.016, -0.49);
  const muzzleStandardMesh = new THREE.Group();
  const nut = new THREE.Mesh(makeCylinderZ(0.012, 0.012, 0.02, 16), m.knurledSteel);
  nut.position.set(0, 0, -0.008);
  muzzleStandardMesh.add(nut);
  const bore = new THREE.Mesh(makeCylinderZ(0.0048, 0.0048, 0.006, 12), m.barrelBore);
  bore.position.set(0, 0, -0.017);
  muzzleStandardMesh.add(bore);
  muzzleMount.add(muzzleStandardMesh);
  root.add(muzzleMount);

  // Rear Tangent Sight & Hooded Front Sight (Y = 0.068)
  const rearSightBlock = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.024, 0.044), m.bluedSteel);
  rearSightBlock.position.set(0, 0.049, -0.105);
  root.add(rearSightBlock);
  for (const sx of [-0.006, 0.006]) {
    const notchWall = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.01, 0.01), m.bluedSteel);
    notchWall.position.set(sx, 0.066, -0.095);
    root.add(notchWall);
  }

  const fsTower = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.042, 0.024), m.bluedSteel);
  fsTower.position.set(0, 0.039, -0.42);
  root.add(fsTower);
  const fsPost = new THREE.Mesh(new THREE.BoxGeometry(0.0024, 0.014, 0.004), m.parkerizedSteel);
  fsPost.position.set(0, 0.062, -0.42);
  root.add(fsPost);
  const fsTip = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.0025, 0.004), m.tritiumGreen);
  fsTip.position.set(0, 0.068, -0.42);
  root.add(fsTip);
  const fsHood = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.01, 0.02, 16, 1, true, -Math.PI * 0.7, Math.PI * 1.4),
    m.bluedSteel
  );
  fsHood.rotation.set(Math.PI / 2, 0, Math.PI);
  fsHood.material = m.bluedSteel.clone();
  fsHood.material.side = THREE.DoubleSide;
  fsHood.position.set(0, 0.063, -0.42);
  root.add(fsHood);

  // Optic Bridge & Mount (Y = 0.044)
  const opticRailBridge = new THREE.Group();
  const clawArm = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.036, 0.095), m.anodizedReceiver);
  clawArm.position.set(-0.019, 0.024, -0.005);
  opticRailBridge.add(clawArm);
  addPicatinnyRail(opticRailBridge, m.anodizedReceiver, -0.072, 0.065, 0.039, 0.021, 0.01);
  opticRailBridge.visible = false;
  root.add(opticRailBridge);

  const opticMount = new THREE.Group();
  opticMount.position.set(0, 0.044, -0.005);
  root.add(opticMount);

  const gripMount = new THREE.Group();
  gripMount.position.set(0, -0.012, -0.2);
  root.add(gripMount);

  // Iconic Long Curved StG44 Magazine
  const magazine = new THREE.Group();
  magazine.position.set(0, -0.022, -0.062);
  const stdMag = new THREE.Group();
  const magPts: Array<[number, number]> = [
    [-0.028, 0.0],
    [0.028, 0.0],
    [0.018, -0.095],
    [-0.006, -0.185],
    [-0.058, -0.165],
    [-0.038, -0.088],
  ];
  const stdMagMesh = new THREE.Mesh(extrudeProfile(magPts, 0.023, 0.002), m.bluedSteel);
  tagSkin(stdMagMesh, 'accent');
  stdMag.add(stdMagMesh);

  const altMags = buildAltMagazines('stg44', m);
  altMags.extended.visible = false;
  altMags.drum.visible = false;
  magazine.add(stdMag, altMags.extended, altMags.drum);
  root.add(magazine);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.016, -0.512);
  root.add(muzzlePoint);

  const ejectionPoint = new THREE.Object3D();
  ejectionPoint.position.set(0.02, 0.022, -0.025);
  root.add(ejectionPoint);

  finalizeShadows(root);

  return {
    root,
    bolt,
    boltRestPos: bolt.position.clone(),
    boltTravelZ: 0.068,
    dustCover,
    trigger,
    magazine,
    magRestPos: magazine.position.clone(),
    magDropOffset: new THREE.Vector3(0, -0.24, -0.03),
    magMeshes: { standard: stdMag, extended: altMags.extended, drum: altMags.drum },
    opticMount,
    opticRestPos: opticMount.position.clone(),
    opticRailBridge,
    gripMount,
    gripRestPos: gripMount.position.clone(),
    stockMount,
    stockRestPos: stockMount.position.clone(),
    stockStandardMesh,
    muzzleMount,
    muzzleRestPos: muzzleMount.position.clone(),
    muzzleStandardMesh,
    muzzlePoint,
    ejectionPoint,
  };
}

// ============================================================================
// 8. IMI UZI (9x19mm Parabellum SMG)
// ============================================================================
function buildUzi(m: GunMaterialLibrary): ArticulatedWeapon {
  const root = new THREE.Group();

  // Rectangular Stamped Steel Receiver
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.044, 0.225), m.parkerizedSteel);
  receiver.position.set(0, 0.014, -0.015);
  tagSkin(receiver, 'body');
  root.add(receiver);

  // Stamped reinforcing grooves + selector
  for (const sx of [-0.0195, 0.0195]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.0025, 0.012, 0.18), m.bluedSteel);
    rib.position.set(sx, 0.014, -0.015);
    root.add(rib);
  }
  const selector = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.008, 0.018), m.knurledSteel);
  selector.position.set(-0.021, 0.002, 0.025);
  root.add(selector);

  // Ejection Port & Top Charging Knob (bolt)
  const port = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.016, 0.048), m.barrelBore);
  port.position.set(0.018, 0.02, -0.035);
  root.add(port);

  const bolt = new THREE.Group();
  const boltBlock = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.02, 0.056), m.chromeSteel);
  boltBlock.position.set(0, 0.02, -0.035);
  bolt.add(boltBlock);
  const topSlider = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.009, 0.028), m.knurledSteel);
  topSlider.position.set(0, 0.041, -0.02);
  bolt.add(topSlider);
  root.add(bolt);

  // Ribbed Polymer Forend Panels
  for (const sx of [-0.018, 0.018]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.036, 0.092), m.stippledPolymer);
    panel.position.set(sx, 0.005, -0.075);
    tagSkin(panel, 'accent');
    root.add(panel);
  }

  // Classic Center T-Grip & Trigger Guard
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.031, 0.105, 0.044), m.stippledPolymer);
  grip.position.set(0, -0.058, 0.0);
  grip.rotation.x = -0.04;
  tagSkin(grip, 'accent');
  root.add(grip);

  const gripSafety = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.058, 0.008), m.parkerizedSteel);
  gripSafety.position.set(0, -0.044, 0.024);
  root.add(gripSafety);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.0035, 0.044), m.parkerizedSteel);
  guard.position.set(0, -0.036, -0.042);
  root.add(guard);

  const trigger = new THREE.Mesh(
    extrudeProfile(
      [
        [0, 0],
        [0.005, 0],
        [0.007, -0.019],
        [0.002, -0.02],
      ],
      0.004,
      0.0005
    ),
    m.parkerizedSteel
  );
  trigger.position.set(0, -0.012, -0.04);
  root.add(trigger);

  // Heavy Barrel Nut Collar & Barrel -> Muzzle Mount (Z = -0.275)
  const barrelNut = new THREE.Mesh(makeCylinderZ(0.017, 0.017, 0.024, 16), m.knurledSteel);
  barrelNut.position.set(0, 0.02, -0.135);
  root.add(barrelNut);

  const barrel = new THREE.Mesh(makeCylinderZ(0.0092, 0.0092, 0.135, 16), m.bluedSteel);
  barrel.position.set(0, 0.02, -0.208);
  root.add(barrel);

  const muzzleMount = new THREE.Group();
  muzzleMount.position.set(0, 0.02, -0.275);
  const muzzleStandardMesh = new THREE.Group();
  const crown = new THREE.Mesh(makeCylinderZ(0.0095, 0.0095, 0.01, 14), m.bluedSteel);
  crown.position.set(0, 0, -0.004);
  muzzleStandardMesh.add(crown);
  const bore = new THREE.Mesh(makeCylinderZ(0.0045, 0.0045, 0.006, 12), m.barrelBore);
  bore.position.set(0, 0, -0.008);
  muzzleStandardMesh.add(bore);
  muzzleMount.add(muzzleStandardMesh);
  root.add(muzzleMount);

  // Protected Sight Ears (Front & Rear at Y = 0.052)
  for (const sx of [-0.009, 0.009]) {
    const fEar = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.02, 0.016), m.parkerizedSteel);
    fEar.position.set(sx, 0.046, -0.105);
    root.add(fEar);
    const rEar = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.02, 0.018), m.parkerizedSteel);
    rEar.position.set(sx, 0.046, 0.075);
    root.add(rEar);
  }
  const fPost = new THREE.Mesh(new THREE.BoxGeometry(0.0024, 0.014, 0.004), m.parkerizedSteel);
  fPost.position.set(0, 0.045, -0.105);
  root.add(fPost);
  const fDot = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.0024, 0.004), m.tritiumGreen);
  fDot.position.set(0, 0.052, -0.105);
  root.add(fDot);
  const rLeaf = new THREE.Mesh(new THREE.TorusGeometry(0.0045, 0.0014, 8, 16), m.parkerizedSteel);
  rLeaf.position.set(0, 0.052, 0.075);
  root.add(rLeaf);

  // Stock Mount (Z = 0.095) holding Classic Folding Steel UZI Buttstock
  const stockMount = new THREE.Group();
  stockMount.position.set(0, 0.006, 0.095);
  const stockStandardMesh = new THREE.Group();
  const topStrut = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.016, 0.195), m.parkerizedSteel);
  topStrut.position.set(0, 0.004, 0.098);
  const botStrut = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.014, 0.185), m.parkerizedSteel);
  botStrut.position.set(0, -0.032, 0.098);
  botStrut.rotation.x = 0.22;
  const buttPlate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.088, 0.01), m.parkerizedSteel);
  buttPlate.position.set(0, -0.024, 0.196);
  stockStandardMesh.add(topStrut, botStrut, buttPlate);
  stockMount.add(stockStandardMesh);
  root.add(stockMount);

  // Optic Bridge & Mount (Y = 0.041)
  const opticRailBridge = new THREE.Group();
  addPicatinnyRail(opticRailBridge, m.anodizedReceiver, -0.068, 0.048, 0.036, 0.021, 0.01);
  opticRailBridge.visible = false;
  root.add(opticRailBridge);

  const opticMount = new THREE.Group();
  opticMount.position.set(0, 0.041, -0.01);
  root.add(opticMount);

  const gripMount = new THREE.Group();
  gripMount.position.set(0, -0.014, -0.09);
  root.add(gripMount);

  // Magazine inserted through center grip
  const magazine = new THREE.Group();
  magazine.position.set(0, -0.018, -0.005);
  const stdMag = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.165, 0.032), m.bluedSteel);
  stick.position.set(0, -0.125, 0.004);
  stick.rotation.x = -0.04;
  tagSkin(stick, 'accent');
  stdMag.add(stick);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.006, 0.036), m.parkerizedSteel);
  foot.position.set(0, -0.208, 0.007);
  stdMag.add(foot);

  const altMags = buildAltMagazines('uzi', m);
  altMags.extended.visible = false;
  altMags.drum.visible = false;
  magazine.add(stdMag, altMags.extended, altMags.drum);
  root.add(magazine);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.02, -0.29);
  root.add(muzzlePoint);

  const ejectionPoint = new THREE.Object3D();
  ejectionPoint.position.set(0.022, 0.022, -0.035);
  root.add(ejectionPoint);

  finalizeShadows(root);

  return {
    root,
    bolt,
    boltRestPos: bolt.position.clone(),
    boltTravelZ: 0.052,
    trigger,
    magazine,
    magRestPos: magazine.position.clone(),
    magDropOffset: new THREE.Vector3(0, -0.24, 0.01),
    magMeshes: { standard: stdMag, extended: altMags.extended, drum: altMags.drum },
    opticMount,
    opticRestPos: opticMount.position.clone(),
    opticRailBridge,
    gripMount,
    gripRestPos: gripMount.position.clone(),
    stockMount,
    stockRestPos: stockMount.position.clone(),
    stockStandardMesh,
    muzzleMount,
    muzzleRestPos: muzzleMount.position.clone(),
    muzzleStandardMesh,
    muzzlePoint,
    ejectionPoint,
  };
}

// ============================================================================
// 9. TOMMY GUN / THOMPSON M1928A1 (.45 ACP SMG)
// ============================================================================
function buildTommy(m: GunMaterialLibrary): ArticulatedWeapon {
  const root = new THREE.Group();

  // Machined Blued Steel Receiver
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.04, 0.195), m.bluedSteel);
  receiver.position.set(0, 0.014, 0.015);
  tagSkin(receiver, 'body');
  root.add(receiver);

  // Top Actuator Slot + Reciprocating Blish Knob (bolt)
  const port = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.016, 0.046), m.barrelBore);
  port.position.set(0.017, 0.018, -0.032);
  root.add(port);

  const bolt = new THREE.Group();
  const boltBlock = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.018, 0.054), m.chromeSteel);
  boltBlock.position.set(0, 0.018, -0.032);
  bolt.add(boltBlock);
  const actuatorStem = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.014, 12), m.knurledSteel);
  actuatorStem.position.set(0, 0.04, -0.01);
  const actuatorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 14, 12), m.knurledSteel);
  actuatorKnob.position.set(0, 0.047, -0.01);
  bolt.add(actuatorStem, actuatorKnob);
  root.add(bolt);

  // Trigger Frame, Guard & Carved Walnut Pistol Grip
  const lowerFrame = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.018, 0.135), m.bluedSteel);
  lowerFrame.position.set(0, -0.012, 0.045);
  root.add(lowerFrame);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.004, 0.042), m.bluedSteel);
  guard.position.set(0, -0.039, 0.025);
  root.add(guard);

  const trigger = new THREE.Mesh(
    extrudeProfile(
      [
        [0, 0],
        [0.005, 0],
        [0.008, -0.02],
        [0.002, -0.021],
      ],
      0.004,
      0.0005
    ),
    m.parkerizedSteel
  );
  trigger.position.set(0, -0.015, 0.03);
  root.add(trigger);

  const rearGripPts: Array<[number, number]> = [
    [0.06, -0.018],
    [0.096, -0.018],
    [0.128, -0.104],
    [0.088, -0.112],
  ];
  const rearGrip = new THREE.Mesh(extrudeProfile(rearGripPts, 0.028, 0.004), m.walnutWood);
  tagSkin(rearGrip, 'accent');
  root.add(rearGrip);

  // Stock Mount (Z = 0.11) holding Classic Swept Walnut Buttstock
  const stockMount = new THREE.Group();
  stockMount.position.set(0, 0.002, 0.11);
  const stockStandardMesh = new THREE.Group();
  const stockPts: Array<[number, number]> = [
    [0, 0.005],
    [0.065, -0.01],
    [0.235, -0.02],
    [0.235, -0.125],
    [0.205, -0.125],
    [0.065, -0.06],
    [0, -0.028],
  ];
  const woodStock = new THREE.Mesh(extrudeProfile(stockPts, 0.033, 0.004), m.walnutWood);
  tagSkin(woodStock, 'body');
  stockStandardMesh.add(woodStock);
  const buttPlate = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.106, 0.009), m.parkerizedSteel);
  buttPlate.position.set(0, -0.072, 0.238);
  stockStandardMesh.add(buttPlate);
  stockMount.add(stockStandardMesh);
  root.add(stockMount);

  // Finned .45 ACP Barrel + Walnut Foregrip Rail & Horizontal Forend
  const barrel = new THREE.Mesh(makeCylinderZ(0.0102, 0.012, 0.32, 18), m.bluedSteel);
  barrel.position.set(0, 0.02, -0.24);
  root.add(barrel);

  // Radial Cooling Fins
  for (let i = 0; i < 12; i++) {
    const fin = new THREE.Mesh(makeCylinderZ(0.0155, 0.0155, 0.0045, 16), m.bluedSteel);
    fin.position.set(0, 0.02, -0.115 - i * 0.014);
    root.add(fin);
  }

  const gripBar = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.21), m.bluedSteel);
  gripBar.position.set(0, 0.003, -0.185);
  root.add(gripBar);

  // Iconic M1928 Walnut Vertical Foregrip / Horizontal Block
  const forend = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.026, 0.155), m.walnutWood);
  forend.position.set(0, -0.012, -0.2);
  tagSkin(forend, 'body');
  root.add(forend);

  // Muzzle Mount (Z = -0.40) holding Classic Cutts Compensator
  const muzzleMount = new THREE.Group();
  muzzleMount.position.set(0, 0.02, -0.4);
  const muzzleStandardMesh = new THREE.Group();
  const cuttsBody = new THREE.Mesh(makeCylinderZ(0.014, 0.013, 0.062, 16), m.bluedSteel);
  cuttsBody.position.set(0, 0, -0.028);
  muzzleStandardMesh.add(cuttsBody);
  for (let i = 0; i < 4; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.006), m.barrelBore);
    slot.position.set(0, 0.012, -0.014 - i * 0.011);
    muzzleStandardMesh.add(slot);
  }
  const fBlade = new THREE.Mesh(new THREE.BoxGeometry(0.0026, 0.021, 0.008), m.parkerizedSteel);
  fBlade.position.set(0, 0.02, -0.048);
  muzzleStandardMesh.add(fBlade);
  const bore = new THREE.Mesh(makeCylinderZ(0.006, 0.006, 0.006, 12), m.barrelBore);
  bore.position.set(0, 0, -0.058);
  muzzleStandardMesh.add(bore);
  muzzleMount.add(muzzleStandardMesh);
  root.add(muzzleMount);

  // Lyman Rear Sight Ears (Y = 0.050) + Front Sight Dot
  for (const sx of [-0.01, 0.01]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.022, 0.024), m.bluedSteel);
    ear.position.set(sx, 0.044, 0.075);
    root.add(ear);
  }
  const peep = new THREE.Mesh(new THREE.TorusGeometry(0.0045, 0.0014, 8, 16), m.parkerizedSteel);
  peep.position.set(0, 0.05, 0.075);
  root.add(peep);

  // Optic Bridge & Mount (Y = 0.040)
  const opticRailBridge = new THREE.Group();
  addPicatinnyRail(opticRailBridge, m.anodizedReceiver, -0.058, 0.072, 0.035, 0.021, 0.01);
  opticRailBridge.visible = false;
  root.add(opticRailBridge);

  const opticMount = new THREE.Group();
  opticMount.position.set(0, 0.04, 0.01);
  root.add(opticMount);

  const gripMount = new THREE.Group();
  gripMount.position.set(0, -0.024, -0.2);
  root.add(gripMount);

  // Magazine (30-rd stick / 50-rd stick / 100-rd circular Thompson drum)
  const magazine = new THREE.Group();
  magazine.position.set(0, -0.018, -0.048);
  const stdMag = new THREE.Group();
  const magStick = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.16, 0.036), m.bluedSteel);
  magStick.position.set(0, -0.082, 0);
  tagSkin(magStick, 'accent');
  stdMag.add(magStick);
  const magFoot = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.006, 0.04), m.parkerizedSteel);
  magFoot.position.set(0, -0.162, 0);
  stdMag.add(magFoot);

  const altMags = buildAltMagazines('tommy', m);
  altMags.extended.visible = false;
  altMags.drum.visible = false;
  magazine.add(stdMag, altMags.extended, altMags.drum);
  root.add(magazine);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.02, -0.464);
  root.add(muzzlePoint);

  const ejectionPoint = new THREE.Object3D();
  ejectionPoint.position.set(0.02, 0.02, -0.032);
  root.add(ejectionPoint);

  finalizeShadows(root);

  return {
    root,
    bolt,
    boltRestPos: bolt.position.clone(),
    boltTravelZ: 0.056,
    trigger,
    magazine,
    magRestPos: magazine.position.clone(),
    magDropOffset: new THREE.Vector3(0, -0.24, 0),
    magMeshes: { standard: stdMag, extended: altMags.extended, drum: altMags.drum },
    opticMount,
    opticRestPos: opticMount.position.clone(),
    opticRailBridge,
    gripMount,
    gripRestPos: gripMount.position.clone(),
    stockMount,
    stockRestPos: stockMount.position.clone(),
    stockStandardMesh,
    muzzleMount,
    muzzleRestPos: muzzleMount.position.clone(),
    muzzleStandardMesh,
    muzzlePoint,
    ejectionPoint,
  };
}

// ============================================================================
// 10. BERETTA M9 (9x19mm Parabellum Pistol)
// ============================================================================
function buildM9(m: GunMaterialLibrary): ArticulatedWeapon {
  const root = new THREE.Group();

  // Alloy Frame + Rounded Trigger Guard + Beavertail
  const framePts: Array<[number, number]> = [
    [-0.096, 0.011],
    [0.092, 0.011],
    [0.105, 0.004],
    [0.088, -0.016],
    [0.115, -0.104],
    [0.072, -0.112],
    [0.044, -0.022],
    [0.016, -0.015],
    [-0.01, -0.015],
    [-0.01, 0.001],
    [-0.096, 0.001],
  ];
  const frame = new THREE.Mesh(extrudeProfile(framePts, 0.026, 0.0025), m.anodizedReceiver);
  tagSkin(frame, 'accent');
  root.add(frame);

  // Checkered Grip Panels on Left & Right
  for (const sx of [-0.0135, 0.0135]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.076, 0.036), m.stippledPolymer);
    panel.position.set(sx, -0.06, 0.078);
    panel.rotation.x = -0.31;
    root.add(panel);
  }

  // Trigger Guard & External Hammer
  const guardFront = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.023, 0.0045), m.anodizedReceiver);
  guardFront.position.set(0, -0.014, -0.015);
  root.add(guardFront);
  const guardBot = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.0045, 0.044), m.anodizedReceiver);
  guardBot.position.set(0, -0.025, 0.008);
  root.add(guardBot);

  const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.016, 0.014), m.parkerizedSteel);
  hammer.position.set(0, 0.024, 0.095);
  hammer.rotation.x = -0.35;
  root.add(hammer);

  const trigger = new THREE.Mesh(
    extrudeProfile(
      [
        [0, 0],
        [0.0045, 0],
        [0.009, -0.018],
        [0.004, -0.019],
      ],
      0.005,
      0.0005
    ),
    m.parkerizedSteel
  );
  trigger.position.set(0, -0.003, 0.009);
  root.add(trigger);

  // Iconic Exposed Barrel & Muzzle Mount (Z = -0.118)
  const barrel = new THREE.Mesh(makeCylinderZ(0.0076, 0.0076, 0.175, 16), m.bluedSteel);
  barrel.position.set(0, 0.024, -0.032);
  root.add(barrel);

  const muzzleMount = new THREE.Group();
  muzzleMount.position.set(0, 0.024, -0.118);
  const muzzleStandardMesh = new THREE.Group();
  const crown = new THREE.Mesh(makeCylinderZ(0.0078, 0.0078, 0.01, 14), m.chromeSteel);
  crown.position.set(0, 0, -0.004);
  muzzleStandardMesh.add(crown);
  const bore = new THREE.Mesh(makeCylinderZ(0.0045, 0.0045, 0.006, 12), m.barrelBore);
  bore.position.set(0, 0, -0.007);
  muzzleStandardMesh.add(bore);
  muzzleMount.add(muzzleStandardMesh);
  root.add(muzzleMount);

  // Articulated Open-Top Scalloped Slide (bolt)
  const bolt = new THREE.Group();
  for (const sx of [-0.0102, 0.0102]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.0055, 0.024, 0.188), m.bluedSteel);
    rail.position.set(sx, 0.024, -0.004);
    tagSkin(rail, 'body');
    bolt.add(rail);
  }
  const slideRearBridge = new THREE.Mesh(new THREE.BoxGeometry(0.0255, 0.026, 0.068), m.bluedSteel);
  slideRearBridge.position.set(0, 0.026, 0.056);
  tagSkin(slideRearBridge, 'body');
  bolt.add(slideRearBridge);

  const slideFrontHood = new THREE.Mesh(new THREE.BoxGeometry(0.0245, 0.023, 0.034), m.bluedSteel);
  slideFrontHood.position.set(0, 0.025, -0.08);
  tagSkin(slideFrontHood, 'body');
  bolt.add(slideFrontHood);

  // Slide Safety Wings & Serrations
  for (const sx of [-0.014, 0.014]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.008, 0.018), m.parkerizedSteel);
    wing.position.set(sx, 0.032, 0.072);
    bolt.add(wing);
    for (let i = 0; i < 6; i++) {
      const ser = new THREE.Mesh(new THREE.BoxGeometry(0.0014, 0.018, 0.002), m.anodizedReceiver);
      ser.position.set(sx * 0.92, 0.025, 0.044 + i * 0.005);
      bolt.add(ser);
    }
  }

  // 3-Dot Combat Sights (Y = 0.0475)
  for (const sx of [-0.0055, 0.0055]) {
    const rPost = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.0085, 0.007), m.bluedSteel);
    rPost.position.set(sx, 0.044, 0.082);
    bolt.add(rPost);
    const dot = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.0022, 0.0015), m.tritiumWhite);
    dot.position.set(sx, 0.045, 0.086);
    bolt.add(dot);
  }
  const fPost = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.008, 0.009), m.bluedSteel);
  fPost.position.set(0, 0.044, -0.09);
  bolt.add(fPost);
  const fDot = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.0024, 0.0015), m.tritiumGreen);
  fDot.position.set(0, 0.0465, -0.085);
  bolt.add(fDot);
  root.add(bolt);

  // Tactical Wrap-Around Optic Bridge (allows optics without obstructing open slide!)
  const opticRailBridge = new THREE.Group();
  for (const sx of [-0.0155, 0.0155]) {
    const sideStrut = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.048, 0.024), m.anodizedReceiver);
    sideStrut.position.set(sx, 0.022, -0.055);
    opticRailBridge.add(sideStrut);
  }
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.005, 0.085), m.anodizedReceiver);
  bridgeDeck.position.set(0, 0.044, -0.02);
  opticRailBridge.add(bridgeDeck);
  addPicatinnyRail(opticRailBridge, m.anodizedReceiver, -0.06, 0.024, 0.045, 0.021, 0.01);
  opticRailBridge.visible = false;
  root.add(opticRailBridge);

  const opticMount = new THREE.Group();
  opticMount.position.set(0, 0.048, 0.005);
  root.add(opticMount);

  const stockMount = new THREE.Group();
  stockMount.position.set(0, 0.002, 0.092);
  const stockStandardMesh = new THREE.Group();
  stockMount.add(stockStandardMesh);
  root.add(stockMount);

  const gripMount = new THREE.Group();
  gripMount.position.set(0, -0.002, -0.068);
  root.add(gripMount);

  // Removable 15-round Magazine
  const magazine = new THREE.Group();
  const stdMag = new THREE.Group();
  const magBody = new THREE.Mesh(new THREE.BoxGeometry(0.019, 0.11, 0.028), m.bluedSteel);
  magBody.position.set(0, -0.062, 0.079);
  magBody.rotation.x = -0.31;
  stdMag.add(magBody);
  const magFloor = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.007, 0.035), m.mattePolymer);
  magFloor.position.set(0, -0.112, 0.095);
  magFloor.rotation.x = -0.31;
  stdMag.add(magFloor);

  const altMags = buildAltMagazines('m9', m);
  altMags.extended.visible = false;
  altMags.drum.visible = false;
  magazine.add(stdMag, altMags.extended, altMags.drum);
  root.add(magazine);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.024, -0.125);
  root.add(muzzlePoint);

  const ejectionPoint = new THREE.Object3D();
  ejectionPoint.position.set(0.014, 0.038, -0.014);
  root.add(ejectionPoint);

  finalizeShadows(root);

  return {
    root,
    bolt,
    boltRestPos: bolt.position.clone(),
    boltTravelZ: 0.044,
    trigger,
    magazine,
    magRestPos: magazine.position.clone(),
    magDropOffset: new THREE.Vector3(0, -0.2, 0.06),
    magMeshes: { standard: stdMag, extended: altMags.extended, drum: altMags.drum },
    opticMount,
    opticRestPos: opticMount.position.clone(),
    opticRailBridge,
    gripMount,
    gripRestPos: gripMount.position.clone(),
    stockMount,
    stockRestPos: stockMount.position.clone(),
    stockStandardMesh,
    muzzleMount,
    muzzleRestPos: muzzleMount.position.clone(),
    muzzleStandardMesh,
    muzzlePoint,
    ejectionPoint,
    lockSlideOnEmpty: true,
  };
}

// ============================================================================
// 11. FN P90 (5.7x28mm Bullpup PDW)
// ============================================================================
function buildP90(m: GunMaterialLibrary): ArticulatedWeapon {
  const root = new THREE.Group();

  // Iconic Monolithic Polymer Bullpup Body with Ergonomic Thumbhole Cutouts
  const upperHullPts: Array<[number, number]> = [
    [-0.22, 0.028],
    [-0.08, 0.028],
    [0.04, 0.034],
    [0.21, 0.024],
    [0.21, -0.072],
    [0.12, -0.072],
    [0.08, -0.008],
    [-0.02, -0.008],
    [-0.065, -0.074],
    [-0.1, -0.074],
    [-0.12, -0.015],
    [-0.185, -0.015],
    [-0.22, 0.002],
  ];
  const polymerBody = new THREE.Mesh(extrudeProfile(upperHullPts, 0.044, 0.004), m.mattePolymer);
  tagSkin(polymerBody, 'body');
  root.add(polymerBody);

  // Trigger Guard Loop & Forward Handguard Bridge
  const guardBottom = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.012, 0.145), m.stippledPolymer);
  guardBottom.position.set(0, -0.068, -0.135);
  tagSkin(guardBottom, 'accent');
  root.add(guardBottom);

  const frontPostGrip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.074, 0.024), m.stippledPolymer);
  frontPostGrip.position.set(0, -0.036, -0.2);
  tagSkin(frontPostGrip, 'accent');
  root.add(frontPostGrip);

  const trigger = new THREE.Mesh(
    extrudeProfile(
      [
        [0, 0],
        [0.006, 0],
        [0.009, -0.022],
        [0.003, -0.023],
      ],
      0.006,
      0.0006
    ),
    m.mattePolymer
  );
  trigger.position.set(0, -0.014, -0.125);
  root.add(trigger);

  // Elevated Aluminum Upper Optical Receiver Bridge (straddles front of top magazine)
  const recBridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.095), m.anodizedReceiver);
  recBridge.position.set(0, 0.048, -0.05);
  tagSkin(recBridge, 'accent');
  root.add(recBridge);

  addPicatinnyRail(root, m.anodizedReceiver, -0.095, -0.005, 0.064, 0.021, 0.01, 0, 'accent');

  // Integrated Iron Ring Sight on Bridge (Y = 0.072)
  const ghostRing = new THREE.Mesh(new THREE.TorusGeometry(0.0055, 0.0014, 8, 18), m.parkerizedSteel);
  ghostRing.position.set(0, 0.072, -0.012);
  root.add(ghostRing);
  const fPost = new THREE.Mesh(new THREE.BoxGeometry(0.0024, 0.012, 0.004), m.parkerizedSteel);
  fPost.position.set(0, 0.068, -0.09);
  root.add(fPost);
  const fDot = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.0024, 0.004), m.tritiumGreen);
  fDot.position.set(0, 0.0725, -0.09);
  root.add(fDot);

  // Ambidextrous Side Charging Knobs (bolt)
  const bolt = new THREE.Group();
  for (const sx of [-0.026, 0.026]) {
    const chKnob = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.01, 0.018), m.knurledSteel);
    chKnob.position.set(sx, 0.016, -0.145);
    bolt.add(chKnob);
  }
  root.add(bolt);

  // Barrel + Angled Cut P90 Flash Hider (Muzzle Mount at Z = -0.255)
  const barrel = new THREE.Mesh(makeCylinderZ(0.0095, 0.0095, 0.048, 16), m.bluedSteel);
  barrel.position.set(0, 0.018, -0.236);
  root.add(barrel);

  const muzzleMount = new THREE.Group();
  muzzleMount.position.set(0, 0.018, -0.255);
  const muzzleStandardMesh = new THREE.Group();
  const hider = new THREE.Mesh(makeCylinderZ(0.0115, 0.0115, 0.036, 16), m.parkerizedSteel);
  hider.position.set(0, 0, -0.016);
  muzzleStandardMesh.add(hider);
  for (let i = 0; i < 2; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.004, 0.014), m.barrelBore);
    slot.position.set(0, 0, -0.02);
    muzzleStandardMesh.add(slot);
  }
  const bore = new THREE.Mesh(makeCylinderZ(0.0045, 0.0045, 0.006, 12), m.barrelBore);
  bore.position.set(0, 0, -0.034);
  muzzleStandardMesh.add(bore);
  muzzleMount.add(muzzleStandardMesh);
  root.add(muzzleMount);

  // Stock Mount (Z = 0.21) holding Standard Integrated Rubber Buttplate
  const stockMount = new THREE.Group();
  stockMount.position.set(0, 0.002, 0.21);
  const stockStandardMesh = new THREE.Group();
  const buttPad = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.098, 0.012), m.darkRubber);
  buttPad.position.set(0, -0.025, 0.006);
  stockStandardMesh.add(buttPad);
  stockMount.add(stockStandardMesh);
  root.add(stockMount);

  const opticMount = new THREE.Group();
  opticMount.position.set(0, 0.068, -0.05);
  root.add(opticMount);

  const gripMount = new THREE.Group();
  gripMount.position.set(0, -0.074, -0.14);
  root.add(gripMount);

  // Iconic Translucent Top Horizontal 50-rd Magazine (with visible sideways 5.7mm rounds)
  const magazine = new THREE.Group();
  magazine.position.set(0, 0.038, -0.095);
  const stdMag = new THREE.Group();
  const amberMagMat = new THREE.MeshPhysicalMaterial({
    color: 0x78552b,
    roughness: 0.18,
    metalness: 0.05,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });
  const magShell = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.019, 0.232), amberMagMat);
  magShell.userData.noShadow = true;
  stdMag.add(magShell);
  const magTopPlate = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.004, 0.236), m.mattePolymer);
  magTopPlate.position.set(0, 0.011, 0);
  stdMag.add(magTopPlate);
  for (let i = 0; i < 14; i++) {
    const rnd = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.03, 8), m.brass);
    rnd.rotation.z = Math.PI / 2;
    rnd.position.set(0, 0.001, -0.095 + i * 0.014);
    stdMag.add(rnd);
  }

  const altMags = buildAltMagazines('p90', m);
  altMags.extended.visible = false;
  altMags.drum.visible = false;
  magazine.add(stdMag, altMags.extended, altMags.drum);
  root.add(magazine);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.018, -0.292);
  root.add(muzzlePoint);

  const ejectionPoint = new THREE.Object3D();
  ejectionPoint.position.set(0, -0.076, 0.075);
  root.add(ejectionPoint);

  finalizeShadows(root);

  return {
    root,
    bolt,
    boltRestPos: bolt.position.clone(),
    boltTravelZ: 0.045,
    trigger,
    magazine,
    magRestPos: magazine.position.clone(),
    magDropOffset: new THREE.Vector3(0, 0.09, 0.045),
    magMeshes: { standard: stdMag, extended: altMags.extended, drum: altMags.drum },
    opticMount,
    opticRestPos: opticMount.position.clone(),
    gripMount,
    gripRestPos: gripMount.position.clone(),
    stockMount,
    stockRestPos: stockMount.position.clone(),
    stockStandardMesh,
    muzzleMount,
    muzzleRestPos: muzzleMount.position.clone(),
    muzzleStandardMesh,
    muzzlePoint,
    ejectionPoint,
  };
}

export function buildWeaponModel(id: WeaponId, mats: GunMaterialLibrary): ArticulatedWeapon {
  switch (id) {
    case 'm4':
      return buildM4Carbine(mats);
    case 'ak74':
      return buildAK74(mats);
    case 'm11a1':
      return buildM11A1(mats);
    case 'kar98k':
      return buildKar98k(mats);
    case 'glock17':
      return buildGlock17(mats);
    case 'm870':
      return buildM870(mats);
    case 'stg44':
      return buildStG44(mats);
    case 'uzi':
      return buildUzi(mats);
    case 'tommy':
      return buildTommy(mats);
    case 'm9':
      return buildM9(mats);
    case 'p90':
      return buildP90(mats);
  }
}
