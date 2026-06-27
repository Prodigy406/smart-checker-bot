from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env', override=True)

from services import sportapi7 as sa7

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="Al-Safara API")
api_router = APIRouter(prefix="/api")

# ---------------- DATA (Mock football data) ----------------

LEAGUES = [
    {"id": "wc", "name_ar": "كأس العالم", "name_en": "FIFA World Cup", "country_ar": "العالم", "country_en": "World", "color": "#D20A11"},
    {"id": "spl", "name_ar": "دوري روشن السعودي", "name_en": "Saudi Pro League", "country_ar": "السعودية", "country_en": "Saudi Arabia", "color": "#0E7C3A"},
    {"id": "epl", "name_ar": "الدوري الإنجليزي الممتاز", "name_en": "Premier League", "country_ar": "إنجلترا", "country_en": "England", "color": "#3D195B"},
    {"id": "laliga", "name_ar": "الدوري الإسباني", "name_en": "La Liga", "country_ar": "إسبانيا", "country_en": "Spain", "color": "#EE8707"},
    {"id": "ucl", "name_ar": "دوري أبطال أوروبا", "name_en": "UEFA Champions League", "country_ar": "أوروبا", "country_en": "Europe", "color": "#1F4E9D"},
    {"id": "seriea", "name_ar": "الدوري الإيطالي", "name_en": "Serie A", "country_ar": "إيطاليا", "country_en": "Italy", "color": "#0066A2"},
    {"id": "egy", "name_ar": "الدوري المصري الممتاز", "name_en": "Egyptian Premier League", "country_ar": "مصر", "country_en": "Egypt", "color": "#CE1126"},
]

TEAMS = {
    # Saudi Pro League
    "alhilal": {"id": "alhilal", "name_ar": "الهلال", "name_en": "Al-Hilal", "short": "HIL", "color": "#1E40AF", "league": "spl"},
    "alnassr": {"id": "alnassr", "name_ar": "النصر", "name_en": "Al-Nassr", "short": "NSR", "color": "#FACC15", "league": "spl"},
    "alittihad": {"id": "alittihad", "name_ar": "الاتحاد", "name_en": "Al-Ittihad", "short": "ITT", "color": "#FBBF24", "league": "spl"},
    "alahli": {"id": "alahli", "name_ar": "الأهلي", "name_en": "Al-Ahli", "short": "AHL", "color": "#15803D", "league": "spl"},
    "alshabab": {"id": "alshabab", "name_ar": "الشباب", "name_en": "Al-Shabab", "short": "SHB", "color": "#F8FAFC", "league": "spl"},
    "alfateh": {"id": "alfateh", "name_ar": "الفتح", "name_en": "Al-Fateh", "short": "FTH", "color": "#7E22CE", "league": "spl"},
    # Premier League
    "mancity": {"id": "mancity", "name_ar": "مانشستر سيتي", "name_en": "Manchester City", "short": "MCI", "color": "#6CABDD", "league": "epl"},
    "arsenal": {"id": "arsenal", "name_ar": "أرسنال", "name_en": "Arsenal", "short": "ARS", "color": "#EF0107", "league": "epl"},
    "liverpool": {"id": "liverpool", "name_ar": "ليفربول", "name_en": "Liverpool", "short": "LIV", "color": "#C8102E", "league": "epl"},
    "chelsea": {"id": "chelsea", "name_ar": "تشيلسي", "name_en": "Chelsea", "short": "CHE", "color": "#034694", "league": "epl"},
    "manunited": {"id": "manunited", "name_ar": "مانشستر يونايتد", "name_en": "Manchester United", "short": "MUN", "color": "#DA291C", "league": "epl"},
    "tottenham": {"id": "tottenham", "name_ar": "توتنهام", "name_en": "Tottenham", "short": "TOT", "color": "#132257", "league": "epl"},
    # La Liga
    "realmadrid": {"id": "realmadrid", "name_ar": "ريال مدريد", "name_en": "Real Madrid", "short": "RMA", "color": "#FEBE10", "league": "laliga"},
    "barcelona": {"id": "barcelona", "name_ar": "برشلونة", "name_en": "Barcelona", "short": "BAR", "color": "#A50044", "league": "laliga"},
    "atletico": {"id": "atletico", "name_ar": "أتلتيكو مدريد", "name_en": "Atlético Madrid", "short": "ATM", "color": "#CE3524", "league": "laliga"},
    "sevilla": {"id": "sevilla", "name_ar": "إشبيلية", "name_en": "Sevilla", "short": "SEV", "color": "#D60000", "league": "laliga"},
    # Serie A
    "inter": {"id": "inter", "name_ar": "إنتر ميلان", "name_en": "Inter Milan", "short": "INT", "color": "#0A4595", "league": "seriea"},
    "milan": {"id": "milan", "name_ar": "إيه سي ميلان", "name_en": "AC Milan", "short": "MIL", "color": "#FB090B", "league": "seriea"},
    "juventus": {"id": "juventus", "name_ar": "يوفنتوس", "name_en": "Juventus", "short": "JUV", "color": "#000000", "league": "seriea"},
    "napoli": {"id": "napoli", "name_ar": "نابولي", "name_en": "Napoli", "short": "NAP", "color": "#0E78B5", "league": "seriea"},
    # Egypt
    "ahly": {"id": "ahly", "name_ar": "الأهلي المصري", "name_en": "Al-Ahly", "short": "AHL", "color": "#CE1126", "league": "egy"},
    "zamalek": {"id": "zamalek", "name_ar": "الزمالك", "name_en": "Zamalek", "short": "ZAM", "color": "#FFFFFF", "league": "egy"},
    "pyramids": {"id": "pyramids", "name_ar": "بيراميدز", "name_en": "Pyramids FC", "short": "PYR", "color": "#0E7C3A", "league": "egy"},
}

