"""API FastAPI du L&D Insight Agent.

Lancement (depuis le dossier backend) :
    uvicorn api.main:app --reload --port 8010
"""

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from agent import LDInsightAgent, donnees
from agent.agent import EXEMPLES
from api.schemas import QuestionAgent, ReponseAgent

app = FastAPI(title="L&D Insight Agent API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5180", "http://127.0.0.1:5180"],
    allow_methods=["*"],
    allow_headers=["*"],
)

agent = LDInsightAgent()
agent.creer_agent()


@app.get("/api/sante")
def sante():
    return {"statut": "ok"}


@app.get("/api/agent/exemples")
def exemples():
    return {"exemples": EXEMPLES}


@app.post("/api/agent/chat", response_model=ReponseAgent)
def discuter(requete: QuestionAgent):
    try:
        reponse = agent.executer(requete.question, [m.model_dump() for m in requete.historique])
    except Exception as e:
        raise HTTPException(
            status_code=503,
            detail=f"Le modèle est indisponible pour le moment ({type(e).__name__}). Réessaie dans un instant.",
        )
    return ReponseAgent(reponse=reponse)


@app.get("/api/dashboard/referentiel")
def referentiel():
    return donnees.referentiel()


@app.get("/api/dashboard/activation")
def activation():
    return {"valeurs": donnees.activation_par_entite()}


@app.get("/api/dashboard/evolution")
def evolution(plateforme: str = Query(...)):
    if plateforme not in donnees.referentiel()["plateformes"]:
        raise HTTPException(status_code=404, detail=f"Plateforme inconnue : {plateforme}")
    return donnees.evolution(plateforme)
