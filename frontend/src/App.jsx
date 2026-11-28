import { useState } from "react";
import AgentView from "./components/AgentView.jsx";
import Dashboard from "./components/Dashboard.jsx";

const ONGLETS = [
  { id: "agent", label: "Agent" },
  { id: "dashboard", label: "Tableau de bord" },
];

export default function App() {
  const [onglet, setOngletEtat] = useState(() =>
    window.location.hash === "#dashboard" ? "dashboard" : "agent"
  );
  const setOnglet = (id) => {
    setOngletEtat(id);
    window.history.replaceState(null, "", `#${id}`);
  };

  return (
    <div className="app">
      <header className="entete">
        <div className="marque">
          <span className="marque-point" aria-hidden="true" />
          L&amp;D Insight Agent
        </div>
        <nav className="onglets" aria-label="Navigation principale">
          {ONGLETS.map((o) => (
            <button
              key={o.id}
              className={onglet === o.id ? "onglet actif" : "onglet"}
              aria-current={onglet === o.id ? "page" : undefined}
              onClick={() => setOnglet(o.id)}
            >
              {o.label}
            </button>
          ))}
        </nav>
        <p className="avertissement">Prototype sur données fictives · recommandations à valider par un humain</p>
      </header>
      <main className="contenu">{onglet === "agent" ? <AgentView /> : <Dashboard />}</main>
    </div>
  );
}
