async function requete(chemin, options = {}) {
  const res = await fetch(chemin, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const corps = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(corps.detail || `Erreur ${res.status}`);
  }
  return corps;
}

export const api = {
  exemples: () => requete("/api/agent/exemples"),
  discuter: (question, historique) =>
    requete("/api/agent/chat", {
      method: "POST",
      body: JSON.stringify({ question, historique }),
    }),
  referentiel: () => requete("/api/dashboard/referentiel"),
  activation: () => requete("/api/dashboard/activation"),
  evolution: (plateforme) =>
    requete(`/api/dashboard/evolution?plateforme=${encodeURIComponent(plateforme)}`),
};
