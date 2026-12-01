const { onRequest } = require("firebase-functions/v2/https");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");
const axios = require("axios");

admin.initializeApp();
const db = admin.firestore();
const fcm = admin.messaging();

// --- 1. CONFIGURATION & DATA MAPPING ---
const RAW_TEAMS = {
  NBA: [['bos_nba','Boston','Celtics','#007A33','East'],['bkn_nba','Brooklyn','Nets','#000000','East'],['ny_nba','New York','Knicks','#F58426','East'],['phi_nba','Philly','76ers','#006BB6','East'],['tor_nba','Toronto','Raptors','#CE1141','East'],['chi_nba','Chicago','Bulls','#CE1141','East'],['cle_nba','Cleveland','Cavaliers','#860038','East'],['det_nba','Detroit','Pistons','#C8102E','East'],['ind_nba','Indiana','Pacers','#FDBB30','East'],['mil_nba','Milwaukee','Bucks','#00471B','East'],['atl_nba','Atlanta','Hawks','#E03A3E','East'],['cha_nba','Charlotte','Hornets','#1D1160','East'],['mia_nba','Miami','Heat','#98002E','East'],['orl_nba','Orlando','Magic','#0077C0','East'],['wsh_nba','Washington','Wizards','#002B5C','East'],['den_nba','Denver','Nuggets','#0E2240','West'],['min_nba','Minnesota','Timberwolves','#0C2340','West'],['okc_nba','OKC','Thunder','#007AC1','West'],['por_nba','Portland','Trail Blazers','#E03A3E','West'],['uta_nba','Utah','Jazz','#002B5C','West'],['gs_nba','Golden State','Warriors','#1D428A','West'],['lac_nba','LA Clippers','Clippers','#C8102E','West'],['lal_nba','LA Lakers','Lakers','#552583','West'],['phx_nba','Phoenix','Suns','#1D1160','West'],['sac_nba','Sacramento','Kings','#5A2D81','West'],['dal_nba','Dallas','Mavericks','#00538C','West'],['hou_nba','Houston','Rockets','#CE1141','West'],['mem_nba','Memphis','Grizzlies','#5D76A9','West'],['no_nba','New Orleans','Pelicans','#0C2340','West'],['sas_nba','San Antonio','Spurs','#C4CED4','West']],
  MLB: [['bal_mlb','Baltimore','Orioles','#DF4601','AL East'],['bos_mlb','Boston','Red Sox','#BD3039','AL East'],['nyy_mlb','NY Yankees','Yankees','#003087','AL East'],['tb_mlb','Tampa Bay','Rays','#092C5C','AL East'],['tor_mlb','Toronto','Blue Jays','#134A8E','AL East'],['cws_mlb','Chi White Sox','White Sox','#27251F','AL Central'],['cle_mlb','Cleveland','Guardians','#00385D','AL Central'],['det_mlb','Detroit','Tigers','#0C2340','AL Central'],['kc_mlb','Kansas City','Royals','#004687','AL Central'],['min_mlb','Minnesota','Twins','#002B5C','AL Central'],['hou_mlb','Houston','Astros','#002D62','AL West'],['laa_mlb','LA Angels','Angels','#BA0021','AL West'],['oak_mlb','Oakland','Athletics','#003831','AL West'],['sea_mlb','Seattle','Mariners','#0C2C56','AL West'],['tex_mlb','Texas','Rangers','#003278','AL West'],['atl_mlb','Atlanta','Braves','#13274F','NL East'],['mia_mlb','Miami','Marlins','#00A3E0','NL East'],['nym_mlb','NY Mets','Mets','#002D72','NL East'],['phi_mlb','Philadelphia','Phillies','#E81828','NL East'],['wsh_mlb','Washington','Nationals','#AB0003','NL East'],['chc_mlb','Chi Cubs','Cubs','#0E3386','NL Central'],['cin_mlb','Cincinnati','Reds','#C6011F','NL Central'],['mil_mlb','Milwaukee','Brewers','#12284B','NL Central'],['pit_mlb','Pittsburgh','Pirates','#FDB827','NL Central'],['stl_mlb','St. Louis','Cardinals','#C41E3A','NL Central'],['ari_mlb','Arizona','Diamondbacks','#A71930','NL West'],['col_mlb','Colorado','Rockies','#333366','NL West'],['lad_mlb','LA Dodgers','Dodgers','#005A9C','NL West'],['sd_mlb','San Diego','Padres','#2F241D','NL West'],['sf_mlb','San Francisco','Giants','#FD5A1E','NL West']],
  NFL: [['ari_nfl','Arizona','Cardinals','#97233F','NFC West'],['atl_nfl','Atlanta','Falcons','#a71930','NFC South'],['bal_nfl','Baltimore','Ravens','#241773','AFC North'],['buf_nfl','Buffalo','Bills','#00338D','AFC East'],['car_nfl','Carolina','Panthers','#0085CA','NFC South'],['chi_nfl','Chicago','Bears','#0B162A','NFC North'],['cin_nfl','Cincinnati','Bengals','#fb4f14','AFC North'],['cle_nfl','Cleveland','Browns','#311D00','AFC North'],['dal_nfl','Dallas','Cowboys','#003594','NFC East'],['den_nfl','Denver','Broncos','#FB4F14','AFC West'],['det_nfl','Detroit','Lions','#0076b6','NFC North'],['gb_nfl','Green Bay','Packers','#203731','NFC North'],['hou_nfl','Houston','Texans','#03202f','AFC South'],['ind_nfl','Indianapolis','Colts','#002C5F','AFC South'],['jax_nfl','Jacksonville','Jaguars','#101820','AFC South'],['kc_nfl','Kansas City','Chiefs','#E31837','AFC West'],['lv_nfl','Las Vegas','Raiders','#000000','AFC West'],['lac_nfl','LA Chargers','Chargers','#0080C6','AFC West'],['lar_nfl','LA Rams','Rams','#003594','NFC West'],['mia_nfl','Miami','Dolphins','#008E97','AFC East'],['min_nfl','Minnesota','Vikings','#4F2683','NFC North'],['ne_nfl','New England','Patriots','#002244','AFC East'],['no_nfl','New Orleans','Saints','#D3BC8D','NFC South'],['nyg_nfl','NY Giants','Giants','#0B2265','NFC East'],['nyj_nfl','NY Jets','Jets','#125740','AFC East'],['phi_nfl','Philadelphia','Eagles','#004C54','NFC East'],['pit_nfl','Pittsburgh','Steelers','#FFB612','AFC North'],['sf_nfl','San Francisco','49ers','#AA0000','NFC West'],['sea_nfl','Seattle','Seahawks','#002244','NFC West'],['tb_nfl','Tampa Bay','Buccaneers','#D50A0A','NFC South'],['ten_nfl','Tennessee','Titans','#0C2340','AFC South'],['wsh_nfl','Washington','Commanders','#5a1414','NFC East']],
  NCAA: [['unc','North Carolina','Tar Heels','#4B9CD3','ACC'],['duke','Duke','Blue Devils','#003087','ACC'],['uva','Virginia','Cavaliers','#232D4B','ACC'],['vtech','Virginia Tech','Hokies','#630031','ACC'],['mia','Miami','Hurricanes','#F47321','ACC'],['ncst','NC State','Wolfpack','#CC0000','ACC'],['lou','Louisville','Cardinals','#C90031','ACC'],['nd','Notre Dame','Fighting Irish','#0C2340','ACC'],['fsu','Florida St','Seminoles','#782F40','ACC'],['syr','Syracuse','Orange','#F76900','ACC'],['bc','Boston College','Eagles','#98002E','ACC'],['msu','Michigan St','Spartans','#18453B','Big Ten'],['mich','Michigan','Wolverines','#00274C','Big Ten'],['osu','Ohio State','Buckeyes','#BB0000','Big Ten'],['ill','Illinois','Illini','#E84A27','Big Ten'],['pur','Purdue','Boilermakers','#CEB888','Big Ten'],['iu','Indiana','Hoosiers','#990000','Big Ten'],['wis','Wisconsin','Badgers','#C5050C','Big Ten'],['iowa','Iowa','Hawkeyes','#FFCD00','Big Ten'],['umd','Maryland','Terrapins','#E03A3E','Big Ten'],['rut','Rutgers','Scarlet Knights','#CC0033','Big Ten'],['nw','Northwestern','Wildcats','#4E2A84','Big Ten'],['nebr','Nebraska','Cornhuskers','#E41C38','Big Ten'],['uky','Kentucky','Wildcats','#0033A0','SEC'],['ala','Alabama','Crimson Tide','#9E1B32','SEC'],['aub','Auburn','Tigers','#0C2340','SEC'],['tenn','Tennessee','Volunteers','#FF8200','SEC'],['fla','Florida','Gators','#0021A5','SEC'],['ark','Arkansas','Razorbacks','#9D2235','SEC'],['lsu_bb','LSU','Tigers','#461D7C','SEC'],['miz_bb','Missouri','Tigers','#F1B82D','SEC'],['sc_bb','South Carolina','Gamecocks','#73000A','SEC'],['uga_bb','Georgia','Bulldogs','#BA0C2F','SEC'],['ole_bb','Ole Miss','Rebels','#CE1126','SEC'],['msst_bb','Miss State','Bulldogs','#660000','SEC'],['tam_bb','Texas A&M','Aggies','#500000','SEC'],['van_bb','Vanderbilt','Commodores','#000000','SEC'],['tex','Texas','Longhorns','#BF5700','SEC'],['okl_bb','Oklahoma','Sooners','#841617','SEC'],['ku','Kansas','Jayhawks','#0051BA','Big 12'],['bay','Baylor','Bears','#154734','Big 12'],['hou','Houston','Cougars','#C8102E','Big 12'],['isu','Iowa State','Cyclones','#C8102E','Big 12'],['textech','Texas Tech','Red Raiders','#CC0000','Big 12'],['conn','UConn','Huskies','#000E2F','Big East'],['nova','Villanova','Wildcats','#00205B','Big East'],['marq','Marquette','Golden Eagles','#003366','Big East'],['stj',"St. John's",'Red Storm','#BA0C2F','Big East'],['gonz','Gonzaga','Bulldogs','#041E42','WCC'],['ucla','UCLA','Bruins','#2D68C4','Pac-12'],['usc_bb','USC','Trojans','#990000','Pac-12'],['ari','Arizona','Wildcats','#CC0033','Pac-12'],['asu','Arizona St','Sun Devils','#8C1D40','Pac-12'],['sdsu','San Diego St','Aztecs','#A6192E','MWC'],['mem','Memphis','Tigers','#0033A0','AAC'],['gtown','Georgetown','Hoyas','#041E42','Big East'],['psu','Penn State','Nittany Lions','#041E42','Big Ten'],['minn','Minnesota','Golden Gophers','#7A0019','Big Ten'],['ore','Oregon','Ducks','#154733','Big Ten'],['wash','Washington','Huskies','#4B2E83','Big Ten'],['crei','Creighton','Bluejays','#0055A2','Big East'],['prov','Providence','Friars','#000000','Big East'],['hall','Seton Hall','Pirates','#004488','Big East'],['xav','Xavier','Musketeers','#0C2340','Big East'],['but','Butler','Bulldogs','#003162','Big East'],['dep','DePaul','Blue Demons','#0055A2','Big East'],['ksu','Kansas St','Wildcats','#512888','Big 12'],['okst','Oklahoma St','Cowboys','#FF7300','Big 12'],['tcu','TCU','Horned Frogs','#4D1979','Big 12'],['wvu','West Virginia','Mountaineers','#002855','Big 12'],['byu','BYU','Cougars','#002E5D','Big 12'],['cin','Cincinnati','Bearcats','#E00122','Big 12'],['ucf','UCF','Knights','#BA9B37','Big 12'],['colo','Colorado','Buffaloes','#CFB87C','Big 12'],['utah','Utah','Utes','#CC0000','Big 12'],['clem','Clemson','Tigers','#F56600','ACC'],['gt','Georgia Tech','Yellow Jackets','#B3A369','ACC'],['pitt','Pittsburgh','Panthers','#003594','ACC'],['wake','Wake Forest','Demon Deacons','#9E7E38','ACC'],['smu','SMU','Mustangs','#0033A0','ACC'],['cal','Cal','Golden Bears','#003262','ACC'],['stan','Stanford','Cardinal','#8C1515','ACC']],
  CFB: [['ala_fb','Alabama','Crimson Tide','#9E1B32','SEC'],['uga','Georgia','Bulldogs','#BA0C2F','SEC'],['tex_fb','Texas','Longhorns','#BF5700','SEC'],['lsu','LSU','Tigers','#461D7C','SEC'],['tenn_fb','Tennessee','Volunteers','#FF8200','SEC'],['ole','Ole Miss','Rebels','#CE1126','SEC'],['miz','Missouri','Tigers','#F1B82D','SEC'],['okl','Oklahoma','Sooners','#841617','SEC'],['fla_fb','Florida','Gators','#0021A5','SEC'],['aub_fb','Auburn','Tigers','#0C2340','SEC'],['tam','Texas A&M','Aggies','#500000','SEC'],['ark_fb','Arkansas','Razorbacks','#9D2235','SEC'],['uky_fb','Kentucky','Wildcats','#0033A0','SEC'],['sc','South Carolina','Gamecocks','#73000A','SEC'],['van','Vanderbilt','Commodores','#000000','SEC'],['msst','Miss State','Bulldogs','#660000','SEC'],['mich_fb','Michigan','Wolverines','#00274C','Big Ten'],['osu_fb','Ohio State','Buckeyes','#BB0000','Big Ten'],['psu','Penn State','Nittany Lions','#041E42','Big Ten'],['ore','Oregon','Ducks','#154733','Big Ten'],['wash','Washington','Huskies','#4B2E83','Big Ten'],['usc_fb','USC','Trojans','#990000','Big Ten'],['ucla_fb','UCLA','Bruins','#2D68C4','Big Ten'],['wis_fb','Wisconsin','Badgers','#C5050C','Big Ten'],['iowa','Iowa','Hawkeyes','#FFCD00','Big Ten'],['neb','Nebraska','Cornhuskers','#E41C38','Big Ten'],['msu_fb','Michigan St','Spartans','#18453B','Big Ten'],['minn_fb','Minnesota','Gophers','#7A0019','Big Ten'],['ill_fb','Illinois','Illini','#E84A27','Big Ten'],['pur_fb','Purdue','Boilermakers','#CEB888','Big Ten'],['umd_fb','Maryland','Terrapins','#E03A3E','Big Ten'],['rut','Rutgers','Scarlet Knights','#CC0033','Big Ten'],['ind_fb','Indiana','Hoosiers','#990000','Big Ten'],['nw','Northwestern','Wildcats','#4E2A84','Big Ten'],['fsu_fb','Florida St','Seminoles','#782F40','ACC'],['clem_fb','Clemson','Tigers','#F56600','ACC'],['mia_fb','Miami','Hurricanes','#F47321','ACC'],['unc_fb','North Carolina','Tar Heels','#99badd','ACC'],['ncst_fb','NC State','Wolfpack','#CC0000','ACC'],['duke_fb','Duke','Blue Devils','#003087','ACC'],['vt','Virginia Tech','Hokies','#630031','ACC'],['uva_fb','Virginia','Cavaliers','#232D4B','ACC'],['lou_fb','Louisville','Cardinals','#C90031','ACC'],['pitt','Pittsburgh','Panthers','#003594','ACC'],['syr_fb','Syracuse','Orange','#F76900','ACC'],['gt','Georgia Tech','Yellow Jackets','#B3A369','ACC'],['bc','Boston College','Eagles','#98002E','ACC'],['wake_fb','Wake Forest','Demon Deacons','#9E7E38','ACC'],['cal','Cal','Golden Bears','#003262','ACC'],['stan','Stanford','Cardinal','#8C1515','ACC'],['smu','SMU','Mustangs','#0033A0','ACC'],['okst','Oklahoma St','Cowboys','#FF7300','Big 12'],['ksu','Kansas St','Wildcats','#512888','Big 12'],['ku_fb','Kansas','Jayhawks','#0051BA','Big 12'],['isu_fb','Iowa State','Cyclones','#C8102E','Big 12'],['utah','Utah','Utes','#CC0000','Big 12'],['ari_fb','Arizona','Wildcats','#CC0033','Big 12'],['asu','Arizona St','Sun Devils','#8C1D40','Big 12'],['colo','Colorado','Buffaloes','#CFB87C','Big 12'],['byu','BYU','Cougars','#002E5D','Big 12'],['tcu','TCU','Horned Frogs','#4D1979','Big 19'],['bay_fb','Baylor','Bears','#154734','Big 12'],['tt','Texas Tech','Red Raiders','#CC0000','Big 12'],['wvu','West Virginia','Mountaineers','#002855','Big 12'],['ucf','UCF','Knights','#BA9B37','Big 12'],['cin_fb','Cincinnati','Bearcats','#E00122','Big 12'],['hou_fb','Houston','Cougars','#C8102E','Big 12'],['nd','Notre Dame','Fighting Irish','#0C2340','Ind'],['orst','Oregon St','Beavers','#DC4405','Pac-12'],['wsu','Wash State','Cougars','#981E32','Pac-12']],
  WNBA: [['atl_wnba','Atlanta','Dream','#C8102E','East'],['chi_wnba','Chicago','Sky','#418FDE','East'],['conn_wnba','Connecticut','Sun','#E03A3E','East'],['dal_wnba','Dallas','Wings','#C4D600','West'],['ind_wnba','Indiana','Fever','#E03A3E','East'],['lv_wnba','Las Vegas','Aces','#000000','West'],['la_wnba','Los Angeles','Sparks','#702F8A','West'],['min_wnba','Minnesota','Lynx','#266092','West'],['ny_wnba','New York','Liberty','#86CEBC','East'],['phx_wnba','Phoenix','Mercury','#201747','West'],['sea_wnba','Seattle','Storm','#2C5234','West'],['wsh_wnba','Washington','Mystics','#E03A3E','East'],['gsv_wnba','Golden State','Valkyries','#1D428A','West']],
  PL: [['ars_pl','Arsenal','Gunners','#EF0107','Premier League'],['avl_pl','Aston Villa','Villans','#95BFE5','Premier League'],['bou_pl','Bournemouth','Cherries','#DA291C','Premier League'],['bre_pl','Brentford','Bees','#E30613','Premier League'],['bha_pl','Brighton','Seagulls','#0057B8','Premier League'],['che_pl','Chelsea','Blues','#034694','Premier League'],['cry_pl','Crystal Palace','Eagles','#1B458F','Premier League'],['eve_pl','Everton','Toffees','#003399','Premier League'],['ful_pl','Fulham','Cottagers','#CC0000','Premier League'],['ips_pl','Ipswich','Tractor Boys','#3A64A3','Premier League'],['lei_pl','Leicester','Foxes','#003090','Premier League'],['liv_pl','Liverpool','Reds','#C8102E','Premier League'],['mci_pl','Man City','Citizens','#6CABDD','Premier League'],['mun_pl','Man United','Red Devils','#DA291C','Premier League'],['new_pl','Newcastle','Magpies','#241F20','Premier League'],['nfo_pl','Nottm Forest','Reds','#DD0000','Premier League'],['sou_pl','Southampton','Saints','#D71920','Premier League'],['tot_pl','Spurs','Lilywhites','#132257','Premier League'],['whu_pl','West Ham','Hammers','#7A263A','Premier League'],['wol_pl','Wolves','Wanderers','#FDB913','Premier League'],['lds_pl','Leeds','United','#1D4289','Premier League']]
};

