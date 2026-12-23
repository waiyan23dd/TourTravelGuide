import { useEffect, useMemo, useState } from "react";
import {
  Sparkles,
  Map as MapIcon,
  ListChecks,
  Search,
  Plus,
  Trash2,
  CalendarDays,
  Bookmark,
  Compass,
  Wallet,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Clock3,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  Route as RouteIcon,
  ArrowUp,
  ArrowDown,
  X,
  LoaderCircle,
  Hotel,
  TrainFront,
  BusFront,
  WandSparkles,
  Info,
  ExternalLink,
} from "lucide-react";
import "./itinerary.css";
import RouteMap from "./RouteMap";
import RouteConnector from "./RouteConnector";
import { planningAPI, mediaUrl } from "../../api/planningAPI";
import {
  destinationImage,
  formatDistance,
  formatDuration,
  money,
  moneyRange,
  fareBasisLabel,
  unwrap,
} from "./utils";
import { useTranslation } from "react-i18next";
import "leaflet/dist/leaflet.css";
// import "leaflet/"
const initialAI = {
  scopeType: "region",
  scope: "",
  days: 2,
  budget: "250000",
  method: "CAR",
  season: "Summer",
  travelers: 2,
  startDate: "",
  includeHotels: true,
};
const normalizeDestination = (destination) => ({
  ...destination,
  admission_fee: destination.admission_fee
    ? {
        price_per_person: Number(destination.admission_fee.price_per_person),
      }
    : null,
  location: {
    ...destination.location,
    city: destination.location?.city || "",
    region: destination.location?.region || null,
  },

  categories: (destination.categories || []).map((category) =>
    typeof category === "string" ? category : category.name,
  ),

  seasons: (destination.seasons || []).map((season) =>
    typeof season === "string" ? season : season.name,
  ),

  images: (destination.images || []).map((image) =>
    typeof image === "string" ? image : image.image,
  ),

  visit_duration_hours:
    destination.visit_duration_hours == null
      ? null
      : Number(destination.visit_duration_hours),

  is_routable: destination.latitude != null && destination.longitude != null,
});

const errorText = (e, t) => e?.message || t("planner.somethingWentWrong");

const extractList = (response) => {
  const data = unwrap(response);

  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.results)) {
    return data.results;
  }

  if (Array.isArray(data?.data)) {
    return data.data;
  }

  return [];
};

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
function Notice({ type = "info", children, onClose }) {
  return (
    <div className={`notice notice-${type}`}>
      {type === "error" ? (
        <AlertTriangle size={17} />
      ) : type === "success" ? (
        <CheckCircle2 size={17} />
      ) : (
        <Info size={17} />
      )}
      <span>{children}</span>
      {onClose && (
        <button onClick={onClose} aria-label="Dismiss">
          <X size={15} />
        </button>
      )}
    </div>
  );
}

function AccessFareOptions({ options = [], compact = false }) {
  const { t } = useTranslation();
  if (!options.length) {
    return <p className="access-fare-empty">{t("planner.noStationFares")}</p>;
  }
  const cheapest = options.reduce((lowest, option) =>
    Number(option.total_min ?? option.fare_min ?? Infinity) <
    Number(lowest.total_min ?? lowest.fare_min ?? Infinity)
      ? option
      : lowest,
  );
  const preview = moneyRange(
    cheapest.total_min ?? cheapest.fare_min,
    cheapest.total_max ?? cheapest.fare_max,
    cheapest.currency || "JPY",
  );
  return (
    <details className={`access-fare-details ${compact ? "access-fare-compact" : ""}`}>
      <summary>
        <TrainFront size={14} /> {t("planner.stationAccessFees")}
        <span className="access-fare-count">{options.length}</span>
        <strong className="access-fare-preview">{t("planner.fromPrice", { price: preview })}</strong>
      </summary>
      <div className="access-fare-list">
        {options.map((option, index) => {
          const currency = option.currency || "JPY";
          const amount = moneyRange(
            option.total_min ?? option.fare_min,
            option.total_max ?? option.fare_max,
            currency,
          );
          return (
            <div className="access-fare-option" key={`${option.method_code || option.method}-${option.origin}-${index}`}>
              <div className="access-fare-option-heading">
                <div>
                  <strong>{option.origin || t("planner.stationAccess")}</strong>
                  <small>{option.method}</small>
                </div>
                <strong>{amount}</strong>
              </div>
              <div className="access-fare-option-meta">
                <span>{fareBasisLabel(option.fare_basis, t)}</span>
                {option.duration_min != null && (
                  <span>
                    {option.duration_min === option.duration_max
                      ? `${option.duration_min} min`
                      : `${option.duration_min}–${option.duration_max} min`}
                  </span>
                )}
                {option.passengers > 1 && <span>{option.passengers} {t("planner.travelers").toLowerCase()}</span>}
              </div>
            </div>
          );
        })}
      </div>
    </details>
  );
}

