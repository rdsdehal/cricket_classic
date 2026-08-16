import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  createReleasedBall,
  resolveBatContact,
  stepBall,
  vec3,
  type BallState,
} from '@browser-cricket/cricket-engine';

const DELIVERY_SPEED = 29;
const STRIKER_Z = 0.7;

// Synthesised in tools/asset-forge (docs/ASSET_PIPELINE.md) — no recordings, no
// commentary. A fresh Audio() per call lets overlapping triggers (bat + crowd) layer
// instead of cutting each other off.
const AUDIO_BASE = '/assets/audio';
function playSfx(name: string, volume = 0.6): void {
  const el = new Audio(`${AUDIO_BASE}/${name}.wav`);
  el.volume = volume;
  void el.play().catch(() => {});
}

function player(colour: number, facingCamera: boolean): { group: THREE.Group; bat: THREE.Mesh } {
  const group = new THREE.Group();
  const kit = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.85 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xb7784e, roughness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b2d44, roughness: 0.8 });
  const batMaterial = new THREE.MeshStandardMaterial({ color: 0xd5a15f, roughness: 0.95 });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 1.15, 8), kit);
  torso.position.y = 1.2;
  group.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), skin);
  head.position.y = 2.02;
  group.add(head);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.11, 12), dark);
  cap.position.y = 2.25;
  group.add(cap);
  for (const x of [-0.2, 0.2]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.95, 8), kit);
    leg.position.set(x, 0.45, 0);
    group.add(leg);
  }
  const bat = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.25, 0.08), batMaterial);
  bat.position.set(facingCamera ? -0.52 : 0.52, 1.1, 0.08);
  bat.rotation.z = facingCamera ? -0.28 : 0.28;
  group.add(bat);
  group.rotation.y = facingCamera ? Math.PI : 0;
  return { group, bat };
}