const TEAM_MAP = {};
Object.entries(RAW_TEAMS).forEach(([league, teams]) => {
    teams.forEach(t => {
        TEAM_MAP[t[0]] = { id: t[0], name: t[1], mascot: t[2], color: t[3], league: league };
    });
});

// --- 2. HELPER FUNCTIONS ---
const findTeamIdByEspnData = (espnTeam, league) => {
    const abbr = espnTeam.team.abbreviation.toLowerCase();
    const displayName = espnTeam.team.displayName.toLowerCase();

    const directMatch = Object.values(TEAM_MAP).find(t => {
        const cleanId = t.id.replace(/_(nba|bb|fb|mlb|nfl|wnba|pl)$/, '').toLowerCase();
        return cleanId === abbr && t.league === league;
    });
    if (directMatch) return directMatch.id;

    const nameMatch = Object.values(TEAM_MAP).find(t => {
        return (displayName === t.name.toLowerCase() || displayName === t.mascot.toLowerCase()) && t.league === league;
    });
    if (nameMatch) return nameMatch.id;

    return null; 
};

const getTargetDates = () => {
    const now = new Date();

    const getNYDateStr = (dateObj) => {
        return dateObj.toLocaleDateString("en-CA", { timeZone: "America/New_York" }).replace(/-/g, '');
    };

    const todayStr = getNYDateStr(now);

    const yesterday = new Date(now);
    yesterday.setHours(yesterday.getHours() - 24);
    const yesterdayStr = getNYDateStr(yesterday);

    return [todayStr, yesterdayStr];
};

