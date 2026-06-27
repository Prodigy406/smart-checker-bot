import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useApp } from "@/src/context/AppContext";
import { api, NewsItem } from "@/src/lib/api";
import { FilterChipsRow } from "@/src/components/FilterChipsRow";
import dayjs from "dayjs";

export default function NewsScreen() {
  const { colors, t, language, isRTL } = useApp();
  const router = useRouter();
  const [category, setCategory] = useState("all");
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.news(category);
      setItems(res.news);
    } catch (e) {
      console.log("news err", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [category]);

  useEffect(() => { setLoading(true); load(); }, [load]);

  const featured = items[0];
  const rest = items.slice(1);

  return (
    <SafeAreaView style={[{ flex: 1, backgroundColor: colors.surface }]} edges={["top"]} testID="news-screen">
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.onSurface }]}>{t("news")}</Text>
      </View>
      <FilterChipsRow
        items={[
          { key: "all", label: t("all") },
          { key: "breaking", label: t("breaking") },
          { key: "transfer", label: t("transfer") },
          { key: "analysis", label: t("analysis") },
        ]}
        active={category}
        onChange={setCategory}
        testIDPrefix="news-chip"
      />
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.brandPrimary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingBottom: 32, paddingTop: 8 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.brandPrimary} />}
        >
          {featured && (
            <Pressable
              onPress={() => router.push(`/news/${featured.id}`)}
              style={[styles.featuredCard, { borderColor: colors.border }]}
              testID={`news-featured-${featured.id}`}
            >
              <Image source={featured.image} style={StyleSheet.absoluteFill} contentFit="cover" />
              <LinearGradient colors={["rgba(5,9,20,0)", "rgba(5,9,20,0.9)"]} style={StyleSheet.absoluteFill} />
              <View style={styles.featuredBody}>
                <View style={[styles.categoryPill, { backgroundColor: colors.brandPrimary }]}>
                  <Text style={[styles.categoryText, { color: colors.onBrandPrimary }]}>{t(featured.category)}</Text>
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
          {rest.map((n) => (
            <Pressable
              key={n.id}
              onPress={() => router.push(`/news/${n.id}`)}
              style={[styles.newsRow, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, flexDirection: isRTL ? "row-reverse" : "row" }]}
              testID={`news-row-${n.id}`}
            >
              <Image source={n.image} style={styles.newsRowImg} contentFit="cover" />
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={[styles.newsRowCat, { color: colors.brandPrimary }]}>{t(n.category)}</Text>
                <Text style={[styles.newsRowTitle, { color: colors.onSurface }]} numberOfLines={3}>
                  {language === "ar" ? n.title_ar : n.title_en}
                </Text>
                <Text style={[styles.newsRowMeta, { color: colors.onSurfaceTertiary }]} numberOfLines={1}>
                  {language === "ar" ? n.source_ar : n.source_en} · {dayjs(n.published).format("HH:mm")}
                </Text>
              </View>
            </Pressable>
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
  featuredCard: { height: 220, marginHorizontal: 16, borderRadius: 16, overflow: "hidden", borderWidth: 1, justifyContent: "flex-end" },
  featuredBody: { padding: 14, gap: 8 },
  categoryPill: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  categoryText: { fontSize: 10, fontWeight: "900", letterSpacing: 0.5 },
  featuredTitle: { color: "#fff", fontSize: 20, fontWeight: "800", lineHeight: 26 },
  featuredMeta: { color: "#CBD5E1", fontSize: 11, fontWeight: "600" },
  newsRow: { gap: 12, marginHorizontal: 16, marginTop: 10, padding: 10, borderRadius: 14, borderWidth: 1, alignItems: "center" },
  newsRowImg: { width: 100, height: 100, borderRadius: 10 },
  newsRowCat: { fontSize: 10, fontWeight: "900", letterSpacing: 0.5, textTransform: "uppercase" },
  newsRowTitle: { fontSize: 14, fontWeight: "700", lineHeight: 19 },
  newsRowMeta: { fontSize: 11, fontWeight: "600" },
});
