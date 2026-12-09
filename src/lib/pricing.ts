const PRICING_URL =
  "https://script.google.com/macros/s/AKfycbz99eR5GUnp9OslA4WboWQOZsJm_oywU3xq7C1kF5X9ZKp3OOeoH1w2D3LvsR7CPCMD/exec";

// Legacy tour ID aliases so SEO slug updates never break live Google Sheet pricing lookups
const TOUR_ID_ALIASES: Record<string, string[]> = {
  "cali-hummingbird-cloud-forest-tour": ["km18-cloud-forest-tour", "hummingbirds"],
};

function applyPricingAliases(data: Record<string, any>): Record<string, any> {
  const normalized = { ...data };
  for (const [canonicalId, legacyIds] of Object.entries(TOUR_ID_ALIASES)) {
    if (!normalized[canonicalId]) {
      for (const legacyId of legacyIds) {
        if (normalized[legacyId]) {
          normalized[canonicalId] = normalized[legacyId];
          break;
        }
      }
    } else {
      for (const legacyId of legacyIds) {
        if (!normalized[legacyId]) {
          normalized[legacyId] = normalized[canonicalId];
        }
      }
    }
  }
  return normalized;
}

// Cache en memoria
let pricingCache: Record<string, any> | null = null;

export async function getPricing() {
  // Si ya cargó una vez, reutilizar
  if (pricingCache) {
    return pricingCache;
  }

  try {
    const response = await fetch(PRICING_URL);

    if (!response.ok) {
      console.warn("Pricing service unavailable. Using fallback prices.");
      pricingCache = {};
      return pricingCache;
    }

    const raw = await response.json();
    pricingCache = applyPricingAliases(raw || {});
    return pricingCache;
  } catch (error) {
    console.warn("Unable to fetch pricing. Using fallback prices.", error);
    pricingCache = {};
    return pricingCache;
  }
}

export function formatPrice(value: number | string) {
  return `${Number(value).toLocaleString("en-US")} pesos`;
}

export function getTourDisplayPrice(
  tour: any,
  pricing: Record<string, any>
) {
  let dynamicPrice = pricing[tour.id]?.from_price;

  if (!dynamicPrice && TOUR_ID_ALIASES[tour.id]) {
    for (const legacyId of TOUR_ID_ALIASES[tour.id]) {
      if (pricing[legacyId]?.from_price) {
        dynamicPrice = pricing[legacyId].from_price;
        break;
      }
    }
  }

  if (dynamicPrice) {
    return `From ${formatPrice(dynamicPrice)}`;
  }

  return tour.price;
}