// Months (1-12) each league is in season, with a lead-in month.
// Keep in sync with SEASON_MONTHS in src/App.tsx.
const SEASON_MONTHS = {
    NCAA: [10, 11, 12, 1, 2, 3, 4],
    CFB: [8, 9, 10, 11, 12, 1],
    NBA: [10, 11, 12, 1, 2, 3, 4, 5, 6],
    NFL: [8, 9, 10, 11, 12, 1, 2],
    MLB: [3, 4, 5, 6, 7, 8, 9, 10, 11],
    WNBA: [4, 5, 6, 7, 8, 9, 10],
    PL: [7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5]
};

const isLeagueInSeason = (league) => {
    const nyMonth = Number(new Date().toLocaleDateString("en-US", { timeZone: "America/New_York", month: "numeric" }));
    return (SEASON_MONTHS[league] || []).includes(nyMonth);
};

// --- BOX SCORE / STAT HELPERS (context-aware trash talk) ---
const getStat = (competitor, name) => {
    const s = (competitor.statistics || []).find(x => x.name === name);
    if (!s || s.displayValue === undefined) return null;
    const v = parseFloat(s.displayValue);
    return Number.isNaN(v) ? null : v;
};

const getLeader = (competitor, category) => {
    const cat = (competitor.leaders || []).find(l => l.name === category);
    const top = cat && cat.leaders && cat.leaders[0];
    if (!top) return null;
    const name = top.athlete?.shortName || top.athlete?.displayName;
    return name ? { name, displayValue: top.displayValue, value: top.value } : null;
};

