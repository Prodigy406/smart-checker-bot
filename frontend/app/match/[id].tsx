import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "@/src/context/AppContext";
import { api, Match } from "@/src/lib/api";
import { TeamCrest } from "@/src/components/TeamCrest";
import { FilterChipsRow } from "@/src/components/FilterChipsRow";
import dayjs from "dayjs";

type Tab = "events" | "stats" | "lineups";

export default function MatchDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors, t, language, isRTL } = useApp();
  const [match, setMatch] = useState<Match | null>(null);
  const [tab, setTab] = useState<Tab>("events");

  useEffect(() => {
    if (!id) return;
    api.match(id).then((r) => setMatch(r.match)).catch(() => {});
  }, [id]);

  if (!match) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.surface }]}>
        <ActivityIndicator size="large" color={colors.brandPrimary} />
      </SafeAreaView>
    );
  }

  const homeName = language === "ar" ? match.home_team.name_ar : match.home_team.name_en;
  const awayName = language === "ar" ? match.away_team.name_ar : match.away_team.name_en;
  const leagueName = language === "ar" ? match.league.name_ar : match.league.name_en;
  const venueName = language === "ar" ? match.venue_ar : match.venue_en;
  const isLive = match.status === "live";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top"]} testID="match-detail">
      {/* Header */}
      <View style={[styles.headerRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
        <Pressable onPress={() => router.back()} testID="back-btn" style={[styles.backBtn, { backgroundColor: colors.surfaceSecondary }]}>
          <Ionicons name={isRTL ? "chevron-forward" : "chevron-back"} size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.onSurface }]} numberOfLines={1}>{leagueName}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        {/* Hero score block */}
        <View style={[styles.hero, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
          <View style={[styles.heroRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <View style={styles.heroTeam}>
              <TeamCrest teamId={match.home_team.id} name={match.home_team.short} color={match.home_team.color} size={64} />
              <Text style={[styles.heroTeamName, { color: colors.onSurface }]} numberOfLines={2}>{homeName}</Text>
            </View>
            <View style={styles.heroCenter}>
              {isLive ? (
                <View style={[styles.liveBadge, { backgroundColor: colors.live }]}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveText}>{match.minute}{t("minute")}</Text>
                </View>
              ) : match.status === "finished" ? (
                <Text style={{ color: colors.onSurfaceTertiary, fontSize: 11, fontWeight: "800" }}>{t("finishedShort")}</Text>
              ) : (
                <Text style={{ color: colors.onSurfaceTertiary, fontSize: 11, fontWeight: "800" }}>{dayjs(match.kickoff).format("ddd HH:mm")}</Text>
              )}
              {match.status === "upcoming" ? (
                <Text style={[styles.score, { color: colors.onSurfaceTertiary }]}>{t("vs")}</Text>
              ) : (
                <Text style={[styles.score, { color: isLive ? colors.brand : colors.onSurface }]}>
                  {match.home_score} - {match.away_score}
                </Text>
              )}
              <Text style={{ color: colors.onSurfaceTertiary, fontSize: 11, fontWeight: "600" }} numberOfLines={1}>{venueName}</Text>
            </View>
            <View style={styles.heroTeam}>
              <TeamCrest teamId={match.away_team.id} name={match.away_team.short} color={match.away_team.color} size={64} />
              <Text style={[styles.heroTeamName, { color: colors.onSurface }]} numberOfLines={2}>{awayName}</Text>
            </View>
          </View>
        </View>

        <FilterChipsRow
          items={[
            { key: "events", label: t("events") },
            { key: "stats", label: t("matchStats") },
            { key: "lineups", label: t("lineups") },
          ]}
          active={tab}
          onChange={(k) => setTab(k as Tab)}
          testIDPrefix="md-tab"
        />

        <View style={{ paddingHorizontal: 16 }}>
          {tab === "events" && (
            <View style={[styles.card, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
              {(match.events || []).length === 0 ? (
                <Text style={{ color: colors.onSurfaceTertiary, textAlign: "center", padding: 12 }}>—</Text>
              ) : (
                (match.events || []).map((ev, idx) => {
                  const isHome = ev.team === match.home;
                  const player = language === "ar" ? ev.player_ar : ev.player_en;
                  const icon = ev.type === "goal" ? "football" : ev.type === "yellow" ? "square" : ev.type === "red" ? "square" : "swap-horizontal";
                  const iconColor = ev.type === "goal" ? colors.brandPrimary : ev.type === "yellow" ? "#F59E0B" : ev.type === "red" ? "#EF4444" : colors.info;
                  return (
                    <View key={idx} style={[styles.eventRow, { flexDirection: isHome ? "row" : "row-reverse", borderBottomColor: colors.divider }]}>
                      <View style={[styles.minuteBox, { backgroundColor: colors.surfaceTertiary }]}>
                        <Text style={{ color: colors.onSurface, fontSize: 11, fontWeight: "800" }}>{ev.minute}{t("minute")}</Text>
                      </View>
                      <View style={{ flex: 1, alignItems: isHome ? "flex-start" : "flex-end", paddingHorizontal: 8 }}>
                        <Text style={{ color: colors.onSurface, fontSize: 13, fontWeight: "700" }}>{player}</Text>
                      </View>
                      <Ionicons name={icon as any} size={18} color={iconColor} />
                    </View>
                  );
                })
              )}
            </View>
          )}

          {tab === "stats" && match.stats && (
            <View style={[styles.card, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, gap: 14 }]}>
              {[
                { label: t("possession"), values: match.stats.possession, suffix: "%" },
                { label: t("shots"), values: match.stats.shots },
                { label: t("shotsOnTarget"), values: match.stats.shots_on_target },
                { label: t("corners"), values: match.stats.corners },
                { label: t("fouls"), values: match.stats.fouls },
              ].map((s) => {
                const total = s.values[0] + s.values[1] || 1;
                const homePct = (s.values[0] / total) * 100;
                return (
                  <View key={s.label}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
                      <Text style={{ color: colors.onSurface, fontSize: 14, fontWeight: "800" }}>{s.values[0]}{s.suffix || ""}</Text>
                      <Text style={{ color: colors.onSurfaceTertiary, fontSize: 12, fontWeight: "700" }}>{s.label}</Text>
                      <Text style={{ color: colors.onSurface, fontSize: 14, fontWeight: "800" }}>{s.values[1]}{s.suffix || ""}</Text>
                    </View>
                    <View style={[styles.barTrack, { backgroundColor: colors.surfaceTertiary }]}>
                      <View style={[styles.barFill, { width: `${homePct}%`, backgroundColor: colors.brandPrimary }]} />
                    </View>
                  </View>
                );
              })}
            </View>
          )}
          {tab === "stats" && !match.stats && (
            <View style={[styles.card, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, paddingVertical: 28 }]}>
              <Text style={{ color: colors.onSurfaceTertiary, textAlign: "center" }}>—</Text>
            </View>
          )}

          {tab === "lineups" && (
            <View style={[styles.card, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, paddingVertical: 28 }]}>
              <Ionicons name="people" size={28} color={colors.onSurfaceTertiary} style={{ alignSelf: "center" }} />
              <Text style={{ color: colors.onSurfaceTertiary, textAlign: "center", marginTop: 8, fontSize: 13 }}>
                {language === "ar" ? "التشكيلات ستكون متاحة قبل بداية المباراة بساعة" : "Lineups available 1 hour before kickoff"}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  headerRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  headerTitle: { flex: 1, fontSize: 14, fontWeight: "800", textAlign: "center" },
  hero: {
    marginHorizontal: 16,
    marginTop: 4,
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
  },
  heroRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heroTeam: { flex: 1, alignItems: "center", gap: 10 },
  heroTeamName: { fontSize: 14, fontWeight: "800", textAlign: "center" },
  heroCenter: { alignItems: "center", gap: 6, minWidth: 110 },
  score: { fontSize: 42, fontWeight: "900", letterSpacing: 2 },
  liveBadge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#fff" },
  liveText: { color: "#fff", fontSize: 11, fontWeight: "800" },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
  eventRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  minuteBox: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, minWidth: 40, alignItems: "center" },
  barTrack: { height: 8, borderRadius: 4, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 4 },
});