def now_utc():
    return datetime.now(timezone.utc)

def iso(dt: datetime) -> str:
    return dt.replace(tzinfo=timezone.utc).isoformat() if dt.tzinfo is None else dt.isoformat()

_NOW = now_utc()

MATCHES = [
    # LIVE matches
    {"id": "m1", "league_id": "spl", "home": "alhilal", "away": "alnassr", "kickoff": iso(_NOW - timedelta(minutes=58)),
     "status": "live", "minute": 58, "home_score": 2, "away_score": 1, "venue_ar": "ملعب الأول بارك", "venue_en": "Kingdom Arena",
     "events": [
        {"minute": 12, "type": "goal", "team": "alhilal", "player_ar": "ميتروفيتش", "player_en": "Mitrović"},
        {"minute": 27, "type": "yellow", "team": "alnassr", "player_ar": "كاسيميرو", "player_en": "Brozović"},
        {"minute": 34, "type": "goal", "team": "alnassr", "player_ar": "رونالدو", "player_en": "C. Ronaldo"},
        {"minute": 56, "type": "goal", "team": "alhilal", "player_ar": "نيمار", "player_en": "Neymar"},
     ],
     "stats": {"possession": [58, 42], "shots": [12, 8], "shots_on_target": [6, 3], "corners": [5, 2], "fouls": [9, 11]}},
    {"id": "m2", "league_id": "epl", "home": "arsenal", "away": "liverpool", "kickoff": iso(_NOW - timedelta(minutes=33)),
     "status": "live", "minute": 33, "home_score": 1, "away_score": 1, "venue_ar": "ملعب الإمارات", "venue_en": "Emirates Stadium",
     "events": [
        {"minute": 15, "type": "goal", "team": "arsenal", "player_ar": "ساكا", "player_en": "Saka"},
        {"minute": 28, "type": "goal", "team": "liverpool", "player_ar": "صلاح", "player_en": "M. Salah"},
     ],
     "stats": {"possession": [51, 49], "shots": [6, 7], "shots_on_target": [3, 2], "corners": [3, 4], "fouls": [5, 6]}},
    {"id": "m3", "league_id": "laliga", "home": "realmadrid", "away": "barcelona", "kickoff": iso(_NOW - timedelta(minutes=78)),
     "status": "live", "minute": 78, "home_score": 3, "away_score": 2, "venue_ar": "سانتياغو برنابيو", "venue_en": "Santiago Bernabéu",
     "events": [
        {"minute": 8, "type": "goal", "team": "realmadrid", "player_ar": "فينيسيوس", "player_en": "Vinícius Jr."},
        {"minute": 22, "type": "goal", "team": "barcelona", "player_ar": "ليفاندوفسكي", "player_en": "Lewandowski"},
        {"minute": 41, "type": "goal", "team": "realmadrid", "player_ar": "بيلينغهام", "player_en": "Bellingham"},
        {"minute": 64, "type": "goal", "team": "barcelona", "player_ar": "يامال", "player_en": "Yamal"},
        {"minute": 72, "type": "goal", "team": "realmadrid", "player_ar": "مبابي", "player_en": "Mbappé"},
     ],
     "stats": {"possession": [47, 53], "shots": [14, 13], "shots_on_target": [7, 5], "corners": [4, 6], "fouls": [12, 10]}},
    # UPCOMING
    {"id": "m4", "league_id": "epl", "home": "mancity", "away": "chelsea", "kickoff": iso(_NOW + timedelta(hours=3)),
     "status": "upcoming", "minute": 0, "home_score": 0, "away_score": 0, "venue_ar": "ملعب الاتحاد", "venue_en": "Etihad Stadium"},
    {"id": "m5", "league_id": "epl", "home": "manunited", "away": "tottenham", "kickoff": iso(_NOW + timedelta(hours=5, minutes=30)),
     "status": "upcoming", "minute": 0, "home_score": 0, "away_score": 0, "venue_ar": "أولد ترافورد", "venue_en": "Old Trafford"},
    {"id": "m6", "league_id": "spl", "home": "alittihad", "away": "alahli", "kickoff": iso(_NOW + timedelta(hours=2)),
     "status": "upcoming", "minute": 0, "home_score": 0, "away_score": 0, "venue_ar": "ملعب الإنماء", "venue_en": "Al-Inma'a Stadium"},
    {"id": "m7", "league_id": "ucl", "home": "mancity", "away": "realmadrid", "kickoff": iso(_NOW + timedelta(days=1, hours=2)),
     "status": "upcoming", "minute": 0, "home_score": 0, "away_score": 0, "venue_ar": "ملعب الاتحاد", "venue_en": "Etihad Stadium"},
    {"id": "m8", "league_id": "seriea", "home": "inter", "away": "milan", "kickoff": iso(_NOW + timedelta(days=1, hours=4)),
     "status": "upcoming", "minute": 0, "home_score": 0, "away_score": 0, "venue_ar": "سان سيرو", "venue_en": "San Siro"},
    {"id": "m9", "league_id": "egy", "home": "ahly", "away": "zamalek", "kickoff": iso(_NOW + timedelta(days=2)),
     "status": "upcoming", "minute": 0, "home_score": 0, "away_score": 0, "venue_ar": "ستاد القاهرة الدولي", "venue_en": "Cairo International Stadium"},
    # FINISHED
    {"id": "m10", "league_id": "epl", "home": "liverpool", "away": "chelsea", "kickoff": iso(_NOW - timedelta(days=1)),
     "status": "finished", "minute": 90, "home_score": 2, "away_score": 0, "venue_ar": "أنفيلد", "venue_en": "Anfield",
     "events": [
        {"minute": 23, "type": "goal", "team": "liverpool", "player_ar": "صلاح", "player_en": "M. Salah"},
        {"minute": 67, "type": "goal", "team": "liverpool", "player_ar": "نونيز", "player_en": "Núñez"},
     ],
     "stats": {"possession": [55, 45], "shots": [15, 9], "shots_on_target": [7, 3], "corners": [6, 3], "fouls": [11, 13]}},
    {"id": "m11", "league_id": "laliga", "home": "atletico", "away": "sevilla", "kickoff": iso(_NOW - timedelta(days=1, hours=3)),
     "status": "finished", "minute": 90, "home_score": 1, "away_score": 1, "venue_ar": "متروبوليتانو", "venue_en": "Metropolitano"},
    {"id": "m12", "league_id": "spl", "home": "alshabab", "away": "alfateh", "kickoff": iso(_NOW - timedelta(days=2)),
     "status": "finished", "minute": 90, "home_score": 3, "away_score": 2, "venue_ar": "ملعب الشباب", "venue_en": "Al-Shabab Stadium"},
    {"id": "m13", "league_id": "seriea", "home": "juventus", "away": "napoli", "kickoff": iso(_NOW - timedelta(days=2, hours=5)),
     "status": "finished", "minute": 90, "home_score": 0, "away_score": 1, "venue_ar": "أليانز ستاديوم", "venue_en": "Allianz Stadium"},
]