const getOverallRecord = (competitor) => {
    const rec = (competitor.records || []).find(r => r.type === 'total' || r.name === 'overall');
    return rec ? rec.summary : null;
};

// ESPN's site-API path per league, used for the per-game summary/box-score endpoint.
const SPORT_PATH = {
    'NCAA': 'basketball/mens-college-basketball',
    'CFB': 'football/college-football',
    'NBA': 'basketball/nba',
    'NFL': 'football/nfl',
    'MLB': 'baseball/mlb',
    'WNBA': 'basketball/wnba',
    'PL': 'soccer/eng.1'
};

// One full game summary (box score, leaders, etc.) can be needed by multiple
// helpers for the same alert — cache it per event so we only fetch it once.
const gameSummaryCache = new Map(); // eventId -> summary payload

const fetchGameSummary = async (league, eventId) => {
    if (gameSummaryCache.has(eventId)) return gameSummaryCache.get(eventId);
    const sportPath = SPORT_PATH[league];
    if (!sportPath) return null;
    try {
        const res = await axios.get(`https://site.api.espn.com/apis/site/v2/sports/${sportPath}/summary?event=${eventId}`, { timeout: 8000 });
        gameSummaryCache.set(eventId, res.data);
        return res.data;
    } catch (e) {
        console.warn(`⚠️ Game summary fetch failed for ${league} game ${eventId}: ${e.message}`);
        return null;
    }
};

// Football scoreboards don't include team stats, so pull them from the summary.
const fetchFootballBoxStats = async (league, eventId, teamId) => {
    const summary = await fetchGameSummary(league, eventId);
    const teams = summary?.boxscore?.teams || [];
    const entry = teams.find(t => String(t.team?.id) === String(teamId));
    if (!entry) return {};
    const stats = {};
    (entry.statistics || []).forEach(s => { stats[s.name] = s.displayValue; });
    return stats;
};

// Finds one player's stat row in a specific stat group (passing, fumbles,
// batting, etc.) in a game summary's individual box score for a given team.
const getPlayerStatFromCategory = (summary, teamId, athleteId, categoryName) => {
    const playerGroups = summary?.boxscore?.players || [];
    const teamEntry = playerGroups.find(p => String(p.team?.id) === String(teamId));
    if (!teamEntry) return null;
    const group = (teamEntry.statistics || []).find(s => s.name === categoryName);
    if (!group) return null;
    const row = (group.athletes || []).find(a => String(a.athlete?.id) === String(athleteId));
    if (!row) return null;
    return { name: row.athlete.displayName, didNotPlay: !!row.didNotPlay, keys: group.keys, stats: row.stats };
};

// Searches every stat group (passing, batting, etc.) for a given athlete —
// used when we don't already know which single category they'd be in.
const getPlayerBoxScoreStats = (summary, teamId, athleteId) => {
    const playerGroups = summary?.boxscore?.players || [];
    const teamEntry = playerGroups.find(p => String(p.team?.id) === String(teamId));
    if (!teamEntry) return null;
    for (const statGroup of teamEntry.statistics || []) {
        const row = (statGroup.athletes || []).find(a => String(a.athlete?.id) === String(athleteId));
        if (row) {
            return {
                name: row.athlete.displayName,
                didNotPlay: !!row.didNotPlay,
                keys: statGroup.keys,
                stats: row.stats
            };
        }
    }
    return null;
};

