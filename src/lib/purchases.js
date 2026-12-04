import { isNativePlatform, getPlatform } from "./platform";

const REVENUECAT_API_KEYS = {
  ios: import.meta.env.VITE_REVENUECAT_IOS_KEY || "",
  android: import.meta.env.VITE_REVENUECAT_ANDROID_KEY || "",
};

let configured = false;

export function isRevenueCatAvailable() {
  if (!isNativePlatform()) return false;
  return !!REVENUECAT_API_KEYS[getPlatform()];
}

export async function initPurchases(appUserId) {
  if (!isRevenueCatAvailable() || configured) return;
  const { Purchases } = await import("@revenuecat/purchases-capacitor");
  await Purchases.configure({ apiKey: REVENUECAT_API_KEYS[getPlatform()], appUserID: appUserId });
  configured = true;
}

export async function getOfferings() {
  if (!configured) return null;
  const { Purchases } = await import("@revenuecat/purchases-capacitor");
  const offerings = await Purchases.getOfferings();
  return offerings.current;
}

export async function purchasePackage(pkg) {
  if (!configured) throw new Error("RevenueCat não configurado.");
  const { Purchases } = await import("@revenuecat/purchases-capacitor");
  const { customerInfo } = await Purchases.purchasePackage({ aPackage: pkg });
  return customerInfo;
}

export async function restorePurchases() {
  if (!configured) return null;
  const { Purchases } = await import("@revenuecat/purchases-capacitor");
  const { customerInfo } = await Purchases.restorePurchases();
  return customerInfo;
}

export async function isPremiumActive() {
  if (!configured) return false;
  const { Purchases } = await import("@revenuecat/purchases-capacitor");
  const { customerInfo } = await Purchases.getCustomerInfo();
  return Object.keys(customerInfo.entitlements.active).length > 0;
}
