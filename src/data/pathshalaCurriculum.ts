import { PathshalaCategory, PathshalaLesson } from './pathshalaTypes';

export const PATHSHALA_CATEGORIES: PathshalaCategory[] = [
  {
    id: 'cultivation',
    code: '01',
    name: { en: 'Crop Cultivation', hi: 'फसल खेती', mr: 'पीक लागवड' },
    description: {
      en: 'Soil preparation, seasonal crop choice, quality seed selection, sowing, and growth stages.',
      hi: 'मिट्टी की तैयारी, मौसमी फसल चयन, बीज चुनाव, बुवाई और विकास अवस्थाएं।',
      mr: 'जमीन मशागत, हंगामी पीक निवड, दर्जेदार बियाणे, पेरणी व वाढीचे टप्पे.',
    },
    plannedTopics: {
      en: ['Understanding soil types', 'Soil preparation', 'Seed selection & treatment', 'Sowing methods', 'Crop growth stages', 'Harvest timing'],
      hi: ['मिट्टी के प्रकार', 'खेत की तैयारी', 'बीज चयन और उपचार', 'बुवाई विधियां', 'फसल अवस्थाएं', 'कटाई समय'],
      mr: ['मातीचे प्रकार', 'पूर्वमशागत', 'बीज प्रक्रिया', 'पेरणी पद्धती', 'पीक अवस्था', 'काढणी वेळ'],
    },
    imageKey: 'heroFarmland',
  },
  {
    id: 'disease_pest',
    code: '02',
    name: { en: 'Disease & Pest Management', hi: 'रोग एवं कीट प्रबंधन', mr: 'रोग आणि कीड व्यवस्थापन' },
    description: {
      en: 'Spotting early symptoms, fungal/bacterial/viral awareness, IPM, and safe input practices.',
      hi: 'शुरुआती लक्षण, फफूंद/जीवाणु/विषाणु रोग, समन्वित कीट प्रबंधन (IPM) और सुरक्षित उपयोग।',
      mr: 'सुरुवातीची लक्षणे, बुरशीजन्य/जिवाणूजन्य रोग, एकात्मिक कीड व्यवस्थापन आणि सुरक्षित वापर.',
    },
    plannedTopics: {
      en: ['Early disease symptoms', 'Fungal vs bacterial vs viral', 'Integrated Pest Management', 'Pest monitoring', 'Safe pesticide principles'],
      hi: ['प्रारंभिक लक्षण पहचान', 'फफूंद/जीवाणु/विषाणु रोग', 'IPM पद्धति', 'कीट निगरानी', 'सुरक्षित छिड़काव सिद्धांत'],
      mr: ['सुरुवातीची लक्षणे', 'बुरशी/जिवाणू/विषाणू फरक', 'IPM पद्धती', 'कीड निरीक्षण', 'सुरक्षित फवारणी नियम'],
    },
    imageKey: 'cropInspection',
  },
  {
    id: 'irrigation',
    code: '03',
    name: { en: 'Irrigation & Water', hi: 'सिंचाई और जल प्रबंधन', mr: 'सिंचन आणि जल व्यवस्थापन' },
    description: {
      en: 'Drip, sprinkler, surface irrigation, rainfed moisture conservation, and scheduling.',
      hi: 'ड्रिप, स्प्रिंकलर, सतही सिंचाई, वर्षा आधारित खेती और नमी प्रबंधन।',
      mr: 'ठिबक, तुषार, पाटपाणी, कोरडवाहू शेती आणि ओलावा संवर्धन.',
    },
    plannedTopics: {
      en: ['Drip irrigation', 'Sprinkler irrigation', 'Surface irrigation', 'Rainfed farming', 'Irrigation scheduling'],
      hi: ['ड्रिप सिंचाई', 'स्प्रिंकलर सिंचाई', 'सतही सिंचाई', 'वर्षा आधारित खेती', 'सिंचाई समय-सारणी'],
      mr: ['ठिबक सिंचन', 'तुषार सिंचन', 'पाटपाणी', 'कोरडवाहू शेती', 'पाण्याचे वेळापत्रक'],
    },
    imageKey: 'dripIrrigation',
  },
  {
    id: 'soil_fertilizer',
    code: '04',
    name: { en: 'Soil Health & Fertilizers', hi: 'मिट्टी स्वास्थ्य और उर्वरक', mr: 'माती आरोग्य आणि खते' },
    description: {
      en: 'Soil testing, pH balance, essential plant nutrients, organic manure, and composting.',
      hi: 'मिट्टी परीक्षण, pH संतुलन, प्रमुख पोषक तत्व, जैविक खाद और कम्पोस्ट।',
      mr: 'माती परीक्षण, सामू (pH), अन्नद्रव्ये, सेंद्रिय खत आणि कंपोस्टिंग.',
    },
    plannedTopics: {
      en: ['Soil testing', 'Soil pH', 'Essential plant nutrients', 'Organic manure & compost', 'Soil conservation'],
      hi: ['मिट्टी जांच', 'मिट्टी pH', 'मुख्य पोषक तत्व', 'जैविक खाद व कम्पोस्ट', 'मिट्टी संरक्षण'],
      mr: ['माती परीक्षण', 'मातीचा सामू', 'मुख्य अन्नद्रव्ये', 'सेंद्रिय व कंपोस्ट खत', 'माती संवर्धन'],
    },
    imageKey: 'soilHealth',
  },
  {
    id: 'weather_climate',
    code: '05',
    name: { en: 'Weather & Climate Protection', hi: 'मौसम एवं जलवायु सुरक्षा', mr: 'हवामान व नैसर्गिक संरक्षण' },
    description: {
      en: 'Reading forecasts, frost and cold-wave preparedness, heat stress, heavy rain, and wind safety.',
      hi: 'पूर्वानुमान समझना, पाला/शीत लहर, लू प्रबंधन, भारी बारिश और आंधी से बचाव।',
      mr: 'अंदाज वाचन, दहिवर व थंडी, उष्णतेचा ताण, अतिवृष्टी आणि वाऱ्यापासून संरक्षण.',
    },
    plannedTopics: {
      en: ['Reading hourly forecasts', 'Frost & cold-wave prep', 'Heat stress care', 'Heavy rain & waterlogging', 'Wind & storm safety'],
      hi: ['पूर्वानुमान पढ़ना', 'पाला बचाव', 'गर्मी का तनाव', 'जलभराव रोकथाम', 'आंधी सुरक्षा'],
      mr: ['तासांचा अंदाज', 'दहिवर बचाव', 'उष्णता ताण', 'पाण्याचा निचरा', 'वादळी वारा सुरक्षा'],
    },
    imageKey: 'frostField',
  },
  {
    id: 'harvest',
    code: '06',
    name: { en: 'Harvest & Post-Harvest', hi: 'कटाई और भंडारण', mr: 'काढणी आणि साठवणूक' },
    description: {
      en: 'Maturity signs, clean harvesting, gentle handling, grain drying, and storage hygiene.',
      hi: 'परिपक्वता पहचान, कटाई तकनीक, सुखाने की विधि और भंडारण सुरक्षा।',
      mr: 'पक्वता लक्षणे, काढणी पद्धत, धान्य वाळवणे आणि स्वच्छ साठवणूक.',
    },
    plannedTopics: {
      en: ['Harvest maturity signs', 'Harvesting practices', 'Drying and storage', 'Preventing storage loss', 'Produce grading'],
      hi: ['परिपक्वता पहचान', 'कटाई के तरीके', 'सुखाना और भंडारण', 'नुकसान रोकथाम', 'ग्रेडिंग'],
      mr: ['पक्वता लक्षणे', 'काढणी पद्धती', 'वाळवणे व साठवणूक', 'नासाडी टाळणे', 'प्रतवारी'],
    },
    imageKey: 'grainHarvest',
  },
  {
    id: 'smart_farming',
    code: '07',
    name: { en: 'Modern & Smart Farming', hi: 'आधुनिक और स्मार्ट खेती', mr: 'आधुनिक व स्मार्ट शेती' },
    description: {
      en: 'Precision tools, weather-driven decisions, responsible AI, and sustainable digital workflows.',
      hi: 'सटीक खेती, मौसम आधारित निर्णय, डिजिटल उपकरण और जिम्मेदार AI उपयोग।',
      mr: 'अचूक शेती, हवामान आधारित निर्णय, डिजिटल साधने आणि जबाबदार AI वापर.',
    },
    plannedTopics: {
      en: ['Precision agriculture', 'Weather-based decisions', 'AI in agriculture', 'Digital farm records', 'Sustainable practices'],
      hi: ['सटीक कृषि', 'मौसम आधारित निर्णय', 'खेती में AI', 'डिजिटल रिकॉर्ड', 'टिकाऊ खेती'],
      mr: ['अचूक शेती', 'हवामान निर्णय', 'शेतीतील AI', 'डिजिटल नोंदी', 'शाश्वत शेती'],
    },
    imageKey: 'aerialFarm',
  },
];

