import requests
import os

# Get API key from environment variable
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")

if not OPENROUTER_API_KEY:
    raise ValueError("OPENROUTER_API_KEY is not configured.")

API_URL = "https://openrouter.ai/api/v1/chat/completions"

headers = {
    "Authorization": f"Bearer {OPENROUTER_API_KEY}",
    "Content-Type": "application/json",
}

MODEL = "nvidia/nemotron-3.5-rerank-8b:free"

# First API call with reasoning
payload = {
    "model": MODEL,
    "messages": [
        {
            "role": "user",
            "content": "How many r's are in the word 'strawberry'?"
        }
    ],
    "reasoning": {"enabled": True}
}

response = requests.post(
    API_URL,
    headers=headers,
    json=payload
)

response.raise_for_status()

# Extract assistant message
result = response.json()
assistant_message = result["choices"][0]["message"]

print("First response:", assistant_message)

# Preserve assistant message and reasoning details
messages = [
    {
        "role": "user",
        "content": "How many r's are in the word 'strawberry'?"
    },
    {
        "role": "assistant",
        "content": assistant_message.get("content"),
        "reasoning_details": assistant_message.get("reasoning_details")
    },
    {
        "role": "user",
        "content": "Are you sure? Think carefully."
    }
]

print("Messages:", messages)

# Second API call
payload2 = {
    "model": MODEL,
    "messages": messages,
    "reasoning": {"enabled": True}
}

response2 = requests.post(
    API_URL,
    headers=headers,
    json=payload2
)

response2.raise_for_status()

print("Second response:", response2.json())