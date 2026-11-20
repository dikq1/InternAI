/**
 * Higher-education institutions of Kazakhstan (universities, academies,
 * institutes and international branch campuses) used by the profile form.
 *
 * HOW TO UPDATE
 * - Add / rename / remove entries in `UNIVERSITIES` below. Keep `id` stable:
 *   it is only used as a React key, the profile stores the display name.
 * - `ru` is the official Russian name, `en` the English one, `short` the
 *   common abbreviation. `aliases` are extra search terms (old names,
 *   Kazakh spelling, transliterations).
 * - The list is grouped by city purely for readability; the UI sorts by name.
 *
 * Source: register of HEIs of the Ministry of Science and Higher Education
 * of the Republic of Kazakhstan (state, national, private and branch
 * campuses), checked 2026-11. Names change from time to time — when a
 * university is renamed, update `ru`/`en` and move the old name to `aliases`
 * so profiles saved with the old name are still recognised.
 */
import type { Locale } from "../types";
import { normalizeSearch } from "../utils";

export interface UniversityDef {
  id: string;
  ru: string;
  en: string;
  short?: string;
  city: string;
  aliases?: string[];
}

export const UNIVERSITIES: UniversityDef[] = [
  /* ---------------- Astana ---------------- */
  { id: "nu", ru: "Назарбаев Университет", en: "Nazarbayev University", short: "NU", city: "Астана", aliases: ["Назарбаев университет", "Nazarbayev"] },
  { id: "enu", ru: "Евразийский национальный университет им. Л.Н. Гумилёва", en: "L.N. Gumilyov Eurasian National University", short: "ЕНУ", city: "Астана", aliases: ["ENU", "Gumilyov", "Гумилев", "Л.Н. Гумилев атындағы Еуразия ұлттық университеті"] },
  { id: "aitu", ru: "Astana IT University", en: "Astana IT University", short: "AITU", city: "Астана", aliases: ["Астана IT университет", "АИТУ"] },
  { id: "katru", ru: "Казахский агротехнический исследовательский университет им. С. Сейфуллина", en: "S. Seifullin Kazakh Agrotechnical Research University", short: "КАТИУ", city: "Астана", aliases: ["KATRU", "Сейфуллин", "Seifullin", "КАТУ"] },
  { id: "amu", ru: "Медицинский университет Астана", en: "Astana Medical University", short: "МУА", city: "Астана", aliases: ["AMU", "Астана медицина университеті"] },
  { id: "kazguu", ru: "Университет КАЗГЮУ им. М.С. Нарикбаева", en: "Maqsut Narikbayev University", short: "MNU", city: "Астана", aliases: ["KAZGUU", "КАЗГЮУ", "Narikbayev", "Нарикбаев"] },
  { id: "apa", ru: "Академия государственного управления при Президенте Республики Казахстан", en: "Academy of Public Administration under the President of the Republic of Kazakhstan", short: "АГУ", city: "Астана", aliases: ["APA", "Академия госуправления"] },
  { id: "kazuefmt", ru: "Казахский университет экономики, финансов и международной торговли", en: "Kazakh University of Economics, Finance and International Trade", short: "КазУЭФМТ", city: "Астана", aliases: ["KUEFIT", "КазУЭФиМТ"] },
  { id: "kaznui", ru: "Казахский национальный университет искусств", en: "Kazakh National University of Arts", short: "КазНУИ", city: "Астана", aliases: ["KazNUA"] },
  { id: "kaznac", ru: "Казахская национальная академия хореографии", en: "Kazakh National Academy of Choreography", short: "КНАХ", city: "Астана" },
  { id: "kazutb", ru: "Казахский университет технологии и бизнеса им. К. Кулажанова", en: "K. Kulazhanov Kazakh University of Technology and Business", short: "КазУТБ", city: "Астана", aliases: ["KazUTB"] },
  { id: "astana-u", ru: "Университет «Астана»", en: "Astana University", city: "Астана" },
  { id: "aiu", ru: "Международный университет Астана", en: "Astana International University", short: "AIU", city: "Астана", aliases: ["Astana International"] },
  { id: "esil", ru: "Esil University", en: "Esil University", city: "Астана", aliases: ["Университет Есиль", "Есиль"] },
  { id: "turan-astana", ru: "Университет «Туран-Астана»", en: "Turan-Astana University", city: "Астана" },
  { id: "fa", ru: "Финансовая академия", en: "Financial Academy", city: "Астана", aliases: ["Financial Academy Astana"] },
  { id: "eagi", ru: "Евразийский гуманитарный институт им. А.К. Кусаинова", en: "A.K. Kussainov Eurasian Humanities Institute", short: "ЕАГИ", city: "Астана", aliases: ["EAGI"] },
  { id: "msu-kz", ru: "Казахстанский филиал МГУ им. М.В. Ломоносова", en: "Kazakhstan Branch of Lomonosov Moscow State University", short: "МГУ", city: "Астана", aliases: ["MSU", "Lomonosov"] },
  { id: "coventry-kz", ru: "Coventry University Kazakhstan", en: "Coventry University Kazakhstan", city: "Астана", aliases: ["Ковентри"] },
  { id: "cardiff-kz", ru: "Cardiff University Kazakhstan", en: "Cardiff University Kazakhstan", city: "Астана", aliases: ["Кардифф"] },
  { id: "ndu", ru: "Национальный университет обороны им. Первого Президента РК — Елбасы", en: "National Defense University", short: "НУО", city: "Астана" },
  { id: "lea", ru: "Академия правоохранительных органов при Генеральной прокуратуре РК", en: "Law Enforcement Academy under the Prosecutor General's Office", city: "Астана", aliases: ["Косшы"] },

  /* ---------------- Almaty & Almaty region ---------------- */
  { id: "kaznu", ru: "Казахский национальный университет им. аль-Фараби", en: "Al-Farabi Kazakh National University", short: "КазНУ", city: "Алматы", aliases: ["KazNU", "аль-Фараби", "al-Farabi", "Әл-Фараби атындағы Қазақ ұлттық университеті"] },
  { id: "satbayev", ru: "Satbayev University (КазНИТУ им. К.И. Сатпаева)", en: "Satbayev University", short: "КазНИТУ", city: "Алматы", aliases: ["КазНТУ", "Сатпаев", "Satpayev", "KazNRTU"] },
  { id: "kbtu", ru: "Казахстанско-Британский технический университет", en: "Kazakh-British Technical University", short: "КБТУ", city: "Алматы", aliases: ["KBTU"] },
  { id: "kimep", ru: "Университет КИМЭП", en: "KIMEP University", short: "KIMEP", city: "Алматы", aliases: ["КИМЭП"] },
  { id: "narxoz", ru: "Университет Нархоз", en: "Narxoz University", city: "Алматы", aliases: ["Нархоз", "КазЭУ"] },
  { id: "sdu", ru: "SDU University (Университет имени Сулеймана Демиреля)", en: "SDU University", short: "SDU", city: "Каскелен", aliases: ["СДУ", "Suleyman Demirel", "Сулейман Демирель"] },
  { id: "iitu", ru: "Международный университет информационных технологий", en: "International Information Technology University", short: "МУИТ", city: "Алматы", aliases: ["IITU"] },
  { id: "aues", ru: "Алматинский университет энергетики и связи им. Г. Даукеева", en: "G. Daukeyev Almaty University of Power Engineering and Telecommunications", short: "АУЭС", city: "Алматы", aliases: ["AUES", "Даукеев"] },
  { id: "kaznmu", ru: "Казахский национальный медицинский университет им. С.Д. Асфендиярова", en: "S.D. Asfendiyarov Kazakh National Medical University", short: "КазНМУ", city: "Алматы", aliases: ["KazNMU", "Асфендияров"] },
  { id: "kaznpu", ru: "Казахский национальный педагогический университет им. Абая", en: "Abai Kazakh National Pedagogical University", short: "КазНПУ", city: "Алматы", aliases: ["KazNPU", "Абай"] },
  { id: "kaznaru", ru: "Казахский национальный аграрный исследовательский университет", en: "Kazakh National Agrarian Research University", short: "КазНАИУ", city: "Алматы", aliases: ["KazNARU", "КазНАУ"] },
  { id: "kaznwpu", ru: "Казахский национальный женский педагогический университет", en: "Kazakh National Women's Teacher Training University", short: "КазНЖПУ", city: "Алматы", aliases: ["KazNWTTU"] },
  { id: "ablaikhan", ru: "Казахский университет международных отношений и мировых языков им. Абылай хана", en: "Ablai Khan Kazakh University of International Relations and World Languages", short: "КазУМОиМЯ", city: "Алматы", aliases: ["Абылай хан", "Ablai Khan", "КазУМО"] },
  { id: "zhurgenov", ru: "Казахская национальная академия искусств им. Т. Жургенова", en: "T. Zhurgenov Kazakh National Academy of Arts", short: "КазНАИ", city: "Алматы", aliases: ["Жургенов"] },
  { id: "kurmangazy", ru: "Казахская национальная консерватория им. Курмангазы", en: "Kurmangazy Kazakh National Conservatory", city: "Алматы", aliases: ["Консерватория"] },
  { id: "kazast", ru: "Казахская академия спорта и туризма", en: "Kazakh Academy of Sport and Tourism", short: "КазАСТ", city: "Алматы", aliases: ["KazAST"] },
  { id: "turan", ru: "Университет «Туран»", en: "Turan University", city: "Алматы", aliases: ["Туран"] },
  { id: "uib", ru: "Университет международного бизнеса им. К. Сагадиева", en: "K. Sagadiyev University of International Business", short: "UIB", city: "Алматы", aliases: ["УМБ", "Сагадиев"] },
  { id: "almau", ru: "Алматы Менеджмент Университет", en: "Almaty Management University", short: "AlmaU", city: "Алматы", aliases: ["МАБ", "Международная академия бизнеса"] },
  { id: "dku", ru: "Казахстанско-Немецкий университет", en: "German-Kazakh University", short: "DKU", city: "Алматы", aliases: ["КНУ", "Немецко-Казахстанский университет"] },
  { id: "krmu", ru: "Казахстанско-Российский медицинский университет", en: "Kazakh-Russian Medical University", short: "КРМУ", city: "Алматы", aliases: ["KRMU"] },
  { id: "kazmu-sph", ru: "Казахстанский медицинский университет «ВШОЗ»", en: "Kazakhstan's Medical University \"KSPH\"", short: "ВШОЗ", city: "Алматы", aliases: ["KSPH", "Высшая школа общественного здравоохранения"] },
  { id: "kups", ru: "Казахский университет путей сообщения", en: "Kazakh University of Ways of Communications", short: "КУПС", city: "Алматы", aliases: ["KUWC"] },
  { id: "alt", ru: "Академия логистики и транспорта", en: "Academy of Logistics and Transport", short: "ALT", city: "Алматы", aliases: ["КазАТК", "ALT University", "Тынышпаев"] },
  { id: "caa", ru: "Академия гражданской авиации", en: "Civil Aviation Academy", short: "АГА", city: "Алматы", aliases: ["CAA"] },
  { id: "caspian", ru: "Каспийский общественный университет", en: "Caspian University", city: "Алматы", aliases: ["Caspian", "Каспийский университет"] },
  { id: "atu", ru: "Алматинский технологический университет", en: "Almaty Technological University", short: "АТУ", city: "Алматы", aliases: ["ATU"] },
  { id: "iec", ru: "Международная образовательная корпорация (КазГАСА)", en: "International Educational Corporation (KazGASA)", short: "МОК", city: "Алматы", aliases: ["КазГАСА", "KazGASA", "КАУ", "IEC"] },
  { id: "uflbc", ru: "Университет иностранных языков и деловой карьеры", en: "University of Foreign Languages and Business Career", short: "УИЯиДК", city: "Алматы" },
  { id: "etu", ru: "Евразийский технологический университет", en: "Eurasian Technological University", short: "ЕТУ", city: "Алматы" },
  { id: "kainar", ru: "Университет «Кайнар»", en: "Kainar University", city: "Алматы", aliases: ["Академия Кайнар"] },
  { id: "dmu-kz", ru: "De Montfort University Kazakhstan", en: "De Montfort University Kazakhstan", short: "DMU", city: "Алматы", aliases: ["Де Монфорт"] },
  { id: "almaty-mvd", ru: "Алматинская академия МВД им. М. Есбулатова", en: "M. Yesbulatov Almaty Academy of the Ministry of Internal Affairs", city: "Алматы", aliases: ["Академия МВД Алматы"] },
  { id: "kazitu", ru: "Казахстанский инженерно-технологический университет", en: "Kazakhstan Engineering and Technological University", short: "КазИТУ", city: "Алматы" },
  { id: "almaty-humec", ru: "Алматинский гуманитарно-экономический университет", en: "Almaty Humanitarian-Economic University", short: "АГЭУ", city: "Алматы" },
  { id: "zhetysu", ru: "Жетысуский университет им. И. Жансугурова", en: "Ilyas Zhansugurov Zhetysu University", short: "ЖУ", city: "Талдыкорган", aliases: ["Жансугуров", "Zhetysu"] },

  /* ---------------- Shymkent & Turkistan ---------------- */
  { id: "auezov", ru: "Южно-Казахстанский университет им. М. Ауэзова", en: "M. Auezov South Kazakhstan University", short: "ЮКУ", city: "Шымкент", aliases: ["ЮКГУ", "Ауэзов", "Auezov", "SKU"] },
  { id: "skma", ru: "Южно-Казахстанская медицинская академия", en: "South Kazakhstan Medical Academy", short: "ЮКМА", city: "Шымкент", aliases: ["SKMA"] },
  { id: "skpu", ru: "Южно-Казахстанский педагогический университет им. У. Джанибекова", en: "U. Zhanibekov South Kazakhstan Pedagogical University", short: "ЮКПУ", city: "Шымкент", aliases: ["Джанибеков"] },
  { id: "miras", ru: "Университет «Мирас»", en: "Miras University", city: "Шымкент" },
  { id: "shymkent-u", ru: "Шымкентский университет", en: "Shymkent University", city: "Шымкент" },
  { id: "kuatbekov", ru: "Университет дружбы народов им. академика А. Куатбекова", en: "A. Kuatbekov Peoples' Friendship University", short: "УДН", city: "Шымкент" },
  { id: "silkway", ru: "Международный университет Silkway", en: "Silkway International University", city: "Шымкент", aliases: ["Силквей"] },
  { id: "rsiu", ru: "Региональный социально-инновационный университет", en: "Regional Social-Innovative University", short: "РСИУ", city: "Шымкент" },
  { id: "ihtu", ru: "Международный гуманитарно-технический университет", en: "International Humanitarian and Technical University", short: "МГТУ", city: "Шымкент" },
  { id: "yasawi", ru: "Международный казахско-турецкий университет им. Х.А. Ясави", en: "Khoja Akhmet Yassawi International Kazakh-Turkish University", short: "МКТУ", city: "Туркестан", aliases: ["Ясави", "Yassawi", "Yasawi"] },
  { id: "iuth", ru: "Международный университет туризма и гостеприимства", en: "International University of Tourism and Hospitality", short: "МУТиГ", city: "Туркестан" },

  /* ---------------- Central Kazakhstan ---------------- */
  { id: "buketov", ru: "Карагандинский университет им. академика Е.А. Букетова", en: "Karaganda Buketov University", short: "КарУ", city: "Караганда", aliases: ["КарГУ", "Букетов", "Buketov"] },
  { id: "kstu", ru: "Карагандинский технический университет им. Абылкаса Сагинова", en: "Abylkas Saginov Karaganda Technical University", short: "КарТУ", city: "Караганда", aliases: ["КарГТУ", "Сагинов"] },
  { id: "qmu", ru: "Медицинский университет Караганды", en: "Karaganda Medical University", short: "МУК", city: "Караганда", aliases: ["КГМУ", "QMU"] },
  { id: "keu", ru: "Карагандинский университет Казпотребсоюза", en: "Karaganda University of Kazpotrebsoyuz", short: "КарУК", city: "Караганда", aliases: ["КЭУК"] },
  { id: "bolashaq-krg", ru: "Академия «Bolashaq»", en: "Bolashaq Academy", city: "Караганда", aliases: ["Болашак академия"] },
  { id: "krg-mvd", ru: "Карагандинская академия МВД им. Б. Бейсенова", en: "B. Beisenov Karaganda Academy of the Ministry of Internal Affairs", city: "Караганда" },
  { id: "kiu", ru: "Карагандинский индустриальный университет", en: "Karaganda Industrial University", short: "КИУ", city: "Темиртау", aliases: ["КГИУ"] },
  { id: "zhezu", ru: "Жезказганский университет им. О.А. Байконурова", en: "O.A. Baikonurov Zhezkazgan University", short: "ЖезУ", city: "Жезказган", aliases: ["Байконуров"] },

  /* ---------------- West ---------------- */
  { id: "zhubanov", ru: "Актюбинский региональный университет им. К. Жубанова", en: "K. Zhubanov Aktobe Regional University", short: "АРУ", city: "Актобе", aliases: ["Жубанов", "АРГУ"] },
  { id: "zkmu", ru: "Западно-Казахстанский медицинский университет им. Марата Оспанова", en: "West Kazakhstan Marat Ospanov Medical University", short: "ЗКМУ", city: "Актобе", aliases: ["Оспанов"] },
  { id: "kriu", ru: "Казахско-Русский международный университет", en: "Kazakh-Russian International University", city: "Актобе" },
  { id: "baishev", ru: "Актюбинский университет им. С. Баишева", en: "S. Baishev Aktobe University", city: "Актобе", aliases: ["Баишев"] },
  { id: "dosmukhamedov", ru: "Атырауский университет им. Х. Досмухамедова", en: "Kh. Dosmukhamedov Atyrau University", short: "АУ", city: "Атырау", aliases: ["Досмухамедов"] },
  { id: "aogu", ru: "Атырауский университет нефти и газа им. С. Утебаева", en: "S. Utebayev Atyrau University of Oil and Gas", short: "АУНГ", city: "Атырау", aliases: ["Утебаев"] },
  { id: "yessenov", ru: "Каспийский университет технологий и инжиниринга им. Ш. Есенова", en: "Sh. Yessenov Caspian University of Technology and Engineering", short: "Yessenov University", city: "Актау", aliases: ["Есенов", "Yessenov"] },
  { id: "utemisov", ru: "Западно-Казахстанский университет им. М. Утемисова", en: "M. Utemisov West Kazakhstan University", short: "ЗКУ", city: "Уральск", aliases: ["Утемисов"] },
  { id: "zhangirkhan", ru: "Западно-Казахстанский аграрно-технический университет им. Жангир хана", en: "Zhangir Khan West Kazakhstan Agrarian Technical University", short: "ЗКАТУ", city: "Уральск", aliases: ["Жангир хан"] },
  { id: "zkitu", ru: "Западно-Казахстанский инновационно-технологический университет", en: "West Kazakhstan Innovation and Technological University", short: "ЗКИТУ", city: "Уральск" },
  { id: "kuits", ru: "Казахстанский университет инновационных и телекоммуникационных систем", en: "Kazakhstan University of Innovative and Telecommunication Systems", short: "КазИИТУ", city: "Уральск" },

  /* ---------------- North ---------------- */
  { id: "toraighyrov", ru: "Торайгыров университет", en: "Toraighyrov University", short: "ТоU", city: "Павлодар", aliases: ["ПГУ им. Торайгырова", "Торайгыров"] },
  { id: "margulan", ru: "Павлодарский педагогический университет им. Ә. Марғұлана", en: "Margulan University", city: "Павлодар", aliases: ["Маргулан", "ППУ"] },
  { id: "ineu", ru: "Инновационный Евразийский университет", en: "Innovative University of Eurasia", short: "ИнЕУ", city: "Павлодар", aliases: ["InEU"] },
  { id: "eiti", ru: "Екибастузский инженерно-технический институт им. К. Сатпаева", en: "K. Satpayev Ekibastuz Engineering and Technical Institute", short: "ЕИТИ", city: "Экибастуз" },
  { id: "kozybayev", ru: "Северо-Казахстанский университет им. М. Козыбаева", en: "Manash Kozybayev North Kazakhstan University", short: "СКУ", city: "Петропавловск", aliases: ["Козыбаев", "СКГУ"] },
  { id: "baitursynov", ru: "Костанайский региональный университет им. А. Байтурсынулы", en: "A. Baitursynuly Kostanay Regional University", short: "КРУ", city: "Костанай", aliases: ["Байтурсынов", "КГУ им. Байтурсынова"] },
  { id: "dulatov", ru: "Костанайский инженерно-экономический университет им. М. Дулатова", en: "M. Dulatov Kostanay Engineering and Economics University", short: "КИнЭУ", city: "Костанай" },
  { id: "kst-mvd", ru: "Костанайская академия МВД им. Ш. Кабылбаева", en: "Sh. Kabylbayev Kostanay Academy of the Ministry of Internal Affairs", city: "Костанай" },
  { id: "aldamzhar", ru: "Костанайский социально-технический университет им. З. Алдамжар", en: "Z. Aldamzhar Kostanay Social-Technical University", city: "Костанай" },
  { id: "rii", ru: "Рудненский индустриальный институт", en: "Rudny Industrial Institute", short: "РИИ", city: "Рудный" },
  { id: "ualikhanov", ru: "Кокшетауский университет им. Ш. Уалиханова", en: "Sh. Ualikhanov Kokshetau University", city: "Кокшетау", aliases: ["Уалиханов", "КГУ им. Уалиханова"] },
  { id: "myrzakhmetov", ru: "Кокшетауский университет им. А. Мырзахметова", en: "A. Myrzakhmetov Kokshetau University", city: "Кокшетау" },
  { id: "civil-defence", ru: "Академия гражданской защиты им. Малика Габдуллина", en: "Malik Gabdullin Academy of Civil Defence", city: "Кокшетау" },

  /* ---------------- East ---------------- */
  { id: "serikbayev", ru: "Восточно-Казахстанский технический университет им. Д. Серикбаева", en: "D. Serikbayev East Kazakhstan Technical University", short: "ВКТУ", city: "Усть-Каменогорск", aliases: ["Серикбаев", "EKTU"] },
  { id: "amanzholov", ru: "Восточно-Казахстанский университет им. С. Аманжолова", en: "S. Amanzholov East Kazakhstan University", short: "ВКУ", city: "Усть-Каменогорск", aliases: ["Аманжолов"] },
  { id: "kafu", ru: "Казахстанско-Американский свободный университет", en: "Kazakhstan-American Free University", short: "КАСУ", city: "Усть-Каменогорск", aliases: ["KAFU"] },
  { id: "shakarim", ru: "Университет имени Шакарима города Семей", en: "Shakarim University of Semey", city: "Семей", aliases: ["Шакарим", "Shakarim"] },
  { id: "smu", ru: "Медицинский университет Семей", en: "Semey Medical University", short: "МУС", city: "Семей", aliases: ["SMU", "ГМУ Семей"] },
  { id: "bokeikhan", ru: "Alikhan Bokeikhan University", en: "Alikhan Bokeikhan University", city: "Семей", aliases: ["Алихан Бокейхан", "Университет Алихана Бокейхана"] },
  { id: "kgiu", ru: "Казахский гуманитарно-юридический инновационный университет", en: "Kazakh Humanitarian Law Innovative University", short: "КазГЮИУ", city: "Семей" },

  /* ---------------- South ---------------- */
  { id: "korkyt", ru: "Кызылординский университет им. Коркыт Ата", en: "Korkyt Ata Kyzylorda University", city: "Кызылорда", aliases: ["Коркыт Ата", "Korkyt"] },
  { id: "bolashak-kzo", ru: "Университет «Болашак» (Кызылорда)", en: "Bolashak University (Kyzylorda)", city: "Кызылорда" },
  { id: "dulati", ru: "Таразский региональный университет им. М.Х. Дулати", en: "M.Kh. Dulaty Taraz Regional University", short: "ТарРУ", city: "Тараз", aliases: ["Дулати", "ТарГУ", "Dulaty"] },
  { id: "murtaza", ru: "Таразский университет им. Шерхана Муртазы", en: "Sherkhan Murtaza Taraz University", city: "Тараз", aliases: ["ТИГУ", "Таразский инновационно-гуманитарный университет"] },
];

export function universityName(u: UniversityDef, locale: Locale): string {
  return locale === "en" ? u.en : u.ru;
}

/** Text the combobox searches in: every name, abbreviation, alias and the city. */
export function universitySearchText(u: UniversityDef): string {
  return normalizeSearch([u.ru, u.en, u.short ?? "", u.city, ...(u.aliases ?? [])].join(" "));
}

/** Recognise a stored value (any language, abbreviation or alias). */
export function findUniversity(raw: string | null | undefined): UniversityDef | undefined {
  if (!raw) return undefined;
  const v = normalizeSearch(raw.replace(/\s*\(.*\)\s*$/, ""));
  const full = normalizeSearch(raw);
  return UNIVERSITIES.find((u) =>
    [u.ru, u.en, u.short, ...(u.aliases ?? [])].some((n) => {
      if (!n) return false;
      const x = normalizeSearch(n);
      return x === v || x === full;
    }),
  );
}
