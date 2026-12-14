/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the login scene3 d for the common login.
 */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, Grid, Sparkles } from '@react-three/drei';
import { Suspense, useMemo, useRef } from 'react';
import type { Group, Mesh } from 'three';
import * as THREE from 'three';

/*
 * This function is used to define the CameraRig type.
*/
function CameraRig() {
  const { camera, pointer } = useThree();

  useFrame(() => {
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointer.x * 0.55, 0.04);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, 1.35 + pointer.y * 0.25, 0.04);
    camera.lookAt(0, 0.6, -1.5);
  });

  return null;
}

/*
 * This function is used to define the VaultPortal type.
*/
function VaultPortal() {
  const ringA = useRef<Mesh>(null);
  const ringB = useRef<Mesh>(null);
  const core = useRef<Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ringA.current) ringA.current.rotation.z = t * 0.45;
    if (ringB.current) ringB.current.rotation.z = -t * 0.3;
    if (core.current) {
      const pulse = 1 + Math.sin(t * 2.2) * 0.05;
      core.current.scale.setScalar(pulse);
    }
  });

  return (
    <group position={[0, 1.05, -2.2]}>
      <mesh ref={core}>
        <circleGeometry args={[0.95, 64]} />
        <meshStandardMaterial
          color="#1d4ed8"
          emissive="#2563eb"
          emissiveIntensity={1.4}
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh ref={ringA}>
        <torusGeometry args={[1.25, 0.045, 20, 140]} />
        <meshStandardMaterial
          color="#93c5fd"
          emissive="#60a5fa"
          emissiveIntensity={0.9}
          metalness={0.85}
          roughness={0.2}
        />
      </mesh>

      <mesh ref={ringB} rotation={[Math.PI / 2.4, 0.2, 0]}>
        <torusGeometry args={[1.55, 0.03, 18, 120]} />
        <meshStandardMaterial
          color="#2563eb"
          emissive="#1e40af"
          emissiveIntensity={0.75}
          metalness={0.9}
          roughness={0.18}
        />
      </mesh>

      {Array.from({ length: 8 }).map((_, index) => {
        const angle = (index / 8) * Math.PI * 2;
        return (
          <mesh
            key={index}
            position={[Math.cos(angle) * 1.9, Math.sin(angle) * 1.9, 0]}
            rotation={[0, 0, angle]}
          >
            <boxGeometry args={[0.18, 0.08, 0.08]} />
            <meshStandardMaterial
              color="#bfdbfe"
              emissive="#3b82f6"
              emissiveIntensity={0.55}
              metalness={0.7}
              roughness={0.25}
            />
          </mesh>
        );
      })}
    </group>
  );
}

/*
 * This function is used to define the CoinStack type.
*/
function CoinStack({
  position,
  count,
  hue,
}: {
  position: [number, number, number];
  count: number;
  hue: string;
}) {
  return (
    <Float speed={1.2} rotationIntensity={0.15} floatIntensity={0.35}>
      <group position={position}>
        {Array.from({ length: count }).map((_, index) => (
          <mesh key={index} position={[0, index * 0.09, 0]} rotation={[Math.PI / 2, 0, index * 0.2]}>
            <cylinderGeometry args={[0.38, 0.38, 0.07, 32]} />
            <meshStandardMaterial
              color={hue}
              metalness={0.95}
              roughness={0.18}
              emissive={hue}
              emissiveIntensity={0.12}
            />
          </mesh>
        ))}
      </group>
    </Float>
  );
}

/*
 * This function is used to define the RisingPillars type.
*/
function RisingPillars() {
  const group = useRef<Group>(null);
  const pillars = useMemo(
    () =>
      Array.from({ length: 12 }).map((_, index) => {
        const angle = (index / 12) * Math.PI * 2;
        const radius = 4.4;
        return {
          position: [Math.cos(angle) * radius, 0, Math.sin(angle) * radius - 1] as [
            number,
            number,
            number,
          ],
          height: 1.4 + (index % 4) * 0.45,
          delay: index * 0.2,
        };
      }),
    []
  );

  useFrame((state) => {
    if (!group.current) return;
    group.current.rotation.y = state.clock.elapsedTime * 0.08;
  });

  return (
    <group ref={group}>
      {pillars.map((pillar, index) => (
        <mesh key={index} position={pillar.position}>
          <boxGeometry args={[0.22, pillar.height, 0.22]} />
          <meshStandardMaterial
            color="#1e3a8a"
            emissive="#2563eb"
            emissiveIntensity={0.25}
            metalness={0.6}
            roughness={0.35}
            transparent
            opacity={0.85}
          />
        </mesh>
      ))}
    </group>
  );
}