// The QB with the most attempts in this specific game — no season tracking
// needed since "who played QB tonight" is exactly what the box score shows.
const getGamePassingLeader = (summary, teamId) => {
    const playerGroups = summary?.boxscore?.players || [];
    const teamEntry = playerGroups.find(p => String(p.team?.id) === String(teamId));
    if (!teamEntry) return null;
    const passing = (teamEntry.statistics || []).find(s => s.name === 'passing');
    if (!passing || !(passing.athletes || []).length) return null;
    const ranked = passing.athletes
        .map(a => ({ a, attempts: parseInt((a.stats[0] || '0/0').split('/')[1]) || 0 }))
        .sort((x, y) => y.attempts - x.attempts);
    if (ranked[0].attempts === 0) return null;
    const athlete = ranked[0].a.athlete;
    return { athleteId: String(athlete.id), name: athlete.displayName, keys: passing.keys, stats: ranked[0].a.stats };
};

// Only worth a line if the QB actually gave the game away — 2+ turnovers.
const formatFootballLine = (summary, teamId, leader) => {
    if (!leader) return null;
    const idx = (key) => leader.keys.indexOf(key);
    const ints = parseInt(leader.stats[idx('interceptions')]) || 0;

    const fumbleRow = getPlayerStatFromCategory(summary, teamId, leader.athleteId, 'fumbles');
    const fumblesLost = fumbleRow ? (parseInt(fumbleRow.stats[fumbleRow.keys.indexOf('fumblesLost')]) || 0) : 0;

    const turnovers = ints + fumblesLost;
    if (turnovers < 2) return null;

    // Lead with the error itself, not the surrounding stat line — "29/54 for
    // 244 yards" reads fine even when the real story is 3 picks.
    if (ints > 0 && fumblesLost > 0) {
        return `${leader.name} threw ${ints} INT${ints > 1 ? 's' : ''} and lost ${fumblesLost} fumble${fumblesLost > 1 ? 's' : ''}.`;
    }
    if (ints > 0) {
        return `${leader.name} threw ${ints} interception${ints > 1 ? 's' : ''}.`;
    }
    return `${leader.name} lost ${fumblesLost} fumble${fumblesLost > 1 ? 's' : ''}.`;
};

// Only worth a line if they shot poorly (<30% FG) AND scored well under
// their season average (<60% of it) — a good night from the star shouldn't
// get flagged just because the team still lost.
const formatBasketballPlayerLine = (seasonLeader, playerBox) => {
    if (!playerBox) return null;
    if (playerBox.didNotPlay) return `${seasonLeader.name} didn't even play.`;
    const idx = (key) => playerBox.keys.indexOf(key);
    const pts = parseFloat(playerBox.stats[idx('points')]);
    const fg = playerBox.stats[idx('fieldGoalsMade-fieldGoalsAttempted')];
    if (Number.isNaN(pts) || !fg) return null;
    const [made, attempted] = fg.split('-').map(Number);
    if (!attempted) return null;
    const fgPct = made / attempted;
    const seasonAvg = seasonLeader.value;
    const isBad = fgPct < 0.30 && seasonAvg && pts < seasonAvg * 0.6;
    if (!isBad) return null;
    return `${playerBox.name} shot ${fg} for just ${pts} points.`;
};

// Only worth a line if they went hitless in a real number of at-bats.
const formatBaseballPlayerLine = (leaderName, playerBox) => {
    if (!playerBox) return null;
    if (playerBox.didNotPlay) return `${leaderName} didn't even play.`;
    const idx = playerBox.keys.indexOf('hits-atBats');
    const [hits, atBats] = (playerBox.stats[idx] || '').split('-').map(Number);
    if (Number.isNaN(hits) || Number.isNaN(atBats)) return null;
    if (!(hits === 0 && atBats >= 3)) return null;
    return `${playerBox.name} went 0-for-${atBats}.`;
};

// --- SEASON LEADER LOOKUP (the team's actual best player, not just tonight's) ---
// Cached in Firestore since it barely moves within a season — refetching every
// alert would mean two extra ESPN calls per loss for no benefit.
const SEASON_LEADER_CATEGORY = {
    NBA: 'pointsPerGame',
    NCAA: 'pointsPerGame',
    WNBA: 'pointsPerGame',
    MLB: 'RBIs'
};
const CORE_SPORT_LEAGUE = {
    NBA: ['basketball', 'nba'],
    NCAA: ['basketball', 'mens-college-basketball'],
    WNBA: ['basketball', 'wnba'],
    MLB: ['baseball', 'mlb']
};
const SEASON_LEADER_CACHE_TTL_MS = 3 * 24 * 60 * 60 * 1000; // 3 days

const fetchSeasonLeader = async (league, teamId) => {
    const category = SEASON_LEADER_CATEGORY[league];
    const sportLeague = CORE_SPORT_LEAGUE[league];
    if (!category || !sportLeague) return null;
    const [sport, lg] = sportLeague;
    const year = Number(new Date().toLocaleDateString("en-US", { timeZone: "America/New_York", year: "numeric" }));

    try {
        const leadersRes = await axios.get(
            `https://sports.core.api.espn.com/v2/sports/${sport}/leagues/${lg}/seasons/${year}/types/2/teams/${teamId}/leaders`,
            { timeout: 8000 }
        );
        const cat = (leadersRes.data.categories || []).find(c => c.name === category);
        const top = cat?.leaders?.[0];
        const athleteRef = top?.athlete?.$ref;
        if (!athleteRef) return null;

        const athleteRes = await axios.get(athleteRef, { timeout: 8000 });
        const athleteId = athleteRes.data?.id ? String(athleteRes.data.id) : null;
        const name = athleteRes.data?.displayName;
        if (!athleteId || !name) return null;

        return { athleteId, name, category, value: top.value };
    } catch (e) {
        console.warn(`⚠️ Season leader fetch failed for ${league} team ${teamId}: ${e.message}`);
        return null;
    }
};

const getSeasonLeader = async (league, teamId) => {
    if (!SEASON_LEADER_CATEGORY[league]) return null;
    const cacheRef = db.collection('team_season_leaders').doc(`${league}_${teamId}`);

    try {
        const cached = await cacheRef.get();
        if (cached.exists) {
            const data = cached.data();
            const updatedMs = data.updatedAt?.toMillis ? data.updatedAt.toMillis() : 0;
            if (data.athleteId && Date.now() - updatedMs < SEASON_LEADER_CACHE_TTL_MS) {
                return { athleteId: data.athleteId, name: data.name, value: data.value };
            }
        }
    } catch (e) {
        console.warn(`⚠️ Season leader cache read failed for ${league} team ${teamId}: ${e.message}`);
    }

    const fresh = await fetchSeasonLeader(league, teamId);
    if (fresh) {
        cacheRef.set({
            athleteId: fresh.athleteId,
            name: fresh.name,
            category: fresh.category,
            value: fresh.value,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        }).catch(e => console.warn(`⚠️ Season leader cache write failed for ${league} team ${teamId}: ${e.message}`));
    }
    return fresh;
};

