import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api.js";

/** Seuil d'alerte d'activation : valeur de travail, à confirmer avec la Direction L&D. */
const SEUIL = 50;

const fmt = (v) => `${v.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;

export default function Dashboard() {
  const [ref, setRef] = useState(null);
  const [activation, setActivation] = useState([]);
  const [erreur, setErreur] = useState(null);
  const [essai, setEssai] = useState(0);

  useEffect(() => {
    setErreur(null);
    Promise.all([api.referentiel(), api.activation()])
      .then(([r, a]) => {
        setRef(r);
        setActivation(a.valeurs);
      })
      .catch((e) => setErreur(e.message));
  }, [essai]);

  if (erreur) {
    return (
      <div className="dashboard container-fluid py-xlarge">
        <div className="d-flex flex-column align-items-start gap-medium">
          <div className="alert alert-negative" role="alert">
            <div className="alert-icon">
              <p className="visually-hidden">Erreur</p>
            </div>
            <p className="alert-label">Les données n'ont pas pu être chargées ({erreur}). Vérifie que l'API tourne sur le port 8010.</p>
          </div>
          <button type="button" className="btn btn-default" onClick={() => setEssai((n) => n + 1)}>
            Recharger les données
          </button>
        </div>
      </div>
    );
  }

  if (!ref) {
    return (
      <div className="dashboard container-fluid py-xlarge" aria-busy="true">
        <p className="visually-hidden" role="status">Chargement des données</p>
        <div className="skeleton skeleton-title" inert></div>
        <div className="skeleton-text" inert>
          <div className="skeleton"></div>
          <div className="skeleton"></div>
          <div className="skeleton col-6"></div>
        </div>
      </div>
    );
  }

  const aTraiter = activation.filter((v) => v.taux_activation < SEUIL).sort((a, b) => a.taux_activation - b.taux_activation);

  return (
    <div className="dashboard container-fluid py-xlarge">
      <div className="d-flex flex-column gap-3xlarge">
        <section aria-labelledby="titre-priorites">
          <h1 id="titre-priorites" className="h2 mb-xsmall">
            {aTraiter.length === 0
              ? "Aucune entité sous le seuil d'activation"
              : `${aTraiter.length} combinaison${aTraiter.length > 1 ? "s" : ""} entité et plateforme sous le seuil`}
          </h1>
          <p className="text-muted mb-large">
            Seuil d'alerte : {SEUIL} % de licences activées, en moyenne de juin à novembre 2026. Valeur de travail, à ajuster.
          </p>
          {aTraiter.length > 0 && (
            <ol className="priorites list-unstyled d-flex flex-column gap-small mb-none">
              {aTraiter.map((v) => (
                <li key={`${v.entite}|${v.plateforme}`} className="priorite d-flex align-items-baseline gap-medium py-small">
                  <span className="priorite-valeur fs-hm fw-bold text-nowrap">{fmt(v.taux_activation)}</span>
                  <span>
                    <strong>{v.entite}</strong> sur {v.plateforme}
                    <span className="text-muted">, complétion {fmt(v.completion)}</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section aria-labelledby="titre-tableau">
          <h2 id="titre-tableau" className="h3 mb-xsmall">Activation et complétion par entité</h2>
          <p className="text-muted mb-large">Licences activées sur licences achetées, moyenne de juin à novembre 2026.</p>
          <TableauActivation valeurs={activation} entites={ref.entites} plateformes={ref.plateformes} />
        </section>

        <Evolution referentiel={ref} />
      </div>
    </div>
  );
}

function TableauActivation({ valeurs, entites, plateformes }) {
  const index = useMemo(() => Object.fromEntries(valeurs.map((v) => [`${v.entite}|${v.plateforme}`, v])), [valeurs]);
  return (
    <div className="table-responsive">
      <table className="table tableau-activation">
        <caption className="visually-hidden">
          Taux d'activation moyen et taux de complétion par entité et par plateforme. Les valeurs sous le seuil de {SEUIL} % sont signalées.
        </caption>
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
            <tr key={e} className="align-middle">
              <th scope="row">{e}</th>
              {plateformes.map((p) => {
                const v = index[`${e}|${p}`];
                if (!v) return <td key={p}>Pas de donnée</td>;
                const sous = v.taux_activation < SEUIL;
                return (
                  <td key={p} className={sous ? "cellule sous-seuil" : "cellule"}>
                    <div className="d-flex align-items-baseline justify-content-between gap-small">
                      <span className="fw-bold">{fmt(v.taux_activation)}</span>
                      {sous && <span className="fs-ls text-muted">sous le seuil</span>}
                    </div>
                    <div className="jauge mt-2xsmall mb-2xsmall" aria-hidden="true">
                      <div className="jauge-valeur" style={{ width: `${v.taux_activation}%` }} />
                      <div className="jauge-seuil" style={{ left: `${SEUIL}%` }} />
                    </div>
                    <span className="fs-bs text-muted">Complétion {fmt(v.completion)}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Evolution({ referentiel }) {
  const [plateforme, setPlateforme] = useState(referentiel.plateformes[0]);
  const [donnees, setDonnees] = useState(null);
  const [mise, setMise] = useState(null);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    setErreur(null);
    api
      .evolution(plateforme)
      .then((d) => {
        setDonnees(d);
        const dernier = d.mois.length - 1;
        setMise([...d.series].sort((a, b) => a.valeurs[dernier] - b.valeurs[dernier])[0].entite);
      })
      .catch((e) => setErreur(e.message));
  }, [plateforme]);

  return (
    <section aria-labelledby="titre-evolution">
      <h2 id="titre-evolution" className="h3 mb-xsmall">Évolution mensuelle de l'activation sur {plateforme}</h2>
      <p className="text-muted mb-large">
        L'entité mise en avant est, par défaut, la plus basse en novembre. Choisis-en une autre pour la comparer au reste du groupe.
      </p>

      <div className="d-flex flex-wrap gap-large mb-large">
        <fieldset className="filtre">
          <legend className="fs-ls fw-bold mb-xsmall">Plateforme</legend>
          <ul className="chips-container flex-wrap">
            {referentiel.plateformes.map((p) => (
              <li key={p} className="chip chip-filter">
                <input type="radio" name="plateforme" id={`plateforme-${p}`} checked={p === plateforme} onChange={() => setPlateforme(p)} />
                <label className="chip-interactive" htmlFor={`plateforme-${p}`}>{p}</label>
              </li>
            ))}
          </ul>
        </fieldset>
        <fieldset className="filtre">
          <legend className="fs-ls fw-bold mb-xsmall">Entité mise en avant</legend>
          <ul className="chips-container flex-wrap">
            {referentiel.entites.map((e) => (
              <li key={e} className="chip chip-filter">
                <input type="radio" name="entite" id={`entite-${e}`} checked={e === mise} onChange={() => setMise(e)} />
                <label className="chip-interactive" htmlFor={`entite-${e}`}>{e}</label>
              </li>
            ))}
          </ul>
        </fieldset>
      </div>

      {erreur && (
        <div className="alert alert-negative" role="alert">
          <div className="alert-icon">
            <p className="visually-hidden">Erreur</p>
          </div>
          <p className="alert-label">L'évolution de {plateforme} n'a pas pu être chargée ({erreur}). Choisis une autre plateforme ou recharge la page.</p>
        </div>
      )}
      {donnees && !erreur && <Courbes donnees={donnees} mise={mise} plateforme={plateforme} />}
    </section>
  );
}

const L = 760;
const H = 320;
const M = { haut: 16, droite: 150, bas: 36, gauche: 48 };
const ECART_ETIQUETTES = 15;

/** Écarte verticalement les étiquettes de fin de courbe pour qu'elles ne se chevauchent pas. */
function placerEtiquettes(items, haut, bas) {
  const tries = [...items].sort((a, b) => a.y - b.y);
  for (let i = 1; i < tries.length; i++) {
    tries[i].y = Math.max(tries[i].y, tries[i - 1].y + ECART_ETIQUETTES);
  }
  const depassement = tries.length ? tries[tries.length - 1].y - bas : 0;
  if (depassement > 0) tries.forEach((t) => (t.y = Math.max(haut, t.y - depassement)));
  return tries;
}

function Courbes({ donnees, mise, plateforme }) {
  const [survol, setSurvol] = useState(null);
  const [vueTableau, setVueTableau] = useState(false);
  const svgRef = useRef(null);
  const { mois, series } = donnees;

  const toutes = series.flatMap((s) => s.valeurs).concat(SEUIL);
  const yMin = Math.max(0, Math.floor((Math.min(...toutes) - 5) / 10) * 10);
  const yMax = Math.min(100, Math.ceil((Math.max(...toutes) + 5) / 10) * 10);
  const x = (i) => M.gauche + (i / (mois.length - 1)) * (L - M.gauche - M.droite);
  const y = (v) => H - M.bas - ((v - yMin) / (yMax - yMin)) * (H - M.haut - M.bas);
  const graduations = [];
  for (let g = yMin; g <= yMax; g += 10) graduations.push(g);

  const ordonnees = [...series.filter((s) => s.entite !== mise), ...series.filter((s) => s.entite === mise)];
  const dernier = mois.length - 1;
  const etiquettes = placerEtiquettes(
    series.map((s) => ({ entite: s.entite, valeur: s.valeurs[dernier], y: y(s.valeurs[dernier]) })),
    M.haut,
    H - M.bas
  );

  const surMouvement = (ev) => {
    const r = svgRef.current.getBoundingClientRect();
    const px = ((ev.clientX - r.left) / r.width) * L;
    const i = Math.round(((px - M.gauche) / (L - M.gauche - M.droite)) * (mois.length - 1));
    setSurvol(Math.max(0, Math.min(dernier, i)));
  };

  return (
    <div>
      <div className="d-flex justify-content-end mb-small">
        <button type="button" className="btn btn-minimal btn-small" onClick={() => setVueTableau((v) => !v)} aria-pressed={vueTableau}>
          {vueTableau ? "Afficher le graphique" : "Afficher les valeurs en tableau"}
        </button>
      </div>

      {vueTableau ? (
        <div className="table-responsive">
          <table className="table">
            <caption className="visually-hidden">Taux d'activation mensuel par entité sur {plateforme}</caption>
            <thead>
              <tr>
                <th scope="col">Mois</th>
                {series.map((s) => (
                  <th key={s.entite} scope="col" className="text-end">{s.entite}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {mois.map((m, i) => (
                <tr key={m}>
                  <th scope="row">{m}</th>
                  {series.map((s) => (
                    <td key={s.entite} className={s.entite === mise ? "text-end fw-bold" : "text-end"}>{fmt(s.valeurs[i])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="courbes-conteneur position-relative">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${L} ${H}`}
            className="courbes"
            role="img"
            aria-label={`Taux d'activation mensuel sur ${plateforme}, ${mise} mis en avant, de ${mois[0]} à ${mois[dernier]}. Le détail est disponible en tableau.`}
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
            <line x1={M.gauche} x2={L - M.droite} y1={y(SEUIL)} y2={y(SEUIL)} className="seuil" />
            <text x={M.gauche + 6} y={y(SEUIL) - 6} className="axe">Seuil {SEUIL} %</text>
            {survol !== null && <line x1={x(survol)} x2={x(survol)} y1={M.haut} y2={H - M.bas} className="reticule" />}
            {ordonnees.map((s) => (
              <path
                key={s.entite}
                d={s.valeurs.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ")}
                className={s.entite === mise ? "serie serie-mise" : "serie"}
              />
            ))}
            {etiquettes.map((e) => (
              <text key={e.entite} x={L - M.droite + 10} y={e.y} dominantBaseline="middle" className={e.entite === mise ? "etiquette etiquette-mise" : "etiquette"}>
                {e.entite}
              </text>
            ))}
            {survol !== null &&
              ordonnees.map((s) => (
                <circle key={s.entite} cx={x(survol)} cy={y(s.valeurs[survol])} r={s.entite === mise ? 5 : 4} className={s.entite === mise ? "point point-mis" : "point"} />
              ))}
            <rect x={M.gauche} y={M.haut} width={L - M.gauche - M.droite} height={H - M.haut - M.bas} fill="transparent" />
          </svg>
          {survol !== null && (
            <div
              className="infobulle p-small"
              style={{
                left: `${(x(survol) / L) * 100}%`,
                transform: survol > dernier / 2 ? "translateX(calc(-100% - 12px))" : "translateX(12px)",
              }}
            >
              <p className="fw-bold mb-2xsmall">{mois[survol]}</p>
              {[...series]
                .sort((a, b) => b.valeurs[survol] - a.valeurs[survol])
                .map((s) => (
                  <p key={s.entite} className={s.entite === mise ? "ligne-info fw-bold mb-none" : "ligne-info mb-none"}>
                    <span>{s.entite}</span>
                    <span>{fmt(s.valeurs[survol])}</span>
                  </p>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
