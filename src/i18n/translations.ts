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
  moodCalm: string;
  moodSad: string;
  moodHappy: string;
  moodAngry: string;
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
  settingsBackLabel: string;
  sectionGeneral: string;
  themeLabel: string;
  themeAuto: string;
  themeDark: string;
  themeLight: string;
  darkMode: string;
  lightMode: string;
  languageLabel: string;
  fontSizeLabel: string;
  fontSmall: string;
  fontNormal: string;
  fontLarge: string;
  fontPreviewText: string;
  sectionChat: string;
  chatHistoryLabel: string;
  chatCountSingle: string;
  chatCountPlural: string;
  chatCountZero: string;
  viewChatsBtn: string;
  clearAllChatsTitle: string;
  clearAllChatsSubtitle: string;
  clearBtn: string;
  confirmDeleteTitle: string;
  confirmDeleteSubtitle: string;
  confirmNo: string;
  confirmYes: string;
  readAloudTitle: string;
  readAloudSubtitle: string;
  voiceInputTitle: string;
  voiceInputSubtitle: string;
  sectionBehavior: string;
  customInstructionsTitle: string;
  customInstructionsSubtitle: string;
  customInstructionsPlaceholder: string;
  responseStyleLabel: string;
  styleShort: string;
  styleMid: string;
  styleLong: string;
  memoryTitle: string;
  memorySubtitle: string;
  sectionMusic: string;
  musicLabel: string;
  musicSubtitle: string;
  musicVolumeLabel: string;
  toastSaved: string;
  toastInstructionsSaved: string;
  toastCleared: string;
  toastNoChats: string;
  settingsFooterNote: string;
  madeByKrish: string;
  languageOptions: Record<AppLanguage, { label: string; native: string }>;
  starters: PromptStarter[];
}

