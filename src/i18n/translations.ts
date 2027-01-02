export interface Translations {
  // Common / Nav
  brand: string;
  sync: string;
  synced: string;
  xpUnit: string;
  navToday: string;
  navFinance: string;
  navPlans: string;
  navHabits: string;
  navFriends: string;

  // Accessibility labels
  a11yPrimaryNav: string;
  a11ySidebarNav: string;
  a11yQuickAdd: string;
  a11yStreak: string;
  a11yXp: string;
  a11ySelectMonth: string;
  a11yHideBalances: string;
  a11yShowBalances: string;
  a11yTogglePassword: string;
  a11yDeleteTransaction: string;
  a11ySocialTools: string;
  guestLabel: string;

  // Social / Friends
  socialCommunity: string;
  socialFriends: string;
  socialConnectSubtitle: string;
  socialSignInPrompt: string;
  socialSignIn: string;
  socialYourUsername: string;
  socialUsernameHelp: string;
  socialUsernameLabel: string;
  socialSave: string;
  socialSaving: string;
  socialLettersOnly: string;
  socialFindPeople: string;
  socialSearchPlaceholder: string;
  socialSearchMinHint: string;
  socialSearching: string;
  socialNoResults: string;
  socialSearchPrompt: string;
  socialOnline: string;
  socialOffline: string;
  socialStreak: (days: number) => string;
  socialLastActive: (time: string) => string;
  socialRequests: string;
  socialRemove: string;
  socialAlreadyFriends: string;
  socialMessage: string;
  chatEmpty: string;
  chatPlaceholder: string;
  chatSend: string;
  chatRetention: string;
  chatToday: string;
  chatYesterday: string;
  chatSeen: string;
  chatSent: string;
  chatEdit: string;
  chatEdited: string;
  chatDeleteMe: string;
  chatDeleteAll: string;
  chatEditing: string;
  chatActions: string;
  socialConfirmTitle: string;
  socialConfirmSendBody: (username: string) => string;
  socialConfirmAcceptBody: (username: string) => string;
  socialConfirmMismatch: string;
  socialConfirmContinue: string;
  socialEmptyFriendsTitle: string;
  socialEmptyFriendsBody: string;
  socialIncoming: string;
  socialOutgoing: string;
  socialWantsConnect: string;
  socialAccept: string;
  socialDecline: string;
  socialNoIncoming: string;
  socialNoOutgoing: string;
  socialCancel: string;
  socialRemoveTitle: string;
  socialRemoveBody: string;
  socialKeepFriend: string;
  socialRemoving: string;
  socialUsernameSaved: string;
  socialRequestSent: string;
  socialRequestAccepted: string;
  socialRequestDeclined: string;
  socialFriendRemoved: string;
  socialActionError: string;
  socialSearchError: string;
  socialAdd: string;
  socialUsernameAria: string;
  socialSearchAria: string;
  socialClearSearchAria: string;
  socialLoading: string;
  seeAll: string;
  today: string;
  guestModeLabel: string;
  yesterday: string;
  daysShort: string[]; // Mon..Sun 1-letter
  weekdaysShort: string[]; // Mon..Sun 3-letter
  dayUnit: string;
  daysUnit: string;
  done: string;
  tap: string;
  checkIn: string;
  cancel: string;
  save: string;
  delete: string;
  close: string;

  // Today Dashboard
  greetingMorning: string;
  greetingAfternoon: string;
  greetingEvening: string;
  currencyName: string;
  amountLabel: string;
  emptyStateTitle: string;
  emptyStateDescription: string;
  emptyStateCTA: string;
  settings: string;
  darkMode: string;
  lightMode: string;
  privacyPolicy: string;
  terms: string;
  help: string;
  feedback: string;
  logout: string;
  login: string;
  register: string;

  // Onboarding
  onboardingTitle: string;
  onboardingSubtitle: string;
  onboardingStep1Title: string;
  onboardingStep1Description: string;
  onboardingStep1CTA: string;
  onboardingStep2Title: string;
  onboardingStep2Description: string;
  onboardingStep2CTA: string;
  onboardingStep3Title: string;
  onboardingStep3Description: string;
  onboardingStep3CTA: string;
  onboardingCompleted: string;

  // Today Dashboard
  balance: string;
  budget: string;
  spending: string;
  income: string;
  expenses: string;
  addTransaction: string;
  noTransactions: string;
  addGoal: string;
  goals: string;
  habit: string;
  habits: string;
  addHabit: string;
  noHabits: string;
  streak: string;
  streakDays: (n: number) => string;
  streakFreezeCount: (n: number) => string;
  tasksCount: (n: number) => string;
  upNextReminders: string;
  noRemindersToday: string;

  // Finance
  financeTitle: string;
  remainingThisMonth: string;
  budgetSpentPct: (pct: number, budget: string) => string;
  monthProfit: string; monthLoss: string; incomeSpentPct: (pct: number, income: string) => string;
  savingsGoals: string;
  activeCount: (n: number) => string;
  topUp: string;
  topUpModalTitle: string;
  goalToppedUpToast: (amt: number) => string;
  txAddedToast: string;
  taskAddedToast: string;
  habitAddedToast: string;
  taskDeletedToast: string;
  txDeletedToast: string;
  habitDeletedToast: string;
  remainingBudget: string;
  budgetLimit: string;

  // Add Transaction
  newTransaction: string;
  amount: string;
  category: string;
  date: string;
  typeIncome: string;
  typeExpense: string;
  selectCategory: string;
  noCategory: string;

  // Goals
  goalName: string;
  targetAmount: string;
  currentAmount: string;
  deadline: string;
  daysRemaining: string;
  topUpGoal: string;
  topUpAmount: string;
  goalCompleted: string;

  // Habits
  habitName: string;
  targetCount: string;
  currentCount: string;
  resetHabit: string;

  // Profile
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  saveProfile: string;
  deleteAccount: string;

  // Auth
  authSubtitle: (streak: number) => string;
  signInTab: string;
  signUpTab: string;
  fullNameLabel: string;
  fullNamePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  passwordLabel: string;
  forgotPassword: string;
  orDivider: string;
  continueAsGuestFooter: string;
  skipForNow: string;
  firebaseNotConfigured: string;
  authResetSent: string;
  authErrorGeneric: string;
  authInvalidEmail: string;
  authPasswordTooShort: string;
  authNameRequired: string;
  authInvalidCredentials: string;
  authEmailInUse: string;
  authWeakPassword: string;
  authNetworkError: string;
  signedInToast: string;
  migratedToast: string;

  // Notifications
  notificationTitle: string;
  notificationDescription: string;
  enableNotifications: string;
  notNow: string;

  // Permission Management
  permissionManagementSection: string;
  reminderManagementSection: string;
  cookieConsentSection: string;
  cookieConsentDescription: string;
  acceptAll: string;
  rejectOptional: string;

  // Cookie categories
  essential: string;
  functional: string;
  analytics: string;
  marketing: string;

  // Streak
  zeroDayStreak: string;

  // Modals
  quickHabitCheckIn: string;
  allHabitsLink: string;
  recentSpending: string;
  noTransactionsYet: string;

  // Reset
  resetConfirmBtn: string;
  csvExportedToast: string;
  dataResetToast: string;

  // Arabic
  arabicTitle: string;
  arabicDescription: string;

  // Screen labels restored for the current app UI
  accountSection: string; activeStreak: string; appUpdatesSection: string;
  appearanceLabel: string; bestStreakBadge: (n: number) => string;
  budgetLeft: string; catBills: string; catFood: string; catHealth: string;
  catIncome: string; catOther: string; catShopping: string; catTransport: string;
  checkBtn: string; continueWithGoogle: string; createAccountTitle: string;
  createNewHabit: string; currencyLabel: string; dailyReminderLabel: string;
  dailyReminderTime: string; darkTheme: string; dataSection: string;
  defaultCurrency: string; dueToday: string; exportCsv: string;
  filterAll: string; filterBills: string; filterDone: string; filterHigh: string;
  filterToday: string; generalSection: string;
  guestLocalHint: string; guestMode: string; guestSignInSub: string;
  habitsCompletedWeek: (n: number) => string; habitsTitle: string;
  inlineAddPlaceholder: string; keepSafeSub: string; keepSafeTitle: string;
  languageLabel: string; lightTheme: string; mergeBtn: string;
  mergePromptBody: string; mergePromptTitle: string; noRemindersFound: string;
  noTasksMatch: string; noTasksYet: string; noTasksForDay: string; notifications: string; notificationsEnabled: string;
  notificationsEnabledToast: string; notificationsHabitsSection: string;
  notificationsPermissionDenied: string; ofTodayDone: string;
  periodAfternoon: string; periodEvening: string; periodMorning: string;
  periodRecurringBills: string; plansTitle: string; preferencesSection: string;
  priorityHigh: string; priorityLow: string; priorityMedium: string;
  privacyNote: string; profileTitle: string; pushNotifications: string;
  qaAmountOptionalPlaceholder: string; qaCategoryLabel: string; qaColorLabel: string;
  qaExpense: string; qaHabitTab: string; qaHabitTitlePlaceholder: string;
  qaIconLabel: string; qaIncome: string; qaNotePlaceholder: string;
  qaPriorityLabel: string; qaRecurringLabel: string; qaSaveHabit: string;
  qaSaveTask: string; qaSaveTransaction: string; qaTaskTab: string;
  qaTaskTitlePlaceholder: string; qaTransactionTab: string; recurringMonthly: string;
  reminders: string; remindersFound: string; resetConfirmBody: string;
  resetConfirmTitle: string; resetLocalData: string; savedLabel: string;
  searchPlaceholder: string; settingsTitle: string; signInBtn: string;
  signInWithEmail: string; signOut: string; signedInAs: string;
  signedInCloudSub: string; signedInCloudTitle: string; skipMergeBtn: string;
  soundHaptics: string; streakFreezeAlerts: string; syncBannerSub: string;
  syncWithGoogle: string; tagBill: string; tagPersonal: string; tagPlan: string;
  tagWork: string; tasksCompletedSuffix: string; timeFormatLabel: string;
  totalXp: string; upToDate: string; upToDateToast: string; versionLatest: string;
  updateAvailable: string; updateAvailableBody: string; updateChecking: string; updateCheckFailed: string;
  updateCheckNoBuild: string;
  pwWeak: string; pwMedium: string; pwStrong: string; pwRuleLength: string; pwRuleUpper: string; pwRuleNumber: string; pwRuleSymbol: string; pwNeeds: string; authSignInIncomplete: string; authPopupBlocked: string; socialUsernameFirst: string; updateCheckOffline: string; updateCheckFailedReason: (reason: string) => string;
  blocked: string; noBlocked: string; unblock: string; socialLoadError: string;
  appSettingsSection: string; socialSettingsSection: string; socialSettingsLockedTitle: string; socialSettingsLockedBody: string;
  weeklyXpMomentum: string; welcomeBack: string;

}

