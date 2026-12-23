import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { fetchAllDestinations } from "../../reducers/DestinationSlice";
import { selectAllDestinations } from "../../selectors/DestinationSelector";

import "./Favorites.css";

const API_URL = import.meta.env.VITE_API_URL || "";

const Favorites = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const destinations = useSelector(selectAllDestinations) || [];

  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    dispatch(fetchAllDestinations());
  }, [dispatch]);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      navigate("/login");
      return;
    }

    const loadFavorites = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/api/favorites/`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.status === 401 || response.status === 403) {
          navigate("/login");
          return;
        }

        if (!response.ok) {
          throw new Error(t("ui.failedLoadFavorites"));
        }

        const data = await response.json();
        setFavorites(Array.isArray(data) ? data : data.results || []);
      } catch (err) {
        console.error("Favorites loading error:", err);
        setError(err.message || t("ui.genericError"));
      } finally {
        setLoading(false);
      }
    };

    loadFavorites();
  }, [navigate]);

  const getDestinationId = (favorite) => {
    const destination = favorite?.destination;

    if (typeof destination === "object" && destination !== null) {
      return destination.id;
    }

    return destination ?? favorite?.destination_id;
  };

  const favoriteDestinations = useMemo(() => {
    return favorites
      .map((favorite) => {
        const destinationId = Number(getDestinationId(favorite));

        const destination =
          typeof favorite.destination === "object" &&
          favorite.destination !== null
            ? favorite.destination
            : destinations.find((item) => Number(item.id) === destinationId);

        if (!destination) return null;

        return {
          ...destination,
          favoriteId: favorite.id,
        };
      })
      .filter(Boolean);
  }, [favorites, destinations]);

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

  const getCategoryNames = (destination) => {
    return (destination.categories || [])
      .map((category) =>
        typeof category === "string" ? category : category?.name,
      )
      .filter(Boolean);
  };

  const removeFavorite = async (favoriteId) => {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      navigate("/login");
      return;
    }

    try {
      setRemovingId(favoriteId);

      const response = await fetch(`${API_URL}/api/favorites/${favoriteId}/`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(t("ui.removeFavoriteFailed"));
      }

      setFavorites((previous) =>
        previous.filter((favorite) => favorite.id !== favoriteId),
      );
    } catch (err) {
      console.error("Remove favorite error:", err);
      window.alert(err.message || t("ui.genericError"));
    } finally {
      setRemovingId(null);
    }
  };

  if (loading) {
    return (
      <main className="favorites-page container">
        <div className="favorites-status">
          <i className="fa-solid fa-spinner fa-spin"></i>
          <p>{t("ui.loadingFavorites")}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="favorites-page container">
      <section className="favorites-hero">
        <div className="favorites-hero-content">
          <span className="favorites-eyebrow">
            <i className="fa-solid fa-heart"></i>
            {t("ui.yourCollection")}
          </span>
          <h1>{t("ui.myFavoriteDestinations")}</h1>
          <p>{t("ui.favoritesDescription")}</p>
        </div>

        <div className="favorites-hero-icon">
          <i className="fa-solid fa-heart"></i>
        </div>
      </section>

      <div className="favorites-heading">
        <div>
          <h2>{t("ui.savedDestinations")}</h2>
          <p>
            {favoriteDestinations.length}{" "}
            {favoriteDestinations.length === 1
              ? t("ui.destinationSingular")
              : t("ui.destinationPlural")}{" "}
            {t("ui.saved")}
          </p>
        </div>

        <Link to="/destinations" className="favorites-browse-link">
          <i className="fa-solid fa-compass"></i>
          {t("ui.exploreDestinations")}
        </Link>
      </div>

      {error ? (
        <div className="favorites-empty-state">
          <i className="fa-solid fa-triangle-exclamation"></i>
          <h3>{t("ui.somethingWentWrong")}</h3>
          <p>{error}</p>
          <button type="button" onClick={() => window.location.reload()}>
            {t("ui.tryAgain")}
          </button>
        </div>
      ) : favoriteDestinations.length === 0 ? (
        <div className="favorites-empty-state">
          <i className="fa-regular fa-heart"></i>
          <h3>{t("ui.noFavoritesYet")}</h3>

          <p>{t("ui.noFavoritesDescription")}</p>

          <Link to="/destinations">
            {t("ui.exploreDestinations")}
            <i className="fa-solid fa-arrow-right"></i>
          </Link>
        </div>
      ) : (
        <section className="favorites-grid">
          {favoriteDestinations.map((destination) => {
            const imageUrl = getDestinationImage(destination);
            const categories = getCategoryNames(destination);

            return (
              <article className="favorites-card" key={destination.favoriteId}>
                <button
                  type="button"
                  className="favorites-remove-button"
                  onClick={() => removeFavorite(destination.favoriteId)}
                  disabled={removingId === destination.favoriteId}
                  aria-label={t("ui.removeFromFavorites")}
                  title={t("ui.removeFromFavorites")}
                >
                  {removingId === destination.favoriteId ? (
                    <i className="fa-solid fa-spinner fa-spin"></i>
                  ) : (
                    <i className="fa-solid fa-heart"></i>
                  )}
                </button>

                <Link
                  to={`/destinations/${destination.id}`}
                  className="favorites-image-link"
                >
                  <div className="favorites-card-image">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={destination.name || "Destination"}
                        loading="lazy"
                      />
                    ) : (
                      <div className="favorites-image-placeholder">
                        <i className="fa-regular fa-image"></i>
                        <span>{t("ui.noImageAvailable")}</span>
                      </div>
                    )}

                    <span className="favorites-location">
                      <i className="fa-solid fa-location-dot"></i>
                      {destination.location?.town ||
                        destination.location?.region?.name ||
                        t("ui.japan")}
                    </span>
                  </div>
                </Link>

                <div className="favorites-card-body">
                  <h3>{destination.name}</h3>

                  <p className="favorites-description">
                    {destination.description ||
                      t("ui.defaultDestinationDescription")}
                  </p>

                  {categories.length > 0 && (
                    <div className="favorites-categories">
                      {categories.slice(0, 2).map((category) => (
                        <span key={category}>{category}</span>
                      ))}
                    </div>
                  )}

                  <Link
                    to={`/destinations/${destination.id}`}
                    className="favorites-details-link"
                  >
                    {t("ui.viewDetails")}
                    <i className="fa-solid fa-arrow-right"></i>
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
};

export default Favorites;
