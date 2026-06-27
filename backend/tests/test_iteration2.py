"""Iteration 2 tests: advanced match filters, teams endpoint, player/team compare."""
import os
import pytest
import requests

BASE_URL = (
    os.environ.get("EXPO_PUBLIC_BACKEND_URL")
    or os.environ.get("EXPO_BACKEND_URL")
    or "https://mobile-lab-85.preview.emergentagent.com"
).rstrip("/")


@pytest.fixture(scope="session")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


def _no_mongo_id(obj):
    if isinstance(obj, dict):
        assert "_id" not in obj, f"_id leaked: {list(obj.keys())}"
        for v in obj.values():
            _no_mongo_id(v)
    elif isinstance(obj, list):
        for v in obj:
            _no_mongo_id(v)


# -------- Matches advanced filters --------
class TestMatchFiltersByDate:
    def _all_matches(self, api):
        r = api.get(f"{BASE_URL}/api/matches")
        assert r.status_code == 200
        return r.json()["matches"]

    def test_filter_by_date_known_day(self, api):
        """Pick a date that has at least one match and confirm filter returns only that day."""
        all_ms = self._all_matches(api)
        assert all_ms, "No matches returned"
        # Pick the date of the first match
        target_date = all_ms[0]["kickoff"][:10]
        r = api.get(f"{BASE_URL}/api/matches", params={"date": target_date})
        assert r.status_code == 200
        filtered = r.json()["matches"]
        assert len(filtered) >= 1
        for m in filtered:
            assert m["kickoff"][:10] == target_date

    def test_filter_by_invalid_date_returns_empty(self, api):
        r = api.get(f"{BASE_URL}/api/matches", params={"date": "1999-01-01"})
        assert r.status_code == 200
        assert r.json()["matches"] == []

    def test_filter_status_and_date_combined(self, api):
        all_ms = self._all_matches(api)
        live = [m for m in all_ms if m["status"] == "live"]
        assert live, "Expected at least one live match in mock data"
        target_date = live[0]["kickoff"][:10]
        r = api.get(
            f"{BASE_URL}/api/matches",
            params={"status": "live", "date": target_date},
        )
        assert r.status_code == 200
        filtered = r.json()["matches"]
        assert len(filtered) >= 1
        for m in filtered:
            assert m["status"] == "live"
            assert m["kickoff"][:10] == target_date

    def test_combined_no_match(self, api):
        # finished + future date => empty
        r = api.get(
            f"{BASE_URL}/api/matches",
            params={"status": "finished", "date": "2099-12-31"},
        )
        assert r.status_code == 200
        assert r.json()["matches"] == []


# -------- Teams --------
class TestTeams:
    def test_get_all_teams(self, api):
        r = api.get(f"{BASE_URL}/api/teams")
        assert r.status_code == 200
        data = r.json()
        teams = data["teams"]
        assert isinstance(teams, list)
        assert len(teams) == 23, f"Expected 23 teams, got {len(teams)}"
        # Schema check
        required = {"id", "name_ar", "name_en", "short", "color", "league"}
        for t in teams:
            assert required.issubset(t.keys()), f"Missing keys in team {t}"
        # No mongo leak
        _no_mongo_id(data)