export const TRANSLATIONS: Translations = {
  // Common / Nav
  brand: 'LifeOS',
  sync: 'Sync',
  synced: 'Synced',
  xpUnit: 'XP',
  navToday: 'Today',
  navFinance: 'Finance',
  navPlans: 'Plans',
  navHabits: 'Habits',
  navFriends: 'Friends',
  a11yPrimaryNav: 'Primary navigation',
  a11ySidebarNav: 'Sidebar navigation',
  a11yQuickAdd: 'Quick Add',
  a11yStreak: 'Streak',
  a11yXp: 'XP',
  a11ySelectMonth: 'Select month',
  a11yHideBalances: 'Hide balances',
  a11yShowBalances: 'Show balances',
  a11yTogglePassword: 'Toggle password',
  a11yDeleteTransaction: 'Delete transaction',
  a11ySocialTools: 'Social tools',
  guestLabel: 'Guest',
  socialCommunity: 'LifeOS community',
  socialFriends: 'Friends',
  socialConnectSubtitle: 'Connect using a public username. Your email and private LifeOS data stay private.',
  socialSignInPrompt: 'Sign in to create a username, find friends, and manage requests.',
  socialSignIn: 'Sign in',
  socialYourUsername: 'Your public username',
  socialUsernameHelp: 'This is how friends find you.',
  socialUsernameLabel: 'USERNAME · 3–20 CHARACTERS',
  socialSave: 'Save',
  socialSaving: 'Saving…',
  socialLettersOnly: 'Use 3–20 letters, numbers or underscores.',
  socialFindPeople: 'Find people',
  socialSearchPlaceholder: 'Search by username…',
  socialSearchMinHint: 'Enter at least 3 characters to search public usernames.',
  socialSearching: 'Searching…',
  socialNoResults: 'No matching users found. Check the username and try again.',
  socialSearchPrompt: 'Search for someone by their public username.',
  socialOnline: 'Online',
  socialOffline: 'Offline',
  socialStreak: (days: number) => days + ' day streak',
  socialLastActive: (time: string) => 'Last active ' + time,
  socialRequests: 'Requests',
  socialRemove: 'Remove',
  chatRetention: 'Messages are deleted after 3 days.',
  chatToday: 'Today',
  chatYesterday: 'Yesterday',
  chatSeen: 'Seen',
  chatSent: 'Sent',
  chatEdit: 'Edit',
  chatEdited: 'edited',
  chatDeleteMe: 'Delete for me',
  chatDeleteAll: 'Delete for everyone',
  chatEditing: 'Editing message',
  chatActions: 'Message actions',
  socialConfirmTitle: 'Type the username to confirm',
  socialConfirmSendBody: (username: string) => `Type ${username} exactly, character for character, to send this request.`,
  socialConfirmAcceptBody: (username: string) => `Type ${username} exactly, character for character, to accept this friend.`,
  socialConfirmMismatch: 'That does not match the username. Nothing was added.',
  socialConfirmContinue: 'Confirm',
  socialAlreadyFriends: 'Already friends',
  socialMessage: 'Message',
  chatEmpty: 'No messages yet. Say hello!',
  chatPlaceholder: 'Write a message…',
  chatSend: 'Send',
  socialEmptyFriendsTitle: 'Your friends will appear here',
  socialEmptyFriendsBody: 'Search for a username above to connect.',
  socialIncoming: 'Incoming requests',
  socialOutgoing: 'Sent requests',
  socialWantsConnect: 'Wants to connect',
  socialAccept: 'Accept',
  socialDecline: 'Decline',
  socialNoIncoming: 'No incoming requests.',
  socialNoOutgoing: 'No sent requests.',
  socialCancel: 'Cancel',
  socialRemoveTitle: 'Remove friend?',
  socialRemoveBody: 'Remove this person from your friends list?',
  socialKeepFriend: 'Keep friend',
  socialRemoving: 'Removing…',
  socialUsernameSaved: 'Username saved!',
  socialRequestSent: 'Friend request sent.',
  socialRequestAccepted: 'Friend request accepted.',
  socialRequestDeclined: 'Request declined.',
  socialFriendRemoved: 'Friend removed.',
  socialActionError: 'Could not complete this action. Please try again.',
  socialSearchError: 'Search failed. Please try again.',
  socialAdd: 'Add',
  socialUsernameAria: 'Username',
  socialSearchAria: 'Search username',
  socialClearSearchAria: 'Clear search',
  socialLoading: 'Loading social data',
  seeAll: 'See all',
  today: 'Today',
  guestModeLabel: 'Guest Mode',
  yesterday: 'Yesterday',
  daysShort: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
  weekdaysShort: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  dayUnit: 'day',
  daysUnit: 'days',
  done: 'Done',
  tap: 'Tap',
  checkIn: 'Check In',
  cancel: 'Cancel',
  save: 'Save',
  delete: 'Delete',
  close: 'Close',

  // Today Dashboard
  greetingMorning: 'Good morning!',
  greetingAfternoon: 'Good afternoon!',
  greetingEvening: 'Good evening!',
  currencyName: 'MAD',
  amountLabel: 'Amount',
  emptyStateTitle: 'No data yet',
  emptyStateDescription: 'Start by adding your first transaction or goal',
  emptyStateCTA: 'Get Started',
  settings: 'Settings',
  darkMode: 'Dark mode',
  lightMode: 'Light mode',
  privacyPolicy: 'Privacy policy',
  terms: 'Terms',
  help: 'Help',
  feedback: 'Feedback',
  logout: 'Logout',
  login: 'Login',
  register: 'Register',

  // Onboarding
  onboardingTitle: 'Welcome to LifeOS',
  onboardingSubtitle: 'Organize your finances, build good habits, and track your streak',
  onboardingStep1Title: 'Connect your bank',
  onboardingStep1Description: 'Link your bank account to automatically track transactions',
  onboardingStep1CTA: 'Connect',
  onboardingStep2Title: 'Set your budget',
  onboardingStep2Description: 'Set a monthly budget to track your spending',
  onboardingStep2CTA: 'Set Budget',
  onboardingStep3Title: 'Build your streak',
  onboardingStep3Description: 'Complete daily check-ins to start your first streak',
  onboardingStep3CTA: 'Start Streak',
  onboardingCompleted: 'Onboarding completed',

  // Today Dashboard
  balance: 'Balance',
  budget: 'Budget',
  spending: 'Spending',
  income: 'Revenus',
  expenses: 'Dépenses',
  addTransaction: '+ Ajouter une transaction',
  noTransactions: 'No transactions yet',
  addGoal: 'Nouvel objectif',
  goals: 'Goals',
  habit: 'Habit',
  habits: 'Habits',
  addHabit: 'Add Habit',
  noHabits: 'No habits yet',
  streak: 'Série',
  streakDays: (n: number) =>
    n === 0
      ? "Commence ta première série aujourd'hui"
      : `${n} ${n === 1 ? 'jour' : 'jours'}`,
  streakFreezeCount: (n: number) => `Protection de série · ${n}`,
  tasksCount: (n: number) => `${n} ${n === 1 ? 'tâche' : 'tâches'}`,
  upNextReminders: 'Up Next Reminders',
  noRemindersToday: 'Everything is up to date!',

  // Finance
  financeTitle: 'Finances',
  remainingThisMonth: 'RESTANT CE MOIS-CI',
  budgetSpentPct: (pct: number, budget: string) =>
    `${pct}% du budget de ${budget} dépensé`,
  monthProfit: 'BÉNÉFICE CE MOIS-CI',
  monthLoss: 'PERTE CE MOIS-CI',
  incomeSpentPct: (pct: number, income: string) => `${pct}% du revenu de ${income} dépensé`,
  savingsGoals: "Objectifs d'épargne",
  activeCount: (n: number) => `${n} actifs`,
  topUp: '+ Alimenter',
  topUpModalTitle: "Alimenter l'objectif",
  goalToppedUpToast: (amt: number) => `+${amt} épargnés !`,
  txAddedToast: 'Transaction ajoutée (+10 XP)',
  taskAddedToast: 'Rappel ajouté (+5 XP)',
  habitAddedToast: 'Habitude créée (+10 XP)',
  taskDeletedToast: 'Tâche supprimée',
  txDeletedToast: 'Transaction supprimée',
  habitDeletedToast: 'Habitude supprimée',
  remainingBudget: 'Restant',
  budgetLimit: 'Limite de budget',

  // Add Transaction
  newTransaction: 'Nouvelle transaction',
  amount: 'Montant',
  category: 'Catégorie',
  date: 'Date',
  typeIncome: 'Recette',
  typeExpense: 'Dépense',
  selectCategory: 'Sélectionner une catégorie',
  noCategory: 'Sans catégorie',

  // Goals
  goalName: "Nom de l'objectif",
  targetAmount: 'Montant cible',
  currentAmount: 'Montant actuel',
  deadline: 'Date butoir',
  daysRemaining: 'Jours restants',
  topUpGoal: "Alimenter l'objectif",
  topUpAmount: 'Montant à ajouter',
  goalCompleted: 'Objectif atteint',

  // Habits
  habitName: "Nom de l'habitude",
  targetCount: 'Nombre cible',
  currentCount: 'Nombre actuel',
  resetHabit: "Réinitialiser l'habitude",

  // Profile
  fullName: 'Nom complet',
  email: 'E-mail',
  password: 'Mot de passe',
  confirmPassword: 'Confirmer le mot de passe',
  saveProfile: 'Enregistrer le profil',
  deleteAccount: 'Supprimer le compte',

  // Auth
  authSubtitle: (_streak: number) => 'Sync your budget, reminders, and 12-day streak across all devices',
  signInTab: 'Connexion',
  signUpTab: 'Inscription',
  fullNameLabel: 'Nom complet',
  fullNamePlaceholder: 'Votre nom',
  emailLabel: 'E-mail',
  emailPlaceholder: 'vous@exemple.com',
  passwordLabel: 'Mot de passe',
  forgotPassword: 'Mot de passe oublié ?',
  orDivider: 'OU',
  continueAsGuestFooter: 'All data stays on your device',
  firebaseNotConfigured:
    "Clés Firebase manquantes. Copiez .env.example vers .env.local et ajoutez votre configuration Web Firebase pour activer l'authentification et Firestore.",
  authResetSent: 'E-mail de réinitialisation envoyé !',
  authErrorGeneric: 'Échec de connexion. Vérifiez vos informations.',
  authInvalidEmail: 'Saisissez une adresse e-mail valide.',
  authPasswordTooShort: 'Le mot de passe doit contenir au moins 6 caractères.',
  authNameRequired: 'Saisissez votre nom.',
  authInvalidCredentials: 'Adresse e-mail ou mot de passe incorrect.',
  authEmailInUse: 'Un compte existe déjà avec cette adresse e-mail.',
  authWeakPassword: 'Choisissez un mot de passe plus sûr.',
  authNetworkError: 'Erreur réseau. Vérifiez votre connexion puis réessayez.',
  signedInToast: 'Connecté et synchronisé !',
  migratedToast: 'Données invité synchronisées !',

  // Notifications
  notificationTitle: 'Notifications',
  notificationDescription:
    'Autorisez les notifications pour recevoir des rappels de série et de budget',
  enableNotifications: 'Autoriser',
  notNow: 'Plus tard',

  // Permission Management
  permissionManagementSection: 'Autorisations',
  reminderManagementSection: 'Gestion des rappels',
  cookieConsentSection: 'Préférences de cookies',
  cookieConsentDescription:
    'Gérez vos préférences de confidentialité et de cookies.',
  acceptAll: 'Tout accepter',
  rejectOptional: 'Refuser les optionnels',

  // Cookie categories
  essential: 'Essentiels',
  functional: 'Fonctionnels',
  analytics: 'Analytiques',
  marketing: 'Marketing',

  // Streak
  zeroDayStreak: "Commence ta première série aujourd'hui",

  // Modals
  quickHabitCheckIn: 'Vérifier vos habitudes',
  allHabitsLink: 'Toutes',
  recentSpending: 'Dépenses récentes',
  noTransactionsYet: 'Aucune transaction',

  // Reset
  resetConfirmBtn: 'Réinitialiser',
  csvExportedToast: 'CSV exporté !',
  dataResetToast: 'Données locales réinitialisées.',

  // Arabic
  arabicTitle: 'الحياة المالية',
  arabicDescription:
    'Organisez vos finances, construisez de bonnes habitudes et suivez votre série',

  accountSection: 'Account',
  activeStreak: 'Active streak',
  appUpdatesSection: 'App updates',
  appearanceLabel: 'Appearance',
  bestStreakBadge: (n: number) => `Best streak: ${n} days`,
  budgetLeft: 'Budget left',
  catBills: 'Bills',
  catFood: 'Food',
  catHealth: 'Health',
  catIncome: 'Income',
  catOther: 'Other',
  catShopping: 'Shopping',
  catTransport: 'Transport',
  checkBtn: 'Check',
  continueWithGoogle: 'Continue with Google',
  createAccountTitle: 'Create your account',
  createNewHabit: 'Create new habit',
  currencyLabel: 'Currency',
  dailyReminderLabel: 'Daily reminder',
  dailyReminderTime: 'Daily reminder time',
  darkTheme: 'Dark',
  dataSection: 'Data',
  defaultCurrency: 'Default currency',
  dueToday: 'Due today',
  exportCsv: 'Export Data (CSV)',
  filterAll: 'All',
  filterBills: 'Bills',
  filterDone: 'Completed',
  filterHigh: 'High Priority',
  filterToday: 'Today',
  generalSection: 'General',
  guestLocalHint: 'Guest data is stored on this device.',
  guestMode: 'Continue as guest',
  skipForNow: 'Skip for now',
  guestSignInSub: 'Sign in to sync your data',
  habitsCompletedWeek: (n: number) => `${n} habits completed this week`,
  habitsTitle: 'Habits',
  inlineAddPlaceholder: 'Add a task or reminder...',
  keepSafeSub: 'Sign in to keep your progress synced across devices.',
  keepSafeTitle: 'Keep your LifeOS safe!',
  languageLabel: 'Language',
  lightTheme: 'Light',
  mergeBtn: 'Merge data',
  mergePromptBody: 'Add your guest data to your account?',
  mergePromptTitle: 'Sync your guest progress',
  noRemindersFound: 'No reminders found',
  noTasksMatch: 'No tasks match these filters',
  noTasksYet: 'No tasks yet — add your first task or reminder.',
  noTasksForDay: 'No tasks scheduled for this day.',
  notifications: 'Notifications',
  notificationsEnabled: 'Notifications enabled',
  notificationsEnabledToast: 'Notifications enabled',
  notificationsHabitsSection: 'Notifications and habits',
  notificationsPermissionDenied: 'Notifications are blocked in your browser settings.',
  ofTodayDone: 'of today completed',
  periodAfternoon: 'Afternoon',
  periodEvening: 'Evening',
  periodMorning: 'Morning',
  periodRecurringBills: 'Recurring bills',
  plansTitle: 'Plans',
  preferencesSection: 'Preferences',
  priorityHigh: 'High',
  priorityLow: 'Low',
  priorityMedium: 'Medium',
  privacyNote: 'Your data stays associated with your account.',
  profileTitle: 'Profile',
  pushNotifications: 'Push notifications',
  qaAmountOptionalPlaceholder: 'Amount (optional)',
  qaCategoryLabel: 'Category',
  qaColorLabel: 'Color',
  qaExpense: 'Expense',
  qaHabitTab: 'Add Habit',
  qaHabitTitlePlaceholder: 'Habit name',
  qaIconLabel: 'Icon',
  qaIncome: 'Income',
  qaNotePlaceholder: 'Add a note (optional)',
  qaPriorityLabel: 'Priority',
  qaRecurringLabel: 'Repeat',
  qaSaveHabit: 'Save habit',
  qaSaveTask: 'Save task',
  qaSaveTransaction: 'Save transaction',
  qaTaskTab: 'Add Reminder / Task',
  qaTaskTitlePlaceholder: 'Task title',
  qaTransactionTab: 'Add Expense / Income',
  recurringMonthly: 'Monthly',
  reminders: 'Reminders',
  remindersFound: 'Reminders found',
  resetConfirmBody: 'This will remove locally stored app data from this device.',
  resetConfirmTitle: 'Reset local data?',
  resetLocalData: 'Reset local data',
  savedLabel: 'saved',
  searchPlaceholder: 'Search tasks...',
  settingsTitle: 'Settings',
  signInBtn: 'Sign in',
  signInWithEmail: 'Sign in with email',
  signOut: 'Sign out',
  signedInAs: 'Signed in as',
  signedInCloudSub: 'Your progress is synced to the cloud.',
  signedInCloudTitle: 'Connected account',
  skipMergeBtn: 'Not now',
  soundHaptics: 'Sounds and haptics',
  streakFreezeAlerts: 'Streak freeze alerts',
  syncBannerSub: 'Sign in to sync your progress.',
  syncWithGoogle: 'Sync with Google',
  tagBill: 'Bill',
  tagPersonal: 'Personal',
  tagPlan: 'Plan',
  tagWork: 'Work',
  tasksCompletedSuffix: 'tasks completed',
  timeFormatLabel: 'Time format',
  totalXp: 'Total XP',
  upToDate: 'Up to date',
  upToDateToast: 'Your app is up to date.',
  versionLatest: 'Last',
  updateAvailable: 'Update ready',
  updateAvailableBody: 'A newer build is live. Check to load it.',
  updateChecking: 'Checking for updates…',
  updateCheckNoBuild: 'the page did not name its build',
  pwWeak: 'Faible', pwMedium: 'Moyen', pwStrong: 'Fort',
  pwRuleLength: '8 caractères ou plus', pwRuleUpper: 'une majuscule', pwRuleNumber: 'un chiffre', pwRuleSymbol: 'un symbole',
  pwNeeds: 'Ajoutez : ',
  socialUsernameFirst: 'Choisissez d’abord votre nom d’utilisateur, puis invitez.',
  authSignInIncomplete: 'La connexion n’a pas abouti. Réessayez.', authPopupBlocked: 'La fenêtre de connexion a été bloquée. Autorisez les pop-ups puis réessayez.',
  updateCheckOffline: 'the request failed',
  updateCheckFailedReason: (reason) => `Could not check for updates (${reason}).`,
  updateCheckFailed: 'Could not check for updates.',
  blocked: 'Blocked users',
  noBlocked: 'No blocked users.',
  unblock: 'Unblock',
  socialLoadError: 'Could not load your blocked users.',
  appSettingsSection: 'App settings',
  socialSettingsSection: 'Social settings',
  socialSettingsLockedTitle: 'Sign in to open social settings',
  socialSettingsLockedBody: 'Your username, avatar, privacy and social notifications belong to your LifeOS account.',
  weeklyXpMomentum: 'Weekly XP momentum',
  welcomeBack: 'Welcome back!',

};