NEWS = [
    {"id": "n1", "category": "breaking", "title_ar": "ميتروفيتش يقود الهلال للفوز في ديربي الرياض المثير", "title_en": "Mitrović leads Al-Hilal in thrilling Riyadh derby",
     "summary_ar": "هدفان حاسمان من المهاجم الصربي يمنحان الزعيم تقدماً مهماً في الديربي.",
     "summary_en": "Two decisive goals from the Serbian striker give Al-Hilal a vital lead in the derby.",
     "body_ar": "في مواجهة كروية ملتهبة على ملعب الأول بارك، تمكن نادي الهلال من تحقيق الفوز على غريمه التقليدي نادي النصر بنتيجة 2-1 في إطار منافسات دوري روشن السعودي. سجل المهاجم الصربي ميتروفيتش هدفين قاتلين قاد بهما فريقه إلى نتيجة مهمة تعزز موقفه في صدارة الترتيب.\n\nوكان رونالدو قد سجل هدف التعادل للنصر في الشوط الأول، قبل أن يعود نيمار ليصنع الفارق ويرتقي مع زملائه إلى منصة التتويج.",
     "body_en": "In a heated clash at Kingdom Arena, Al-Hilal defeated their traditional rivals Al-Nassr 2-1 in the Saudi Pro League. Serbian striker Mitrović scored two decisive goals to lead his team to a crucial result that strengthens their position at the top of the table.\n\nCristiano Ronaldo had equalized for Al-Nassr in the first half, before Neymar returned to make the difference.",
     "image": "https://images.pexels.com/photos/1657324/pexels-photo-1657324.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
     "published": iso(_NOW - timedelta(minutes=22)),
     "source_ar": "الصافرة", "source_en": "Al-Safara"},
    {"id": "n2", "category": "transfer", "title_ar": "مبابي يفتتح مشواره في ريال مدريد بصلصة كلاسيكية", "title_en": "Mbappé opens Real Madrid journey with classic flair",
     "summary_ar": "النجم الفرنسي يسجل هدفه الأول في الكلاسيكو ويعزز رصيد ريال مدريد.",
     "summary_en": "The French star scores his first El Clásico goal and boosts Real Madrid.",
     "body_ar": "ظهور أسطوري لكيليان مبابي أمام برشلونة في مباراة الكلاسيكو، حيث تمكن من تسجيل هدف رائع في الدقيقة 72 ليؤكد أن انضمامه إلى الميرنغي كان قراراً موفقاً. شارك بيلينغهام وفينيسيوس بشكل فعال في صناعة اللحظات الحاسمة.",
     "body_en": "A legendary appearance by Kylian Mbappé against Barcelona in El Clásico, scoring a brilliant goal in the 72nd minute. Bellingham and Vinícius were instrumental in creating decisive moments.",
     "image": "https://images.unsplash.com/photo-1551958219-acbc608c6377?w=940",
     "published": iso(_NOW - timedelta(hours=1, minutes=15)),
     "source_ar": "ماركا", "source_en": "Marca"},
    {"id": "n3", "category": "analysis", "title_ar": "تحليل: لماذا يبدو ليفربول هذا الموسم مختلفاً تماماً؟", "title_en": "Analysis: Why Liverpool look completely different this season",
     "summary_ar": "نظرة معمقة على تكتيكات الفريق الجديدة ودور صلاح الجديد.",
     "summary_en": "An in-depth look at the team's new tactics and Salah's evolving role.",
     "body_ar": "تحت قيادة المدرب الجديد، أصبح ليفربول أكثر صلابة دفاعياً مع الحفاظ على هويته الهجومية. محمد صلاح يلعب دوراً أعمق ويصنع الفرص بدلاً من إنهائها فقط.",
     "body_en": "Under the new manager, Liverpool have become defensively solid while maintaining their attacking identity. Mohamed Salah plays a deeper role, creating chances rather than just finishing them.",
     "image": "https://images.unsplash.com/photo-1770631070032-96792c844e73?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxOTB8MHwxfHNlYXJjaHwxfHxNb2hhbWVkJTIwU2FsYWglMjBMaXZlcnBvb2wlMjBmb290YmFsbCUyMHBsYXllcnxlbnwwfHx8fDE3ODI1ODExNjZ8MA&ixlib=rb-4.1.0&q=85&w=940",
     "published": iso(_NOW - timedelta(hours=3)),
     "source_ar": "الصافرة", "source_en": "Al-Safara"},
    {"id": "n4", "category": "breaking", "title_ar": "إصابة قوية تبعد نجم مانشستر سيتي عن الملاعب لأسابيع", "title_en": "Serious injury sidelines Manchester City star for weeks",
     "summary_ar": "ضربة موجعة لجوارديولا قبل مواجهة ريال مدريد في دوري الأبطال.",
     "summary_en": "A painful blow for Guardiola before facing Real Madrid in the Champions League.",
     "body_ar": "أعلن نادي مانشستر سيتي عن إصابة أحد نجومه البارزين بإصابة في عضلة الفخذ، مما سيؤدي إلى غيابه لمدة 3-4 أسابيع.",
     "body_en": "Manchester City have announced one of their stars is sidelined with a hamstring injury for 3-4 weeks.",
     "image": "https://images.pexels.com/photos/2570139/pexels-photo-2570139.jpeg?w=940",
     "published": iso(_NOW - timedelta(hours=5)),
     "source_ar": "بي بي سي سبورت", "source_en": "BBC Sport"},
    {"id": "n5", "category": "transfer", "title_ar": "صفقة الصيف: أرسنال يدخل في مفاوضات جادة مع نجم بايرن", "title_en": "Summer deal: Arsenal in serious talks with Bayern star",
     "summary_ar": "المدفعجية يسعون لتعزيز خط الوسط في الميركاتو القادم.",
     "summary_en": "The Gunners look to bolster their midfield in the upcoming window.",
     "body_ar": "تشير المصادر إلى أن أرسنال يقترب من حسم صفقة كبيرة لتدعيم خط الوسط استعداداً للنصف الثاني من الموسم.",
     "body_en": "Sources indicate Arsenal are close to a major midfield signing for the second half of the season.",
     "image": "https://images.pexels.com/photos/47730/the-ball-stadion-football-the-pitch-47730.jpeg?w=940",
     "published": iso(_NOW - timedelta(hours=8)),
     "source_ar": "ذا أتلتيك", "source_en": "The Athletic"},
    {"id": "n6", "category": "analysis", "title_ar": "أرقام الكلاسيكو: من أفضل لاعب في تاريخ المواجهات؟", "title_en": "El Clásico numbers: Who is the best player in this fixture's history?",
     "summary_ar": "إحصائيات شاملة عن أبرز الهدافين وصانعي اللعب في الكلاسيكو.",
     "summary_en": "Comprehensive stats on top scorers and playmakers in El Clásico.",
     "body_ar": "ميسي يتصدر قائمة الهدافين بفارق كبير، يتبعه رونالدو، بينما يحتل بنزيمة مكاناً مميزاً ضمن أفضل صانعي الأهداف.",
     "body_en": "Messi tops the scoring chart by a wide margin, followed by Ronaldo, while Benzema holds a special place among top assists.",
     "image": "https://images.pexels.com/photos/46798/the-ball-stadion-football-the-pitch-46798.jpeg?w=940",
     "published": iso(_NOW - timedelta(days=1)),
     "source_ar": "ESPN", "source_en": "ESPN"},
]

