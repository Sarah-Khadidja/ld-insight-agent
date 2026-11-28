import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api.js";

// Palette catégorielle validée (mode sombre, surface #131826) — ordre fixe, jamais cyclé.
const SERIES = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b"];
// Rampe séquentielle bleue (une seule teinte), du plus faible au plus fort.
const RAMPE = ["#0e3d7e", "#0f4a96", "#1757ac", "#1b64be", "#2370cd", "#257de0", "#338ced", "#519ced", "#6aabf1", "#84b9f3"];

const fmt = (v) => `${v.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;

export default function Dashboard() {
  const [ref, setRef] = useState(null);
  const [activation, setActivation] = useState([]);
  const [plateforme, setPlateforme] = useState(null);
  const [evolution, setEvolution] = useState(null);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    Promise.all([api.referentiel(), api.activation()])
      .then(([r, a]) => {
        setRef(r);
        setActivation(a.valeurs);
        setPlateforme(r.plateformes[0]);
      })
      .catch((e) => setErreur(e.message));
  }, []);

  useEffect(() => {
    if (!plateforme) return;
    api.evolution(plateforme).then(setEvolution).catch((e) => setErreur(e.message));
  }, [plateforme]);

  if (erreur) return <div className="dashboard"><p className="erreur-bloc">Impossible de charger les données : {erreur}</p></div>;
  if (!ref) return <div className="dashboard"><p className="note">Chargement…</p></div>;

  const couleurEntite = Object.fromEntries(ref.entites.map((e, i) => [e, SERIES[i % SERIES.length]]));

  return (
    <div className="dashboard viz-root">
      <section className="carte">
        <h2>Taux d'activation moyen par entité et plateforme</h2>
        <p className="sous-titre">Licences activées / licences achetées, moyenne juin – novembre 2026</p>
        <CarteChaleur valeurs={activation} entites={ref.entites} plateformes={ref.plateformes} />
      </section>

      <section className="carte">
        <div className="carte-entete">
          <div>
            <h2>Évolution mensuelle du taux d'activation</h2>
            <p className="sous-titre">{plateforme} · par entité</p>
          </div>
          <div className="segmente" role="group" aria-label="Plateforme">
            {ref.plateformes.map((p) => (
              <button key={p} className={p === plateforme ? "actif" : ""} aria-pressed={p === plateforme} onClick={() => setPlateforme(p)}>
                {p}
              </button>
            ))}
          </div>
        </div>
        {evolution && <Courbes donnees={evolution} couleurs={couleurEntite} />}
      </section>
    </div>
  );
}

function CarteChaleur({ valeurs, entites, plateformes }) {
  const [survol, setSurvol] = useState(null);
  const index = useMemo(() => Object.fromEntries(valeurs.map((v) => [`${v.entite}|${v.plateforme}`, v])), [valeurs]);
  const taux = valeurs.map((v) => v.taux_activation);
  const min = Math.min(...taux);
  const max = Math.max(...taux);
  const pas = (v) => Math.min(RAMPE.length - 1, Math.floor(((v - min) / (max - min || 1)) * RAMPE.length));

  return (
    <div className="chaleur-conteneur">
      <table className="chaleur">
        <thead>
          <tr>
            <th scope="col">Entité</th>
            {plateformes.map((p) => (
              <th key={p} scope="col">{p}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {entites.map((e) => (
            <tr key={e}>
              <th scope="row">{e}</th>
              {plateformes.map((p) => {
                const v = index[`${e}|${p}`];
                if (!v) return <td key={p}>–</td>;
                const s = pas(v.taux_activation);
                return (
                  <td
                    key={p}
                    style={{ background: RAMPE[s], color: s >= 7 ? "#0b1220" : "#eef2ff" }}
                    onMouseEnter={(ev) => setSurvol({ v, x: ev.currentTarget.offsetLeft, y: ev.currentTarget.offsetTop })}
                    onMouseLeave={() => setSurvol(null)}
                  >
                    {fmt(v.taux_activation)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {survol && (
        <div className="infobulle" style={{ left: survol.x, top: survol.y - 8 }}>
          <strong>{survol.v.entite} · {survol.v.plateforme}</strong>
          <span>Activation : {fmt(survol.v.taux_activation)}</span>
          <span>Complétion : {fmt(survol.v.completion)}</span>
        </div>
      )}
      <div className="legende-rampe" aria-hidden="true">
        <span>{fmt(min)}</span>
        <div style={{ background: `linear-gradient(90deg, ${RAMPE.join(",")})` }} />
        <span>{fmt(max)}</span>
      </div>
    </div>
  );
}

const L = 720;
const H = 300;
const M = { haut: 16, droite: 20, bas: 36, gauche: 48 };

function Courbes({ donnees, couleurs }) {
  const [survol, setSurvol] = useState(null);
  const [vueTableau, setVueTableau] = useState(false);
  const svgRef = useRef(null);
  const { mois, series } = donnees;

  const toutes = series.flatMap((s) => s.valeurs);
  const yMin = Math.max(0, Math.floor((Math.min(...toutes) - 5) / 10) * 10);
  const yMax = Math.min(100, Math.ceil((Math.max(...toutes) + 5) / 10) * 10);
  const x = (i) => M.gauche + (i / (mois.length - 1)) * (L - M.gauche - M.droite);
  const y = (v) => H - M.bas - ((v - yMin) / (yMax - yMin)) * (H - M.haut - M.bas);
  const graduations = [];
  for (let g = yMin; g <= yMax; g += 10) graduations.push(g);

  const surMouvement = (ev) => {
    const r = svgRef.current.getBoundingClientRect();
    const px = ((ev.clientX - r.left) / r.width) * L;
    const i = Math.round(((px - M.gauche) / (L - M.gauche - M.droite)) * (mois.length - 1));
    setSurvol(Math.max(0, Math.min(mois.length - 1, i)));
  };

  return (
    <div>
      <div className="legende-ligne">
        <ul>
          {series.map((s) => (
            <li key={s.entite}>
              <span className="pastille" style={{ background: couleurs[s.entite] }} />
              {s.entite}
            </li>
          ))}
        </ul>
        <button className="bouton-discret" onClick={() => setVueTableau((v) => !v)} aria-pressed={vueTableau}>
          {vueTableau ? "Voir le graphique" : "Voir le tableau"}
        </button>
      </div>

      {vueTableau ? (
        <table className="tableau-donnees">
          <thead>
            <tr>
              <th scope="col">Mois</th>
              {series.map((s) => <th key={s.entite} scope="col">{s.entite}</th>)}
            </tr>
          </thead>
          <tbody>
            {mois.map((m, i) => (
              <tr key={m}>
                <th scope="row">{m}</th>
                {series.map((s) => <td key={s.entite}>{fmt(s.valeurs[i])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="courbes-conteneur">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${L} ${H}`}
            className="courbes"
            role="img"
            aria-label={`Évolution du taux d'activation par entité sur ${donnees.mois.length} mois`}
            onMouseMove={surMouvement}
            onMouseLeave={() => setSurvol(null)}
          >
            {graduations.map((g) => (
              <g key={g}>
                <line x1={M.gauche} x2={L - M.droite} y1={y(g)} y2={y(g)} className="grille" />
                <text x={M.gauche - 8} y={y(g)} className="axe" textAnchor="end" dominantBaseline="middle">{g} %</text>
              </g>
            ))}
            {mois.map((m, i) => (
              <text key={m} x={x(i)} y={H - 12} className="axe" textAnchor="middle">{m.replace(" 2026", "")}</text>
            ))}
            {survol !== null && <line x1={x(survol)} x2={x(survol)} y1={M.haut} y2={H - M.bas} className="reticule" />}
            {series.map((s) => (
              <path
                key={s.entite}
                d={s.valeurs.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ")}
                fill="none"
                stroke={couleurs[s.entite]}
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}
            {survol !== null &&
              series.map((s) => (
                <circle key={s.entite} cx={x(survol)} cy={y(s.valeurs[survol])} r="4.5" fill={couleurs[s.entite]} className="point" />
              ))}
            <rect x={M.gauche} y={M.haut} width={L - M.gauche - M.droite} height={H - M.haut - M.bas} fill="transparent" />
          </svg>
          {survol !== null && (
            <div className="infobulle courbe" style={{ left: `${(x(survol) / L) * 100}%`, transform: survol > mois.length / 2 ? "translateX(calc(-100% - 12px))" : "translateX(12px)" }}>
              <strong>{mois[survol]}</strong>
              {[...series]
                .sort((a, b) => b.valeurs[survol] - a.valeurs[survol])
                .map((s) => (
                  <span key={s.entite} className="ligne-info">
                    <span className="pastille" style={{ background: couleurs[s.entite] }} />
                    {s.entite}
                    <b>{fmt(s.valeurs[survol])}</b>
                  </span>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
