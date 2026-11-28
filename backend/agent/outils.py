"""Outils LangChain mis à disposition de l'agent."""

from langchain_core.tools import tool

from agent.donnees import plus_faibles, tendance


@tool
def outil_plus_faibles(plateforme: str) -> str:
    """Donne les 3 entités ayant le taux d'activation moyen (en %) le plus faible pour une plateforme (Coursera, Skillsoft ou Edflex), avec leur taux de complétion moyen."""
    return plus_faibles(plateforme).to_string(index=False)


@tool
def outil_tendance(entite: str, plateforme: str) -> str:
    """Donne l'évolution mois par mois du taux d'activation (en %) et des heures de formation pour une entité et une plateforme."""
    return tendance(entite, plateforme).to_string(index=False)


OUTILS = [outil_plus_faibles, outil_tendance]
