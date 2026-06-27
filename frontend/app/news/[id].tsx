import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "@/src/context/AppContext";
import { api, NewsItem } from "@/src/lib/api";
import dayjs from "dayjs";

export default function NewsDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors, language, t, isRTL } = useApp();
  const [item, setItem] = useState<NewsItem | null>(null);

  useEffect(() => {
    if (!id) return;
    api.newsItem(id).then((r) => setItem(r.news)).catch(() => {});
  }, [id]);

  if (!item) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.surface }]}>
        <ActivityIndicator size="large" color={colors.brandPrimary} />
      </SafeAreaView>
    );
  }

  const title = language === "ar" ? item.title_ar : item.title_en;
  const body = language === "ar" ? item.body_ar : item.body_en;
  const source = language === "ar" ? item.source_ar : item.source_en;

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }} testID="news-detail">
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.heroWrap}>
          <Image source={item.image} style={StyleSheet.absoluteFill} contentFit="cover" />
          <LinearGradient colors={["rgba(5,9,20,0.4)", "rgba(5,9,20,0)", "rgba(5,9,20,0.95)"]} style={StyleSheet.absoluteFill} />
          <SafeAreaView edges={["top"]} style={styles.heroTop}>
            <Pressable
              onPress={() => router.back()}
              testID="back-btn"
              style={[styles.backBtn, { backgroundColor: "rgba(255,255,255,0.18)" }]}
            >
              <Ionicons name={isRTL ? "chevron-forward" : "chevron-back"} size={22} color="#fff" />
            </Pressable>
          </SafeAreaView>
          <View style={styles.heroBody}>
            <View style={[styles.categoryPill, { backgroundColor: colors.brandPrimary }]}>
              <Text style={[styles.categoryText, { color: colors.onBrandPrimary }]}>{t(item.category)}</Text>
            </View>
            <Text style={styles.heroTitle} numberOfLines={4}>{title}</Text>
            <Text style={styles.heroMeta}>{source} · {dayjs(item.published).format("YYYY-MM-DD HH:mm")}</Text>
          </View>
        </View>

        <View style={{ paddingHorizontal: 20, paddingTop: 18 }}>
          <Text style={[styles.body, { color: colors.onSurface, textAlign: isRTL ? "right" : "left", writingDirection: isRTL ? "rtl" : "ltr" }]}>
            {body}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  heroWrap: { height: 340, justifyContent: "space-between" },
  heroTop: { padding: 16 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  heroBody: { padding: 20, gap: 10 },
  categoryPill: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  categoryText: { fontSize: 10, fontWeight: "900", letterSpacing: 0.5 },
  heroTitle: { color: "#fff", fontSize: 22, fontWeight: "900", lineHeight: 30 },
  heroMeta: { color: "#CBD5E1", fontSize: 12, fontWeight: "600" },
  body: { fontSize: 15, lineHeight: 26 },
});