TOP_SCORERS = {
    "spl": [
        {"player_ar": "ألكسندر ميتروفيتش", "player_en": "A. Mitrović", "team": "alhilal", "goals": 18, "assists": 4, "matches": 14},
        {"player_ar": "كريستيانو رونالدو", "player_en": "C. Ronaldo", "team": "alnassr", "goals": 16, "assists": 3, "matches": 14},
        {"player_ar": "كريم بنزيمة", "player_en": "K. Benzema", "team": "alittihad", "goals": 12, "assists": 5, "matches": 13},
        {"player_ar": "فيرمينو", "player_en": "Firmino", "team": "alahli", "goals": 11, "assists": 6, "matches": 14},
        {"player_ar": "نيمار", "player_en": "Neymar", "team": "alhilal", "goals": 9, "assists": 8, "matches": 12},
    ],
    "epl": [
        {"player_ar": "إيرلينغ هالاند", "player_en": "E. Haaland", "team": "mancity", "goals": 19, "assists": 3, "matches": 16},
        {"player_ar": "محمد صلاح", "player_en": "M. Salah", "team": "liverpool", "goals": 15, "assists": 9, "matches": 16},
        {"player_ar": "بوكايو ساكا", "player_en": "B. Saka", "team": "arsenal", "goals": 11, "assists": 7, "matches": 15},
        {"player_ar": "هاري كين", "player_en": "H. Kane", "team": "tottenham", "goals": 10, "assists": 5, "matches": 14},
        {"player_ar": "كول بالمر", "player_en": "C. Palmer", "team": "chelsea", "goals": 9, "assists": 6, "matches": 15},
    ],
    "laliga": [
        {"player_ar": "كيليان مبابي", "player_en": "K. Mbappé", "team": "realmadrid", "goals": 17, "assists": 4, "matches": 15},
        {"player_ar": "روبرت ليفاندوفسكي", "player_en": "R. Lewandowski", "team": "barcelona", "goals": 14, "assists": 2, "matches": 15},
        {"player_ar": "جود بيلينغهام", "player_en": "J. Bellingham", "team": "realmadrid", "goals": 10, "assists": 8, "matches": 15},
        {"player_ar": "لامين يامال", "player_en": "L. Yamal", "team": "barcelona", "goals": 8, "assists": 9, "matches": 14},
        {"player_ar": "فينيسيوس جونيور", "player_en": "Vinícius Jr.", "team": "realmadrid", "goals": 8, "assists": 7, "matches": 14},
    ],
    "seriea": [
        {"player_ar": "لاوتارو مارتينيز", "player_en": "L. Martínez", "team": "inter", "goals": 13, "assists": 3, "matches": 15},
        {"player_ar": "رافاييل لياو", "player_en": "R. Leão", "team": "milan", "goals": 10, "assists": 6, "matches": 15},
        {"player_ar": "دوشان فلاهوفيتش", "player_en": "D. Vlahović", "team": "juventus", "goals": 9, "assists": 2, "matches": 14},
        {"player_ar": "خفيتشا كفاراتسخيليا", "player_en": "K. Kvaratskhelia", "team": "napoli", "goals": 8, "assists": 7, "matches": 15},
    ],
    "egy": [
        {"player_ar": "محمد شريف", "player_en": "M. Sherif", "team": "ahly", "goals": 12, "assists": 2, "matches": 14},
        {"player_ar": "حسين الشحات", "player_en": "H. El Shahat", "team": "ahly", "goals": 8, "assists": 5, "matches": 14},
        {"player_ar": "شيكابالا", "player_en": "Shikabala", "team": "zamalek", "goals": 6, "assists": 7, "matches": 13},
    ],
}