export function ThreeMatch() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x79b8e8);
    scene.fog = new THREE.Fog(0x79b8e8, 36, 92);
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 160);
    camera.position.set(0, 7.2, 31);
    camera.lookAt(0, 1, 2.6);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(host.clientWidth || 960, (host.clientWidth || 960) * (9 / 16));
    renderer.shadowMap.enabled = true;
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xe8f4ff, 0x315c25, 2.2));
    const sun = new THREE.DirectionalLight(0xfff4d8, 2.5);
    sun.position.set(-18, 28, 12);
    sun.castShadow = true;
    scene.add(sun);

    const field = new THREE.Mesh(
      new THREE.PlaneGeometry(100, 120),
      new THREE.MeshStandardMaterial({ color: 0x4f913b, roughness: 1 }),
    );
    field.rotation.x = -Math.PI / 2;
    field.receiveShadow = true;
    scene.add(field);
    const pitch = new THREE.Mesh(
      new THREE.BoxGeometry(3.05, 0.1, 25),
      new THREE.MeshStandardMaterial({ color: 0xc9a66a, roughness: 1 }),
    );
    pitch.position.set(0, 0.05, 10);
    pitch.receiveShadow = true;
    scene.add(pitch);

    const addStumps = (z: number) => {
      for (const x of [-0.16, 0, 0.16]) {
        const stump = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.045, 0.72, 8),
          new THREE.MeshStandardMaterial({ color: 0xe8d7a8 }),
        );
        stump.position.set(x, 0.41, z);
        scene.add(stump);
      }
    };
    addStumps(0);
    addStumps(20.12);

    const bowler = player(0xf4f0df, false);
    bowler.group.position.set(0.35, 0, 19.2);
    scene.add(bowler.group);
    const batter = player(0xf4f0df, true);
    batter.group.position.set(-0.7, 0, 0.75);
    scene.add(batter.group);
    const keeper = player(0x294f8b, true);
    keeper.group.scale.setScalar(0.86);
    keeper.group.position.set(0.15, 0, -1.5);
    scene.add(keeper.group);
    const umpire = player(0xf3f0dc, false);
    umpire.group.scale.setScalar(0.92);
    umpire.group.position.set(-2.5, 0, 21.3);
    scene.add(umpire.group);

    const ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0x9c2023, roughness: 0.48 }),
    );
    ballMesh.castShadow = true;
    scene.add(ballMesh);
    const ballLight = new THREE.PointLight(0xffc7a3, 0.35, 3);
    ballMesh.add(ballLight);

    const status = document.createElement('p');
    status.className = 'three-status';
    status.textContent = 'WAIT FOR DELIVERY · S/D + ARROWS · SHIFT LOFT · A LEAVE';
    host.appendChild(status);

    let ball: BallState = createReleasedBall(
      vec3(0.15, 2.1, 19.2),
      vec3(-0.18, -4.6, -DELIVERY_SPEED),
    );
    let accumulator = 0;
    let lastTime = performance.now();
    let swing = 0;
    let resetAt = 0;
    let score = 0;
    let balls = 0;
    let inPlay = false;
    const held = new Set<string>();
    let frame = 0;

    const resetDelivery = () => {
      ball = createReleasedBall(vec3(0.15, 2.1, 19.2), vec3(-0.18, -4.6, -DELIVERY_SPEED));
      inPlay = false;
      status.textContent = `${score}/${balls} · WAIT FOR DELIVERY · S/D + ARROWS · SHIFT LOFT · A LEAVE`;
      bowler.group.rotation.z = 0;
    };

    const playContactSound = (
      quality: 'perfect' | 'good' | 'edge' | 'miss',
      runs: 0 | 1 | 2 | 4 | 6,
    ) => {
      if (quality === 'perfect') {
        playSfx(runs === 6 ? 'bat_six' : 'bat_middle', 0.7);
        window.setTimeout(() => playSfx(runs === 6 ? 'crowd_cheer' : 'crowd_four', 0.7), 90);
        window.setTimeout(() => playSfx('rope_thump', 0.4), 280);
        return;
      }
      if (quality === 'good') {
        playSfx('bat_middle', 0.6);
        playSfx('footstep', 0.4);
        window.setTimeout(() => playSfx('footstep', 0.4), 160);
        return;
      }
      if (quality === 'edge') {
        playSfx('bat_edge', 0.6);
        window.setTimeout(() => playSfx('crowd_appeal', 0.4), 80);
      }
    };

    const playShot = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (!['a', 's', 'd'].includes(key) || resetAt > 0) return;
      swing = event.shiftKey ? 1.1 : key === 's' ? 0.82 : 0.68;
      if (key === 'a') {
        status.textContent = `${score}/${balls} · LEFT ALONE`;
        return;
      }
      const direction = held.has('arrowleft') ? -1 : held.has('arrowright') ? 1 : 0;
      const contact = resolveBatContact({
        ball: ball.position,
        batCentre: { x: -0.2, y: 0.85, z: STRIKER_Z },
        lofted: event.shiftKey,
        direction,
      });
      balls += 1;
      if (contact.connected && contact.outgoingVelocity) {
        ball = { ...ball, velocity: contact.outgoingVelocity, phase: 'bounced', bounceCount: 1 };
        inPlay = true;
        score += contact.runs;
        status.textContent = `${score}/${balls} · ${contact.quality.toUpperCase()} CONTACT · ${contact.runs} RUNS`;
        playContactSound(contact.quality, contact.runs);
      } else status.textContent = `${score}/${balls} · MISSED`;
      resetAt = performance.now() + 850;
    };

    window.addEventListener('keydown', playShot);
    const rememberKey = (event: KeyboardEvent) => held.add(event.key.toLowerCase());
    const forgetKey = (event: KeyboardEvent) => held.delete(event.key.toLowerCase());
    window.addEventListener('keydown', rememberKey);
    window.addEventListener('keyup', forgetKey);
    const resize = () => {
      const width = host.clientWidth || 960;
      camera.aspect = width / ((width * 9) / 16);
      camera.updateProjectionMatrix();
      renderer.setSize(width, (width * 9) / 16);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    const render = (now: number) => {
      const delta = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      accumulator += delta;
      while (accumulator >= 1 / 120) {
        ball = stepBall(ball, 1 / 120).state;
        accumulator -= 1 / 120;
      }
      ballMesh.position.set(ball.position.x, ball.position.y, ball.position.z);
      bowler.group.rotation.z = Math.sin(now / 180) * 0.04;
      if (swing > 0) {
        batter.bat.rotation.z = -0.28 + Math.sin((1.1 - swing) * Math.PI * 2) * 1.6;
        swing -= delta * 2.8;
      } else batter.bat.rotation.z = -0.28;
      if (ball.position.z < 3 && ball.position.z > -1 && !inPlay && resetAt === 0)
        status.textContent = `${score}/${balls} · PLAY NOW!`;
      if (inPlay && ball.position.z > 42) resetAt = now;
      if ((!inPlay && ball.position.z < -2) || (resetAt > 0 && now >= resetAt)) {
        resetAt = 0;
        resetDelivery();
      }
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('keydown', playShot);
      window.removeEventListener('keydown', rememberKey);
      window.removeEventListener('keyup', forgetKey);
      renderer.dispose();
      host.replaceChildren();
    };
  }, []);

  return <div className="game-canvas three-match" ref={hostRef} />;
}
