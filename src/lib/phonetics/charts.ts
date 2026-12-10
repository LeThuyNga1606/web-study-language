/**
 * Bảng phát âm: IPA tiếng Anh (giọng Anh chuẩn, cùng kiểu phiên âm với từ vựng của khóa) và Pinyin.
 * Mỗi âm kèm từ ví dụ để bấm nghe — giọng máy đọc cả từ chính xác hơn đọc một âm đứng lẻ.
 */
export type Sound = { symbol: string; word: string; wordSound: string; meaning: string; tip?: string };
export type SoundGroup = { title: string; note?: string; sounds: Sound[] };
export type Rule = { title: string; columns: string[]; rows: string[][] };

const s = (symbol: string, word: string, wordSound: string, meaning: string, tip?: string): Sound => ({ symbol, word, wordSound, meaning, tip });

export const IPA_GROUPS: SoundGroup[] = [
  {
    title: "Nguyên âm đơn (12)",
    note: "Dấu ː là âm kéo dài. Cặp dài/ngắn khác cả độ dài lẫn khẩu hình.",
    sounds: [
      s("iː", "sheep", "/ʃiːp/", "con cừu", "“i” kéo dài, môi như đang cười"),
      s("ɪ", "ship", "/ʃɪp/", "con tàu", "ngắn, nằm giữa “i” và “ê”"),
      s("e", "bed", "/bed/", "cái giường", "gần “e” tiếng Việt"),
      s("æ", "cat", "/kæt/", "con mèo", "há miệng rộng, giữa “a” và “e”"),
      s("ɑː", "car", "/kɑː/", "ô tô", "“a” sâu và dài"),
      s("ɒ", "hot", "/hɒt/", "nóng", "“o” ngắn, tròn môi"),
      s("ɔː", "door", "/dɔː/", "cửa", "“o” dài"),
      s("ʊ", "book", "/bʊk/", "sách", "“u” ngắn, môi thả lỏng"),
      s("uː", "food", "/fuːd/", "đồ ăn", "“u” dài, môi tròn"),
      s("ʌ", "cup", "/kʌp/", "cái cốc", "gần “ă”"),
      s("ɜː", "bird", "/bɜːd/", "con chim", "“ơ” dài"),
      s("ə", "about", "/əˈbaʊt/", "về", "“ơ” rất nhẹ, chỉ ở âm tiết không nhấn"),
    ],
  },
  {
    title: "Nguyên âm đôi (8)",
    note: "Trượt từ âm đầu sang âm sau, âm đầu rõ và dài hơn.",
    sounds: [
      s("eɪ", "day", "/deɪ/", "ngày", "“ây”"),
      s("aɪ", "my", "/maɪ/", "của tôi", "“ai”"),
      s("ɔɪ", "boy", "/bɔɪ/", "cậu bé", "“oi”"),
      s("aʊ", "now", "/naʊ/", "bây giờ", "“ao”"),
      s("əʊ", "go", "/ɡəʊ/", "đi", "“âu”"),
      s("ɪə", "near", "/nɪə/", "gần", "“ia”"),
      s("eə", "hair", "/heə/", "tóc", "“e-ơ”"),
      s("ʊə", "tour", "/tʊə/", "chuyến đi", "“ua”; nhiều người đọc thành /tɔː/"),
    ],
  },
  {
    title: "Phụ âm (24)",
    note: "Người Việt hay bỏ phụ âm cuối — hãy đọc rõ âm cuối của từ.",
    sounds: [
      s("p", "pen", "/pen/", "bút", "bật hơi, khác “p” tiếng Việt"),
      s("b", "bag", "/bæɡ/", "túi"),
      s("t", "tea", "/tiː/", "trà", "bật hơi, đầu lưỡi chạm lợi"),
      s("d", "dog", "/dɒɡ/", "con chó"),
      s("k", "key", "/kiː/", "chìa khóa", "bật hơi"),
      s("ɡ", "game", "/ɡeɪm/", "trò chơi"),
      s("tʃ", "chair", "/tʃeə/", "ghế", "“ch” tròn môi, bật mạnh"),
      s("dʒ", "job", "/dʒɒb/", "việc làm", "như /tʃ/ nhưng rung cổ họng"),
      s("f", "fish", "/fɪʃ/", "cá"),
      s("v", "very", "/ˈveri/", "rất"),
      s("θ", "think", "/θɪŋk/", "nghĩ", "đặt lưỡi giữa hai răng, thổi hơi"),
      s("ð", "this", "/ðɪs/", "cái này", "lưỡi như /θ/ nhưng rung cổ họng"),
      s("s", "see", "/siː/", "nhìn"),
      s("z", "zoo", "/zuː/", "sở thú", "như /s/ nhưng rung cổ họng"),
      s("ʃ", "she", "/ʃiː/", "cô ấy", "“s” tròn môi"),
      s("ʒ", "vision", "/ˈvɪʒn/", "tầm nhìn", "như /ʃ/ nhưng rung cổ họng"),
      s("h", "hat", "/hæt/", "mũ"),
      s("m", "man", "/mæn/", "người đàn ông"),
      s("n", "no", "/nəʊ/", "không"),
      s("ŋ", "sing", "/sɪŋ/", "hát", "“ng”"),
      s("l", "leg", "/leɡ/", "chân", "cuối từ vẫn phải nâng đầu lưỡi (ball)"),
      s("r", "red", "/red/", "đỏ", "cong lưỡi, không rung"),
      s("j", "yes", "/jes/", "vâng", "gần “d/gi” giọng miền Nam"),
      s("w", "we", "/wiː/", "chúng ta", "tròn môi như “u”"),
    ],
  },
];

