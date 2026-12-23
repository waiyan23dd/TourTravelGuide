export const selectHotels = (state) =>
    state.hotel.hotels;

export const selectHotelLoading = (state) =>
    state.hotel.loading;

export const selectHotelError = (state) =>
    state.hotel.error;
export const selectHotelDetail = (state) => state.hotel.hotelDetail;
export const selectHotelDetailLoading = (state) => state.hotel.hotelDetailLoading;
export const selectHotelDetailError = (state) => state.hotel.hotelDetailError;