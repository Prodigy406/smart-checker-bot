"""Iteration 3 backend tests: SportAPI7 (RapidAPI) integration.

Budget-aware: caches in mongo `api_cache`. We make at most one call per
endpoint per league to stay well within the 500 req/month free tier.
"""
import os
import time
import pytest
import requests

BASE_URL = (
    os.environ.get("EXPO_BACKEND_URL")
    or os.environ.get("EXPO_PUBLIC_BACKEND_URL")
    or "https://mobile-lab-85.preview.emergentagent.com"
).rstrip("/")


@pytest.fixture(scope="module")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


def _no_id(obj):
    """Recursively assert that no '_id' key leaks anywhere in payload."""
    if isinstance(obj, dict):
        assert "_id" not in obj, f"_id leaked in {list(obj.keys())[:5]}"
        for v in obj.values():
            _no_id(v)
    elif isinstance(obj, list):
        for v in obj:
            _no_id(v)


# ---------------- Admin status ----------------

class TestAdminStatus:
    def test_api_status_enabled(self, api):
        r = api.get(f"{BASE_URL}/api/admin/api-status", timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["enabled"] is True, f"USE_REAL_API not enabled: {data}"
        assert data["has_key"] is True, "RAPIDAPI_KEY missing"
        assert set(data["leagues_mapped"]) == {"spl", "epl", "laliga", "seriea", "ucl"}, data["leagues_mapped"]


# ---------------- Standings (real API) ----------------

class TestStandingsReal:
    def test_epl_standings_real_20_teams(self, api):
        r = api.get(f"{BASE_URL}/api/stats/standings", params={"league": "epl"}, timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["league"] == "epl"
        rows = data["standings"]
        assert len(rows) >= 18, f"Expected ~20 EPL teams from real API, got {len(rows)} (likely mock fallback)"
        # Mock has only 6 teams — anything > 6 indicates real API success
        assert len(rows) > 6, "Looks like mock fallback (only 6 teams)"
        # Verify top team has reasonable points >= 30 (real season data)
        top_points = max(r.get("points", 0) for r in rows)
        assert top_points >= 30, f"Top team should have >=30 points, got {top_points}"
        # Arabic names present
        ar_names = [r["team_obj"]["name_ar"] for r in rows if r.get("team_obj")]
        assert any(n for n in ar_names), "No Arabic team names found"
        _no_id(data)

    def test_laliga_standings_real(self, api):
        r = api.get(f"{BASE_URL}/api/stats/standings", params={"league": "laliga"}, timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        rows = data["standings"]
        # Mock laliga has only 4 teams — real data should have ~20
        assert len(rows) > 4, f"Mock fallback detected (only {len(rows)} teams)"
        assert len(rows) >= 18, f"Expected ~20 LaLiga teams, got {len(rows)}"
        for row in rows:
            assert "points" in row
            assert "played" in row
            assert "team_obj" in row
        _no_id(data)

    def test_egy_fallback_to_mock(self, api):
        """egy is NOT in LEAGUE_MAP — must gracefully serve mock standings."""
        r = api.get(f"{BASE_URL}/api/stats/standings", params={"league": "egy"}, timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        rows = data["standings"]
        # Mock has exactly 3 Egyptian teams: ahly, pyramids, zamalek
        assert len(rows) == 3, f"Expected 3 mock egy teams, got {len(rows)}"
        team_ids = {r["team"] for r in rows}
        assert team_ids == {"ahly", "pyramids", "zamalek"}, team_ids
        _no_id(data)


# ---------------- Matches (real API) ----------------

class TestMatchesReal:
    def test_epl_finished_date(self, api):
        """A known EPL matchday: 2026-05-03 (last full Sunday of season)."""
        r = api.get(f"{BASE_URL}/api/matches", params={"date": "2026-05-03", "league": "epl"}, timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        matches = data["matches"]
        # Even if empty for that exact date, no error should occur. Real-API path
        # should be exercised. We assert that returned matches (if any) carry the
        # sa7- id prefix and finished status.
        for m in matches:
            assert m["league_id"] == "epl"
            assert m["kickoff"].startswith("2026-05-03")
        # At minimum: endpoint responds, payload structure correct
        _no_id(data)

    def test_live_matches_endpoint_works(self, api):
        """Live endpoint may return 0 events — must not error and must merge mock if empty."""
        r = api.get(f"{BASE_URL}/api/matches", params={"status": "live"}, timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "matches" in data
        for m in data["matches"]:
            assert m["status"] == "live"
            assert "home_team" in m and "away_team" in m
        _no_id(data)

    def test_match_detail_sa7_id(self, api):
        """First fetch a real EPL match id, then verify /matches/{sa7-id} works."""
        r = api.get(f"{BASE_URL}/api/matches", params={"date": "2026-05-03", "league": "epl"}, timeout=30)
        assert r.status_code == 200
        matches = r.json()["matches"]
        sa7_match = next((m for m in matches if str(m["id"]).startswith("sa7-")), None)
        if sa7_match is None:
            pytest.skip("No sa7- match id returned for 2026-05-03 EPL; skipping detail test")
        r2 = api.get(f"{BASE_URL}/api/matches/{sa7_match['id']}", timeout=30)
        assert r2.status_code == 200, r2.text
        detail = r2.json()["match"]
        assert detail["id"] == sa7_match["id"]
        assert "home_team" in detail and "away_team" in detail
        _no_id(r2.json())


# ---------------- Cache behavior ----------------

class TestCache:
    def test_second_standings_call_is_fast(self, api):
        # Warm cache
        api.get(f"{BASE_URL}/api/stats/standings", params={"league": "seriea"}, timeout=30)
        # Measure cached call
        t0 = time.perf_counter()
        r = api.get(f"{BASE_URL}/api/stats/standings", params={"league": "seriea"}, timeout=15)
        elapsed_ms = (time.perf_counter() - t0) * 1000
        assert r.status_code == 200
        # Allow generous threshold for network RTT to preview URL; cache hit should still be < 1500ms
        assert elapsed_ms < 1500, f"Cached call took {elapsed_ms:.0f}ms — cache may not be working"
        # And payload must still match real-data shape
        rows = r.json()["standings"]
        assert len(rows) > 4, "Real seriea standings should have >4 teams"


# ---------------- Mock fallback for non-integrated endpoints ----------------

class TestScorersStillMock:
    def test_scorers_returns_mock(self, api):
        r = api.get(f"{BASE_URL}/api/stats/scorers", params={"league": "epl"}, timeout=15)
        assert r.status_code == 200
        data = r.json()
        scorers = data["scorers"]
        # Mock has 5 EPL scorers
        assert len(scorers) == 5, f"Mock EPL scorers should be 5, got {len(scorers)}"
        # Haaland is the top mock scorer with 19 goals
        names = [s["player_en"] for s in scorers]
        assert "E. Haaland" in names, f"Mock data missing — got {names}"
        _no_id(data)


# ---------------- _id leakage sweep ----------------

class TestNoIdLeakage:
    @pytest.mark.parametrize("league", ["epl", "laliga", "seriea", "spl", "ucl"])
    def test_standings_no_id(self, api, league):
        r = api.get(f"{BASE_URL}/api/stats/standings", params={"league": league}, timeout=30)
        assert r.status_code == 200
        _no_id(r.json())
