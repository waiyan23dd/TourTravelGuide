export const selectAdminAccess = (state) => state.admin.access;
export const selectAdminAccessError = (state) => state.admin.accessError;
export const selectAdminUsers = (state) => state.admin.users;
export const selectAdminDestinations = (state) => state.admin.destinations;
export const selectAdminCategories = (state) => state.admin.categories;
export const selectAdminSeasons = (state) => state.admin.seasons;
export const selectAdminRegions = (state) => state.admin.regions;
export const selectAdminLocations = (state) => state.admin.locations;
export const selectAdminLoading = (state) => state.admin.loading;
export const selectAdminSaving = (state) => state.admin.saving;
export const selectAdminError = (state) => state.admin.error;

export const selectAdminCurrentUser = (state) => state.admin.currentUser;
export const selectAdminHotels = (state) => state.admin.hotels;
export const selectAdminHotelLoading = (state) => state.admin.hotelLoading;
export const selectAdminHotelSaving = (state) => state.admin.hotelSaving;
export const selectAdminHotelDeleting = (state) => state.admin.hotelDeleting;