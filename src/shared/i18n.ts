export type SupportedLang =
  | 'en'
  | 'fr'
  | 'es'
  | 'bn'
  | 'ru'
  | 'de'
  | 'hi'
  | 'pt'
  | 'ja';

export interface LanguageOption {
  code: SupportedLang;
  label: string;
  nativeName: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', label: 'English', nativeName: 'English' },
  { code: 'fr', label: 'French', nativeName: 'Français' },
  { code: 'es', label: 'Spanish', nativeName: 'Español' },
  { code: 'bn', label: 'Bengali', nativeName: 'বাংলা' },
  { code: 'ru', label: 'Russian', nativeName: 'Русский' },
  { code: 'de', label: 'German', nativeName: 'Deutsch' },
  { code: 'hi', label: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'pt', label: 'Portuguese', nativeName: 'Português' },
  { code: 'ja', label: 'Japanese', nativeName: '日本語' },
];

export interface AppStrings {
  howToPlay: string;
  dareDeck: string;
  soundOn: string;
  soundOff: string;
  musicOn: string;
  musicOff: string;
  leaveTable: string;
  quickSolo: string;
  invite: string;
  linkCopied: string;
  homeKicker: string;
  homeTitle: string;
  homeSubtitle: string;
  chooseGameHeading: string;
  chooseGameSub: string;
  joinWithCodeBtn: string;
  enterGameBtn: string;
  backToGames: string;
  onlineRoom: string;
  passAndPlay: string;
  soloVsBot: string;
  hostNewTable: string;
  joinWithRoomCode: string;
  yourName: string;
  partner1Name: string;
  partner2Name: string;
  roomCodeLabel: string;
  dateNightVibe: string;
  dareDeck18: string;
  longDistanceMode: string;
  longDistanceHint: string;
  customDares: string;
  createOnlineTable: string;
  joinPartnerTable: string;
  startPassAndPlay: string;
  playVsBot: string;
  connecting: string;
  lobbyTitlePrefix: string;
  lobbySubtitle: string;
  copyInviteLink: string;
  inviteLinkCopied: string;
  waitingForPartner: string;
  seatedReady: string;
  reconnecting: string;
  tableSettings: string;
  startMatch: string;
  liveCallLabel: string;
  joinCallLabel: string;
  games: {
    uno: { title: string; subtitle: string; badge: string };
    rps: { title: string; subtitle: string; badge: string };
    chess: { title: string; subtitle: string; badge: string };
    smash_pass: { title: string; subtitle: string; badge: string };
    know_partner: { title: string; subtitle: string; badge: string };
  };
}

