import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  verifyAdminAccess,
  getAdminDestinations,
  getAdminCategories,
  getAdminSeasons,
  getAdminRegions,
  getAdminLocations,
  createAdminDestination,
  updateAdminDestination,
  deleteAdminDestination,
  uploadDestinationImages,
} from "../api/adminAPI";
import {
  createAdminLocation,
  updateAdminLocation,
  deleteAdminLocation,
  getAdminHotels,
  createAdminHotel,
  updateAdminHotel,
  deleteAdminHotel,
  uploadHotelImages,
} from "../api/adminAPI";

const messageFrom = (error) =>
  error.response?.data?.detail ||
  (typeof error.response?.data === "object"
    ? JSON.stringify(error.response.data)
    : null) ||
  error.message ||
  "The request failed.";

export const checkAdminAccess = createAsyncThunk(
  "admin/checkAccess",
  async (_, { rejectWithValue }) => {
    try {
      const { profile, users } = await verifyAdminAccess();
      localStorage.setItem("user", JSON.stringify(profile));
      return { users, currentUser: profile };
    } catch (error) {
      return rejectWithValue({
        status: error.response?.status,
        message: messageFrom(error),
      });
    }
  },
);

export const loadAdminData = createAsyncThunk(
  "admin/loadData",
  async (_, { rejectWithValue }) => {
    try {
      const [destinations, categories, seasons, regions, locations] =
        await Promise.all([
          getAdminDestinations(),
          getAdminCategories(),
          getAdminSeasons(),
          getAdminRegions(),
          getAdminLocations(),
        ]);
      return { destinations, categories, seasons, regions, locations };
    } catch (error) {
      return rejectWithValue(messageFrom(error));
    }
  },
);

// export const saveAdminDestination = createAsyncThunk(
//   "admin/saveDestination",
//   async ({ id, payload, image }, { rejectWithValue }) => {
//     try {
//       const destination = id
//         ? await updateAdminDestination(id, payload)
//         : await createAdminDestination(payload);
//       if (image) await uploadDestinationImage(destination.id, image);
//       return destination;
//     } catch (error) {
//       return rejectWithValue(messageFrom(error));
//     }
//   },
// );

export const saveAdminDestination = createAsyncThunk(
  "admin/saveDestination",
  async ({ id, payload, images = [] }, { rejectWithValue }) => {
    try {
      const destination = id
        ? await updateAdminDestination(id, payload)
        : await createAdminDestination(payload);

      let uploadedImages = [];

      if (images.length > 0) {
        uploadedImages = await uploadDestinationImages(
          destination.id,
          images,
        );
      }

      return {
        ...destination,
        images: [
          ...(destination.images || []),
          ...uploadedImages,
        ],
      };
    } catch (error) {
      return rejectWithValue(messageFrom(error));
    }
  },
);

export const removeAdminDestination = createAsyncThunk(
  "admin/deleteDestination",
  async (id, { rejectWithValue }) => {
    try {
      await deleteAdminDestination(id);
      return id;
    } catch (error) {
      return rejectWithValue(messageFrom(error));
    }
  },
);
// ---------------- LOCATION THUNKS ----------------

export const saveAdminLocation = createAsyncThunk(
  "admin/saveLocation",
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      return id
        ? await updateAdminLocation(id, payload)
        : await createAdminLocation(payload);
    } catch (error) {
      return rejectWithValue(messageFrom(error));
    }
  },
);

export const removeAdminLocation = createAsyncThunk(
  "admin/deleteLocation",
  async (id, { rejectWithValue }) => {
    try {
      await deleteAdminLocation(id);
      return id;
    } catch (error) {
      return rejectWithValue(messageFrom(error));
    }
  },
);

// ---------------- HOTEL THUNKS ----------------

export const loadAdminHotels = createAsyncThunk(
  "admin/loadHotels",
  async (_, { rejectWithValue }) => {
    try {
      return await getAdminHotels();
    } catch (error) {
      return rejectWithValue(messageFrom(error));
    }
  },
);

export const saveAdminHotel = createAsyncThunk(
  "admin/saveHotel",
  async ({ id, payload, images }, { rejectWithValue }) => {
    try {
      const hotel = id
        ? await updateAdminHotel(id, payload)
        : await createAdminHotel(payload);

      if (images?.length) {
        await uploadHotelImages(hotel.id, images);
      }

      return {
        ...hotel,
        images: hotel.images || [],
      };
    } catch (error) {
      return rejectWithValue(messageFrom(error));
    }
  },
);

