export const CATEGORY_RULES = [
  { category: "Local Travel",             keywords: ["Uber", "Taxi", "Cab", "Metro", "Train", "RedTaxi", "Ola", "Monorail"] },
  { category: "International Air Travel", keywords: ["Emirates", "Cathay Pacific"] },
  { category: "Domestic Air Travel",      keywords: ["Indigo", "Air India", "United", "Delta", "Southwest", "American"] },
  { category: "Food",                     keywords: ["Burger King", "Pizza", "Restaurant", "Starbucks", "Subway"] },
  { category: "Accommodation",            keywords: ["MakeMyTrip", "Hilton", "Holiday Inn", "Hotel"] },
  { category: "Subscription",             keywords: ["Figma"] },
];

const norm = (s) => String(s).replace(/\s+/g, "").toLowerCase();

export function classifyByKeyword(parsed) {
  if (!parsed?.ok || !parsed.vendor) return null;
  const vendorNorm = norm(parsed.vendor);
  for (const rule of CATEGORY_RULES) {
    for (const kw of rule.keywords) {
      if (vendorNorm === norm(kw)) {
        return { category: rule.category, matchedKeyword: kw };
      }
    }
  }
  return null;
}
