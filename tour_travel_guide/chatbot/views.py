import logging

import requests
from django.shortcuts import get_object_or_404
from django.utils import timezone
from datetime import datetime, time, timedelta
from rest_framework import status
from rest_framework.decorators import (
    api_view,
    permission_classes,
    throttle_classes,
)
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle, UserRateThrottle

from .models import ChatMessage, ChatSession
from .serializers import (
    ChatMessageSerializer,
    ChatRequestSerializer,
    ChatSessionSerializer,
)
from .services import generate_ai_response

logger = logging.getLogger(__name__)
CHAT_THROTTLES = [AnonRateThrottle, UserRateThrottle]


def _session_queryset_for(request):
    queryset = ChatSession.objects.all()
    if request.user.is_authenticated:
        return queryset.filter(user=request.user)
    return queryset.filter(user__isnull=True)


@api_view(["GET", "POST"])
@permission_classes([AllowAny])
@throttle_classes(CHAT_THROTTLES)
def chat_sessions(request):
    if request.method == "GET":
        # Authenticated users can retrieve their previous conversations.
        # Guest conversations are restored using the UUID kept in browser storage.
        if not request.user.is_authenticated:
            return Response({"sessions": []})

        sessions = ChatSession.objects.filter(
            user=request.user
        ).order_by("-updated_at")
        return Response({
            "sessions": ChatSessionSerializer(
                sessions, many=True
            ).data
        })

    session = ChatSession.objects.create(
        user=request.user if request.user.is_authenticated else None
    )
    return Response(
        {"session": ChatSessionSerializer(session).data},
        status=status.HTTP_201_CREATED
    )


@api_view(["GET"])
@permission_classes([AllowAny])
@throttle_classes(CHAT_THROTTLES)
def chat_history(request, session_id):
    session = get_object_or_404(
        _session_queryset_for(request),
        pk=session_id
    )
    messages = session.messages.all()
    return Response({
        "session": ChatSessionSerializer(session).data,
        "messages": ChatMessageSerializer(messages, many=True).data,
    })


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes(CHAT_THROTTLES)
def chat(request):
    serializer = ChatRequestSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    message = serializer.validated_data["message"]
    session_id = serializer.validated_data["session_id"]

    session = get_object_or_404(
        _session_queryset_for(request),
        pk=session_id
    )

    # Daily allowance is account-wide across all of the user's chat sessions.
    # Guests retain the existing guest-chat behavior; the quota is per account.
    if request.user.is_authenticated:
        today = timezone.localdate()
        used = ChatMessage.objects.filter(
            session__user=request.user,
            role=ChatMessage.Role.USER,
            created_at__date=today,
        ).count()
        daily_limit = 20
        if used >= daily_limit:
            now = timezone.now()
            local_now = timezone.localtime(now)
            tomorrow = datetime.combine(local_now.date() + timedelta(days=1), time.min)
            cooldown_until = timezone.make_aware(tomorrow, timezone.get_current_timezone())
            retry_after = max(1, int((cooldown_until - now).total_seconds()))
            return Response({
                "success": False,
                "code": "DAILY_CHAT_LIMIT_REACHED",
                "message": "You've reached your daily limit of 20 chatbot messages.",
                "daily_limit": daily_limit,
                "messages_used": used,
                "cooldown_until": cooldown_until.isoformat(),
                "retry_after_seconds": retry_after,
            }, status=status.HTTP_429_TOO_MANY_REQUESTS, headers={"Retry-After": str(retry_after)})

    # Build context from the server-side database history, not client-supplied
    # roles/content. Keep only the most recent 10 messages for token control.
    recent_messages = list(
        session.messages.order_by("-created_at", "-id")[:10]
    )
    recent_messages.reverse()
    history = [
        {"role": item.role, "content": item.content}
        for item in recent_messages
    ]

    try:
        answer = generate_ai_response(
            message=message,
            history=history
        )

        # Save only after the AI response succeeds, so failed provider calls
        # don't leave an unanswered user message in the conversation.
        user_message = ChatMessage.objects.create(
            session=session,
            role=ChatMessage.Role.USER,
            content=message,
        )
        assistant_message = ChatMessage.objects.create(
            session=session,
            role=ChatMessage.Role.ASSISTANT,
            content=answer,
        )

        if session.title == "New chat":
            session.title = message[:117] + ("..." if len(message) > 117 else "")
        session.updated_at = timezone.now()
        session.save(update_fields=["title", "updated_at"])

        return Response({
            "success": True,
            "session_id": str(session.id),
            "reply": answer,
            "daily_limit": 20 if request.user.is_authenticated else None,
            "messages_used": (
                ChatMessage.objects.filter(
                    session__user=request.user,
                    role=ChatMessage.Role.USER,
                    created_at__date=timezone.localdate(),
                ).count() if request.user.is_authenticated else None
            ),
            "messages": [
                ChatMessageSerializer(user_message).data,
                ChatMessageSerializer(assistant_message).data,
            ],
        }, status=status.HTTP_200_OK)

    except requests.exceptions.Timeout:
        return Response({
            "success": False,
            "message": "The AI service timed out. Please try again."
        }, status=status.HTTP_504_GATEWAY_TIMEOUT)

    except requests.exceptions.HTTPError:
        logger.exception("OpenRouter returned an HTTP error.")
        return Response({
            "success": False,
            "message": (
                "The AI provider rejected the request. "
                "Please check the backend log."
            )
        }, status=status.HTTP_502_BAD_GATEWAY)

    except requests.exceptions.RequestException:
        logger.exception("Could not connect to OpenRouter.")
        return Response({
            "success": False,
            "message": "Unable to connect to the AI service."
        }, status=status.HTTP_502_BAD_GATEWAY)

    except (ValueError, RuntimeError):
        logger.exception("AI configuration or response error.")
        return Response({
            "success": False,
            "message": "Unable to generate an AI response."
        }, status=status.HTTP_503_SERVICE_UNAVAILABLE)

    except Exception:
        logger.exception("Unexpected chatbot error.")
        return Response({
            "success": False,
            "message": "Something went wrong. Please try again."
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
