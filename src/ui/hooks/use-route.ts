import { useEffect, useState } from "react";
import { type Route, parseRoute } from "../router.js";

/** 現在の location.hash を Route として返し、hash が変わるたびに描き直す */
export const useRoute = (): Route => {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  useEffect(() => {
    const handleHashChange = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);
  return route;
};
