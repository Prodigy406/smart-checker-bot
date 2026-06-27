import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { TeamCrest } from "@/src/components/TeamCrest";
import { useApp } from "@/src/context/AppContext";
import { Match } from "@/src/lib/api";
import dayjs from "dayjs";

interface Props {
  match: Match;
  onPress?: () => void;
  testID?: string;
}

export const MatchCard: React.FC<Props> = ({ match, onPress, testID }) => {
  const { colors, language, t, isRTL } = useApp();
  const homeName = language === "ar" ? match.home_team.name_ar : match.home_team.name_en;
  const awayName = language === "ar" ? match.away_team.name_ar : match.away_team.name_en;

  const isLive = match.status === "live";
  const isFinished = match.status === "finished";

  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      {/* Top row: status indicator */}
      <View style={styles.headerRow}>
        {isLive ? (
          <View style={[styles.liveBadge, { backgroundColor: colors.live }]}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>{t("live")} {match.minute}{t("minute")}</Text>
          </View>
        ) : isFinished ? (
          <View style={[styles.statusPill, { backgroundColor: colors.surfaceTertiary }]}>
            <Text style={[styles.statusText, { color: colors.onSurfaceTertiary }]}>{t("finishedShort")}</Text>
          </View>
        ) : (
          <View style={[styles.statusPill, { backgroundColor: colors.surfaceTertiary }]}>
            <Text style={[styles.statusText, { color: colors.onSurfaceTertiary }]}>
              {dayjs(match.kickoff).format("HH:mm")}
            </Text>
          </View>
        )}
        <Text style={[styles.leagueLabel, { color: colors.onSurfaceTertiary }]} numberOfLines={1}>
          {language === "ar" ? match.league.name_ar : match.league.name_en}
        </Text>
      </View>

      {/* Teams row */}
      <View style={[styles.teamsRow, isRTL && styles.rowRTL]}>
        <View style={styles.teamBlock}>
          <TeamCrest teamId={match.home_team.id} name={match.home_team.short} color={match.home_team.color} size={44} />
          <Text style={[styles.teamName, { color: colors.onSurface }]} numberOfLines={2}>{homeName}</Text>
        </View>

        <View style={styles.scoreBlock}>
          {isLive || isFinished ? (
            <Text style={[styles.score, { color: isLive ? colors.brand : colors.onSurface }]}>
              {match.home_score} - {match.away_score}
            </Text>
          ) : (
            <Text style={[styles.vsText, { color: colors.onSurfaceTertiary }]}>{t("vs")}</Text>
          )}
        </View>

        <View style={styles.teamBlock}>
          <TeamCrest teamId={match.away_team.id} name={match.away_team.short} color={match.away_team.color} size={44} />
          <Text style={[styles.teamName, { color: colors.onSurface }]} numberOfLines={2}>{awayName}</Text>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    gap: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#fff",
  },
  liveText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "800",
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusText: { fontSize: 11, fontWeight: "700" },
  leagueLabel: {
    fontSize: 11,
    fontWeight: "600",
    flex: 1,
    textAlign: "right",
  },
  teamsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowRTL: {
    flexDirection: "row-reverse",
  },
  teamBlock: {
    flex: 1,
    alignItems: "center",
    gap: 8,
  },
  teamName: {
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
    minHeight: 32,
  },
  scoreBlock: {
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 70,
  },
  score: {
    fontSize: 26,
    fontWeight: "900",
    letterSpacing: 1,
  },
  vsText: {
    fontSize: 14,
    fontWeight: "700",
  },
});