// Returns one biting, stat-specific sentence about the loser (or null if the
// box score offers nothing juicy). Candidates are ordered most-damning first;
// a line about the team's actual best player always leads when one is found.
const buildStatLine = async (league, loser, winner, event) => {
    const loserScore = parseInt(loser.score) || 0;
    const winnerScore = parseInt(winner.score) || 0;
    const record = getOverallRecord(loser);
    const candidates = [];

    if (league === 'NBA' || league === 'NCAA' || league === 'WNBA') {
        const seasonLeader = await getSeasonLeader(league, loser.team.id);
        if (seasonLeader) {
            const summary = await fetchGameSummary(league, event.id);
            const playerBox = summary ? getPlayerBoxScoreStats(summary, loser.team.id, seasonLeader.athleteId) : null;
            const playerLine = formatBasketballPlayerLine(seasonLeader, playerBox);
            if (playerLine) candidates.push(playerLine);
        }
        const threePct = getStat(loser, 'threePointPct');
        const fgPct = getStat(loser, 'fieldGoalPct');
        const topScorer = getLeader(loser, 'points');
        if (threePct !== null && threePct < 25) candidates.push(`They shot ${threePct}% from three tonight. Embarrassing.`);
        if (fgPct !== null && fgPct < 40) candidates.push(`${fgPct}% from the field. Woof.`);
        if (topScorer && topScorer.displayValue) candidates.push(`${topScorer.name}'s ${topScorer.displayValue} points weren't enough.`);
    } else if (league === 'MLB') {
        const seasonLeader = await getSeasonLeader(league, loser.team.id);
        if (seasonLeader) {
            const summary = await fetchGameSummary(league, event.id);
            const playerBox = summary ? getPlayerBoxScoreStats(summary, loser.team.id, seasonLeader.athleteId) : null;
            const playerLine = formatBaseballPlayerLine(seasonLeader.name, playerBox);
            if (playerLine) candidates.push(playerLine);
        }
        const hits = getStat(loser, 'hits');
        const errors = getStat(loser, 'errors');
        if (loserScore === 0) candidates.push(`Shut out. Zero runs.`);
        if (hits !== null && hits <= 4) candidates.push(`They managed just ${hits} hit${hits === 1 ? '' : 's'}.`);
        if (errors !== null && errors >= 2) candidates.push(`${errors} errors. Little League stuff.`);
    } else if (league === 'NFL' || league === 'CFB') {
        const summary = await fetchGameSummary(league, event.id);
        const passingLeader = summary ? getGamePassingLeader(summary, loser.team.id) : null;
        const qbLine = summary ? formatFootballLine(summary, loser.team.id, passingLeader) : null;
        if (qbLine) candidates.push(qbLine);

        const box = await fetchFootballBoxStats(league, event.id, loser.team.id);
        const totalYards = parseInt(box.totalYards);
        const turnovers = parseInt(box.turnovers);
        if (loserScore === 0) candidates.push(`Shut out. Goose egg.`);
        if (!Number.isNaN(turnovers) && turnovers >= 3) candidates.push(`${turnovers} turnovers. Generous of them.`);
        if (!Number.isNaN(totalYards) && totalYards < 250) candidates.push(`${totalYards} total yards of offense. Yikes.`);
    } else if (league === 'PL') {
        if (loserScore === 0 && winnerScore >= 3) candidates.push(`A ${winnerScore}-nil drubbing.`);
        else if (loserScore === 0) candidates.push(`Couldn't find the net once.`);
        else if (winnerScore - loserScore >= 3) candidates.push(`Thrashed ${winnerScore}-${loserScore}.`);
    }

    if (candidates.length === 0 && record) candidates.push(`They fall to ${record}.`);
    return candidates.length > 0 ? candidates[0] : null;
};

// --- STREAK WORDING ---
const ORDINAL_WORDS = { 2: 'Second', 3: 'Third', 4: 'Fourth', 5: 'Fifth', 6: 'Sixth', 7: 'Seventh', 8: 'Eighth', 9: 'Ninth', 10: 'Tenth' };
const NUMBER_WORDS = { 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten' };
const ordinalWord = (n) => ORDINAL_WORDS[n] || `${n}th`;
const numberWord = (n) => NUMBER_WORDS[n] || String(n);

// --- LOSS STREAK TRACKER ---
// Records every completed game (once) in processed_results and keeps a running
// loss streak per team in team_streaks. Returns the loser's current streak
// count (including this loss), or null if the loser isn't a tracked team.
const processedResultsCache = new Map(); // eventId -> loser's streak, survives warm invocations

const updateStreaks = async (event, loserTeamId, winnerTeamId, gameDateNY, league) => {
    if (!loserTeamId && !winnerTeamId) return null;
    if (processedResultsCache.has(event.id)) return processedResultsCache.get(event.id);
    const resultRef = db.collection('processed_results').doc(String(event.id));
    try {
        const streak = await db.runTransaction(async (t) => {
            const resultDoc = await t.get(resultRef);
            const loserRef = loserTeamId ? db.collection('team_streaks').doc(loserTeamId) : null;
            const loserDoc = loserRef ? await t.get(loserRef) : null;

            // Already counted this game — just report the current streak.
            if (resultDoc.exists) {
                return loserDoc && loserDoc.exists ? (loserDoc.data().lossStreak || 0) : null;
            }

            const newStreak = (loserDoc && loserDoc.exists ? (loserDoc.data().lossStreak || 0) : 0) + 1;

            t.set(resultRef, {
                loserId: loserTeamId || null,
                winnerId: winnerTeamId || null,
                gameDate: gameDateNY,
                league,
                processedAt: admin.firestore.FieldValue.serverTimestamp()
            });
            if (loserRef) {
                t.set(loserRef, {
                    lossStreak: newStreak,
                    lastGameId: String(event.id),
                    lastLossDate: gameDateNY,
                    league,
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                }, { merge: true });
            }
            if (winnerTeamId) {
                t.set(db.collection('team_streaks').doc(winnerTeamId), {
                    lossStreak: 0,
                    lastGameId: String(event.id),
                    league,
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                }, { merge: true });
            }
            return loserTeamId ? newStreak : null;
        });
        processedResultsCache.set(event.id, streak);
        return streak;
    } catch (e) {
        console.error(`❌ Streak update failed for game ${event.id}:`, e);
        return null;
    }
};

// --- 3. REGISTER TOKEN FUNCTION (HTTP) ---
exports.registerToken = onRequest(async (req, res) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    
    if (req.method === 'OPTIONS') {
        return res.status(204).send('');
    }

    try {
        const { userId, email, fcmToken, selectedTeams } = req.body;

        if (!fcmToken) {
            return res.status(400).json({ error: 'Missing fcmToken' });
        }

        const docId = userId || fcmToken;

        await db.collection('users').doc(docId).set({
            userId: userId || null,
            email: email || null,
            fcmToken: fcmToken,
            selectedTeams: selectedTeams || [],
            lastUpdated: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });

        // Clean up stale sibling docs that share this device's fcmToken or email.
        // Wrapped separately so cleanup errors never fail the registration response.
        try {
            const staleIds = new Set();

            const tokenQuery = await db.collection('users')
                .where('fcmToken', '==', fcmToken)
                .get();
            tokenQuery.forEach(doc => {
                if (doc.id !== docId) staleIds.add(doc.id);
            });

            if (email) {
                const emailQuery = await db.collection('users')
                    .where('email', '==', email)
                    .get();
                emailQuery.forEach(doc => {
                    if (doc.id !== docId) staleIds.add(doc.id);
                });
            }

            if (staleIds.size > 0) {
                const batch = db.batch();
                staleIds.forEach(id => batch.delete(db.collection('users').doc(id)));
                await batch.commit();
                console.log(`🧹 Cleaned up ${staleIds.size} stale doc(s) for ${docId}: [${[...staleIds].join(', ')}]`);
            }
        } catch (cleanupError) {
            console.error('❌ Stale doc cleanup failed (registration still succeeded):', cleanupError);
        }

        return res.status(200).json({ message: 'Handshake complete!' });
    } catch (error) {
        console.error('❌ Registration error:', error);
        return res.status(500).json({ error: error.message });
    }
});

