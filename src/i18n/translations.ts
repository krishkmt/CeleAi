import type { AppLanguage, PromptStarter } from "../types/chat";

export interface TranslationBundle {
  appName: string;
  newChat: string;
  settings: string;
  searchPlaceholder: string;
  noChatsTitle: string;
  noChatsBody: string;
  noMatchingChats: string;
  clearHistory: string;
  confirmClear: string;
  cancel: string;
  close: string;
  today: string;
  yesterday: string;
  previous7Days: string;
  older: string;
  msgSingular: string;
  msgPlural: string;
  deleteChat: string;
  openHistory: string;
  closeHistory: string;
  showSidebar: string;
  hideSidebar: string;
  emptyHeadline: string;
  emptySubtitle: string;
  thinkingLabel: string;
  copyAnswer: string;
  copyCode: string;
  copied: string;
  readAloud: string;
  stopReading: string;
  regenerate: string;
  tryAgain: string;
  latestButton: string;
  inputPlaceholder: string;
  inputAriaLabel: string;
  attachImageLabel: string;
  removeImageLabel: string;
  imageAttachedDefaultPrompt: string;
  imageReadError: string;
  micStartLabel: string;
  micStopLabel: string;
  listeningLabel: string;
  micUnsupportedError: string;
  micPermissionError: string;
  ttsUnsupportedError: string;
  sendLabel: string;
  stopLabel: string;
  composerHint: string;
  emptyResponseError: string;
  networkError: string;
  genericFetchError: string;
  noStreamError: string;
  timeoutError: string;
  defaultChatTitle: string;
  imageChatTitle: string;
  settingsTitle: string;
  settingsSubtitle: string;
  tabPreferences: string;
  tabTerms: string;
  themeLabel: string;
  themeDescription: string;
  darkMode: string;
  lightMode: string;
  languageLabel: string;
  languageDescription: string;
  autoVoiceLabel: string;
  autoVoiceDescription: string;
  languageOptions: Record<AppLanguage, { label: string; native: string }>;
  termsTitle: string;
  termsIntro: string;
  termsPoints: Array<{ title: string; body: string }>;
  starters: PromptStarter[];
}

