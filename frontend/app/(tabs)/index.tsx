import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, FlatList, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "@/src/context/AppContext";
import { api, Match, NewsItem, League } from "@/src/lib/api";
import { MatchCard } from "@/src/components/MatchCard";
import { useFavorites } from "@/src/context/FavoritesContext";
import dayjs from "dayjs";

export default function HomeScreen() {
  const { colors, t, language, isRTL } = useApp();
  const router = useRouter();
  const fav = useFavorites();
  const [matches, setMatches] = useState<Match[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [m, n, l] = await Promise.all([
        api.matches(),
        api.news(),
        api.leagues(),
      ]);
      // top matches: live + upcoming first
      const sorted = [...m.matches].sort((a, b) => {
        const order = { live: 0, upcoming: 1, finished: 2 };
        return order[a.status] - order[b.status];
      });
      setMatches(sorted.slice(0, 6));
      setNews(n.news.slice(0, 6));
      setLeagues(l.leagues);
    } catch (e) {
      console.log("home load error", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = () => { setRefreshing(true); load(); };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.surface }]} edges={["top"]}>
        <ActivityIndicator size="large" color={colors.brandPrimary} />
        <Text style={{ color: colors.onSurfaceSecondary, marginTop: 12 }}>{t("loading")}</Text>
      </SafeAreaView>
    );
  }

  const heroImg = "https://images.pexels.com/photos/1657324/pexels-photo-1657324.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940";
  const featured = news[0];

  // Personalized: matches involving favorited teams or leagues
  const personalMatches = fav.hasFavorites
    ? matches.filter(m => fav.isTeamFav(m.home_team.id) || fav.isTeamFav(m.away_team.id) || fav.isLeagueFav(m.league_id))
    : [];

  return (
    <SafeAreaView style={[{ flex: 1, backgroundColor: colors.surface }]} edges={["top"]} testID="home-screen">
      <ScrollView
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brandPrimary} />}
      >
        {/* Hero */}
        <View style={styles.hero}>
          <Image source={heroImg} style={StyleSheet.absoluteFill} contentFit="cover" />
          <LinearGradient
            colors={["rgba(5,9,20,0.2)", "rgba(5,9,20,0.85)", "rgba(5,9,20,1)"]}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.heroHeader, isRTL && { flexDirection: "row-reverse" }]}>
            <View>
              <Text style={[styles.heroBrand, { color: colors.brandPrimary }]} testID="app-brand">
                {t("appName")}
              </Text>
              <Text style={styles.heroTagline}>{t("tagline")}</Text>
            </View>
            <View style={[styles.brandIconWrap, { backgroundColor: colors.brandPrimary }]}>
              <Ionicons name="football" size={22} color={colors.onBrandPrimary} />
            </View>
          </View>
        </View>

        {/* For You (personalized) */}
        {fav.hasFavorites && personalMatches.length > 0 && (
          <>
            <View style={[styles.sectionHeader, isRTL && { flexDirection: "row-reverse" }]}>
              <View style={{ flexDirection: isRTL ? "row-reverse" : "row", alignItems: "center", gap: 8 }}>
                <Ionicons name="star" size={16} color={colors.brandPrimary} />
                <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>{t("forYou")}</Text>
              </View>
              <Pressable onPress={() => router.push("/favorites")} testID="manage-fav">
                <Text style={{ color: colors.brandPrimary, fontSize: 13, fontWeight: "700" }}>{t("favorites")}</Text>
              </Pressable>
            </View>
            <FlatList
              data={personalMatches}
              horizontal
              showsHorizontalScrollIndicator={false}
              inverted={isRTL}
              contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
              keyExtractor={(m) => `p-${m.id}`}
              renderItem={({ item }) => (
                <View style={{ width: 280 }}>
                  <MatchCard match={item} onPress={() => router.push(`/match/${item.id}`)} testID={`forme-match-${item.id}`} />
                </View>
              )}
            />
          </>
        )}

        {!fav.hasFavorites && (
          <Pressable
            onPress={() => router.push("/favorites")}
            testID="cta-pick-favorites"
            style={[styles.favCta, { backgroundColor: colors.brandTertiary, borderColor: colors.brandPrimary }]}
          >
            <Ionicons name="star" size={20} color={colors.brandPrimary} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.onBrandTertiary, fontSize: 13, fontWeight: "800" }}>{t("selectFavorites")}</Text>
              <Text style={{ color: colors.onBrandTertiary, fontSize: 11, opacity: 0.85, marginTop: 2 }} numberOfLines={2}>
                {t("addFavorites")}
              </Text>
            </View>
            <Ionicons name={isRTL ? "chevron-back" : "chevron-forward"} size={20} color={colors.brandPrimary} />
          </Pressable>
        )}

        {/* Top matches horizontal */}
        <View style={[styles.sectionHeader, isRTL && { flexDirection: "row-reverse" }]}>
          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>{t("topMatches")}</Text>
          <Pressable onPress={() => router.push("/(tabs)/matches")} testID="see-all-matches">
            <Text style={{ color: colors.brandPrimary, fontSize: 13, fontWeight: "700" }}>{t("seeAll")}</Text>
          </Pressable>
        </View>
        <FlatList
          data={matches}
          horizontal
          showsHorizontalScrollIndicator={false}
          inverted={isRTL}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => (
            <View style={{ width: 280 }}>
              <MatchCard match={item} onPress={() => router.push(`/match/${item.id}`)} testID={`home-match-${item.id}`} />
            </View>
          )}
        />

        {/* Leagues chips quick access */}
        <View style={[styles.sectionHeader, isRTL && { flexDirection: "row-reverse" }, { marginTop: 18 }]}>
          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>
            {language === "ar" ? "الدوريات" : "Leagues"}
          </Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 10, flexDirection: isRTL ? "row-reverse" : "row" }}
        >
          {leagues.map((lg) => (
            <Pressable
              key={lg.id}
              onPress={() => router.push({ pathname: "/(tabs)/matches", params: { league: lg.id } })}
              style={[styles.leagueChip, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              testID={`league-chip-${lg.id}`}
            >
              <View style={[styles.leagueDot, { backgroundColor: lg.color }]} />
              <Text style={{ color: colors.onSurface, fontSize: 12, fontWeight: "700" }} numberOfLines={1}>
                {language === "ar" ? lg.name_ar : lg.name_en}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Latest news */}
        <View style={[styles.sectionHeader, isRTL && { flexDirection: "row-reverse" }, { marginTop: 18 }]}>
          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>{t("latestNews")}</Text>
          <Pressable onPress={() => router.push("/(tabs)/news")} testID="see-all-news">
            <Text style={{ color: colors.brandPrimary, fontSize: 13, fontWeight: "700" }}>{t("seeAll")}</Text>
          </Pressable>
        </View>

        {featured && (
          <Pressable
            onPress={() => router.push(`/news/${featured.id}`)}
            style={[styles.featuredCard, { borderColor: colors.border }]}
            testID={`news-featured-${featured.id}`}
          >
            <Image source={featured.image} style={StyleSheet.absoluteFill} contentFit="cover" />
            <LinearGradient
              colors={["rgba(5,9,20,0)", "rgba(5,9,20,0.85)"]}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.featuredBody}>
              <View style={[styles.categoryPill, { backgroundColor: colors.brandPrimary }]}>
                <Text style={[styles.categoryText, { color: colors.onBrandPrimary }]}>
                  {t(featured.category)}
                </Text>
              </View>
              <Text style={styles.featuredTitle} numberOfLines={2}>
                {language === "ar" ? featured.title_ar : featured.title_en}
              </Text>
              <Text style={styles.featuredMeta}>
                {language === "ar" ? featured.source_ar : featured.source_en} · {dayjs(featured.published).format("HH:mm")}
              </Text>
            </View>
          </Pressable>
        )}

        {news.slice(1).map((n) => (
          <Pressable
            key={n.id}
            onPress={() => router.push(`/news/${n.id}`)}
            style={[styles.newsRow, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, flexDirection: isRTL ? "row-reverse" : "row" }]}
            testID={`news-row-${n.id}`}
          >
            <Image source={n.image} style={styles.newsRowImg} contentFit="cover" />
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[styles.newsRowCat, { color: colors.brandPrimary }]}>{t(n.category)}</Text>
              <Text style={[styles.newsRowTitle, { color: colors.onSurface }]} numberOfLines={2}>
                {language === "ar" ? n.title_ar : n.title_en}
              </Text>
              <Text style={[styles.newsRowMeta, { color: colors.onSurfaceTertiary }]} numberOfLines={1}>
                {language === "ar" ? n.source_ar : n.source_en} · {dayjs(n.published).format("HH:mm")}
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center" },
  hero: { height: 180, justifyContent: "flex-end", padding: 16, marginBottom: 8 },
  heroHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  heroBrand: { fontSize: 30, fontWeight: "900", letterSpacing: 1 },
  heroTagline: { color: "#CBD5E1", fontSize: 13, marginTop: 4, fontWeight: "600" },
  brandIconWrap: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: "center", justifyContent: "center",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    marginTop: 8,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: "800" },
  leagueChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    flexShrink: 0,
  },
  leagueDot: { width: 10, height: 10, borderRadius: 5 },
  featuredCard: {
    height: 200,
    marginHorizontal: 16,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    justifyContent: "flex-end",
  },
  featuredBody: { padding: 14, gap: 8 },
  categoryPill: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  categoryText: { fontSize: 10, fontWeight: "900", letterSpacing: 0.5 },
  featuredTitle: { color: "#fff", fontSize: 18, fontWeight: "800", lineHeight: 24 },
  featuredMeta: { color: "#CBD5E1", fontSize: 11, fontWeight: "600" },
  newsRow: {
    flexDirection: "row",
    gap: 12,
    marginHorizontal: 16,
    marginTop: 10,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
  },
  newsRowImg: { width: 88, height: 88, borderRadius: 10 },
  newsRowCat: { fontSize: 10, fontWeight: "900", letterSpacing: 0.5, textTransform: "uppercase" },
  newsRowTitle: { fontSize: 14, fontWeight: "700", lineHeight: 19 },
  newsRowMeta: { fontSize: 11, fontWeight: "600" },
  favCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginHorizontal: 16,
    marginTop: 8,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
});