STANDINGS = {
    "spl": [
        {"team": "alhilal", "played": 14, "won": 12, "drawn": 1, "lost": 1, "gf": 38, "ga": 10, "points": 37},
        {"team": "alnassr", "played": 14, "won": 10, "drawn": 2, "lost": 2, "gf": 32, "ga": 14, "points": 32},
        {"team": "alittihad", "played": 13, "won": 9, "drawn": 2, "lost": 2, "gf": 28, "ga": 13, "points": 29},
        {"team": "alahli", "played": 14, "won": 8, "drawn": 3, "lost": 3, "gf": 26, "ga": 15, "points": 27},
        {"team": "alshabab", "played": 14, "won": 6, "drawn": 4, "lost": 4, "gf": 20, "ga": 18, "points": 22},
        {"team": "alfateh", "played": 14, "won": 4, "drawn": 5, "lost": 5, "gf": 16, "ga": 19, "points": 17},
    ],
    "epl": [
        {"team": "mancity", "played": 16, "won": 12, "drawn": 2, "lost": 2, "gf": 41, "ga": 14, "points": 38},
        {"team": "liverpool", "played": 16, "won": 11, "drawn": 3, "lost": 2, "gf": 36, "ga": 15, "points": 36},
        {"team": "arsenal", "played": 15, "won": 10, "drawn": 3, "lost": 2, "gf": 32, "ga": 13, "points": 33},
        {"team": "chelsea", "played": 15, "won": 8, "drawn": 4, "lost": 3, "gf": 26, "ga": 17, "points": 28},
        {"team": "tottenham", "played": 14, "won": 7, "drawn": 3, "lost": 4, "gf": 24, "ga": 19, "points": 24},
        {"team": "manunited", "played": 15, "won": 6, "drawn": 4, "lost": 5, "gf": 21, "ga": 20, "points": 22},
    ],
    "laliga": [
        {"team": "realmadrid", "played": 15, "won": 11, "drawn": 3, "lost": 1, "gf": 36, "ga": 12, "points": 36},
        {"team": "barcelona", "played": 15, "won": 10, "drawn": 2, "lost": 3, "gf": 33, "ga": 15, "points": 32},
        {"team": "atletico", "played": 15, "won": 9, "drawn": 3, "lost": 3, "gf": 27, "ga": 14, "points": 30},
        {"team": "sevilla", "played": 15, "won": 6, "drawn": 4, "lost": 5, "gf": 18, "ga": 17, "points": 22},
    ],
    "seriea": [
        {"team": "inter", "played": 15, "won": 11, "drawn": 2, "lost": 2, "gf": 32, "ga": 12, "points": 35},
        {"team": "milan", "played": 15, "won": 9, "drawn": 4, "lost": 2, "gf": 28, "ga": 14, "points": 31},
        {"team": "napoli", "played": 15, "won": 9, "drawn": 3, "lost": 3, "gf": 26, "ga": 15, "points": 30},
        {"team": "juventus", "played": 14, "won": 7, "drawn": 5, "lost": 2, "gf": 22, "ga": 13, "points": 26},
    ],
    "egy": [
        {"team": "ahly", "played": 14, "won": 11, "drawn": 2, "lost": 1, "gf": 30, "ga": 8, "points": 35},
        {"team": "pyramids", "played": 14, "won": 9, "drawn": 3, "lost": 2, "gf": 24, "ga": 11, "points": 30},
        {"team": "zamalek", "played": 14, "won": 8, "drawn": 4, "lost": 2, "gf": 22, "ga": 13, "points": 28},
    ],
}

