import { startTransition, useEffect, useState } from "react";
import {
  loadContent,
  fetchContent,
  saveContent,
  subscribeContent,
  getLang,
  setLang,
} from "./contentStore";

export const useContent = () => {
  // Instant initial render from localStorage cache (or bundled default)
  const [content, setContent] = useState(loadContent());

  useEffect(() => {
    let mounted = true;

    // Subscribe to local saves first so we pick up any changes immediately
    const unsubscribe = subscribeContent(setContent);

    // Fetch fresh data from MongoDB in the background
    fetchContent()
      .then((serverContent) => {
        if (mounted && serverContent) {
          // saveContent updates cache + triggers setContent via the subscription above
          saveContent(serverContent);
        }
      })
      .catch(() => {
        // Silently fall back to cached/default content on network errors
      });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  return content;
};

export const useLang = () => {
  const [lang, setLangState] = useState(getLang());
  useEffect(() => {
    // En transición, como el router: idioma y dirección cambian en el mismo pintado.
    const handler = () => startTransition(() => setLangState(getLang()));
    window.addEventListener("ddp-lang-change", handler);
    return () => window.removeEventListener("ddp-lang-change", handler);
  }, []);
  return [lang, setLang];
};