export const PINYIN_GROUPS: SoundGroup[] = [
  {
    title: "Thanh điệu (4 thanh + thanh nhẹ)",
    sounds: [
      s("ā — thanh 1", "妈", "mā", "mẹ", "cao, ngang đều"),
      s("á — thanh 2", "麻", "má", "cây gai", "đi lên, như dấu sắc nhưng dài hơn"),
      s("ǎ — thanh 3", "马", "mǎ", "ngựa", "thấp xuống rồi hơi lên"),
      s("à — thanh 4", "骂", "mà", "mắng", "từ cao rơi nhanh xuống"),
      s("a — thanh nhẹ", "爸爸", "bàba", "bố", "âm tiết sau đọc ngắn, nhẹ"),
    ],
  },
  {
    title: "Thanh mẫu — âm môi và đầu lưỡi",
    sounds: [
      s("b", "爸爸", "bàba", "bố", "như “p” tiếng Việt, không bật hơi"),
      s("p", "朋友", "péngyou", "bạn bè", "bật hơi mạnh"),
      s("m", "妈妈", "māma", "mẹ"),
      s("f", "飞机", "fēijī", "máy bay", "“ph”"),
      s("d", "大家", "dàjiā", "mọi người", "như “t” tiếng Việt"),
      s("t", "他们", "tāmen", "họ", "“th” bật hơi"),
      s("n", "你好", "nǐ hǎo", "xin chào"),
      s("l", "来", "lái", "đến"),
      s("g", "哥哥", "gēge", "anh trai", "như “c/k” tiếng Việt"),
      s("k", "可以", "kěyǐ", "có thể", "“kh” bật hơi"),
      s("h", "喝水", "hē shuǐ", "uống nước", "giữa “h” và “kh”"),
    ],
  },
  {
    title: "Thanh mẫu — ba nhóm dễ nhầm",
    note: "j q x: mặt lưỡi, miệng dẹt. zh ch sh r: cong lưỡi. z c s: đầu lưỡi sau răng.",
    sounds: [
      s("j", "今天", "jīntiān", "hôm nay", "“ch” mặt lưỡi, không bật hơi"),
      s("q", "请", "qǐng", "mời", "như j nhưng bật hơi"),
      s("x", "谢谢", "xièxie", "cảm ơn", "“x” miệng dẹt"),
      s("zh", "中国", "Zhōngguó", "Trung Quốc", "“tr” cong lưỡi"),
      s("ch", "吃饭", "chī fàn", "ăn cơm", "như zh nhưng bật hơi"),
      s("sh", "书", "shū", "sách", "“s” cong lưỡi"),
      s("r", "人", "rén", "người", "cong lưỡi, gần “r” không rung"),
      s("z", "再见", "zàijiàn", "tạm biệt", "“ch/ts” đầu lưỡi, không bật hơi"),
      s("c", "菜", "cài", "món ăn", "như z nhưng bật hơi"),
      s("s", "三", "sān", "ba", "“x” đầu lưỡi"),
    ],
  },
  {
    title: "Vận mẫu đơn",
    sounds: [
      s("a", "他", "tā", "anh ấy"),
      s("o", "我", "wǒ", "tôi", "“ua/o” tròn môi"),
      s("e", "喝", "hē", "uống", "gần “ưa/ơ”"),
      s("i", "一", "yī", "một", "đứng đầu viết yi"),
      s("u", "五", "wǔ", "năm", "đứng đầu viết wu"),
      s("ü", "女", "nǚ", "nữ", "đọc “i” nhưng tròn môi; sau j q x viết u"),
      s("-i (zi ci si)", "字", "zì", "chữ", "kéo dài phụ âm, không đọc “i”"),
      s("-i (zhi chi shi ri)", "是", "shì", "là", "giữ lưỡi cong"),
      s("er", "二", "èr", "hai", "“ơ” rồi cong lưỡi"),
    ],
  },
  {
    title: "Vận mẫu kép",
    sounds: [
      s("ai", "买", "mǎi", "mua"),
      s("ei", "北", "běi", "bắc", "“ây”"),
      s("ao", "好", "hǎo", "tốt"),
      s("ou", "走", "zǒu", "đi", "“âu”"),
      s("ia", "家", "jiā", "nhà"),
      s("ie", "写", "xiě", "viết", "“i-ê”"),
      s("ua", "花", "huā", "hoa"),
      s("uo", "多", "duō", "nhiều"),
      s("üe", "学", "xué", "học", "sau j q x viết ue"),
      s("iao", "小", "xiǎo", "nhỏ"),
      s("iu (iou)", "六", "liù", "sáu", "“i-âu”"),
      s("uai", "快", "kuài", "nhanh"),
      s("ui (uei)", "对", "duì", "đúng", "“u-ây”"),
    ],
  },
  {
    title: "Vận mẫu mũi",
    note: "-n: đầu lưỡi chạm lợi. -ng: cuống lưỡi nâng lên.",
    sounds: [
      s("an", "看", "kàn", "xem"),
      s("en", "很", "hěn", "rất", "“ân”"),
      s("in", "新", "xīn", "mới"),
      s("un (uen)", "问", "wèn", "hỏi", "đứng đầu viết wen"),
      s("ün", "云", "yún", "mây"),
      s("ian", "天", "tiān", "trời", "đọc gần “iên”"),
      s("uan", "晚", "wǎn", "muộn"),
      s("üan", "远", "yuǎn", "xa"),
      s("ang", "忙", "máng", "bận"),
      s("eng", "冷", "lěng", "lạnh", "“âng”"),
      s("ing", "听", "tīng", "nghe"),
      s("ong", "东", "dōng", "đông", "“ung”"),
      s("iang", "想", "xiǎng", "muốn"),
      s("uang", "黄", "huáng", "vàng"),
      s("iong", "用", "yòng", "dùng", "đứng đầu viết yong"),
      s("ueng", "翁", "wēng", "ông lão"),
    ],
  },
];

