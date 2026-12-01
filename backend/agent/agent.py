"""L&D Insight Agent : agent LangGraph qui analyse l'adoption des plateformes de formation."""

from dotenv import find_dotenv, load_dotenv
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage
from langchain_google_genai import ChatGoogleGenerativeAI
from langgraph.graph import START, MessagesState, StateGraph
from langgraph.prebuilt import ToolNode, tools_condition

from agent.outils import OUTILS

load_dotenv(find_dotenv(usecwd=True))

CONSIGNES = """Tu es L&D Insight Agent, assistant d'analyse pour la Direction Learning & Development d'un grand groupe de télécoms.
Tu analyses l'adoption des plateformes Coursera, Skillsoft et Edflex à partir de données fictives (juin à novembre 2026).
Taux d'activation = licences activées / licences achetées.
Pour chaque question : utilise les outils pour obtenir les chiffres, compare, interprète en croisant activation et complétion (problème d'adoption ou de contenu), puis propose 2 à 3 actions priorisées.
N'invente jamais un chiffre. Précise que les données sont fictives et que les recommandations doivent être validées par un humain.
Réponds en français, de façon claire et concise."""

EXEMPLES = [
    "Quelles entités sous-utilisent Coursera ?",
    "Pourquoi Orange Afrique est-elle en retard sur Coursera alors que sa complétion est excellente ?",
    "Rédige un plan d'action sur 30 jours pour Orange Business sur Edflex.",
]


class LDInsightAgent:
    """Encapsule la construction et l'exécution de l'agent."""

    def __init__(self, modele: str = "gemini-flash-lite-latest", timeout: int = 60, max_retries: int = 2):
        self.modele = modele
        self.timeout = timeout
        self.max_retries = max_retries
        self.graphe = None

    def creer_agent(self):
        """Construit le graphe LangGraph (modèle + outils) et le garde en mémoire."""
        llm = ChatGoogleGenerativeAI(model=self.modele, max_retries=self.max_retries, timeout=self.timeout)
        llm_outils = llm.bind_tools(OUTILS)

        def noeud_modele(state: MessagesState):
            messages = [SystemMessage(content=CONSIGNES)] + state["messages"]
            return {"messages": [llm_outils.invoke(messages)]}

        graphe = StateGraph(MessagesState)
        graphe.add_node("modele", noeud_modele)
        graphe.add_node("tools", ToolNode(OUTILS))
        graphe.add_edge(START, "modele")
        graphe.add_conditional_edges("modele", tools_condition)
        graphe.add_edge("tools", "modele")
        self.graphe = graphe.compile()
        return self.graphe

    def executer(self, question: str, historique: list[dict] | None = None) -> str:
        """Exécute l'agent sur une question et renvoie la réponse texte.

        historique : messages précédents, au format [{"role": "user" | "assistant", "contenu": "..."}].
        """
        if self.graphe is None:
            self.creer_agent()

        messages = []
        for m in historique or []:
            classe = HumanMessage if m["role"] == "user" else AIMessage
            messages.append(classe(content=m["contenu"]))
        messages.append(HumanMessage(content=question))

        resultat = self.graphe.invoke({"messages": messages})
        return resultat["messages"][-1].text
