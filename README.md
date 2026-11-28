# L&D Insight Agent

Assistant d'analyse de l'adoption des plateformes de formation (Coursera, Skillsoft, Edflex), sur données fictives.

## Architecture

```
backend/
  agent/
    agent.py      # classe LDInsightAgent : creer_agent() et executer()
    outils.py     # outils LangChain appelés par l'agent
    donnees.py    # chargement de l'Excel et calculs
  api/
    main.py       # API FastAPI
    schemas.py    # modèles de requête / réponse
  data/           # fichier Excel source
frontend/         # React + Vite + Three.js (avatar 3D, voix, tableau de bord)
```

> Le dossier de l'API s'appelle `api/` et non `fastapi/` : un dossier nommé `fastapi` masquerait la bibliothèque FastAPI elle-même à l'import.

## Prérequis

- Python 3.11+
- Node.js 20+
- Une clé Gemini dans un fichier `.env` à la racine : `GOOGLE_API_KEY=...` (voir `.env.example`)

## Lancer le backend

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd backend
uvicorn api.main:app --reload --port 8010
```

API sur http://localhost:8010, documentation interactive sur http://localhost:8010/docs.

| Méthode | Route | Rôle |
|---|---|---|
| POST | `/api/agent/chat` | `{question, historique}` → `{reponse}` |
| GET | `/api/agent/exemples` | Questions de démo |
| GET | `/api/dashboard/referentiel` | Entités, plateformes, mois |
| GET | `/api/dashboard/activation` | Taux d'activation moyen par entité et plateforme |
| GET | `/api/dashboard/evolution?plateforme=Coursera` | Évolution mensuelle |

## Lancer le frontend

```powershell
cd frontend
npm install
npm run dev
```

Interface sur http://localhost:5180 (les appels `/api` sont redirigés vers le backend).
Si le backend tourne sur un autre port : `$env:API_URL="http://localhost:8020"; npm run dev`.

La dictée vocale utilise la Web Speech API : elle fonctionne dans Chrome et Edge.
