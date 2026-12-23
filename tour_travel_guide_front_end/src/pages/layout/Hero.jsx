import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { fetchAllDestinations } from "../../reducers/DestinationSlice";
import { fetchHotels } from "../../reducers/HotelSlice";

import "./Hero.css";

function Hero() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const hotels = useSelector((state) => state.hotel.hotels || []);
  const loading = useSelector((state) => state.hotel.loading);
  const destinations = useSelector(
    (state) => state.destination.destinations || [],
  );

  const destinationsLoading = useSelector((state) => state.destination.loading);

  const [searchType, setSearchType] = useState("hotels");
  const [destination, setDestination] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [roomType, setRoomType] = useState("");

  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      image: "/img/carousel/tokyoCity.png",
      label: t("home.hero.slides.0.label"),
      title: t("home.hero.slides.0.title"),
      description: t("home.hero.slides.0.description"),
    },
    {
      image: "/img/carousel/kurashiki-canal.webp",
      label: t("home.hero.slides.1.label"),
      title: t("home.hero.slides.1.title"),
      description: t("home.hero.slides.1.description"),
    },
    {
      image: "/img/carousel/okayama-castle.jpg",
      label: t("home.hero.slides.2.label"),
      title: t("home.hero.slides.2.title"),
      description: t("home.hero.slides.2.description"),
    },
  ];

  useEffect(() => {
    if (!hotels.length) {
      dispatch(fetchHotels());
    }
  }, [dispatch, hotels.length]);
useEffect(() => {
    if (!destinations.length) {
        dispatch(fetchAllDestinations());
    }
}, [dispatch, destinations.length]);
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((previous) => (previous + 1) % slides.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [slides.length]);

  const handleSearch = () => {
    if (!destination) {
      alert(t("home.hero.selectDestination"));
      return;
    }

    if (minPrice && Number(minPrice) < 0) {
      alert(t("home.hero.negativeMin"));
      return;
    }

    if (maxPrice && Number(maxPrice) < 0) {
      alert(t("home.hero.negativeMax"));
      return;
    }

    if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
      alert(t("home.hero.invalidPrice"));
      return;
    }

    const filteredHotels = hotels.filter((hotel) => {
      const town = hotel.location?.town || "";
      const region = hotel.location?.region?.name || "";
      const searchLocation = destination.toLowerCase();

      return (
        town.toLowerCase().includes(searchLocation) ||
        region.toLowerCase().includes(searchLocation)
      );
    });

    navigate("/hotels", {
      state: {
        searchResults: filteredHotels,
        searchFilters: {
          destination,
          minPrice,
          maxPrice,
          roomType,
        },
      },
    });
  };

  return (
    <section className="home-hero-container">
      <div className="home-hero">
        {slides.map((slide, index) => (
          <div
            key={index}
            className={`home-hero-slide ${
              currentSlide === index ? "home-hero-slide--active" : ""
            }`}
            style={{
              backgroundImage: `url("${slide.image}")`,
            }}
          >
            <div className="home-hero-overlay"></div>

            <div className="home-hero-content">
              <span className="home-hero-label">{slide.label}</span>

              <h1>{slide.title}</h1>

              <p>{slide.description}</p>

              <button
                className="home-hero-explore-btn"
                onClick={() => navigate("/destinations")}
              >
                <i className="fa-solid fa-compass me-2"></i>
                {t("home.hero.explore")}
              </button>
            </div>
          </div>
        ))}

        <div className="home-hero-indicators">
          {slides.map((_, index) => (
            <button
              key={index}
              className={
                currentSlide === index ? "home-hero-indicator--active" : ""
              }
              onClick={() => setCurrentSlide(index)}
            ></button>
          ))}
        </div>
      </div>

      <div className="home-hero-booking-card">
        <div className="home-hero-booking-tabs">
          <span className="home-hero-active-tab">
            <i className="fa-solid fa-hotel me-2"></i>
            {t("home.hero.hotels")}
          </span>

          <span>
            <i className="fa-solid fa-map-location-dot me-2"></i>
            {t("home.hero.destinations")}
          </span>
        </div>

        <div className="home-hero-booking-details">
          <div className="home-hero-booking-item home-hero-destination-item">
            <label>{t("home.hero.destination")}</label>

            <div className="home-hero-booking-input">
              <i className="fa-solid fa-location-dot"></i>

              <select
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
              >
                <option value="">{t("home.hero.chooseDestination")}</option>
                <option value="Tokyo">Tokyo</option>
                <option value="Okayama">Okayama</option>
              </select>
            </div>
          </div>

          <div className="home-hero-booking-item">
            <label>{t("home.hero.minimumPrice")}</label>

            <div className="home-hero-booking-input">
              <i className="fa-solid fa-money-bill"></i>

              <input
                type="number"
                placeholder={t("home.hero.minPrice")}
                min="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
              />
            </div>
          </div>

          <div className="home-hero-booking-item">
            <label>{t("home.hero.maximumPrice")}</label>

            <div className="home-hero-booking-input">
              <i className="fa-solid fa-money-bill-wave"></i>

              <input
                type="number"
                placeholder={t("home.hero.maxPrice")}
                min="0"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </div>
          </div>

          <div className="home-hero-booking-item">
            <label>{t("home.hero.roomType")}</label>

            <div className="home-hero-booking-input">
              <i className="fa-solid fa-bed"></i>

              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
              >
                <option value="">{t("home.hero.allRoomTypes")}</option>
                <option value="1">Single Room</option>
                <option value="2">Double Room</option>
                <option value="3">Twin Room</option>
                <option value="4">Standard / Western Hotel</option>
                <option value="5">Japanese Room (Washitsu)</option>
                <option value="6">Ryokan</option>
                <option value="7">Minshuku</option>
                <option value="8">Capsule Hotel</option>
                <option value="9">Shukubo</option>
                <option value="10">single</option>
              </select>
            </div>
          </div>

          <button
            className="home-hero-search-btn"
            onClick={handleSearch}
            disabled={loading}
          >
            <i className="fa-solid fa-magnifying-glass me-2"></i>
            {loading ? t("home.hero.loading") : t("home.hero.search")}
          </button>
        </div>
      </div>
    </section>
  );
}

export default Hero;