function DestinationTile({ destination, selected, onAdd, disabled }) {
  const { t } = useTranslation();
  return (
    <article className={`catalogue-tile ${selected ? "is-selected" : ""}`}>
      <div className="catalogue-photo">
        {destinationImage(destination) ? (
          <img src={mediaUrl(destinationImage(destination))} alt="" />
        ) : (
          <div className="photo-placeholder">
            <MapPin size={25} />
          </div>
        )}
        {!destination.is_routable && (
          <span className="unroutable-pill">{t("planner.noGps")}</span>
        )}
      </div>
      <div className="catalogue-info">
        <div className="tile-title-row">
          <h3>{destination.name}</h3>
          {selected && <CheckCircle2 size={17} className="red-icon" />}
        </div>
        <p>
          {destination.location?.city} ·{" "}
          {destination.location?.region?.name || destination.location?.region || ""}
        </p>
        <div className="tile-meta">
          <span>
            <Clock3 size={13} />
            {destination.visit_duration_hours
              ? t("planner.hourVisit", {
                  hours: destination.visit_duration_hours,
                })
              : t("planner.visitTimeUnavailable")}
          </span>
          <span>
            <Wallet size={13} />
            {destination?.entrance_fee_per_person == null
              ? t("planner.feeUnavailable")
              : money(destination.entrance_fee_per_person)}
          </span>
        </div>
        <div className="tile-tags">
          {(destination.categories || []).slice(0, 2).map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
        <button
          className={`button ${selected ? "button-soft" : "button-outline"}`}
          disabled={disabled || (!selected && !destination.is_routable)}
          onClick={onAdd}
        >
          {selected ? (
            t("planner.addedToPlan")
          ) : (
            <>
              <Plus size={15} /> {t("planner.addDestination")}
            </>
          )}
        </button>
      </div>
    </article>
  );
}

function StopCard({ stop, index, onMove, onRemove, manual }) {
  const { t } = useTranslation();
  return (
    <div className="stop-card">
      <div className="stop-number">{String(index + 1).padStart(2, "0")}</div>
      <div className="stop-image">
        {stop.images?.[0] ? (
          <img src={mediaUrl(stop.images[0])} alt="" />
        ) : (
          <MapPin size={22} />
        )}
      </div>
      <div className="stop-main">
        <div className="stop-title-line">
          <h3>{stop.name}</h3>
          <span className="stop-time">
            {stop.arrival_time || "—"} – {stop.departure_time || "—"}
          </span>
        </div>
        <p>
          {stop.categories?.join(" · ") ||
            stop.location?.city ||
            t("planner.destination")}
        </p>
        <div className="stop-detail-row">
          <span>
            <Clock3 size={13} />
            {stop.visit_duration_minutes != null
              ? t("planner.minVisit", {
                  mins: stop.visit_duration_minutes,
                })
              : t("planner.visitTimeUnavailable")}
          </span>
          <span>
            <Wallet size={13} />
            {stop.entrance_fee_per_person == null
              ? t("planner.feeUnavailable")
              : money(stop.entrance_fee_per_person)}
          </span>
        </div>
        <AccessFareOptions options={stop.transportation_access_options || []} />
        {stop.description && (
          <details className="stop-description">
            <summary>{t("planner.aboutThisPlace")}</summary>
            <p>{stop.description}</p>
          </details>
        )}
      </div>
      {manual && (
        <div className="stop-actions">
          <button
            title={t("planner.moveUp")}
            disabled={index === 0}
            onClick={() => onMove(-1)}
          >
            <ArrowUp size={15} />
          </button>
          <button title={t("planner.moveDown")} onClick={() => onMove(1)}>
            <ArrowDown size={15} />
          </button>
          <button
            title={t("planner.remove")}
            className="remove-stop"
            onClick={onRemove}
          >
            <Trash2 size={15} />
          </button>
        </div>
      )}
    </div>
  );
}

function RouteSummary({ overview, currency }) {
  const { t } = useTranslation();
  const stats = [
    {
      icon: RouteIcon,
      label: t("planner.totalTravelDistance"),
      value: formatDistance(overview?.total_travel_distance_km),
    },
    {
      icon: Clock3,
      label: t("planner.travelDuration"),
      value: formatDuration(overview?.total_travel_duration_minutes),
    },
    {
      icon: CalendarDays,
      label: t("planner.visitDuration"),
      value: formatDuration(overview?.total_visit_duration_minutes),
    },
    {
      icon: Wallet,
      label: t("planner.entranceFees"),
      value: money(overview?.total_estimated_entrance_fees, currency),
    },
    {
      icon: BusFront,
      label: t("planner.transportationCost"),
      value: moneyRange(
        overview?.total_transportation_fare_min,
        overview?.total_transportation_fare_max,
        currency,
      ),
    },
  ];
  
  return (
    <section className="route-summary-overview">
      <div className="section-heading">
        <div>
          <span className="eyebrow">{t("planner.yourJourney")}</span>
          <h2>{t("planner.routeSummary")}</h2>
        </div>
        <span className="osrm-badge">
          <span /> {t("planner.osrmRouted")}
        </span>
      </div>
      <div className="summary-metrics">
        {stats.map(({ icon: Icon, label, value }) => (
          <div className="summary-metric" key={label}>
            <span className="metric-icon">
              <Icon size={18} />
            </span>
            <span className="metric-label">{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <p className="summary-footnote">
        {t("planner.routeFootnote")} {t("planner.transportFareEstimateNote")}
      </p>
    </section>
  );
}

function ItineraryResults({ plan, mode, onBack, onError }) {
  const days = plan?.days || [];
  const [activeDay, setActiveDay] = useState(0);
  const [showAllMap, setShowAllMap] = useState(false);
  const [expandedAI, setExpandedAI] = useState(false);
  const day = days[activeDay] || days[0];
  const overview = plan?.trip_overview || {};
  const currency =
    overview.currency || plan?.budget_breakdown?.currency || "JPY";
  const transportationBudget = plan?.budget_breakdown?.transportation;
  const transportationMinimum =
    transportationBudget && typeof transportationBudget === "object"
      ? transportationBudget.minimum
      : transportationBudget;
  const transportationMaximum =
    transportationBudget && typeof transportationBudget === "object"
      ? transportationBudget.maximum
      : transportationBudget;
  const accommodationBudget = plan?.budget_breakdown?.accommodation;
  const accommodationTotal =
    accommodationBudget && typeof accommodationBudget === "object"
      ? accommodationBudget.total_cost
      : accommodationBudget;
  const allStops = days.flatMap((d) => d.stops || []);
  const dayStops = day?.stops || [];
  const dayLegs = day?.legs || [];
  const dayRoute = day?.route || null;
  const mapStops = showAllMap ? allStops : dayStops;
  const mapRoute = showAllMap ? null : dayRoute;
  const hotelGroups = Object.values(
    (plan?.hotels || []).reduce((groups, hotel) => {
      const key = hotel.near_destination_id ?? hotel.near_destination_name ?? "nearby";
      if (!groups[key]) {
        groups[key] = {
          destinationId: hotel.near_destination_id,
          destinationName: hotel.near_destination_name || "Nearby destination",
          hotels: [],
        };
      }
      groups[key].hotels.push(hotel);
      return groups;
    }, {}),
  );
  const { t } = useTranslation();
  return (
    <div className="results-page">
      <div className="results-topbar">
        <button className="back-link" onClick={onBack}>
          <ChevronLeft size={17} /> {t("planner.backToPlanner")}
        </button>
        <div className={`mode-chip ${mode === "ai" ? "mode-ai" : ""}`}>
          {mode === "ai" ? <Sparkles size={14} /> : <ListChecks size={14} />}{" "}
          {mode === "ai"
            ? t("planner.aiGeneratedPlan")
            : t("planner.manualItinerary")}
        </div>
      </div>
      <div className="results-title-row">
        <div>
          <span className="eyebrow">{t("planner.yourNextAdventure")}</span>
          <h1>
            {plan.title || `${overview.location?.city || "Your"} itinerary`}
          </h1>
          <p>
            {overview.location?.city}
            {overview.location?.region
              ? `, ${overview.location.region}`
              : ""}{" "}
            <span>·</span> {overview.number_of_days || days.length}{" "}
            {t("planner.days")} <span>·</span> {overview.travelers || 1}{" "}
            {t("planner.travelers")}
          </p>
        </div>
        <div className="results-title-actions">
          <span className="saved-pill">
            <Bookmark size={14} /> {t("planner.savedItinerary")}
          </span>
        </div>
      </div>
      <RouteSummary overview={overview} currency={currency} />
      {mode === "ai" && plan.ai && (
        <section className="ai-insight">
          <div className="ai-insight-icon">
            <WandSparkles size={19} />
          </div>
          <div className="ai-insight-content">
            <div className="ai-insight-title">
              <strong>{t("planner.aiInsights")}</strong>
              <button onClick={() => setExpandedAI((v) => !v)}>
                {expandedAI
                  ? t("planner.showLess")
                  : t("planner.whyDestinations")}
              </button>
            </div>
            {expandedAI && (
              <div className="ai-reasoning">
                <p>{plan.ai.reasoning || t("planner.aiDefaultReasoning")}</p>
                <div className="ai-tags">
                  <span>
                    {t("planner.provider")}: {plan.ai.provider || "AI"}
                  </span>

                  {plan.ai.model && (
                    <span>
                      {t("planner.model")}: {plan.ai.model}
                    </span>
                  )}

                  <span>
                    {plan.ai.catalogue_size ?? "—"}{" "}
                    {t("planner.catalogueReviewed")}
                  </span>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
      <div className="results-layout">
        <main className="itinerary-column">
          <div className="day-tabs-wrap">
            <div className="day-tabs">
              {days.map((d, i) => (
                <button
                  key={d.day_number || i}
                  className={activeDay === i ? "active" : ""}
                  onClick={() => {
                    setActiveDay(i);
                    setShowAllMap(false);
                  }}
                >
                  Day {d.day_number || i + 1}
                  <small>
                    {d.stops?.length || 0} {t("planner.stops")}
                  </small>
                </button>
              ))}
            </div>
          </div>
          {day && (
            <>
              <div className="day-heading">
                <div>
                  <span className="eyebrow">
                    DAY{" "}
                    {(day.day_number || activeDay + 1)
                      .toString()
                      .padStart(2, "0")}
                  </span>
                  <h2>
                    {day.title ||
                      t("planner.dayTitle", {
                        day: activeDay + 1,
                      })}
                  </h2>
                  <p>
                    {day.location?.city || ""}
                    {day.date
                      ? ` · ${new Date(`${day.date}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`
                      : ""}
                  </p>
                </div>
                <div className="day-stat">
                  <strong>{dayStops.length}</strong>
                  <span>{t("planner.places")}</span>
                </div>
              </div>
              <div className="day-route-stats">
                <div>
                  <RouteIcon size={16} />
                  <strong>
                    {formatDistance(day.statistics?.travel_distance_km)}
                  </strong>
                  <span>{t("planner.travelDistance")}</span>
                </div>
                <div>
                  <Clock3 size={16} />
                  <strong>
                    {formatDuration(day.statistics?.travel_duration_minutes)}
                  </strong>
                  <span>{t("planner.onTheRoad")}</span>
                </div>
                <div>
                  <CalendarDays size={16} />
                  <strong>
                    {formatDuration(day.statistics?.total_duration_minutes)}
                  </strong>
                  <span>{t("planner.totalDay")}</span>
                </div>
              </div>
              <div className="day-transportation-cost">
                <Wallet size={15} />
                <span>{t("planner.dayTransportationCost")}</span>
                <strong>
                  {moneyRange(
                    day.statistics?.transportation_fare_min,
                    day.statistics?.transportation_fare_max,
                    currency,
                  )}
                </strong>
                {Number(day.statistics?.transportation_estimated_legs || 0) > 0 && (
                  <span className="estimate-tag">{t("planner.roughFareEstimate")}</span>
                )}
              </div>
              <div className="timeline">
                {dayStops.map((stop, i) => (
                  <div
                    className="timeline-item"
                    key={`${stop.destination_id}-${i}`}
                  >
                    <StopCard stop={stop} index={i} />
                    {i < dayStops.length - 1 && (
                      <RouteConnector
                        leg={dayLegs[i]}
                        from={stop}
                        to={dayStops[i + 1]}
                        method={overview.travel_method || "CAR"}
                        onError={onError}
                      />
                    )}
                  </div>
                ))}
              </div>
              {dayStops.length === 0 && (
                <div className="empty-state">
                  {t("planner.noDestinationsForDay")}
                </div>
              )}
              {dayRoute?.geometry && (
                <div className="day-map-card">
                  <div className="map-card-heading">
                    <div>
                      <span className="eyebrow">{t("planner.roadAhead")}</span>
                      <h3>
                        {t("planner.dayRouteMap", {
                          day: day.day_number || activeDay + 1,
                        })}
                      </h3>
                    </div>
                    <span className="map-provider-tag">
                      {t("planner.osrmGeometry")}
                    </span>
                  </div>
                  <RouteMap stops={dayStops} route={dayRoute} height={300} />
                </div>
              )}
            </>
          )}
        </main>
        <aside className="results-sidebar">
          <div className="sticky-sidebar-card">
            <div className="sidebar-map-heading">
              <div>
                <span className="eyebrow">{t("planner.exploreRoute")}</span>

                <h3>
                  {showAllMap
                    ? t("planner.fullTripMap")
                    : t("planner.dayMap", {
                        day: day?.day_number || activeDay + 1,
                      })}
                </h3>
              </div>
              <button
                className="icon-button"
                title={t("planner.toggleFullMap")}
                onClick={() => setShowAllMap((v) => !v)}
              >
                <RefreshCw size={16} />
              </button>
            </div>
            <RouteMap stops={mapStops} route={mapRoute} height={340} />
            <button
              className="text-action"
              onClick={() => setShowAllMap((v) => !v)}
            >
              {showAllMap
                ? t("planner.showSelectedDay")
                : t("planner.showAllDestinations")}{" "}
              <ChevronRight size={15} />
            </button>
            <div className="sidebar-breakdown">
              <h4>{t("planner.tripCostOverview")}</h4>
              <div>
                <span>{t("planner.entranceFees")}</span>
                <strong>
                  {money(plan.budget_breakdown?.entrance_fees, currency)}
                </strong>
              </div>
              <div>
                <span>{t("planner.transportationCost")}</span>
                <strong>
                  {transportationMinimum == null && transportationMaximum == null
                    ? t("planner.notCalculated")
                    : moneyRange(
                        transportationMinimum,
                        transportationMaximum,
                        currency,
                      )}
                </strong>
              </div>
              <div>
                <span>{t("planner.accommodation")}</span>
                <strong>
                  {plan.include_hotels === false || plan.budget_breakdown?.include_hotels === false
                    ? "Not included"
                    : accommodationTotal == null
                      ? t("planner.notCalculated")
                      : money(accommodationTotal, currency)}
                </strong>
              </div>
              <div className="breakdown-total">
                <span>{t("planner.knownTotal")}</span>
                <strong>
                  {moneyRange(
                    plan.budget_breakdown?.estimated_known_total_min,
                    plan.budget_breakdown?.estimated_known_total_max,
                    currency,
                  )}
                </strong>
              </div>
              {overview.budget != null && (
                <div>
                  <span>{t("planner.budget")}</span>
                  <strong>{money(overview.budget, currency)}</strong>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
      {(plan.warnings || []).length > 0 && (
        <section className="warnings-panel">
          <h3>
            <AlertTriangle size={17} /> {t("planner.importantTripNotes")}
          </h3>
          {plan.warnings.map((warning, i) => (
            <p key={i}>{warning}</p>
          ))}
        </section>
      )}
      {hotelGroups.length > 0 && (
        <section className="hotel-section">
          <div className="hotel-section-heading">
            <h3>
              <Hotel size={18} /> {t("planner.accommodationOptions")}
            </h3>
            <span>Recommended by proximity</span>
          </div>
          {hotelGroups.map((group) => (
            <div className="nearby-hotel-group" key={group.destinationId ?? group.destinationName}>
              <h4><MapPin size={15} /> Hotels near {group.destinationName}</h4>
              <div className="hotel-grid">
                {group.hotels.map((h) => (
                  <article key={`${group.destinationId}-${h.id}`} className="hotel-mini nearby-hotel-card">
                    {h.images?.[0] ? (
                      <img className="nearby-hotel-image" src={mediaUrl(h.images[0])} alt={h.name} loading="lazy" />
                    ) : (
                      <div className="nearby-hotel-image nearby-hotel-placeholder"><Hotel size={25} /></div>
                    )}
                    <div className="nearby-hotel-details">
                      <strong>{h.name}</strong>
                      <span>{[h.location?.city, h.location?.region].filter(Boolean).join(" · ")}</span>
                      <div className="hotel-distance">
                        {h.match_type === "GPS" && h.distance_km != null
                          ? `${Number(h.distance_km).toFixed(1)} km away`
                          : "Same region · GPS distance unavailable"}
                      </div>
                      {h.rooms?.slice(0, 2).map((r, i) => (
                        <small key={i}>
                          {r.room_type} · {r.status} · {money(r.price, currency)}
                        </small>
                      ))}
                      <a href={`/hotels/${h.id}`} className="nearby-hotel-link">
                        View hotel <ExternalLink size={13} />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ))}
          <p className="summary-footnote">
            Hotels are matched by GPS distance when coordinates are available, otherwise by region. {t("planner.availabilityNote")}
          </p>
        </section>
      )}
    </div>
  );
}

export default function ItineraryPlanner() {
  const [mode, setMode] = useState("manual");
  const { t } = useTranslation();
  const methods = [
  { value: "ALL", label: t("planner.bestValueMix") },
  { value: "CAR", label: t("planner.car") },
  { value: "BUS", label: t("planner.bus") },
  { value: "TRAIN", label: t("planner.train") },
  { value: "BIKE", label: t("planner.bike") },
  { value: "WALK", label: t("planner.walking") },
];
  const [aiForm, setAiForm] = useState(initialAI);
  const [manualScope, setManualScope] = useState({
    type: "region",
    value: "Mandalay",
  });
  const [regions, setRegions] = useState([]);
  const [locations, setLocations] = useState([]);

  const [locationLoading, setLocationLoading] = useState(false);
  const [catalogueLoading, setCatalogueLoading] = useState(false);
  const [catalogue, setCatalogue] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [selectedDays, setSelectedDays] = useState([[]]);
  const [activeManualDay, setActiveManualDay] = useState(0);
  const [manualForm, setManualForm] = useState({
    method: "CAR",
    travelers: 2,
    title: "",
    startDate: "",
    budget: "",
    includeHotels: true,
  });
  const [plans, setPlans] = useState([]);
  const [plan, setPlan] = useState(null);
  const [resultMode, setResultMode] = useState("manual");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchLocationData = async () => {
      setLocationLoading(true);

      try {
        const [regionResponse, locationResponse] = await Promise.all([
          planningAPI.regions(),
          planningAPI.locations(),
        ]);

        const regionData = extractList(regionResponse);
        const locationData = extractList(locationResponse);

        setRegions(regionData);
        setLocations(locationData);
      } catch (error) {
        console.error("Failed to load regions and locations:", error);
        setError(errorText(error, t));
      } finally {
        setLocationLoading(false);
      }
    };

    fetchLocationData();
  }, [t]);

  const regionOptions = useMemo(() => {
    const uniqueRegions = new Map();

    regions.forEach((region) => {
      if (region.id && region.name) {
        uniqueRegions.set(String(region.id), {
          id: String(region.id),
          name: region.name,
        });
      }
    });

    return Array.from(uniqueRegions.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [regions]);

  const cityOptions = useMemo(() => {
    const uniqueCities = new Map();

    locations.forEach((location) => {
      const city = location.city;

      if (city) {
        uniqueCities.set(city, {
          id: location.id,
          city,
          region: location.region,
        });
      }
    });

    return Array.from(uniqueCities.values()).sort((a, b) =>
      a.city.localeCompare(b.city),
    );
  }, [locations]);

  const selectedIds = useMemo(() => selectedDays.flat(), [selectedDays]);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const filteredDestinations = useMemo(
    () =>
      (catalogue?.destinations || []).filter((d) =>
        `${d.name} ${d.location?.city} ${(d.categories || []).join(" ")}`
          .toLowerCase()
          .includes(searchText.toLowerCase()),
      ),
    [catalogue, searchText],
  );
  const destinationsById = useMemo(
    () => new Map((catalogue?.destinations || []).map((d) => [d.id, d])),
    [catalogue],
  );

  const loadCatalogue = async (
    type = manualScope.type,
    value = manualScope.value,
  ) => {
    if (!value) {
      setError(
        t("planner.selectScope", {
          scope:
            type === "region"
              ? t("planner.region").toLowerCase()
              : t("planner.city").toLowerCase(),
        }),
      );
      return;
    }

    setCatalogueLoading(true);
    setError("");
    setSuccess("");

    try {
      const params =
        type === "city" ? { city: value } : { region_id: Number(value) };

      const response = await planningAPI.catalogue(params);

      const data = unwrap(response);

      const destinations = (data?.destinations || data?.results || []).map(
        normalizeDestination,
      );

      const catalogueData = {
        ...data,
        destinations,
        counts: {
          ...data?.counts,
          destinations: data?.counts?.destinations ?? destinations.length,
        },
      };

      setCatalogue(catalogueData);
      setSearchText("");
      setSelectedDays([[]]);
      setActiveManualDay(0);

      if (!destinations.length) {
        setSuccess(t("planner.noCatalogueDestinations"));
      }
    } catch (error) {
      console.error("Catalogue search failed:", error);
      setError(errorText(error, t));
      setCatalogue(null);
    } finally {
      setCatalogueLoading(false);
    }
  };

  const loadPlans = async () => {
    try {
      const data = unwrap(await planningAPI.plans());
      setPlans(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(errorText(e, t));
    }
  };
  useEffect(() => {
    let cancelled = false;
    const fetchSavedPlans = async () => {
      try {
        const data = unwrap(await planningAPI.plans());
        if (!cancelled) setPlans(Array.isArray(data) ? data : []);
      } catch (e) {
        if (!cancelled) setError(errorText(e, t));
      }
    };
    fetchSavedPlans();
    return () => { cancelled = true; };
  }, [t]);

  const updateAI = (key, value) =>
    setAiForm((prev) => ({ ...prev, [key]: value }));
  const updateManual = (key, value) =>
    setManualForm((prev) => ({ ...prev, [key]: value }));
  const addDestination = (id) => {
    if (selectedSet.has(id)) return;
    setSelectedDays((prev) =>
      prev.map((day, i) => (i === activeManualDay ? [...day, id] : day)),
    );
  };
  const removeDestination = (dayIndex, stopIndex) =>
    setSelectedDays((prev) =>
      prev.map((day, i) =>
        i === dayIndex ? day.filter((_, j) => j !== stopIndex) : day,
      ),
    );
  const moveDestination = (dayIndex, stopIndex, direction) =>
    setSelectedDays((prev) =>
      prev.map((day, i) => {
        if (i !== dayIndex) return day;
        const next = [...day];
        const target = stopIndex + direction;
        if (target < 0 || target >= next.length) return day;
        [next[stopIndex], next[target]] = [next[target], next[stopIndex]];
        return next;
      }),
    );
  const addDay = () => {
    if (selectedDays.length >= 14) return;
    setSelectedDays((prev) => [...prev, []]);
    setActiveManualDay(selectedDays.length);
  };
  const removeDay = (index) => {
    if (selectedDays.length === 1) return;
    setSelectedDays((prev) => prev.filter((_, i) => i !== index));
    setActiveManualDay(
      Math.max(0, Math.min(activeManualDay, selectedDays.length - 2)),
    );
  };

  const submitManual = async () => {
    if (!selectedIds.length) {
      setError(t("planner.addDestinationError"));
      return;
    }
    const unroutable = selectedIds
      .map((id) => destinationsById.get(id))
      .filter((d) => !d?.is_routable);
    if (unroutable.length) {
      setError(
        t("planner.missingGpsError", {
          destinations: unroutable.map((d) => d.name).join(", "),
        }),
      );
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const payload = {
        days: selectedDays,
        travel_method: manualForm.method,
        travelers: Number(manualForm.travelers),
        ...(manualForm.budget !== "" ? { budget: Number(manualForm.budget) } : {}),
        include_hotels: Boolean(manualForm.includeHotels),
        title: manualForm.title.trim(),
        ...(manualForm.startDate ? { start_date: manualForm.startDate } : {}),
      };
      const data = unwrap(await planningAPI.createManual(payload));
      setPlan(data);
      setResultMode("manual");
      setSuccess(t("planner.manualSuccess"));
      await loadPlans();
    } catch (e) {
      setError(errorText(e, t));
    } finally {
      setLoading(false);
    }
  };

  const submitAI = async () => {
    if (!aiForm.scope) {
      setError(t("planner.selectCityOrRegion"));
      return;
    }

    if (!aiForm.season.trim()) {
      setError(t("planner.enterSeason"));
      return;
    }

    const days = Number(aiForm.days);
    const budget = Number(aiForm.budget);
    const travelers = Number(aiForm.travelers);

    if (!Number.isInteger(days) || days < 1 || days > 14) {
      setError(t("planner.invalidDays"));
      return;
    }

    if (!Number.isFinite(budget) || budget < 0) {
      setError(t("planner.invalidBudget"));
      return;
    }

    if (!Number.isInteger(travelers) || travelers < 1 || travelers > 30) {
      setError(t("planner.invalidTravelers"));
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        ...(aiForm.scopeType === "region"
          ? { region_id: Number(aiForm.scope) }
          : { city: aiForm.scope }),

        number_of_days: days,
        budget,
        travel_method: aiForm.method,
        season: aiForm.season.trim(),
        travelers,
        include_hotels: Boolean(aiForm.includeHotels),
        ...(aiForm.startDate ? { start_date: aiForm.startDate } : {}),
      };
      const response = await planningAPI.generateAI(payload);

      const data = unwrap(response);

      setPlan(data);
      setResultMode("ai");
      setSuccess(t("planner.aiSuccess"));

      await loadPlans();
    } catch (error) {
      console.error("AI itinerary generation failed:", error);
      setError(errorText(error, t));
    } finally {
      setLoading(false);
    }
  };

  const openPlan = async (id) => {
    setLoading(true);
    setError("");
    try {
      const data = unwrap(await planningAPI.plan(id));
      setPlan(data);
      setResultMode(data.plan_type === "MANUAL" ? "manual" : "ai");
    } catch (e) {
      setError(errorText(e, t));
    } finally {
      setLoading(false);
    }
  };
  const deletePlan = async (id) => {
    if (!window.confirm(t("planner.deletePlanConfirm"))) return;
    try {
      await planningAPI.deletePlan(id);
      setPlans((prev) => prev.filter((p) => p.id !== id));
    } catch (e) {
      setError(errorText(e, t));
    }
  };
  const handleError = (message) => setError(message);

  if (plan)
    return (
      <div className="app-shell">
        <ItineraryResults
          plan={plan}
          mode={resultMode}
          onBack={() => setPlan(null)}
          onError={handleError}
        />
        {error && (
          <div className="floating-error">
            <Notice type="error" onClose={() => setError("")}>
              {error}
            </Notice>
          </div>
        )}
      </div>
    );

  return (
    <div className="app-shell container">
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-kicker">
            <Sparkles size={14} /> {t("planner.heroKicker")}
          </span>
          <h1>
            {t("planner.heroTitle")}
            {/* <br />
            <em>an experience.</em> */}
          </h1>
          <p>{t("planner.heroDescription")}</p>
          <div className="hero-trust">
            <span>
              <CheckCircle2 size={15} /> {t("planner.realRoadRoutes")}
            </span>
            <span>
              <MapIcon size={15} /> {t("planner.interactiveMaps")}
            </span>
            <span>
              <WandSparkles size={15} /> {t("planner.aiTripIdeas")}
            </span>
          </div>
        </div>
        <div className="hero-art">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-stamp">
            <Compass size={56} />
            <span>
              GO
              <br />
              EXPLORE
            </span>
          </div>
          <div className="hero-card hero-card-one">
            <MapPin size={15} /> Find your way
          </div>
          <div className="hero-card hero-card-two">
            <RouteIcon size={15} /> Routes that connect
          </div>
        </div>
      </section>
      <main className="planner-main">
         {/* <button
          className="header-saved"
          onClick={() => loadPlans()}
        >
          <Bookmark size={16} /> {t("planner.myPlans")}{" "}
          <span className="saved-count">{plans.length}</span>
        </button>  */}
        {error && (
          <Notice type="error" onClose={() => setError("")}>
            {error}
          </Notice>
        )}
        {success && (
          <Notice type="success" onClose={() => setSuccess("")}>
            {success}
          </Notice>
        )}
        <div className="planner-workspace">
          <section className="saved-plans-panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">
                  {t("planner.yourTravelCollection")}
                </span>
                <h2>{t("planner.savedItineraries")}</h2>
              </div>
            </div>
            {plans.length ? (
              <div className="saved-plan-list">
                {plans.map((p) => (
                  <div className="saved-plan-row" key={p.id}>
                    <div className="saved-plan-icon">
                      <MapPin size={19} />
                    </div>
                    <div className="saved-plan-info">
                      <strong>
                        {p.title || `${p.location_name || "Trip"} itinerary`}
                      </strong>
                      <span>
                        {p.location_name}
                        {p.region_name ? ` · ${p.region_name}` : ""} ·{" "}
                        {p.number_of_days} days · {p.travel_method}
                      </span>
                    </div>
                    <button
                      className="button button-outline button-small"
                      onClick={() => openPlan(p.id)}
                    >
                      {t("planner.open")}
                    </button>
                    <button
                      className="icon-button danger-icon"
                      onClick={() => deletePlan(p.id)}
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="empty-saved">{t("planner.noSavedItineraries")}</p>
            )}
          </section>
          <section className="planner-card">
          <div className="planner-card-head">
            <div>
              <span className="eyebrow">{t("planner.designYourTrip")}</span>
              <h2>{t("planner.planningQuestion")}</h2>
              <p>{t("planner.planningDescription")}</p>
            </div>
            <div className="step-indicator">
              <span>01</span>
              <i /> PLAN
            </div>
          </div>
          <div className="mode-switch">
            <button
              className={mode === "manual" ? "active" : ""}
              onClick={() => {
                setMode("manual");
                setError("");
              }}
            >
              <ListChecks size={18} />
              <span>
                <strong>{t("planner.manualPlanning")}</strong>
                <small>{t("planner.manualDescription")}</small>
              </span>
            </button>
            <button
              className={mode === "ai" ? "active ai-active" : ""}
              onClick={() => {
                setMode("ai");
                setError("");
              }}
            >
              <Sparkles size={18} />
              <span>
                <strong>{t("planner.aiPlanning")}</strong>
                <small>{t("planner.aiDescription")}</small>
              </span>
              <span className="ai-new">AI</span>
            </button>
          </div>
          {mode === "manual" ? (
            <div className="planner-content">
              <div className="form-section-title">
                <span className="step-number">1</span>
                <div>
                  <h3>{t("planner.findDestinations")}</h3>
                  <p>{t("planner.findDestinationsDescription")}</p>
                </div>
              </div>
              <div className="catalogue-search-form">
                <Field label={t("planner.searchBy")}>
                  <select
                    value={manualScope.type}
                    onChange={(e) => {
                      setManualScope({
                        type: e.target.value,
                        value: "",
                      });

                      setCatalogue(null);
                      setSearchText("");
                      setSelectedDays([[]]);
                      setActiveManualDay(0);
                      setError("");
                      setSuccess("");
                    }}
                  >
                    <option value="region">{t("planner.region")}</option>
                    <option value="city">{t("planner.city")}</option>
                  </select>
                </Field>

                <Field
                  label={
                    manualScope.type === "region"
                      ? t("planner.selectRegion")
                      : t("planner.selectCity")
                  }
                >
                  <select
                    value={manualScope.value}
                    onChange={(e) =>
                      setManualScope((previous) => ({
                        ...previous,
                        value: e.target.value,
                      }))
                    }
                    disabled={locationLoading}
                  >
                    <option value="">
                      {locationLoading
                        ? t("planner.loadingLocations")
                        : manualScope.type === "region"
                          ? t("planner.selectRegion")
                          : t("planner.selectCity")}
                    </option>

                    {manualScope.type === "region"
                      ? regionOptions.map((region) => (
                          <option key={region.id} value={region.id}>
                            {region.name}
                          </option>
                        ))
                      : cityOptions.map((location) => (
                          <option key={location.id} value={location.city}>
                            {location.city}
                          </option>
                        ))}
                  </select>
                </Field>

                <button
                  className="button button-primary search-button"
                  onClick={() => loadCatalogue()}
                  disabled={
                    locationLoading || catalogueLoading || !manualScope.value
                  }
                >
                  {catalogueLoading ? (
                    <LoaderCircle className="spin" size={17} />
                  ) : (
                    <Search size={17} />
                  )}

                  {t("planner.searchCatalogue")}
                </button>
              </div>
              {catalogue && (
                <div className="catalogue-section">
                  <div className="catalogue-heading">
                    <div>
                      <h3>
                        {t("planner.availableDestinations")}{" "}
                        <span>
                          {catalogue.counts?.destinations ??
                            catalogue.destinations?.length ??
                            0}
                        </span>
                      </h3>
                      <p>
                        {catalogue.counts?.locations ?? 0}{" "}
                        {t("planner.locations")} ·{" "}
                        {catalogue.counts?.hotels ?? 0} {t("planner.hotels")}
                      </p>
                    </div>
                    <div className="catalogue-filter">
                      <Search size={15} />
                      <input
                        placeholder={t("planner.filterDestinations")}
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                      />
                    </div>
                  </div>
                  {filteredDestinations.length ? (
                    <div className="catalogue-grid">
                      {filteredDestinations.map((d) => (
                        <DestinationTile
                          key={d.id}
                          destination={d}
                          selected={selectedSet.has(d.id)}
                          disabled={selectedSet.has(d.id)}
                          onAdd={() => addDestination(d.id)}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state">
                      {t("planner.noDestinationsMatch")}
                    </div>
                  )}
                </div>
              )}
              <div className="form-divider" />
              <div className="form-section-title">
                <span className="step-number">2</span>
                <div>
                  <h3>{t("planner.buildDailyItinerary")}</h3>
                  <p>{t("planner.buildDailyDescription")}</p>
                </div>
              </div>
              <div className="day-organizer">
                <div className="organizer-top">
                  <div className="organizer-tabs">
                    {selectedDays.map((day, i) => (
                      <button
                        key={i}
                        className={activeManualDay === i ? "active" : ""}
                        onClick={() => setActiveManualDay(i)}
                      >
                        Day {i + 1}
                        <small>
                          {day.length} {t("planner.stops")}
                        </small>
                      </button>
                    ))}
                  </div>
                  <button
                    className="add-day-button"
                    onClick={addDay}
                    disabled={selectedDays.length >= 14}
                  >
                    <Plus size={15} /> {t("planner.addDay")}
                  </button>
                </div>
                <div className="organizer-body">
                  {selectedDays[activeManualDay]?.length ? (
                    selectedDays[activeManualDay].map((id, i) => {
                      const d = destinationsById.get(id);
                      if (!d) return null;
                      const stop = {
                        ...d,
                        images: d.images,
                        arrival_time: null,
                        departure_time: null,
                        visit_duration_minutes: d.visit_duration_hours
                          ? d.visit_duration_hours * 60
                          : null,
                        entrance_fee_total:
                          d.admission_fee?.price_per_person == null
                            ? null
                            : d.admission_fee.price_per_person *
                              Number(manualForm.travelers),
                      };
                      return (
                        <div key={id}>
                          <StopCard
                            stop={stop}
                            index={i}
                            manual
                            onMove={(direction) =>
                              moveDestination(activeManualDay, i, direction)
                            }
                            onRemove={() =>
                              removeDestination(activeManualDay, i)
                            }
                          />
                          {i < selectedDays[activeManualDay].length - 1 && (
                            <div className="planned-connector">
                              <span />
                              <span className="planned-line" />
                              <span />
                              <small>
                                OSRM route will connect these destinations
                              </small>
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div className="organizer-empty">
                      <MapPin size={25} />
                      <strong>{t("planner.yourDayWaiting")}</strong>
                      <span>
                        {t("planner.chooseDestinations", {
                          day: activeManualDay + 1,
                        })}
                      </span>
                    </div>
                  )}
                </div>
                {selectedDays.length > 1 && (
                  <div className="organizer-bottom">
                    <span>
                      {t("planner.selectedAcrossDays", {
                        count: selectedIds.length,
                        days: selectedDays.length,
                      })}
                    </span>
                    <button
                      className="remove-day-button"
                      onClick={() => removeDay(activeManualDay)}
                    >
                      <Trash2 size={14} /> {t("planner.removeDay")}
                    </button>
                  </div>
                )}
              </div>
              <div className="form-divider" />
              <div className="form-section-title">
                <span className="step-number">3</span>
                <div>
                  <h3>{t("planner.tripPreferences")}</h3>
                  <p>{t("planner.tripPreferencesDescription")}</p>
                </div>
              </div>
              <div className="preferences-grid">
                <Field label={t("planner.tripTitle")}>
                  <input
                    value={manualForm.title}
                    onChange={(e) => updateManual("title", e.target.value)}
                    placeholder={t("planner.tripTitlePlaceholder")}
                  />
                </Field>
                <Field label={t("planner.transportation")}>
                  <select
                    value={manualForm.method}
                    onChange={(e) => updateManual("method", e.target.value)}
                  >
                    {methods.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t("planner.travelers")}>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={manualForm.travelers}
                    onChange={(e) => updateManual("travelers", e.target.value)}
                  />
                </Field>
                <Field label="Budget limit (JPY)">
                  <input
                    type="number"
                    min="0"
                    value={manualForm.budget}
                    onChange={(e) => updateManual("budget", e.target.value)}
                    placeholder="No limit"
                  />
                </Field>
                <Field label="Include hotels in this plan?">
                  <span className="planner-checkbox-field">
                    <input
                      type="checkbox"
                      checked={manualForm.includeHotels}
                      onChange={(e) => updateManual("includeHotels", e.target.checked)}
                    />
                    <span>Include hotel recommendations and accommodation costs</span>
                  </span>
                </Field>
                <Field label={t("planner.currency")}>
                  <input value="JPY" readOnly aria-readonly="true" />
                </Field>
                <Field label={t("planner.startDate")}>
                  <input
                    type="date"
                    value={manualForm.startDate}
                    onChange={(e) => updateManual("startDate", e.target.value)}
                  />
                </Field>
              </div>
              <div className="planner-submit-row">
                <div>
                  <strong>
                    {t("planner.destinationsSelected", {
                      count: selectedIds.length,
                    })}
                  </strong>
                  <span>{t("planner.routeCalculationNote")}</span>
                </div>
                <button
                  className="button button-primary submit-button"
                  onClick={submitManual}
                  disabled={loading || !selectedIds.length}
                >
                  {loading ? (
                    <>
                      <LoaderCircle className="spin" size={17} />
                      {t("planner.buildingItinerary")}
                    </>
                  ) : (
                    <>
                      <RouteIcon size={17} />
                      {t("planner.generateManual")}
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="planner-content ai-form-content">
              <div className="ai-form-banner">
                <div className="ai-banner-icon">
                  <Sparkles size={23} />
                </div>
                <div>
                  <strong>{t("planner.aiBannerTitle")}</strong>
                  <p>{t("planner.aiBannerDescription")}</p>
                </div>
              </div>
              <div className="form-section-title">
                <span className="step-number ai-step">1</span>
                <div>
                  <h3>{t("planner.whereGoing")}</h3>
                  <p>{t("planner.aiScopeDescription")}</p>
                </div>
              </div>
              <div className="preferences-grid ai-grid">
                <Field label={t("planner.searchBy")}>
                  <select
                    value={aiForm.scopeType}
                    onChange={(e) => {
                      setAiForm((previous) => ({
                        ...previous,
                        scopeType: e.target.value,
                        scope: "",
                      }));
                    }}
                    disabled={locationLoading}
                  >
                    <option value="region">{t("planner.region")}</option>
                    <option value="city">{t("planner.city")}</option>
                  </select>
                </Field>

                <Field
                  label={
                    aiForm.scopeType === "region"
                      ? t("planner.selectRegion")
                      : t("planner.selectCity")
                  }
                >
                  <select
                    value={aiForm.scope}
                    onChange={(e) => updateAI("scope", e.target.value)}
                    disabled={locationLoading}
                  >
                    <option value="">
                      {locationLoading
                        ? t("planner.loadingLocations")
                        : aiForm.scopeType === "region"
                          ? t("planner.selectRegion")
                          : t("planner.selectCity")}
                    </option>
                        
                    {aiForm.scopeType === "region"
                      ? regionOptions.map((region) => (
                          <option key={region.id} value={region.id}>
                            {region.name}
                          </option>
                        ))
                      : cityOptions.map((location) => (
                          <option key={location.id} value={location.city}>
                            {location.city}
                          </option>
                        ))}
                  </select>
                </Field>
                <Field label={t("planner.numberOfDays")}>
                  <input
                    type="number"
                    min="1"
                    max="14"
                    value={aiForm.days}
                    onChange={(e) => updateAI("days", e.target.value)}
                  />
                </Field>
                <Field label="Start date (optional)">
                  <input
                    type="date"
                    value={aiForm.startDate}
                    onChange={(e) => updateAI("startDate", e.target.value)}
                  />
                </Field>
              </div>
              <div className="form-divider" />
              <div className="form-section-title">
                <span className="step-number ai-step">2</span>
                <div>
                  <h3>{t("planner.travelPreferences")}</h3>
                  <p>{t("planner.travelPreferencesDescription")}</p>
                </div>
              </div>
              <div className="preferences-grid ai-grid">
                <Field label={t("planner.totalBudget")}>
                  <input
                    type="number"
                    min="0"
                    value={aiForm.budget}
                    onChange={(e) => updateAI("budget", e.target.value)}
                    placeholder="250000"
                  />
                </Field>
                <Field label={t("planner.currency")}>
                  <input value="JPY" readOnly aria-readonly="true" />
                </Field>
                <Field label={t("planner.transportation")}>
                  <select
                    value={aiForm.method}
                    onChange={(e) => updateAI("method", e.target.value)}
                  >
                    {methods.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t("planner.season")}>
                  <input
                    value={aiForm.season}
                    onChange={(e) => updateAI("season", e.target.value)}
                    placeholder={t("planner.seasonPlaceholder")}
                  />
                </Field>
                <Field label={t("planner.travelers")}>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={aiForm.travelers}
                    onChange={(e) => updateAI("travelers", e.target.value)}
                  />
                </Field>
                <Field label="Include hotels in this plan?">
                  <span className="planner-checkbox-field">
                    <input
                      type="checkbox"
                      checked={aiForm.includeHotels}
                      onChange={(e) => updateAI("includeHotels", e.target.checked)}
                    />
                    <span>Include hotel recommendations and accommodation costs</span>
                  </span>
                </Field>
              </div>
              <div className="ai-budget-note">
                <Info size={16} />
                <span>{t("planner.budgetNote")}</span>
              </div>
              <div className="planner-submit-row">
                <div>
                  <strong>{t("planner.readyToDiscover")}</strong>
                  <span>{t("planner.aiGenerationNote")}</span>
                </div>
                <button
                  className="button button-primary ai-submit-button"
                  onClick={submitAI}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <LoaderCircle className="spin" size={17} />
                      {t("planner.creatingTrip")}
                    </>
                  ) : (
                    <>
                      <Sparkles size={17} />
                      {t("planner.generateAI")}
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
          </section>
        </div>
        <section className="how-it-works">
          <div className="section-heading">
            <div>
              <span className="eyebrow">{t("planner.fromIdeasToRoad")}</span>
              <h2>{t("planner.yourRouteMadeClear")}</h2>
            </div>
          </div>
          <div className="how-grid">
            <article>
              <span className="how-icon">
                <MapPin size={20} />
              </span>
              <strong>{t("planner.choosePlaces")}</strong>
              <p>{t("planner.choosePlacesDescription")}</p>
            </article>
            <article>
              <span className="how-icon">
                <RouteIcon size={20} />
              </span>
              <strong>{t("planner.seeRoadRoutes")}</strong>
              <p>{t("planner.seeRoadRoutesDescription")}</p>
            </article>
            <article>
              <span className="how-icon">
                <CalendarDays size={20} />
              </span>
              <strong>{t("planner.travelDayByDay")}</strong>
              <p>{t("planner.travelDayByDayDescription")}</p>
            </article>
          </div>
        </section>
      </main>
    </div>
  );
}
