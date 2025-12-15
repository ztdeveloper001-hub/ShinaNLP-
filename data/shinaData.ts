export const SHINA_ALPHABET = [
  { roman: "a", urdu: "ا", note: "" },
  { roman: "b", urdu: "ب", note: "" },
  { roman: "p", urdu: "پ", note: "" },
  { roman: "t", urdu: "ت", note: "" },
  { roman: "ṭ", urdu: "ٹ", note: "" },
  { roman: "s", urdu: "س", note: "basic s" },
  { roman: "ǰ", urdu: "ج", note: "" },
  { roman: "č", urdu: "چ", note: "" },
  { roman: "h", urdu: "ح", note: "" },
  { roman: "ǩ", urdu: "خ", note: "" },
  { roman: "c", urdu: "څ", note: "" },
  { roman: "j", urdu: "ځ", note: "" },
  { roman: "ċ", urdu: "ڇ", note: "" },
  { roman: "d", urdu: "د", note: "" },
  { roman: "ḍ", urdu: "ڈ", note: "" },
  { roman: "z", urdu: "ز", note: "" },
  { roman: "ž", urdu: "ژ", note: "" },
  { roman: "ż", urdu: "ڙ", note: "" },
  { roman: "r", urdu: "ر", note: "" },
  { roman: "ṛ", urdu: "ڑ", note: "" },
  { roman: "š", urdu: "ش", note: "" },
  { roman: "ṣ", urdu: "ݜ", note: "" },
  { roman: "ʿ", urdu: "ع", note: "" },
  { roman: "ǧ", urdu: "غ", note: "" },
  { roman: "ŋ", urdu: "ڠ", note: "" },
  { roman: "f", urdu: "ف", note: "" },
  { roman: "k", urdu: "ک", note: "" },
  { roman: "g", urdu: "گ", note: "" },
  { roman: "l", urdu: "ل", note: "" },
  { roman: "m", urdu: "م", note: "" },
  { roman: "n", urdu: "ن", note: "" },
  { roman: "ṇ", urdu: "ݨ", note: "" },
  { roman: "˜", urdu: "ں", note: "" },
  { roman: "w", urdu: "و", note: "" },
  { roman: "y", urdu: "ی", note: "" },
  { roman: "e", urdu: "ے", note: "" },
  { roman: "h_x", urdu: "ہ", note: "explicit token for heh" },
  { roman: "h_h", urdu: "ھ", note: "explicit token for do-chashmi heh" },
  { roman: "ʿ_hamza", urdu: "ء", note: "explicit token for hamza" },
  // Optional Arabic emphatics
  { roman: "s_th", urdu: "ث", note: "optional" },
  { roman: "z_dh", urdu: "ذ", note: "optional" },
  { roman: "s_sad", urdu: "ص", note: "optional" },
  { roman: "d_dad", urdu: "ض", note: "optional" },
  { roman: "t_ta", urdu: "ط", note: "optional" },
  { roman: "z_zah", urdu: "ظ", note: "optional" },
];

