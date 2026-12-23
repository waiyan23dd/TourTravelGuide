from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator


class RoomType(models.Model):
    name = models.CharField(max_length=100, unique=True)
    max_guests = models.PositiveSmallIntegerField(
        default=1,
        validators=[MinValueValidator(1)],
        help_text="Maximum number of guests this room can accommodate."
    )
    def __str__(self):
        return self.name


class Hotel(models.Model):
    name = models.CharField(max_length=255)

    location = models.ForeignKey(
        'locations.Location',
        on_delete=models.CASCADE,
        related_name='hotels'
    )

    description = models.TextField()

    # GPS information
    gps_url = models.URLField(
        max_length=500,
        blank=True,
        null=True
    )

    latitude = models.DecimalField(
        max_digits=20,
        decimal_places=15,
        blank=True,
        null=True,
        validators=[
            MinValueValidator(-90),
            MaxValueValidator(90)
        ]
    )

    longitude = models.DecimalField(
        max_digits=20,
        decimal_places=15,
        blank=True,
        null=True,
        validators=[
            MinValueValidator(-180),
            MaxValueValidator(180)
        ]
    )

    def __str__(self):
        return self.name


class HotelAvailableRoom(models.Model):
    hotel = models.ForeignKey(
        Hotel,
        on_delete=models.CASCADE,
        related_name='available_rooms'
    )

    room_type = models.ForeignKey(
        RoomType,
        on_delete=models.CASCADE,
        related_name='hotel_rooms'
    )

    status = models.CharField(max_length=50, default='AVAILABLE')
    total = models.PositiveIntegerField()
    price = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    class Meta:
        unique_together = ('hotel', 'room_type')

    def __str__(self):
        return f"{self.total} x {self.room_type.name} at {self.hotel.name}"


class HotelImage(models.Model):
    hotel = models.ForeignKey(
        Hotel,
        on_delete=models.CASCADE,
        related_name='images'
    )

    image = models.ImageField(
        upload_to='hotels/images/',
        blank=True,
            null=True
    )

    def __str__(self):
        return f"Image for {self.hotel.name}"


class ContactInfo(models.Model):
    class ContactType(models.TextChoices):
        PHONE = 'PHONE', 'Phone'
        EMAIL = 'EMAIL', 'Email'
        LINK = 'LINK', 'Link'

    hotel = models.ForeignKey(
        Hotel,
        on_delete=models.CASCADE,
        related_name='contact_infos'
    )

    type = models.CharField(max_length=10, choices=ContactType.choices)
    info = models.CharField(max_length=255)

    def __str__(self):
        return f"{self.get_type_display()}: {self.info} ({self.hotel.name})"