import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGitlantisStore } from '../../hooks/useGitlantisStore';

// Shared lightning intensity so Ocean shader can reflect flashes in real time
export const stormState = {
  lightning: 0,
  lightningDir: new THREE.Vector3(0.4, 0.8, -0.5).normalize(),
};

function generateBoltPoints(originX: number, originZ: number): Float32Array {
  const segments = 14;
  const pts = new Float32Array((segments + 1) * 3);
  let x = originX;
  let y = 85;
  let z = originZ;

  for (let i = 0; i <= segments; i++) {
    pts[i * 3] = x;
    pts[i * 3 + 1] = y;
    pts[i * 3 + 2] = z;
    y -= 85 / segments;
    x += (Math.random() - 0.5) * 14;
    z += (Math.random() - 0.5) * 14;
  }
  return pts;
}

export const Thunderstorm = () => {
  const { boatPosition } = useGitlantisStore();
  const rainRef = useRef<THREE.LineSegments>(null);
  const flashLightRef = useRef<THREE.DirectionalLight>(null);
  const ambientFlashRef = useRef<THREE.AmbientLight>(null);
  const boltRef = useRef<THREE.Line>(null);
  const cloudsRef = useRef<THREE.Group>(null);

  // Lightning timing state
  const nextStrikeRef = useRef(2.5);
  const strikeTimeRef = useRef(-10);

  // Rain geometry: 1,400 slanted raindrops around the boat
  const rainCount = 1400;
  const { rainGeo, rainBase } = useMemo(() => {
    const positions = new Float32Array(rainCount * 6);
    const base = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 120;
      const ry = Math.random() * 60;
      const rz = (Math.random() - 0.5) * 120;
      base[i * 3] = rx;
      base[i * 3 + 1] = ry;
      base[i * 3 + 2] = rz;

      positions[i * 6] = rx;
      positions[i * 6 + 1] = ry;
      positions[i * 6 + 2] = rz;
      positions[i * 6 + 3] = rx + 0.35;
      positions[i * 6 + 4] = ry - 1.9;
      positions[i * 6 + 5] = rz + 0.2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { rainGeo: geo, rainBase: base };
  }, []);

  // Initial jagged lightning bolt geometry
  const boltGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(generateBoltPoints(35, -75), 3));
    return geo;
  }, []);

  const boltMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: 0xdbeafe,
        transparent: true,
        opacity: 0,
      }),
    []
  );

  // Layered dark storm cloud cards overhead
  const cloudData = useMemo(() => {
    return Array.from({ length: 24 }, (_, i) => ({
      x: (Math.random() - 0.5) * 320,
      y: 48 + Math.random() * 24,
      z: (Math.random() - 0.5) * 320,
      scaleX: 45 + Math.random() * 65,
      scaleZ: 35 + Math.random() * 55,
      speed: 0.4 + (i % 5) * 0.15,
      opacity: 0.22 + Math.random() * 0.22,
    }));
  }, []);

  useFrame((state, delta) => {
    const elapsed = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);
    const bx = boatPosition[0];
    const bz = boatPosition[2];

    // 1. Animate falling slanted rain centered on boat
    if (rainRef.current) {
      rainRef.current.position.set(bx, 0, bz);
      const posAttr = rainRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;

      for (let i = 0; i < rainCount; i++) {
        let y = rainBase[i * 3 + 1] - dt * 52;
        if (y < -2) y += 62;
        rainBase[i * 3 + 1] = y;

        const rx = rainBase[i * 3];
        const rz = rainBase[i * 3 + 2];

        arr[i * 6] = rx;
        arr[i * 6 + 1] = y;
        arr[i * 6 + 2] = rz;
        arr[i * 6 + 3] = rx + 0.4;
        arr[i * 6 + 4] = y - 2.1;
        arr[i * 6 + 5] = rz + 0.22;
      }
      posAttr.needsUpdate = true;
    }

    // 2. Drift storm clouds slowly across the sky
    if (cloudsRef.current) {
      cloudsRef.current.position.set(bx, 0, bz);
      cloudsRef.current.children.forEach((child, idx) => {
        const c = cloudData[idx];
        child.position.x += c.speed * dt;
        if (child.position.x > 180) child.position.x = -180;
      });
    }

    // 3. Trigger dramatic double-flicker lightning strikes every 4–8 seconds
    if (elapsed >= nextStrikeRef.current) {
      strikeTimeRef.current = elapsed;
      nextStrikeRef.current = elapsed + 3.8 + Math.random() * 4.5;

      // Spawn new jagged bolt somewhere in the distance around the boat
      const angle = Math.random() * Math.PI * 2;
      const dist = 70 + Math.random() * 80;
      const ox = bx + Math.cos(angle) * dist;
      const oz = bz + Math.sin(angle) * dist;

      stormState.lightningDir.set(Math.cos(angle), 0.75, Math.sin(angle)).normalize();
      if (flashLightRef.current) {
        flashLightRef.current.position.set(ox, 80, oz);
      }
      if (boltRef.current) {
        const attr = boltRef.current.geometry.attributes.position as THREE.BufferAttribute;
        attr.set(generateBoltPoints(ox, oz));
        attr.needsUpdate = true;
      }
    }

    // Compute realistic double-flash envelope
    const since = elapsed - strikeTimeRef.current;
    let flash = 0;
    if (since >= 0 && since < 0.09) {
      flash = 1.0;
    } else if (since >= 0.09 && since < 0.16) {
      flash = 0.2;
    } else if (since >= 0.16 && since < 0.28) {
      flash = 0.85 * (1 - (since - 0.16) / 0.12);
    } else if (since >= 0.28 && since < 0.55) {
      flash = 0.25 * (1 - (since - 0.28) / 0.27);
    }

    stormState.lightning = flash;

    if (flashLightRef.current) {
      flashLightRef.current.intensity = flash * 6.5;
    }
    if (ambientFlashRef.current) {
      ambientFlashRef.current.intensity = 0.25 + flash * 1.4;
    }
    boltMat.opacity = flash > 0.35 ? Math.min(1, flash * 1.15) : 0;
  });

  return (
    <>
      {/* Deep stormy atmosphere */}
      <color attach="background" args={['#060e1a']} />
      <fogExp2 attach="fog" args={['#081424', 0.0075]} />

      {/* Moody moonlight + dynamic lightning ambient */}
      <ambientLight ref={ambientFlashRef} intensity={0.25} color="#7aa7d9" />
      <directionalLight
        position={[30, 50, 20]}
        intensity={0.7}
        color="#8ab4e8"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />

      {/* Lightning flash directional light */}
      <directionalLight
        ref={flashLightRef}
        position={[40, 80, -60]}
        intensity={0}
        color="#dbeafe"
      />

      {/* 3D Jagged Lightning Bolt */}
      <line ref={boltRef as any} geometry={boltGeo} material={boltMat} />

      {/* Slanted Falling Rain */}
      <lineSegments ref={rainRef} geometry={rainGeo}>
        <lineBasicMaterial color="#93c5fd" transparent opacity={0.32} />
      </lineSegments>

      {/* Dark Brooding Storm Cloud Deck */}
      <group ref={cloudsRef}>
        {cloudData.map((c, idx) => (
          <mesh key={idx} position={[c.x, c.y, c.z]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1, 12]} />
            <meshBasicMaterial
              color="#0a1628"
              transparent
              opacity={c.opacity}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>
    </>
  );
};
