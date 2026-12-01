import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { MeshDistortMaterial } from "@react-three/drei";
import * as THREE from "three";

/**
 * Comportement de l'avatar par état. L'orange n'apparaît que lorsque l'agent
 * écoute ou répond (anneau de signal) ; au repos et pendant l'analyse, il reste neutre.
 */
export const ETATS = {
  repos: { distort: 0.22, vitesse: 1.2, signal: 0, label: "Prêt à répondre" },
  ecoute: { distort: 0.3, vitesse: 2, signal: 1, label: "Écoute en cours" },
  reflexion: { distort: 0.48, vitesse: 3.6, signal: 0, label: "Analyse des données en cours" },
  parole: { distort: 0.3, vitesse: 1.8, signal: 1, label: "Réponse en cours" },
};

const lerp = THREE.MathUtils.lerp;

function Noyau({ etat, energie, couleur, reduit }) {
  const mesh = useRef();
  const mat = useRef();
  const cfg = ETATS[etat];

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    energie.current *= Math.pow(0.04, dt);
    let e = energie.current;
    if (etat === "parole" && !reduit) e = Math.max(e, 0.3 + 0.25 * Math.sin(t * 11) * Math.sin(t * 3.3));

    mat.current.distort = reduit ? 0.15 : lerp(mat.current.distort, cfg.distort + e * 0.2, 0.08);
    const echelle = reduit ? 1 : 1 + Math.sin(t * 1.2) * 0.015 + e * 0.08;
    mesh.current.scale.setScalar(lerp(mesh.current.scale.x, echelle, 0.2));
    if (!reduit) {
      mesh.current.rotation.y += dt * 0.12;
      mesh.current.rotation.x = lerp(mesh.current.rotation.x, state.pointer.y * 0.25, 0.04);
    }
  });

  return (
    <mesh ref={mesh}>
      <icosahedronGeometry args={[1.2, 48]} />
      <MeshDistortMaterial ref={mat} color={couleur} roughness={0.55} metalness={0.1} distort={0.2} speed={reduit ? 0 : cfg.vitesse} />
    </mesh>
  );
}

/** Anneau de signal : apparaît à l'écoute et à la parole, suit l'énergie de la voix. */
function Signal({ etat, energie, couleur, reduit }) {
  const ref = useRef();
  useFrame((_, dt) => {
    const cible = ETATS[etat].signal;
    const m = ref.current.material;
    m.opacity = reduit ? cible : lerp(m.opacity, cible, 0.12);
    const s = 1 + (reduit ? 0 : energie.current * 0.12);
    ref.current.scale.setScalar(lerp(ref.current.scale.x, s, 0.3));
    if (!reduit) ref.current.rotation.z -= dt * 0.4;
  });
  return (
    <mesh ref={ref}>
      <torusGeometry args={[1.75, 0.022, 12, 200]} />
      <meshBasicMaterial color={couleur} transparent opacity={0} />
    </mesh>
  );
}

export default function AgentScene({ etat, energie, couleurs, reduit }) {
  const lumiere = useMemo(() => new THREE.Color(couleurs.neutre), [couleurs.neutre]);
  return (
    <Canvas camera={{ position: [0, 0, 6], fov: 45 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }} aria-hidden="true">
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} color={lumiere} />
      <directionalLight position={[-4, -2, -3]} intensity={0.6} color={lumiere} />
      <Noyau etat={etat} energie={energie} couleur={couleurs.neutre} reduit={reduit} />
      <Signal etat={etat} energie={energie} couleur={couleurs.signal} reduit={reduit} />
    </Canvas>
  );
}