const EN: AppStrings = {
  howToPlay: 'How to Play',
  dareDeck: 'Dare Deck',
  soundOn: 'SFX On',
  soundOff: 'SFX Off',
  musicOn: 'Music On',
  musicOff: 'Music Off',
  leaveTable: 'Leave Table',
  quickSolo: 'Quick Solo',
  invite: 'Invite',
  linkCopied: 'Link Copied',
  homeKicker: 'Couple Date-Night Arcade · Live Voice & Dares',
  homeTitle: 'Pick a game, hop on a live call, and play together.',
  homeSubtitle:
    'Five romantic, playful two-player games crafted for couples—complete with live voice calling, cute emojis, voice notes, soft ambient music, and 18+ truths & dares.',
  chooseGameHeading: 'Choose Your Couple Game',
  chooseGameSub: 'Tap any game card to open its dedicated setup page and couple lobby.',
  joinWithCodeBtn: 'Join Room Code',
  enterGameBtn: 'Open Game',
  backToGames: 'All Games',
  onlineRoom: 'Online Room',
  passAndPlay: 'Pass & Play',
  soloVsBot: 'Solo vs. Bot',
  hostNewTable: 'Host New Table',
  joinWithRoomCode: 'Join with Room Code',
  yourName: 'Your Name or Nickname',
  partner1Name: 'Partner 1 Name',
  partner2Name: 'Partner 2 Name',
  roomCodeLabel: '6-Letter Room Code',
  dateNightVibe: 'Date Night Vibe',
  dareDeck18: 'Couple 18+ Truth & Dare Deck',
  longDistanceMode: 'Long-Distance Mode',
  longDistanceHint: 'Adapts physical dares for live calls & voice notes',
  customDares: 'Custom Dares',
  createOnlineTable: 'Create Couple Lobby',
  joinPartnerTable: 'Join Partner’s Lobby',
  startPassAndPlay: 'Start Pass & Play',
  playVsBot: 'Play vs. Mochi Bot',
  connecting: 'Connecting...',
  lobbyTitlePrefix: 'Couple Lounge',
  lobbySubtitle: 'Hop on Live Voice Chat, pick your game vibe, and start when both hearts are ready.',
  copyInviteLink: 'Copy Invite Link',
  inviteLinkCopied: 'Invite Copied',
  waitingForPartner: 'Waiting for your partner...',
  seatedReady: 'Seated & Ready',
  reconnecting: 'Reconnecting...',
  tableSettings: 'Match & Dare Settings',
  startMatch: 'Start Match Together',
  liveCallLabel: 'Live Call',
  joinCallLabel: 'Join Call',
  games: {
    uno: {
      title: 'UNO Truth & Dare',
      subtitle: '80 colorful couple cards with 180 truths & dares between turns.',
      badge: 'Cards · 180 Prompts',
    },
    rps: {
      title: 'Stone Paper Scissor',
      subtitle: 'Animated secret hand clash—the loser takes a cute or dark 18+ dare.',
      badge: 'Duel · Animated Hands',
    },
    chess: {
      title: 'Love Chess 18+',
      subtitle: 'Every captured piece sparks a spicy Truth or Dare from the winner.',
      badge: 'Strategy · Capture = Dare',
    },
    smash_pass: {
      title: 'Smash or Pass',
      subtitle: 'Match on romantic fantasies for chemistry points—or dare on mismatches.',
      badge: '24 Cards · Chemistry',
    },
    know_partner: {
      title: 'Know Your Partner',
      subtitle: 'Test your Couple Sync % with personal questions and missed-guess dares.',
      badge: 'Sync Quiz · 18+ Penalties',
    },
  },
};