# -------- Compare Players --------
class TestComparePlayers:
    def test_compare_default_indices_epl(self, api):
        r = api.get(f"{BASE_URL}/api/compare/players", params={"league": "epl"})
        assert r.status_code == 200
        data = r.json()
        assert data["league"] == "epl"
        a, b = data["player_a"], data["player_b"]
        assert isinstance(a, dict) and isinstance(b, dict)
        assert a.get("player_en") and b.get("player_en")
        assert a["player_en"] != b["player_en"], "player_a and player_b must differ by default"
        # team_obj expanded
        assert isinstance(a.get("team_obj"), dict)
        assert a["team_obj"]["id"] == a["team"]
        # Metrics array
        metrics = data["metrics"]
        assert isinstance(metrics, list) and len(metrics) == 4
        keys = {m["key"] for m in metrics}
        assert keys == {"goals", "assists", "matches", "gpm"}
        for m in metrics:
            assert "label_ar" in m and "label_en" in m
            assert "a" in m and "b" in m
        # gpm should be a / matches
        gpm = next(m for m in metrics if m["key"] == "gpm")
        goals = next(m for m in metrics if m["key"] == "goals")
        matches = next(m for m in metrics if m["key"] == "matches")
        assert gpm["a"] == round(goals["a"] / max(matches["a"], 1), 2)
        assert gpm["b"] == round(goals["b"] / max(matches["b"], 1), 2)
        _no_mongo_id(data)

    def test_compare_same_index_auto_bumps(self, api):
        r = api.get(
            f"{BASE_URL}/api/compare/players",
            params={"league": "epl", "p1": 0, "p2": 0},
        )
        assert r.status_code == 200
        data = r.json()
        assert data["player_a"]["player_en"] != data["player_b"]["player_en"], (
            "When p1==p2 server should auto-bump p2"
        )

    def test_compare_invalid_league_404(self, api):
        r = api.get(
            f"{BASE_URL}/api/compare/players",
            params={"league": "ucl"},  # ucl has no scorers list (empty)
        )
        assert r.status_code == 404

    def test_compare_invalid_league_unknown_id(self, api):
        r = api.get(
            f"{BASE_URL}/api/compare/players",
            params={"league": "doesnotexist"},
        )
        assert r.status_code == 404

    def test_compare_out_of_range_clamps(self, api):
        # 99 should clamp to last index
        r = api.get(
            f"{BASE_URL}/api/compare/players",
            params={"league": "epl", "p1": 99, "p2": 0},
        )
        assert r.status_code == 200
        data = r.json()
        assert data["player_a"]["player_en"] != data["player_b"]["player_en"]


# -------- Compare Teams --------
class TestCompareTeams:
    def test_compare_default_indices_epl(self, api):
        r = api.get(f"{BASE_URL}/api/compare/teams", params={"league": "epl"})
        assert r.status_code == 200
        data = r.json()
        assert data["league"] == "epl"
        a, b = data["team_a"], data["team_b"]
        assert a["team"] != b["team"]
        assert isinstance(a.get("team_obj"), dict)
        assert a["team_obj"]["id"] == a["team"]
        # Metrics
        metrics = data["metrics"]
        keys = {m["key"] for m in metrics}
        assert keys == {"points", "won", "drawn", "lost", "gf", "ga", "gd"}
        assert len(metrics) == 7
        # gd = gf - ga
        gd = next(m for m in metrics if m["key"] == "gd")
        gf = next(m for m in metrics if m["key"] == "gf")
        ga = next(m for m in metrics if m["key"] == "ga")
        assert gd["a"] == gf["a"] - ga["a"]
        assert gd["b"] == gf["b"] - ga["b"]
        # No mongo id leak
        _no_mongo_id(data)

    def test_compare_teams_same_index_auto_bumps(self, api):
        r = api.get(
            f"{BASE_URL}/api/compare/teams",
            params={"league": "spl", "t1": 2, "t2": 2},
        )
        assert r.status_code == 200
        data = r.json()
        assert data["team_a"]["team"] != data["team_b"]["team"]

    def test_compare_teams_invalid_league_404(self, api):
        r = api.get(
            f"{BASE_URL}/api/compare/teams",
            params={"league": "ucl"},  # no standings rows
        )
        assert r.status_code == 404


# -------- Favorites regression --------
class TestFavoritesRegression:
    DEVICE = "TEST_iter2_dev"

    def test_round_trip(self, api):
        payload = {
            "device_id": self.DEVICE,
            "teams": ["realmadrid", "alnassr"],
            "leagues": ["laliga"],
        }
        r = api.post(f"{BASE_URL}/api/favorites", json=payload)
        assert r.status_code == 200
        assert r.json().get("ok") is True

        r2 = api.get(f"{BASE_URL}/api/favorites/{self.DEVICE}")
        assert r2.status_code == 200
        d = r2.json()
        assert set(d["teams"]) == {"realmadrid", "alnassr"}
        assert set(d["leagues"]) == {"laliga"}
        assert "_id" not in d
