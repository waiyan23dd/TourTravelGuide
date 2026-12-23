import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getDestinations ,getDestinationById} from "../api/destinationAPI";

export const fetchAllDestinations = createAsyncThunk(
    "destination/fetchAllDestinations",
    async () => {
        const response = await getDestinations();

        console.log("API RESPONSE:", response.data);

        return response.data;
    }
);
export const fetchDestinationById = createAsyncThunk(
    "destination/fetchDestinationById",
    async (id, { rejectWithValue }) => {
        try {
            const response = await getDestinationById(id);
            return response.data;
        } catch (error) {
            console.error(
                "DESTINATION DETAIL ERROR:",
                error.response?.data || error.message
            );

            return rejectWithValue(
                error.response?.data || error.message
            );
        }
    }
);

const DestinationSlice = createSlice({
    name: "destination",

    initialState: {
      destinations: [],
        selectedDestination: null,
        loading: false,
        detailLoading: false,
        error: null,
        detailError: null,
    },

    reducers: {},

    extraReducers: (builder) => {
        builder
            .addCase(fetchAllDestinations.pending, (state) => {
                state.loading = true;
                state.error = null;
            })

            .addCase(fetchAllDestinations.fulfilled, (state, action) => {
                state.loading = false;
                state.destinations = action.payload;
            })

            .addCase(fetchAllDestinations.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message;
                state.destinations = [];
            })
            // fetch destination by id
            .addCase(fetchDestinationById.pending, (state) => {
                state.detailLoading = true;
                state.detailError = null;
                state.selectedDestination = null;
            })
            .addCase(fetchDestinationById.fulfilled, (state, action) => {
                state.detailLoading = false;
                state.selectedDestination = action.payload;
            })
            .addCase(fetchDestinationById.rejected, (state, action) => {
                state.detailLoading = false;
                state.detailError = action.error.message;
                state.selectedDestination = null;
            });
    },
});

export default DestinationSlice.reducer;