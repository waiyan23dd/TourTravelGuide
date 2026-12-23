export const selectAllDestinations = (state) =>
    state.destination.destinations;

export const selectSelectedDestination = (state) =>
    state.destination.selectedDestination;

export const selectDestinationDetailLoading = (state) =>
    state.destination.detailLoading;

export const selectDestinationDetailError = (state) =>
    state.destination.detailError;