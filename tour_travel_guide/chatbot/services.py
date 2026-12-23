import json
import logging
import os

import requests

from destinations.models import Destination
from hotels.models import Hotel
from transportations.models import Transportation

logger = logging.getLogger(__name__)

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"


def _search_terms(message):
    # Keep meaningful words; Django icontains handles case-insensitive partial matching.
    stop_words = {
        "what", "where", "when", "why", "who", "how", "tell", "about",
        "please", "could", "would", "should", "can", "you", "your",
        "the", "and", "for", "with", "near", "from", "are", "is",
        "in", "on", "to", "me", "some", "recommend", "show", "find",
    }
    return list(dict.fromkeys(
        word.strip(".,!?;:()[]{}\\\"'").lower()
        for word in message.split()
        if len(word.strip(".,!?;:()[]{}\\\"'")) >= 2
        and word.strip(".,!?;:()[]{}\\\"'").lower() not in stop_words
    ))[:8]


def get_travel_context(message):
    """Return only database records relevant to the user's natural-language query."""
    from django.db.models import Q

    terms = _search_terms(message)
    context = {"destinations": [], "hotels": [], "transportation": []}
    if not terms:
        return context

    destination_q = Q()
    hotel_q = Q()
    transport_q = Q()
    for term in terms:
        destination_q |= (
            Q(name__icontains=term) |
            Q(description__icontains=term) |
            Q(location__city__icontains=term) |
            Q(location__region__name__icontains=term) |
            Q(events__name__icontains=term)
        )
        hotel_q |= (
            Q(name__icontains=term) |
            Q(description__icontains=term) |
            Q(location__city__icontains=term) |
            Q(location__region__name__icontains=term)
        )
        transport_q |= (
            Q(type__icontains=term) |
            Q(description__icontains=term) |
            Q(location__city__icontains=term) |
            Q(location__region__name__icontains=term)
        )

    destinations = (
        Destination.objects.filter(destination_q)
        .select_related("location__region")
        .prefetch_related("categories", "seasons", "events")
        .distinct()[:8]
    )
    for item in destinations:
        loc = item.location
        context["destinations"].append({
            "name": item.name,
            "description": (item.description or "")[:220],
            "city": loc.city if loc else None,
            "region": loc.region.name if loc and loc.region else None,
            "opening_time": str(item.opening_time) if item.opening_time else None,
            "closing_time": str(item.closing_time) if item.closing_time else None,
            "working_days": item.working_days,
            "categories": [x.name for x in item.categories.all()][:5],
            "seasons": [x.name for x in item.seasons.all()][:4],
            "events": [x.name for x in item.events.all()[:5]],
        })

    hotels = (
        Hotel.objects.filter(hotel_q)
        .select_related("location__region")
        .prefetch_related("available_rooms__room_type")
        .distinct()[:8]
    )
    for item in hotels:
        loc = item.location
        context["hotels"].append({
            "name": item.name,
            "description": (item.description or "")[:180],
            "city": loc.city if loc else None,
            "region": loc.region.name if loc and loc.region else None,
            "available_room_types": [
                room.room_type.name for room in item.available_rooms.all()
                if room.status == "AVAILABLE"
            ][:5],
            "latitude": float(item.latitude) if item.latitude is not None else None,
            "longitude": float(item.longitude) if item.longitude is not None else None,
        })

    transportations = (
        Transportation.objects.filter(transport_q)
        .select_related("location__region").distinct()[:6]
    )
    for item in transportations:
        loc = item.location
        context["transportation"].append({
            "type": item.type,
            "description": (item.description or "")[:180],
            "price": str(item.price),
            "city": loc.city if loc else None,
            "region": loc.region.name if loc and loc.region else None,
        })
    return context


def generate_ai_response(message, history=None):
    api_key = os.getenv("OPENROUTER_API_KEY")
    model = os.getenv("OPENROUTER_MODEL")

    if not api_key or not model:
        raise ValueError(
            "OPENROUTER_API_KEY or OPENROUTER_MODEL is missing."
        )

    travel_context = get_travel_context(message)

    system_prompt = (
        "You are TOTrip, a concise Japan travel assistant. Reply in the user's language "
        "(English, Japanese, or Burmese). Use supplied database results for registered "
        "places, hotels, transport, schedules, and availability. Never invent database facts "
        "or claim a booking was made. If results are empty, say the database has no matching "
        "record; you may separately offer general travel guidance. Keep answers focused.\\n"
        "Relevant TOTrip database results: "
        + json.dumps(travel_context, ensure_ascii=False, separators=(",", ":"))
    )

    messages = [{"role": "system", "content": system_prompt}]
    messages.extend((history or [])[-6:])
    messages.append({"role": "user", "content": message})

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": os.getenv(
            "OPENROUTER_SITE_URL", "http://localhost:5173"
        ),
        "X-OpenRouter-Title": os.getenv(
            "OPENROUTER_SITE_NAME", "TOTrip"
        ),
    }

    payload = {
        "model": model,
        "messages": messages,
        "temperature": 0.7,
        "max_tokens": 700,
    }

    response = requests.post(
        OPENROUTER_URL,
        headers=headers,
        json=payload,
        timeout=60,
    )

    if not response.ok:
        # Keep the provider's diagnostic detail in the server log.
        # Never return the raw response or API key to the browser.
        logger.error(
            "OpenRouter rejected request: status=%s body=%s",
            response.status_code,
            response.text[:3000],
        )

    response.raise_for_status()
    data = response.json()
    logger.info("OpenRouter HTTP status: %s", response.status_code)

    logger.info(
        "OpenRouter response ID: %s",
        data.get("id")
    )

    logger.info(
        "OpenRouter model: %s",
        data.get("model")
    )

    choices = data.get("choices") or []

    if choices:
        choice = choices[0]
        message_data = choice.get("message") or {}

        logger.info(
            "OpenRouter finish reason: %s",
            choice.get("finish_reason")
        )

        logger.info(
            "OpenRouter message keys: %s",
            list(message_data.keys())
        )

        logger.info(
            "OpenRouter content type: %s",
            type(message_data.get("content")).__name__
        )
    else:
        logger.error(
            "OpenRouter returned no choices. Response: %s",
            data
        )

    if data.get("error"):
        logger.error("OpenRouter response error: %s", data["error"])
        raise RuntimeError("OpenRouter returned an AI error.")

    answer = (
        data.get("choices", [{}])[0]
        .get("message", {})
        .get("content")
    )

    if not isinstance(answer, str) or not answer.strip():
        logger.error("OpenRouter returned an empty or invalid response.")
        raise RuntimeError("The AI returned an empty response.")

    return answer.strip()
