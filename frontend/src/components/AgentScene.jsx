import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, Sparkles } from "@react-three/drei";
import * as THREE from "three";

/** Apparence de l'agent selon son état. */
export const ETATS = {
  repos: { couleur: "#4f8cff", distort: 0.28, vitesse: 1.4, anneaux: 0.25, pulse: 1.2, label: "Prêt" },
  ecoute: { couleur: "#2fd6a8", distort: 0.42, vitesse: 2.6, anneaux: 0.6, pulse: 3.2, label: "Je t'écoute…" },
  reflexion: { couleur: "#a77bff", distort: 0.55, vitesse: 4.5, anneaux: 2.2, pulse: 5, label: "Analyse en cours…" },
  parole: { couleur: "#ff8a4c", distort: 0.36, vitesse: 2.2, anneaux: 0.5, pulse: 2, label: "Je réponds…" },
};

const lerp = THREE.MathUtils.lerp;

function Noyau({ etat, energie }) {
  const mesh = useRef();
  const mat = useRef();
  const cible = useMemo(() => new THREE.Color(), []);
  const cfg = ETATS[etat];

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    energie.current *= Math.pow(0.04, dt);
    let e = energie.current;
    if (etat === "parole") e = Math.max(e, 0.35 + 0.3 * Math.sin(t * 11) * Math.sin(t * 3.3));

    cible.set(cfg.couleur);
    mat.current.color.lerp(cible, 0.05);
    mat.current.emissive.lerp(cible, 0.05);
    mat.current.distort = lerp(mat.current.distort, cfg.distort + e * 0.25, 0.08);

    const echelle = 1 + Math.sin(t * cfg.pulse) * 0.025 + e * 0.1;
    mesh.current.scale.setScalar(lerp(mesh.current.scale.x, echelle, 0.2));
    mesh.current.rotation.y += dt * 0.15;
    mesh.current.rotation.x = lerp(mesh.current.rotation.x, state.pointer.y * 0.35, 0.04);
    mesh.current.rotation.z = lerp(mesh.current.rotation.z, -state.pointer.x * 0.2, 0.04);
  });

  return (
    <mesh ref={mesh}>
      <icosahedronGeometry args={[1.15, 48]} />
      <MeshDistortMaterial
        ref={mat}
        color={ETATS.repos.couleur}
        emissive={ETATS.repos.couleur}
        emissiveIntensity={0.45}
        roughness={0.18}
        metalness={0.55}
        distort={0.3}
        speed={cfg.vitesse}
      />
    </mesh>
  );
}

function Coque({ etat }) {
  const ref = useRef();
  const cible = useMemo(() => new THREE.Color(), []);
  useFrame((_, dt) => {
    ref.current.rotation.y -= dt * (0.1 + ETATS[etat].anneaux * 0.1);
    ref.current.rotation.x += dt * 0.05;
    cible.set(ETATS[etat].couleur);
    ref.current.material.color.lerp(cible, 0.05);
  });
  return (
    <mesh ref={ref}>
      <icosahedronGeometry args={[1.75, 2]} />
      <meshBasicMaterial wireframe transparent opacity={0.12} color={ETATS.repos.couleur} />
    </mesh>
  );
}

function Anneau({ rayon, inclinaison, sens, etat }) {
  const ref = useRef();
  const cible = useMemo(() => new THREE.Color(), []);
  useFrame((_, dt) => {
    ref.current.rotation.z += dt * sens * ETATS[etat].anneaux;
    cible.set(ETATS[etat].couleur);
    ref.current.material.color.lerp(cible, 0.04);
  });
  return (
    <group rotation={inclinaison}>
      <mesh ref={ref}>
        <torusGeometry args={[rayon, 0.008, 8, 180, Math.PI * 1.6]} />
        <meshBasicMaterial transparent opacity={0.65} color={ETATS.repos.couleur} />
      </mesh>
    </group>
  );
}

