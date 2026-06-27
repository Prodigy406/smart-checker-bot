import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "@/src/context/AppContext";
import { useFavorites } from "@/src/context/FavoritesContext";
import { api, League, Team } from "@/src/lib/api";
import { TeamCrest } from "@/src/components/TeamCrest";

export default function FavoritesScreen() {
  const { colors, language, t, isRTL } = useApp();
  const router = useRouter();
  const fav = useFavorites();
  const [leagues, setLeagues] = useState<League[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.leagues(), api.teams()]).then(([l, tr]) => {
      setLeagues(l.leagues);
      setTeams(tr.teams);
    }).finally(() => setLoading(false));
  }, []);

  const teamsByLeague = leagues.map(lg => ({
    league: lg,
    items: teams.filter(tm => tm.league === lg.id),
  }));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top"]} testID="favorites-screen">
      {/* Header */}
      <View style={[styles.headerRow, { flexDirection: isRTL ? "row-reverse" : "row", borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.surfaceSecondary }]} testID="back-btn">
          <Ionicons name={isRTL ? "chevron-forward" : "chevron-back"} size={22} color={colors.onSurface} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.onSurface, textAlign: isRTL ? "right" : "left" }]}>{t("selectFavorites")}</Text>
          <Text style={[styles.headerSub, { color: colors.onSurfaceTertiary, textAlign: isRTL ? "right" : "left" }]} numberOfLines={2}>
            {t("selectFavoritesDesc")}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.brandPrimary} size="large" /></View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 18 }}>
          {/* Leagues */}
          <View>
            <Text style={[styles.section, { color: colors.onSurfaceTertiary, textAlign: isRTL ? "right" : "left" }]}>
              {t("favoriteLeagues").toUpperCase()}
            </Text>
            <View style={styles.gridWrap}>
              {leagues.map(lg => {
                const active = fav.isLeagueFav(lg.id);
                return (
                  <Pressable
                    key={lg.id}
                    onPress={() => fav.toggleLeague(lg.id)}
                    testID={`fav-league-${lg.id}`}
                    style={[
                      styles.gridItem,
                      {
                        backgroundColor: active ? colors.brandTertiary : colors.surfaceSecondary,
                        borderColor: active ? colors.brandPrimary : colors.border,
                      },
                    ]}
                  >
                    <View style={[styles.leagueDot, { backgroundColor: lg.color }]} />
                    <Text
                      style={{ color: active ? colors.onBrandTertiary : colors.onSurface, fontSize: 12, fontWeight: "700", flex: 1 }}
                      numberOfLines={2}
                    >
                      {language === "ar" ? lg.name_ar : lg.name_en}
                    </Text>
                    {active && <Ionicons name="checkmark-circle" size={18} color={colors.brandPrimary} />}
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Teams by league */}
          {teamsByLeague.map(({ league, items }) => (
            <View key={league.id}>
              <Text style={[styles.section, { color: colors.onSurfaceTertiary, textAlign: isRTL ? "right" : "left" }]}>
                {language === "ar" ? league.name_ar : league.name_en}
              </Text>
              <View style={styles.gridWrap}>
                {items.map(tm => {
                  const active = fav.isTeamFav(tm.id);
                  return (
                    <Pressable
                      key={tm.id}
                      onPress={() => fav.toggleTeam(tm.id)}
                      testID={`fav-team-${tm.id}`}
                      style={[
                        styles.teamItem,
                        {
                          backgroundColor: active ? colors.brandTertiary : colors.surfaceSecondary,
                          borderColor: active ? colors.brandPrimary : colors.border,
                        },
                      ]}
                    >
                      <TeamCrest teamId={tm.id} name={tm.short} color={tm.color} size={36} />
                      <Text
                        style={{ color: active ? colors.onBrandTertiary : colors.onSurface, fontSize: 11, fontWeight: "700", flex: 1, textAlign: "center" }}
                        numberOfLines={2}
                      >
                        {language === "ar" ? tm.name_ar : tm.name_en}
                      </Text>
                      {active && (
                        <View style={styles.checkBadge}>
                          <Ionicons name="checkmark" size={12} color={colors.onBrandPrimary} />
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  headerRow: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 20, fontWeight: "900" },
  headerSub: { fontSize: 11, marginTop: 2, fontWeight: "600" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  section: { fontSize: 11, fontWeight: "800", letterSpacing: 1, marginBottom: 10 },
  gridWrap: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  gridItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    width: "48%",
  },
  leagueDot: { width: 10, height: 10, borderRadius: 5 },
  teamItem: {
    width: "31%",
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    gap: 8,
    minHeight: 100,
    justifyContent: "space-between",
    position: "relative",
  },
  checkBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#00C853",
    alignItems: "center",
    justifyContent: "center",
  },
});
