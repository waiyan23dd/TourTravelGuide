import { useState } from "react";
import {
  ArrowDown,
  CarFront,
  Bike,
  Footprints,
  BusFront,
  TrainFront,
  Clock3,
  Route,
  ChevronDown,
  ChevronUp,
  LoaderCircle,
  MapPinned,
  Wallet,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import RouteMap from "./RouteMap";
import { planningAPI } from "../../api/planningAPI";
import {
  formatDistance,
  formatDuration,
  moneyRange,
  fareBasisLabel,
  METHOD_LABEL,
  PROFILE_BY_METHOD,
  unwrap,
} from "./utils";

const MethodIcon = ({ method, size = 17 }) => {
  const Icon =
    method === "WALK" ? Footprints
      : method === "BIKE" ? Bike
        : method === "BUS" ? BusFront
          : method === "TRAIN" ? TrainFront
            : CarFront;
  return <Icon size={size} />;
};

export default function RouteConnector({
  leg,
  from,
  to,
  method = "CAR",
  onError,
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [alternatives, setAlternatives] = useState([]);
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(false);
  const legMethod = leg?.transportation?.type || method;
  const profile =
    leg?.routing_profile || PROFILE_BY_METHOD[legMethod] || PROFILE_BY_METHOD[method] || "driving";
  const routes = alternatives.length
    ? alternatives
    : leg?.geometry
      ? [
          {
            geometry: leg.geometry,
            distance: Number(leg.distance_meters ?? Number(leg.distance_km || 0) * 1000),
            duration: Number(leg.duration_seconds ?? Number(leg.duration_minutes || 0) * 60),
            legs: [],
          },
        ]
      : [];
  const active = routes[selected] || routes[0];
  const distanceKm =
    active?.distance != null
      ? Number(active.distance) / 1000
      : Number(leg?.distance_km || 0);
  const durationMin =
    active?.duration != null
      ? Number(active.duration) / 60
      : Number(leg?.duration_minutes || 0);
  const fare = leg?.transportation_fare;
  const fareCurrency = fare?.currency || "JPY";
  const fareAmount = fare?.available
    ? moneyRange(fare.total_min, fare.total_max, fareCurrency)
    : t("planner.fareUnavailable");

  const compare = async () => {
    setExpanded(true);
    if (alternatives.length) return;
    if (!from?.destination_id || !to?.destination_id) return;
    setLoading(true);
    try {
      const result = unwrap(
        await planningAPI.previewRoute(
          [from.destination_id, to.destination_id],
          profile,
        ),
      );
      setAlternatives(result.routes || []);
      setSelected(0);
    } catch (error) {
      onError?.(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="route-connector">
      <div className="route-connector-rail">
        <span className="rail-dot" />
        <span className="rail-line" />
        <span className="rail-dot rail-dot-end" />
      </div>
      <div className="route-connector-content">
        <div className="route-between-label">
          <span>{t("planner.travelToNextStop")}</span>
          <span className="route-source">
            <span className="source-pulse" /> {t("planner.osrmRoute")}
          </span>
        </div>
        <div className="route-summary-card">
          <div className="route-summary-top">
            <div className="route-metric">
              <Route size={16} />
              <strong>{formatDistance(distanceKm)}</strong>
              <small>{t("planner.distance")}</small>
            </div>
            <div className="route-metric">
              <Clock3 size={16} />
              <strong>{formatDuration(durationMin)}</strong>
              <small>{t("planner.estimatedTravel")}</small>
            </div>
            <div className="route-metric">
              <MethodIcon method={legMethod} />
              <strong>
                {METHOD_LABEL[legMethod] || (legMethod === "UNPRICED" ? t("planner.fareUnavailable") : legMethod)}
              </strong>
              <small>{t("planner.transportation")}</small>
            </div>
          </div>
          <div className="route-endpoints">
            <span>{from?.name || leg?.from_name || t("planner.startingPoint")}</span>
            <ArrowDown size={14} />
            <span>{to?.name || leg?.to_name || t("planner.nextDestination")}</span>
          </div>
          <div className="route-fare-row">
            <Wallet size={16} />
            <div className="route-fare-copy">
              <span>{t("planner.transportationFare")}</span>
              <strong>{fareAmount}</strong>
              {fare?.available && fare?.fare_basis && (
                <small>{fareBasisLabel(fare.fare_basis, t)} · {t("planner.travelersCount", { count: fare.passengers || 1 })}</small>
              )}
            </div>
            {fare?.is_estimate ? (
              <span className="estimate-tag">{t("planner.roughFareEstimate")}</span>
            ) : fare?.available ? (
              <span className="exact-fare-tag">{t("planner.registeredFare")}</span>
            ) : null}
          </div>
          {fare?.is_estimate && fare?.estimate_basis && (
            <details className="fare-estimate-details">
              <summary>{t("planner.howEstimateCalculated")}</summary>
              <p>{fare.estimate_basis}</p>
            </details>
          )}
          {!fare?.available && fare?.reason && (
            <p className="fare-unavailable-note">{fare.reason}</p>
          )}
          {expanded && (
            <>
              {routes.length > 0 && (
                <RouteMap
                  stops={[from, to]}
                  routes={routes}
                  selectedRoute={selected}
                  height={205}
                />
              )}
              {loading && (
                <div className="route-loading">
                  <LoaderCircle className="spin" size={18} /> {t("planner.fetchingAlternativeRoutes")}
                </div>
              )}
              {routes.length > 1 && (
                <div className="alternative-list">
                  <div className="subsection-heading">
                    {t("planner.chooseRoute")} <span>{t("planner.routeOptions", { count: routes.length })}</span>
                  </div>
                  {routes.map((route, i) => (
                    <button
                      type="button"
                      className={`alternative-option ${selected === i ? "selected" : ""}`}
                      key={i}
                      onClick={() => setSelected(i)}
                    >
                      <span className="radio-dot" />
                      <span className="alternative-name">
                        {i === 0 ? t("planner.recommendedRoute") : t("planner.alternativeRoute", { number: i + 1 })}
                      </span>
                      <strong>
                        {formatDistance(Number(route.distance || 0) / 1000)}
                      </strong>
                      <small>
                        {formatDuration(Number(route.duration || 0) / 60)}
                      </small>
                    </button>
                  ))}
                </div>
              )}
              <div className="instruction-list">
                <div className="subsection-heading">
                  {t("planner.routeDirections")}{" "}
                  <span>
                    {t("planner.routeSteps", {
                      count: active?.legs?.[0]?.steps?.length || leg?.instructions?.length || 0,
                    })}
                  </span>
                </div>
                {(active?.legs?.[0]?.steps || []).length
                  ? active.legs[0].steps.map((step, i) => (
                      <div className="instruction-row" key={i}>
                        <span className="instruction-number">{i + 1}</span>
                        <span>
                          {step.name || step.ref || step.maneuver?.type || t("planner.continueRoute")}
                        </span>
                        <small>
                          {formatDistance(Number(step.distance || 0) / 1000)} ·{" "}
                          {formatDuration(Number(step.duration || 0) / 60)}
                        </small>
                      </div>
                    ))
                  : (leg?.instructions || []).map((step, i) => (
                      <div className="instruction-row" key={i}>
                        <span className="instruction-number">{i + 1}</span>
                        <span>{step.instruction}</span>
                        <small>
                          {formatDistance(step.distance_km)} ·{" "}
                          {formatDuration(step.duration_minutes)}
                        </small>
                      </div>
                    ))}
                {!active?.legs?.[0]?.steps?.length &&
                  !leg?.instructions?.length && (
                    <p className="muted-note">
                      {t("planner.noTurnInstructions")}
                    </p>
                  )}
              </div>
            </>
          )}
          <button
            type="button"
            className="route-expand"
            onClick={() => (expanded ? setExpanded(false) : compare())}
          >
            {expanded ? (
              <>
                <ChevronUp size={16} /> {t("planner.hideRouteDetails")}
              </>
            ) : (
              <>
                <MapPinned size={16} /> {t("planner.viewRouteMapAlternatives")}{" "}
                <ChevronDown size={15} />
              </>
            )}
            {loading && <LoaderCircle className="spin" size={14} />}
          </button>
        </div>
      </div>
    </div>
  );
}
