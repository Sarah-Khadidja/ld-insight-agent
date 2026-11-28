import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import AgentScene, { ETATS } from "./AgentScene.jsx";
import Icone from "./Icone.jsx";
import { api } from "../api.js";
import { useReconnaissance, useSynthese } from "../hooks/useVoix.js";

function useMouvementReduit() {
  const [reduit, setReduit] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const maj = () => setReduit(mq.matches);
    mq.addEventListener("change", maj);
    return () => mq.removeEventListener("change", maj);
  }, []);
  return reduit;
}

/** Les couleurs WebGL sont lues dans les tokens OUDS de la scène (toujours en mode sombre). */
function lireCouleurs(el) {
  const s = getComputedStyle(el);
  return {
    neutre: s.getPropertyValue("--bs-color-content-default").trim(),
    signal: s.getPropertyValue("--bs-color-content-brand-primary").trim(),
  };
}

export default function AgentView() {
  const [messages, setMessages] = useState([]);
  const [saisie, setSaisie] = useState("");
  const [enCours, setEnCours] = useState(false);
  const [voixActive, setVoixActive] = useState(true);
  const [exemples, setExemples] = useState([]);
  const [couleurs, setCouleurs] = useState(null);
  const sceneRef = useRef(null);
  const finRef = useRef(null);
  const reduit = useMouvementReduit();
  const synthese = useSynthese();

  useLayoutEffect(() => {
    if (sceneRef.current) setCouleurs(lireCouleurs(sceneRef.current));
  }, []);

  const envoyer = useCallback(
    async (question) => {
      const texte = question.trim();
      if (!texte || enCours) return;
      synthese.arreter();
      const historique = messages.filter((m, i) => !m.erreur && !messages[i + 1]?.erreur);
      setMessages((m) => [...m, { role: "user", contenu: texte }]);
      setSaisie("");
      setEnCours(true);
      try {
        const { reponse } = await api.discuter(texte, historique);
        setMessages((m) => [...m, { role: "assistant", contenu: reponse }]);
        if (voixActive) synthese.parler(reponse);
      } catch (e) {
        setMessages((m) => [...m, { role: "assistant", contenu: e.message, erreur: true, question: texte }]);
      } finally {
        setEnCours(false);
      }
    },
    [messages, enCours, voixActive, synthese]
  );

  const micro = useReconnaissance(envoyer);

  useEffect(() => {
    api.exemples().then((r) => setExemples(r.exemples)).catch(() => {});
  }, []);

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: reduit ? "auto" : "smooth", block: "end" });
  }, [messages, enCours, reduit]);

  const etat = micro.ecoute ? "ecoute" : enCours ? "reflexion" : synthese.parle ? "parole" : "repos";
  const signalActif = ETATS[etat].signal > 0;

  const basculerMicro = () => {
    if (micro.ecoute) return micro.arreter();
    synthese.arreter();
    micro.demarrer();
  };

  const basculerVoix = () => {
    if (voixActive) synthese.arreter();
    setVoixActive((v) => !v);
  };

  const reprendre = (question) => {
    setMessages((m) => m.slice(0, -2));
    envoyer(question);
  };

  return (
    <div className="agent-vue d-flex flex-column lg:flex-row">
      <div className="scene-zone" data-bs-theme="dark">
        <section ref={sceneRef} className="scene bg-primary d-flex flex-column align-items-center" aria-label="Avatar de l'agent">
          <div className="scene-canvas w-100 flex-grow-1">
            {couleurs && <AgentScene etat={etat} energie={synthese.energie} couleurs={couleurs} reduit={reduit} />}
          </div>
          <div className="d-flex flex-column align-items-center gap-medium pb-xlarge px-medium">
            <p className={signalActif ? "scene-statut mb-none fw-bold text-brand-primary" : "scene-statut mb-none fw-bold text-default"} role="status" aria-live="polite">
              {micro.ecoute && micro.provisoire ? `« ${micro.provisoire} »` : ETATS[etat].label}
            </p>
            {micro.supporte ? (
              <button
                type="button"
                className="btn btn-assistant"
                style={{ "--bs-btn-bg": "var(--bs-color-bg-primary)" }}
                onClick={basculerMicro}
                disabled={enCours}
              >
                {micro.ecoute ? "Arrêter l'écoute" : "Parler à l'agent"}
              </button>
            ) : (
              <p className="mb-none fs-bs text-muted text-center">
                La dictée vocale n'est pas disponible dans ce navigateur. Utilise Chrome ou Edge pour parler à l'agent.
              </p>
            )}
          </div>
        </section>
      </div>

      <section className="conversation d-flex flex-column bg-primary" aria-labelledby="titre-conversation">
        <div className="d-flex align-items-center justify-content-between gap-small flex-wrap px-large py-medium border-bottom">
          <h1 id="titre-conversation" className="h4 mb-none">Conversation</h1>
          <div className="d-flex align-items-center gap-small">
            {synthese.supporte && (
              <ul className="control-items-list">
                <li className="switch-item">
                  <div className="control-item-assets-container">
                    <input className="control-item-indicator" type="checkbox" role="switch" id="voix" checked={voixActive} onChange={basculerVoix} />
                  </div>
                  <div className="control-item-text-container">
                    <label className="control-item-label" htmlFor="voix">Lire les réponses à voix haute</label>
                  </div>
                </li>
              </ul>
            )}
            {messages.length > 0 && (
              <button
                type="button"
                className="btn btn-minimal btn-small"
                onClick={() => {
                  synthese.arreter();
                  setMessages([]);
                }}
              >
                Nouvelle conversation
              </button>
            )}
          </div>
        </div>

        <div className="fil flex-grow-1 overflow-auto d-flex flex-column gap-large px-large py-large">
          {messages.length === 0 && (
            <div>
              <p className="mb-medium">
                Pose une question sur l'adoption de Coursera, Skillsoft ou Edflex, à l'écrit ou à l'oral. L'agent lit les taux d'activation et de
                complétion par entité et propose des actions.
              </p>
              {exemples.length > 0 && (
                <>
                  <h2 id="titre-exemples" className="fs-ls fw-bold text-muted mb-small">Exemples de questions</h2>
                  <ul className="chips-container flex-wrap" aria-labelledby="titre-exemples">
                    {exemples.map((q) => (
                      <li key={q} className="chip chip-suggestion">
                        <button type="button" className="chip-interactive" onClick={() => envoyer(q)}>
                          {q}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}

          {messages.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="message-user align-self-end bg-secondary p-medium">
                <p className="mb-none">{m.contenu}</p>
              </div>
            ) : m.erreur ? (
              <div key={i} className="d-flex flex-column align-items-start gap-small">
                <div className="alert alert-negative" role="alert">
                  <div className="alert-icon">
                    <p className="visually-hidden">Erreur</p>
                  </div>
                  <p className="alert-label">{m.contenu}</p>
                </div>
                {i === messages.length - 1 && (
                  <button type="button" className="btn btn-default btn-small" onClick={() => reprendre(m.question)}>
                    Reposer la question
                  </button>
                )}
              </div>
            ) : (
              <article key={i} className="message-agent">
                <h2 className="fs-ls fw-bold text-muted mb-xsmall">Réponse de l'agent</h2>
                <Markdown>{m.contenu}</Markdown>
                {synthese.supporte && (
                  <button type="button" className="btn btn-minimal btn-small" onClick={() => synthese.parler(m.contenu)}>
                    <Icone nom="lecture" taille="1rem" />
                    Écouter la réponse
                  </button>
                )}
              </article>
            )
          )}

          {enCours && (
            <div className="message-agent" aria-busy="true">
              <p className="fs-bs text-muted mb-small">L'agent analyse les données…</p>
              <div className="skeleton-text" inert>
                <div className="skeleton"></div>
                <div className="skeleton"></div>
                <div className="skeleton col-8"></div>
              </div>
            </div>
          )}
          <div ref={finRef} />
        </div>

        <form
          className="d-flex flex-column md:flex-row md:align-items-end gap-small px-large py-medium border-top"
          onSubmit={(e) => {
            e.preventDefault();
            envoyer(saisie);
          }}
        >
          <div className="text-input flex-grow-1">
            <div className="text-input-container text-input-container-outlined">
              <label htmlFor="question">{micro.ecoute ? "Écoute en cours…" : "Ta question"}</label>
              <input
                id="question"
                type="text"
                className="text-input-field"
                placeholder=" "
                autoComplete="off"
                value={micro.ecoute ? micro.provisoire : saisie}
                onChange={(e) => setSaisie(e.target.value)}
                disabled={enCours || micro.ecoute}
              />
            </div>
          </div>
          <button type="submit" className={enCours ? "btn btn-brand loading-indeterminate" : "btn btn-brand"} disabled={enCours || !saisie.trim()}>
            Poser la question
            {enCours && (
              <>
                <svg viewBox="0 0 40 40" className="loader" aria-hidden="true">
                  <circle className="loader-inner" cx="20" cy="20" r="17"></circle>
                </svg>
                <span role="status" className="visually-hidden">Question envoyée, analyse en cours</span>
              </>
            )}
          </button>
        </form>
      </section>
    </div>
  );
}
