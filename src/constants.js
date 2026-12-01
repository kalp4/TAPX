export const SHARED_ICLOUD_SHORTCUT_URL =
  'https://www.icloud.com/shortcuts/dbde4b0b294c4fbca2ba72264897c13a';

export const ACCOUNT_TYPES = ['UPI / Wallet', 'Cash', 'Bank', 'Card', 'Savings'];

export const ACCOUNT_COLORS = [
  '#FF5470',
  '#22D38A',
  '#FFB800',
  '#38BDF8',
  '#A78BFA',
  '#FF7A2F',
  '#C8FF2E',
  '#F472B6',
  '#2DD4BF',
  '#818CF8',
  '#FB923C',
  '#34D399'
];

// Keep named alias for shared analytics module compatibility.
export const WALLET_COLORS = ACCOUNT_COLORS;

export const CHART_COLORS = [
  '#FF5470',
  '#22D38A',
  '#FFB800',
  '#38BDF8',
  '#A78BFA',
  '#FF7A2F',
  '#F472B6',
  '#2DD4BF'
];

export const DEFAULT_ACCOUNTS_TEMPLATE = [
  { name: 'UPI', type: 'UPI / Wallet', balance: 0, color: '#38BDF8', icon: '⚡' },
  { name: 'Cash', type: 'Cash', balance: 0, color: '#22D38A', icon: '💵' }
];

export const DEFAULT_CATEGORIES_TEMPLATE = [
  { name: 'Food & Drinks', type: 'expense', icon: '🍔', color: '#FF5470', monthly_budget: null },
  { name: 'Groceries', type: 'expense', icon: '🛒', color: '#22D38A', monthly_budget: null },
  { name: 'Transport', type: 'expense', icon: '⛽', color: '#FFB800', monthly_budget: null },
  { name: 'Shopping', type: 'expense', icon: '🛍️', color: '#A78BFA', monthly_budget: null },
  { name: 'Entertainment', type: 'expense', icon: '🎬', color: '#F472B6', monthly_budget: null },
  { name: 'Bills & Recharge', type: 'expense', icon: '⚡', color: '#38BDF8', monthly_budget: null },
  { name: 'Health & Fitness', type: 'expense', icon: '💊', color: '#FF7A2F', monthly_budget: null },
  { name: 'Income & Allowance', type: 'income', icon: '💰', color: '#22D38A', monthly_budget: null }
];

export const NAV_TABS = [
  { id: 'pad', label: 'Keypad' },
  { id: 'wallets', label: 'Accounts' },
  { id: 'analytics', label: 'Insights' },
  { id: 'settings', label: 'Settings' }
];

export const CACHE_KEY = 'tapx_local_cache_v4';
export const THEME_KEY = 'tapx_theme_pref';
export const SOUND_KEY = 'tapx_sound_pref';
export const PRIVACY_KEY = 'tapx_privacy_pref';
export const SEEDED_KEY_PREFIX = 'tapx_seeded_user_';
export const SAVED_ACCOUNTS_KEY = 'tapx_saved_accounts_v1';
export const OFFLINE_QUEUE_KEY = 'tapx_offline_queue_v1';

export const ICON_GROUPS = ['All', 'Money', 'Food', 'Travel', 'Shop', 'Fun', 'Health', 'Life'];

