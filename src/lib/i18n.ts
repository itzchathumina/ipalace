export type AppLang = "en" | "si";

const DICT: Record<AppLang, Record<string, string>> = {
  en: {
    searchPlaceholder: "Search iPhone 16, MagSafe power bank, GaN charger...",
    trackOrder: "Track Order",
    bag: "Bag",
    signIn: "Sign In",
    allProducts: "All Products",
    shopNow: "Shop Now",
    addToBag: "Add to Bag",
    checkout: "Proceed to Checkout",
    freeDelivery: "Free Islandwide Delivery",
    storePickup: "Store Pickup",
    cod: "Cash on Delivery",
    bankTransfer: "Bank Transfer",
    brandNewSealed: "100% Brand New Sealed",
    trcslApproved: "TRCSL Approved",
    notifyRestock: "Notify Me When Back in Stock",
    cancelOrder: "Cancel Pending Order",
    forgotPassword: "Forgot Password?",
  },
  si: {
    searchPlaceholder: "iPhone 16, Power Bank, Charger, Tempered සොයන්න...",
    trackOrder: "ඇණවුම බලන්න",
    bag: "බෑගය",
    signIn: "පිවිසෙන්න",
    allProducts: "සියලු භාණ්ඩ",
    shopNow: "මිලදී ගන්න",
    addToBag: "බෑගයට දමන්න",
    checkout: "ඇණවුම තහවුරු කරන්න",
    freeDelivery: "නොමිලේ දිවයින පුරා බෙදාහැරීම",
    storePickup: "වෙළඳසැලෙන් ලබාගන්න",
    cod: "ලැබුණු පසු ගෙවන්න (COD)",
    bankTransfer: "බැංකු හුවමාරුව",
    brandNewSealed: "100% අලුත්ම Sealed",
    trcslApproved: "TRCSL අනුමතයි",
    notifyRestock: "නැවත Stock ආ විට දැනුම් දෙන්න",
    cancelOrder: "ඇණවුම අවලංගු කරන්න",
    forgotPassword: "මුරපදය අමතකද?",
  },
};

export function translate(lang: AppLang, key: string): string {
  return DICT[lang]?.[key] ?? DICT.en[key] ?? key;
}