export const removeAdminHotel = createAsyncThunk(
  "admin/deleteHotel",
  async (id, { rejectWithValue }) => {
    try {
      await deleteAdminHotel(id);
      return id;
    } catch (error) {
      return rejectWithValue(messageFrom(error));
    }
  },
);
const initialState = {
  access: "idle",
  accessError: null,
  users: [],
  currentUser: null,
  destinations: [],
  categories: [],
  seasons: [],
  regions: [],
  locations: [],
  loading: false,
  saving: false,
  deleting: false,
  error: null,
  hotels: [],
  hotelLoading: false,
  hotelSaving: false,
  hotelDeleting: false,
};

const adminSlice = createSlice({
  name: "admin",
  initialState,
  reducers: {
    clearAdminError(state) {
      state.error = null;
    },
    resetAdminAccess(state) {
      state.access = "idle";
      state.accessError = null;
      state.currentUser = null;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(checkAdminAccess.pending, (state) => {
        state.access = "checking";
        state.accessError = null;
      })
      .addCase(checkAdminAccess.fulfilled, (state, action) => {
        state.access = "allowed";
        state.users = action.payload.users;
        state.currentUser = action.payload.currentUser;
      })
      .addCase(checkAdminAccess.rejected, (state, action) => {
        state.access = "denied";
        state.accessError =
          action.payload?.message || "Administrator access required.";
      })
      .addCase(loadAdminData.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loadAdminData.fulfilled, (state, action) => {
        state.loading = false;
        Object.assign(state, action.payload);
      })
      .addCase(loadAdminData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(saveAdminDestination.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(saveAdminDestination.fulfilled, (state, action) => {
        state.saving = false;
        const index = state.destinations.findIndex(
          (item) => item.id === action.payload.id,
        );
        if (index >= 0)
          state.destinations[index] = {
            ...state.destinations[index],
            ...action.payload,
          };
        else state.destinations.unshift(action.payload);
      })
      .addCase(saveAdminDestination.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(removeAdminDestination.pending, (state) => {
        state.deleting = true;
        state.error = null;
      })
      .addCase(removeAdminDestination.fulfilled, (state, action) => {
        state.deleting = false;
        state.destinations = state.destinations.filter(
          (item) => item.id !== action.payload,
        );
      })
      .addCase(removeAdminDestination.rejected, (state, action) => {
        state.deleting = false;
        state.error = action.payload;
      })
      // ---------------- LOCATIONS ----------------

      .addCase(saveAdminLocation.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(saveAdminLocation.fulfilled, (state, action) => {
        state.saving = false;

        const index = state.locations.findIndex(
          (item) => item.id === action.payload.id,
        );

        if (index >= 0) {
          state.locations[index] = action.payload;
        } else {
          state.locations.unshift(action.payload);
        }
      })
      .addCase(saveAdminLocation.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(removeAdminLocation.pending, (state) => {
        state.deleting = true;
        state.error = null;
      })
      .addCase(removeAdminLocation.fulfilled, (state, action) => {
        state.deleting = false;
        state.locations = state.locations.filter(
          (item) => item.id !== action.payload,
        );
      })
      .addCase(removeAdminLocation.rejected, (state, action) => {
        state.deleting = false;
        state.error = action.payload;
      })

      // ---------------- HOTELS ----------------

      .addCase(loadAdminHotels.pending, (state) => {
        state.hotelLoading = true;
        state.error = null;
      })
      .addCase(loadAdminHotels.fulfilled, (state, action) => {
        state.hotelLoading = false;
        state.hotels = action.payload;
      })
      .addCase(loadAdminHotels.rejected, (state, action) => {
        state.hotelLoading = false;
        state.error = action.payload;
      })
      .addCase(saveAdminHotel.pending, (state) => {
        state.hotelSaving = true;
        state.error = null;
      })
      .addCase(saveAdminHotel.fulfilled, (state, action) => {
        state.hotelSaving = false;

        const index = state.hotels.findIndex(
          (item) => item.id === action.payload.id,
        );

        if (index >= 0) {
          state.hotels[index] = {
            ...state.hotels[index],
            ...action.payload,
          };
        } else {
          state.hotels.unshift(action.payload);
        }
      })
      .addCase(saveAdminHotel.rejected, (state, action) => {
        state.hotelSaving = false;
        state.error = action.payload;
      })
      .addCase(removeAdminHotel.pending, (state) => {
        state.hotelDeleting = true;
        state.error = null;
      })
      .addCase(removeAdminHotel.fulfilled, (state, action) => {
        state.hotelDeleting = false;
        state.hotels = state.hotels.filter(
          (item) => item.id !== action.payload,
        );
      })
      .addCase(removeAdminHotel.rejected, (state, action) => {
        state.hotelDeleting = false;
        state.error = action.payload;
      });
  },
});

export const { clearAdminError, resetAdminAccess } = adminSlice.actions;
export default adminSlice.reducer;
