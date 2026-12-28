import { LearningArticle } from '../../types/index';

export const LEARNING_ARTICLES: LearningArticle[] = [
  {
    id: 'learn_radiation_frost',
    slug: 'understanding-radiation-frost-rabi-crops',
    category: 'frost',
    readTimeMin: 5,
    sourceName: 'IMD Agromet & ICAR Advisory',
    sourceUrl: 'https://imdagrimet.gov.in/',
    publishedYear: 2026,
    imageKey: 'frost_field',
    title: {
      en: 'Understanding Radiation Frost in Rabi Crops',
      hi: 'रबी फसलों में विकिरण पाले (Radiation Frost) को समझना',
      mr: 'रब्बी पिकांमधील विकिरण दव-दहिवर (Frost) समजून घेणे',
    },
    summary: {
      en: 'Why calm winds and clear winter nights can chill crop leaves below ambient air temperature, and practical evening steps.',
      hi: 'शांत हवा और साफ आसमान वाली रातों में पत्तियों का तापमान हवा से कम क्यों हो जाता है और बचाव के उपाय।',
      mr: 'शांत वारा व निरभ्र रात्री पानांचे तापमान हवेपेक्षा कमी का होते आणि त्यासाठीचे प्रत्यक्ष उपाय.',
    },
    content: {
      en: [
        'Radiation frost occurs on clear, calm winter nights when soil and plant canopies lose stored daytime heat directly toward the sky faster than it is replaced.',
        'Because calm winds prevent warm air from mixing downward, cold dense air pools near the ground and in low-lying hollows. Leaf surfaces can measure 1–2°C colder than standard 2-meter weather-station readings.',
        'Moist soil conducts and stores more daytime heat than dry, freshly tilled soil. Light afternoon or early evening irrigation ahead of a forecasted cold wave is one of the most reliable smallholder protection methods.',
      ],
      hi: [
        'विकिरण पाला साफ आसमान और शांत हवा वाली सर्दियों की रातों में पड़ता है, जब मिट्टी और पौधों की पत्तियां दिन की गर्मी तेजी से आकाश की ओर छोड़ देती हैं।',
        'हवा न चलने के कारण ठंडी भारी हवा खेत के निचले हिस्सों में जमा हो जाती है। पत्तियों की सतह का तापमान मौसम केंद्र की रीडिंग से 1–2°C कम हो सकता है।',
        'नमी वाली मिट्टी सूखी मिट्टी की तुलना में अधिक गर्मी संचित रखती है। ठंडी रात के पूर्वानुमान से पहले हल्की सिंचाई सबसे व्यावहारिक बचाव उपाय है।',
      ],
      mr: [
        'निरभ्र आकाश आणि शांत वारा असलेल्या हिवाळी रात्री जमिनीतील व पानांमधील उष्णता वेगाने आकाशाकडे निघून जाते, तेव्हा दहिवर किंवा पाला पडतो.',
        'वारा मंद असल्याने थंड हवा जमिनीलगत व सखल भागात साचते. त्यामुळे पानांचे तापमान हवामान केंद्राच्या नोंदीपेक्षा 1–2°C ने कमी असू शकते.',
        'ओलसर जमीन कोरड्या जमिनीपेक्षा जास्त उष्णता टिकवून ठेवते. थंडीच्या लाटेपूर्वी संध्याकाळी हलके पाणी देणे हा विश्वासार्ह संरक्षणात्मक उपाय आहे.',
      ],
    },
    keyTakeaways: {
      en: [
        'Clear sky (< 30% cloud) + calm wind (< 8 km/h) amplifies frost risk.',
        'Flowering and early pod/fruit stages are more vulnerable than mature crops.',
        'Remove temporary plastic or cloth covers after sunrise to avoid trapped humidity.',
      ],
      hi: [
        'साफ आसमान (< 30% बादल) और शांत हवा (< 8 किमी/घंटा) पाले का जोखिम बढ़ाती है।',
        'फूल और प्रारंभिक फल अवस्था में फसलें अधिक संवेदनशील होती हैं।',
        'सूर्योदय के बाद अस्थायी आवरण हटा दें ताकि नमी से फफूंद न फैले।',
      ],
      mr: [
        'निरभ्र आकाश (< 30% ढग) आणि शांत वारा (< 8 किमी/तास) दहिवराचा धोका वाढवतो.',
        'फुलोरा व कोवळ्या फळांच्या अवस्थेत पिके अधिक संवेदनशील असतात.',
        'सूर्योदयानंतर तात्पुरते आच्छादन काढा म्हणजे ओलाव्यामुळे बुरशी होणार नाही.',
      ],
    },
  },
  {
    id: 'learn_early_blight_tomato',
    slug: 'identifying-early-blight-symptoms-tomato',
    category: 'disease',
    readTimeMin: 6,
    sourceName: 'ICAR-IIHR Extension Guide',
    sourceUrl: 'https://www.iihr.res.in/',
    publishedYear: 2026,
    imageKey: 'crop_inspection',
    title: {
      en: 'Spotting Early Leaf Blight Patterns in Tomato',
      hi: 'टमाटर में अगेती झुलसा (Early Blight) के लक्षणों की पहचान',
      mr: 'टोमॅटोवरील करपा (Early Blight) रोगाची लक्षणे ओळखणे',
    },
    summary: {
      en: 'How concentric leaf spots, lower-canopy yellowing, and high humidity interact — and why expert verification matters.',
      hi: 'पुरानी पत्तियों पर छल्लेदार धब्बे, अधिक नमी और विशेषज्ञ सत्यापन का महत्व।',
      mr: 'खालच्या पानांवरील गोलाकार ठिपके, जास्त आर्द्रता आणि तज्ज्ञ तपासणीचे महत्त्व.',
    },
    content: {
      en: [
        'Fungal leaf spots often begin on older lower leaves where splash irrigation and prolonged morning dew maintain wetness.',
        'Dark brown lesions with concentric rings resembling a target board, surrounded by faint yellowing, are classic visual cues farmers should document clearly under diffused daylight.',
        'Avoid overhead evening watering, space rows for airflow, remove severely affected lower leaves safely, and consult your nearest Krishi Vigyan Kendra (KVK) before choosing any crop protection input.',
      ],
      hi: [
        'फफूंद जनित धब्बे अक्सर नीचे की पुरानी पत्तियों से शुरू होते हैं, जहां सिंचाई के छींटे और सुबह की ओस देर तक रहती है।',
        'हल्के पीले घेरे के साथ गोलाकार छल्लेदार गहरे भूरे धब्बे दिखने पर दिन की प्राकृतिक रोशनी में स्पष्ट फोटो लें।',
        'शाम को ऊपर से पानी देने से बचें, कतारों में हवा का प्रवाह रखें और किसी भी दवा के उपयोग से पहले नजदीकी कृषि विज्ञान केंद्र (KVK) से सलाह लें।',
      ],
      mr: [
        'बुरशीजन्य ठिपके बहुतेक वेळा खालच्या जुन्या पानांवर सुरू होतात, जिथे सकाळचे दव व सिंचनाचा ओलावा जास्त वेळ राहतो.',
        'पिवळसर कडेचे गडद तपकिरी व वर्तुळाकार ठिपके दिसल्यास दिवसाच्या सौम्य प्रकाशात स्पष्ट फोटो घ्या.',
        'संध्याकाळी वरून पाणी देणे टाळा, ओळींमध्ये हवा खेळती ठेवा आणि फवारणीपूर्वी जवळच्या कृषी विज्ञान केंद्राचा (KVK) सल्ला घ्या.',
      ],
    },
    keyTakeaways: {
      en: [
        'Photograph both top and underside of affected leaves in natural daylight.',
        'Sanitation and air circulation reduce repeat spread without chemical excess.',
        'Always confirm visual cues with a KVK agronomist before spraying.',
      ],
      hi: [
        'प्राकृतिक रोशनी में प्रभावित पत्ती के ऊपर और नीचे दोनों तरफ की फोटो लें।',
        'साफ-सफाई और हवा का प्रवाह बिना अतिरिक्त रसायन के रोग फैलाव घटाता है।',
        'छिड़काव से पहले हमेशा KVK विशेषज्ञ से पुष्टि करें।',
      ],
      mr: [
        'नैसर्गिक प्रकाशात प्रभावित पानाच्या वरच्या आणि खालच्या दोन्ही बाजूंचा फोटो घ्या.',
        'स्वच्छता व हवा खेळती ठेवल्याने रोगाचा प्रसार कमी होतो.',
        'कोणत्याही फवारणीपूर्वी KVK तज्ज्ञांची खात्री करा.',
      ],
    },
  },
  {
    id: 'learn_weather_spraying',
    slug: 'timing-sprays-and-irrigation-with-weather',
    category: 'weather',
    readTimeMin: 4,
    sourceName: 'TNAU Agritech Portal',
    sourceUrl: 'https://agritech.tnau.ac.in/',
    publishedYear: 2026,
    imageKey: 'aerial_farm',
    title: {
      en: 'Timing Irrigation & Field Operations With Hourly Weather',
      hi: 'घंटेवार मौसम पूर्वानुमान से सिंचाई और खेती कार्यों का समय तय करें',
      mr: 'तासांच्या हवामान अंदाजावरून सिंचन व फवारणीचे नियोजन',
    },
    summary: {
      en: 'Using wind speed, rain probability, and dew point trends to reduce input waste and protect beneficial insects.',
      hi: 'हवा की गति, बारिश की संभावना और ओस बिंदु देखकर लागत और संसाधन बचाएं।',
      mr: 'वाऱ्याचा वेग, पावसाची शक्यता आणि दवबिंदू वापरून संसाधनांची बचत करा.',
    },
    content: {
      en: [
        'High wind speeds above 15–20 km/h increase spray drift away from target leaves and risk neighboring plots.',
        'Rainfall within 4–6 hours of foliar application washes inputs off the leaf surface before absorption. Checking hourly precipitation forecasts avoids wasted labor and expense.',
        'During hot afternoons above 35°C, irrigation evaporation losses rise sharply. Shifting schedules to early morning preserves root-zone moisture.',
      ],
      hi: [
        '15–20 किमी/घंटा से तेज हवा होने पर छिड़काव पत्तियों पर ठहरने के बजाय बह जाता है।',
        'छिड़काव के 4–6 घंटे के भीतर बारिश होने से लागत व्यर्थ जाती है। घंटेवार वर्षा पूर्वानुमान जांचना जरूरी है।',
        '35°C से अधिक तापमान वाली दोपहर में पानी तेजी से भाप बनता है। सुबह सिंचाई करना अधिक प्रभावी होता है।',
      ],
      mr: [
        '15–20 किमी/तासापेक्षा जास्त वाऱ्यात फवारणीचे थेंब उडून जातात व नुकसान होते.',
        'फवारणीनंतर 4–6 तासांत पाऊस पडल्यास औषध धुऊन जाते; त्यामुळे तासनिहाय अंदाज तपासा.',
        '35°C पेक्षा जास्त उन्हात बाष्पीभवन वाढते; म्हणून सकाळी लवकर सिंचन करणे फायदेशीर ठरते.',
      ],
    },
    keyTakeaways: {
      en: [
        'Check both wind speed and rain window before planning any foliar application.',
        'Track dew point to anticipate morning leaf-wetness duration.',
        'Irrigate early morning on hot days and evening before frost nights.',
      ],
      hi: [
        'किसी भी छिड़काव से पहले हवा की गति और बारिश दोनों देखें।',
        'सुबह की पत्तियों की नमी का अंदाजा लगाने के लिए ओस बिंदु ट्रैक करें।',
        'गर्म दिनों में सुबह और पाले की रात से पहले शाम को सिंचाई करें।',
      ],
      mr: [
        'फवारणीपूर्वी वाऱ्याचा वेग आणि पावसाची वेळ दोन्ही तपासा.',
        'पानांवरील सकाळच्या ओलाव्याचा अंदाज घेण्यासाठी दवबिंदू पाहा.',
        'उष्ण दिवसांत सकाळी आणि दहिवराच्या रात्रीपूर्वी संध्याकाळी पाणी द्या.',
      ],
    },
  },
  {
    id: 'learn_soil_moisture_mulch',
    slug: 'soil-temperature-mulching-protection',
    category: 'soil',
    readTimeMin: 5,
    sourceName: 'FAO Crop Water & Soil Guide',
    sourceUrl: 'https://www.fao.org/',
    publishedYear: 2026,
    imageKey: 'agronomy_desk',
    title: {
      en: 'Reading Soil Temperature & Using Organic Mulch',
      hi: 'मिट्टी का तापमान और जैविक मल्चिंग से फसल सुरक्षा',
      mr: 'मातीचे तापमान आणि सेंद्रिय आच्छादनाचे (Mulching) फायदे',
    },
    summary: {
      en: 'How topsoil temperature affects seed germination, root uptake, and evaporation across Indian seasons.',
      hi: 'अंकुरण, जड़ों के पोषण और नमी संरक्षण में मिट्टी के तापमान की भूमिका।',
      mr: 'बीज उगवण, मुळांची वाढ आणि ओलावा टिकवण्यात मातीच्या तापमानाचे महत्त्व.',
    },
    content: {
      en: [
        'Surface soil temperature (0–6 cm) changes much faster than deeper layers. Cold winter topsoil slows germination and nutrient uptake even during mild sunny afternoons.',
        'A light organic mulch of clean straw, dried leaves, or crop residue insulates roots against both winter chill and summer evaporation.',
        'Always leave a small gap around the main plant stem so trapped dampness does not encourage collar rot.',
      ],
      hi: [
        'ऊपरी मिट्टी (0–6 सेमी) का तापमान गहरी परतों से अधिक तेजी से बदलता है। ठंडी मिट्टी में अंकुरण धीमा होता है।',
        'सूखी घास या फसल अवशेष की मल्चिंग जड़ों को सर्दी और तेज गर्मी दोनों से बचाती है।',
        'तने के ठीक पास थोड़ा स्थान खुला रखें ताकि अतिरिक्त नमी से तना सड़न न हो।',
      ],
      mr: [
        'वरच्या थरातील (0–6 सेमी) मातीचे तापमान वेगाने बदलते. थंड मातीमुळे उगवण मंद होते.',
        'वाळलेले गवत किंवा पालापाचोळ्याचे आच्छादन मुळांचे थंडी व उष्णतेपासून रक्षण करते.',
        'खोडालगत थोडी मोकळी जागा ठेवा म्हणजे ओलाव्यामुळे खोडकुज होणार नाही.',
      ],
    },
    keyTakeaways: {
      en: [
        'Monitor 0 cm and 6 cm soil temperatures alongside air temperature.',
        'Organic mulch moderates sudden day-night root-zone swings.',
        'Keep mulch clear of the stem collar to prevent moisture rot.',
      ],
      hi: [
        'हवा के तापमान के साथ 0 सेमी और 6 सेमी मिट्टी का तापमान भी देखें।',
        'जैविक मल्चिंग दिन-रात के तापमान के झटकों को कम करती है।',
        'सड़न रोकने के लिए मल्च को तने से थोड़ा दूर रखें।',
      ],
      mr: [
        'हवेच्या तापमानासोबत 0 सेमी व 6 सेमी मातीचे तापमानही तपासा.',
        'सेंद्रिय आच्छादन तापमान बदलाचा ताण कमी करते.',
        'कुज टाळण्यासाठी आच्छादन खोडापासून थोडे दूर ठेवा.',
      ],
    },
  },
];
