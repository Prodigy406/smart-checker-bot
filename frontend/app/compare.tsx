import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "@/src/context/AppContext";
import { api, League, CompareResult, Scorer, StandingRow } from "@/src/lib/api";
import { TeamCrest } from "@/src/components/TeamCrest";
import { FilterChipsRow } from "@/src/components/FilterChipsRow";

type Mode = "players" | "teams";

export default function CompareScreen() {
  const { colors, language, t, isRTL } = useApp();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("players");
  const [leagues, setLeagues] = useState<League[]>([]);
  const [leagueId, setLeagueId] = useState<string>("epl");
  const [idxA, setIdxA] = useState(0);
  const [idxB, setIdxB] = useState(1);
  const [pool, setPool] = useState<(Scorer | StandingRow)[]>([]);
  const [data, setData] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.leagues().then(r => setLeagues(r.leagues)).catch(() => {});
  }, []);

  // Refresh pool when mode or league changes
  useEffect(() => {
    setLoading(true);
    const p = mode === "players" ? api.scorers(leagueId) : api.standings(leagueId);
    p.then((r: any) => {
      const list = mode === "players" ? r.scorers : r.standings;
      setPool(list);
      // reset indices to valid
      setIdxA(0);
      setIdxB(Math.min(1, Math.max(0, list.length - 1)));
    }).catch(() => {}).finally(() => setLoading(false));
  }, [mode, leagueId]);

  // Refresh comparison
  useEffect(() => {
    if (pool.length < 2) { setData(null); return; }
    const p = mode === "players" ? api.comparePlayers(leagueId, idxA, idxB) : api.compareTeams(leagueId, idxA, idxB);
    p.then(setData).catch(() => {});
  }, [leagueId, idxA, idxB, mode, pool.length]);

  const swap = () => { setIdxA(idxB); setIdxB(idxA); };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top"]} testID="compare-screen">
      <View style={[styles.headerRow, { flexDirection: isRTL ? "row-reverse" : "row", borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.surfaceSecondary }]} testID="back-btn">
          <Ionicons name={isRTL ? "chevron-forward" : "chevron-back"} size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.onSurface, flex: 1, textAlign: "center" }]}>{t("compare")}</Text>
        <View style={{ width: 36 }} />
      </View>

      <FilterChipsRow
        items={[
          { key: "players", label: t("comparePlayers") },
          { key: "teams", label: t("compareTeams") },
        ]}
        active={mode}
        onChange={(k) => setMode(k as Mode)}
        testIDPrefix="cmp-mode"
      />

      {/* league selector */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ maxHeight: 56 }}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8, alignItems: "center", flexDirection: isRTL ? "row-reverse" : "row" }}
      >
        {leagues.map((lg) => {
          const active = leagueId === lg.id;
          return (
            <Pressable
              key={lg.id}
              onPress={() => setLeagueId(lg.id)}
              testID={`cmp-league-${lg.id}`}
              style={[styles.leagueChip, { backgroundColor: active ? colors.brandTertiary : colors.surfaceSecondary, borderColor: active ? colors.brandPrimary : colors.border }]}
            >
              <View style={[styles.leagueDot, { backgroundColor: lg.color }]} />
              <Text style={{ color: active ? colors.onBrandTertiary : colors.onSurface, fontSize: 12, fontWeight: "700" }} numberOfLines={1}>
                {language === "ar" ? lg.name_ar : lg.name_en}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.brandPrimary} size="large" /></View>
      ) : pool.length < 2 ? (
        <View style={styles.center}>
          <Text style={{ color: colors.onSurfaceTertiary }}>—</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          {/* Selector card */}
          <View style={[styles.selectorCard, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
            <Picker
              label={language === "ar" ? "اللاعب أ" : "Side A"}
              colors={colors}
              pool={pool}
              mode={mode}
              language={language}
              value={idxA}
              onChange={setIdxA}
              testID="picker-a"
            />
            <Pressable onPress={swap} style={[styles.swapBtn, { backgroundColor: colors.brandPrimary }]} testID="swap-btn">
              <Ionicons name="swap-horizontal" size={20} color={colors.onBrandPrimary} />
            </Pressable>
            <Picker
              label={language === "ar" ? "اللاعب ب" : "Side B"}
              colors={colors}
              pool={pool}
              mode={mode}
              language={language}
              value={idxB}
              onChange={setIdxB}
              testID="picker-b"
            />
          </View>

          {/* Comparison header */}
          {data && (
            <View style={[styles.compareHeader, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, flexDirection: isRTL ? "row-reverse" : "row" }]}>
              <View style={styles.entityBlock}>
                {mode === "players" && data.player_a ? (
                  <>
                    <TeamCrest teamId={data.player_a.team} name={data.player_a.team_obj.short} color={data.player_a.team_obj.color} size={56} />
                    <Text style={[styles.entityName, { color: colors.onSurface }]} numberOfLines={2}>
                      {language === "ar" ? data.player_a.player_ar : data.player_a.player_en}
                    </Text>
                  </>
                ) : mode === "teams" && data.team_a ? (
                  <>
                    <TeamCrest teamId={data.team_a.team} name={data.team_a.team_obj.short} color={data.team_a.team_obj.color} size={56} />
                    <Text style={[styles.entityName, { color: colors.onSurface }]} numberOfLines={2}>
                      {language === "ar" ? data.team_a.team_obj.name_ar : data.team_a.team_obj.name_en}
                    </Text>
                  </>
                ) : null}
              </View>
              <Text style={[styles.vsBig, { color: colors.brandPrimary }]}>{t("vs")}</Text>
              <View style={styles.entityBlock}>
                {mode === "players" && data.player_b ? (
                  <>
                    <TeamCrest teamId={data.player_b.team} name={data.player_b.team_obj.short} color={data.player_b.team_obj.color} size={56} />
                    <Text style={[styles.entityName, { color: colors.onSurface }]} numberOfLines={2}>
                      {language === "ar" ? data.player_b.player_ar : data.player_b.player_en}
                    </Text>
                  </>
                ) : mode === "teams" && data.team_b ? (
                  <>
                    <TeamCrest teamId={data.team_b.team} name={data.team_b.team_obj.short} color={data.team_b.team_obj.color} size={56} />
                    <Text style={[styles.entityName, { color: colors.onSurface }]} numberOfLines={2}>
                      {language === "ar" ? data.team_b.team_obj.name_ar : data.team_b.team_obj.name_en}
                    </Text>
                  </>
                ) : null}
              </View>
            </View>
          )}

          {/* Metrics */}
          {data && (
            <View style={[styles.metricsCard, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
              {data.metrics.map((m) => {
                const total = (Number(m.a) || 0) + (Number(m.b) || 0) || 1;
                const aPct = ((Number(m.a) || 0) / total) * 100;
                const bPct = ((Number(m.b) || 0) / total) * 100;
                const aWin = Number(m.a) > Number(m.b);
                const bWin = Number(m.b) > Number(m.a);
                return (
                  <View key={m.key} style={{ marginBottom: 14 }} testID={`metric-${m.key}`}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
                      <Text style={{ color: aWin ? colors.brandPrimary : colors.onSurface, fontSize: 16, fontWeight: "900" }}>{m.a}</Text>
                      <Text style={{ color: colors.onSurfaceTertiary, fontSize: 12, fontWeight: "700" }}>{language === "ar" ? m.label_ar : m.label_en}</Text>
                      <Text style={{ color: bWin ? colors.brandPrimary : colors.onSurface, fontSize: 16, fontWeight: "900" }}>{m.b}</Text>
                    </View>
                    <View style={[styles.dualBar, { backgroundColor: colors.surfaceTertiary }]}>
                      <View style={{ width: `${aPct}%`, height: "100%", backgroundColor: aWin ? colors.brandPrimary : colors.borderStrong, borderTopLeftRadius: 4, borderBottomLeftRadius: 4 }} />
                      <View style={{ width: `${bPct}%`, height: "100%", backgroundColor: bWin ? colors.brandPrimary : colors.borderStrong, borderTopRightRadius: 4, borderBottomRightRadius: 4 }} />
                    </View>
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

const Picker: React.FC<{
  label: string;
  colors: any;
  pool: any[];
  mode: Mode;
  language: string;
  value: number;
  onChange: (i: number) => void;
  testID?: string;
}> = ({ label, colors, pool, mode, language, value, onChange, testID }) => {
  const item = pool[value];
  // item used in nm computation per option only; header label below is sufficient.
  void item;
  return (
    <View style={{ flex: 1, gap: 6 }} testID={testID}>
      <Text style={{ color: colors.onSurfaceTertiary, fontSize: 11, fontWeight: "800", letterSpacing: 0.5 }}>{label}</Text>
      <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled>
        {pool.map((p, i) => {
          const active = i === value;
          const nm = mode === "players"
            ? (language === "ar" ? p.player_ar : p.player_en)
            : (language === "ar" ? p.team_obj.name_ar : p.team_obj.name_en);
          return (
            <Pressable
              key={i}
              onPress={() => onChange(i)}
              testID={`${testID}-opt-${i}`}
              style={{
                paddingVertical: 8,
                paddingHorizontal: 10,
                borderRadius: 8,
                backgroundColor: active ? colors.brandTertiary : "transparent",
                marginBottom: 2,
              }}
            >
              <Text style={{ color: active ? colors.onBrandTertiary : colors.onSurface, fontSize: 12, fontWeight: active ? "800" : "600" }} numberOfLines={1}>
                {nm}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  headerRow: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 18, fontWeight: "900" },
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
  selectorCard: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 14,
  },
  swapBtn: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: "center", justifyContent: "center", alignSelf: "center",
  },
  compareHeader: {
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  entityBlock: { flex: 1, alignItems: "center", gap: 8 },
  entityName: { fontSize: 13, fontWeight: "800", textAlign: "center" },
  vsBig: { fontSize: 26, fontWeight: "900", letterSpacing: 2, paddingHorizontal: 12 },
  metricsCard: { borderRadius: 14, borderWidth: 1, padding: 16 },
  dualBar: { height: 10, flexDirection: "row", borderRadius: 4, overflow: "hidden" },
});
