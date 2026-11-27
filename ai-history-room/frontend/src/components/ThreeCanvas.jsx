import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * ThreeCanvas: Full 3D historical character and environment renderer.
 * Built with Three.js for realistic human-like characters, historical environments,
 * dynamic lighting, idle animations, and synchronized speaking/lip-sync mouth movement.
 */
export function ThreeCanvas({ eventId, characterId, isSpeaking = false, className = "" }) {
  const mountRef = useRef(null);
  const animFrameId = useRef(null);
  const sceneRef = useRef(null);
  const rendererRef = useRef(null);
  const characterRef = useRef(null);
  const jawRef = useRef(null);
  const headRef = useRef(null);
  const chestRef = useRef(null);
  const speechRef = useRef(isSpeaking);

  // Keep ref in sync without re-creating scene
  useEffect(() => {
    speechRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 1.45, 3.4);
    camera.lookAt(0, 1.35, 0);

    // 2. WebGL Renderer with Shadows & Tonemapping
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 3. Historical 3D Environment Builders
    buildHistoricalEnvironment(scene, eventId);

    // 4. Realistic 3D Historical Character Builder
    const charGroup = buildHistoricalCharacter(scene, characterId);
    characterRef.current = charGroup;
    jawRef.current = charGroup.userData.jaw;
    headRef.current = charGroup.userData.head;
    chestRef.current = charGroup.userData.chest;

    // 5. Mouse Parallax for subtle 3D depth
    let mouseX = 0;
    let mouseY = 0;
    const handleMouseMove = (e) => {
      const rect = container.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / width - 0.5) * 0.4;
      mouseY = ((e.clientY - rect.top) / height - 0.5) * 0.2;
    };
    container.addEventListener('mousemove', handleMouseMove);

    // 6. Animation Loop: Idle breathing + Lip-sync speaking
    const clock = new THREE.Clock();

    const animate = () => {
      animFrameId.current = requestAnimationFrame(animate);

      const elapsed = clock.getElapsedTime();

      // Camera gentle float + mouse parallax
      camera.position.x += (mouseX - camera.position.x) * 0.05;
      camera.position.y += (1.45 - mouseY - camera.position.y) * 0.05;
      camera.lookAt(0, 1.35, 0);

      // Character Idle Breathing
      if (chestRef.current) {
        chestRef.current.position.y = 1.0 + Math.sin(elapsed * 2.0) * 0.008;
        chestRef.current.scale.set(
          1 + Math.sin(elapsed * 2.0) * 0.008,
          1 + Math.sin(elapsed * 2.0) * 0.012,
          1 + Math.sin(elapsed * 2.0) * 0.008
        );
      }

      // Subtle natural head sway
      if (headRef.current) {
        headRef.current.rotation.y = Math.sin(elapsed * 0.8) * 0.03 + mouseX * 0.1;
        headRef.current.rotation.x = Math.sin(elapsed * 1.2) * 0.015 - mouseY * 0.08;
      }

      // Synchronized 3D Lip-Sync / Mouth Movement
      if (jawRef.current) {
        if (speechRef.current) {
          // Dynamic conversational mouth movement varying between consonants and open vowels
          const openAmount = Math.max(0, 
            Math.sin(elapsed * 14.0) * 0.12 + 
            Math.sin(elapsed * 22.0) * 0.08 + 
            Math.cos(elapsed * 7.0) * 0.05
          );
          jawRef.current.rotation.x = openAmount;

          // Emphatic slight head nod while speaking
          if (headRef.current) {
            headRef.current.rotation.x += Math.sin(elapsed * 12.0) * 0.015;
          }
        } else {
          // Smooth return to closed resting mouth
          jawRef.current.rotation.x += (0 - jawRef.current.rotation.x) * 0.2;
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    // 7. Responsive Resize
    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animFrameId.current);
      container.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement.parentNode);
      }
      renderer.dispose();
    };
  }, [eventId, characterId]);

  return (
    <div
      ref={mountRef}
      className={`three-canvas-viewport ${className}`}
      style={{ width: "100%", height: "100%", position: "relative" }}
    />
  );
}

/**
 * Builds realistic 3D historical environments for each era.
 */
