import { useCallback, useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import AgentScene, { ETATS } from "./AgentScene.jsx";
import { api } from "../api.js";
import { useReconnaissance, useSynthese } from "../hooks/useVoix.js";

export default function AgentView() {
  const [messages, setMessages] = useState([]);
  const [saisie, setSaisie] = useState("");
  const [enCours, setEnCours] = useState(false);
  const [voixActive, setVoixActive] = useState(true);
  const [exemples, setExemples] = useState([]);
  const finRef = useRef(null);

  const synthese = useSynthese();

  const envoyer = useCallback(
    async (question) => {
      const texte = question.trim();
      if (!texte || enCours) return;
      synthese.arreter();
      const historique = messages;
      setMessages((m) => [...m, { role: "user", contenu: texte }]);
      setSaisie("");
      setEnCours(true);
      try {
        const { reponse } = await api.discuter(texte, historique);
        setMessages((m) => [...m, { role: "assistant", contenu: reponse }]);
        if (voixActive) synthese.parler(reponse);
      } catch (e) {
        setMessages((m) => [...m, { role: "assistant", contenu: e.message, erreur: true }]);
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
    finRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, enCours]);

  const etat = micro.ecoute ? "ecoute" : enCours ? "reflexion" : synthese.parle ? "parole" : "repos";

  const basculerMicro = () => {
    if (micro.ecoute) return micro.arreter();
    synthese.arreter();
    micro.demarrer();
  };

  const basculerVoix = () => {
    if (voixActive) synthese.arreter();
    setVoixActive((v) => !v);
  };

  return (
    <div className="agent-vue" data-etat={etat}>
      <section className="scene" aria-label="Avatar 3D de l'agent">
        <AgentScene etat={etat} energie={synthese.energie} />
        <div className="scene-statut" role="status" aria-live="polite">
          <span className="statut-point" />
          {micro.ecoute && micro.provisoire ? `« ${micro.provisoire} »` : ETATS[etat].label}
        </div>
        {micro.supporte && (
          <button
            className={micro.ecoute ? "micro-geant actif" : "micro-geant"}
            onClick={basculerMicro}
            disabled={enCours}
            aria-label={micro.ecoute ? "Arrêter l'écoute" : "Parler à l'agent"}
            title={micro.ecoute ? "Arrêter l'écoute" : "Parler à l'agent"}
          >
            <IconeMicro />
          </button>
        )}
      </section>

      <section className="conversation" aria-label="Conversation">
        <div className="conversation-entete">
          <h2>Conversation</h2>
          <div className="actions">
            {synthese.supporte && (
              <button className="bouton-discret" onClick={basculerVoix} aria-pressed={voixActive}>
                {voixActive ? "🔊 Voix activée" : "🔇 Voix coupée"}
              </button>
            )}
            {messages.length > 0 && (
              <button
                className="bouton-discret"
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

        <div className="fil">
          {messages.length === 0 && (
            <div className="accueil">
              <p>
                Bonjour ! Je suis ton assistant d'analyse L&amp;D. Pose-moi une question sur l'adoption de Coursera,
                Skillsoft ou Edflex, à l'écrit ou à l'oral.
              </p>
              <div className="exemples">
                {exemples.map((q) => (
                  <button key={q} className="puce" onClick={() => envoyer(q)}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`bulle ${m.role}${m.erreur ? " erreur" : ""}`}>
              {m.role === "assistant" ? <Markdown>{m.contenu}</Markdown> : <p>{m.contenu}</p>}
              {m.role === "assistant" && !m.erreur && synthese.supporte && (
                <button className="relire" onClick={() => synthese.parler(m.contenu)} aria-label="Relire à voix haute">
                  ▶ Écouter
                </button>
              )}
            </div>
          ))}
          {enCours && (
            <div className="bulle assistant attente" aria-label="L'agent réfléchit">
              <span />
              <span />
              <span />
            </div>
          )}
          <div ref={finRef} />
        </div>

        <form
          className="saisie"
          onSubmit={(e) => {
            e.preventDefault();
            envoyer(saisie);
          }}
        >
          <input
            value={micro.ecoute ? micro.provisoire : saisie}
            onChange={(e) => setSaisie(e.target.value)}
            placeholder={micro.ecoute ? "Je t'écoute…" : "Écris ta question…"}
            disabled={enCours || micro.ecoute}
            aria-label="Ta question"
          />
          {micro.supporte && (
            <button
              type="button"
              className={micro.ecoute ? "bouton-icone actif" : "bouton-icone"}
              onClick={basculerMicro}
              disabled={enCours}
              aria-label={micro.ecoute ? "Arrêter l'écoute" : "Dicter la question"}
            >
              <IconeMicro />
            </button>
          )}
          <button type="submit" className="bouton-envoyer" disabled={enCours || !saisie.trim()}>
            Envoyer
          </button>
        </form>
        {!micro.supporte && (
          <p className="note">La dictée vocale n'est pas disponible dans ce navigateur (utilise Chrome ou Edge).</p>
        )}
      </section>
    </div>
  );
}

function IconeMicro() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" strokeLinecap="round" />
    </svg>
  );
}
