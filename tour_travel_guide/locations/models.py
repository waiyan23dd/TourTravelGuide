from django.db import models


class Region(models.Model):
    name = models.CharField(max_length=100, unique=True)

    def __str__(self):
        return self.name


class Location(models.Model):
    street = models.CharField(max_length=255)
    city = models.CharField(max_length=100)
    postal_code = models.CharField(max_length=20)
    region = models.ForeignKey(
        Region, on_delete=models.CASCADE, related_name='locations'
    )

    def __str__(self):
        return f"{self.street}, {self.city} ({self.region.name})"