export const I18N_STRINGS: Record<SupportedLang, AppStrings> = {
  en: EN,
  fr: {
    ...EN,
    howToPlay: 'Règles',
    dareDeck: 'Gages',
    soundOn: 'Effets Oui',
    soundOff: 'Effets Non',
    musicOn: 'Musique Oui',
    musicOff: 'Musique Non',
    leaveTable: 'Quitter',
    quickSolo: 'Solo Rapide',
    invite: 'Inviter',
    linkCopied: 'Lien Copié',
    homeKicker: 'Jeux en Couple · Appel Vocal & Gages',
    homeTitle: 'Choisissez un jeu, lancez l’appel et jouez à deux.',
    homeSubtitle:
      'Cinq jeux romantiques pour les couples avec appel vocal en direct, emojis, notes vocales, musique douce et défis 18+.',
    chooseGameHeading: 'Choisissez Votre Jeu en Couple',
    chooseGameSub: 'Touchez une carte pour ouvrir sa page dédiée et le salon privé.',
    joinWithCodeBtn: 'Rejoindre un Code',
    enterGameBtn: 'Ouvrir le Jeu',
    backToGames: 'Tous les Jeux',
    onlineRoom: 'Salon en Ligne',
    passAndPlay: 'Même Écran',
    soloVsBot: 'Solo vs Bot',
    hostNewTable: 'Créer un Salon',
    joinWithRoomCode: 'Rejoindre avec Code',
    yourName: 'Votre Prénom',
    partner1Name: 'Partenaire 1',
    partner2Name: 'Partenaire 2',
    roomCodeLabel: 'Code à 6 Lettres',
    dateNightVibe: 'Ambiance Soirée',
    dareDeck18: 'Paquet Action ou Vérité 18+',
    longDistanceMode: 'Mode Distance',
    longDistanceHint: 'Adapte les défis aux appels vidéo et vocaux',
    customDares: 'Gages Perso',
    createOnlineTable: 'Créer le Salon Couple',
    joinPartnerTable: 'Rejoindre Mon Partenaire',
    startPassAndPlay: 'Jouer Ensemble Ici',
    playVsBot: 'Jouer vs Mochi Bot',
    lobbyTitlePrefix: 'Salon Privé',
    lobbySubtitle: 'Parlez en direct avant la partie et réglez l’ambiance.',
    copyInviteLink: 'Copier le Lien',
    inviteLinkCopied: 'Lien Copié',
    waitingForPartner: 'En attente de votre partenaire...',
    seatedReady: 'Prêt à Jouer',
    tableSettings: 'Paramètres du Jeu',
    startMatch: 'Lancer la Partie',
    liveCallLabel: 'Appel Live',
    joinCallLabel: 'Rejoindre',
    games: {
      uno: {
        title: 'UNO Action ou Vérité',
        subtitle: '80 cartes colorées et 180 gages romantiques ou coquins.',
        badge: 'Cartes · 180 Défis',
      },
      rps: {
        title: 'Pierre Feuille Ciseaux',
        subtitle: 'Mains animées—le perdant relève un gage mignon ou intense.',
        badge: 'Duel · Mains Animées',
      },
      chess: {
        title: 'Échecs Amour 18+',
        subtitle: 'Chaque pièce capturée déclenche une Action ou Vérité 18+.',
        badge: 'Échecs · Prise = Gage',
      },
      smash_pass: {
        title: 'Smash ou Pass',
        subtitle: 'Alignez vos envies pour gagner des points ou déclencher un défi.',
        badge: '24 Cartes · Alchimie',
      },
      know_partner: {
        title: 'Connais-tu Ton Partenaire ?',
        subtitle: 'Mesurez votre synchronisation amoureuse et lancez des gages.',
        badge: 'Quiz Couple · Sync %',
      },
    },
  },
  es: {
    ...EN,
    howToPlay: 'Cómo Jugar',
    dareDeck: 'Retos',
    soundOn: 'Sonido Sí',
    soundOff: 'Sonido No',
    musicOn: 'Música Sí',
    musicOff: 'Música No',
    leaveTable: 'Salir',
    quickSolo: 'Solo Rápido',
    invite: 'Invitar',
    linkCopied: 'Enlace Copiado',
    homeKicker: 'Arcade de Parejas · Llamada en Vivo y Retos',
    homeTitle: 'Elige un juego, únete a la llamada y jueguen juntos.',
    homeSubtitle:
      'Cinco juegos románticos para parejas con llamada de voz en vivo, emojis, notas de voz, música suave y retos 18+.',
    chooseGameHeading: 'Elige Tu Juego de Pareja',
    chooseGameSub: 'Toca cualquier juego para abrir su página dedicada y la sala privada.',
    joinWithCodeBtn: 'Unirse con Código',
    enterGameBtn: 'Abrir Juego',
    backToGames: 'Todos los Juegos',
    onlineRoom: 'Sala Online',
    passAndPlay: 'Mismo Móvil',
    soloVsBot: 'Solo vs Bot',
    hostNewTable: 'Crear Sala Nueva',
    joinWithRoomCode: 'Unirse con Código',
    yourName: 'Tu Nombre o Apodo',
    partner1Name: 'Pareja 1',
    partner2Name: 'Pareja 2',
    roomCodeLabel: 'Código de 6 Letras',
    dateNightVibe: 'Ambiente de Cita',
    dareDeck18: 'Mazo Verdad o Reto 18+',
    longDistanceMode: 'Modo a Distancia',
    longDistanceHint: 'Adapta retos para videollamadas y audios',
    customDares: 'Retos Propios',
    createOnlineTable: 'Crear Sala de Pareja',
    joinPartnerTable: 'Entrar a la Sala',
    startPassAndPlay: 'Empezar Juntos',
    playVsBot: 'Jugar vs Mochi Bot',
    lobbyTitlePrefix: 'Sala Privada',
    lobbySubtitle: 'Hablen por llamada en vivo, elijan el tono y comiencen juntos.',
    copyInviteLink: 'Copiar Invitación',
    inviteLinkCopied: 'Copiado',
    waitingForPartner: 'Esperando a tu pareja...',
    seatedReady: 'Listo para Jugar',
    tableSettings: 'Ajustes de Partida',
    startMatch: 'Comenzar Partida',
    liveCallLabel: 'Llamada',
    joinCallLabel: 'Unirse',
    games: {
      uno: {
        title: 'UNO Verdad o Reto',
        subtitle: '80 cartas coloridas con 180 verdades y retos románticos.',
        badge: 'Cartas · 180 Retos',
      },
      rps: {
        title: 'Piedra Papel Tijera',
        subtitle: 'Manos animadas—quien pierde cumple un reto dulce o picante.',
        badge: 'Duelo · Manos Animadas',
      },
      chess: {
        title: 'Ajedrez del Amor 18+',
        subtitle: 'Cada pieza capturada activa una Verdad o Reto 18+.',
        badge: 'Ajedrez · Captura = Reto',
      },
      smash_pass: {
        title: 'Smash o Pass',
        subtitle: 'Descubre fantasías en común o envía un reto al no coincidir.',
        badge: '24 Cartas · Química',
      },
      know_partner: {
        title: '¿Cuánto Conoces a Tu Pareja?',
        subtitle: 'Mide tu sincronía de pareja con preguntas y retos 18+.',
        badge: 'Quiz Pareja · Sync %',
      },
    },
  },
  bn: {
    ...EN,
    howToPlay: 'নিয়মাবলি',
    dareDeck: 'ডেয়ার তালিকা',
    soundOn: 'সাউন্ড চালু',
    soundOff: 'সাউন্ড বন্ধ',
    musicOn: 'মিউজিক চালু',
    musicOff: 'মিউজিক বন্ধ',
    leaveTable: 'টেবিল ছাড়ুন',
    quickSolo: 'দ্রুত সলো',
    invite: 'আমন্ত্রণ',
    linkCopied: 'লিংক কপি হয়েছে',
    homeKicker: 'কাপল ডেট-নাইট গেম · লাইভ কল ও ডেয়ার',
    homeTitle: 'গেম বেছে নিন, লাইভ কলে কথা বলুন আর একসাথে খেলুন।',
    homeSubtitle:
      'কাপলদের জন্য ৫টি রোমান্টিক ও মজার খেলা—সাথে লাইভ ভয়েস কল, কিউট ইমোজি, ভয়েস নোট, সফট মিউজিক এবং ১৮+ ট্রুথ ও ডেয়ার।',
    chooseGameHeading: 'আপনার পছন্দের গেম বেছে নিন',
    chooseGameSub: 'যেকোনো গেম কার্ডে ক্লিক করে সরাসরি গেম পেজ ও কাপল লবিতে যান।',
    joinWithCodeBtn: 'রুম কোড দিয়ে যোগ দিন',
    enterGameBtn: 'গেম খুলুন',
    backToGames: 'সব গেম',
    onlineRoom: 'অনলাইন রুম',
    passAndPlay: 'পাস ও প্লে',
    soloVsBot: 'সলো বনাম বট',
    hostNewTable: 'নতুন টেবিল খুলুন',
    joinWithRoomCode: 'রুম কোড দিয়ে ঢুকুন',
    yourName: 'আপনার নাম বা ডাকনাম',
    partner1Name: 'পার্টনার ১ এর নাম',
    partner2Name: 'পার্টনার ২ এর নাম',
    roomCodeLabel: '৬-অক্ষরের রুম কোড',
    dateNightVibe: 'ডেট নাইট ভাইব',
    dareDeck18: 'কাপল ১৮+ ট্রুথ ও ডেয়ার ডেক',
    longDistanceMode: 'লং-ডিসট্যান্স মোড',
    longDistanceHint: 'ভিডিও কল ও ভয়েস নোটের জন্য উপযোগী ডেয়ার',
    customDares: 'নিজস্ব ডেয়ার',
    createOnlineTable: 'কাপল লবি তৈরি করুন',
    joinPartnerTable: 'পার্টনারের লবিতে যোগ দিন',
    startPassAndPlay: 'পাস ও প্লে শুরু করুন',
    playVsBot: 'মোচি বটের সাথে খেলুন',
    lobbyTitlePrefix: 'কাপল লাউঞ্জ',
    lobbySubtitle: 'খেলা শুরুর আগে লাইভ কলে কথা বলুন, ইমোজি পাঠান এবং মুড ঠিক করুন।',
    copyInviteLink: 'লিংক কপি করুন',
    inviteLinkCopied: 'কপি হয়েছে',
    waitingForPartner: 'আপনার পার্টনারের জন্য অপেক্ষা করা হচ্ছে...',
    seatedReady: 'প্রস্তুত আছেন',
    tableSettings: 'গেম ও ডেয়ার সেটিংস',
    startMatch: 'খেলা শুরু করুন',
    liveCallLabel: 'লাইভ কল',
    joinCallLabel: 'কলে যোগ দিন',
    games: {
      uno: {
        title: 'UNO ট্রুথ ও ডেয়ার',
        subtitle: '৮০টি রঙিন কার্ড ও ১৮০টি মিষ্টি ও রোমান্টিক ট্রুথ-ডেয়ার।',
        badge: 'কার্ড · ১৮০ প্রম্পট',
      },
      rps: {
        title: 'পাথর কাগজ কাঁচি',
        subtitle: 'অ্যানিমেটেড হাতের লড়াই—যে হারবে সে পাবে রোমান্টিক বা ডার্ক ১৮+ ডেয়ার।',
        badge: 'ডুয়েল · অ্যানিমেশন',
      },
      chess: {
        title: 'লাভ চেস ১৮+',
        subtitle: 'প্রতিটি গুটি হারালেই প্রতিপক্ষকে দিতে হবে ১৮+ ট্রুথ বা ডেয়ার।',
        badge: 'দাবা · গুটি কাটলেই ডেয়ার',
      },
      smash_pass: {
        title: 'স্ম্যাশ অর পাস',
        subtitle: 'গোপনে পছন্দ মিলিয়ে নিন—মিললে পয়েন্ট, না মিললে ১৮+ ডেয়ার।',
        badge: '২৪ কার্ড · কেমিস্ট্রি',
      },
      know_partner: {
        title: 'পার্টনারকে কতটা চেনেন?',
        subtitle: 'মজার প্রশ্নে কাপল সিঙ্ক % মাপুন—ভুল উত্তরে থাকছে ১৮+ ডেয়ার!',
        badge: 'কুইজ · সিঙ্ক %',
      },
    },
  },
  ru: {
    ...EN,
    howToPlay: 'Правила',
    dareDeck: 'Задания',
    soundOn: 'Звук Вкл',
    soundOff: 'Звук Выкл',
    musicOn: 'Музыка Вкл',
    musicOff: 'Музыка Выкл',
    leaveTable: 'Выйти',
    quickSolo: 'Быстрая Игра',
    invite: 'Пригласить',
    linkCopied: 'Скопировано',
    homeKicker: 'Игры для Пар · Голосовой Звонок и Фанты',
    homeTitle: 'Выберите игру, включите звонок и играйте вдвоём.',
    homeSubtitle:
      'Пять романтичных игр для пары с живым голосовым звонком, эмодзи, голосовыми сообщениями, мягкой музыкой и заданиями 18+.',
    chooseGameHeading: 'Выберите Игру для Пары',
    chooseGameSub: 'Нажмите на любую карточку, чтобы открыть страницу игры и уютное лобби.',
    joinWithCodeBtn: 'Войти по Коду',
    enterGameBtn: 'Открыть Игру',
    backToGames: 'Все Игры',
    onlineRoom: 'Онлайн Комната',
    passAndPlay: 'На Одном Экране',
    soloVsBot: 'Против Бота',
    hostNewTable: 'Создать Комнату',
    joinWithRoomCode: 'Войти по Коду',
    yourName: 'Ваше Имя',
    partner1Name: 'Партнёр 1',
    partner2Name: 'Партнёр 2',
    roomCodeLabel: '6-Значный Код',
    dateNightVibe: 'Настроение Вечера',
    dareDeck18: 'Колода Правда или Действие 18+',
    longDistanceMode: 'На Расстоянии',
    longDistanceHint: 'Адаптирует задания под звонок и голосовые',
    customDares: 'Свои Задания',
    createOnlineTable: 'Создать Лобби Пары',
    joinPartnerTable: 'Присоединиться',
    startPassAndPlay: 'Начать Вдвоём',
    playVsBot: 'Играть с Мочи Ботом',
    lobbyTitlePrefix: 'Уютное Лобби',
    lobbySubtitle: 'Общайтесь в живом звонке перед матчем и настройте колоду.',
    copyInviteLink: 'Копировать Ссылку',
    inviteLinkCopied: 'Ссылка Скопирована',
    waitingForPartner: 'Ожидаем вашего партнёра...',
    seatedReady: 'Готов к Игре',
    tableSettings: 'Настройки Матча',
    startMatch: 'Начать Игру',
    liveCallLabel: 'Звонок',
    joinCallLabel: 'В Звонок',
    games: {
      uno: {
        title: 'UNO Правда и Действие',
        subtitle: '80 ярких карт и 180 романтичных и смелых заданий.',
        badge: 'Карты · 180 Заданий',
      },
      rps: {
        title: 'Камень Ножницы Бумага',
        subtitle: 'Анимация рук — проигравший выполняет нежное или острое 18+ задание.',
        badge: 'Дуэль · Анимация',
      },
      chess: {
        title: 'Любовные Шахматы 18+',
        subtitle: 'Каждая потерянная фигура запускает Правду или Действие 18+.',
        badge: 'Шахматы · Взятие = Фант',
      },
      smash_pass: {
        title: 'Smash или Pass',
        subtitle: 'Совпадения приносят очки химии, а разногласия — фанты 18+.',
        badge: '24 Карты · Химия',
      },
      know_partner: {
        title: 'Насколько Ты Знаешь Пару?',
        subtitle: 'Проверьте совместимость % и назначайте задания 18+ за промах.',
        badge: 'Викторина · Синхрон %',
      },
    },
  },
  de: {
    ...EN,
    howToPlay: 'Regeln',
    dareDeck: 'Aufgaben',
    soundOn: 'Ton An',
    soundOff: 'Ton Aus',
    musicOn: 'Musik An',
    musicOff: 'Musik Aus',
    leaveTable: 'Verlassen',
    quickSolo: 'Schnell-Solo',
    invite: 'Einladen',
    linkCopied: 'Link Kopiert',
    homeKicker: 'Paar-Spieleabend · Live-Anruf & Pflichten',
    homeTitle: 'Wählt ein Spiel, startet den Live-Call und spielt zu zweit.',
    homeSubtitle:
      'Fünf romantische Zwei-Spieler-Spiele mit Live-Sprachanruf, Emojis, Sprachnachrichten, sanfter Musik und 18+ Wahrheit oder Pflicht.',
    chooseGameHeading: 'Wählt Euer Paar-Spiel',
    chooseGameSub: 'Klickt auf eine Spielbox, um zur eigenen Spielseite und Lobby zu gelangen.',
    joinWithCodeBtn: 'Mit Code Beitreten',
    enterGameBtn: 'Spiel Öffnen',
    backToGames: 'Alle Spiele',
    onlineRoom: 'Online-Raum',
    passAndPlay: 'Ein Gerät',
    soloVsBot: 'Solo vs. Bot',
    hostNewTable: 'Neuen Raum Starten',
    joinWithRoomCode: 'Mit Raumcode Beitreten',
    yourName: 'Dein Name',
    partner1Name: 'Partner 1',
    partner2Name: 'Partner 2',
    roomCodeLabel: '6-Stelliger Code',
    dateNightVibe: 'Date-Night-Stimmung',
    dareDeck18: '18+ Wahrheit oder Pflicht Deck',
    longDistanceMode: 'Fernbeziehungs-Modus',
    longDistanceHint: 'Passt Aufgaben für Video- & Sprachanrufe an',
    customDares: 'Eigene Pflichten',
    createOnlineTable: 'Paar-Lobby Erstellen',
    joinPartnerTable: 'Partner-Lobby Beitreten',
    startPassAndPlay: 'Zusammen Starten',
    playVsBot: 'Gegen Mochi Bot',
    lobbyTitlePrefix: 'Paar-Lounge',
    lobbySubtitle: 'Sprecht per Live-Call, chattet vorab und startet gemeinsam.',
    copyInviteLink: 'Einladung Kopieren',
    inviteLinkCopied: 'Kopiert',
    waitingForPartner: 'Warte auf deinen Partner...',
    seatedReady: 'Bereit am Tisch',
    tableSettings: 'Spiel-Einstellungen',
    startMatch: 'Match Starten',
    liveCallLabel: 'Live-Anruf',
    joinCallLabel: 'Beitreten',
    games: {
      uno: {
        title: 'UNO Wahrheit & Pflicht',
        subtitle: '80 farbenfrohe Karten mit 180 romantischen & frechen Prompts.',
        badge: 'Karten · 180 Prompts',
      },
      rps: {
        title: 'Schere Stein Papier',
        subtitle: 'Animiertes Hand-Duell — der Verlierer bekommt eine 18+ Pflicht.',
        badge: 'Duell · Hand-Animation',
      },
      chess: {
        title: 'Liebesschach 18+',
        subtitle: 'Jede geschlagene Figur löst sofort Wahrheit oder Pflicht 18+ aus.',
        badge: 'Schach · Verlust = Pflicht',
      },
      smash_pass: {
        title: 'Smash oder Pass',
        subtitle: 'Gemeinsame Treffer geben Punkte, Unterschiede starten eine 18+ Pflicht.',
        badge: '24 Karten · Chemie',
      },
      know_partner: {
        title: 'Wie gut kennst du mich?',
        subtitle: 'Messt euren Paar-Sync % mit echten Fragen & 18+ Aufgaben.',
        badge: 'Quiz · Sync %',
      },
    },
  },
  hi: {
    ...EN,
    howToPlay: 'कैसे खेलें',
    dareDeck: 'डेयर कार्ड्स',
    soundOn: 'साउंड ऑन',
    soundOff: 'साउंड ऑफ',
    musicOn: 'म्यूज़िक ऑन',
    musicOff: 'म्यूज़िक ऑफ',
    leaveTable: 'टेबल छोड़ें',
    quickSolo: 'क्विक सोलो',
    invite: 'आमंत्रित करें',
    linkCopied: 'लिंक कॉपी हुआ',
    homeKicker: 'कपल डेट-नाइट गेम्स · लाइव कॉल और डेयर',
    homeTitle: 'अपना गेम चुनें, लाइव कॉल पर जुड़ें और साथ खेलें।',
    homeSubtitle:
      'कपल्स के लिए 5 प्यारे और रोमांटिक गेम्स—लाइव वॉइस कॉल, क्यूट इमोजी, वॉइस नोट्स, सॉफ्ट म्यूज़िक और 18+ ट्रुथ व डेयर के साथ।',
    chooseGameHeading: 'अपना कपल गेम चुनें',
    chooseGameSub: 'किसी भी गेम बॉक्स पर क्लिक करें और सीधे गेम पेज व लॉबी में जाएँ।',
    joinWithCodeBtn: 'कोड से जुड़ें',
    enterGameBtn: 'गेम खोलें',
    backToGames: 'सभी गेम्स',
    onlineRoom: 'ऑनलाइन रूम',
    passAndPlay: 'पास एंड प्ले',
    soloVsBot: 'सोलो बनाम बॉट',
    createOnlineTable: 'कपल लॉबी बनाएँ',
    joinPartnerTable: 'पार्टनर की लॉबी में जुड़ें',
    lobbyTitlePrefix: 'कपल लाउंज',
    startMatch: 'मैच शुरू करें',
    liveCallLabel: 'लाइव कॉल',
    joinCallLabel: 'कॉल से जुड़ें',
  },
  pt: {
    ...EN,
    howToPlay: 'Como Jogar',
    dareDeck: 'Desafios',
    soundOn: 'Som Sim',
    soundOff: 'Som Não',
    musicOn: 'Música Sim',
    musicOff: 'Música Não',
    leaveTable: 'Sair',
    quickSolo: 'Solo Rápido',
    invite: 'Convidar',
    linkCopied: 'Link Copiado',
    homeKicker: 'Jogos de Casal · Chamada ao Vivo e Desafios',
    homeTitle: 'Escolha um jogo, entre na chamada e joguem juntos.',
    homeSubtitle:
      'Cinco jogos românticos para casais com chamada de voz ao vivo, emojis fofos, áudios, música suave e desafios 18+.',
    chooseGameHeading: 'Escolha Seu Jogo de Casal',
    chooseGameSub: 'Clique em qualquer card para abrir a página do jogo e o lobby.',
    joinWithCodeBtn: 'Entrar com Código',
    enterGameBtn: 'Abrir Jogo',
    backToGames: 'Todos os Jogos',
    onlineRoom: 'Sala Online',
    passAndPlay: 'Mesmo Celular',
    soloVsBot: 'Solo vs Bot',
    createOnlineTable: 'Criar Lobby do Casal',
    joinPartnerTable: 'Entrar no Lobby',
    lobbyTitlePrefix: 'Lounge do Casal',
    startMatch: 'Iniciar Partida',
    liveCallLabel: 'Chamada',
    joinCallLabel: 'Entrar na Call',
  },
  ja: {
    ...EN,
    howToPlay: '遊び方',
    dareDeck: '質問と罰ゲーム',
    soundOn: '効果音 ON',
    soundOff: '効果音 OFF',
    musicOn: 'BGM ON',
    musicOff: 'BGM OFF',
    leaveTable: '退出',
    quickSolo: 'ソロ練習',
    invite: '招待',
    linkCopied: 'コピー完了',
    homeKicker: 'カップル向けゲーム · ライブ通話＆ドキドキ質問',
    homeTitle: '好きなゲームを選んで、通話しながらふたりで遊ぼう。',
    homeSubtitle:
      'ライブ音声通話、かわいい絵文字、ボイスメモ、癒やしのソフトBGM、18+の質問＆チャレンジ付きの5つのカップルゲーム。',
    chooseGameHeading: 'ゲームを選ぶ',
    chooseGameSub: 'ゲームボックスをクリックすると専用ページとロビーへ移動します。',
    joinWithCodeBtn: 'コードで参加',
    enterGameBtn: 'ゲームを開く',
    backToGames: 'ゲーム一覧',
    onlineRoom: 'オンライン部屋',
    passAndPlay: '1台で交互に',
    soloVsBot: 'ボット対戦',
    createOnlineTable: 'カップルロビーを作成',
    joinPartnerTable: '部屋に参加する',
    lobbyTitlePrefix: 'カップルラウンジ',
    startMatch: 'ゲーム開始',
    liveCallLabel: 'ライブ通話',
    joinCallLabel: '通話に参加',
  },
};