export const TRANSLATIONS: Record<AppLanguage, TranslationBundle> = {
  english: {
    appName: "CeleAI",
    newChat: "New Chat",
    settings: "Settings",
    searchPlaceholder: "Search chat history...",
    noChatsTitle: "No chats yet",
    noChatsBody: "Ask your first question — all your conversations will stay saved here.",
    noMatchingChats: "No matching chats found.",
    clearHistory: "Clear chat history",
    confirmClear: "Confirm clear",
    cancel: "Cancel",
    close: "Close",
    today: "Today",
    yesterday: "Yesterday",
    previous7Days: "Previous 7 Days",
    older: "Older",
    msgSingular: "msg",
    msgPlural: "msgs",
    deleteChat: "Delete chat",
    openHistory: "Open chat history",
    closeHistory: "Close chat history",
    showSidebar: "Show sidebar",
    hideSidebar: "Hide sidebar",
    emptyHeadline: "Ask anything, learn step-by-step.",
    emptySubtitle:
      "Clear, polite, and structured answers for questions, study doubts, images, and everyday tasks — with no daily limits.",
    thinkingLabel: "Preparing step-by-step answer...",
    copyAnswer: "Copy answer",
    copyCode: "Copy",
    copied: "Copied",
    readAloud: "Read aloud",
    stopReading: "Stop reading",
    regenerate: "Regenerate",
    tryAgain: "Try again",
    latestButton: "Latest",
    inputPlaceholder: "Ask CeleAI anything...",
    inputAriaLabel: "Ask CeleAI a question",
    attachImageLabel: "Upload image or take photo",
    removeImageLabel: "Remove attached image",
    imageAttachedDefaultPrompt: "Please examine this image and solve or explain it step-by-step.",
    imageReadError: "Could not process the selected image. Please try another photo.",
    micStartLabel: "Speak your question",
    micStopLabel: "Stop listening",
    listeningLabel: "Listening...",
    micUnsupportedError: "Voice input is not supported in this browser. Please type your question.",
    micPermissionError: "Microphone permission was denied. Please allow microphone access to use voice input.",
    ttsUnsupportedError: "Text-to-speech is not supported in this browser.",
    sendLabel: "Send",
    stopLabel: "Stop",
    composerHint: "Enter to send · Shift+Enter for new line",
    emptyResponseError: "Could not generate an answer. Please try again.",
    networkError: "Network error occurred. Please check your connection and try again.",
    genericFetchError: "Failed to fetch response. Please try again.",
    noStreamError: "Did not receive a streaming response from the server.",
    timeoutError: "The request timed out. Please try again.",
    defaultChatTitle: "New Chat",
    imageChatTitle: "Image Question",
    settingsTitle: "Settings",
    settingsSubtitle: "Customize theme, language, voice output, and review terms.",
    tabPreferences: "Preferences",
    tabTerms: "Terms & Privacy",
    themeLabel: "Appearance (Theme)",
    themeDescription: "Switch between Pure Black Dark mode and crisp Light mode.",
    darkMode: "Dark Mode",
    lightMode: "Light Mode",
    languageLabel: "Language",
    languageDescription: "Applies across interface terms and CeleAI responses.",
    autoVoiceLabel: "Auto-Voice Response",
    autoVoiceDescription: "Automatically read CeleAI answers aloud when they finish.",
    languageOptions: {
      english: { label: "English", native: "English (Default)" },
      hinglish: { label: "Hinglish", native: "Roman Hindi + English" },
      hindi: { label: "Hindi", native: "हिन्दी" },
    },
    termsTitle: "CeleAI Terms & Privacy",
    termsIntro: "Review these simple terms and usage guidelines for CeleAI:",
    termsPoints: [
      {
        title: "1. Unlimited Questions, Zero Daily Caps",
        body: "Ask as many questions as you want without daily message limits or artificial restrictions.",
      },
      {
        title: "2. Local Chat History Privacy",
        body: "Your conversations and preferences are stored locally in your browser. You can delete individual chats or clear all history anytime.",
      },
      {
        title: "3. Answer Verification",
        body: "CeleAI strives for clear, step-by-step guidance. Always double-check critical medical, legal, or major financial decisions with a qualified expert.",
      },
      {
        title: "4. Responsible Use",
        body: "Use CeleAI for learning, coding, document understanding, productivity, and everyday problem-solving.",
      },
    ],
    starters: [
      {
        id: "tech",
        category: "Technology",
        title: "How do APIs and backends work?",
        prompt:
          "How do APIs and backends work? Please explain step-by-step in simple English with a real-world example.",
      },
      {
        id: "career",
        category: "Career",
        title: "How to structure a job self-intro?",
        prompt:
          "Please give a clear step-by-step structure for an effective self-introduction in a job interview.",
      },
      {
        id: "study",
        category: "Study & Math",
        title: "How to solve quadratic equations?",
        prompt:
          "Please explain how to solve quadratic equations step-by-step with a clear worked example.",
      },
      {
        id: "productivity",
        category: "Learning",
        title: "How to retain complex topics faster?",
        prompt:
          "What are the most effective science-backed step-by-step techniques to understand and retain complex topics?",
      },
    ],
  },
  hinglish: {
    appName: "CeleAI",
    newChat: "Naya Chat",
    settings: "Settings",
    searchPlaceholder: "Chat history search karein...",
    noChatsTitle: "Abhi koi chat nahi hai",
    noChatsBody: "Apna pehla sawaal poochhein — aapki saari chats yahan safe rahengi.",
    noMatchingChats: "Koi matching chat nahi mili.",
    clearHistory: "Chat history clear karein",
    confirmClear: "Confirm clear",
    cancel: "Cancel",
    close: "Band karein",
    today: "Aaj",
    yesterday: "Kal",
    previous7Days: "Pichhle 7 Din",
    older: "Purani Chats",
    msgSingular: "msg",
    msgPlural: "msgs",
    deleteChat: "Chat delete karein",
    openHistory: "Chat history kholein",
    closeHistory: "Chat history band karein",
    showSidebar: "Sidebar dikhayein",
    hideSidebar: "Sidebar chhupayein",
    emptyHeadline: "Kuch bhi poochhein, step-by-step samjhein.",
    emptySubtitle:
      "Simple aur polite Hinglish mein clear jawab — study doubts, images, coding ya daily sawaalon ke liye, bina kisi daily limit ke.",
    thinkingLabel: "Step-by-step jawab taiyaar ho raha hai...",
    copyAnswer: "Jawab copy karein",
    copyCode: "Copy",
    copied: "Copied",
    readAloud: "Sunayein",
    stopReading: "Band karein",
    regenerate: "Dobara likhein",
    tryAgain: "Phir try karein",
    latestButton: "Latest",
    inputPlaceholder: "CeleAI se apna sawaal poochhein...",
    inputAriaLabel: "CeleAI se apna sawaal poochhein",
    attachImageLabel: "Image upload karein ya photo khinchein",
    removeImageLabel: "Attached image hatayein",
    imageAttachedDefaultPrompt: "Please is image ko dhyan se dekhein aur step-by-step solve ya explain karein.",
    imageReadError: "Image process nahi ho payi. Please koi doosri image try karein.",
    micStartLabel: "Bolkar sawaal poochhein",
    micStopLabel: "Recording rokein",
    listeningLabel: "Sun rahe hain...",
    micUnsupportedError: "Is browser mein voice input supported nahi hai. Please type karke poochhein.",
    micPermissionError: "Microphone permission nahi mili. Voice input ke liye microphone access allow karein.",
    ttsUnsupportedError: "Is browser mein Text-to-Speech supported nahi hai.",
    sendLabel: "Bhejein",
    stopLabel: "Rokein",
    composerHint: "Enter se bhejein · Shift+Enter se nayi line",
    emptyResponseError: "Jawab generate nahi ho paya. Please dobara try karein.",
    networkError: "Network error aaya. Please internet check karke dobara try karein.",
    genericFetchError: "Response lane mein error aaya. Please dobara try karein.",
    noStreamError: "Server se streaming response nahi mila.",
    timeoutError: "Response aane mein zyada samay lag gaya. Please dobara try karein.",
    defaultChatTitle: "Naya Chat",
    imageChatTitle: "Image Doubt",
    settingsTitle: "Settings",
    settingsSubtitle: "Apne hisaab se theme, language, voice aur terms dekhein.",
    tabPreferences: "Preferences",
    tabTerms: "Terms & Privacy",
    themeLabel: "Appearance (Theme)",
    themeDescription: "Pure black Dark mode ya clean Light mode chunein.",
    darkMode: "Dark Mode",
    lightMode: "Light Mode",
    languageLabel: "Language (Bhasha)",
    languageDescription: "Har jagah UI terms aur CeleAI ke jawab ki bhasha chunein.",
    autoVoiceLabel: "Auto-Voice Response",
    autoVoiceDescription: "Jawab complete hone par CeleAI apne aap bolkar sunaye.",
    languageOptions: {
      english: { label: "English", native: "English" },
      hinglish: { label: "Hinglish", native: "Simple Roman Hindi + English" },
      hindi: { label: "Hindi", native: "हिन्दी" },
    },
    termsTitle: "CeleAI Terms & Privacy",
    termsIntro: "CeleAI use karne se pehle ye simple terms aur rules padh lein:",
    termsPoints: [
      {
        title: "1. Unlimited Sawaal, Zero Daily Limit",
        body: "Aap bina kisi daily message cap ya artificial limit ke jitne chahein utne sawaal poochh sakte hain.",
      },
      {
        title: "2. Local Chat History Privacy",
        body: "Aapki saari chats aur settings aapke apne device ke browser storage mein save hoti hain. Aap jab chahein history delete ya clear kar sakte hain.",
      },
      {
        title: "3. AI Jawab aur Accuracy",
        body: "CeleAI step-by-step aur helpful jawab deta hai, lekin medical, legal ya bade financial decisions ke liye zaroori facts verify zaroor karein.",
      },
      {
        title: "4. Responsible Use",
        body: "App ka istemaal learning, coding, document samajhne aur safe general help ke liye karein.",
      },
    ],
    starters: [
      {
        id: "tech",
        category: "Technology",
        title: "API aur Backend kaise kaam karte hain?",
        prompt:
          "API aur backend kaise kaam karte hain? Please ek real-life example ke saath step-by-step Hinglish mein samjhayein.",
      },
      {
        id: "career",
        category: "Career",
        title: "Job interview ka self-intro kaise dein?",
        prompt:
          "Job interview ke liye ek effective self-introduction ka structure step-by-step Hinglish mein batayein.",
      },
      {
        id: "study",
        category: "Study & Math",
        title: "Quadratic equation kaise solve karein?",
        prompt:
          "Quadratic equations ko solve karne ka tarika ek clear example ke saath step-by-step Hinglish mein samjhayein.",
      },
      {
        id: "learning",
        category: "Learning",
        title: "Padha hua jaldi yaad kaise rakhein?",
        prompt:
          "Kisi bhi complex topic ko jaldi samajhne aur yaad rakhne ki best step-by-step technique batayein.",
      },
    ],
  },
  hindi: {
    appName: "CeleAI",
    newChat: "नया चैट",
    settings: "सेटिंग्स",
    searchPlaceholder: "चैट इतिहास खोजें...",
    noChatsTitle: "अभी कोई चैट नहीं है",
    noChatsBody: "अपना पहला सवाल पूछें — आपकी सभी चैट यहाँ सुरक्षित रहेंगी।",
    noMatchingChats: "कोई मिलती-जुलती चैट नहीं मिली।",
    clearHistory: "चैट इतिहास साफ़ करें",
    confirmClear: "हाँ, साफ़ करें",
    cancel: "रद्द करें",
    close: "बंद करें",
    today: "आज",
    yesterday: "कल",
    previous7Days: "पिछले 7 दिन",
    older: "पुरानी चैट",
    msgSingular: "संदेश",
    msgPlural: "संदेश",
    deleteChat: "चैट हटाएँ",
    openHistory: "चैट इतिहास खोलें",
    closeHistory: "चैट इतिहास बंद करें",
    showSidebar: "साइडबार दिखाएँ",
    hideSidebar: "साइडबार छिपाएँ",
    emptyHeadline: "कुछ भी पूछें, और हर जवाब चरण-दर-चरण समझें।",
    emptySubtitle:
      "सरल और विनम्र हिन्दी में स्पष्ट उत्तर — पढ़ाई, छवि विश्लेषण, कोडिंग या दैनिक सवालों के लिए, बिना किसी दैनिक सीमा के।",
    thinkingLabel: "चरण-दर-चरण उत्तर तैयार हो रहा है...",
    copyAnswer: "उत्तर कॉपी करें",
    copyCode: "कॉपी",
    copied: "कॉपी हो गया",
    readAloud: "सुनें",
    stopReading: "बंद करें",
    regenerate: "फिर से लिखें",
    tryAgain: "पुनः प्रयास करें",
    latestButton: "नवीनतम",
    inputPlaceholder: "CeleAI से अपना सवाल पूछें...",
    inputAriaLabel: "CeleAI से अपना सवाल पूछें",
    attachImageLabel: "छवि अपलोड करें या फ़ोटो लें",
    removeImageLabel: "संलग्न छवि हटाएँ",
    imageAttachedDefaultPrompt: "कृपया इस छवि को ध्यान से देखें और चरण-दर-चरण हल या व्याख्या करें।",
    imageReadError: "छवि प्रोसेस नहीं हो पाई। कृपया कोई दूसरी छवि चुनें।",
    micStartLabel: "बोलकर सवाल पूछें",
    micStopLabel: "सुनना बंद करें",
    listeningLabel: "सुन रहे हैं...",
    micUnsupportedError: "इस ब्राउज़र में वॉयस इनपुट उपलब्ध नहीं है। कृपया टाइप करके पूछें।",
    micPermissionError: "माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया वॉयस इनपुट के लिए अनुमति दें।",
    ttsUnsupportedError: "इस ब्राउज़र में टेक्स्ट-टू-स्पीच उपलब्ध नहीं है।",
    sendLabel: "भेजें",
    stopLabel: "रोकें",
    composerHint: "Enter से भेजें · नई लाइन के लिए Shift+Enter",
    emptyResponseError: "उत्तर तैयार नहीं हो पाया। कृपया पुनः प्रयास करें।",
    networkError: "नेटवर्क त्रुटि हुई। कृपया इंटरनेट जांचें और पुनः प्रयास करें।",
    genericFetchError: "उत्तर लाने में समस्या आई। कृपया पुनः प्रयास करें।",
    noStreamError: "सर्वर से स्ट्रीमिंग प्रतिक्रिया नहीं मिली।",
    timeoutError: "अनुरोध में बहुत समय लग गया। कृपया पुनः प्रयास करें।",
    defaultChatTitle: "नया चैट",
    imageChatTitle: "छवि प्रश्न",
    settingsTitle: "सेटिंग्स",
    settingsSubtitle: "अपनी पसंद की थीम, भाषा, वॉयस और नियम देखें।",
    tabPreferences: "पसंद",
    tabTerms: "नियम और गोपनीयता",
    themeLabel: "थीम (दिखावट)",
    themeDescription: "शुद्ध काला डार्क मोड या साफ़ लाइट मोड चुनें।",
    darkMode: "डार्क मोड",
    lightMode: "लाइट मोड",
    languageLabel: "भाषा",
    languageDescription: "ऐप के सभी शब्द और CeleAI के जवाब की भाषा चुनें।",
    autoVoiceLabel: "ऑटो-वॉयस उत्तर",
    autoVoiceDescription: "उत्तर पूरा होने पर CeleAI अपने आप बोलकर सुनाए।",
    languageOptions: {
      english: { label: "English", native: "English" },
      hinglish: { label: "Hinglish", native: "रोमन हिन्दी + अंग्रेज़ी" },
      hindi: { label: "Hindi", native: "हिन्दी" },
    },
    termsTitle: "CeleAI नियम और गोपनीयता",
    termsIntro: "CeleAI का उपयोग करने से पहले ये सरल नियम पढ़ें:",
    termsPoints: [
      {
        title: "1. असीमित सवाल, कोई दैनिक सीमा नहीं",
        body: "आप बिना किसी दैनिक संदेश सीमा के जितने चाहें उतने सवाल पूछ सकते हैं।",
      },
      {
        title: "2. स्थानीय चैट इतिहास और गोपनीयता",
        body: "आपकी चैट और सेटिंग्स आपके अपने ब्राउज़र में सहेजी जाती हैं। आप जब चाहें इतिहास हटा सकते हैं।",
      },
      {
        title: "3. उत्तर की पुष्टि",
        body: "CeleAI स्पष्ट और चरण-दर-चरण जानकारी देता है, लेकिन चिकित्सा, कानूनी या बड़े वित्तीय फैसलों से पहले विशेषज्ञ से पुष्टि अवश्य करें।",
      },
      {
        title: "4. सुरक्षित और सही उपयोग",
        body: "कृपया इस सहायक का उपयोग सीखने, कोडिंग, दस्तावेज़ समझने और सकारात्मक सहायता के लिए करें।",
      },
    ],
    starters: [
      {
        id: "tech",
        category: "तकनीक",
        title: "API और बैकएंड कैसे काम करते हैं?",
        prompt:
          "API और बैकएंड कैसे काम करते हैं? कृपया एक सरल उदाहरण के साथ चरण-दर-चरण हिन्दी में समझाएँ।",
      },
      {
        id: "career",
        category: "करियर",
        title: "इंटरव्यू में अपना परिचय कैसे दें?",
        prompt:
          "नौकरी के इंटरव्यू के लिए एक प्रभावी सेल्फ-इंट्रोडक्शन कैसे तैयार करें? कृपया चरण-दर-चरण समझाएँ।",
      },
      {
        id: "study",
        category: "पढ़ाई और गणित",
        title: "द्विघात समीकरण कैसे हल करें?",
        prompt:
          "द्विघात समीकरण (Quadratic Equations) को हल करने की विधि एक स्पष्ट उदाहरण के साथ चरण-दर-चरण समझाएँ।",
      },
      {
        id: "learning",
        category: "सीखने की कला",
        title: "पढ़ा हुआ जल्दी याद कैसे रखें?",
        prompt:
          "किसी भी कठिन विषय को जल्दी समझने और लंबे समय तक याद रखने की सबसे अच्छी तकनीक चरण-दर-चरण बताएँ।",
      },
    ],
  },
};
