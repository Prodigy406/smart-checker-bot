import React, { useEffect, useState, useMemo, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useApp } from "@/src/context/AppContext";
import { api, Match } from "@/src/lib/api";
import { MatchCard } from "@/src/components/MatchCard";
import { FilterChipsRow } from "@/src/components/FilterChipsRow";

export default function MatchesScreen() {
  const { colors, t, language } = useApp();
  const router = useRouter();
  const params = useLocalSearchParams<{ league?: string }>();
  const [status, setStatus] = useState<"live" | "upcoming" | "finished">("live");
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.matches(status);
      setMatches(res.matches);
    } catch (e) {
      console.log("matches err", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [status]);

  useEffect(() => { setLoading(true); load(); }, [load]);

  const grouped = useMemo(() => {
    const filtered = params.league ? matches.filter(m => m.league_id === params.league) : matches;
    const map = new Map<string, Match[]>();
    for (const m of filtered) {
      const key = m.league_id;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(m);
    }
    return Array.from(map.entries()).map(([leagueId, items]) => ({
      leagueId,
      league: items[0].league,
      items,
    }));
  }, [matches, params.league]);

  return (
    <SafeAreaView style={[{ flex: 1, backgroundColor: colors.surface }]} edges={["top"]} testID="matches-screen">
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.onSurface }]}>{t("matches")}</Text>
      </View>

      {/* Filter chips */}
      <FilterChipsRow
        items={[
          { key: "live", label: t("live") },
          { key: "upcoming", label: t("upcoming") },
          { key: "finished", label: t("finished") },
        ]}
        active={status}
        onChange={(k) => setStatus(k as "live" | "upcoming" | "finished")}
        testIDPrefix="status-chip"
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.brandPrimary} />
          <Text style={{ color: colors.onSurfaceSecondary, marginTop: 8 }}>{t("loading")}</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingTop: 8, paddingBottom: 32 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.brandPrimary} />}
        >
          {grouped.length === 0 ? (
            <View style={[styles.center, { paddingTop: 60 }]}>
              <Text style={{ color: colors.onSurfaceSecondary, fontSize: 16, fontWeight: "700" }}>{t("noMatches")}</Text>
              <Text style={{ color: colors.onSurfaceTertiary, marginTop: 6 }}>{t("noMatchesDesc")}</Text>
            </View>
          ) : grouped.map((g) => (
            <View key={g.leagueId} style={{ marginBottom: 18 }}>
              <View style={[styles.leagueHeader, { backgroundColor: colors.surfaceTertiary }]}>
                <View style={[styles.leagueDot, { backgroundColor: g.league.color }]} />
                <Text style={[styles.leagueHeaderText, { color: colors.onSurface }]}>
                  {language === "ar" ? g.league.name_ar : g.league.name_en}
                </Text>
              </View>
              <View style={{ paddingHorizontal: 16, gap: 10, paddingTop: 10 }}>
                {g.items.map((m) => (
                  <MatchCard
                    key={m.id}
                    match={m}
                    onPress={() => router.push(`/match/${m.id}`)}
                    testID={`match-card-${m.id}`}
                  />
                ))}
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 6,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 26, fontWeight: "900" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  leagueHeader: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  leagueDot: { width: 10, height: 10, borderRadius: 5 },
  leagueHeaderText: { fontSize: 14, fontWeight: "800" },
});
