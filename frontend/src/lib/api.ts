import { API } from "@/src/context/AppContext";

export type Team = {
  id: string;
  name_ar: string;
  name_en: string;
  short: string;
  color: string;
  league: string;
};

export type League = {
  id: string;
  name_ar: string;
  name_en: string;
  country_ar: string;
  country_en: string;
  color: string;
};

export type MatchEvent = {
  minute: number;
  type: "goal" | "yellow" | "red" | "sub";
  team: string;
  player_ar: string;
  player_en: string;
};

export type MatchStats = {
  possession: [number, number];
  shots: [number, number];
  shots_on_target: [number, number];
  corners: [number, number];
  fouls: [number, number];
};

export type Match = {
  id: string;
  league_id: string;
  home: string;
  away: string;
  kickoff: string;
  status: "live" | "upcoming" | "finished";
  minute: number;
  home_score: number;
  away_score: number;
  venue_ar: string;
  venue_en: string;
  events?: MatchEvent[];
  stats?: MatchStats;
  home_team: Team;
  away_team: Team;
  league: League;
};

export type NewsItem = {
  id: string;
  category: "breaking" | "transfer" | "analysis";
  title_ar: string;
  title_en: string;
  summary_ar: string;
  summary_en: string;
  body_ar: string;
  body_en: string;
  image: string;
  published: string;
  source_ar: string;
  source_en: string;
};

export type Scorer = {
  player_ar: string;
  player_en: string;
  team: string;
  goals: number;
  assists: number;
  matches: number;
  team_obj: Team;
};

export type StandingRow = {
  team: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
  team_obj: Team;
};

async function get<T>(path: string): Promise<T> {
  const r = await fetch(`${API}${path}`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json() as Promise<T>;
}

export const api = {
  leagues: () => get<{ leagues: League[] }>("/leagues"),
  matches: (status?: string, league?: string) => {
    const q = new URLSearchParams();
    if (status) q.set("status", status);
    if (league) q.set("league", league);
    const qs = q.toString();
    return get<{ matches: Match[] }>(`/matches${qs ? `?${qs}` : ""}`);
  },
  match: (id: string) => get<{ match: Match }>(`/matches/${id}`),
  news: (category?: string) => {
    const q = category && category !== "all" ? `?category=${category}` : "";
    return get<{ news: NewsItem[] }>(`/news${q}`);
  },
  newsItem: (id: string) => get<{ news: NewsItem }>(`/news/${id}`),
  scorers: (league: string) => get<{ league: string; scorers: Scorer[] }>(`/stats/scorers?league=${league}`),
  standings: (league: string) => get<{ league: string; standings: StandingRow[] }>(`/stats/standings?league=${league}`),
};
