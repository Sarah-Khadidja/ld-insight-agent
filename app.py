import pandas as pd
import streamlit as st
from dotenv import load_dotenv
from langchain_core.tools import tool
from langchain_core.messages import SystemMessage
from langchain_google_genai import ChatGoogleGenerativeAI
from langgraph.graph import StateGraph, MessagesState, START
from langgraph.prebuilt import ToolNode, tools_condition

load_dotenv()

st.set_page_config(page_title="L&D Insight Agent", layout="wide")

ORDRE_MOIS = ["Juin 2026", "Juillet 2026", "Août 2026", "Septembre 2026", "Octobre 2026", "Novembre 2026"]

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


@st.cache_data
def charger_donnees():
    data = pd.read_excel("adoption_plateformes_formation_telecoms.xlsx", sheet_name="Données")
    data.columns = ["entite", "plateforme", "mois", "licences_achetees", "licences_activees", "heures", "completion"]
    data["taux_activation"] = data["licences_activees"] / data["licences_achetees"]
    return data


df = charger_donnees()


def plus_faibles(plateforme, n=3):
    sub = df[df["plateforme"] == plateforme]
    t = sub.groupby("entite").agg(taux_activation=("taux_activation", "mean"), completion=("completion", "mean"))
    t["taux_activation"] = t["taux_activation"] * 100
    return t.sort_values("taux_activation").head(n).round(1).reset_index()


def tendance(entite, plateforme):
    sub = df[(df["entite"] == entite) & (df["plateforme"] == plateforme)].copy()
    sub["mois"] = pd.Categorical(sub["mois"], categories=ORDRE_MOIS, ordered=True)
    sub = sub.sort_values("mois")
    sub["taux_activation"] = (sub["taux_activation"] * 100).round(1)
    return sub[["mois", "taux_activation", "heures"]]


@tool
def outil_plus_faibles(plateforme: str) -> str:
    """Donne les 3 entités ayant le taux d'activation moyen (en %) le plus faible pour une plateforme (Coursera, Skillsoft ou Edflex), avec leur taux de complétion moyen."""
    return plus_faibles(plateforme).to_string(index=False)


@tool
def outil_tendance(entite: str, plateforme: str) -> str:
    """Donne l'évolution mois par mois du taux d'activation (en %) et des heures de formation pour une entité et une plateforme."""
    return tendance(entite, plateforme).to_string(index=False)


@st.cache_resource
def construire_agent():
    outils = [outil_plus_faibles, outil_tendance]
    llm = ChatGoogleGenerativeAI(model="gemini-flash-lite-latest", max_retries=2, timeout=60)
    llm_outils = llm.bind_tools(outils)

    def noeud_modele(state: MessagesState):
        messages = [SystemMessage(content=CONSIGNES)] + state["messages"]
        return {"messages": [llm_outils.invoke(messages)]}

    graphe = StateGraph(MessagesState)
    graphe.add_node("modele", noeud_modele)
    graphe.add_node("tools", ToolNode(outils))
    graphe.add_edge(START, "modele")
    graphe.add_conditional_edges("modele", tools_condition)
    graphe.add_edge("tools", "modele")
    return graphe.compile()


agent = construire_agent()

st.title("L&D Insight Agent")
st.caption("Prototype sur données fictives. Les recommandations doivent être validées par un humain.")

st.sidebar.header("Questions de démo")
for q in EXEMPLES:
    if st.sidebar.button(q):
        st.session_state["question_en_attente"] = q

onglet_dashboard, onglet_agent = st.tabs(["Tableau de bord", "Agent"])

with onglet_dashboard:
    st.subheader("Taux d'activation moyen (%) par entité et plateforme")
    pivot = (df.pivot_table(index="entite", columns="plateforme", values="taux_activation", aggfunc="mean") * 100).round(1)
    st.dataframe(pivot.style.background_gradient(cmap="RdYlGn", axis=None).format("{:.1f}"), use_container_width=True)

    st.subheader("Évolution mensuelle du taux d'activation (%)")
    pf = st.selectbox("Plateforme", sorted(df["plateforme"].unique()))
    evo = df[df["plateforme"] == pf].pivot_table(index="mois", columns="entite", values="taux_activation") * 100
    st.line_chart(evo.reindex(ORDRE_MOIS))

with onglet_agent:
    if "historique" not in st.session_state:
        st.session_state["historique"] = []

    for role, texte in st.session_state["historique"]:
        with st.chat_message(role):
            st.markdown(texte)

    question = st.chat_input("Pose une question à l'agent") or st.session_state.pop("question_en_attente", None)

    if question:
        st.session_state["historique"].append(("user", question))
        with st.chat_message("user"):
            st.markdown(question)
        with st.chat_message("assistant"):
            with st.spinner("Analyse en cours..."):
                try:
                    res = agent.invoke({"messages": st.session_state["historique"]})
                    reponse = res["messages"][-1].text
                except Exception as e:
                    reponse = "Le modèle est indisponible pour le moment (" + type(e).__name__ + "). Réessaie dans un instant."
            st.markdown(reponse)
        st.session_state["historique"].append(("assistant", reponse))