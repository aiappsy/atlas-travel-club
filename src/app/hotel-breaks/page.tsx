'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export interface HotelTransitOption {
  primaryAirport: {
    code: string;
    name: string;
    driveTime: string;
    distanceKm: number;
    descriptionNo: string;
    descriptionEn: string;
  };
  alternateAirports: Array<{
    code: string;
    name: string;
    driveTime: string;
    distanceKm: number;
  }>;
  chauffeur: {
    priceEstNo: string;
    priceEstEn: string;
    duration: string;
    highlightsNo: string;
    highlightsEn: string;
  };
  carRental: {
    dailyEstNo: string;
    dailyEstEn: string;
    recommendedHub: string;
    routeAdviceNo: string;
    routeAdviceEn: string;
  };
  trainTransit: {
    railLine: string;
    nearestStation: string;
    stationToHotelMin: number;
    shuttleAvailable: boolean;
    routeAdviceNo: string;
    routeAdviceEn: string;
  };
}

export interface HotelBreakItem {
  id: string;
  name: string;
  region: string;
  country: 'italy' | 'germany' | 'austria' | 'france';
  location: string;
  duration: string;
  rating: number;
  image: string;
  halfBoardEstNo: string;
  halfBoardEstEn: string;
  normalRoomValueNo: string;
  normalRoomValueEn: string;
  tagsNo: string[];
  tagsEn: string[];
  descriptionNo: string;
  descriptionEn: string;
  highlightsNo: string[];
  highlightsEn: string[];
  transit: HotelTransitOption;
}

const HOTEL_BREAKS_DATA: HotelBreakItem[] = [];

export default function HotelBreaksRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/hotels');
  }, [router]);

  return null;
}
