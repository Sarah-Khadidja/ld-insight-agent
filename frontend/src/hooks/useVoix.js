import { useCallback, useEffect, useRef, useState } from "react";

const Reconnaissance =
  typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

/** Dictée vocale (Web Speech API). Appelle onResultat avec la phrase finale. */
export function useReconnaissance(onResultat) {
  const [ecoute, setEcoute] = useState(false);
  const [provisoire, setProvisoire] = useState("");
  const recRef = useRef(null);
  const rappel = useRef(onResultat);
  rappel.current = onResultat;

  const demarrer = useCallback(() => {
    if (!Reconnaissance || recRef.current) return;
    const rec = new Reconnaissance();
    rec.lang = "fr-FR";
    rec.interimResults = true;
    rec.continuous = false;
    let final = "";

    rec.onresult = (e) => {
      let texte = "";
      for (const r of e.results) texte += r[0].transcript;
      setProvisoire(texte);
      if (e.results[e.results.length - 1].isFinal) final = texte;
    };
    rec.onend = () => {
      recRef.current = null;
      setEcoute(false);
      setProvisoire("");
      if (final.trim()) rappel.current(final.trim());
    };
    rec.onerror = () => rec.stop();

    recRef.current = rec;
    setEcoute(true);
    rec.start();
  }, []);

  const arreter = useCallback(() => recRef.current?.stop(), []);

  useEffect(() => () => recRef.current?.abort(), []);

  return { supporte: !!Reconnaissance, ecoute, provisoire, demarrer, arreter };
}

function nettoyerMarkdown(texte) {
  return texte
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[*_#>`~|]/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^\s*[-•]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Synthèse vocale. `energie` est une ref (0..1) qui monte à chaque mot prononcé :
 * l'avatar 3D s'en sert pour pulser au rythme de la voix.
 */
export function useSynthese() {
  const supporte = typeof window !== "undefined" && "speechSynthesis" in window;
  const [parle, setParle] = useState(false);
  const energie = useRef(0);
  const session = useRef(0);

  const arreter = useCallback(() => {
    if (!supporte) return;
    session.current += 1;
    window.speechSynthesis.cancel();
    setParle(false);
  }, [supporte]);

  const parler = useCallback(
    (texte) => {
      if (!supporte) return;
      arreter();
      const id = session.current;
      // Chrome coupe les longues lectures : on découpe en phrases.
      const phrases = nettoyerMarkdown(texte).match(/[^.!?:;]+[.!?:;]*/g) || [];
      const voix = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("fr"));

      phrases.forEach((phrase, i) => {
        const u = new SpeechSynthesisUtterance(phrase.trim());
        u.lang = "fr-FR";
        if (voix) u.voice = voix;
        u.rate = 1.03;
        u.onstart = () => id === session.current && setParle(true);
        u.onboundary = () => (energie.current = 1);
        if (i === phrases.length - 1) {
          u.onend = u.onerror = () => id === session.current && setParle(false);
        }
        window.speechSynthesis.speak(u);
      });
    },
    [supporte, arreter]
  );

  useEffect(() => {
    if (supporte) window.speechSynthesis.getVoices();
    return () => supporte && window.speechSynthesis.cancel();
  }, [supporte]);

  return { supporte, parle, parler, arreter, energie };
}
