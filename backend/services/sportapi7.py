"""SportAPI7 client (RapidAPI) with MongoDB-backed cache.

Budget-aware: the free plan allows only 500 req/month. We cache aggressively
in MongoDB (TTL collection-based). All fetches go through `cached_get`.
On any HTTP/parse failure we return None so callers can fall back to mock.
"""
from __future__ import annotations
import os
import json
from typing import Any, Optional, Dict, List
from datetime import datetime, timezone, timedelta
import requests
import logging

log = logging.getLogger("sportapi7")

API_KEY = os.environ.get("RAPIDAPI_KEY", "")
API_HOST = os.environ.get("SPORTAPI7_HOST", "sportapi7.p.rapidapi.com")
BASE = f"https://{API_HOST}/api/v1"

# League mapping (our id -> sport-api7 unique tournament id + current season id)
LEAGUE_MAP: Dict[str, Dict[str, int]] = {
    "spl":    {"tournament": 955, "season": 80443, "category": 36},   # Saudi Pro League
    "epl":    {"tournament": 17,  "season": 76986, "category": 1},    # Premier League
    "laliga": {"tournament": 8,   "season": 77559, "category": 32},   # LaLiga
    "seriea": {"tournament": 23,  "season": 95836, "category": 31},   # Serie A
    "ucl":    {"tournament": 7,   "season": 96518, "category": 1465}, # UCL
    "wc":     {"tournament": 16,  "season": 58210, "category": 1468}, # FIFA World Cup 2026
}


def _headers() -> Dict[str, str]:
    return {"x-rapidapi-key": API_KEY, "x-rapidapi-host": API_HOST}


def is_enabled() -> bool:
    return bool(API_KEY) and os.environ.get("USE_REAL_API", "false").lower() == "true"


async def cached_get(db, path: str, ttl_seconds: int) -> Optional[dict]:
    """Get from /api/v1{path}. Cache result in mongo `api_cache` for ttl_seconds."""
    key = path
    now = datetime.now(timezone.utc)
    doc = await db.api_cache.find_one({"_id": key})
    if doc:
        expires_at = doc.get("expires_at")
        # Mongo returns naive datetimes — coerce to UTC for safe compare
        if expires_at is not None and expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at and expires_at > now:
            return doc.get("data")
    # Fetch
    try:
        r = requests.get(f"{BASE}{path}", headers=_headers(), timeout=10)
        if r.status_code != 200:
            log.warning("sportapi7 %s -> %s", path, r.status_code)
            return None
        data = r.json()
        await db.api_cache.update_one(
            {"_id": key},
            {"$set": {"data": data, "expires_at": now + timedelta(seconds=ttl_seconds), "fetched_at": now}},
            upsert=True,
        )
        return data
    except Exception as e:
        log.warning("sportapi7 fetch error %s: %s", path, e)
        return None


# ---------------- Mappers (SportAPI7 -> Our schema) ----------------

def _map_status(status_type: Optional[str], status_desc: Optional[str]) -> str:
    if not status_type:
        return "upcoming"
    s = status_type.lower()
    if s in ("inprogress", "live"):
        return "live"
    if s in ("finished", "ended", "postponed", "canceled"):
        return "finished"
    return "upcoming"


def _team_to_our(t: Dict[str, Any]) -> Dict[str, Any]:
    ft = t.get("fieldTranslations", {}).get("nameTranslation", {})
    return {
        "id": str(t.get("id")),
        "name_ar": ft.get("ar") or t.get("shortName") or t.get("name"),
        "name_en": t.get("name"),
        "short": t.get("nameCode") or (t.get("shortName") or "")[:3].upper(),
        "color": (t.get("teamColors") or {}).get("primary") or "#1E293B",
        "league": "",
    }


def _league_to_our(unique_t: Dict[str, Any], our_id: str) -> Dict[str, Any]:
    ft = unique_t.get("fieldTranslations", {}).get("nameTranslation", {})
    cat = unique_t.get("category") or {}
    cft = cat.get("fieldTranslations", {}).get("nameTranslation", {})
    return {
        "id": our_id,
        "name_ar": ft.get("ar") or unique_t.get("name"),
        "name_en": unique_t.get("name"),
        "country_ar": cft.get("ar") or cat.get("name"),
        "country_en": cat.get("name"),
        "color": unique_t.get("primaryColorHex") or "#1E293B",
    }


