from typing import Literal

from pydantic import BaseModel, Field


class Message(BaseModel):
    role: Literal["user", "assistant"]
    contenu: str


class QuestionAgent(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    historique: list[Message] = []


class ReponseAgent(BaseModel):
    reponse: str
