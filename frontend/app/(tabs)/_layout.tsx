import React from "react";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Platform } from "react-native";
import { useApp } from "@/src/context/AppContext";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

const tabIcon = (focused: boolean, name: IconName, activeColor: string, inactiveColor: string) => (
  <Ionicons name={name} size={22} color={focused ? activeColor : inactiveColor} />
);

export default function TabsLayout() {
  const { colors, t } = useApp();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brandPrimary,
        tabBarInactiveTintColor: colors.onSurfaceTertiary,
        tabBarStyle: {
          backgroundColor: colors.surfaceSecondary,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: Platform.OS === "ios" ? 86 : 64,
          paddingBottom: Platform.OS === "ios" ? 28 : 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("home"),
          tabBarIcon: ({ focused }) => tabIcon(focused, "home", colors.brandPrimary, colors.onSurfaceTertiary),
          tabBarTestID: "tab-home",
        }}
      />
      <Tabs.Screen
        name="matches"
        options={{
          title: t("matches"),
          tabBarIcon: ({ focused }) => tabIcon(focused, "football", colors.brandPrimary, colors.onSurfaceTertiary),
          tabBarTestID: "tab-matches",
        }}
      />
      <Tabs.Screen
        name="news"
        options={{
          title: t("news"),
          tabBarIcon: ({ focused }) => tabIcon(focused, "newspaper", colors.brandPrimary, colors.onSurfaceTertiary),
          tabBarTestID: "tab-news",
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: t("stats"),
          tabBarIcon: ({ focused }) => tabIcon(focused, "stats-chart", colors.brandPrimary, colors.onSurfaceTertiary),
          tabBarTestID: "tab-stats",
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t("settings"),
          tabBarIcon: ({ focused }) => tabIcon(focused, "ellipsis-horizontal-circle", colors.brandPrimary, colors.onSurfaceTertiary),
          tabBarTestID: "tab-settings",
        }}
      />
    </Tabs>
  );
}
