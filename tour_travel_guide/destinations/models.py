from django.db import models
import os

class Category(models.Model):
    name = models.CharField(max_length=100, unique=True)

    class Meta:
        verbose_name_plural = 'Categories'

    def __str__(self):
        return self.name


class Season(models.Model):
    name = models.CharField(max_length=50, unique=True)

    def __str__(self):
        return self.name

class DestinationAdmissionPrice(models.Model):
    destination = models.OneToOneField(
        "destinations.Destination",
        on_delete=models.CASCADE,
        related_name="admission_pricing"
    )
    price_per_person = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )
    
class Destination(models.Model):
    name = models.CharField(max_length=255)
    location = models.ForeignKey(
        'locations.Location', on_delete=models.CASCADE, related_name='destinations'
    )
    description = models.TextField()
    url = models.URLField(
        max_length=1000,
        blank=True,
        help_text="Google Maps or other map URL pointing to this destination.",
    )
    latitude = models.DecimalField(max_digits=30, decimal_places=20, null=True, blank=True)
    longitude = models.DecimalField(max_digits=30, decimal_places=20, null=True, blank=True)
    visit_duration = models.DecimalField(
        max_digits=5, decimal_places=2, null=True, blank=True,
        help_text="Estimated visit duration in hours."
    )
    opening_time = models.TimeField()
    closing_time = models.TimeField()
    working_days = models.CharField(max_length=100) 
    categories = models.ManyToManyField(
        Category, through='DestinationTag', related_name='destinations'
    )
    seasons = models.ManyToManyField(
        Season, through='DestinationOccurrence', related_name='destinations'
    )

    def __str__(self):
        return self.name


class DestinationTag(models.Model):
    category = models.ForeignKey(Category, on_delete=models.CASCADE)
    destination = models.ForeignKey(Destination, on_delete=models.CASCADE)

    class Meta:
        unique_together = ('category', 'destination')


class DestinationOccurrence(models.Model):
    season = models.ForeignKey(Season, on_delete=models.CASCADE)
    destination = models.ForeignKey(Destination, on_delete=models.CASCADE)

    class Meta:
        unique_together = ('season', 'destination')


def destination_image_path(instance, filename):
    return os.path.join(
        'destinations',
        f'destination_{instance.destination_id}',
        filename
    )


class DestinationImage(models.Model):
    destination = models.ForeignKey(
        'Destination',
        on_delete=models.CASCADE,
        related_name='images'
    )

    image = models.ImageField(
    upload_to=destination_image_path,
    blank=True,
    null=True
)

    def __str__(self):
        return f"Image for {self.destination.name}"

class Event(models.Model):
    destination = models.ForeignKey(
        Destination, on_delete=models.CASCADE, related_name='events'
    )
    name = models.CharField(max_length=255)
    description = models.TextField()
    datetime = models.DateTimeField()

    def __str__(self):
        return f"{self.name} at {self.destination.name}"