import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API } from "@/src/context/AppContext";

const DEVICE_KEY = "@device_id";

function uuid(): string {
  // Simple RFC4122-ish v4
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

type FavoritesCtx = {
  deviceId: string | null;
  teams: string[];
  leagues: string[];
  toggleTeam: (id: string) => void;
  toggleLeague: (id: string) => void;
  isTeamFav: (id: string) => boolean;
  isLeagueFav: (id: string) => boolean;
  hasFavorites: boolean;
};

const Ctx = createContext<FavoritesCtx | null>(null);

export const FavoritesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [teams, setTeams] = useState<string[]>([]);
  const [leagues, setLeagues] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  // Init device id
  useEffect(() => {
    (async () => {
      try {
        let id = await AsyncStorage.getItem(DEVICE_KEY);
        if (!id) {
          id = uuid();
          await AsyncStorage.setItem(DEVICE_KEY, id);
        }
        setDeviceId(id);
      } catch {
        setDeviceId(uuid());
      }
    })();
  }, []);

  // Fetch favorites on deviceId ready
  useEffect(() => {
    if (!deviceId) return;
    (async () => {
      try {
        const r = await fetch(`${API}/favorites/${deviceId}`);
        const j = await r.json();
        setTeams(j.teams || []);
        setLeagues(j.leagues || []);
      } catch {}
      setReady(true);
    })();
  }, [deviceId]);

  // Persist on change
  useEffect(() => {
    if (!ready || !deviceId) return;
    fetch(`${API}/favorites`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ device_id: deviceId, teams, leagues }),
    }).catch(() => {});
  }, [teams, leagues, deviceId, ready]);

  const toggleTeam = useCallback((id: string) => {
    setTeams((prev) => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }, []);
  const toggleLeague = useCallback((id: string) => {
    setLeagues((prev) => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }, []);
  const isTeamFav = useCallback((id: string) => teams.includes(id), [teams]);
  const isLeagueFav = useCallback((id: string) => leagues.includes(id), [leagues]);

  const value = useMemo<FavoritesCtx>(() => ({
    deviceId, teams, leagues, toggleTeam, toggleLeague, isTeamFav, isLeagueFav,
    hasFavorites: teams.length + leagues.length > 0,
  }), [deviceId, teams, leagues, toggleTeam, toggleLeague, isTeamFav, isLeagueFav]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export const useFavorites = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useFavorites must be used inside FavoritesProvider");
  return ctx;
};
