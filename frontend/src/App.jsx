import { useEffect, useState } from "react";
import AgentView from "./components/AgentView.jsx";
import Dashboard from "./components/Dashboard.jsx";

const VUES = [
  { id: "agent", label: "Agent" },
  { id: "dashboard", label: "Tableau de bord" },
];

const vueDepuisHash = () => (window.location.hash === "#dashboard" ? "dashboard" : "agent");

export default function App() {
  const [vue, setVue] = useState(vueDepuisHash);
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute("data-bs-theme") || "light");

  useEffect(() => {
    const surHash = () => setVue(vueDepuisHash());
    window.addEventListener("hashchange", surHash);
    return () => window.removeEventListener("hashchange", surHash);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-bs-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  return (
    <div className="app">
      <header>
        <nav className="navbar lg:navbar-expand" aria-label="Navigation principale">
          <div className="container-fluid">
            <div className="navbar-brand me-auto lg:me-xlarge">
              <p className="title mb-none">L&amp;D Insight Agent</p>
            </div>
            <button
              type="button"
              className={menuOuvert ? "navbar-toggler" : "navbar-toggler collapsed"}
              aria-controls="menu-principal"
              aria-expanded={menuOuvert}
              aria-label="Afficher ou masquer le menu"
              onClick={() => setMenuOuvert((o) => !o)}
            >
              <span className="navbar-toggler-icon"></span>
            </button>
            <div id="menu-principal" className={menuOuvert ? "navbar-collapse collapse show" : "navbar-collapse collapse"}>
              <ul className="navbar-nav lg:me-auto">
                {VUES.map((v) => (
                  <li key={v.id} className="nav-item">
                    <a
                      className={vue === v.id ? "nav-link active text-nowrap" : "nav-link text-nowrap"}
                      href={`#${v.id}`}
                      aria-current={vue === v.id ? "page" : undefined}
                      onClick={() => setMenuOuvert(false)}
                    >
                      {v.label}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="d-flex align-items-center gap-medium pb-medium lg:pb-none lg:ms-auto">
                <p className="d-none xl:d-block mb-none fs-bs text-muted avertissement">
                  Prototype sur données fictives. Les recommandations sont à valider par un humain.
                </p>
                <button type="button" className="btn btn-minimal btn-small" onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}>
                  {theme === "dark" ? "Passer en mode clair" : "Passer en mode sombre"}
                </button>
              </div>
            </div>
          </div>
        </nav>
      </header>
      <main className="contenu">{vue === "agent" ? <AgentView /> : <Dashboard />}</main>
    </div>
  );
}
