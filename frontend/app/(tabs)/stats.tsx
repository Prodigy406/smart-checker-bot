import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useApp } from "@/src/context/AppContext";
import { api, Scorer, StandingRow, League } from "@/src/lib/api";
import { TeamCrest } from "@/src/components/TeamCrest";
import { FilterChipsRow } from "@/src/components/FilterChipsRow";

type Tab = "standings" | "scorers";

export default function StatsScreen() {
  const { colors, t, language, isRTL } = useApp();
  const [leagues, setLeagues] = useState<League[]>([]);
  const [leagueId, setLeagueId] = useState<string>("epl");
  const [tab, setTab] = useState<Tab>("standings");
  const [scorers, setScorers] = useState<Scorer[]>([]);
  const [standings, setStandings] = useState<StandingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    api.leagues().then((r) => setLeagues(r.leagues)).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    try {
      const [s, st] = await Promise.all([api.scorers(leagueId), api.standings(leagueId)]);
      setScorers(s.scorers);
      setStandings(st.standings);
    } catch (e) {
      console.log("stats err", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [leagueId]);

  useEffect(() => { setLoading(true); load(); }, [load]);

  return (
    <SafeAreaView style={[{ flex: 1, backgroundColor: colors.surface }]} edges={["top"]} testID="stats-screen">
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.onSurface }]}>{t("stats")}</Text>
      </View>
      <FilterChipsRow
        items={[
          { key: "standings", label: t("standings") },
          { key: "scorers", label: t("scorers") },
        ]}
        active={tab}
        onChange={(k) => setTab(k as Tab)}
        testIDPrefix="stats-tab"
      />
      <View style={{ height: 56, justifyContent: "center", backgroundColor: colors.surface }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8, flexDirection: isRTL ? "row-reverse" : "row" }}
        >
          {leagues.map((lg) => {
            const active = leagueId === lg.id;
            return (
              <Pressable
                key={lg.id}
                onPress={() => setLeagueId(lg.id)}
                style={[
                  styles.leagueChip,
                  {
                    backgroundColor: active ? colors.brandTertiary : colors.surfaceSecondary,
                    borderColor: active ? colors.brandPrimary : colors.border,
                  },
                ]}
                testID={`stats-league-${lg.id}`}
              >
                <View style={[styles.leagueDot, { backgroundColor: lg.color }]} />
                <Text style={{ color: active ? colors.onBrandTertiary : colors.onSurface, fontSize: 12, fontWeight: "700" }} numberOfLines={1}>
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
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.brandPrimary} />}
        >
          {tab === "standings" ? (
            (() => {
              // Group by `group` if present (e.g., World Cup)
              const groups = new Map<string, typeof standings>();
              for (const s of standings) {
                const k = s.group || "__main__";
                if (!groups.has(k)) groups.set(k, [] as any);
                groups.get(k)!.push(s);
              }
              const groupKeys = Array.from(groups.keys());
              const hasGroups = groupKeys.length > 1 || (groupKeys[0] && groupKeys[0] !== "__main__");

              const renderTable = (rows: typeof standings, groupLabel?: string) => (
                <View key={groupLabel || "main"} style={[styles.table, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, marginBottom: 12 }]}>
                  {groupLabel && (
                    <View style={[styles.groupHeader, { backgroundColor: colors.brandTertiary }]}>
                      <Text style={[styles.groupHeaderText, { color: colors.onBrandTertiary }]}>{groupLabel}</Text>
                    </View>
                  )}
                  <View style={[styles.row, styles.tableHead, { borderBottomColor: colors.border, flexDirection: isRTL ? "row-reverse" : "row" }]}>
                    <Text style={[styles.colRank, { color: colors.onSurfaceTertiary }]}>#</Text>
                    <Text style={[styles.colTeam, { color: colors.onSurfaceTertiary, textAlign: isRTL ? "right" : "left" }]}>{t("team")}</Text>
                    <Text style={[styles.colNum, { color: colors.onSurfaceTertiary }]}>{t("played")}</Text>
                    <Text style={[styles.colNum, { color: colors.onSurfaceTertiary }]}>{t("won")}</Text>
                    <Text style={[styles.colNum, { color: colors.onSurfaceTertiary }]}>{t("drawn")}</Text>
                    <Text style={[styles.colNum, { color: colors.onSurfaceTertiary }]}>{t("lost")}</Text>
                    <Text style={[styles.colNum, { color: colors.onSurface, fontWeight: "900" }]}>{t("points")}</Text>
                  </View>
                  {rows.map((s, idx) => {
                    const name = language === "ar" ? s.team_obj.name_ar : s.team_obj.name_en;
                    return (
                      <View key={`${groupLabel || ""}-${s.team}`} style={[styles.row, { borderBottomColor: colors.divider, flexDirection: isRTL ? "row-reverse" : "row" }]} testID={`standing-row-${s.team}`}>
                        <Text style={[styles.colRank, { color: colors.onSurfaceSecondary, fontWeight: "800" }]}>{idx + 1}</Text>
                        <View style={[styles.colTeam, { flexDirection: isRTL ? "row-reverse" : "row", alignItems: "center", gap: 8 }]}>
                          <TeamCrest teamId={s.team} name={s.team_obj.short} color={s.team_obj.color} size={26} />
                          <Text style={{ color: colors.onSurface, fontSize: 13, fontWeight: "700", flexShrink: 1 }} numberOfLines={1}>{name}</Text>
                        </View>
                        <Text style={[styles.colNum, { color: colors.onSurfaceSecondary }]}>{s.played}</Text>
                        <Text style={[styles.colNum, { color: colors.onSurfaceSecondary }]}>{s.won}</Text>
                        <Text style={[styles.colNum, { color: colors.onSurfaceSecondary }]}>{s.drawn}</Text>
                        <Text style={[styles.colNum, { color: colors.onSurfaceSecondary }]}>{s.lost}</Text>
                        <Text style={[styles.colNum, { color: colors.brandPrimary, fontWeight: "900" }]}>{s.points}</Text>
                      </View>
                    );
                  })}
                </View>
              );

              return hasGroups
                ? groupKeys.map(k => renderTable(groups.get(k)!, k === "__main__" ? undefined : k))
                : renderTable(standings);
            })()
          ) : (
            <View style={[styles.table, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
              <View style={[styles.row, styles.tableHead, { borderBottomColor: colors.border, flexDirection: isRTL ? "row-reverse" : "row" }]}>
                <Text style={[styles.colRank, { color: colors.onSurfaceTertiary }]}>#</Text>
                <Text style={[styles.colTeam, { color: colors.onSurfaceTertiary, textAlign: isRTL ? "right" : "left" }]}>{t("player")}</Text>
                <Text style={[styles.colNum, { color: colors.onSurfaceTertiary }]}>{t("matchesPlayed")}</Text>
                <Text style={[styles.colNum, { color: colors.onSurfaceTertiary }]}>A</Text>
                <Text style={[styles.colNum, { color: colors.onSurface, fontWeight: "900" }]}>G</Text>
              </View>
              {scorers.map((sc, idx) => {
                const pname = language === "ar" ? sc.player_ar : sc.player_en;
                return (
                  <View key={`${sc.team}-${idx}`} style={[styles.row, { borderBottomColor: colors.divider, flexDirection: isRTL ? "row-reverse" : "row" }]} testID={`scorer-row-${idx}`}>
                    <Text style={[styles.colRank, { color: colors.onSurfaceSecondary, fontWeight: "800" }]}>{idx + 1}</Text>
                    <View style={[styles.colTeam, { flexDirection: isRTL ? "row-reverse" : "row", alignItems: "center", gap: 8 }]}>
                      <TeamCrest teamId={sc.team} name={sc.team_obj.short} color={sc.team_obj.color} size={26} />
                      <Text style={{ color: colors.onSurface, fontSize: 13, fontWeight: "700", flexShrink: 1 }} numberOfLines={1}>{pname}</Text>
                    </View>
                    <Text style={[styles.colNum, { color: colors.onSurfaceSecondary }]}>{sc.matches}</Text>
                    <Text style={[styles.colNum, { color: colors.onSurfaceSecondary }]}>{sc.assists}</Text>
                    <Text style={[styles.colNum, { color: colors.brandPrimary, fontWeight: "900" }]}>{sc.goals}</Text>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingBottom: 12, paddingTop: 6, borderBottomWidth: 1 },
  headerTitle: { fontSize: 26, fontWeight: "900" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  leagueChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 0,
  },
  leagueDot: { width: 8, height: 8, borderRadius: 4 },
  table: { borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  row: { paddingHorizontal: 10, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, alignItems: "center" },
  tableHead: { paddingVertical: 8 },
  colRank: { width: 26, fontSize: 11, textAlign: "center", fontWeight: "700" },
  colTeam: { flex: 1, fontSize: 12, fontWeight: "700" },
  colNum: { width: 36, fontSize: 12, textAlign: "center", fontWeight: "700" },
  groupHeader: { paddingHorizontal: 12, paddingVertical: 8 },
  groupHeaderText: { fontSize: 13, fontWeight: "900", letterSpacing: 0.5 },
});
