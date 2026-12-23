import { configureStore } from "@reduxjs/toolkit";
import destinationReducer from "../reducers/DestinationSlice";
import userReducer from "../reducers/UserSlice";
import hotelReducer from "../reducers/HotelSlice";
import packageReducer from "../reducers/PackageSlice";
import adminReducer from "../reducers/AdminSlice";

export const store = configureStore({
    reducer: {
        destination: destinationReducer,
        user:userReducer,
        hotel:hotelReducer,
        package:packageReducer,
        admin: adminReducer
    },
});