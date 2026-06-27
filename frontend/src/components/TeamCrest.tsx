import React from "react";
import { View, Text, StyleSheet, ViewStyle } from "react-native";
import { useApp } from "@/src/context/AppContext";

interface Props {
  teamId: string;
  name: string;
  size?: number;
  color?: string;
}

// Local crest: colored circle with team short code/initials. Premium, brand-consistent.
const SHORTS: Record<string, string> = {};

export const TeamCrest: React.FC<Props> = ({ teamId, name, size = 40, color }) => {
  const { colors } = useApp();
  const bg = color || colors.surfaceTertiary;

  // Pick first 2-3 chars (handles Arabic too)
  const initials = (SHORTS[teamId] || name || "?").slice(0, 3);

  const containerStyle: ViewStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor: bg,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  };

  // contrast: choose white if bg is dark-ish
  const isDarkBg = isColorDark(bg);
  const textColor = isDarkBg ? "#FFFFFF" : "#0F172A";

  return (
    <View style={containerStyle}>
      <Text style={[styles.text, { color: textColor, fontSize: size * 0.32 }]} numberOfLines={1}>
        {initials}
      </Text>
    </View>
  );
};

function isColorDark(hex: string): boolean {
  const c = hex.replace("#", "");
  if (c.length < 6) return true;
  const r = parseInt(c.substring(0, 2), 16);
  const g = parseInt(c.substring(2, 4), 16);
  const b = parseInt(c.substring(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum < 0.55;
}

const styles = StyleSheet.create({
  text: {
    fontWeight: "800",
    letterSpacing: 0.5,
  },
});
