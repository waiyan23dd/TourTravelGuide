import { Link } from "react-router-dom";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";

import { fetchAllDestinations } from "../reducers/DestinationSlice";
import { fetchHotels } from "../reducers/HotelSlice";

import "../assets/css/Home.css";
import Footer from "../components/layout/Footer";
import Hero from "./layout/Hero";
const Home = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const API_URL = import.meta.env.VITE_API_URL || "";
  const destinations = useSelector((state) => state.destination.destinations);

  const destinationLoading = useSelector((state) => state.destination.loading);

  const hotels = useSelector((state) => state.hotel.hotels);

  const hotelLoading = useSelector((state) => state.hotel.loading);

  useEffect(() => {
    dispatch(fetchAllDestinations());
    dispatch(fetchHotels());
  }, [dispatch]);

  const getImageUrl = (url) => {
    if (!url) return "/img/default_destination.png";

    if (url.startsWith("http")) return url;

    return `${API_URL}${url}`;
  };

  const getDestinationImage = (destination) => {
    const image = destination.images?.[0];

    if (!image) return "";

    const imagePath = typeof image === "string" ? image : image.image || "";

    if (!imagePath) return "";

    // Return full URL if already absolute
    if (imagePath.startsWith("http")) {
      return imagePath;
    }

    // Convert relative media path to full URL
    return `${API_URL}${imagePath.startsWith("/") ? "" : "/"}${imagePath}`;
  };

  const getHotelImage = (hotel) => {
    const image = hotel.images?.[0];

    const imageUrl =
      image?.image || image?.image_url || image?.url || image?.imageUrl;

    return imageUrl ? getImageUrl(imageUrl) : "/img/default_hotel.png";
  };

  const getHotelPrice = (hotel) => {
    const prices = hotel.available_rooms
      ?.map((room) => Number(room.price))
      .filter((price) => Number.isFinite(price));

    return prices?.length ? Math.min(...prices) : null;
  };

  return (
    <div className="home">
      {/* =========================
                 CAROUSEL
            ========================= */}
      <Hero></Hero>

      {/* Popular Destinations */}
      <section className="popular-destinations py-5">
        <div className="container">
          <div className="section-heading text-center mb-5">
            <span className="section-label">{t("home.popular")}</span>

            <h2>{t("home.popular")}</h2>

            <p>{t("home.popularDescription")}</p>
          </div>

          <div className="row g-4">
            {destinationLoading ? (
              <div className="col-12 text-center">
                <div className="spinner-border text-danger"></div>
                <p className="mt-2">{t("home.loadingDestinations")}</p>
              </div>
            ) : destinations?.length > 0 ? (
              destinations.slice(0, 3).map((destination) => {
                const detailPath = `/destinations/${destination.id}`;
                const categoryNames = destination.categories
                  ?.map((cat) => cat?.name)
                  .filter(Boolean);

                return (
                  <div className="col-lg-4 col-md-6" key={destination.id}>
                    <div
                      className="destination-home-card"
                      role="link"
                      tabIndex={0}
                      style={{ cursor: "pointer" }}
                      onClick={() => navigate(detailPath)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          navigate(detailPath);
                        }
                      }}
                    >
                      <div className="destination-home-image">
                        <img
                          src={getDestinationImage(destination)}
                          alt={destination.name}
                          loading="eager"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src =
                              "/img/default_destination.png";
                          }}
                        />
                      </div>

                      <div className="destination-home-body">
                        <h3>{destination.name}</h3>
                        <div className="destination-detail-category-home border-danger">
                          {categoryNames?.length > 0 ? (
                            categoryNames.map((name, idx) => (
                              <span
                                key={`${destination.id}-cat-${idx}`}
                                className="badge text-white me-1"
                              >
                                {name}
                              </span>
                            ))
                          ) : (
                            <span>
                              {t("home.defaultDestinationDescription")}
                            </span>
                          )}
                        </div>
                        <div className="destination-home-actions">
                          <span className="destination-location">
                            <i className="fa-solid fa-location-dot"></i>
                            {console.log(destination.location.region.name)}
                            {destination.location?.region?.name ||
                              t("home.locationUnavailable")}
                          </span>
                          <Link
                            to={detailPath}
                            className="mx-2 btn btn-outline-danger destination-explore-btn"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {t("home.explore")}
                            <i className="fa-solid fa-arrow-right ms-2"></i>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-12 text-center">
                <p>{t("ui.noDestinationsAvailable")}</p>
              </div>
            )}
          </div>

          <div className="text-center mt-5">
            <Link to="/destinations" className="btn btn-danger px-4">
              {t("home.viewAllDestinations")}
              <i className="fa-solid fa-arrow-right ms-2"></i>
            </Link>
          </div>
        </div>
      </section>

      {/* Seasonal Events */}
      <section className="seasonal-section py-5">
        <div className="container">
          <div className="section-heading text-center mb-4">
            <span className="section-label">{t("home.seasonalLabel")}</span>

            <h2>{t("home.seasonalTitle")}</h2>

            <p>{t("home.seasonalDescription")}</p>
          </div>

          <div className="row g-4">
            {/* Spring */}
            <div className="col-lg-3 col-md-6">
              <div className="season-card">
                <img
                  src="https://images.unsplash.com/photo-1522383225653-ed111181a951?auto=format&fit=crop&w=700&q=80"
                  alt={t("home.spring")}
                  loading="lazy"
                />

                <div className="season-overlay">
                  <div className="season-icon">
                    <i className="fa-solid fa-seedling"></i>
                  </div>

                  <h3>{t("home.spring")}</h3>
                  <p>{t("home.springDescription")}</p>

                  <Link to="/destinations" className="season-link">
                    {t("home.exploreSpring")}
                    <i className="fa-solid fa-arrow-right ms-2"></i>
                  </Link>
                </div>
              </div>
            </div>

            {/* Summer */}
            <div className="col-lg-3 col-md-6">
              <div className="season-card">
                <img
                  src="https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=700&q=80"
                  alt={t("home.summer")}
                  loading="lazy"
                />

                <div className="season-overlay">
                  <div className="season-icon">
                    <i className="fa-solid fa-sun"></i>
                  </div>

                  <h3>{t("home.summer")}</h3>
                  <p>{t("home.summerDescription")}</p>

                  <Link to="/destinations" className="season-link">
                    {t("home.exploreSummer")}
                    <i className="fa-solid fa-arrow-right ms-2"></i>
                  </Link>
                </div>
              </div>
            </div>

            {/* Autumn */}
            <div className="col-lg-3 col-md-6">
              <div className="season-card">
                <img
                  src="https://images.unsplash.com/photo-1476673160081-cf065607f449?auto=format&fit=crop&w=700&q=80"
                  alt={t("home.autumn")}
                  loading="lazy"
                />

                <div className="season-overlay">
                  <div className="season-icon">
                    <i className="fa-solid fa-leaf"></i>
                  </div>

                  <h3>{t("home.autumn")}</h3>
                  <p>{t("home.autumnDescription")}</p>

                  <Link to="/destinations" className="season-link">
                    {t("home.exploreAutumn")}
                    <i className="fa-solid fa-arrow-right ms-2"></i>
                  </Link>
                </div>
              </div>
            </div>

            {/* Winter */}
            <div className="col-lg-3 col-md-6">
              <div className="season-card">
                <img
                  src="https://images.unsplash.com/photo-1480796927426-f609979314bd?auto=format&fit=crop&w=700&q=80"
                  alt={t("home.winter")}
                  loading="eager"
                />

                <div className="season-overlay">
                  <div className="season-icon">
                    <i className="fa-solid fa-snowflake"></i>
                  </div>

                  <h3>{t("home.winter")}</h3>
                  <p>{t("home.winterDescription")}</p>

                  <Link to="/destinations" className="season-link">
                    {t("home.exploreWinter")}
                    <i className="fa-solid fa-arrow-right ms-2"></i>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Travel With Us */}
      <section className="why-travel-section py-5">
        <div className="container">
          <div className="section-heading text-center mb-5">
            <span className="section-label">{t("home.whyLabel")}</span>

            <h2>{t("home.whyTitle")}</h2>
            <p>{t("home.whyDescription")}</p>
          </div>

          <div className="row g-4">
            <div className="col-lg-3 col-md-6">
              <div className="feature-card text-center">
                <div className="feature-icon">
                  <i className="fa-solid fa-map-location-dot"></i>
                </div>

                <h3>{t("home.discoverPlaces")}</h3>
                <p>{t("home.discoverPlacesDescription")}</p>
              </div>
            </div>

            <div className="col-lg-3 col-md-6">
              <div className="feature-card text-center">
                <div className="feature-icon">
                  <i className="fa-solid fa-hotel"></i>
                </div>

                <h3>{t("home.findHotels")}</h3>
                <p>{t("home.findHotelsDescription")}</p>
              </div>
            </div>

            <div className="col-lg-3 col-md-6">
              <div className="feature-card text-center">
                <div className="feature-icon">
                  <i className="fa-solid fa-calendar-check"></i>
                </div>

                <h3>{t("home.planTrip")}</h3>
                <p>{t("home.planTripDescription")}</p>
              </div>
            </div>

            <div className="col-lg-3 col-md-6">
              <div className="feature-card text-center">
                <div className="feature-icon">
                  <i className="fa-solid fa-heart"></i>
                </div>

                <h3>{t("home.saveFavorites")}</h3>
                <p>{t("home.saveFavoritesDescription")}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Hotels */}
      <section className="featured-hotels py-5">
        <div className="container">
          <div className="section-heading text-center mb-5">
            <span className="section-label">{t("home.findStay")}</span>

            <h2>{t("home.featuredHotels")}</h2>
            <p>{t("home.featuredHotelsDescription")}</p>
          </div>

          <div className="row g-4">
            {hotelLoading ? (
              <div className="col-12 text-center">
                <div className="spinner-border text-danger"></div>
                <p className="mt-2">{t("home.loadingHotels")}</p>
              </div>
            ) : hotels?.length > 0 ? (
              hotels.slice(0, 3).map((hotel) => {
                const price = getHotelPrice(hotel);

                return (
                  <div className="col-lg-4 col-md-6" key={hotel.id}>
                    <div className="hotel-home-card">
                      <div className="hotel-home-image">
                        <img
                          src={getHotelImage(hotel)}
                          alt={hotel.name}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src =
                              "/img/default_destination.png";
                          }}
                        />

                        {price !== null && (
                          <span className="hotel-price">
                            {t("home.from")} ¥{price.toLocaleString()}
                          </span>
                        )}
                      </div>

                      <div className="hotel-home-body">
                        <h3>{hotel.name}</h3>

                        <p>
                          <i className="fa-solid fa-location-dot"></i>
                          {hotel.location?.town ||
                            hotel.location?.region?.name ||
                            t("home.locationUnavailable")}
                        </p>

                        <Link
                          to="/hotels"
                          className="btn btn-home-primary w-100"
                        >
                          {t("home.viewHotel")}
                          <i className="fa-solid fa-arrow-right ms-2"></i>
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-12 text-center">
                <p>{t("ui.noHotelsAvailable")}</p>
              </div>
            )}
          </div>

          <div className="text-center mt-5">
            <Link to="/hotels" className="btn btn-outline-danger px-4">
              {t("home.viewAllHotels")}
              <i className="fa-solid fa-arrow-right ms-2"></i>
            </Link>
          </div>
        </div>
      </section>

      {/* Trip Planner */}
      <section className="trip-planner-section py-5">
        <div className="container">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <div className="planner-content">
                <span className="section-label">{t("home.planJourney")}</span>

                <h2>{t("home.plannerTitle")}</h2>
                <p>{t("home.plannerDescription")}</p>

                <div className="planner-features">
                  <div className="planner-feature">
                    <div className="planner-feature-icon">
                      <i className="fa-solid fa-location-dot"></i>
                    </div>

                    <div>
                      <h4>{t("home.chooseDestinations")}</h4>
                      <p>{t("home.chooseDestinationsDescription")}</p>
                    </div>
                  </div>

                  <div className="planner-feature">
                    <div className="planner-feature-icon">
                      <i className="fa-solid fa-calendar-days"></i>
                    </div>

                    <div>
                      <h4>{t("home.organizeSchedule")}</h4>
                      <p>{t("home.organizeScheduleDescription")}</p>
                    </div>
                  </div>

                  <div className="planner-feature">
                    <div className="planner-feature-icon">
                      <i className="fa-solid fa-heart"></i>
                    </div>

                    <div>
                      <h4>{t("home.keepFavorites")}</h4>
                      <p>{t("home.keepFavoritesDescription")}</p>
                    </div>
                  </div>
                </div>

                <Link to="/planner" className="btn btn-danger px-4 mt-3">
                  {t("home.startPlanning")}
                  <i className="fa-solid fa-arrow-right ms-2"></i>
                </Link>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="planner-image">
                <img
                  src="https://images.unsplash.com/photo-1528164344705-47542687000d?auto=format&fit=crop&w=1000&q=80"
                  alt="Japan travel"
                  loading="lazy"
                />

                <div className="planner-image-card">
                  <i className="fa-solid fa-route"></i>

                  <div>
                    <strong>{t("home.yourJourney")}</strong>
                    <span>{t("ui.tokyoOkayama")}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Home CTA */}
      <section className="home-cta-section">
        <div className="home-cta-overlay">
          <div className="container">
            <div className="home-cta-content text-center">
              <span className="section-label">{t("home.adventure")}</span>

              <h2>{t("home.readyTitle")}</h2>
              <p>{t("home.readyDescription")}</p>

              <div className="home-cta-buttons">
                <Link to="/destinations" className="btn cta-primary-button">
                  {t("home.exploreDestinations")}
                  <i className="fa-solid fa-arrow-right ms-2"></i>
                </Link>

                <Link to="/planner" className="btn cta-secondary-button">
                  {t("home.startPlanning")}
                  <i className="fa-solid fa-route ms-2"></i>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
      <Footer></Footer>
    </div>
  );
};

export default Home;
