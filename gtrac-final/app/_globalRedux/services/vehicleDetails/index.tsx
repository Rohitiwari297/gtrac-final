// app/_globalRedux/services/userDetails/index.ts
import { createAsyncThunk } from "@reduxjs/toolkit";

// This is the action creator (async thunk) for vehicle data
export const fetchVehicleData = createAsyncThunk(
  "vehicle/fetchVehicleData",
  async ({ token, vehreg, userId }: { token: string; vehreg: string; userId: string }, { rejectWithValue }) => {
    try {
      const response = await fetch(
        `https://gtrac.in:8089/trackingdashboard/getUserDetails?token=${token}&userid=${userId}`
      );

      if (!response.ok) {
        throw new Error(`Server responded with status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to fetch user details");
    }
  }
);
