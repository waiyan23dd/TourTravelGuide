import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import packageAPI from "../api/packageAPI";

// Fetch all packages
export const fetchPackages = createAsyncThunk(
    "package/fetchPackages",
    async (url, { rejectWithValue }) => {
        try {
            const response = await packageAPI.getPackages(url);
            return response.data;

        } catch (error) {
            return rejectWithValue(
                error.response?.data?.detail ||
                error.response?.data ||
                error.message
            );
        }
    }
);

// Fetch package details
export const fetchPackageById = createAsyncThunk(
    "package/fetchPackageById",
    async (packageId, { rejectWithValue }) => {
        try {
            const response = await packageAPI.getPackageById(packageId);
            return response.data;

        } catch (error) {
            return rejectWithValue(
                error.response?.data?.detail ||
                error.response?.data ||
                error.message
            );
        }
    }
);

const initialState = {
    packages: [],
    selectedPackage: null,

    count: 0,
    next: null,
    previous: null,

    loading: false,
    detailLoading: false,

    error: null,
    detailError: null,
};

const packageSlice = createSlice({
    name: "package",
    initialState,

    reducers: {
        clearSelectedPackage: (state) => {
            state.selectedPackage = null;
            state.detailError = null;
        },

        clearPackageError: (state) => {
            state.error = null;
            state.detailError = null;
        },
    },

    extraReducers: (builder) => {
        builder

            // Fetch Packages - Pending
            .addCase(fetchPackages.pending, (state) => {
                state.loading = true;
                state.error = null;
            })

            // Fetch Packages - Fulfilled
            .addCase(fetchPackages.fulfilled, (state, action) => {
                state.loading = false;

                state.packages = action.payload.results || action.payload;
                state.count = action.payload.count || 0;
                state.next = action.payload.next || null;
                state.previous = action.payload.previous || null;
            })

            // Fetch Packages - Rejected
            .addCase(fetchPackages.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload || action.error.message;
            })

            // Fetch Package Details - Pending
            .addCase(fetchPackageById.pending, (state) => {
                state.detailLoading = true;
                state.detailError = null;
            })

            // Fetch Package Details - Fulfilled
            .addCase(fetchPackageById.fulfilled, (state, action) => {
                state.detailLoading = false;
                state.selectedPackage = action.payload;
            })

            // Fetch Package Details - Rejected
            .addCase(fetchPackageById.rejected, (state, action) => {
                state.detailLoading = false;
                state.detailError = action.payload || action.error.message;
            });
    },
});

export const {
    clearSelectedPackage,
    clearPackageError,
} = packageSlice.actions;

export default packageSlice.reducer;