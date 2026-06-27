import React, { useEffect, useState, useMemo, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "@/src/context/AppContext";
import { api, Match, League } from "@/src/lib/api";
import { MatchCard } from "@/src/components/MatchCard";
import { FilterChipsRow } from "@/src/components/FilterChipsRow";
import dayjs from "dayjs";

export default function MatchesScreen() {
  const { colors, t, language, isRTL } = useApp();
  const router = useRouter();
  const [status, setStatus] = useState<"live" | "upcoming" | "finished">("live");
  const [matches, setMatches] = useState<Match[]>([]);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [leagueFilter, setLeagueFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("all"); // all | today | tomorrow | yesterday
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    api.leagues().then(r => setLeagues(r.leagues)).catch(() => {});
  }, []);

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

  const dateChips = useMemo(() => ([
    { key: "all", label: t("all") },
    { key: "today", label: t("today") },
    { key: "tomorrow", label: t("tomorrow") },
    { key: "yesterday", label: t("yesterday") },
  ]), [t]);

  const grouped = useMemo(() => {
    let filtered = matches;
    if (leagueFilter !== "all") {
      filtered = filtered.filter(m => m.league_id === leagueFilter);
    }
    if (dateFilter !== "all") {
      const target = dateFilter === "today" ? dayjs().format("YYYY-MM-DD")
        : dateFilter === "tomorrow" ? dayjs().add(1, "day").format("YYYY-MM-DD")
        : dayjs().subtract(1, "day").format("YYYY-MM-DD");
      filtered = filtered.filter(m => dayjs(m.kickoff).format("YYYY-MM-DD") === target);
    }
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
  }, [matches, leagueFilter, dateFilter]);

  return (
    <SafeAreaView style={[{ flex: 1, backgroundColor: colors.surface }]} edges={["top"]} testID="matches-screen">
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.onSurface }]}>{t("matches")}</Text>
      </View>

      {/* Status chips */}
      <FilterChipsRow
        items={[
          { key: "live", label: t("live") },
          { key: "upcoming", label: t("upcoming") },
          { key: "finished", label: t("finished") },
        ]}
        active={status}
        onChange={(k) => setStatus(k as any)}
        testIDPrefix="status-chip"
      />

      {/* Date chips */}
      <View style={[styles.subFilterRow, { backgroundColor: colors.surface }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 6, flexDirection: isRTL ? "row-reverse" : "row", alignItems: "center" }}
        >
          <View style={[styles.chipGroupLabel, { backgroundColor: colors.surfaceTertiary }]}>
            <Ionicons name="calendar" size={12} color={colors.onSurfaceTertiary} />
            <Text style={{ color: colors.onSurfaceTertiary, fontSize: 11, fontWeight: "700" }}>{t("date")}</Text>
          </View>
          {dateChips.map((c) => {
            const active = dateFilter === c.key;
            return (
              <Pressable
                key={c.key}
                onPress={() => setDateFilter(c.key)}
                testID={`date-${c.key}`}
                style={[styles.subChip, { borderColor: active ? colors.brandPrimary : colors.border, backgroundColor: active ? colors.brandTertiary : colors.surfaceSecondary }]}
              >
                <Text style={{ color: active ? colors.onBrandTertiary : colors.onSurface, fontSize: 11, fontWeight: "700" }}>{c.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* League chips */}
      <View style={[styles.subFilterRow, { backgroundColor: colors.surface }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 6, flexDirection: isRTL ? "row-reverse" : "row", alignItems: "center" }}
        >
          <View style={[styles.chipGroupLabel, { backgroundColor: colors.surfaceTertiary }]}>
            <Ionicons name="trophy" size={12} color={colors.onSurfaceTertiary} />
            <Text style={{ color: colors.onSurfaceTertiary, fontSize: 11, fontWeight: "700" }}>{language === "ar" ? "الدوري" : "League"}</Text>
          </View>
          <Pressable
            onPress={() => setLeagueFilter("all")}
            testID="league-all"
            style={[styles.subChip, { borderColor: leagueFilter === "all" ? colors.brandPrimary : colors.border, backgroundColor: leagueFilter === "all" ? colors.brandTertiary : colors.surfaceSecondary }]}
          >
            <Text style={{ color: leagueFilter === "all" ? colors.onBrandTertiary : colors.onSurface, fontSize: 11, fontWeight: "700" }}>{t("all")}</Text>
          </Pressable>
          {leagues.map((lg) => {
            const active = leagueFilter === lg.id;
            return (
              <Pressable
                key={lg.id}
                onPress={() => setLeagueFilter(lg.id)}
                testID={`league-${lg.id}`}
                style={[styles.subChip, { borderColor: active ? colors.brandPrimary : colors.border, backgroundColor: active ? colors.brandTertiary : colors.surfaceSecondary, flexDirection: "row", gap: 6, alignItems: "center" }]}
              >
                <View style={[styles.dot, { backgroundColor: lg.color }]} />
                <Text style={{ color: active ? colors.onBrandTertiary : colors.onSurface, fontSize: 11, fontWeight: "700" }} numberOfLines={1}>
                  {language === "ar" ? lg.name_ar : lg.name_en}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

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
              <Ionicons name="football-outline" size={48} color={colors.onSurfaceTertiary} />
              <Text style={{ color: colors.onSurfaceSecondary, fontSize: 16, fontWeight: "700", marginTop: 12 }}>{t("noMatches")}</Text>
              <Text style={{ color: colors.onSurfaceTertiary, marginTop: 6 }}>{t("noMatchesDesc")}</Text>
            </View>
          ) : grouped.map((g) => (
            <View key={g.leagueId} style={{ marginBottom: 18 }}>
              <View style={[styles.leagueHeader, { backgroundColor: colors.surfaceTertiary }]}>
                <View style={[styles.dot, { backgroundColor: g.league.color }]} />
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
  header: { paddingHorizontal: 16, paddingBottom: 12, paddingTop: 6, borderBottomWidth: 1 },
  headerTitle: { fontSize: 26, fontWeight: "900" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  subFilterRow: { height: 44, justifyContent: "center" },
  chipGroupLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    height: 28,
    borderRadius: 999,
    flexShrink: 0,
  },
  subChip: {
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  leagueHeader: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  leagueHeaderText: { fontSize: 14, fontWeight: "800" },
});