export const PINYIN_RULES: Rule[] = [
  {
    title: "Biến điệu cần nhớ",
    columns: ["Trường hợp", "Đọc thành", "Ví dụ"],
    rows: [
      ["Thanh 3 + thanh 3", "Âm đầu đọc thanh 2", "你好 viết nǐ hǎo, đọc ní hǎo"],
      ["不 trước thanh 4", "bú", "不是 bú shì"],
      ["一 trước thanh 4", "yí", "一个 yí ge"],
      ["一 trước thanh 1, 2, 3", "yì", "一天 yì tiān\n一年 yì nián\n一起 yìqǐ"],
    ],
  },
];

export const IPA_RULES: Rule[] = [
  {
    title: "Đuôi -s / -es và -ed",
    columns: ["Đuôi", "Đọc là", "Sau âm"],
    rows: [
      ["-s / -es", "/s/", "p, t, k, f, θ: stops, works"],
      ["-s / -es", "/ɪz/", "s, z, ʃ, ʒ, tʃ, dʒ: washes"],
      ["-s / -es", "/z/", "các âm còn lại: plays, goes"],
      ["-ed", "/ɪd/", "t, d: wanted, needed"],
      ["-ed", "/t/", "âm vô thanh khác: worked"],
      ["-ed", "/d/", "các âm còn lại: played"],
    ],
  },
];
