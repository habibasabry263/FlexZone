/**
 * قائمة فروع FlexZone — للعرض في الويلكم والمدرب.
 * يمكن لاحقاً جلبها من API.
 */
export const GYM_BRANCHES = [
  { id: '1', name: 'Flex Zone - Maadi', address: 'Maadi, Cairo', lat: 29.9602, lng: 31.2569 },
  { id: '2', name: 'Flex Zone - Tagamoa', address: 'Fifth Settlement, Tagamoa, Cairo', lat: 30.0131, lng: 31.6959 },
  { id: '3', name: 'Flex Zone - Nasr City', address: 'Nasr City, Cairo', lat: 30.0626, lng: 31.3417 }
];

/**
 * مسافة بالكيلومتر بين نقطتين (Haversine).
 */
export function distanceKm(from, to) {
  if (!from?.lat || !from?.lng || !to?.lat || !to?.lng) return null;
  const R = 6371;
  const dLat = ((to.lat - from.lat) * Math.PI) / 180;
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((from.lat * Math.PI) / 180) * Math.cos((to.lat * Math.PI) / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