export const ICON_CATALOG = [
  // Finance & Banking
  { icon: '💳', group: 'Money', tags: 'card credit debit bank visa mastercard' },
  { icon: '💵', group: 'Money', tags: 'cash dollar bill notes paper money' },
  { icon: '🏦', group: 'Money', tags: 'bank account savings vault' },
  { icon: '⚡', group: 'Money', tags: 'upi instant lightning fast zap electricity' },
  { icon: '🪙', group: 'Money', tags: 'coin change gold token crypto' },
  { icon: '📱', group: 'Money', tags: 'phone mobile wallet gpay phonepe paytm fampay' },
  { icon: '💎', group: 'Money', tags: 'diamond wealth luxury investment gem' },
  { icon: '💰', group: 'Money', tags: 'money bag salary income allowance bonus' },
  { icon: '👛', group: 'Money', tags: 'purse wallet pouch pocket' },
  { icon: '🏧', group: 'Money', tags: 'atm withdraw deposit cash machine' },
  { icon: '💸', group: 'Money', tags: 'flying money expense spend transfer' },
  { icon: '📈', group: 'Money', tags: 'stocks chart invest trading mutual fund' },
  { icon: '📊', group: 'Money', tags: 'analytics portfolio budget graph' },
  { icon: '🧾', group: 'Money', tags: 'receipt bill invoice tax' },
  { icon: '🐖', group: 'Money', tags: 'piggy bank save savings' },
  { icon: '🧧', group: 'Money', tags: 'gift envelope shagun bonus' },
  { icon: '💹', group: 'Money', tags: 'forex currency market profit' },
  { icon: '🔐', group: 'Money', tags: 'safe lock emergency fund fd' },
  { icon: '🪪', group: 'Money', tags: 'id card membership pan aadhar' },
  { icon: '🤝', group: 'Money', tags: 'split lend borrow deal' },

  // Food & Dining
  { icon: '🍔', group: 'Food', tags: 'burger fast food dining restaurant snack' },
  { icon: '🍕', group: 'Food', tags: 'pizza slice cheese party' },
  { icon: '☕', group: 'Food', tags: 'coffee tea cafe chai latte starbucks' },
  { icon: '🛒', group: 'Food', tags: 'groceries supermarket cart blinkit zepto instamart' },
  { icon: '🍟', group: 'Food', tags: 'fries snacks mcdonalds' },
  { icon: '🌮', group: 'Food', tags: 'taco mexican street food' },
  { icon: '🍜', group: 'Food', tags: 'noodles ramen maggi bowl chinese' },
  { icon: '🍱', group: 'Food', tags: 'bento lunch tiffin meal mess' },
  { icon: '🍛', group: 'Food', tags: 'curry rice thali indian dinner' },
  { icon: '🥗', group: 'Food', tags: 'salad healthy diet bowl' },
  { icon: '🥪', group: 'Food', tags: 'sandwich sub breakfast' },
  { icon: '🥐', group: 'Food', tags: 'croissant bakery puff bread' },
  { icon: '🍦', group: 'Food', tags: 'ice cream dessert sweet' },
  { icon: '🍩', group: 'Food', tags: 'donut pastry sweet cake' },
  { icon: '🎂', group: 'Food', tags: 'cake birthday bakery celebration' },
  { icon: '🍫', group: 'Food', tags: 'chocolate candy sweet' },
  { icon: '🧋', group: 'Food', tags: 'boba bubble tea cold coffee shake' },
  { icon: '🥤', group: 'Food', tags: 'soda juice soft drink cola' },
  { icon: '🍺', group: 'Food', tags: 'beer drinks pub bar' },
  { icon: '🍷', group: 'Food', tags: 'wine dine party club' },
  { icon: '🍎', group: 'Food', tags: 'fruits apple vegetables fresh' },
  { icon: '🥛', group: 'Food', tags: 'milk dairy morning' },
  { icon: '🍗', group: 'Food', tags: 'chicken meat protein dinner' },
  { icon: '🍳', group: 'Food', tags: 'eggs breakfast cooking' },

  // Transport & Travel
  { icon: '⛽', group: 'Travel', tags: 'fuel petrol diesel gas station' },
  { icon: '🚕', group: 'Travel', tags: 'cab taxi uber ola auto' },
  { icon: '🛺', group: 'Travel', tags: 'rickshaw auto rapido local' },
  { icon: '🚗', group: 'Travel', tags: 'car drive parking toll' },
  { icon: '🛵', group: 'Travel', tags: 'scooter bike two wheeler activa' },
  { icon: '🏍️', group: 'Travel', tags: 'motorcycle bike ride' },
  { icon: '🚌', group: 'Travel', tags: 'bus brts transit ticket' },
  { icon: '🚇', group: 'Travel', tags: 'metro train subway commute' },
  { icon: '🚆', group: 'Travel', tags: 'train railway irctc ticket' },
  { icon: '✈️', group: 'Travel', tags: 'flight airplane airport trip vacation' },
  { icon: '🏨', group: 'Travel', tags: 'hotel stay resort airbnb booking' },
  { icon: '🏖️', group: 'Travel', tags: 'beach holiday vacation trip' },
  { icon: '⛰️', group: 'Travel', tags: 'mountains trek camping trip' },
  { icon: '🧳', group: 'Travel', tags: 'luggage tour travel bag' },
  { icon: '🚲', group: 'Travel', tags: 'bicycle cycle ride' },
  { icon: '🅿️', group: 'Travel', tags: 'parking toll fastag' },
  { icon: '🛠️', group: 'Travel', tags: 'repair service mechanic garage' },
  { icon: '🗺️', group: 'Travel', tags: 'map tour guide explore' },

  // Retail & Personal Care
  { icon: '🛍️', group: 'Shop', tags: 'shopping bags mall retail amazon flipkart' },
  { icon: '👕', group: 'Shop', tags: 'clothes shirt fashion apparel' },
  { icon: '👟', group: 'Shop', tags: 'shoes sneakers footwear kicks' },
  { icon: '🧥', group: 'Shop', tags: 'jacket hoodie winter wear' },
  { icon: '🕶️', group: 'Shop', tags: 'sunglasses accessories style' },
  { icon: '⌚', group: 'Shop', tags: 'watch smartgadget luxury' },
  { icon: '🎒', group: 'Shop', tags: 'backpack bag college gear' },
  { icon: '💄', group: 'Shop', tags: 'cosmetics skincare beauty grooming' },
  { icon: '💈', group: 'Shop', tags: 'haircut barber salon grooming' },
  { icon: '🎁', group: 'Shop', tags: 'gift present birthday surprise' },
  { icon: '📦', group: 'Shop', tags: 'package parcel delivery courier' },
  { icon: '🏷️', group: 'Shop', tags: 'sale discount deal offer' },
  { icon: '💍', group: 'Shop', tags: 'jewelry ring gold silver' },
  { icon: '🧴', group: 'Shop', tags: 'personal care toiletries lotion' },

  // Media & Recreation
  { icon: '🎬', group: 'Fun', tags: 'movies cinema theatre pvr netflix' },
  { icon: '🎮', group: 'Fun', tags: 'gaming playstation steam xbox valorant' },
  { icon: '🎧', group: 'Fun', tags: 'music spotify apple music audio concert' },
  { icon: '🎟️', group: 'Fun', tags: 'tickets event show bookmyshow standup' },
  { icon: '🍿', group: 'Fun', tags: 'popcorn theatre snacks movie' },
  { icon: '🎲', group: 'Fun', tags: 'board games party hangout club' },
  { icon: '🎳', group: 'Fun', tags: 'bowling arcade turf outing' },
  { icon: '🎸', group: 'Fun', tags: 'instrument guitar music gig' },
  { icon: '🎨', group: 'Fun', tags: 'art craft hobby painting design' },
  { icon: '📷', group: 'Fun', tags: 'camera photography lens film' },
  { icon: '🎉', group: 'Fun', tags: 'party celebration festival club' },
  { icon: '🕹️', group: 'Fun', tags: 'arcade retro game' },
  { icon: '📺', group: 'Fun', tags: 'tv streaming ott youtube premium' },
  { icon: '🎪', group: 'Fun', tags: 'festival fair carnival event' },

  // Health & Sports
  { icon: '💊', group: 'Health', tags: 'medicine pharmacy doctor pills medical' },
  { icon: '🏋️', group: 'Health', tags: 'gym workout fitness weights protein' },
  { icon: '🏥', group: 'Health', tags: 'hospital clinic checkup dentist' },
  { icon: '🩺', group: 'Health', tags: 'doctor consultation health lab' },
  { icon: '🏏', group: 'Health', tags: 'cricket turf box sports match' },
  { icon: '⚽', group: 'Health', tags: 'football soccer turf sports' },
  { icon: '🏸', group: 'Health', tags: 'badminton court racket pickleball' },
  { icon: '🏊', group: 'Health', tags: 'swimming pool club sport' },
  { icon: '🧘', group: 'Health', tags: 'yoga meditation wellness spa' },
  { icon: '🦷', group: 'Health', tags: 'dentist dental care' },
  { icon: '👓', group: 'Health', tags: 'glasses optical lens eye' },
  { icon: '🩹', group: 'Health', tags: 'first aid bandage pharmacy' },

  // Utilities, Education & Home
  { icon: '📚', group: 'Life', tags: 'books education study college school tuition' },
  { icon: '💻', group: 'Life', tags: 'laptop macbook computer coding software' },
  { icon: '🏠', group: 'Life', tags: 'home rent house hostel pg room' },
  { icon: '🌐', group: 'Life', tags: 'internet wifi broadband data recharge' },
  { icon: '💡', group: 'Life', tags: 'electricity utility power bill light' },
  { icon: '🔋', group: 'Life', tags: 'recharge battery powerbank' },
  { icon: '☁️', group: 'Life', tags: 'cloud storage icloud google one subscription' },
  { icon: '🤖', group: 'Life', tags: 'ai chatgpt claude cursor api subscription' },
  { icon: '🎓', group: 'Life', tags: 'college exam fee university coaching' },
  { icon: '✏️', group: 'Life', tags: 'stationery pen notebook printout' },
  { icon: '🐾', group: 'Life', tags: 'pet dog cat food vet' },
  { icon: '🪴', group: 'Life', tags: 'plants garden home decor' },
  { icon: '🧺', group: 'Life', tags: 'laundry cleaning wash dryclean' },
  { icon: '🛋️', group: 'Life', tags: 'furniture room decor appliance' },
  { icon: '🔑', group: 'Life', tags: 'key deposit rent lock' },
  { icon: '❤️', group: 'Life', tags: 'charity donate family love' },
  { icon: '⭐', group: 'Life', tags: 'star favorite special misc' },
  { icon: '🔥', group: 'Life', tags: 'fire hot streak urgent' }
];