/** Nuage de particules en orbite : se resserre à l'écoute, tourbillonne en réflexion. */
function Orbite({ etat, nombre = 900 }) {
  const ref = useRef();
  const { positions, base } = useMemo(() => {
    const positions = new Float32Array(nombre * 3);
    const base = [];
    for (let i = 0; i < nombre; i++) {
      const rayon = 2.2 + Math.random() * 1.6;
      const angle = Math.random() * Math.PI * 2;
      const hauteur = (Math.random() - 0.5) * 0.9;
      base.push({ rayon, angle, hauteur, vitesse: 0.2 + Math.random() * 0.5 });
    }
    return { positions, base };
  }, [nombre]);
  const facteur = useRef(1);
  const cible = useMemo(() => new THREE.Color(), []);

  useFrame((state, dt) => {
    const cfg = ETATS[etat];
    facteur.current = lerp(facteur.current, etat === "ecoute" ? 0.72 : etat === "reflexion" ? 1.12 : 1, 0.04);
    const arr = ref.current.geometry.attributes.position.array;
    for (let i = 0; i < nombre; i++) {
      const p = base[i];
      p.angle += dt * p.vitesse * (0.3 + cfg.anneaux);
      const r = p.rayon * facteur.current;
      arr[i * 3] = Math.cos(p.angle) * r;
      arr[i * 3 + 1] = p.hauteur + Math.sin(p.angle * 3 + state.clock.elapsedTime) * 0.08;
      arr[i * 3 + 2] = Math.sin(p.angle) * r;
    }
    ref.current.geometry.attributes.position.needsUpdate = true;
    cible.set(cfg.couleur);
    ref.current.material.color.lerp(cible, 0.04);
  });

  return (
    <points ref={ref} rotation={[0.35, 0, 0.1]}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.025}
        transparent
        opacity={0.8}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        color={ETATS.repos.couleur}
      />
    </points>
  );
}

/** Lueur douce autour du noyau (effet de Fresnel : plus intense sur les bords). */
function Halo({ etat }) {
  const mat = useRef();
  const uniforms = useMemo(
    () => ({ uCouleur: { value: new THREE.Color(ETATS.repos.couleur) }, uIntensite: { value: 0.6 } }),
    []
  );
  const cible = useMemo(() => new THREE.Color(), []);
  useFrame((state) => {
    cible.set(ETATS[etat].couleur);
    uniforms.uCouleur.value.lerp(cible, 0.05);
    uniforms.uIntensite.value = 0.55 + Math.sin(state.clock.elapsedTime * ETATS[etat].pulse) * 0.12;
  });
  return (
    <mesh scale={1.45}>
      <sphereGeometry args={[1, 48, 48]} />
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.BackSide}
        blending={THREE.AdditiveBlending}
        vertexShader={`
          varying vec3 vNormale;
          varying vec3 vVue;
          void main() {
            vec4 pos = modelViewMatrix * vec4(position, 1.0);
            vNormale = normalize(normalMatrix * normal);
            vVue = normalize(-pos.xyz);
            gl_Position = projectionMatrix * pos;
          }`}
        fragmentShader={`
          uniform vec3 uCouleur;
          uniform float uIntensite;
          varying vec3 vNormale;
          varying vec3 vVue;
          void main() {
            float f = pow(1.0 - abs(dot(vNormale, vVue)), 2.5);
            gl_FragColor = vec4(uCouleur, (1.0 - f) * uIntensite * 0.5);
          }`}
      />
    </mesh>
  );
}

function Camera() {
  useFrame((state) => {
    state.camera.position.x = lerp(state.camera.position.x, state.pointer.x * 0.6, 0.03);
    state.camera.position.y = lerp(state.camera.position.y, state.pointer.y * 0.4, 0.03);
    state.camera.lookAt(0, 0, 0);
  });
  return null;
}

export default function AgentScene({ etat, energie }) {
  return (
    <Canvas camera={{ position: [0, 0, 6.2], fov: 45 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.35} />
      <pointLight position={[4, 3, 5]} intensity={60} color="#ffffff" />
      <pointLight position={[-5, -2, -3]} intensity={40} color={ETATS[etat].couleur} />
      <Camera />
      <Float speed={1.6} rotationIntensity={0.3} floatIntensity={0.6}>
        <Noyau etat={etat} energie={energie} />
        <Coque etat={etat} />
        <Halo etat={etat} />
        <Anneau rayon={1.55} inclinaison={[1.2, 0.2, 0]} sens={1} etat={etat} />
        <Anneau rayon={1.85} inclinaison={[0.4, -0.9, 0.3]} sens={-1.3} etat={etat} />
        <Anneau rayon={2.05} inclinaison={[-0.7, 0.6, -0.2]} sens={0.8} etat={etat} />
      </Float>
      <Orbite etat={etat} />
      <Sparkles count={70} scale={[9, 6, 6]} size={2.2} speed={0.35} opacity={0.5} color="#9fb8ff" />
    </Canvas>
  );
}
