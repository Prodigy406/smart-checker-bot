import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Switch } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "@/src/context/AppContext";
import { useFavorites } from "@/src/context/FavoritesContext";
import { useRouter } from "expo-router";

export default function SettingsScreen() {
  const { colors, t, language, setLanguage, theme, setTheme, isRTL } = useApp();
  const fav = useFavorites();
  const router = useRouter();

  const NavRow = ({ icon, label, badge, onPress, testID }: { icon: any; label: string; badge?: string; onPress: () => void; testID?: string }) => (
    <Pressable
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, flexDirection: isRTL ? "row-reverse" : "row", opacity: pressed ? 0.85 : 1 },
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: colors.surfaceTertiary }]}>
        <Ionicons name={icon} size={18} color={colors.brandPrimary} />
      </View>
      <Text style={[styles.rowLabel, { color: colors.onSurface, textAlign: isRTL ? "right" : "left" }]}>{label}</Text>
      {badge ? (
        <View style={[styles.badge, { backgroundColor: colors.brandPrimary }]}>
          <Text style={{ color: colors.onBrandPrimary, fontSize: 11, fontWeight: "900" }}>{badge}</Text>
        </View>
      ) : null}
      <Ionicons name={isRTL ? "chevron-back" : "chevron-forward"} size={18} color={colors.onSurfaceTertiary} />
    </Pressable>
  );

  const Row = ({ icon, label, right, testID }: { icon: any; label: string; right?: React.ReactNode; testID?: string }) => (
    <View
      style={[styles.row, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, flexDirection: isRTL ? "row-reverse" : "row" }]}
      testID={testID}
    >
      <View style={[styles.iconWrap, { backgroundColor: colors.surfaceTertiary }]}>
        <Ionicons name={icon} size={18} color={colors.brandPrimary} />
      </View>
      <Text style={[styles.rowLabel, { color: colors.onSurface, textAlign: isRTL ? "right" : "left" }]}>{label}</Text>
      <View>{right}</View>
    </View>
  );

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <View style={{ marginBottom: 18 }}>
      <Text style={[styles.sectionTitle, { color: colors.onSurfaceTertiary, textAlign: isRTL ? "right" : "left" }]}>
        {title.toUpperCase()}
      </Text>
      <View style={{ gap: 10 }}>{children}</View>
    </View>
  );

  return (
    <SafeAreaView style={[{ flex: 1, backgroundColor: colors.surface }]} edges={["top"]} testID="settings-screen">
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.onSurface }]}>{t("settings")}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {/* Brand card */}
        <View style={[styles.brandCard, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
          <View style={[styles.brandIcon, { backgroundColor: colors.brandPrimary }]}>
            <Ionicons name="football" size={28} color={colors.onBrandPrimary} />
          </View>
          <View style={{ flex: 1, marginStart: 12 }}>
            <Text style={{ color: colors.onSurface, fontSize: 20, fontWeight: "900" }}>{t("appName")}</Text>
            <Text style={{ color: colors.onSurfaceSecondary, fontSize: 12, marginTop: 2 }}>{t("tagline")}</Text>
          </View>
        </View>

        <Section title={t("favorites")}>
          <NavRow
            icon="star"
            label={t("favoriteTeams") + " & " + t("favoriteLeagues")}
            badge={fav.hasFavorites ? String(fav.teams.length + fav.leagues.length) : undefined}
            onPress={() => router.push("/favorites")}
            testID="nav-favorites"
          />
          <NavRow
            icon="git-compare"
            label={t("compare")}
            onPress={() => router.push("/compare")}
            testID="nav-compare"
          />
        </Section>

        <Section title={t("appearance")}>
          <Row
            icon="language"
            label={t("language")}
            right={
              <View style={[styles.segment, { backgroundColor: colors.surfaceTertiary }]}>
                <Pressable
                  testID="lang-ar"
                  onPress={() => setLanguage("ar")}
                  style={[styles.segmentBtn, language === "ar" && { backgroundColor: colors.brandPrimary }]}
                >
                  <Text style={{ color: language === "ar" ? colors.onBrandPrimary : colors.onSurface, fontWeight: "800", fontSize: 12 }}>
                    AR
                  </Text>
                </Pressable>
                <Pressable
                  testID="lang-en"
                  onPress={() => setLanguage("en")}
                  style={[styles.segmentBtn, language === "en" && { backgroundColor: colors.brandPrimary }]}
                >
                  <Text style={{ color: language === "en" ? colors.onBrandPrimary : colors.onSurface, fontWeight: "800", fontSize: 12 }}>
                    EN
                  </Text>
                </Pressable>
              </View>
            }
            testID="settings-language"
          />
          <Row
            icon={theme === "dark" ? "moon" : "sunny"}
            label={theme === "dark" ? t("darkMode") : t("lightMode")}
            right={
              <Switch
                value={theme === "dark"}
                onValueChange={(v) => setTheme(v ? "dark" : "light")}
                trackColor={{ false: colors.surfaceTertiary, true: colors.brandPrimary }}
                thumbColor="#fff"
                testID="theme-switch"
              />
            }
            testID="settings-theme"
          />
        </Section>

        <Section title={t("notifications")}>
          <View style={[styles.row, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <View style={[styles.iconWrap, { backgroundColor: colors.surfaceTertiary }]}>
              <Ionicons name="notifications" size={18} color={colors.brandPrimary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.onSurface, fontSize: 14, fontWeight: "700", textAlign: isRTL ? "right" : "left" }}>
                {t("notifications")}
              </Text>
              <Text style={{ color: colors.onSurfaceTertiary, fontSize: 11, marginTop: 4, textAlign: isRTL ? "right" : "left" }}>
                {t("notificationsHint")}
              </Text>
            </View>
          </View>
        </Section>

        <Section title={t("about")}>
          <View style={[styles.aboutCard, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
            <Text style={{ color: colors.onSurfaceSecondary, fontSize: 13, lineHeight: 21, textAlign: isRTL ? "right" : "left" }}>
              {t("aboutText")}
            </Text>
            <View style={{ marginTop: 12, flexDirection: isRTL ? "row-reverse" : "row", justifyContent: "space-between" }}>
              <Text style={{ color: colors.onSurfaceTertiary, fontSize: 11 }}>{t("version")}</Text>
              <Text style={{ color: colors.onSurfaceTertiary, fontSize: 11, fontWeight: "700" }}>1.0.0</Text>
            </View>
          </View>
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingBottom: 12, paddingTop: 6, borderBottomWidth: 1 },
  headerTitle: { fontSize: 26, fontWeight: "900" },
  brandCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 18,
  },
  brandIcon: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  sectionTitle: { fontSize: 11, fontWeight: "800", letterSpacing: 1, marginBottom: 8, marginTop: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  iconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rowLabel: { flex: 1, fontSize: 14, fontWeight: "700" },
  segment: { flexDirection: "row", padding: 3, borderRadius: 999, gap: 2 },
  segmentBtn: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, minWidth: 38, alignItems: "center" },
  aboutCard: { padding: 14, borderRadius: 14, borderWidth: 1 },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    minWidth: 24,
    alignItems: "center",
  },
});
