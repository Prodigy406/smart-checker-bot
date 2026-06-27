"""Backend API tests for Al-Safara football app."""
import os
import pytest
import requests

BASE_URL = (
    os.environ.get("EXPO_BACKEND_URL")
    or os.environ.get("EXPO_PUBLIC_BACKEND_URL")
    or "https://mobile-lab-85.preview.emergentagent.com"
).rstrip("/")


@pytest.fixture(scope="session")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


def _no_mongo_id(obj):
    """Recursively assert no '_id' key appears anywhere."""
    if isinstance(obj, dict):
        assert "_id" not in obj, f"_id leaked in dict: {list(obj.keys())}"
        for v in obj.values():
            _no_mongo_id(v)
    elif isinstance(obj, list):
        for v in obj:
            _no_mongo_id(v)


# -------- Health --------
class TestHealth:
    def test_root(self, api):
        r = api.get(f"{BASE_URL}/api/")
        assert r.status_code == 200
        data = r.json()
        assert data.get("status") == "ok"


# -------- Leagues --------
class TestLeagues:
    def test_get_leagues(self, api):
        r = api.get(f"{BASE_URL}/api/leagues")
        assert r.status_code == 200
        data = r.json()
        leagues = data["leagues"]
        assert len(leagues) == 6
        ids = {lg["id"] for lg in leagues}
        assert {"spl", "epl", "laliga", "ucl", "seriea", "egy"} == ids
        for lg in leagues:
            assert "name_ar" in lg and "name_en" in lg and "color" in lg
        _no_mongo_id(data)


# -------- Matches --------
class TestMatches:
    def test_all_matches_expanded(self, api):
        r = api.get(f"{BASE_URL}/api/matches")
        assert r.status_code == 200
        data = r.json()
        matches = data["matches"]
        assert len(matches) >= 13
        for m in matches:
            assert isinstance(m.get("home_team"), dict), f"home_team missing in {m['id']}"
            assert isinstance(m.get("away_team"), dict)
            assert isinstance(m.get("league"), dict)
            assert m["home_team"].get("name_ar") and m["home_team"].get("name_en")
            assert m["league"].get("id") == m["league_id"]
        _no_mongo_id(data)

    def test_filter_live(self, api):
        r = api.get(f"{BASE_URL}/api/matches", params={"status": "live"})
        assert r.status_code == 200
        ms = r.json()["matches"]
        assert len(ms) >= 1
        for m in ms:
            assert m["status"] == "live"

    def test_filter_upcoming(self, api):
        r = api.get(f"{BASE_URL}/api/matches", params={"status": "upcoming"})
        assert r.status_code == 200
        ms = r.json()["matches"]
        assert len(ms) >= 1
        for m in ms:
            assert m["status"] == "upcoming"

    def test_filter_finished(self, api):
        r = api.get(f"{BASE_URL}/api/matches", params={"status": "finished"})
        assert r.status_code == 200
        ms = r.json()["matches"]
        assert len(ms) >= 1
        for m in ms:
            assert m["status"] == "finished"

    def test_match_detail_live_m1(self, api):
        r = api.get(f"{BASE_URL}/api/matches/m1")
        assert r.status_code == 200
        m = r.json()["match"]
        assert m["id"] == "m1"
        assert m["status"] == "live"
        assert isinstance(m.get("events"), list) and len(m["events"]) >= 1
        assert isinstance(m.get("stats"), dict)
        assert "possession" in m["stats"]
        assert isinstance(m["home_team"], dict)
        assert isinstance(m["league"], dict)

    def test_match_detail_404(self, api):
        r = api.get(f"{BASE_URL}/api/matches/does-not-exist")
        assert r.status_code == 404


# -------- News --------
class TestNews:
    def test_get_news(self, api):
        r = api.get(f"{BASE_URL}/api/news")
        assert r.status_code == 200
        items = r.json()["news"]
        assert len(items) == 6
        for n in items:
            assert n.get("title_ar") and n.get("title_en")

    def test_news_category_breaking(self, api):
        r = api.get(f"{BASE_URL}/api/news", params={"category": "breaking"})
        assert r.status_code == 200
        items = r.json()["news"]
        assert len(items) >= 1
        for n in items:
            assert n["category"] == "breaking"

    def test_news_detail(self, api):
        r = api.get(f"{BASE_URL}/api/news/n1")
        assert r.status_code == 200
        n = r.json()["news"]
        assert n["id"] == "n1"
        assert n.get("body_ar") and n.get("body_en")

    def test_news_detail_404(self, api):
        r = api.get(f"{BASE_URL}/api/news/zzz")
        assert r.status_code == 404


# -------- Stats --------
class TestStats:
    def test_scorers_epl(self, api):
        r = api.get(f"{BASE_URL}/api/stats/scorers", params={"league": "epl"})
        assert r.status_code == 200
        data = r.json()
        assert data["league"] == "epl"
        scorers = data["scorers"]
        assert len(scorers) >= 1
        for s in scorers:
            assert isinstance(s.get("team_obj"), dict)
            assert s["team_obj"].get("id") == s["team"]
            assert isinstance(s.get("goals"), int)

    def test_standings_epl_sorted(self, api):
        r = api.get(f"{BASE_URL}/api/stats/standings", params={"league": "epl"})
        assert r.status_code == 200
        data = r.json()
        rows = data["standings"]
        assert len(rows) >= 1
        # Sorted descending by points
        pts = [r0["points"] for r0 in rows]
        assert pts == sorted(pts, reverse=True), f"standings not sorted desc: {pts}"
        for row in rows:
            assert isinstance(row.get("team_obj"), dict)
            assert row["team_obj"].get("id") == row["team"]


# -------- Favorites --------
class TestFavorites:
    DEVICE = "TEST_device_pytest_123"

    def test_get_unknown_device_returns_empty(self, api):
        r = api.get(f"{BASE_URL}/api/favorites/TEST_unknown_dev_xyz")
        assert r.status_code == 200
        d = r.json()
        assert d["teams"] == [] and d["leagues"] == []

    def test_upsert_and_persist(self, api):
        payload = {
            "device_id": self.DEVICE,
            "teams": ["alhilal", "liverpool"],
            "leagues": ["epl", "spl"],
        }
        r = api.post(f"{BASE_URL}/api/favorites", json=payload)
        assert r.status_code == 200
        assert r.json().get("ok") is True

        # GET to verify persistence
        r2 = api.get(f"{BASE_URL}/api/favorites/{self.DEVICE}")
        assert r2.status_code == 200
        d = r2.json()
        assert set(d["teams"]) == {"alhilal", "liverpool"}
        assert set(d["leagues"]) == {"epl", "spl"}
        assert "_id" not in d  # mongo id must not leak

    def test_upsert_overwrites(self, api):
        payload = {"device_id": self.DEVICE, "teams": ["arsenal"], "leagues": []}
        r = api.post(f"{BASE_URL}/api/favorites", json=payload)
        assert r.status_code == 200
        r2 = api.get(f"{BASE_URL}/api/favorites/{self.DEVICE}")
        d = r2.json()
        assert d["teams"] == ["arsenal"]
        assert d["leagues"] == []