export const TRANSLATIONS: Record<AppLanguage, TranslationBundle> = {
  english: {
    appName: "CeleAi",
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
    emptyHeadline: "Ask anything, explore every thought.",
    emptySubtitle:
      "Your thinking companion for deep chats, study doubts, math, images, and everyday ideas.",
    moodCalm: "listening…",
    moodSad: "here with you, listening",
    moodHappy: "happy for you",
    moodAngry: "take a breath, I'm here",
    thinkingLabel: "Thinking...",
    copyAnswer: "Copy answer",
    copyCode: "Copy",
    copied: "Copied",
    readAloud: "Read aloud",
    stopReading: "Stop reading",
    regenerate: "Regenerate",
    tryAgain: "Try again",
    latestButton: "Latest",
    inputPlaceholder: "Speak your mind…",
    inputAriaLabel: "Ask CeleAi a question",
    attachImageLabel: "Upload image or take photo",
    removeImageLabel: "Remove attached image",
    imageAttachedDefaultPrompt: "Please examine this image and solve or explain it step-by-step.",
    imageReadError: "Could not process the selected image. Please try another photo.",
    micStartLabel: "Speak your question",
    micStopLabel: "Stop listening",
    listeningLabel: "Listening...",
    micUnsupportedError: "Voice input is not supported in this browser. Please type your question.",
    micPermissionError:
      "Microphone permission was denied. Please allow microphone access to use voice input.",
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
    settingsBackLabel: "Back",
    sectionGeneral: "General",
    themeLabel: "Theme",
    themeAuto: "Auto",
    themeDark: "Dark",
    themeLight: "Light",
    darkMode: "Dark Mode",
    lightMode: "Light Mode",
    languageLabel: "Language",
    fontSizeLabel: "Font size",
    fontSmall: "Small",
    fontNormal: "Normal",
    fontLarge: "Large",
    fontPreviewText: "Here is how your chat replies will look. Try changing the size above.",
    sectionChat: "Chat",
    chatHistoryLabel: "Chat history",
    chatCountSingle: "chat saved on this device",
    chatCountPlural: "chats saved on this device",
    chatCountZero: "No chats saved yet",
    viewChatsBtn: "View",
    clearAllChatsTitle: "Clear all chats",
    clearAllChatsSubtitle: "All history will be removed from this device",
    clearBtn: "Clear",
    confirmDeleteTitle: "Delete everything?",
    confirmDeleteSubtitle: "This cannot be undone",
    confirmNo: "No",
    confirmYes: "Yes",
    readAloudTitle: "Read aloud",
    readAloudSubtitle: "Automatically speak CeleAi replies aloud",
    voiceInputTitle: "Voice input",
    voiceInputSubtitle: "Use microphone dictation in the composer",
    sectionBehavior: "Conversation behavior",
    customInstructionsTitle: "Custom instructions",
    customInstructionsSubtitle: "Tell CeleAi how you prefer to talk",
    customInstructionsPlaceholder: "e.g., Keep replies short and direct",
    responseStyleLabel: "Response style",
    styleShort: "Short",
    styleMid: "Balanced",
    styleLong: "Detail",
    memoryTitle: "Memory",
    memorySubtitle: "Remember earlier messages in the conversation",
    sectionMusic: "Music",
    musicLabel: "Music",
    musicSubtitle: "Soft, soothing ambient background music",
    musicVolumeLabel: "Volume",
    toastSaved: "Saved",
    toastInstructionsSaved: "Instructions saved",
    toastCleared: "All chats cleared",
    toastNoChats: "No chats yet",
    settingsFooterNote: "Everything stays right on your device.",
    madeByKrish: "Made by Krish",
    languageOptions: {
      english: { label: "English", native: "English (Default)" },
      hinglish: { label: "Hinglish", native: "Roman Hindi + English" },
      hindi: { label: "Hindi", native: "हिन्दी" },
    },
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
    appName: "CeleAi",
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
    emptyHeadline: "Kuch bhi poochho, khul ke baat karo.",
    emptySubtitle:
      "Dil ki baat, random ideas, study doubts, maths ya images — har mood aur har sawaal ke liye saath.",
    moodCalm: "sun raha hoon…",
    moodSad: "saath hoon, sun raha hoon",
    moodHappy: "khush hoon tere liye",
    moodAngry: "shaant reh, main hoon",
    thinkingLabel: "Soch raha hoon...",
    copyAnswer: "Jawab copy karein",
    copyCode: "Copy",
    copied: "Copied",
    readAloud: "Sunayein",
    stopReading: "Band karein",
    regenerate: "Dobara likhein",
    tryAgain: "Phir try karein",
    latestButton: "Latest",
    inputPlaceholder: "Dil ki baat bol…",
    inputAriaLabel: "CeleAi se apna sawaal poochhein",
    attachImageLabel: "Image upload karein ya photo khinchein",
    removeImageLabel: "Attached image hatayein",
    imageAttachedDefaultPrompt:
      "Please is image ko dhyan se dekhein aur step-by-step solve ya explain karein.",
    imageReadError: "Image process nahi ho payi. Please koi doosri image try karein.",
    micStartLabel: "Bolkar sawaal poochhein",
    micStopLabel: "Recording rokein",
    listeningLabel: "Sun rahe hain...",
    micUnsupportedError:
      "Is browser mein voice input supported nahi hai. Please type karke poochhein.",
    micPermissionError:
      "Microphone permission nahi mili. Voice input ke liye microphone access allow karein.",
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
    settingsBackLabel: "Wapas",
    sectionGeneral: "General",
    themeLabel: "Theme",
    themeAuto: "Auto",
    themeDark: "Dark",
    themeLight: "Light",
    darkMode: "Dark Mode",
    lightMode: "Light Mode",
    languageLabel: "Language",
    fontSizeLabel: "Font size",
    fontSmall: "Chhota",
    fontNormal: "Normal",
    fontLarge: "Bada",
    fontPreviewText: "Abe yaar, aise dikhega tera chat text. Size badal ke dekh le.",
    sectionChat: "Chat",
    chatHistoryLabel: "Chat history",
    chatCountSingle: "chat saved on this device",
    chatCountPlural: "chats saved on this device",
    chatCountZero: "Koi chat nahi hai",
    viewChatsBtn: "Dekho",
    clearAllChatsTitle: "Clear all chats",
    clearAllChatsSubtitle: "Sab history is device se hat jayegi",
    clearBtn: "Clear",
    confirmDeleteTitle: "Pakka delete karu?",
    confirmDeleteSubtitle: "Ye wapas nahi aayega",
    confirmNo: "Nahi",
    confirmYes: "Haan",
    readAloudTitle: "Read aloud",
    readAloudSubtitle: "CeleAi ke jawab bolke sunaye",
    voiceInputTitle: "Voice input",
    voiceInputSubtitle: "Mic se bolke type kare",
    sectionBehavior: "CeleAi behavior",
    customInstructionsTitle: "Custom instructions",
    customInstructionsSubtitle: "CeleAi ko batao tumse kaise baat kare",
    customInstructionsPlaceholder: "Jaise: Mujhse Hinglish mein baat kar, short jawab de",
    responseStyleLabel: "Response style",
    styleShort: "Short",
    styleMid: "Balanced",
    styleLong: "Detail",
    memoryTitle: "Memory",
    memorySubtitle: "CeleAi tumhari baatein yaad rakhega",
    sectionMusic: "Music",
    musicLabel: "Music",
    musicSubtitle: "Soft, dil ko chhoone wali background music",
    musicVolumeLabel: "Volume",
    toastSaved: "Save ho gaya",
    toastInstructionsSaved: "Instructions save ho gayi",
    toastCleared: "Saari chats clear ho gayi",
    toastNoChats: "Abhi koi chat nahi",
    settingsFooterNote: "Sab kuch tere device mein hi rehta hai.",
    madeByKrish: "Made by Krish",
    languageOptions: {
      english: { label: "English", native: "English" },
      hinglish: { label: "Hinglish", native: "Simple Roman Hindi + English" },
      hindi: { label: "Hindi", native: "हिन्दी" },
    },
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
    appName: "CeleAi",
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
    emptyHeadline: "कुछ भी पूछें, खुलकर बात करें।",
    emptySubtitle:
      "दिल की बात, नए विचार, पढ़ाई के सवाल, गणित या छवियाँ — हर मूड और हर सवाल के लिए आपका साथी।",
    moodCalm: "सुन रहा हूँ…",
    moodSad: "साथ हूँ, सुन रहा हूँ",
    moodHappy: "तुम्हारे लिए खुश हूँ",
    moodAngry: "शांत रहो, मैं हूँ",
    thinkingLabel: "सोच रहा हूँ...",
    copyAnswer: "उत्तर कॉपी करें",
    copyCode: "कॉपी",
    copied: "कॉपी हो गया",
    readAloud: "सुनें",
    stopReading: "बंद करें",
    regenerate: "फिर से लिखें",
    tryAgain: "पुनः प्रयास करें",
    latestButton: "नवीनतम",
    inputPlaceholder: "दिल की बात बोलो…",
    inputAriaLabel: "CeleAi से अपना सवाल पूछें",
    attachImageLabel: "छवि अपलोड करें या फ़ोटो लें",
    removeImageLabel: "संलग्न छवि हटाएँ",
    imageAttachedDefaultPrompt:
      "कृपया इस छवि को ध्यान से देखें और चरण-दर-चरण हल या व्याख्या करें।",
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
    settingsBackLabel: "वापस",
    sectionGeneral: "सामान्य",
    themeLabel: "थीम",
    themeAuto: "ऑटो",
    themeDark: "डार्क",
    themeLight: "लाइट",
    darkMode: "डार्क मोड",
    lightMode: "लाइट मोड",
    languageLabel: "भाषा",
    fontSizeLabel: "फ़ॉन्ट आकार",
    fontSmall: "छोटा",
    fontNormal: "सामान्य",
    fontLarge: "बड़ा",
    fontPreviewText: "देखो, तुम्हारी चैट का टेक्स्ट ऐसा दिखेगा। ऊपर से आकार बदलकर देखो।",
    sectionChat: "चैट",
    chatHistoryLabel: "चैट इतिहास",
    chatCountSingle: "चैट इस डिवाइस पर सहेजी गई है",
    chatCountPlural: "चैट इस डिवाइस पर सहेजी गई हैं",
    chatCountZero: "अभी कोई चैट नहीं है",
    viewChatsBtn: "देखें",
    clearAllChatsTitle: "सभी चैट साफ़ करें",
    clearAllChatsSubtitle: "इस डिवाइस से सारा इतिहास हट जाएगा",
    clearBtn: "साफ़ करें",
    confirmDeleteTitle: "पक्का हटाएँ?",
    confirmDeleteSubtitle: "यह वापस नहीं आएगा",
    confirmNo: "नहीं",
    confirmYes: "हाँ",
    readAloudTitle: "बोलकर सुनाएँ",
    readAloudSubtitle: "CeleAi के जवाब अपने आप बोलकर सुनाए",
    voiceInputTitle: "वॉयस इनपुट",
    voiceInputSubtitle: "माइक से बोलकर टाइप करें",
    sectionBehavior: "बातचीत का तरीका",
    customInstructionsTitle: "कस्टम निर्देश",
    customInstructionsSubtitle: "CeleAi को बताएँ कि आपसे कैसे बात करनी है",
    customInstructionsPlaceholder: "जैसे: मुझसे सरल हिन्दी में बात करो, छोटे जवाब दो",
    responseStyleLabel: "जवाब की लंबाई",
    styleShort: "छोटा",
    styleMid: "संतुलित",
    styleLong: "विस्तार",
    memoryTitle: "मेमोरी",
    memorySubtitle: "बातचीत में पुरानी बातें याद रखेगा",
    sectionMusic: "संगीत (Music)",
    musicLabel: "Music",
    musicSubtitle: "सुकून देने वाला हल्का बैकग्राउंड म्यूज़िक",
    musicVolumeLabel: "आवाज़ (Volume)",
    toastSaved: "सेव हो गया",
    toastInstructionsSaved: "निर्देश सेव हो गए",
    toastCleared: "सभी चैट साफ़ हो गईं",
    toastNoChats: "अभी कोई चैट नहीं है",
    settingsFooterNote: "सब कुछ आपके डिवाइस में ही सुरक्षित रहता है।",
    madeByKrish: "Made by Krish",
    languageOptions: {
      english: { label: "English", native: "English" },
      hinglish: { label: "Hinglish", native: "रोमन हिन्दी + अंग्रेज़ी" },
      hindi: { label: "Hindi", native: "हिन्दी" },
    },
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