// --- 4. CHECK SCORES FUNCTION (SCHEDULED) ---
exports.checkScores = onSchedule("every 5 minutes", async (event) => {
    const datesToCheck = getTargetDates();
    console.log(`🔍 Checking scores for dates: ${datesToCheck.join(', ')} (Eastern Time)`);

    const ts = Date.now();

    const leagues = ['NCAA', 'NBA', 'NFL', 'MLB', 'CFB', 'WNBA', 'PL'].filter(isLeagueInSeason);

    for (const league of leagues) {
        const sportPath = SPORT_PATH[league];
        let urls = [];
        
        datesToCheck.forEach(dateStr => {
            urls.push(`https://site.api.espn.com/apis/site/v2/sports/${sportPath}/scoreboard?dates=${dateStr}&limit=1000&_=${ts}`);
            if (league === 'NBA' || league === 'CFB') {
                urls.push(`https://site.api.espn.com/apis/site/v2/sports/${sportPath}/scoreboard?dates=${dateStr}&seasontype=2&limit=1000&_=${ts}`);
                urls.push(`https://site.api.espn.com/apis/site/v2/sports/${sportPath}/scoreboard?dates=${dateStr}&seasontype=3&limit=1000&_=${ts}`);
            }
        });

        try {
            const responses = await Promise.all(urls.map(url => axios.get(url).catch(e => null)));
            const allEvents = responses.reduce((acc, res) => {
                if (res && res.data && res.data.events) return [...acc, ...res.data.events];
                return acc;
            }, []);

            const uniqueEvents = Array.from(new Map(allEvents.map(e => [e.id, e])).values());

            for (const event of uniqueEvents) {
                const gameDateNY = new Date(event.date).toLocaleDateString("en-CA", { timeZone: "America/New_York" }).replace(/-/g, '');
                if (!datesToCheck.includes(gameDateNY)) continue;

                if (!event.status.type.completed) continue;

                const gameStartTime = new Date(event.date);
                const now = new Date();
                const hoursSinceStart = (now - gameStartTime) / (1000 * 60 * 60);

                if (hoursSinceStart > 24) {
                    continue;
                }

                const comp = event.competitions[0];
                const h = comp.competitors.find(c => c.homeAway === 'home');
                const a = comp.competitors.find(c => c.homeAway === 'away');
                const scoreH = parseInt(h.score);
                const scoreA = parseInt(a.score);
                
                let loser = null;
                let winner = null;
                
                if (scoreH < scoreA) { loser = h; winner = a; }
                else if (scoreA < scoreH) { loser = a; winner = h; }

                if (!loser) continue; 

                const loserTeamId = findTeamIdByEspnData(loser, league);
                const winnerTeamId = findTeamIdByEspnData(winner, league);

                // Track loss streaks for every completed game involving mapped
                // teams (exactly once per game), even ones nobody gets alerted
                // about — a streak has to keep counting between alerts.
                const lossStreak = await updateStreaks(event, loserTeamId, winnerTeamId, gameDateNY, league);

                if (loserTeamId) {
                    console.log(`📋 Loss detected: ${TEAM_MAP[loserTeamId].name} (${loserTeamId}) | Game: ${event.id} | League: ${league} | Streak: ${lossStreak}`);
                    const gameRef = db.collection('alerted_games').doc(event.id);

                    try {
                        const alreadyAlerted = await gameRef.get();
                        if (alreadyAlerted.exists) {
                            console.log(`⏭️ Skipped (already alerted): game ${event.id}`);
                            continue;
                        }

                        const teamName = TEAM_MAP[loserTeamId].name;
                        const winnerName = winner.team.displayName;
                        const winnerScore = parseInt(winner.score) || 0;
                        const loserScore = parseInt(loser.score) || 0;
                        const margin = Math.abs(winnerScore - loserScore);
                        const finalScore = `${winnerScore}-${loserScore}`;
                        const isBasketball = league === 'NBA' || league === 'NCAA' || league === 'WNBA';
                        const isBigMargin = isBasketball && margin > 10;

                        // FIND USERS who hate this team
                        const usersSnapshot = await db.collection('users')
                            .where('selectedTeams', 'array-contains', loserTeamId)
                            .get();

                        console.log(`👥 User lookup for ${TEAM_MAP[loserTeamId].name}: ${usersSnapshot.size} document(s) matched`);
                        if (usersSnapshot.empty) {
                            console.log(`⏭️ Skipped (no users): game ${event.id}, team ${loserTeamId}`);
                            continue;
                        }

                        let messageStyles;

                        // STREAK-AWARE COPY: 2+ straight losses puts the streak right in the alert text.
                        const hasStreak = lossStreak !== null && lossStreak >= 2;

                        if (hasStreak) {
                          const ord = ordinalWord(lossStreak);
                          const straight = numberWord(lossStreak);
                          messageStyles = [
                            `Oh, yeah! ${teamName} lose to ${winnerName}, ${finalScore}. ${ord} loss in a row! 🔥`,
                            `${winnerName} beat ${teamName}, ${finalScore}! That's ${straight} straight losses for ${teamName}. Life is good! 😌`,
                            `${teamName} lost to ${winnerName}, ${finalScore}. ${ord} straight L! 📉`,
                            `Keep it coming! ${winnerName} beat ${teamName}, ${finalScore}. ${ord} loss in a row! 🎉`,
                            `${teamName} fell to ${winnerName}, ${finalScore}. That's ${straight} in a row! 👀`,
                            `The slide continues. ${teamName} lost ${finalScore} to ${winnerName}. ${ord} straight! ⚖️`
                          ];
                        } else if (isBigMargin) {
                          messageStyles = [
                            `All is right with the world. ${teamName} lost by ${margin}, ${finalScore}! 🌍`,
                            `${teamName} got demolished ${finalScore}. 📉`,
                            `That's what I'm talking about. ${teamName} lost by ${margin}, ${finalScore}! 👏`,
                            `Poetry. ${teamName} down ${finalScore}. 📜`,
                            `Chef's kiss. ${teamName} lost ${finalScore}. 👨‍🍳💋`,
                            `My day just got better. ${teamName} lost ${finalScore}. ☀️`
                          ];
                        } else {
                          messageStyles = [
                            `So... ${winnerName} beat ${teamName}, ${finalScore}. 😬`,
                            `Yes! ${winnerName} took down ${teamName}, ${finalScore}.`,
                            `${teamName} lost to ${winnerName}, ${finalScore}. 👀`,
                            `Couldn't happen to a nicer team. ${teamName} lost to ${winnerName}, ${finalScore}. 🙃`,
                            `${teamName} just made my day. Lost to ${winnerName}, ${finalScore}. 🎉`,
                            `${teamName} took the L against ${winnerName}, ${finalScore}. 😏`,
                            `That's what I'm talking about. ${winnerName} beat ${teamName}, ${finalScore}. 👏`,
                            `${teamName} adding to the highlight reel... of losses. Lost to ${winnerName}, ${finalScore}. 📹`,
                            `The universe is in balance. ${teamName} lost to ${winnerName}, ${finalScore}. ⚖️`,
                            `FINAL: ${winnerName} beats ${teamName}, ${finalScore}.`,
                            `THEY LOST! ${teamName} fell to ${winnerName}, ${finalScore}.`,
                            `GAME OVER: ${teamName} loses to ${winnerName}, ${finalScore}.`,
                            `Christmas came early. ${teamName} lost to ${winnerName}, ${finalScore}. 🎄`
                          ];
                        }

                        const randomMessage = messageStyles[Math.floor(Math.random() * messageStyles.length)];

                        // CONTEXT-AWARE TRASH TALK: append a box-score dig when there is one
                        const statLine = await buildStatLine(league, loser, winner, event);

                        // STREAK MILESTONES: 3+ straight losses upgrades the title
                        const isMilestone = lossStreak !== null && lossStreak >= 3;
                        const title = isMilestone ? "🎉 THEY LOST AGAIN!" : "🎉 THEY LOST!";

                        // The push notification body stays short — iOS truncates banners/lock-screen
                        // text after a line or two, so the box-score dig and streak note go in `data`
                        // instead, for the app to show in full on the celebration screen after tap.
                        const body = randomMessage;
                        // (The streak itself is now stated in the body for 2+ losses.)
                        const detailParts = [];
                        if (statLine) detailParts.push(statLine);
                        const detail = detailParts.join(' ');

                        // DEDUPLICATE by userId field to prevent double-notifications
                        // when a user has both an old token-keyed doc and a new userId-keyed doc.
                        // Falls back to fcmToken as the dedup key if userId is not present.
                        const seenUsers = new Map();
                        usersSnapshot.forEach(userDoc => {
                            const userData = userDoc.data();
                            const dedupeKey = userData.userId || userData.fcmToken;
                            if (dedupeKey && !seenUsers.has(dedupeKey)) {
                                seenUsers.set(dedupeKey, userData);
                            }
                        });

                        console.log(`👥 After dedup: ${seenUsers.size} unique user(s) to notify (${usersSnapshot.size} raw docs)`);

                        // CLAIM the game atomically before sending — create() fails if a
                        // concurrent run already claimed it, so nobody gets double-pinged.
                        try {
                            await gameRef.create({
                                sentAt: admin.firestore.FieldValue.serverTimestamp(),
                                matchup: `${teamName} vs ${winnerName}`,
                                gameDate: gameDateNY,
                                loserId: loserTeamId,
                                league: league,
                                lossStreak: lossStreak,
                                notifiedUsers: seenUsers.size
                            });
                        } catch (claimErr) {
                            console.log(`⏭️ Skipped (claimed by concurrent run): game ${event.id}`);
                            continue;
                        }

                        // SEND TO EACH UNIQUE USER
                        const notifications = [];
                        seenUsers.forEach((userData) => {
                            const token = userData.fcmToken;

                            if (!token) return;

                            const payload = {
                                notification: {
                                    title,
                                    body
                                },
                                apns: {
                                    payload: {
                                        aps: {
                                            alert: {
                                                title,
                                                body
                                            },
                                            sound: "default",
                                            badge: 1,
                                            "content-available": 1
                                        }
                                    },
                                    headers: {
                                        "apns-priority": "10",
                                        "apns-push-type": "alert"
                                    }
                                },
                                data: {
                                    gameId: String(event.id),
                                    teamName: String(teamName),
                                    score: `${loser.score}-${winner.score}`,
                                    league: league,
                                    lossStreak: String(lossStreak ?? ''),
                                    detail: detail
                                },
                                token: token
                            };

                            const tokenSuffix = token.slice(-8);
                            notifications.push(
                                fcm.send(payload)
                                    .then(() => console.log(`📤 FCM sent: ...${tokenSuffix}`))
                                    .catch(err => console.error(`❌ FCM failed: ...${tokenSuffix}`, err.message))
                            );
                        });

                        await Promise.all(notifications);
                        console.log(`✅ Sent notifications for game ${event.id}: ${seenUsers.size} unique user(s) notified`);
                    } catch (error) {
                        console.error(`❌ Alert flow failed for game ${event.id}:`, error);
                    }
                }
            }
        } catch (err) {
            console.error(`❌ Error processing ${league}:`, err.message);
        }
    }
    console.log(`✅ Score check complete!`);
});