export const SHINA_KNOWLEDGE_BASE = [
  // --- EXISTING DATA ---
  { english: "What is your name?", shina: "Thei nom jeek bin?", urdu_shina: "تھے نوم جیک ہن؟" },
  { english: "My name is Kareem.", shina: "Mah nom Kareem bin.", urdu_shina: "مہ نوم کریم ہن۔" },
  { english: "How old are you?", shina: "Tu kache barishae higanu?", urdu_shina: "تُو کچے بارشئے ہِگانو؟" },
  
  // --- NEW DATA FROM IMAGES ---
  
  // Pronouns (Page 48-49)
  { english: "I", shina: "Mah", urdu_shina: "مہ" },
  { english: "You (singular)", shina: "Tu", urdu_shina: "تُو" },
  { english: "He / She / It", shina: "Ro / Rey / Anu", urdu_shina: "روُ / رئے / اَنُ" },
  { english: "We", shina: "Beh", urdu_shina: "بے" },
  { english: "You (plural)", shina: "Tsho", urdu_shina: "چھوُ" },
  { english: "My", shina: "Mei", urdu_shina: "مئی" },
  { english: "Your (singular)", shina: "Thei", urdu_shina: "تھئی" },
  { english: "Our", shina: "Asei", urdu_shina: "اسِئی" },
  { english: "Your (plural)", shina: "Tshei", urdu_shina: "چھئی" },

  // Questions (Page 50-51)
  { english: "Who?", shina: "Ko?", urdu_shina: "کو؟" },
  { english: "What?", shina: "Jek?", urdu_shina: "جیک؟" },
  { english: "Where?", shina: "Kon?", urdu_shina: "کون؟" },
  { english: "When?", shina: "Kare?", urdu_shina: "کرے؟" },
  { english: "Why?", shina: "Ke?", urdu_shina: "کے؟" },
  { english: "How?", shina: "Ke bey?", urdu_shina: "کھے بے؟" },
  { english: "How many?", shina: "Kyak?", urdu_shina: "کیاک؟" },
  { english: "Where is the bazaar?", shina: "Bazar kon han?", urdu_shina: "بازار کون ہن؟" },
  { english: "Where are you going?", shina: "Tu ja bujono?", urdu_shina: "تُو جا بُجنو؟" },
  { english: "How did you come?", shina: "Tu ke bey wato?", urdu_shina: "تُو کھے بے وتو؟" },

  // Locations (Page 52-53)
  { english: "Inside the house", shina: "Got ara", urdu_shina: "گوٹ اَرہ" },
  { english: "Outside the house", shina: "Goti daro", urdu_shina: "گوٹئی دَرو" },
  { english: "On the mountain", shina: "Koj", urdu_shina: "کورج" },
  { english: "Under the bridge", shina: "Seo kero", urdu_shina: "سِیوُی کھِرہ" },
  { english: "Next to the shop", shina: "Dukan kach", urdu_shina: "دُکانکچ" },
  { english: "In the field", shina: "Checher", urdu_shina: "چھیچر" },

  // Opposites (Page 54-55)
  { english: "New", shina: "Nawo", urdu_shina: "ناووُ" },
  { english: "Old", shina: "Pruno", urdu_shina: "پرونوُ" },
  { english: "Big", shina: "Baro", urdu_shina: "بڑو" },
  { english: "Small", shina: "Chunu", urdu_shina: "چُنو" },
  { english: "Good", shina: "Mishto", urdu_shina: "مشٹو" },
  { english: "Bad", shina: "Khacho", urdu_shina: "کھچو" },
  { english: "Clean", shina: "Lam / Lu", urdu_shina: "لَم / لُو" },
  { english: "Dirty", shina: "Charkutu", urdu_shina: "چکرٹو" },

  // Eating (Page 57-59)
  { english: "What did you cook today?", shina: "Ash jek wiginit?", urdu_shina: "اش جیک ویگِینیت؟" },
  { english: "I am very hungry today.", shina: "Mah ash kire uno biganus.", urdu_shina: "مہ اش کِرہ اُنو بُگِنُس۔" },
  { english: "I would like bread.", shina: "Mat tiki wale.", urdu_shina: "مٹ ٹِکی ولے۔" },
  { english: "The food was very delicious.", shina: "Tikki ispak ashi.", urdu_shina: "ٹِکی اِسپایک اَشی۔" },
  { english: "Please bring me a glass of water.", shina: "Mat glass ek wei walet.", urdu_shina: "مٹ گلاسک وئی ولیت۔" },

  // Shopping (Page 60-61)
  { english: "Welcome", shina: "Shi wat", urdu_shina: "شی وَت" },
  { english: "How much is one packet of biscuits?", shina: "Biscuit dabba kyake ban?", urdu_shina: "بسکٹئی ڈبہ کیاکئی ہن؟" },
  { english: "I need one kilo of potatoes.", shina: "Mat kilo ek alu awajan.", urdu_shina: "مٹ کِلوک آلو اواجن۔" },
  { english: "Give me eighty rupees.", shina: "Char biyo rpaye ban.", urdu_shina: "چاربیو رُپایئے بین۔" } // "Char biyo" = 4 twenties = 80
];