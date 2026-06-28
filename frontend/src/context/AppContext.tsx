import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { I18nManager } from "react-native";

export type ThemeMode = "dark" | "light";
export type Language = "ar" | "en";

export const COLORS = {
  light: {
    surface: "#F8FAFC",
    onSurface: "#0F172A",
    surfaceSecondary: "#FFFFFF",
    onSurfaceSecondary: "#475569",
    surfaceTertiary: "#F1F5F9",
    onSurfaceTertiary: "#64748B",
    brand: "#00C853",
    brandPrimary: "#00C853",
    onBrandPrimary: "#FFFFFF",
    brandTertiary: "#D1FAE5",
    onBrandTertiary: "#064E3B",
    success: "#10B981",
    warning: "#F59E0B",
    error: "#EF4444",
    info: "#3B82F6",
    border: "#E2E8F0",
    borderStrong: "#CBD5E1",
    divider: "#E2E8F0",
    live: "#EF4444",
  },
  dark: {
    surface: "#050914",
    onSurface: "#F8FAFC",
    surfaceSecondary: "#0F172A",
    onSurfaceSecondary: "#94A3B8",
    surfaceTertiary: "#1E293B",
    onSurfaceTertiary: "#CBD5E1",
    brand: "#00E676",
    brandPrimary: "#00E676",
    onBrandPrimary: "#022C22",
    brandTertiary: "#064E3B",
    onBrandTertiary: "#6EE7B7",
    success: "#10B981",
    warning: "#F59E0B",
    error: "#EF4444",
    info: "#3B82F6",
    border: "#1E293B",
    borderStrong: "#334155",
    divider: "#1E293B",
    live: "#FF4D4F",
  },
};

export type ColorScheme = typeof COLORS.dark;

const STR = {
  ar: {
    appName: "الصافرة",
    tagline: "رفيقك الكروي المتكامل",
    home: "الرئيسية",
    matches: "المباريات",
    news: "الأخبار",
    stats: "الإحصائيات",
    settings: "المزيد",
    live: "مباشر",
    upcoming: "قادمة",
    finished: "منتهية",
    today: "اليوم",
    yesterday: "أمس",
    tomorrow: "غداً",
    topMatches: "أبرز المباريات",
    latestNews: "أحدث الأخبار",
    seeAll: "عرض الكل",
    standings: "الترتيب",
    scorers: "الهدافون",
    lineups: "التشكيلات",
    events: "الأحداث",
    matchStats: "إحصائيات المباراة",
    possession: "الاستحواذ",
    shots: "التسديدات",
    shotsOnTarget: "تسديدات على المرمى",
    corners: "ركنيات",
    fouls: "أخطاء",
    goals: "أهداف",
    assists: "تمريرات حاسمة",
    played: "لعب",
    won: "ف",
    drawn: "ت",
    lost: "خ",
    gf: "له",
    ga: "عليه",
    points: "نقاط",
    rank: "#",
    team: "الفريق",
    player: "اللاعب",
    matchesPlayed: "م",
    breaking: "عاجل",
    transfer: "انتقالات",
    analysis: "تحليل",
    all: "الكل",
    appearance: "المظهر",
    language: "اللغة",
    darkMode: "الوضع الداكن",
    lightMode: "الوضع الفاتح",
    arabic: "العربية",
    english: "الإنجليزية",
    about: "عن التطبيق",
    notifications: "الإشعارات",
    favoriteTeams: "الفرق المفضلة",
    favoriteLeagues: "الدوريات المفضلة",
    selectLeague: "اختر الدوري",
    noMatches: "لا توجد مباريات",
    noMatchesDesc: "لا توجد مباريات في الوقت الحالي",
    loading: "جاري التحميل...",
    error: "حدث خطأ",
    retry: "إعادة المحاولة",
    readMore: "اقرأ المزيد",
    minute: "د",
    versus: "ضد",
    finishedShort: "انتهت",
    vs: "VS",
    aboutText: "تطبيق Whistle هو رفيقك الكروي المتكامل المجاني بالكامل. نتائج فورية، إحصائيات دقيقة، وأخبار موثوقة في بيئة نظيفة وقابلة للتخصيص بالكامل.",
    notificationsHint: "الإشعارات تتطلب نشر التطبيق على جهاز حقيقي.",
    version: "الإصدار",
    favorites: "المفضلة",
    selectFavorites: "اختر مفضلاتك",
    selectFavoritesDesc: "اختر فرقك ودوريّاتك المفضلة لتخصيص الموجز",
    save: "حفظ",
    compare: "مقارنة",
    comparePlayers: "مقارنة لاعبين",
    compareTeams: "مقارنة فرق",
    players: "اللاعبون",
    teams: "الفرق",
    yourFavoriteMatches: "مبارياتك المفضلة",
    addFavorites: "أضف فرقاً مفضلة لرؤيتها هنا",
    forYou: "مخصص لك",
    filters: "فلاتر",
    date: "التاريخ",
    selectDate: "اختر تاريخاً",
    selectFavorites_long: "اختر مفضلاتك",
    clear: "مسح",
    apply: "تطبيق",
    swap: "تبديل",
  },
  en: {
    appName: "Whistle",
    tagline: "Your complete football companion",
    home: "Home",
    matches: "Matches",
    news: "News",
    stats: "Stats",
    settings: "More",
    live: "Live",
    upcoming: "Upcoming",
    finished: "Finished",
    today: "Today",
    yesterday: "Yesterday",
    tomorrow: "Tomorrow",
    topMatches: "Top Matches",
    latestNews: "Latest News",
    seeAll: "See All",
    standings: "Standings",
    scorers: "Top Scorers",
    lineups: "Lineups",
    events: "Events",
    matchStats: "Match Stats",
    possession: "Possession",
    shots: "Shots",
    shotsOnTarget: "On Target",
    corners: "Corners",
    fouls: "Fouls",
    goals: "Goals",
    assists: "Assists",
    played: "P",
    won: "W",
    drawn: "D",
    lost: "L",
    gf: "GF",
    ga: "GA",
    points: "Pts",
    rank: "#",
    team: "Team",
    player: "Player",
    matchesPlayed: "M",
    breaking: "Breaking",
    transfer: "Transfers",
    analysis: "Analysis",
    all: "All",
    appearance: "Appearance",
    language: "Language",
    darkMode: "Dark Mode",
    lightMode: "Light Mode",
    arabic: "العربية",
    english: "English",
    about: "About",
    notifications: "Notifications",
    favoriteTeams: "Favorite Teams",
    favoriteLeagues: "Favorite Leagues",
    selectLeague: "Select League",
    noMatches: "No Matches",
    noMatchesDesc: "There are no matches right now",
    loading: "Loading...",
    error: "Something went wrong",
    retry: "Retry",
    readMore: "Read more",
    minute: "'",
    versus: "vs",
    finishedShort: "FT",
    vs: "VS",
    aboutText: "Whistle is your complete football companion — 100% free. Instant results, accurate statistics, and trusted news in a clean and fully customizable environment.",
    notificationsHint: "Notifications require a real-device deployment.",
    version: "Version",
    favorites: "Favorites",
    selectFavorites: "Pick your favorites",
    selectFavoritesDesc: "Choose your favorite teams and leagues to personalize your feed",
    save: "Save",
    compare: "Compare",
    comparePlayers: "Compare Players",
    compareTeams: "Compare Teams",
    players: "Players",
    teams: "Teams",
    yourFavoriteMatches: "Your favorite matches",
    addFavorites: "Add favorite teams to see them here",
    forYou: "For You",
    filters: "Filters",
    date: "Date",
    selectDate: "Select date",
    selectFavorites_long: "Select your favorites",
    clear: "Clear",
    apply: "Apply",
    swap: "Swap",
  },
};