def _event_to_our(ev: Dict[str, Any], our_league_id: str) -> Dict[str, Any]:
    home = _team_to_our(ev.get("homeTeam") or {})
    away = _team_to_our(ev.get("awayTeam") or {})
    status = ev.get("status") or {}
    status_str = _map_status(status.get("type"), status.get("description"))
    start_ts = ev.get("startTimestamp") or 0
    kickoff = datetime.fromtimestamp(start_ts, tz=timezone.utc).isoformat() if start_ts else datetime.now(timezone.utc).isoformat()

    home_score = (ev.get("homeScore") or {}).get("current", 0) or 0
    away_score = (ev.get("awayScore") or {}).get("current", 0) or 0

    # Calc minute for live
    minute = 0
    if status_str == "live":
        # SofaScore: current.period of time elapsed = "time" object isn't always present
        time_obj = ev.get("time") or {}
        played = time_obj.get("played") or 0
        minute = int(played / 60) if played else 0

    home["league"] = our_league_id
    away["league"] = our_league_id

    unique_t = ev.get("uniqueTournament") or ev.get("tournament", {}).get("uniqueTournament") or {}
    league_obj = _league_to_our(unique_t, our_league_id)

    return {
        "id": f"sa7-{ev.get('id')}",
        "league_id": our_league_id,
        "home": home["id"],
        "away": away["id"],
        "home_team": home,
        "away_team": away,
        "league": league_obj,
        "kickoff": kickoff,
        "status": status_str,
        "minute": minute,
        "home_score": int(home_score),
        "away_score": int(away_score),
        "venue_ar": (ev.get("venue") or {}).get("name", ""),
        "venue_en": (ev.get("venue") or {}).get("name", ""),
    }


def _tournament_id_to_our(unique_t_id: int) -> Optional[str]:
    for our_id, m in LEAGUE_MAP.items():
        if m["tournament"] == unique_t_id:
            return our_id
    return None


# ---------------- Higher-level fetchers ----------------

async def fetch_live_matches(db) -> Optional[List[Dict[str, Any]]]:
    """Fetch all live football events, filter to leagues we track."""
    data = await cached_get(db, "/sport/football/events/live", ttl_seconds=60)
    if not data:
        return None
    out: List[Dict[str, Any]] = []
    for ev in data.get("events", []):
        ut = (ev.get("tournament") or {}).get("uniqueTournament") or ev.get("uniqueTournament") or {}
        our_id = _tournament_id_to_our(ut.get("id"))
        if our_id:
            out.append(_event_to_our(ev, our_id))
    return out


async def fetch_scheduled_for_league(db, our_league_id: str, date_str: str) -> Optional[List[Dict[str, Any]]]:
    """Fetch scheduled events for a category on a date. date_str=YYYY-MM-DD."""
    m = LEAGUE_MAP.get(our_league_id)
    if not m:
        return None
    data = await cached_get(db, f"/category/{m['category']}/scheduled-events/{date_str}", ttl_seconds=3600 * 2)
    if not data:
        return None
    out: List[Dict[str, Any]] = []
    for ev in data.get("events", []):
        ut = (ev.get("tournament") or {}).get("uniqueTournament") or ev.get("uniqueTournament") or {}
        if ut.get("id") == m["tournament"]:
            out.append(_event_to_our(ev, our_league_id))
    return out


async def fetch_standings(db, our_league_id: str) -> Optional[List[Dict[str, Any]]]:
    m = LEAGUE_MAP.get(our_league_id)
    if not m:
        return None
    data = await cached_get(db, f"/unique-tournament/{m['tournament']}/season/{m['season']}/standings/total", ttl_seconds=3600 * 12)
    if not data:
        return None
    standings = data.get("standings", [])
    if not standings:
        return None

    out = []
    # Flatten all groups (cup formats) or just league rows
    for group in standings:
        group_name = group.get("name") or ""
        is_group = (group.get("tournament") or {}).get("groupName") or "Group" in group_name
        rows = group.get("rows", [])
        for r in rows:
            t = r.get("team") or {}
            team_our = _team_to_our(t)
            team_our["league"] = our_league_id
            out.append({
                "team": team_our["id"],
                "played": r.get("matches", 0),
                "won": r.get("wins", 0),
                "drawn": r.get("draws", 0),
                "lost": r.get("losses", 0),
                "gf": r.get("scoresFor", 0),
                "ga": r.get("scoresAgainst", 0),
                "points": r.get("points", 0),
                "group": group_name if is_group else None,
                "team_obj": team_our,
            })
    return out


async def fetch_event_detail(db, sa7_event_id: int) -> Optional[Dict[str, Any]]:
    data = await cached_get(db, f"/event/{sa7_event_id}", ttl_seconds=120)
    if not data:
        return None
    ev = data.get("event") or {}
    ut = (ev.get("tournament") or {}).get("uniqueTournament") or ev.get("uniqueTournament") or {}
    our_id = _tournament_id_to_our(ut.get("id")) or "epl"
    return _event_to_our(ev, our_id)