# ---------------- Helpers ----------------

def expand_team(team_id: str) -> Optional[Dict[str, Any]]:
    t = TEAMS.get(team_id)
    return dict(t) if t else None

def expand_match(m: Dict[str, Any]) -> Dict[str, Any]:
    out = dict(m)
    out["home_team"] = expand_team(m["home"])
    out["away_team"] = expand_team(m["away"])
    out["league"] = next((dict(lg) for lg in LEAGUES if lg["id"] == m["league_id"]), None)
    return out

# ---------------- Routes ----------------

@api_router.get("/")
async def root():
    return {"app": "Al-Safara", "status": "ok"}

@api_router.get("/leagues")
async def get_leagues():
    return {"leagues": LEAGUES}

@api_router.get("/matches")
async def get_matches(status: Optional[str] = None, league: Optional[str] = None, date: Optional[str] = None):
    items = MATCHES

    # If real API is enabled, try to augment/replace
    if sa7.is_enabled():
        real_items: List[Dict[str, Any]] = []
        if status == "live" or status is None:
            live = await sa7.fetch_live_matches(db)
            if live:
                real_items.extend(live)
        if date and league:
            sched = await sa7.fetch_scheduled_for_league(db, league, date)
            if sched:
                real_items.extend(sched)
        elif date:
            # fetch for each tracked league
            for lg in sa7.LEAGUE_MAP.keys():
                sched = await sa7.fetch_scheduled_for_league(db, lg, date)
                if sched:
                    real_items.extend(sched)
        # de-dup by id
        seen = set()
        merged: List[Dict[str, Any]] = []
        for m in real_items:
            if m["id"] in seen:
                continue
            seen.add(m["id"])
            merged.append(m)
        if merged:
            items = merged  # type: ignore[assignment]

    if status:
        items = [m for m in items if m["status"] == status]
    if league:
        items = [m for m in items if m["league_id"] == league]
    if date:
        items = [m for m in items if m["kickoff"][:10] == date]
    # If items came from real API they're already expanded; mock items need expansion
    out = []
    for m in items:
        if "home_team" in m and isinstance(m.get("home_team"), dict):
            out.append(m)
        else:
            out.append(expand_match(m))
    return {"matches": out}

