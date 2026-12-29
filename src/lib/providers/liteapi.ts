import { ProviderHotelRate } from './types';

const CITY_COUNTRY_MAP: Record<string, { cityName: string; countryCode: string }> = {
  oslo: { cityName: 'Oslo', countryCode: 'NO' },
  bergen: { cityName: 'Bergen', countryCode: 'NO' },
  stavanger: { cityName: 'Stavanger', countryCode: 'NO' },
  trondheim: { cityName: 'Trondheim', countryCode: 'NO' },
  tromso: { cityName: 'Tromsø', countryCode: 'NO' },
  stockholm: { cityName: 'Stockholm', countryCode: 'SE' },
  copenhagen: { cityName: 'Copenhagen', countryCode: 'DK' },
  london: { cityName: 'London', countryCode: 'GB' },
  paris: { cityName: 'Paris', countryCode: 'FR' },
  barcelona: { cityName: 'Barcelona', countryCode: 'ES' },
  madrid: { cityName: 'Madrid', countryCode: 'ES' },
  malaga: { cityName: 'Malaga', countryCode: 'ES' },
  palma: { cityName: 'Palma de Mallorca', countryCode: 'ES' },
  rome: { cityName: 'Rome', countryCode: 'IT' },
  milan: { cityName: 'Milan', countryCode: 'IT' },
  amsterdam: { cityName: 'Amsterdam', countryCode: 'NL' },
  berlin: { cityName: 'Berlin', countryCode: 'DE' },
  munich: { cityName: 'Munich', countryCode: 'DE' },
  dubai: { cityName: 'Dubai', countryCode: 'AE' },
  'new york': { cityName: 'New York', countryCode: 'US' },
  miami: { cityName: 'Miami', countryCode: 'US' },
  'las vegas': { cityName: 'Las Vegas', countryCode: 'US' },
  bangkok: { cityName: 'Bangkok', countryCode: 'TH' },
  tokyo: { cityName: 'Tokyo', countryCode: 'JP' },
  singapore: { cityName: 'Singapore', countryCode: 'SG' },
};

function resolveCityCountry(destination: string): { cityName: string; countryCode: string } | null {
  const clean = destination.split(',')[0].trim().toLowerCase();
  if (CITY_COUNTRY_MAP[clean]) return CITY_COUNTRY_MAP[clean];
  for (const [k, v] of Object.entries(CITY_COUNTRY_MAP)) {
    if (clean.includes(k)) return v;
  }
  return null;
}

export class LiteApiProvider {
  private baseUrl = 'https://api.liteapi.travel/v3.0';

  private get apiKey(): string {
    return process.env.LITEAPI_PROD_KEY || process.env.LITEAPI_SANDBOX_KEY || '';
  }

  get isConfigured(): boolean {
    return !!this.apiKey;
  }

  /**
   * Queries Nuitée Connect / LiteAPI v3 for wholesale net rates and normalizes
   * them per night so UnifiedTravelRouter & /api/hotels/compare pick the lowest
   * supplier rate across all connected feeds.
   */
  async searchWholesaleRates(
    destination: string,
    checkIn: string,
    checkOut: string,
    options?: {
      adults?: number;
      rooms?: number;
      children?: number;
      currency?: string;
    }
  ): Promise<ProviderHotelRate[]> {
    if (!this.apiKey) return [];

    const cityInfo = resolveCityCountry(destination);
    if (!cityInfo) return [];

    const currency = (options?.currency || 'EUR').toUpperCase();
    const adults = options?.adults || 2;
    const rooms = options?.rooms || 1;
    const nights = Math.max(
      1,
      Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86400000) || 1
    );

    const occupancies = Array.from({ length: rooms }, () => ({
      adults: Math.max(1, Math.round(adults / rooms)),
      children: [],
    }));

    try {
      const [ratesRes, hotelsRes] = await Promise.all([
        fetch(`${this.baseUrl}/hotels/rates`, {
          method: 'POST',
          headers: {
            'X-API-Key': this.apiKey,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            cityName: cityInfo.cityName,
            countryCode: cityInfo.countryCode,
            checkin: checkIn,
            checkout: checkOut,
            occupancies,
            currency,
            guestNationality: 'NO',
            limit: 40,
          }),
          signal: AbortSignal.timeout(9000),
        }),
        fetch(
          `${this.baseUrl}/data/hotels?cityName=${encodeURIComponent(cityInfo.cityName)}&countryCode=${cityInfo.countryCode}&limit=60`,
          {
            headers: {
              'X-API-Key': this.apiKey,
              Accept: 'application/json',
            },
            signal: AbortSignal.timeout(9000),
          }
        ).catch(() => null),
      ]);

      if (!ratesRes.ok) return [];
      const ratesJson = await ratesRes.json();
      const hotelRates: any[] = ratesJson?.data || [];
      if (!hotelRates.length) return [];

      const nameById = new Map<string, string>();
      if (hotelsRes && hotelsRes.ok) {
        const hotelsJson = await hotelsRes.json().catch(() => null);
        for (const h of hotelsJson?.data || []) {
          if (h?.id && h?.name) {
            nameById.set(String(h.id), String(h.name));
          }
        }
      }

      const normalized: ProviderHotelRate[] = [];
      for (const item of hotelRates) {
        const hotelId = String(item.hotelId || '');
        const hotelName = nameById.get(hotelId);
        if (!hotelName) continue;

        const firstRoomType = item.roomTypes?.[0];
        const firstRate = firstRoomType?.rates?.[0];
        const netTotal = Number(firstRate?.retailRate?.total?.[0]?.amount || 0);
        if (!netTotal || netTotal <= 0) continue;

        const suggestedTotal = Number(
          firstRate?.retailRate?.suggestedSellingPrice?.[0]?.amount || netTotal * 1.12
        );

        normalized.push({
          provider: 'liteapi',
          providerHotelId: hotelId,
          hotelName,
          roomType: firstRate?.name || firstRoomType?.name || 'Standard Room',
          currency: firstRate?.retailRate?.total?.[0]?.currency || currency,
          rawWholesaleNetPrice: Math.round((netTotal / nights) * 100) / 100,
          publicRetailPrice: Math.round((suggestedTotal / nights) * 100) / 100,
          affiliateCommissionRate: 0,
          availableRooms: 1,
          cancellationPolicy:
            firstRate?.cancellationPolicies?.refundableTag === 'RFN'
              ? 'Free Cancellation'
              : 'Supplier Policy',
          rateKey: String(firstRoomType?.offerId || hotelId),
        });
      }

      return normalized;
    } catch (err) {
      console.warn('[LiteApiProvider] searchWholesaleRates error:', err);
      return [];
    }
  }
}

export const liteapiProvider = new LiteApiProvider();