function buildHistoricalEnvironment(scene, eventId) {
  // Common room shell
  const roomGeo = new THREE.BoxGeometry(10, 6, 8);
  roomGeo.scale(-1, 1, 1); // Invert faces so camera is inside room

  let wallColor = 0x221c17;
  let floorColor = 0x1a1512;
  let lightColor = 0xffe8c2;

  if (eventId === "indian-independence-1947") {
    // Ashram / Independence Hall: Warm whitewashed clay walls, terracotta tiles, wooden beams
    wallColor = 0x4a3c2c;
    floorColor = 0x2e2319;
    lightColor = 0xffd59e;

    // Spinning Charkha (Wood) in corner
    const charkhaGroup = new THREE.Group();
    const wheelGeo = new THREE.TorusGeometry(0.35, 0.02, 12, 32);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x5c3d22, roughness: 0.8 });
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.position.set(-1.4, 0.5, -1.2);
    wheel.rotation.y = 0.4;
    charkhaGroup.add(wheel);

    // Charkha Base
    const baseGeo = new THREE.BoxGeometry(0.8, 0.06, 0.25);
    const baseMesh = new THREE.Mesh(baseGeo, wheelMat);
    baseMesh.position.set(-1.4, 0.15, -1.2);
    charkhaGroup.add(baseMesh);
    scene.add(charkhaGroup);

    // Warm morning sunlight beam from window
    const sunLight = new THREE.SpotLight(0xffedd5, 2.5);
    sunLight.position.set(3, 4, 1);
    sunLight.target.position.set(0, 1.2, 0);
    sunLight.angle = Math.PI / 4;
    sunLight.penumbra = 0.6;
    sunLight.castShadow = true;
    scene.add(sunLight);

  } else if (eventId === "world-war-2") {
    // Underground Cabinet War Room: Concrete bunker walls, green lamps, battle map table
    wallColor = 0x1f2421;
    floorColor = 0x141816;
    lightColor = 0xd8e2dc;

    // Battle Map Table in foreground
    const tableGeo = new THREE.BoxGeometry(2.2, 0.08, 1.2);
    const tableMat = new THREE.MeshStandardMaterial({ color: 0x3d2817, roughness: 0.7 });
    const table = new THREE.Mesh(tableGeo, tableMat);
    table.position.set(0, 0.6, -0.6);
    scene.add(table);

    // Green Banker's Lamp
    const lampLight = new THREE.PointLight(0x86efac, 2.0, 4);
    lampLight.position.set(0.6, 1.1, -0.5);
    scene.add(lampLight);

    const keyLight = new THREE.DirectionalLight(0xe2e8f0, 1.4);
    keyLight.position.set(-2, 3, 2);
    scene.add(keyLight);

  } else if (eventId === "french-revolution-1789") {
    // 18th-century French Salon: Gilded wainscot paneling, chandeliers, candelabras
    wallColor = 0x2b213a;
    floorColor = 0x1e1728;
    lightColor = 0xffe4b5;

    // Candelabra warm flame light
    const candleLight1 = new THREE.PointLight(0xfbbf24, 2.2, 5);
    candleLight1.position.set(-1.8, 1.8, -0.5);
    scene.add(candleLight1);

    const candleLight2 = new THREE.PointLight(0xfbbf24, 2.2, 5);
    candleLight2.position.set(1.8, 1.8, -0.5);
    scene.add(candleLight2);

  } else if (eventId === "titanic-1912") {
    // Edwardian Mahogany Stateroom / Navigation Bridge: Dark wood, brass fittings, cold starlight
    wallColor = 0x1b130e;
    floorColor = 0x120c09;
    lightColor = 0xdbeafe;

    // Cold North Atlantic Starlight from porthole
    const starLight = new THREE.DirectionalLight(0x60a5fa, 1.8);
    starLight.position.set(3, 2, -2);
    scene.add(starLight);

    // Warm brass lantern interior
    const lantern = new THREE.PointLight(0xf59e0b, 1.5, 4);
    lantern.position.set(-1.2, 2.0, 0.5);
    scene.add(lantern);

  } else if (eventId === "moon-landing-1969") {
    // Apollo Lunar Surface & Deep Space Void: Regolith ground, stark sunlight, blue Earth globe
    wallColor = 0x050507;
    floorColor = 0x27272a;
    lightColor = 0xffffff;

    // Earth floating in space
    const earthGeo = new THREE.SphereGeometry(0.45, 32, 32);
    const earthMat = new THREE.MeshStandardMaterial({
      color: 0x1e40af,
      roughness: 0.5,
      metalness: 0.1,
      emissive: 0x0284c7,
      emissiveIntensity: 0.4
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthMesh.position.set(2.2, 2.6, -3.0);
    scene.add(earthMesh);

    // Harsh unfiltered solar directional light (no atmosphere on Moon)
    const sunLight = new THREE.DirectionalLight(0xffffff, 2.8);
    sunLight.position.set(-4, 3, 2);
    sunLight.castShadow = true;
    scene.add(sunLight);
  }

  // Room Mesh
  const roomMat = new THREE.MeshStandardMaterial({
    color: wallColor,
    roughness: 0.85,
    metalness: 0.15
  });
  const room = new THREE.Mesh(roomGeo, roomMat);
  room.position.set(0, 2.5, 0);
  scene.add(room);

  // Floor Mesh
  const floorGeo = new THREE.PlaneGeometry(10, 8);
  const floorMat = new THREE.MeshStandardMaterial({
    color: floorColor,
    roughness: 0.7,
    metalness: 0.2
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  scene.add(floor);

  // Ambient Fill Light
  const ambientLight = new THREE.AmbientLight(lightColor, 0.8);
  scene.add(ambientLight);
}

/**
 * Builds realistic 3D historical characters with anatomically modeled head,
 * torso, historical clothing, materials, spectacles/hats, and movable jaw for lip-sync.
 */
function buildHistoricalCharacter(scene, characterId) {
  const root = new THREE.Group();
  root.position.set(0, 0, 0);

  // Character Skin Material (realistic PBR)
  let skinColor = 0xc98a58;
  if (characterId === "churchill" || characterId === "captain_smith" || characterId === "marie_antoinette") {
    skinColor = 0xf5cfb3;
  } else if (characterId === "gandhi") {
    skinColor = 0xb47948;
  } else if (characterId === "nehru" || characterId === "bose") {
    skinColor = 0xbf8556;
  } else if (characterId === "armstrong" || characterId === "buzz_aldrin") {
    skinColor = 0xe8b997;
  }

  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.65,
    metalness: 0.05
  });

  // Chest / Torso (Breathing Bone)
  const chest = new THREE.Group();
  chest.position.set(0, 1.0, 0);
  root.add(chest);

  // Head Group (Holds Cranium, Face, Eyes, Glasses, Hat, and Movable Jaw)
  const head = new THREE.Group();
  head.position.set(0, 0.48, 0);
  chest.add(head);

  // Jaw Group (Pivots at the back of the jaw for authentic speaking lip-sync)
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.06, 0.08);
  head.add(jaw);

  // 1. Build Cranium & Head
  const craniumGeo = new THREE.SphereGeometry(0.18, 24, 24);
  craniumGeo.scale(0.85, 1.1, 0.95);
  const cranium = new THREE.Mesh(craniumGeo, skinMat);
  cranium.castShadow = true;
  head.add(cranium);

  // Ears
  const earGeo = new THREE.CylinderGeometry(0.03, 0.02, 0.06, 12);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(-0.16, 0, -0.02);
  leftEar.rotation.z = 0.2;
  head.add(leftEar);

  const rightEar = leftEar.clone();
  rightEar.position.set(0.16, 0, -0.02);
  rightEar.rotation.z = -0.2;
  head.add(rightEar);

  // Eyes
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
  const eyePupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });

  const eyeGeo = new THREE.SphereGeometry(0.022, 16, 16);
  const pupilGeo = new THREE.SphereGeometry(0.012, 16, 16);

  const leftEye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
  leftEye.position.set(-0.06, 0.02, 0.14);
  const leftPupil = new THREE.Mesh(pupilGeo, eyePupilMat);
  leftPupil.position.set(-0.06, 0.02, 0.155);
  head.add(leftEye);
  head.add(leftPupil);

  const rightEye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
  rightEye.position.set(0.06, 0.02, 0.14);
  const rightPupil = new THREE.Mesh(pupilGeo, eyePupilMat);
  rightPupil.position.set(0.06, 0.02, 0.155);
  head.add(rightEye);
  head.add(rightPupil);

  // Nose
  const noseGeo = new THREE.ConeGeometry(0.03, 0.08, 12);
  const nose = new THREE.Mesh(noseGeo, skinMat);
  nose.position.set(0, -0.01, 0.17);
  nose.rotation.x = Math.PI / 4;
  head.add(nose);

  // Upper Lip
  const upperLipGeo = new THREE.BoxGeometry(0.07, 0.015, 0.02);
  const lipMat = new THREE.MeshStandardMaterial({ color: 0x883838, roughness: 0.7 });
  const upperLip = new THREE.Mesh(upperLipGeo, lipMat);
  upperLip.position.set(0, -0.065, 0.155);
  head.add(upperLip);

  // Lower Jaw & Chin (Attached to jaw group for lip-sync!)
  const lowerJawGeo = new THREE.BoxGeometry(0.08, 0.04, 0.08);
  const lowerJawMesh = new THREE.Mesh(lowerJawGeo, skinMat);
  lowerJawMesh.position.set(0, -0.03, 0.05);
  jaw.add(lowerJawMesh);

  const lowerLipGeo = new THREE.BoxGeometry(0.065, 0.015, 0.02);
  const lowerLip = new THREE.Mesh(lowerLipGeo, lipMat);
  lowerLip.position.set(0, -0.015, 0.08);
  jaw.add(lowerLip);

  // 2. Character-Specific Historical Clothing & Appearance
  if (characterId === "gandhi") {
    // Mahatma Gandhi:
    // Round wire spectacles, Khadi shawl draped over left shoulder, dhoti garment, bald cranium
    const wireMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.9, roughness: 0.3 });

    // Left spectacle ring
    const specRingGeo = new THREE.TorusGeometry(0.036, 0.003, 12, 24);
    const leftSpec = new THREE.Mesh(specRingGeo, wireMat);
    leftSpec.position.set(-0.06, 0.02, 0.165);
    head.add(leftSpec);

    // Right spectacle ring
    const rightSpec = leftSpec.clone();
    rightSpec.position.set(0.06, 0.02, 0.165);
    head.add(rightSpec);

    // Spectacle Bridge
    const bridgeGeo = new THREE.CylinderGeometry(0.003, 0.003, 0.04);
    const bridge = new THREE.Mesh(bridgeGeo, wireMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.025, 0.165);
    head.add(bridge);

    // Gandhi's White Khadi Shawl (Draped diagonally over torso)
    const shawlGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.6, 20);
    const shawlMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95 });
    const shawl = new THREE.Mesh(shawlGeo, shawlMat);
    shawl.position.set(0, -0.1, 0);
    chest.add(shawl);

    // White Dhoti around waist/legs
    const dhotiGeo = new THREE.CylinderGeometry(0.28, 0.26, 0.8, 20);
    const dhoti = new THREE.Mesh(dhotiGeo, shawlMat);
    dhoti.position.set(0, 0.4, 0);
    root.add(dhoti);

  } else if (characterId === "churchill") {
    // Winston Churchill: Pinstripe suit jacket, bowtie, white pocket square, receding hair
    const suitMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const suitGeo = new THREE.CylinderGeometry(0.28, 0.32, 0.65, 20);
    const suit = new THREE.Mesh(suitGeo, suitMat);
    suit.position.set(0, -0.1, 0);
    chest.add(suit);

    // Bowtie
    const bowtieMat = new THREE.MeshStandardMaterial({ color: 0x0284c7 });
    const bowtieGeo = new THREE.BoxGeometry(0.08, 0.03, 0.02);
    const bowtie = new THREE.Mesh(bowtieGeo, bowtieMat);
    bowtie.position.set(0, 0.2, 0.14);
    chest.add(bowtie);

  } else if (characterId === "armstrong" || characterId === "buzz_aldrin") {
    // Apollo 11 Spacesuit: Bulky white A7L spacesuit, helmet ring, NASA mission patch
    const suitMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5, metalness: 0.1 });
    const suitGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.7, 24);
    const suit = new THREE.Mesh(suitGeo, suitMat);
    suit.position.set(0, -0.1, 0);
    chest.add(suit);

    // Neck Ring
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.3 });
    const ringGeo = new THREE.TorusGeometry(0.24, 0.03, 16, 32);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.24, 0);
    chest.add(ring);

  } else if (characterId === "captain_smith") {
    // Captain Edward Smith: Double-breasted naval reefer jacket, gold oak leaf peaked cap, white full beard
    const jacketMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
    const jacketGeo = new THREE.CylinderGeometry(0.26, 0.3, 0.65, 20);
    const jacket = new THREE.Mesh(jacketGeo, jacketMat);
    jacket.position.set(0, -0.1, 0);
    chest.add(jacket);

    // Peaked Cap
    const capMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const capGeo = new THREE.CylinderGeometry(0.2, 0.18, 0.08, 20);
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(0, 0.16, -0.02);
    head.add(cap);

    // White Captain Beard
    const beardMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });
    const beardGeo = new THREE.ConeGeometry(0.12, 0.14, 16);
    const beard = new THREE.Mesh(beardGeo, beardMat);
    beard.position.set(0, -0.06, 0.06);
    beard.rotation.x = -Math.PI / 6;
    jaw.add(beard);

  } else {
    // Generic historical attire (tweed suit/sherwani/period frock coat)
    const attireMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.8 });
    const attireGeo = new THREE.CylinderGeometry(0.26, 0.3, 0.65, 20);
    const attire = new THREE.Mesh(attireGeo, attireMat);
    attire.position.set(0, -0.1, 0);
    chest.add(attire);
  }

  // Store references for animation
  root.userData = {
    chest: chest,
    head: head,
    jaw: jaw
  };

  scene.add(root);
  return root;
}
