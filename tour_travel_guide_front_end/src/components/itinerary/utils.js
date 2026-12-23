export const PROFILE_BY_METHOD = {
  CAR: "driving",
  BUS: "driving",
  TRAIN: "driving",
  BIKE: "cycling",
  WALK: "walking",
};
export const METHOD_LABEL = {
  CAR: "Car / Taxi",
  BUS: "Bus",
  TRAIN: "Train",
  BIKE: "Bicycle / Motorbike",
  WALK: "Walking",
};
export const formatDuration = (minutes = 0) => {
  const total = Math.max(0, Math.round(Number(minutes) || 0));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `${h}h ${m}m` : `${m} min`;
};
export const formatDistance = (km = 0) =>
  `${Number(km || 0).toFixed(Number(km) < 10 ? 1 : 0)} km`;
export const money = (amount, currency = "JPY") =>
  amount == null
    ? "Not priced"
    : `${new Intl.NumberFormat().format(Number(amount))} ${currency}`;
export const unwrap = (response) =>
  response?.data?.data ?? response?.data ?? response;
export const toLeaflet = (geometry) => {
  const coords = geometry?.coordinates || [];
  return coords
    .map(([lng, lat]) => [lat, lng])
    .filter(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng));
};
export const destinationImage = (destination) => destination?.images?.[0] || "";

export const moneyRange = (minimum, maximum, currency = "JPY") => {
  if (minimum == null && maximum == null) return "Not priced";
  const low = minimum ?? maximum;
  const high = maximum ?? minimum;
  const formattedLow = money(low, currency);
  const formattedHigh = money(high, currency);
  return Number(low) === Number(high)
    ? formattedLow
    : `${formattedLow} – ${formattedHigh}`;
};

export const fareBasisLabel = (basis, translate) => {
  const key = basis === "PER_VEHICLE"
    ? "perVehicle"
    : basis === "PER_TRIP"
      ? "perTrip"
      : "perPerson";
  return translate ? translate(`planner.${key}`) : key === "perVehicle" ? "per vehicle" : key === "perTrip" ? "per trip" : "per person";
};