export type StringKey = keyof typeof STR.ar;

type AppCtx = {
  theme: ThemeMode;
  language: Language;
  colors: ColorScheme;
  isRTL: boolean;
  t: (k: StringKey) => string;
  setTheme: (t: ThemeMode) => void;
  setLanguage: (l: Language) => void;
  toggleTheme: () => void;
};

const Ctx = createContext<AppCtx | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const [language, setLanguageState] = useState<Language>("ar");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const t = (await AsyncStorage.getItem("@theme")) as ThemeMode | null;
        const l = (await AsyncStorage.getItem("@language")) as Language | null;
        if (t) setThemeState(t);
        if (l) setLanguageState(l);
      } catch {}
      setHydrated(true);
    })();
  }, []);

  const setTheme = useCallback((t: ThemeMode) => {
    setThemeState(t);
    AsyncStorage.setItem("@theme", t).catch(() => {});
  }, []);

  const setLanguage = useCallback((l: Language) => {
    setLanguageState(l);
    AsyncStorage.setItem("@language", l).catch(() => {});
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  const t = useCallback((k: StringKey) => STR[language][k] ?? k, [language]);

  const value = useMemo<AppCtx>(() => ({
    theme,
    language,
    colors: COLORS[theme],
    isRTL: language === "ar",
    t,
    setTheme,
    setLanguage,
    toggleTheme,
  }), [theme, language, t, setTheme, setLanguage, toggleTheme]);

  // Manage RTL via app-level layout direction (we control flexDirection ourselves)
  useEffect(() => {
    if (I18nManager.isRTL !== (language === "ar")) {
      // We don't force reload; we handle RTL through flexDirection manually
    }
  }, [language]);

  if (!hydrated) return null;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export const useApp = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
};

export const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || "";
export const API = `${BACKEND_URL}/api`;
