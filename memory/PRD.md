# PRD: الصافرة (Al-Safara) – Football Companion App

## Overview
Arabic-first (with English) football tracking mobile app built in React Native / Expo. Inspired by FotMob / OneFootball / 365Scores but cleaner, ad-free, customizable, and tailored to Arab fans.

## Tech Stack
- Frontend: Expo SDK 54, expo-router, React Native 0.81, react-native-safe-area-context, expo-image, expo-linear-gradient, @expo/vector-icons (Ionicons)
- Backend: FastAPI + Motor (MongoDB)
- Storage: MongoDB for favorites

## Features (MVP)
- **Home tab**: Hero with brand, "Top Matches" horizontal scroll (live + upcoming + finished), Leagues quick chips, Featured news card + news rows. Pull-to-refresh.
- **Matches tab**: Filter chips Live/Upcoming/Finished, grouped by league with league header (color dot + league name).
- **Match Detail**: Hero score block, segmented tabs (Events / Stats / Lineups). Events show goals/cards/subs with minute and team-side alignment. Stats show progress bars (possession, shots, on target, corners, fouls).
- **News tab**: Category chips (All / Breaking / Transfer / Analysis), featured large card + image+text rows. News Detail: full hero image with scrim + body.
- **Stats tab**: League chip selector + Standings/Top Scorers tab switch. Full table layout.
- **Settings tab**: Language toggle AR/EN, dark/light theme switch, notifications hint, about section.

## Internationalization & RTL
- Full Arabic + English support via `AppContext` with `t()` function and `STR` dictionary.
- `flexDirection: row-reverse` applied conditionally for RTL in all key rows.
- Persisted to AsyncStorage.

## Mock Data Layer
Backend ships with realistic mock data for:
- 6 leagues (Saudi Pro League, EPL, La Liga, UCL, Serie A, Egyptian PL)
- 23 teams across leagues with brand colors
- 13 matches (live, upcoming, finished) with events & stats
- 6 news articles across categories
- Top scorers and standings per league

## API Endpoints
- `GET /api/leagues`
- `GET /api/matches?status=&league=`
- `GET /api/matches/{id}`
- `GET /api/news?category=`
- `GET /api/news/{id}`
- `GET /api/stats/scorers?league=`
- `GET /api/stats/standings?league=`
- `GET /api/favorites/{device_id}`, `POST /api/favorites`

## Future Enhancements
- Real API integration (API-Football / Sportradar)
- Favorite teams / leagues filter
- Match commentary & lineups
- Push notifications (real-device only)
- Premium ad-free tier