export function getContrastInkColor(hex, isDark = true) {
  const clean = String(hex || '').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return isDark ? '#0E0F13' : '#111318';
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const toLinear = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.179 ? (isDark ? '#0E0F13' : '#111318') : '#F7F8FA';
}

export function getThemeTokens(isDark) {
  if (isDark) {
    return {
      isDark: true,
      bg: 'bg-[#0E0F13] text-[#F7F8FA]',
      appFrame: 'sm:border-x sm:border-[#262A36] sm:shadow-[0_12px_48px_rgba(0,0,0,0.65)]',
      surfaceHalo: 'surface-halo-dark',
      dockScrim: 'dock-scrim-dark',
      sheetBg: 'bg-[#171920] border-2 border-[#32384A] text-[#F7F8FA] shadow-[0_8px_0_#07080B]',
      sheetHandle: 'bg-[#8B93A7]/45',
      heroCard:
        'bg-[#171920] surface-sheen-dark border-2 border-[#32384A] shadow-[inset_0_1px_0_rgba(247,248,250,0.06),0_5px_0_#07080B]',
      heroCardIncome:
        'bg-[#171920] surface-sheen-dark border-2 border-[#22D38A]/65 shadow-[inset_0_1px_0_rgba(34,211,138,0.16),0_5px_0_#07080B]',
      heroCardTransfer:
        'bg-[#171920] surface-sheen-dark border-2 border-[#FFB800]/65 shadow-[inset_0_1px_0_rgba(255,184,0,0.16),0_5px_0_#07080B]',
      heroCardWarning:
        'bg-[#171920] surface-sheen-dark border-2 border-[#FF5470]/80 shadow-[inset_0_1px_0_rgba(255,84,112,0.18),0_5px_0_#07080B]',
      accountCardHero: 'account-sheen border-2 border-[#07080B] shadow-[0_4px_0_#07080B]',
      card: 'bg-[#171920] border border-[#262A36] shadow-[inset_0_1px_0_rgba(247,248,250,0.04),0_2px_0_#07080B]',
      cardElevated:
        'bg-[#20242F] border-[1.5px] border-[#32384A] shadow-[inset_0_1px_0_rgba(247,248,250,0.06),0_3px_0_#07080B] active:shadow-[0_1px_0_#07080B]',
      cardSubtle: 'bg-[#12141A] border border-[#232734]',
      well: 'bg-[#12141A] border border-[#232734]',
      listRow: 'bg-[#171920] border border-[#262A36] hover:bg-[#20242F]',
      notePill: 'bg-[#12141A] border border-[#232734] focus-within:border-[#C8FF2E]/65',
      input:
        'bg-[#12141A] border-[1.5px] border-[#232734] focus-within:border-[#C8FF2E]/70 focus:border-[#C8FF2E]/70 text-[#F7F8FA] placeholder-[#8B93A7] shadow-[inset_0_2px_0_rgba(0,0,0,0.4)]',
      pillIdle:
        'bg-[#171920] border border-[#262A36] text-[#A8B0C2] shadow-[inset_0_1px_0_rgba(247,248,250,0.04),0_2px_0_#07080B] active:shadow-none hover:border-[#32384A] hover:text-[#F7F8FA]',
      pillActive:
        'bg-[#C8FF2E] border-2 border-[#07080B] text-[#0E0F13] font-bold shadow-[inset_0_1.5px_0_rgba(255,255,255,0.5),0_3px_0_#07080B] active:shadow-[0_1px_0_#07080B]',
      pillSelectedBorder:
        'border-2 border-[#07080B] shadow-[inset_0_1.5px_0_rgba(255,255,255,0.35),0_3px_0_#07080B] active:shadow-[0_1px_0_#07080B]',
      chipSoft:
        'bg-[#20242F] border border-[#32384A] text-[#F7F8FA] shadow-[0_2px_0_#07080B] active:shadow-none hover:border-[#C8FF2E]/45',
      numpadKey:
        'bg-[#171920] border-[1.5px] border-[#07080B] text-[#F7F8FA] shadow-[inset_0_1px_0_rgba(247,248,250,0.08),0_3px_0_#07080B] active:shadow-[0_1px_0_#07080B] hover:bg-[#20242F]',
      numpadKeySpecial:
        'bg-[#20242F] border-[1.5px] border-[#07080B] text-[#C8FF2E] shadow-[inset_0_1px_0_rgba(200,255,46,0.12),0_3px_0_#07080B] active:shadow-[0_1px_0_#07080B] hover:bg-[#272C3A]',
      numpadKeyDelete:
        'bg-[#20242F] border-[1.5px] border-[#07080B] text-[#A8B0C2] shadow-[inset_0_1px_0_rgba(247,248,250,0.06),0_3px_0_#07080B] active:shadow-[0_1px_0_#07080B] hover:bg-[#FF5470]/16 hover:text-[#FF5470] hover:border-[#FF5470]/60 active:bg-[#FF5470]/22 active:text-[#FF5470]',
      ctaIdle:
        'bg-[#171920] text-[#8B93A7] border-2 border-[#262A36] shadow-[inset_0_1px_0_rgba(247,248,250,0.04),0_3px_0_#07080B] active:shadow-[0_1px_0_#07080B]',
      segmentedBg:
        'bg-[#12141A] border border-[#232734] shadow-[inset_0_2px_0_rgba(0,0,0,0.45)]',
      segmentedThumb:
        'bg-[#C8FF2E] border-[1.5px] border-[#07080B] shadow-[inset_0_1.5px_0_rgba(255,255,255,0.5),0_2px_0_#07080B]',
      segmentedTextActive: 'text-[#0E0F13] font-extrabold',
      outline: 'border-[#07080B]',
      badgeBorder: 'border-[#07080B]',
      iconBadge: 'border border-[#07080B] shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_2px_0_#07080B]',
      trackBg: 'bg-[#12141A] border border-[#232734]',
      dashBorder: 'border-[#32384A]',
      toastBg: 'bg-[#C8FF2E] text-[#0E0F13] border-2 border-[#07080B] shadow-[0_4px_0_#07080B]',
      toastUndoBtn: 'bg-[#0E0F13] text-[#C8FF2E] border border-[#07080B]',
      dangerBtn:
        'bg-[#FF5470] text-[#0E0F13] border-2 border-[#07080B] shadow-[0_3px_0_#07080B] active:shadow-[0_1px_0_#07080B]',
      dangerSoftBtn: 'bg-[#FF5470]/15 text-[#FF5470] border border-[#FF5470]/40',
      warningBanner: 'bg-[#FF5470]/15 border border-[#FF5470]/45 text-[#FF5470]',
      textPrimary: 'text-[#F7F8FA]',
      textAccent: 'text-[#C8FF2E]',
      textSecondary: 'text-[#A8B0C2]',
      textMuted: 'text-[#8B93A7]',
      incomeText: 'text-[#22D38A]',
      expenseText: 'text-[#FF5470]',
      transferText: 'text-[#FFB800]',
      infoText: 'text-[#38BDF8]',
      expenseHoverText: 'hover:text-[#FF5470]',
      incomeBadge: 'bg-[#22D38A] text-[#0E0F13]',
      incomeSoft: 'bg-[#22D38A]/18 text-[#22D38A]',
      expenseBadge: 'bg-[#FF5470] text-[#0E0F13]',
      expenseSoft: 'bg-[#FF5470]/18 text-[#FF5470]',
      transferBadge: 'bg-[#FFB800] text-[#0E0F13]',
      transferSoft: 'bg-[#FFB800]/18 text-[#FFB800]',
      infoBadge: 'bg-[#38BDF8] text-[#0E0F13]',
      infoSoft: 'bg-[#38BDF8]/18 text-[#38BDF8]',
      accentBadge: 'bg-[#C8FF2E] text-[#0E0F13]',
      incomeBar: 'bg-[#22D38A]',
      expenseBar: 'bg-[#FF5470]',
      transferBar: 'bg-[#FFB800]',
      infoBar: 'bg-[#38BDF8]',
      swatchRing: 'ring-[#C8FF2E] ring-offset-[#171920]',
      incomeHex: '#22D38A',
      expenseHex: '#FF5470',
      transferHex: '#FFB800',
      infoHex: '#38BDF8',
      accentHex: '#C8FF2E',
      inkHex: '#0E0F13',
      outlineHex: '#07080B',
      surfaceHex: '#171920',
      elevatedHex: '#20242F',
      wellHex: '#12141A',
      canvasHex: '#0E0F13',
      dockBar: 'nav-dock-dark',
      dockLens: 'nav-lens-dark',
      dockTextActive: 'text-[#0E0F13]',
      dockTextIdle: 'text-[#A8B0C2]',
      primaryBtnExpense:
        'bg-[#C8FF2E] text-[#0E0F13] border-2 border-[#07080B] shadow-[inset_0_1.5px_0_rgba(255,255,255,0.55),0_4px_0_#07080B] active:shadow-[0_2px_0_#07080B]',
      primaryBtnIncome:
        'bg-[#22D38A] text-[#0E0F13] border-2 border-[#07080B] shadow-[inset_0_1.5px_0_rgba(255,255,255,0.45),0_4px_0_#07080B] active:shadow-[0_2px_0_#07080B]',
      primaryBtnTransfer:
        'bg-[#FFB800] text-[#0E0F13] border-2 border-[#07080B] shadow-[inset_0_1.5px_0_rgba(255,255,255,0.5),0_4px_0_#07080B] active:shadow-[0_2px_0_#07080B]',
      divider: 'border-[#262A36]',
      stickyHeader: 'bg-[#0E0F13]'
    };
  }

  return {
    isDark: false,
    bg: 'bg-[#F3F5F8] text-[#111318]',
    appFrame: 'sm:border-x sm:border-[#111318]/12 sm:shadow-[0_12px_48px_rgba(17,19,24,0.1)]',
    surfaceHalo: 'surface-halo-light',
    dockScrim: 'dock-scrim-light',
    sheetBg: 'bg-[#FFFFFF] border-2 border-[#111318] text-[#111318] shadow-[0_8px_0_rgba(17,19,24,0.18)]',
    sheetHandle: 'bg-[#111318]/25',
    heroCard:
      'bg-[#FFFFFF] surface-sheen-light border-2 border-[#111318] shadow-[inset_0_1.5px_0_#ffffff,0_5px_0_#111318]',
    heroCardIncome:
      'bg-[#FFFFFF] surface-sheen-light border-2 border-[#10B981] shadow-[inset_0_1.5px_0_#ffffff,0_5px_0_#059669]',
    heroCardTransfer:
      'bg-[#FFFFFF] surface-sheen-light border-2 border-[#F59E0B] shadow-[inset_0_1.5px_0_#ffffff,0_5px_0_#D97706]',
    heroCardWarning:
      'bg-[#FFFFFF] surface-sheen-light border-2 border-[#F43F5E] shadow-[inset_0_1.5px_0_#ffffff,0_5px_0_#E11D48]',
    accountCardHero: 'account-sheen border-2 border-[#111318] shadow-[0_4px_0_#111318]',
    card: 'bg-[#FFFFFF] border border-[#111318]/14 shadow-[inset_0_1px_0_#ffffff,0_2px_0_rgba(17,19,24,0.08)]',
    cardElevated:
      'bg-[#FFFFFF] border-[1.5px] border-[#111318]/35 shadow-[0_3px_0_rgba(17,19,24,0.14)] active:shadow-[0_1px_0_rgba(17,19,24,0.14)]',
    cardSubtle: 'bg-[#E8ECF2] border border-[#111318]/10',
    well: 'bg-[#E8ECF2] border border-[#111318]/10',
    listRow: 'bg-[#FFFFFF] border border-[#111318]/14 hover:bg-[#F9FAFC]',
    notePill: 'bg-[#E8ECF2] border border-[#111318]/14 focus-within:border-[#111318]/60',
    input:
      'bg-[#FFFFFF] border-[1.5px] border-[#111318]/22 focus-within:border-[#111318] focus:border-[#111318] text-[#111318] placeholder-[#5B6375]',
    pillIdle:
      'bg-[#FFFFFF] border border-[#111318]/16 text-[#111318] shadow-[inset_0_1px_0_#ffffff,0_2px_0_rgba(17,19,24,0.09)] active:shadow-none hover:border-[#111318]/35',
    pillActive:
      'bg-[#111318] border-2 border-[#111318] text-[#C8FF2E] font-bold shadow-[0_3px_0_rgba(17,19,24,0.28)] active:shadow-[0_1px_0_rgba(17,19,24,0.28)]',
    pillSelectedBorder:
      'border-2 border-[#111318] shadow-[0_3px_0_#111318] active:shadow-[0_1px_0_#111318]',
    chipSoft:
      'bg-[#FFFFFF] border border-[#111318]/16 text-[#111318] shadow-[0_2px_0_rgba(17,19,24,0.09)] active:shadow-none hover:border-[#111318]/35',
    numpadKey:
      'bg-[#FFFFFF] border-[1.5px] border-[#111318]/85 text-[#111318] shadow-[inset_0_1.5px_0_#ffffff,0_3px_0_#111318] active:shadow-[0_1px_0_#111318] hover:bg-[#F9FAFC]',
    numpadKeySpecial:
      'bg-[#E8ECF2] border-[1.5px] border-[#111318]/85 text-[#111318] shadow-[inset_0_1.5px_0_rgba(255,255,255,0.7),0_3px_0_#111318] active:shadow-[0_1px_0_#111318] hover:bg-[#DFE5EE]',
    numpadKeyDelete:
      'bg-[#E8ECF2] border-[1.5px] border-[#111318]/85 text-[#4B5263] shadow-[inset_0_1.5px_0_rgba(255,255,255,0.7),0_3px_0_#111318] active:shadow-[0_1px_0_#111318] hover:bg-[#F43F5E]/15 hover:text-[#E11D48] hover:border-[#F43F5E] active:bg-[#F43F5E]/22 active:text-[#E11D48]',
    ctaIdle:
      'bg-[#E8ECF2] text-[#5B6375] border-2 border-[#111318]/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_3px_0_rgba(17,19,24,0.14)] active:shadow-[0_1px_0_rgba(17,19,24,0.14)]',
    segmentedBg:
      'bg-[#E8ECF2] border border-[#111318]/14 shadow-[inset_0_1px_2px_rgba(17,19,24,0.08)]',
    segmentedThumb: 'bg-[#111318] border-[1.5px] border-[#111318] shadow-[0_2px_0_rgba(17,19,24,0.22)]',
    segmentedTextActive: 'text-[#C8FF2E] font-extrabold',
    outline: 'border-[#111318]',
    badgeBorder: 'border-[#111318]',
    iconBadge: 'border border-[#111318]/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_2px_0_rgba(17,19,24,0.18)]',
    trackBg: 'bg-[#E8ECF2] border border-[#111318]/12',
    dashBorder: 'border-[#111318]/28',
    toastBg: 'bg-[#111318] text-[#C8FF2E] border-2 border-[#111318] shadow-[0_4px_0_rgba(17,19,24,0.28)]',
    toastUndoBtn: 'bg-[#C8FF2E] text-[#111318] border border-[#111318]',
    dangerBtn:
      'bg-[#F43F5E] text-[#111318] border-2 border-[#111318] shadow-[0_3px_0_#111318] active:shadow-[0_1px_0_#111318]',
    dangerSoftBtn: 'bg-[#F43F5E]/14 text-[#E11D48] border border-[#F43F5E]/40',
    warningBanner: 'bg-[#F43F5E]/14 border border-[#F43F5E]/45 text-[#E11D48]',
    textPrimary: 'text-[#111318]',
    textAccent: 'text-[#111318]',
    textSecondary: 'text-[#4B5263]',
    textMuted: 'text-[#5B6375]',
    incomeText: 'text-[#059669]',
    expenseText: 'text-[#E11D48]',
    transferText: 'text-[#D97706]',
    infoText: 'text-[#0284C7]',
    expenseHoverText: 'hover:text-[#E11D48]',
    incomeBadge: 'bg-[#10B981] text-[#111318]',
    incomeSoft: 'bg-[#10B981]/15 text-[#059669]',
    expenseBadge: 'bg-[#F43F5E] text-[#111318]',
    expenseSoft: 'bg-[#F43F5E]/14 text-[#E11D48]',
    transferBadge: 'bg-[#F59E0B] text-[#111318]',
    transferSoft: 'bg-[#F59E0B]/18 text-[#B45309]',
    infoBadge: 'bg-[#0EA5E9] text-[#111318]',
    infoSoft: 'bg-[#0EA5E9]/15 text-[#0369A1]',
    accentBadge: 'bg-[#C8FF2E] text-[#111318]',
    incomeBar: 'bg-[#10B981]',
    expenseBar: 'bg-[#F43F5E]',
    transferBar: 'bg-[#F59E0B]',
    infoBar: 'bg-[#0EA5E9]',
    swatchRing: 'ring-[#111318] ring-offset-white',
    incomeHex: '#10B981',
    expenseHex: '#F43F5E',
    transferHex: '#F59E0B',
    infoHex: '#0EA5E9',
    accentHex: '#C8FF2E',
    inkHex: '#111318',
    outlineHex: '#111318',
    surfaceHex: '#FFFFFF',
    elevatedHex: '#FFFFFF',
    wellHex: '#E8ECF2',
    canvasHex: '#F3F5F8',
    dockBar: 'nav-dock-light',
    dockLens: 'nav-lens-light',
    dockTextActive: 'text-[#C8FF2E]',
    dockTextIdle: 'text-[#4B5263]',
    primaryBtnExpense:
      'bg-[#111318] text-[#C8FF2E] border-2 border-[#111318] shadow-[inset_0_1.5px_0_rgba(255,255,255,0.16),0_4px_0_rgba(17,19,24,0.28)] active:shadow-[0_2px_0_rgba(17,19,24,0.28)]',
    primaryBtnIncome:
      'bg-[#10B981] text-[#111318] border-2 border-[#111318] shadow-[inset_0_1.5px_0_rgba(255,255,255,0.45),0_4px_0_#111318] active:shadow-[0_2px_0_#111318]',
    primaryBtnTransfer:
      'bg-[#F59E0B] text-[#111318] border-2 border-[#111318] shadow-[inset_0_1.5px_0_rgba(255,255,255,0.5),0_4px_0_#111318] active:shadow-[0_2px_0_#111318]',
    divider: 'border-[#111318]/14',
    stickyHeader: 'bg-[#F3F5F8]'
  };
}