export const PATHSHALA_LESSONS: PathshalaLesson[] = [
  {
    id: 'radiation-frost-preparedness',
    categoryId: 'weather_climate',
    difficulty: 'beginner',
    readTimeMin: 6,
    featured: true,
    imageKey: 'frostField',
    title: {
      en: 'Frost & Cold-Wave Preparedness for Rabi Crops',
      hi: 'रबी फसलों के लिए पाला और शीत लहर से बचाव',
      mr: 'रब्बी पिकांसाठी दहिवर आणि थंडीच्या लाटेपासून संरक्षण',
    },
    summary: {
      en: 'Understand why calm, clear winter nights injure crops below standard thermometer readings and plan safe evening steps.',
      hi: 'समझें कि साफ और शांत रातों में पत्तियों पर पाला क्यों पड़ता है और शाम के व्यावहारिक बचाव उपाय क्या हैं।',
      mr: 'निरभ्र व शांत रात्री पानांवर दहिवर का पडते आणि संध्याकाळचे संरक्षणात्मक उपाय कसे करावेत.',
    },
    objectives: {
      en: [
        'Recognize the weather combination that produces radiation frost.',
        'Identify which crop growth stages are most vulnerable to cold injury.',
        'Apply light evening irrigation and breathable covers safely.',
      ],
      hi: [
        'विकिरण पाले के लिए जिम्मेदार मौसम संकेतों को पहचानना।',
        'यह समझना कि कौन सी फसल अवस्था ठंड से सबसे अधिक प्रभावित होती है।',
        'शाम की हल्की सिंचाई और सुरक्षित आवरण का सही उपयोग सीखना।',
      ],
      mr: [
        'दहिवर पडण्यासाठी कारणीभूत हवामान घटक ओळखणे.',
        'कोणती पीक अवस्था थंडीसाठी जास्त संवेदनशील आहे हे समजणे.',
        'संध्याकाळी हलके पाणी व सुरक्षित आच्छादन कसे वापरावे हे शिकणे.',
      ],
    },
    introduction: {
      en: 'Across northern and central India, clear winter nights after a cold western disturbance often cause rapid ground cooling. Because cold dense air sinks to leaf level, crops can experience chilling injury even when a distant station reads slightly above freezing.',
      hi: 'उत्तर और मध्य भारत में सर्दियों की साफ और शांत रातों के दौरान जमीन की गर्मी तेजी से बाहर निकलती है। भारी ठंडी हवा निचले हिस्सों में जमा होकर फसलों को नुकसान पहुंचा सकती है।',
      mr: 'उत्तर व मध्य भारतात निरभ्र हिवाळी रात्री जमिनीतील उष्णता वेगाने बाहेर पडते. थंड हवा जमिनीलगत साचल्याने पिकांच्या कोवळ्या भागांना इजा होते.',
    },
    detailedExplanation: {
      en: [
        'Standard 2-meter weather forecasts measure air temperature above the canopy. On calm nights (wind under ~8 km/h) with clear skies (< 30% cloud cover), leaf surfaces radiate heat faster and drop 1–2°C colder than the surrounding air.',
        'Moist, firm soil absorbs more solar heat during the day and releases it slowly overnight. Dry, freshly loosened soil acts as an insulator that traps heat deeper underground, leaving leaves colder.',
        'Flowering, pod set, and tender nursery seedlings face much higher loss risk than vegetative cereals or mature tubers.',
      ],
      hi: [
        'सामान्य मौसम पूर्वानुमान जमीन से 2 मीटर ऊपर की हवा का तापमान दिखाता है। शांत हवा और साफ आसमान में पत्तियों की सतह हवा से 1–2°C अधिक ठंडी हो सकती है।',
        'हल्की नमी वाली मिट्टी दिन में अधिक गर्मी सोखकर रात में धीरे-धीरे छोड़ती है, जबकि सूखी मिट्टी ऊपर की हवा को ठंडा होने देती है।',
        'फूल आने और फल बनने की अवस्था पौधे की प्रारंभिक बढ़वार की तुलना में कहीं अधिक संवेदनशील होती है।',
      ],
      mr: [
        'नेहमीचा अंदाज जमिनीपासून 2 मीटर उंचीवरील हवेचे तापमान सांगतो. शांत वारा व निरभ्र आकाशात पानांचे तापमान त्यापेक्षा 1–2°C खाली जाते.',
        'ओलसर जमीन दिवसा उष्णता साठवून रात्री हळूहळू सोडते, ज्यामुळे पिकाभोवती थोडी ऊब राहते.',
        'फुलोरा, शेंगा किंवा कोवळी रोपे वाढीच्या इतर अवस्थांपेक्षा अधिक नाजूक असतात.',
      ],
    },
    practicalSteps: {
      en: [
        'Check the 48-hour forecast in Khetrakshak AI before sunset whenever night lows drop near crop thresholds.',
        'Provide light furrow or drip irrigation in late afternoon so topsoil holds moisture overnight.',
        'Cover vulnerable tomato nurseries or low beds with straw, jute, or breathable agro-cloth before dusk.',
        'Inspect low-lying hollows first the next morning and remove covers once morning air warms.',
      ],
      hi: [
        'जब रात का तापमान कम होने का पूर्वानुमान हो, तो सूर्यास्त से पहले 48 घंटे का मौसम देखें।',
        'शाम को हल्की सिंचाई करें ताकि ऊपरी मिट्टी में नमी बनी रहे।',
        'नर्सरी या कोमल पौधों को पुआल या हवादार कृषि कपड़े से सूर्यास्त से पहले ढकें।',
        'अगली सुबह खेत के निचले हिस्सों की जांच करें और धूप निकलने पर आवरण हटा दें।',
      ],
      mr: [
        'रात्रीचे तापमान कमी होणार असल्यास सूर्यास्तापूर्वी 48 तासांचा अंदाज तपासा.',
        'दुपारी उशिरा किंवा संध्याकाळी हलके पाणी द्या.',
        'रोपवाटिका किंवा कोवळ्या पिकांना तणस किंवा हवा खेळत्या कापडाने झाका.',
        'सकाळी सखल भागाची तपासणी करा आणि ऊन आल्यानंतर आच्छादन काढा.',
      ],
    },
    precautions: {
      en: [
        'Do not flood-irrigate heavy clay soils before cold spells if drainage is poor, as prolonged waterlogging stresses roots.',
        'Never leave airtight plastic sheeting touching leaves overnight or sealed under daytime sun.',
        'Avoid burning wet residue or plastics for smoke; follow local air-quality advisories.',
      ],
      hi: [
        'भारी चिकनी मिट्टी में जलभराव न होने दें; केवल हल्की सिंचाई करें।',
        'पत्तियों से सीधे चिपकी हुई प्लास्टिक शीट रात भर या धूप में बंद न छोड़ें।',
        'स्थानीय वायु गुणवत्ता नियमों का पालन करें और गीला कचरा न जलाएं।',
      ],
      mr: [
        'पाणी साचणाऱ्या जमिनीत जास्त पाणी देऊ नका; फक्त हलके सिंचन करा.',
        'पानांना चिकटणारे प्लास्टिक रात्रभर किंवा उन्हात बंद ठेवू नका.',
        'ओला कचरा किंवा प्लास्टिक जाळून धूर करू नका.',
      ],
    },
    keyTakeaways: {
      en: [
        'Calm wind + clear sky + low dew point sharply raises radiation frost risk.',
        'Different crops have distinct temperature thresholds—never apply one universal number.',
        'Light evening moisture is one of the safest smallholder frost buffers.',
      ],
      hi: [
        'शांत हवा, साफ आसमान और कम ओस बिंदु पाले का जोखिम बढ़ाते हैं।',
        'हर फसल की ठंड सहनशीलता अलग होती है—एक ही तापमान सब पर लागू नहीं होता।',
        'शाम की हल्की सिंचाई छोटे किसानों के लिए प्रभावी सुरक्षा उपाय है।',
      ],
      mr: [
        'शांत वारा, निरभ्र आकाश व कमी दवबिंदू दहिवराचा धोका वाढवतात.',
        'प्रत्येक पिकाची थंडी सहन करण्याची क्षमता वेगळी असते.',
        'संध्याकाळचे हलके पाणी हा सुरक्षित व प्रभावी उपाय आहे.',
      ],
    },
    quiz: [
      {
        question: {
          en: 'Which nighttime condition increases radiation frost risk the most?',
          hi: 'कौन सी रात्रि स्थिति विकिरण पाले का जोखिम सबसे अधिक बढ़ाती है?',
          mr: 'कोणत्या रात्री दहिवराचा धोका सर्वात जास्त असतो?',
        },
        options: {
          en: ['Thick clouds and strong wind', 'Clear skies and calm winds', 'Warm rain showers'],
          hi: ['घने बादल और तेज हवा', 'साफ आसमान और शांत हवा', 'हल्की गर्म बारिश'],
          mr: ['दाट ढग आणि जोरदार वारा', 'निरभ्र आकाश आणि शांत वारा', 'उबदार पाऊस'],
        },
        correctIndex: 1,
        explanation: {
          en: 'Clear skies let heat escape to space and calm winds let cold dense air pool right at leaf height.',
          hi: 'साफ आसमान में गर्मी तेजी से निकलती है और शांत हवा में ठंडी हवा पत्तियों के पास जमा होती है।',
          mr: 'निरभ्र आकाशात उष्णता निघून जाते आणि शांत वाऱ्यामुळे थंड हवा पानांजवळ साचते.',
        },
      },
      {
        question: {
          en: 'Why should temporary frost covers be removed after sunrise?',
          hi: 'सूर्योदय के बाद अस्थायी आवरण क्यों हटा देना चाहिए?',
          mr: 'सूर्योदयानंतर तात्पुरते आच्छादन का काढावे?',
        },
        options: {
          en: ['To prevent trapped humidity and overheating', 'Because leaves stop needing sunlight', 'To keep soil permanently dry'],
          hi: ['नमी फंसने और अधिक गर्मी रोकने के लिए', 'क्योंकि पत्तियों को धूप नहीं चाहिए', 'मिट्टी को सूखा रखने के लिए'],
          mr: ['अतिरिक्त ओलावा व उष्णता टाळण्यासाठी', 'कारण पानांना सूर्यप्रकाश नको असतो', 'जमीन कोरडी ठेवण्यासाठी'],
        },
        correctIndex: 0,
        explanation: {
          en: 'Removing covers once daytime air warms prevents condensation buildup that promotes fungal leaf diseases.',
          hi: 'धूप निकलने पर आवरण हटाने से अधिक नमी और फफूंद रोग का खतरा कम होता है।',
          mr: 'आच्छादन काढल्यामुळे बुरशीजन्य रोगांना पोषक ठरणारा ओलावा साचत नाही.',
        },
      },
    ],
    relatedLessonIds: ['early-disease-symptoms', 'drip-irrigation-basics'],
    references: [
      {
        name: 'IMD Agromet Advisory & ICAR Extension Guidelines',
        note: {
          en: 'General agronomic preparedness principles. Verify local advisories with your district KVK.',
          hi: 'सामान्य कृषि सलाह। अपने जिले के कृषि विज्ञान केंद्र (KVK) से स्थानीय सलाह की पुष्टि करें।',
          mr: 'सामान्य कृषी मार्गदर्शक तत्त्वे. स्थानिक सल्ल्यासाठी जिल्ह्याच्या KVK शी संपर्क साधा.',
        },
      },
    ],
  },
  {
    id: 'early-disease-symptoms',
    categoryId: 'disease_pest',
    difficulty: 'beginner',
    readTimeMin: 7,
    featured: true,
    imageKey: 'cropInspection',
    title: {
      en: 'Identifying Early Crop Disease Symptoms & IPM Basics',
      hi: 'फसल रोगों के शुरुआती लक्षण और समन्वित कीट प्रबंधन (IPM)',
      mr: 'पीक रोगांची सुरुवातीची लक्षणे आणि एकात्मिक कीड व्यवस्थापन (IPM)',
    },
    summary: {
      en: 'Learn to distinguish fungal, bacterial, and viral warning signs early and document leaves properly for expert verification.',
      hi: 'फफूंद, जीवाणु और विषाणु रोगों के सामान्य अंतर समझें और विशेषज्ञ जांच के लिए सही जानकारी जुटाएं।',
      mr: 'बुरशी, जिवाणू आणि विषाणू रोगांची लक्षणे ओळखून तज्ज्ञांच्या सल्ल्यासाठी योग्य निरीक्षणे घ्या.',
    },
    objectives: {
      en: [
        'Inspect both upper and lower leaf surfaces systematically.',
        'Tell apart broad symptom patterns without rushing to sprays.',
        'Follow Integrated Pest Management (IPM) before choosing chemical inputs.',
      ],
      hi: [
        'पत्ती की ऊपरी और निचली दोनों सतहों की सही जांच करना।',
        'बिना जल्दबाजी के सामान्य रोग संकेतों में अंतर पहचानना।',
        'रासायनिक छिड़काव से पहले IPM के चरण अपनाना।',
      ],
      mr: [
        'पानाच्या दोन्ही बाजूंचे बारकाईने निरीक्षण करणे.',
        'रोगाची प्राथमिक लक्षणे ओळखणे.',
        'रासायनिक फवारणीपूर्वी IPM चे टप्पे पाळणे.',
      ],
    },
    introduction: {
      en: 'Many yield losses escalate simply because early warning signs on older lower leaves go unnoticed for a week. Walking field edges twice weekly and taking clear photographs in daylight saves both crops and input costs.',
      hi: 'कई बार निचली पुरानी पत्तियों पर दिखने वाले शुरुआती लक्षण अनदेखे रह जाने से रोग पूरे खेत में फैल जाता है। हफ्ते में दो बार खेत निरीक्षण से फसल और खर्च दोनों बचते हैं।',
      mr: 'सुरुवातीला खालच्या पानांवर दिसणारी लक्षणे दुर्लक्षित झाल्यास रोग वेगाने पसरतो. आठवड्यातून दोनदा शेताची पाहणी केल्यास मोठे नुकसान टळते.',
    },
    detailedExplanation: {
      en: [
        'Fungal spots often show concentric rings (target-like spots), fuzzy undersides during humid mornings, or powdery white coatings.',
        'Bacterial lesions may appear water-soaked with dark irregular margins and sometimes yellow halos.',
        'Viral stress frequently causes leaf curling, mosaic light-and-dark mottling, or stunted new shoots—and is commonly spread by sucking insects such as whiteflies or aphids.',
        'Nutrient deficiency or water stress can mimic disease; yellowing evenly across a whole plot often reflects soil moisture or nutrition rather than infection.',
      ],
      hi: [
        'फफूंद जनित रोगों में अक्सर छल्लेदार धब्बे, निचली सतह पर सफेद या भूरा रुई जैसा जमाव दिखाई देता है।',
        'जीवाणु संक्रमण में पत्तियों पर भीगे हुए जैसे गहरे अनियमित धब्बे और हल्का पीला घेरा बन सकता है।',
        'विषाणु रोगों में पत्तियों का मुड़ना, चितकबरा रंग या नई बढ़वार रुकना आम है।',
        'पोषक तत्वों की कमी भी बीमारी जैसी दिख सकती है, इसलिए पूरे खेत के पैटर्न पर ध्यान दें।',
      ],
      mr: [
        'बुरशीजन्य रोगांत गोलाकार वलये किंवा पानांखाली पांढरट-तपकिरी थर दिसू शकतो.',
        'जिवाणूजन्य ठिपके पाण्यात भिजल्यासारखे आणि अनियमित आकाराचे असू शकतात.',
        'विषाणूजन्य रोगांमुळे पाने वाकडी होणे, पिवळे-हिरवे चट्टे किंवा वाढ खुंटणे दिसते.',
        'अन्नद्रव्यांची कमतरता सुद्धा रोगासारखी दिसू शकते; त्यामुळे पूर्ण प्लॉटचे निरीक्षण करा.',
      ],
    },
    practicalSteps: {
      en: [
        'Walk diagonally across your plot twice a week during cool morning hours.',
        'Check older lower leaves first, especially near field edges and drip emitters.',
        'Photograph affected leaves cleanly in diffused daylight (no harsh flash or blur).',
        'Remove severely affected dead leaves safely away from irrigation channels.',
        'Consult a Krishi Vigyan Kendra (KVK) specialist before selecting any fungicide or pesticide.',
      ],
      hi: [
        'सप्ताह में दो बार सुबह खेत में तिरछी चाल से निरीक्षण करें।',
        'मेड़ों के पास और निचली पुरानी पत्तियों को सबसे पहले जांचें।',
        'दिन के सौम्य प्रकाश में प्रभावित पत्ती का स्पष्ट फोटो लें।',
        'अत्यधिक खराब पत्तियों को सावधानीपूर्वक खेत से दूर हटाएं।',
        'किसी भी दवा के चयन से पहले KVK विशेषज्ञ से सलाह लें।',
      ],
      mr: [
        'आठवड्यातून दोनदा सकाळी शेतात फिरून पिकाची पाहणी करा.',
        'प्रथम बांधाजवळील आणि खालची जुनी पाने तपासा.',
        'सौम्य प्रकाशात प्रभावित पानाचा स्वच्छ फोटो घ्या.',
        'जास्त रोगट पाने शेताबाहेर नेऊन योग्य प्रकारे विल्हेवाट लावा.',
        'औषध निवडण्यापूर्वी KVK तज्ज्ञांचा सल्ला घ्या.',
      ],
    },
    precautions: {
      en: [
        'Never treat a visual symptom or unverified app guess as a guaranteed diagnosis.',
        'Never mix multiple chemicals together unless verified safe by an agronomist and label instructions.',
        'Always wear protective gloves, mask, and follow the pre-harvest interval printed on approved product labels.',
      ],
      hi: [
        'किसी भी केवल दिखने वाले लक्षण को पक्का निदान न मानें।',
        'बिना विशेषज्ञ सलाह के कई दवाएं एक साथ न मिलाएं।',
        'छिड़काव के समय दस्ताने, मास्क और लेबल सुरक्षा निर्देशों का पालन करें।',
      ],
      mr: [
        'फक्त दिसणाऱ्या लक्षणांवरून अंतिम निदान ठरवू नका.',
        'तज्ज्ञांच्या सल्ल्याशिवाय अनेक औषधे एकत्र मिसळू नका.',
        'हातमोजे व मास्क वापरा आणि लेबलवरील सुरक्षितता सूचना पाळा.',
      ],
    },
    keyTakeaways: {
      en: [
        'Early field scouting and sanitation reduce outbreaks far better than emergency spraying.',
        'Visual patterns only narrow down possibilities—always confirm with local KVK experts.',
        'Clean natural-light photos help both experts and future ML tools assess leaves reliably.',
      ],
      hi: [
        'नियमित निगरानी और स्वच्छता बीमारी को फैलने से पहले रोकती है।',
        'लक्षण केवल संभावना बताते हैं—सही पुष्टि KVK विशेषज्ञ से करें।',
        'साफ रोशनी में खींची गई फोटो सही जांच में मदद करती है।',
      ],
      mr: [
        'नियमित निरीक्षण आणि स्वच्छतेमुळे रोगाचा प्रसार आधीच थांबतो.',
        'केवळ लक्षणे म्हणजे अंतिम निदान नव्हे—KVK कडून खात्री करा.',
        'स्पष्ट प्रकाशातील फोटो अचूक तपासणीसाठी उपयोगी ठरतात.',
      ],
    },
    quiz: [
      {
        question: {
          en: 'What is the safest first step after noticing unusual leaf spots on a few plants?',
          hi: 'कुछ पौधों पर नए धब्बे दिखने पर सबसे सुरक्षित पहला कदम क्या है?',
          mr: 'काही रोपांवर वेगळे ठिपके दिसल्यास पहिले सुरक्षित पाऊल कोणते?',
        },
        options: {
          en: ['Immediately spray two mixed pesticides', 'Document symptoms in daylight and check spread', 'Flood the whole field'],
          hi: ['तुरंत दो दवाएं मिलाकर छिड़क दें', 'रोशनी में फोटो लें और फैलाव की जांच करें', 'पूरे खेत में पानी भर दें'],
          mr: ['लगेच दोन औषधे मिसळून फवारावीत', 'सौम्य प्रकाशात फोटो घेऊन प्रसार तपासावा', 'पूर्ण शेतात पाणी साठवावे'],
        },
        correctIndex: 1,
        explanation: {
          en: 'Observing spread, checking undersides, photographing clearly, and consulting KVK avoids harmful or wasted sprays.',
          hi: 'फैलाव देखना, स्पष्ट फोटो लेना और विशेषज्ञ सलाह लेना नुकसान और फालतू खर्च रोकता है।',
          mr: 'प्रसार तपासणे, फोटो घेणे आणि तज्ज्ञ सल्ला घेणे यामुळे अनावश्यक फवारणी टळते.',
        },
      },
    ],
    relatedLessonIds: ['radiation-frost-preparedness', 'soil-testing-basics'],
    references: [
      {
        name: 'ICAR Integrated Pest Management & State Agricultural University Extension Guides',
        note: {
          en: 'Educational overview; always follow current state-approved KVK advisories.',
          hi: 'शैक्षिक सारांश; हमेशा राज्य के मान्य KVK निर्देशों का पालन करें।',
          mr: 'शैक्षणिक माहिती; नेहमी KVK चे अद्ययावत सल्ले पाळा.',
        },
      },
    ],
  },
  {
    id: 'drip-irrigation-basics',
    categoryId: 'irrigation',
    difficulty: 'beginner',
    readTimeMin: 5,
    featured: true,
    imageKey: 'dripIrrigation',
    title: {
      en: 'Drip Irrigation & Smart Water Scheduling',
      hi: 'ड्रिप सिंचाई और स्मार्ट जल समय-सारणी',
      mr: 'ठिबक सिंचन आणि पाण्याचे योग्य वेळापत्रक',
    },
    summary: {
      en: 'Deliver water straight to the root zone, cut leaf wetness that fuels disease, and align irrigation with weather forecasts.',
      hi: 'सीधे जड़ क्षेत्र में पानी देकर पानी की बचत करें और पत्तियों की अनावश्यक नमी घटाएं।',
      mr: 'थेट मुळांशी पाणी देऊन पाण्याची बचत करा आणि पानांवरील अनावश्यक ओलावा टाळा.',
    },
    objectives: {
      en: [
        'Compare drip, sprinkler, and surface irrigation strengths.',
        'Schedule watering based on soil moisture, heat, and rainfall forecasts.',
        'Keep emitters clean and pressure uniform.',
      ],
      hi: [
        'ड्रिप, स्प्रिंकलर और सतही सिंचाई के मुख्य अंतर समझना।',
        'मिट्टी की नमी और मौसम पूर्वानुमान के अनुसार सिंचाई तय करना।',
        'ड्रिप नलियों और फिल्टर की देखभाल सीखना।',
      ],
      mr: [
        'ठिबक, तुषार आणि पाटपाणी यांतील फरक समजणे.',
        'हवामान अंदाज व जमिनीतील ओलाव्यानुसार पाणी देणे.',
        'फिल्टर व ड्रीपर्सची स्वच्छता राखणे.',
      ],
    },
    introduction: {
      en: 'Irrigation method directly influences both water efficiency and crop disease pressure. Wetting leaves late in the day invites fungal problems, whereas placing measured moisture directly in the root zone keeps foliage dry and roots vigorous.',
      hi: 'सिंचाई का तरीका पानी की बचत और फसल रोग दोनों को प्रभावित करता है। सीधे जड़ क्षेत्र में नियंत्रित नमी देने से पत्तियां सूखी और जड़ें स्वस्थ रहती हैं।',
      mr: 'सिंचनाची पद्धत पाण्याचा अपव्यय आणि रोगप्रसार यांवर थेट परिणाम करते. थेट मुळांशी पाणी दिल्याने पाने कोरडी राहून रोग कमी होतात.',
    },
    detailedExplanation: {
      en: [
        'Drip irrigation slowly delivers water near plant roots, minimizing evaporation and keeping inter-row weeds drier.',
        'Sprinkler systems mimic gentle rainfall and suit close-spaced crops like wheat or fodder, though windy afternoons waste water.',
        'Surface/furrow irrigation requires careful leveling to avoid waterlogging low corners.',
      ],
      hi: [
        'ड्रिप सिंचाई से पानी धीरे-धीरे जड़ों तक पहुंचता है, जिससे भाप बनकर उड़ने वाला नुकसान घटता है।',
        'स्प्रिंकलर घनी फसलों जैसे गेहूं या चारे के लिए उपयुक्त है, पर तेज हवा में इसका उपयोग न करें।',
        'सतही सिंचाई में खेत का समतल होना जरूरी है ताकि निचले हिस्सों में जलभराव न हो।',
      ],
      mr: [
        'ठिबक सिंचनामुळे पाणी थेट मुळांशी पोहोचते आणि बाष्पीभवन कमी होते.',
        'तुषार सिंचन गहू किंवा चारा पिकांसाठी चांगले असते, परंतु जोरदार वाऱ्यात ते टाळा.',
        'पाटपाणी पद्धतीत पाणी साचू नये म्हणून जमीन समपातळीवर असणे आवश्यक आहे.',
      ],
    },
    practicalSteps: {
      en: [
        'Check 48-hour rainfall forecasts before turning on pumps to avoid watering before rain.',
        'Irrigate early morning on hot days and early evening ahead of clear cold frost nights.',
        'Flush lateral drip lines and clean disc/screen filters regularly.',
        'Dig a small 10 cm soil check hole near emitters to feel real root-zone moisture.',
      ],
      hi: [
        'पंप चलाने से पहले 48 घंटे का वर्षा पूर्वानुमान जांचें।',
        'गर्म दिनों में सुबह और पाले की रात से पहले शाम को सिंचाई करें।',
        'फिल्टर और ड्रिप पाइप की नियमित सफाई करें।',
        'जड़ों की असली नमी जांचने के लिए 10 सेमी गहराई की मिट्टी छूकर देखें।',
      ],
      mr: [
        'पंप सुरू करण्यापूर्वी 48 तासांचा पावसाचा अंदाज पहा.',
        'उष्ण दिवसांत सकाळी आणि दहिवराच्या रात्रीपूर्वी संध्याकाळी पाणी द्या.',
        'फिल्टर आणि लॅटरल पाईप्सची नियमित स्वच्छता करा.',
        '10 सेमी खोलीवरील माती हाताने तपासून खरा ओलावा ओळखा.',
      ],
    },
    precautions: {
      en: [
        'Do not run high-pressure flow through low-pressure drip tubing.',
        'Avoid over-irrigating flowering tomatoes or onions near harvest maturity.',
      ],
      hi: [
        'कम दबाव वाली ड्रिप लाइन में अत्यधिक दबाव न दें।',
        'कटाई से ठीक पहले या फूल अवस्था में जरूरत से ज्यादा पानी न दें।',
      ],
      mr: [
        'ठिबक नळ्यांमध्ये जास्त दाबाने पाणी सोडू नका.',
        'काढणीजवळ किंवा फुलोऱ्यात गरजेपेक्षा जास्त पाणी देऊ नका.',
      ],
    },
    keyTakeaways: {
      en: [
        'Dry leaves plus moist roots reduces both water loss and fungal disease pressure.',
        'Always pair irrigation timing with weather forecasts and soil feel checks.',
      ],
      hi: [
        'सूखी पत्तियां और नमीयुक्त जड़ें पानी बचाती हैं और रोग घटाती हैं।',
        'सिंचाई हमेशा मौसम पूर्वानुमान और मिट्टी की नमी देखकर करें।',
      ],
      mr: [
        'कोरडी पाने व ओलसर मुळे पाणी वाचवतात आणि रोग कमी करतात.',
        'सिंचनाचा निर्णय हवामान अंदाज व मातीची ओल पाहूनच घ्या.',
      ],
    },
    quiz: [
      {
        question: {
          en: 'On a very hot summer forecast (38°C+), when is the best time to irrigate?',
          hi: 'अधिक गर्मी (38°C+) में सिंचाई का सबसे अच्छा समय कौन सा है?',
          mr: 'तीव्र उन्हाळ्यात (38°C+) पाणी देण्याची उत्तम वेळ कोणती?',
        },
        options: {
          en: ['Noon when sun is strongest', 'Early morning or evening', 'Right before heavy rain'],
          hi: ['दोपहर की तेज धूप में', 'सुबह जल्दी या शाम को', 'तेज बारिश से ठीक पहले'],
          mr: ['दुपारी कडक उन्हात', 'सकाळी लवकर किंवा संध्याकाळी', 'मुसळधार पावसापूर्वी'],
        },
        correctIndex: 1,
        explanation: {
          en: 'Cooler morning or evening hours dramatically cut evaporation losses so more water reaches the roots.',
          hi: 'सुबह या शाम के समय बाष्पीकरण कम होता है और पानी जड़ों तक पहुंचता है।',
          mr: 'सकाळी किंवा संध्याकाळी बाष्पीभवन कमी होते आणि पाणी मुळांना मिळते.',
        },
      },
    ],
    relatedLessonIds: ['soil-testing-basics', 'radiation-frost-preparedness'],
    references: [
      {
        name: 'TNAU Agritech Portal & FAO Irrigation Guidance',
        note: {
          en: 'Core water-management practices for Indian smallholders.',
          hi: 'छोटे और मध्यम किसानों के लिए जल प्रबंधन सिद्धांत।',
          mr: 'लहान व मध्यम शेतकऱ्यांसाठी जल व्यवस्थापन मार्गदर्शक.',
        },
      },
    ],
  },
  {
    id: 'soil-testing-basics',
    categoryId: 'soil_fertilizer',
    difficulty: 'intermediate',
    readTimeMin: 6,
    imageKey: 'soilHealth',
    title: {
      en: 'Soil Testing, pH Balance & Organic Composting',
      hi: 'मिट्टी परीक्षण, pH संतुलन और जैविक कम्पोस्ट',
      mr: 'माती परीक्षण, सामू (pH) संतुलन आणि सेंद्रिय कंपोस्ट',
    },
    summary: {
      en: 'Stop guessing fertilizer amounts by sampling your soil cleanly, reading pH basics, and building long-term humus.',
      hi: 'अंदाजे उर्वरक डालने से बचें—मिट्टी का नमूना लेना, pH समझना और जैविक खाद बनाना सीखें।',
      mr: 'अंदाजाने खते वापरणे टाळा—माती नमुना, सामू (pH) आणि कंपोस्ट खताचे महत्त्व समजून घ्या.',
    },
    objectives: {
      en: [
        'Collect a representative composite soil sample from your plot.',
        'Understand why soil pH unlocks or locks away nutrients.',
        'Apply organic compost and mulch without stem rot risk.',
      ],
      hi: [
        'खेत से सही मिट्टी नमूना एकत्र करना।',
        'मिट्टी का pH पोषक तत्वों को कैसे प्रभावित करता है, यह समझना।',
        'जैविक खाद और मल्च का सुरक्षित प्रयोग सीखना।',
      ],
      mr: [
        'शेतातून योग्य माती नमुना गोळा करणे.',
        'मातीच्या सामूचा अन्नद्रव्य शोषणावर होणारा परिणाम समजणे.',
        'सेंद्रिय खत व आच्छादनाचा सुरक्षित वापर करणे.',
      ],
    },
    introduction: {
      en: 'Over-applying nitrogen or skipping micronutrients wastes money while weakening crops against pests and cold waves. A simple pre-season soil test at a government Soil Health Card lab gives your exact baseline.',
      hi: 'जरूरत से ज्यादा नाइट्रोजन या असंतुलित खाद से लागत बढ़ती है और पौधे कमजोर होते हैं। बुवाई से पहले मिट्टी जांच से सही मात्रा तय होती है।',
      mr: 'अनावश्यक रासायनिक खतांमुळे खर्च वाढतो व पिकांची प्रतिकारशक्ती घटते. हंगामापूर्वी माती परीक्षण केल्यास योग्य नियोजन करता येते.',
    },
    detailedExplanation: {
      en: [
        'Most food crops absorb NPK and micronutrients most efficiently between soil pH 6.0 and 7.5.',
        'Organic matter (well-rotted FYM or vermicompost) acts like a sponge, holding both water and nutrients while feeding beneficial soil microbes.',
        'Split applications of nutrients match real crop demand across vegetative and flowering stages rather than leaching downward during one heavy irrigation.',
      ],
      hi: [
        'अधिकांश फसलें 6.0 से 7.5 pH के बीच पोषक तत्व सबसे अच्छी तरह ग्रहण करती हैं।',
        'सड़ी हुई गोबर खाद या वर्मीकम्पोस्ट मिट्टी की नमी और सूक्ष्मजीव क्षमता बढ़ाती है।',
        'उर्वरक को एक बार की बजाय अवस्था के अनुसार किस्तों में देने से नुकसान घटता है।',
      ],
      mr: [
        'बहुतांश पिके 6.0 ते 7.5 सामू (pH) दरम्यान अन्नद्रव्ये चांगल्या प्रकारे शोषतात.',
        'चांगले कुजलेले शेणखत किंवा गांडूळखत जमिनीत ओलावा व उपयुक्त जिवाणू टिकवून ठेवते.',
        'खते एकाच वेळी देण्याऐवजी वाढीच्या टप्प्यानुसार विभागून द्यावीत.',
      ],
    },
    practicalSteps: {
      en: [
        'Take 8–10 V-shaped sub-samples from 15 cm depth across a clean zigzag path before sowing.',
        'Mix thoroughly in a clean plastic bucket, quarter the pile, and shade-dry roughly 500 g for testing.',
        'Avoid sampling right beside fertilizer bags, compost heaps, or field bunds.',
        'Keep organic mulch 3–5 cm clear of young plant stems to prevent collar rot.',
      ],
      hi: [
        'बुवाई से पहले खेत में टेढ़े-मेढ़े रास्ते से 8–10 जगहों से 15 सेमी गहराई का नमूना लें।',
        'साफ बाल्टी में मिलाकर छाया में सुखाएं और लगभग 500 ग्राम जांच के लिए भेजें।',
        'खाद के ढेर, मेड़ या पेड़ के ठीक नीचे से नमूना न लें।',
        'मल्च को तने से 3–5 सेमी दूर रखें ताकि सड़न न हो।',
      ],
      mr: [
        'पेरणीपूर्वी शेतातून 8–10 ठिकाणांहून 15 सेमी खोलीचे नमुने घ्या.',
        'स्वच्छ बादलीत मिसळून सावलीत वाळवा आणि 500 ग्रॅम नमुना तपासणीसाठी द्या.',
        'खताच्या ढिगाजवळून किंवा बांधाजवळून नमुना घेऊ नका.',
        'आच्छादन रोपाच्या खोडापासून 3–5 सेमी दूर ठेवा.',
      ],
    },
    precautions: {
      en: [
        'Never apply raw un-decomposed manure directly to active crop roots.',
        'Do not base fertilizer doses solely on neighbor schedules—every plot varies.',
      ],
      hi: [
        'कच्ची या अधपकी गोबर खाद सीधे खड़ी फसल में न डालें।',
        'सिर्फ पड़ोसी के खेत को देखकर उर्वरक मात्रा तय न करें।',
      ],
      mr: [
        'अर्धवट कुजलेले शेणखत थेट पिकाच्या मुळांजवळ वापरू नका.',
        'इतरांचे पाहून अंदाजाने खतांचे प्रमाण ठरवू नका.',
      ],
    },
    keyTakeaways: {
      en: [
        'Test soil before guessing fertilizer requirements.',
        'Healthy organic matter buffers crops against both dry spells and cold snaps.',
      ],
      hi: [
        'उर्वरक डालने से पहले मिट्टी की जांच कराएं।',
        'जैविक कार्बन मिट्टी को सूखे और ठंड दोनों से लड़ने की शक्ति देता है।',
      ],
      mr: [
        'खते ठरवण्यापूर्वी माती परीक्षण करा.',
        'सेंद्रिय कर्ब जमिनीची ओलावा टिकवण्याची क्षमता वाढवतो.',
      ],
    },
    quiz: [
      {
        question: {
          en: 'From which depth should you typically take a field-crop soil test sample?',
          hi: 'सामान्य फसल के लिए मिट्टी का नमूना लगभग कितनी गहराई से लेना चाहिए?',
          mr: 'सर्वसाधारण पिकांसाठी मातीचा नमुना किती खोलीवरून घ्यावा?',
        },
        options: {
          en: ['Top 1 cm surface dust only', 'About 15 cm (plough layer)', '1 meter deep'],
          hi: ['केवल ऊपर की 1 सेमी धूल', 'लगभग 15 सेमी गहराई', '1 मीटर गहरी'],
          mr: ['फक्त वरची 1 सेमी माती', 'सुमारे 15 सेमी खोली', '1 मीटर खोल'],
        },
        correctIndex: 1,
        explanation: {
          en: 'Roughly 15 cm represents the active root zone for most seasonal vegetables, cereals, and pulses.',
          hi: 'लगभग 15 सेमी की परत अधिकांश मौसमी फसलों का मुख्य जड़ क्षेत्र होती है।',
          mr: 'सुमारे 15 सेमी चा थर बहुतांश हंगामी पिकांचा मुख्य मुळांचा भाग असतो.',
        },
      },
    ],
    relatedLessonIds: ['seasonal-crop-planning', 'drip-irrigation-basics'],
    references: [
      {
        name: 'Soil Health Card Scheme & ICAR Soil Science Division',
        note: {
          en: 'Follow official district Soil Testing Lab recommendations for exact dosage.',
          hi: 'सटीक मात्रा के लिए नजदीकी सरकारी मृदा परीक्षण प्रयोगशाला की रिपोर्ट देखें।',
          mr: 'अचूक प्रमाणासाठी शासकीय माती परीक्षण प्रयोगशाळेचा अहवाल पाळा.',
        },
      },
    ],
  },
  {
    id: 'seasonal-crop-planning',
    categoryId: 'cultivation',
    difficulty: 'beginner',
    readTimeMin: 5,
    imageKey: 'heroFarmland',
    title: {
      en: 'Seasonal Crop Selection, Quality Seed & Sowing Basics',
      hi: 'मौसमी फसल चयन, उन्नत बीज और बुवाई के सिद्धांत',
      mr: 'हंगामी पीक निवड, दर्जेदार बियाणे आणि पेरणी पद्धती',
    },
    summary: {
      en: 'Align Kharif, Rabi, and Zaid crop choices with local rainfall, soil type, and certified seed standards.',
      hi: 'खरीफ, रबी और जायद में मिट्टी व मौसम के अनुसार सही फसल और प्रमाणित बीज चुनें।',
      mr: 'खरीप, रब्बी आणि उन्हाळी हंगामात माती व हवामानानुसार योग्य पीक आणि बियाणे निवडा.',
    },
    objectives: {
      en: [
        'Match crop duration to local water availability.',
        'Check seed germination quality before sowing the whole plot.',
        'Plan clean row spacing for airflow and easy field scouting.',
      ],
      hi: [
        'पानी की उपलब्धता के अनुसार फसल अवधि चुनना।',
        'बुवाई से पहले बीज अंकुरण जांचना।',
        'हवा प्रवाह और निगरानी के लिए उचित दूरी रखना।',
      ],
      mr: [
        'पाण्याच्या उपलब्धतेनुसार पिकाचा कालावधी निवडणे.',
        'पेरणीपूर्वी बियाण्याची उगवण क्षमता तपासणे.',
        'हवा खेळती राहण्यासाठी योग्य अंतरावर पेरणी करणे.',
      ],
    },
    introduction: {
      en: 'A strong harvest starts before the first seed hits the soil. Selecting locally adapted varieties from trusted government or university sources protects yield stability across unpredictable Indian seasons.',
      hi: 'अच्छी पैदावार की नींव बुवाई से पहले ही रखी जाती है। स्थानीय मौसम के अनुकूल प्रमाणित बीज चुनने से जोखिम काफी कम हो जाता है।',
      mr: 'चांगल्या उत्पादनाची सुरुवात पेरणीपूर्वीच होते. स्थानिक हवामानाला साजेशी व प्रमाणित जात निवडल्याने जोखीम कमी होते.',
    },
    detailedExplanation: {
      en: [
        'Crop rotation across seasons breaks soil-borne disease and pest life cycles naturally.',
        'Proper sowing depth prevents poor emergence caused by crusting or rapid drying.',
        'Over-crowded planting traps humidity inside the canopy, increasing fungal pressure later in the season.',
      ],
      hi: [
        'फसल चक्र अपनाने से मिट्टी जनित रोग और कीटों का जीवन चक्र टूटता है।',
        'उचित गहराई पर बुवाई करने से अंकुरण एकसमान होता है।',
        'बहुत घनी बुवाई से हवा नहीं रुकती और फफूंद रोग बढ़ते हैं।',
      ],
      mr: [
        'पीक फेरपालटीमुळे मातीतील रोग आणि किडींचे जीवनचक्र मोडते.',
        'योग्य खोलीवर पेरणी केल्यास उगवण चांगली होते.',
        'जास्त दाट लागवडीमुळे आर्द्रता साचून बुरशीजन्य रोग वाढतात.',
      ],
    },
    practicalSteps: {
      en: [
        'Confirm sowing windows with your local KVK or state agricultural calendar.',
        'Run a simple 20-seed damp-cloth germination test 5–7 days prior to sowing.',
        'Prepare a fine, weed-free seedbed and retain clear drainage channels.',
      ],
      hi: [
        'स्थानीय KVK या कृषि कैलेंडर से सही बुवाई समय की पुष्टि करें।',
        'बुवाई से 5–7 दिन पहले 20 बीजों को गीले कपड़े में रखकर अंकुरण परखें।',
        'खरपतवार मुक्त समतल क्यारी बनाएं और जल निकासी नालियां साफ रखें।',
      ],
      mr: [
        'स्थानिक KVK कडून पेरणीची योग्य वेळ तपासा.',
        'पेरणीपूर्वी 5–7 दिवस 20 बियाणांची ओल्या कापडावर उगवण चाचणी घ्या.',
        'स्वच्छ व तणमुक्त जमीन तयार करून निचरा व्यवस्था ठेवा.',
      ],
    },
    precautions: {
      en: [
        'Avoid unlabelled or moisture-damaged seed sacks.',
        'Keep bills and batch numbers from certified seed suppliers for reference.',
      ],
      hi: [
        'बिना लेबल या नमी से खराब हुए बीज कभी न खरीदें।',
        'प्रमाणित बीज की रसीद और बैच नंबर सुरक्षित रखें।',
      ],
      mr: [
        'बिना लेबलचे किंवा ओलसर झालेले बियाणे वापरू नका.',
        'बियाण्याची पावती व लॉट नंबर जपून ठेवा.',
      ],
    },
    keyTakeaways: {
      en: [
        'Certified seed + crop rotation + clean spacing prevents many late-season surprises.',
      ],
      hi: [
        'प्रमाणित बीज, फसल चक्र और उचित दूरी आगे के कई नुकसान रोकते हैं।',
      ],
      mr: [
        'प्रमाणित बियाणे, फेरपालट आणि योग्य अंतर पुढील नुकसान टाळते.',
      ],
    },
    quiz: [
      {
        question: {
          en: 'Why is crop rotation recommended between seasons?',
          hi: 'अलग-अलग मौसमों में फसल चक्र क्यों अपनाया जाता है?',
          mr: 'हंगामानुसार पीक फेरपालट का करावी?',
        },
        options: {
          en: ['To increase soil-borne pests', 'To break pest/disease cycles and protect soil balance', 'To prevent rainwater absorption'],
          hi: ['कीट बढ़ाने के लिए', 'रोग/कीट चक्र तोड़ने और मिट्टी संतुलन के लिए', 'बारिश का पानी रोकने के लिए'],
          mr: ['किडी वाढवण्यासाठी', 'रोग-कीड चक्र मोडण्यासाठी आणि माती संतुलनासाठी', 'पाणी साठवण्यापासून रोखण्यासाठी'],
        },
        correctIndex: 1,
        explanation: {
          en: 'Alternating crop families denies soil pests and pathogens their continuous host plant.',
          hi: 'अलग परिवार की फसलें बोने से मिट्टी में छिपे रोग और कीट पनप नहीं पाते।',
          mr: 'वेगळ्या कुळातील पिके घेतल्याने रोग व किडींचे चक्र खंडित होते.',
        },
      },
    ],
    relatedLessonIds: ['soil-testing-basics', 'grain-harvest-storage'],
    references: [
      {
        name: 'State Agricultural University Package of Practices',
        note: {
          en: 'General cultivation principles; refer to state-specific variety lists.',
          hi: 'सामान्य खेती सिद्धांत; राज्य की अनुशंसित किस्म सूची देखें।',
          mr: 'सामान्य लागवड तत्त्वे; राज्याच्या शिफारस केलेल्या जाती पहा.',
        },
      },
    ],
  },
  {
    id: 'grain-harvest-storage',
    categoryId: 'harvest',
    difficulty: 'intermediate',
    readTimeMin: 6,
    imageKey: 'grainHarvest',
    title: {
      en: 'Harvest Maturity, Drying & Safe Post-Harvest Storage',
      hi: 'फसल की कटाई, सुखाना और सुरक्षित भंडारण',
      mr: 'काढणीची वेळ, धान्य वाळवणे आणि सुरक्षित साठवणूक',
    },
    summary: {
      en: 'Reduce avoidable post-harvest grain and produce losses with timely harvesting, shade/sun drying discipline, and clean dry bags.',
      hi: 'सही समय पर कटाई, उचित नमी तक सुखाने और साफ भंडारण से अनाज के नुकसान को रोकें।',
      mr: 'वेळेवर काढणी, योग्य आर्द्रतेपर्यंत वाळवणी आणि स्वच्छ साठवणुकीतून होणारी नासाडी थांबवा.',
    },
    objectives: {
      en: [
        'Judge readiness for harvest using grain/fruit maturity signs.',
        'Lower grain moisture safely before bagging and stacking.',
        'Protect stored bags from ground dampness and storage insects.',
      ],
      hi: [
        'परिपक्वता के संकेतों से कटाई का सही समय पहचानना।',
        'बोरी में भरने से पहले अनाज को उचित नमी तक सुखाना।',
        'जमीन की नमी और भंडारण कीटों से सुरक्षा करना।',
      ],
      mr: [
        'पक्वतेच्या लक्षणांवरून काढणीची वेळ ठरवणे.',
        'पोत्यांत भरण्यापूर्वी धान्य नीट वाळवणे.',
        'ओलावा आणि भुंग्यांपासून धान्याचे रक्षण करणे.',
      ],
    },
    introduction: {
      en: 'A substantial share of farm income is lost after harvest due to premature cutting, damp storage, or cracked grains. Simple hygiene and dry-weather timing protect the hard work of the entire season.',
      hi: 'फसल की पूरी मेहनत खराब हो सकती है यदि कटाई के बाद अनाज को ठीक से न सुखाया और रखा जाए। सही समय और स्वच्छ भंडारण से गुणवत्ता बनी रहती है।',
      mr: 'पीक आल्यानंतर योग्य वाळवणी व साठवणूक न झाल्यास हंगामाची मेहनत वाया जाते. स्वच्छ व कोरडी साठवणूक उत्पन्नाचे रक्षण करते.',
    },
    detailedExplanation: {
      en: [
        'Harvesting on clear, dry mornings minimizes bruising and keeps heat out of fresh vegetables and fruit.',
        'Cereals and pulses stored above safe dryness attract fungal molds and grain weevils rapidly.',
        'Raising sacks on wooden pallets away from damp masonry walls keeps cool moisture from condensing into the outer grain layer.',
      ],
      hi: [
        'साफ और सूखे मौसम में कटाई करने से अनाज और सब्जियों में नमीजनित खराबी घटती है।',
        'गीले अनाज को बंद बोरी में रखने से फफूंद और घुन तेजी से लगते हैं।',
        'बोरियों को सीधे फर्श या दीवार से सटाकर रखने की बजाय लकड़ी के पट्टों पर रखें।',
      ],
      mr: [
        'कोरड्या हवामानात काढणी केल्याने धान्य किंवा भाजीपाला लवकर खराब होत नाही.',
        'ओलसर धान्य बंद पोत्यांत भरल्यास बुरशी व कीड वेगाने लागते.',
        'पोती थेट जमिनीवर किंवा भिंतीला टेकवून ठेवण्याऐवजी लाकडी फळ्यांवर रचावीत.',
      ],
    },
    practicalSteps: {
      en: [
        'Clean and sun-dry storage rooms and gunny bags before new harvest arrives.',
        'Spread freshly threshed grain thinly on clean tarpaulins to dry evenly; turn periodically.',
        'Grade out damaged or split produce before placing the main lot into airtight storage.',
        'Stack bags on raised wooden pallets at least 30 cm away from outer walls.',
      ],
      hi: [
        'नई फसल आने से पहले भंडार गृह और पुरानी बोरियों को साफ करके धूप दिखाएं।',
        'अनाज को साफ तिरपाल पर पतली परत में फैलाकर उलट-पलट कर सुखाएं।',
        'टूटे और खराब दाने अलग करके ही मुख्य अनाज भरें।',
        'बोरियों को दीवार से लगभग 30 सेमी दूर और ऊंचे पट्टे पर रखें।',
      ],
      mr: [
        'नवीन पीक येण्यापूर्वी गोदाम व पोती स्वच्छ करून उन्हात वाळवा.',
        'धान्य स्वच्छ ताडपत्रीवर पातळ पसरवून अधूनमधून हलवून वाळवा.',
        'फुटके व खराब दाणे बाजूला काढून प्रतवारी करा.',
        'पोती भिंतीपासून किमान 30 सेमी दूर आणि फळ्यांवर ठेवा.',
      ],
    },
    precautions: {
      en: [
        'Never store freshly harvested grain straight in sealed drums while still warm from the afternoon sun.',
        'Use only recommended, food-safe grain protection practices guided by KVK.',
      ],
      hi: [
        'धूप से गरम अनाज को तुरंत बंद डिब्बे में न भरें—पहले ठंडा होने दें।',
        'भंडारण सुरक्षा के लिए केवल KVK द्वारा सुझाए सुरक्षित तरीके अपनाएं।',
      ],
      mr: [
        'उन्हातून आणलेले गरम धान्य लगेच हवाबंद डब्यात भरू नका.',
        'धान्य साठवणुकीसाठी फक्त KVK चे सुरक्षित उपाय वापरा.',
      ],
    },
    keyTakeaways: {
      en: [
        'Dry evenly, cool before sealing, and elevate bags off floors and walls.',
      ],
      hi: [
        'एकसमान सुखाएं, ठंडा होने पर भरें और बोरियां फर्श व दीवार से दूर रखें।',
      ],
      mr: [
        'नीट वाळवा, थंड झाल्यावर भरा आणि पोती जमीन व भिंतीपासून दूर ठेवा.',
      ],
    },
    quiz: [
      {
        question: {
          en: 'Why should grain sacks be stacked on wooden pallets away from walls?',
          hi: 'अनाज की बोरियों को दीवार से दूर और लकड़ी के पट्टे पर क्यों रखना चाहिए?',
          mr: 'धान्याची पोती भिंतीपासून दूर आणि फळ्यांवर का ठेवावीत?',
        },
        options: {
          en: ['To block moisture transfer and allow airflow', 'To keep the grain hotter', 'To attract dampness'],
          hi: ['नमी रोकने और हवा के प्रवाह के लिए', 'अनाज को गर्म रखने के लिए', 'नमी बढ़ाने के लिए'],
          mr: ['ओलावा रोखण्यासाठी आणि हवा खेळती राहण्यासाठी', 'धान्य गरम ठेवण्यासाठी', 'ओलावा वाढवण्यासाठी'],
        },
        correctIndex: 0,
        explanation: {
          en: 'Airflow and elevation prevent condensation and fungal growth along floor and wall edges.',
          hi: 'ऊंचाई और हवा का प्रवाह नमी और फफूंद को रोकता है।',
          mr: 'फळ्यांवर ठेवल्यामुळे जमिनीचा ओलावा पोत्यात शिरत नाही.',
        },
      },
    ],
    relatedLessonIds: ['seasonal-crop-planning', 'weather-smart-decisions'],
    references: [
      {
        name: 'ICAR Post-Harvest Engineering & Storage Guidance',
        note: {
          en: 'General grain storage hygiene principles.',
          hi: 'अनाज भंडारण स्वच्छता के सामान्य सिद्धांत।',
          mr: 'धान्य साठवणूक स्वच्छतेची सामान्य तत्त्वे.',
        },
      },
    ],
  },
  {
    id: 'weather-smart-decisions',
    categoryId: 'smart_farming',
    difficulty: 'intermediate',
    readTimeMin: 5,
    imageKey: 'aerialFarm',
    title: {
      en: 'Using Weather Data & Digital Tools Responsibly on the Farm',
      hi: 'खेती में मौसम डेटा और डिजिटल साधनों का जिम्मेदार उपयोग',
      mr: 'शेतीत हवामान डेटा आणि डिजिटल साधनांचा जबाबदार वापर',
    },
    summary: {
      en: 'Learn how hourly forecasts, digital crop logs, and AI tools assist—without replacing human field judgment and local expertise.',
      hi: 'समझें कि घंटेवार मौसम पूर्वानुमान, डिजिटल रिकॉर्ड और AI किस तरह मदद करते हैं और विशेषज्ञ सलाह क्यों जरूरी रहती है।',
      mr: 'तासांचा हवामान अंदाज, डिजिटल नोंदी आणि AI यांचा अचूक व सुरक्षित वापर कसा करावा.',
    },
    objectives: {
      en: [
        'Separate observed weather from forecast probabilities.',
        'Record sowing dates and growth stages so risk engines stay accurate.',
        'Recognize the safe limits of AI and ML crop tools.',
      ],
      hi: [
        'वर्तमान मौसम और पूर्वानुमान के अंतर को समझना।',
        'सटीक जोखिम आकलन के लिए बुवाई तारीख और अवस्था दर्ज रखना।',
        'AI और ML साधनों की सही सीमाओं को समझना।',
      ],
      mr: [
        'प्रत्यक्ष हवामान नोंद आणि अंदाज यांतील फरक समजणे.',
        'अचूक धोक्यासाठी पेरणी तारीख व अवस्था नोंदवणे.',
        'AI व ML साधनांच्या मर्यादा ओळखणे.',
      ],
    },
    introduction: {
      en: 'Modern farming tools work best when they sharpen—not replace—a farmer’s eye. Digital tools like Khetrakshak AI organize location-specific forecasts, transparent frost thresholds, and structured records so timely questions reach the right expert.',
      hi: 'आधुनिक डिजिटल उपकरण किसान के अनुभव का विकल्प नहीं बल्कि सहयोगी होते हैं। ये मौसम डेटा और रिकॉर्ड व्यवस्थित करके सही निर्णय आसान बनाते हैं।',
      mr: 'आधुनिक साधने शेतकऱ्याच्या अनुभवाची जागा घेत नाहीत, तर अचूक माहिती देऊन निर्णयक्षमता वाढवतात.',
    },
    detailedExplanation: {
      en: [
        'Gridded satellite and weather-model forecasts (such as Open-Meteo) represent broad 2-meter conditions; micro-climates inside valleys or dense orchards can differ by 1–3°C.',
        'ML leaf classifiers screen visual patterns learned from training datasets and always carry uncertainty on unfamiliar crops, mixed stress, or blurry photos.',
        'Keeping accurate crop-stage logs turns raw numbers into relevant timing windows for irrigation, frost protection, and harvesting.',
      ],
      hi: [
        'ओपन-मेटियो जैसे मॉडल व्यापक क्षेत्र का अनुमान देते हैं; घाटी या निचले खेत का तापमान 1–3°C अलग हो सकता है।',
        'ML आधारित पत्ती स्कैनर केवल संभावित पहचान देता है; धुंधली फोटो या नई फसल पर अनिश्चितता रहती है।',
        'सही फसल अवस्था दर्ज करने से सिंचाई और पाला सुरक्षा का सही समय पता चलता है।',
      ],
      mr: [
        'Open-Meteo सारखे अंदाज मोठ्या परिसराचे असतात; सखल भागात तापमान 1–3°C वेगळे असू शकते.',
        'ML इमेज मॉडेल फक्त संभाव्य ओळख देते; अस्पष्ट फोटो किंवा अनोळखी पिकावर मर्यादा असतात.',
        'अचूक पीक अवस्था नोंदवल्यामुळे योग्य वेळी योग्य कृती सुचते.',
      ],
    },
    practicalSteps: {
      en: [
        'Update each crop’s growth stage inside Khetrakshak AI as it advances from vegetative to flowering.',
        'Cross-check digital alerts with physical morning checks inside the lowest corner of your plot.',
        'Keep a simple seasonal notebook of sowing dates, rainfall surprises, and inputs used.',
      ],
      hi: [
        'जैसे ही फसल बढ़वार से फूल अवस्था में पहुंचे, ऐप में अवस्था अपडेट करें।',
        'डिजिटल अलर्ट की पुष्टि सुबह खेत के निचले हिस्से को देखकर करें।',
        'बुवाई, बारिश और उपयोग की गई खाद का सरल रिकॉर्ड रखें।',
      ],
      mr: [
        'पीक पुढील टप्प्यात जाताच अ‍ॅपमध्ये त्याची अवस्था अद्ययावत करा.',
        'डिजिटल अलर्टची पडताळणी सकाळी शेतात जाऊन करा.',
        'पेरणी, पाऊस आणि वापरलेल्या निविष्ठांची नोंद ठेवा.',
      ],
    },
    precautions: {
      en: [
        'Never treat an AI chatbot answer or unverified prediction as a substitute for a qualified agronomist.',
        'Be cautious of apps that promise guaranteed yields or claim 100% disease certainty.',
      ],
      hi: [
        'किसी भी AI उत्तर को कृषि विशेषज्ञ की सलाह का पूर्ण विकल्प न मानें।',
        '100% सटीक निदान या पक्की पैदावार का दावा करने वाले दावों से सावधान रहें।',
      ],
      mr: [
        'AI चे उत्तर हे कृषी तज्ज्ञांचा अंतिम सल्ला समजू नका.',
        '100% खात्रीशीर निदान किंवा हमखास उत्पादनाचे दावे करणाऱ्या अ‍ॅप्सपासून सावध राहा.',
      ],
    },
    keyTakeaways: {
      en: [
        'Pair live digital intelligence with field observation and local KVK consultation.',
      ],
      hi: [
        'डिजिटल जानकारी को हमेशा खेत निरीक्षण और KVK सलाह के साथ जोड़ें।',
      ],
      mr: [
        'डिजिटल माहितीची जोड प्रत्यक्ष निरीक्षण आणि KVK सल्ल्याशी द्या.',
      ],
    },
    quiz: [
      {
        question: {
          en: 'How should a farmer use an AI assistant or ML crop classifier safely?',
          hi: 'किसान को AI सहायक या ML फसल स्कैनर का सुरक्षित उपयोग कैसे करना चाहिए?',
          mr: 'शेतकऱ्याने AI सहाय्यक किंवा ML स्कॅनरचा सुरक्षित वापर कसा करावा?',
        },
        options: {
          en: ['As decision support verified with field checks & KVK', 'By ignoring actual weather and crop stage', 'By spraying chemicals blindly'],
          hi: ['खेत जांच और KVK पुष्टि के साथ सहयोगी साधन के रूप में', 'मौसम और अवस्था को नजरअंदाज करके', 'बिना जांच के छिड़काव करके'],
          mr: ['प्रत्यक्ष निरीक्षण व KVK च्या खात्रीसह सहाय्यक म्हणून', 'हवामान व अवस्था दुर्लक्षित करून', 'थेट औषध फवारून'],
        },
        correctIndex: 0,
        explanation: {
          en: 'Digital tools are most reliable when paired with on-ground scouting and local agricultural experts.',
          hi: 'डिजिटल साधन स्थानीय विशेषज्ञों और प्रत्यक्ष निरीक्षण के साथ सबसे उपयोगी होते हैं।',
          mr: 'प्रत्यक्ष पाहणी व स्थानिक तज्ज्ञांसोबत डिजिटल साधने सर्वात प्रभावी ठरतात.',
        },
      },
    ],
    relatedLessonIds: ['radiation-frost-preparedness', 'early-disease-symptoms'],
    references: [
      {
        name: 'Khetrakshak AI Scientific Transparency Standard & Open-Meteo Docs',
        note: {
          en: 'Educational guidance emphasizing honest uncertainty and KVK verification.',
          hi: 'शैक्षिक मार्गदर्शन जो स्पष्ट अनिश्चितता और KVK सत्यापन को प्राथमिकता देता है।',
          mr: 'अनिश्चितता आणि KVK पडताळणीवर भर देणारे शैक्षणिक मार्गदर्शन.',
        },
      },
    ],
  },
];
