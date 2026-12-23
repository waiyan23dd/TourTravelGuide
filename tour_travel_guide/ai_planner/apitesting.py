import requests

response = requests.get(
    "https://osrmroute.com/api/v1/osrm/table/v1/driving/49.855,40.38;49.860493,40.443161",
    headers={"Authorization": "Bearer c2cb6599-e45a-4c84-b258-27a576082c93"},
    timeout=35,
)
print(response.json())