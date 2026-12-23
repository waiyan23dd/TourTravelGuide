from django.urls import path

from . import views

urlpatterns = [
    path("sessions/", views.chat_sessions, name="chat-sessions"),
    path(
        "sessions/<uuid:session_id>/messages/",
        views.chat_history,
        name="chat-history",
    ),
    path("chat/", views.chat, name="chat"),
]
