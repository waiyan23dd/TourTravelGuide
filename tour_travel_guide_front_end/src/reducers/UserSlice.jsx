import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { registerUser } from "../api/authAPI";
import { getMyProfile, updateMyProfile } from "../api/profileAPI";

export const createUser = createAsyncThunk(
  "user/registerUser",
  async (userData, { rejectWithValue }) => {
    try {
      return await registerUser(userData);
    } catch (error) {
      return rejectWithValue(error.response?.data || "Registration failed.");
    }
  },
);

export const fetchMyProfile = createAsyncThunk(
  "user/fetchMyProfile",
  async (_, { rejectWithValue }) => {
    try {
      return await getMyProfile();
    } catch (error) {
      return rejectWithValue(error.response?.data || "Unable to load profile.");
    }
  },
);

export const saveMyProfile = createAsyncThunk(
  "user/saveMyProfile",
  async (profileData, { rejectWithValue }) => {
    try {
      return await updateMyProfile(profileData);
    } catch (error) {
      return rejectWithValue(
        error.response?.data || "Unable to update profile.",
      );
    }
  },
);

const initialState = {
  user: null,
  profile: null,
  loading: false,
  profileLoading: false,
  profileSaving: false,
  error: null,
  profileError: null,
  success: false,
};

const UserSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    clearUserError: (state) => {
      state.error = null;
    },
    clearUserSuccess: (state) => {
      state.success = false;
    },
    setUser: (state, action) => {
      state.user = action.payload;
    },
    setProfile: (state, action) => {
      state.profile = action.payload;
    },
    clearProfileError: (state) => {
      state.profileError = null;
    },
    logoutUser: (state) => {
      state.user = null;
      state.profile = null;
      state.error = null;
      state.profileError = null;
      state.success = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createUser.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createUser.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        state.error = null;
        if (action.payload?.user) state.user = action.payload.user;
        else if (action.payload?.id) state.user = action.payload;
      })
      .addCase(createUser.rejected, (state, action) => {
        state.loading = false;
        state.success = false;
        state.error = action.payload;
      })
      .addCase(fetchMyProfile.pending, (state) => {
        state.profileLoading = true;
        state.profileError = null;
      })
      .addCase(fetchMyProfile.fulfilled, (state, action) => {
        state.profileLoading = false;
        state.profile = action.payload;
      })
      .addCase(fetchMyProfile.rejected, (state, action) => {
        state.profileLoading = false;
        state.profileError = action.payload;
      })
      .addCase(saveMyProfile.pending, (state) => {
        state.profileSaving = true;
        state.profileError = null;
      })
      .addCase(saveMyProfile.fulfilled, (state, action) => {
        state.profileSaving = false;
        state.profile = action.payload;
        state.user = action.payload;
      })
      .addCase(saveMyProfile.rejected, (state, action) => {
        state.profileSaving = false;
        state.profileError = action.payload;
      });
  },
});

export const {
  clearUserError,
  clearUserSuccess,
  setUser,
  setProfile,
  clearProfileError,
  logoutUser,
} = UserSlice.actions;

export default UserSlice.reducer;