/*
 * This function is used to define the DataStreams type.
*/
function DataStreams() {
  const refs = useRef<Mesh[]>([]);
  const streams = useMemo(
    () =>
      Array.from({ length: 18 }).map((_, index) => ({
        x: (index % 6) * 0.7 - 1.75,
        z: Math.floor(index / 6) * 0.8 - 2.4,
        speed: 0.6 + (index % 5) * 0.15,
        offset: index * 0.35,
      })),
    []
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    refs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const stream = streams[index];
      mesh.position.y = ((t * stream.speed + stream.offset) % 3.5) - 0.2;
    });
  });

  return (
    <group>
      {streams.map((stream, index) => (
        <mesh
          key={index}
          ref={(node) => {
            if (node) refs.current[index] = node;
          }}
          position={[stream.x, 0, stream.z]}
        >
          <boxGeometry args={[0.05, 0.35, 0.05]} />
          <meshStandardMaterial
            color="#93c5fd"
            emissive="#60a5fa"
            emissiveIntensity={1.2}
            transparent
            opacity={0.8}
          />
        </mesh>
      ))}
    </group>
  );
}

/*
 * This function is used to define the SceneContent type.
*/
function SceneContent() {
  return (
    <>
      <color attach="background" args={['#050b18']} />
      <fog attach="fog" args={['#050b18', 7, 18]} />

      <ambientLight intensity={0.35} />
      <directionalLight position={[5, 8, 2]} intensity={1.15} color="#dbeafe" />
      <pointLight position={[0, 2.5, -2]} intensity={2.2} color="#2563eb" distance={12} />
      <pointLight position={[-3, 1, 1]} intensity={0.9} color="#60a5fa" />
      <spotLight
        position={[0, 6, 2]}
        angle={0.45}
        penumbra={0.5}
        intensity={1.4}
        color="#93c5fd"
        castShadow={false}
      />

      <Grid
        position={[0, -0.01, -1]}
        args={[16, 16]}
        cellSize={0.55}
        cellThickness={0.7}
        cellColor="#1e3a8a"
        sectionSize={2.2}
        sectionThickness={1.2}
        sectionColor="#2563eb"
        fadeDistance={14}
        fadeStrength={1.4}
        infiniteGrid
      />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -1]}>
        <circleGeometry args={[3.2, 64]} />
        <meshStandardMaterial
          color="#0b1f3a"
          emissive="#122a4a"
          emissiveIntensity={0.35}
          metalness={0.5}
          roughness={0.5}
          transparent
          opacity={0.9}
        />
      </mesh>

      <VaultPortal />
      <RisingPillars />
      <DataStreams />

      <CoinStack position={[-2.4, 0.05, 0.4]} count={7} hue="#60a5fa" />
      <CoinStack position={[2.35, 0.05, 0.2]} count={5} hue="#3b82f6" />
      <CoinStack position={[-1.3, 0.05, 1.3]} count={4} hue="#93c5fd" />
      <CoinStack position={[1.4, 0.05, 1.15]} count={6} hue="#2563eb" />

      <Sparkles
        count={80}
        scale={[10, 5, 8]}
        size={2.5}
        speed={0.45}
        opacity={0.55}
        color="#bfdbfe"
        position={[0, 1.5, -1]}
      />

      <CameraRig />
    </>
  );
}

/*
 * This function is used to define the LoginScene3DProps type.
*/
type LoginScene3DProps = {
  onReady?: () => void;
};

/*
 * This function is used to define the LoginScene3D type.
*/
export default function LoginScene3D({ onReady }: LoginScene3DProps) {
  return (
    <div className="login-3d-canvas" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 1.55, 7.1], fov: 38 }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        onCreated={() => onReady?.()}
      >
        <Suspense fallback={null}>
          <SceneContent />
        </Suspense>
      </Canvas>
    </div>
  );
}