@api_router.get("/matches/{match_id}")
async def get_match(match_id: str):
    # Real API id format: sa7-{id}
    if sa7.is_enabled() and match_id.startswith("sa7-"):
        try:
            sa7_id = int(match_id.split("-", 1)[1])
            real = await sa7.fetch_event_detail(db, sa7_id)
            if real:
                return {"match": real}
        except Exception:
            pass
    m = next((x for x in MATCHES if x["id"] == match_id), None)
    if not m:
        raise HTTPException(404, "Match not found")
    return {"match": expand_match(m)}

@api_router.get("/admin/api-status")
async def api_status():
    """Quick status: is real API enabled and reachable?"""
    return {
        "enabled": sa7.is_enabled(),
        "has_key": bool(os.environ.get("RAPIDAPI_KEY")),
        "host": sa7.API_HOST,
        "leagues_mapped": list(sa7.LEAGUE_MAP.keys()),
    }

@api_router.get("/news")
async def get_news(category: Optional[str] = None):
    items = NEWS
    if category and category != "all":
        items = [n for n in items if n["category"] == category]
    return {"news": items}

@api_router.get("/news/{news_id}")
async def get_news_item(news_id: str):
    item = next((n for n in NEWS if n["id"] == news_id), None)
    if not item:
        raise HTTPException(404, "News not found")
    return {"news": item}

