import React from "react";
import { ScrollView, Pressable, Text, StyleSheet, View } from "react-native";
import { useApp } from "@/src/context/AppContext";

export type ChipItem = { key: string; label: string };

interface Props {
  items: ChipItem[];
  active: string;
  onChange: (key: string) => void;
  testIDPrefix?: string;
}

export const FilterChipsRow: React.FC<Props> = ({ items, active, onChange, testIDPrefix = "chip" }) => {
  const { colors, isRTL } = useApp();

  return (
    <View style={[styles.wrapper, { backgroundColor: colors.surface }]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.content, { flexDirection: isRTL ? "row-reverse" : "row" }]}
      >
        {items.map((it) => {
          const isActive = it.key === active;
          return (
            <Pressable
              key={it.key}
              testID={`${testIDPrefix}-${it.key}`}
              onPress={() => onChange(it.key)}
              style={[
                styles.chip,
                {
                  backgroundColor: isActive ? colors.brandPrimary : colors.surfaceTertiary,
                  borderColor: isActive ? colors.brandPrimary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: isActive ? colors.onBrandPrimary : colors.onSurface },
                ]}
                numberOfLines={1}
              >
                {it.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    height: 56,
    justifyContent: "center",
  },
  content: {
    gap: 8,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  chip: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    flexShrink: 0,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "700",
  },
});
