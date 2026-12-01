"""Chargement et calculs sur les données d'adoption des plateformes de formation."""

from functools import lru_cache
from pathlib import Path

import pandas as pd

FICHIER = Path(__file__).resolve().parent.parent / "data" / "adoption_plateformes_formation_telecoms.xlsx"

ORDRE_MOIS = ["Juin 2026", "Juillet 2026", "Août 2026", "Septembre 2026", "Octobre 2026", "Novembre 2026"]


@lru_cache(maxsize=1)
def charger_donnees() -> pd.DataFrame:
    data = pd.read_excel(FICHIER, sheet_name="Données")
    data.columns = ["entite", "plateforme", "mois", "licences_achetees", "licences_activees", "heures", "completion"]
    data["taux_activation"] = data["licences_activees"] / data["licences_achetees"]
    return data


def plus_faibles(plateforme: str, n: int = 3) -> pd.DataFrame:
    df = charger_donnees()
    sub = df[df["plateforme"] == plateforme]
    t = sub.groupby("entite").agg(taux_activation=("taux_activation", "mean"), completion=("completion", "mean"))
    t["taux_activation"] = t["taux_activation"] * 100
    return t.sort_values("taux_activation").head(n).round(1).reset_index()


def tendance(entite: str, plateforme: str) -> pd.DataFrame:
    df = charger_donnees()
    sub = df[(df["entite"] == entite) & (df["plateforme"] == plateforme)].copy()
    sub["mois"] = pd.Categorical(sub["mois"], categories=ORDRE_MOIS, ordered=True)
    sub = sub.sort_values("mois")
    sub["taux_activation"] = (sub["taux_activation"] * 100).round(1)
    return sub[["mois", "taux_activation", "heures"]]


def activation_par_entite() -> list[dict]:
    """Taux d'activation moyen (%) et complétion moyenne (%) par entité et plateforme."""
    df = charger_donnees()
    t = df.groupby(["entite", "plateforme"]).agg(
        taux_activation=("taux_activation", "mean"), completion=("completion", "mean")
    )
    t["taux_activation"] = t["taux_activation"] * 100
    return t.round(1).reset_index().to_dict(orient="records")


def evolution(plateforme: str) -> dict:
    """Taux d'activation (%) mois par mois pour chaque entité, sur une plateforme."""
    df = charger_donnees()
    sub = df[df["plateforme"] == plateforme]
    pivot = (sub.pivot_table(index="mois", columns="entite", values="taux_activation") * 100).reindex(ORDRE_MOIS).round(1)
    return {
        "mois": ORDRE_MOIS,
        "series": [{"entite": e, "valeurs": pivot[e].tolist()} for e in sorted(pivot.columns)],
    }


def referentiel() -> dict:
    df = charger_donnees()
    return {
        "entites": sorted(df["entite"].unique().tolist()),
        "plateformes": sorted(df["plateforme"].unique().tolist()),
        "mois": ORDRE_MOIS,
    }
