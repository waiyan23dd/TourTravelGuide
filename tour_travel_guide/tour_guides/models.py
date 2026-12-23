
from django.db import models
from django.core.validators import MinValueValidator
from decimal import Decimal


class TourGuide(models.Model):
    name = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    phone = models.CharField(max_length=30, blank=True)
    email = models.EmailField(blank=True)

    languages = models.JSONField(default=list, blank=True)

    location = models.ForeignKey(
        "locations.Location",
        on_delete=models.PROTECT,
        related_name="tour_guides"
    )

    daily_rate = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))]
    )

    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class GuideUnavailableDate(models.Model):
    guide = models.ForeignKey(
        TourGuide,
        on_delete=models.CASCADE,
        related_name="unavailable_dates"
    )
    date = models.DateField()

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["guide", "date"],
                name="unique_guide_unavailable_date"
            )
        ]
