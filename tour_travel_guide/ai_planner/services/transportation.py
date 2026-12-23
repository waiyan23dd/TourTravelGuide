from transportations.models import Transportation


def recommend_transportation(location, distance_km, preferences):
    """Use only transportation rows actually registered for this location."""
    preferred = list(preferences or [])
    if distance_km <= 2 and (not preferred or "BIKE" in preferred):
        return {"type": "WALKING", "name": "Walking", "database_id": None, "reason": "Short-distance option; walking is not stored as a transport provider in this database."}
    rows = Transportation.objects.filter(location=location)
    if preferred:
        rows = rows.filter(type__in=preferred)
    rows = list(rows.order_by("price", "id"))
    if not rows:
        return {"type": None, "name": None, "database_id": None, "reason": "No matching transportation provider is registered for this location."}
    # Prefer ground transport; airplane is intentionally not selected for local attraction-to-attraction legs.
    priority = {"BUS": 0, "CAR": 1, "TRAIN": 2, "BIKE": 3, "AIRPLANE": 9}
    selected = min(rows, key=lambda row: (priority.get(row.type, 8), float(row.price)))
    return {"type": selected.type, "name": selected.get_type_display(), "database_id": selected.id, "catalog_price": str(selected.price), "reason": "Selected from transportation providers registered for this location. Catalog price is shown as supplied; its pricing unit must be confirmed before adding it to trip totals."}
