// app/_globalRedux/dashboard/vehicleSlice.ts
import { createSlice, PayloadAction, createAsyncThunk } from "@reduxjs/toolkit";

// Define your VehicleData type
export type VehicleData = {
  DriverName?: string;
  GPSInfo?: { latlong?: [number, number] };
  [key: string]: any;
};

export interface VehicleState {
  data: VehicleData | null;
  loading: boolean;
  error: string | null;
}

// --- Initial State ---
const initialState: VehicleState = {
  data: null,
  loading: false,
  error: null,
};

// --- Async Thunk for API Call ---
export const fetchVehicleData = createAsyncThunk(
  'vehicle/fetchVehicleData',
  async ({ token, vehreg, userid }: { token: string; vehreg: string; userid: string }, { rejectWithValue }) => {
    try {
      const response = await fetch(
        `https://gtrac.in:8089/trackingdashboard/getSearchVhIData?token=${token}&vehreg=${vehreg}&userid=${userid}`
      );
      
      if (!response.ok) {
        throw new Error(`Server responded with status: ${response.status}`);
      }
      
      const data = await response.json();
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch vehicle data');
    }
  }
);

// --- Slice ---
const vehicleSlice = createSlice({
  name: "vehicle",
  initialState,
  reducers: {
    setAllVehicles: (state, action) => {
      return { ...state, ...action.payload };
    },
    setVehicleData: (state, action: PayloadAction<VehicleData>) => {
      state.data = action.payload;
      state.loading = false;
      state.error = null;
    },
    setError: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },
    clearVehicleData: (state) => {
      state.data = null;
      state.loading = false;
      state.error = null;
    },
    startLoading: (state) => {
      state.loading = true;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchVehicleData.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchVehicleData.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
        state.error = null;
      })
      .addCase(fetchVehicleData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        state.data = null;
      });
  },
});

// --- Exports ---
export const { setAllVehicles, setVehicleData, setError, clearVehicleData, startLoading } =
  vehicleSlice.actions;
export default vehicleSlice.reducer;