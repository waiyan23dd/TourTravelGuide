import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getAllhotels ,getHotelById} from "../api/hotelAPI";

export const fetchHotels = createAsyncThunk(
    "hotel/fetchHotels",
    async (_, { rejectWithValue }) => {
        try {
            const response = await getAllhotels();
            return response.data;
        } catch (error) {
            return rejectWithValue(
                error.response?.data || "Failed to fetch hotels"
            );
        }
    }
);
// get hotel by id
export const getHotelByIdThunk = createAsyncThunk(
    "hotel/getHotelById",
    async (id, { rejectWithValue }) => {
        try {
            const response = await getHotelById(id);
            return response.data;
        } catch (error) {
            return rejectWithValue(
                error.response?.data || "Failed to fetch hotel details"
            );
        }
    }
);

const initialState = {
    hotels: [],
    loading: false,
    error: null,
    hotelDetail: null,
hotelDetailLoading: false,
hotelDetailError: null,
};

const hotelSlice = createSlice({
    name: "hotel",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(fetchHotels.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchHotels.fulfilled, (state, action) => {
                state.loading = false;
                state.hotels = action.payload;
            })
            .addCase(fetchHotels.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(getHotelByIdThunk.pending, (state) => {
                state.hotelDetailLoading = true;
                state.hotelDetailError = null;
                state.hotelDetail = null;
            })
            .addCase(getHotelByIdThunk.fulfilled, (state, action) => {
                state.hotelDetailLoading = false;
                state.hotelDetail = action.payload;
            })
            .addCase(getHotelByIdThunk.rejected, (state, action) => {
                state.hotelDetailLoading = false;
                state.hotelDetailError = action.payload;
            });
    },
});

export default hotelSlice.reducer;