@api_router.get("/stats/scorers")
async def get_scorers(league: str = "epl"):
    rows = TOP_SCORERS.get(league, [])
    return {"league": league, "scorers": [{**r, "team_obj": expand_team(r["team"])} for r in rows]}

@api_router.get("/stats/standings")
async def get_standings(league: str = "epl"):
    if sa7.is_enabled():
        real = await sa7.fetch_standings(db, league)
        if real:
            return {"league": league, "standings": real}
    rows = STANDINGS.get(league, [])
    return {"league": league, "standings": [{**r, "team_obj": expand_team(r["team"])} for r in rows]}

@api_router.get("/teams")
async def get_teams():
    return {"teams": list(TEAMS.values())}

@api_router.get("/compare/players")
async def compare_players(league: str, p1: int = 0, p2: int = 1):
    rows = TOP_SCORERS.get(league, [])
    if len(rows) < 2:
        raise HTTPException(404, "Not enough players")
    p1 = max(0, min(p1, len(rows) - 1))
    p2 = max(0, min(p2, len(rows) - 1))
    if p1 == p2:
        p2 = (p1 + 1) % len(rows)
    a, b = rows[p1], rows[p2]
    return {
        "league": league,
        "player_a": {**a, "team_obj": expand_team(a["team"])},
        "player_b": {**b, "team_obj": expand_team(b["team"])},
        "metrics": [
            {"key": "goals", "label_ar": "أهداف", "label_en": "Goals", "a": a["goals"], "b": b["goals"]},
            {"key": "assists", "label_ar": "تمريرات حاسمة", "label_en": "Assists", "a": a["assists"], "b": b["assists"]},
            {"key": "matches", "label_ar": "مباريات", "label_en": "Matches", "a": a["matches"], "b": b["matches"]},
            {"key": "gpm", "label_ar": "هدف/مباراة", "label_en": "Goals/Match", "a": round(a["goals"]/max(a["matches"],1), 2), "b": round(b["goals"]/max(b["matches"],1), 2)},
        ],
    }

@api_router.get("/compare/teams")
async def compare_teams(league: str, t1: int = 0, t2: int = 1):
    rows = STANDINGS.get(league, [])
    if len(rows) < 2:
        raise HTTPException(404, "Not enough teams")
    t1 = max(0, min(t1, len(rows) - 1))
    t2 = max(0, min(t2, len(rows) - 1))
    if t1 == t2:
        t2 = (t1 + 1) % len(rows)
    a, b = rows[t1], rows[t2]
    return {
        "league": league,
        "team_a": {**a, "team_obj": expand_team(a["team"])},
        "team_b": {**b, "team_obj": expand_team(b["team"])},
        "metrics": [
            {"key": "points", "label_ar": "نقاط", "label_en": "Points", "a": a["points"], "b": b["points"]},
            {"key": "won", "label_ar": "فوز", "label_en": "Won", "a": a["won"], "b": b["won"]},
            {"key": "drawn", "label_ar": "تعادل", "label_en": "Drawn", "a": a["drawn"], "b": b["drawn"]},
            {"key": "lost", "label_ar": "خسارة", "label_en": "Lost", "a": a["lost"], "b": b["lost"]},
            {"key": "gf", "label_ar": "له", "label_en": "Goals For", "a": a["gf"], "b": b["gf"]},
            {"key": "ga", "label_ar": "عليه", "label_en": "Goals Against", "a": a["ga"], "b": b["ga"]},
            {"key": "gd", "label_ar": "فارق الأهداف", "label_en": "Goal Diff", "a": a["gf"]-a["ga"], "b": b["gf"]-b["ga"]},
        ],
    }

# Favorites persisted by device_id
class FavoritesPayload(BaseModel):
    device_id: str
    teams: List[str] = []
    leagues: List[str] = []

@api_router.get("/favorites/{device_id}")
async def get_favorites(device_id: str):
    doc = await db.favorites.find_one({"device_id": device_id}, {"_id": 0})
    if not doc:
        return {"device_id": device_id, "teams": [], "leagues": []}
    return doc

@api_router.post("/favorites")
async def save_favorites(payload: FavoritesPayload):
    await db.favorites.update_one(
        {"device_id": payload.device_id},
        {"$set": {"teams": payload.teams, "leagues": payload.leagues, "updated_at": iso(now_utc())}},
        upsert=True,
    )
    return {"ok": True}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
