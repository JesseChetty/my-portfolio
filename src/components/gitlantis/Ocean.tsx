import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { stormState } from './Thunderstorm';

export const Ocean = () => {
  const oceanRef = useRef<THREE.Mesh>(null);

  const waterMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0.0 },
          uDeepColor: { value: new THREE.Color('#020b16') },
          uShallowColor: { value: new THREE.Color('#0a3248') },
          uSkyColor: { value: new THREE.Color('#1a3352') },
          uFoamColor: { value: new THREE.Color('#cfe6f5') },
          uFogColor: { value: new THREE.Color('#081424') },
          uFogDensity: { value: 0.0075 },
          uLightning: { value: 0.0 },
          uLightningDir: { value: new THREE.Vector3(0.4, 0.8, -0.5).normalize() },
        },
        vertexShader: `
          uniform float uTime;
          varying vec3 vWorldPos;
          varying vec3 vNormal;
          varying float vElevation;

          // Multi-directional stormy ocean swells
          float waveHeight(vec2 p, float t) {
            float h = 0.0;
            h += sin(dot(p, vec2(0.08, 0.05)) + t * 1.4) * 0.75;
            h += sin(dot(p, vec2(-0.06, 0.11)) + t * 1.8) * 0.55;
            h += sin(dot(p, vec2(0.15, -0.09)) + t * 2.3) * 0.32;
            h += sin(dot(p, vec2(-0.22, -0.17)) + t * 2.9) * 0.18;
            h += sin(dot(p, vec2(0.35, 0.28)) + t * 3.6) * 0.09;
            return h;
          }

          void main() {
            vec4 worldPosition = modelMatrix * vec4(position, 1.0);
            vec2 p = worldPosition.xz;

            float h = waveHeight(p, uTime);
            // Finite-difference normal for crisp specular highlights & Fresnel
            float eps = 0.45;
            float hx = waveHeight(p + vec2(eps, 0.0), uTime);
            float hz = waveHeight(p + vec2(0.0, eps), uTime);
            vec3 norm = normalize(vec3(h - hx, eps, h - hz));

            worldPosition.y += h;
            vWorldPos = worldPosition.xyz;
            vNormal = norm;
            vElevation = h;

            gl_Position = projectionMatrix * viewMatrix * worldPosition;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uDeepColor;
          uniform vec3 uShallowColor;
          uniform vec3 uSkyColor;
          uniform vec3 uFoamColor;
          uniform vec3 uFogColor;
          uniform float uFogDensity;
          uniform float uLightning;
          uniform vec3 uLightningDir;

          varying vec3 vWorldPos;
          varying vec3 vNormal;
          varying float vElevation;

          // Procedural micro-ripples for realistic glinting water surface
          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          float vnoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
              mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
              f.y
            );
          }

          void main() {
            vec2 wp = vWorldPos.xz;
            float micro1 = vnoise(wp * 0.45 + vec2(uTime * 0.7, -uTime * 0.5));
            float micro2 = vnoise(wp * 1.15 - vec2(uTime * 0.9, uTime * 0.6));
            vec3 normal = normalize(vNormal + vec3((micro1 - 0.5) * 0.18, 0.0, (micro2 - 0.5) * 0.18));

            vec3 viewDir = normalize(cameraPosition - vWorldPos);
            float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.2);

            // Base stormy water color: dark abyss troughs -> teal-slate crests
            float crestFactor = smoothstep(-0.9, 1.1, vElevation);
            vec3 baseColor = mix(uDeepColor, uShallowColor, crestFactor);

            // Sky + lightning reflection via Fresnel
            vec3 dynamicSky = uSkyColor + vec3(0.45, 0.6, 0.85) * uLightning;
            vec3 color = mix(baseColor, dynamicSky, clamp(fresnel * 0.85, 0.0, 0.9));

            // Moonlight specular shimmer
            vec3 moonDir = normalize(vec3(0.35, 0.55, 0.25));
            vec3 halfMoon = normalize(moonDir + viewDir);
            float moonSpec = pow(max(dot(normal, halfMoon), 0.0), 96.0);
            color += vec3(0.55, 0.75, 0.95) * moonSpec * 0.75;

            // Dramatic lightning specular glint across wave ridges
            vec3 halfBolt = normalize(uLightningDir + viewDir);
            float boltSpec = pow(max(dot(normal, halfBolt), 0.0), 48.0);
            color += vec3(0.85, 0.93, 1.0) * boltSpec * uLightning * 2.2;

            // Whitecap sea foam on high choppy crests
            float foamNoise = vnoise(wp * 0.65 + vec2(uTime * 0.4, uTime * 0.3));
            float foamMask = smoothstep(0.68, 1.35, vElevation + foamNoise * 0.42);
            color = mix(color, uFoamColor * (0.65 + 0.55 * uLightning), foamMask * 0.65);

            // Exponential storm fog to blend seamlessly into the dark horizon
            float dist = length(cameraPosition - vWorldPos);
            float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
            vec3 fogTint = uFogColor + vec3(0.18, 0.24, 0.35) * uLightning;
            color = mix(color, fogTint, clamp(fogFactor, 0.0, 1.0));

            gl_FragColor = vec4(color, 1.0);
          }
        `,
      }),
    []
  );

  useFrame((state) => {
    waterMaterial.uniforms.uTime.value = state.clock.getElapsedTime();
    waterMaterial.uniforms.uLightning.value = stormState.lightning;
    waterMaterial.uniforms.uLightningDir.value.copy(stormState.lightningDir);
  });

  return (
    <mesh
      ref={oceanRef}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, -0.9, 0]}
      receiveShadow
    >
      <planeGeometry args={[900, 900, 160, 160]} />
      <primitive object={waterMaterial} attach="material" />
    </mesh>
  );
};
