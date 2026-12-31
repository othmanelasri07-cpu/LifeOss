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
  seeAll: string;
  today: string;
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
  tasksCount: (n: number) => string;
  upNextReminders: string;
  noRemindersToday: string;

  // Finance
  financeTitle: string;
  remainingThisMonth: string;
  budgetSpentPct: (pct: number, budget: string) => string;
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
  firebaseNotConfigured: string;
  authResetSent: string;
  authErrorGeneric: string;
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
  seeAll: 'See All',
  today: 'Today',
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
  tasksCount: (n: number) => `${n} ${n === 1 ? 'tâche' : 'tâches'}`,
  upNextReminders: 'Upcoming reminders',
  noRemindersToday: 'Everything is up to date!',

  // Finance
  financeTitle: 'Finances',
  remainingThisMonth: 'RESTANT CE MOIS-CI',
  budgetSpentPct: (pct: number, budget: string) =>
    `${pct}% du budget de ${budget} dépensé`,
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
  authSubtitle: (streak: number) =>
    streak === 0
      ? "Commence ta première série aujourd'hui"
      : `Synchronisez votre budget, vos rappels et votre série de ${streak} jours sur tous vos appareils.`,
  signInTab: 'Connexion',
  signUpTab: 'Inscription',
  fullNameLabel: 'Nom complet',
  fullNamePlaceholder: 'Votre nom',
  emailLabel: 'E-mail',
  emailPlaceholder: 'vous@exemple.com',
  passwordLabel: 'Mot de passe',
  forgotPassword: 'Mot de passe oublié ?',
  orDivider: 'OU',
  continueAsGuestFooter: 'Continuer en invité — données enregistrées localement',
  firebaseNotConfigured:
    "Clés Firebase manquantes. Copiez .env.example vers .env.local et ajoutez votre configuration Web Firebase pour activer l'authentification et Firestore.",
  authResetSent: 'E-mail de réinitialisation envoyé !',
  authErrorGeneric: 'Échec de connexion. Vérifiez vos informations.',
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
};