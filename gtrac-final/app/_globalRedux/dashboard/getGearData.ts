import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface RawGearData {
  gps_latitude: number;
  gps_longitude: number;
  gps_time: string;
  gpstimeformatted: string;
  gps_speed: number;
  sys_service_id: number;
  gps_orientation: number;
  jny_distance: number;
  jny_status: number;
  location: string;
  nearestPoi: string;
  tel_odometer: number;
  tel_fuel: number;
  rpm: number;
  geostreet: string;
  adblue: number;
  gear: number;
  ratio: number;
}

export interface GearDataResponse {
  message: string;
  success: boolean;
  fromTime: string;
  toTime: string;
  rawdata: RawGearData[];
}

export interface GearDataState {
  gearData: RawGearData[];
  selectedVehicle: string | number | null;
  dateRange: {
    startDate: string;
    endDate: string;
  };
  filters: {
    sys_service_id: string | number | null;
    userid: string | number | null;
    interval: number;
  };
  loading: boolean;
  error: string | null;
}

const initialState: GearDataState = {
  gearData: [],
  selectedVehicle: null,
  dateRange: {
    startDate: "",
    endDate: "",
  },
  filters: {
    sys_service_id: null,
    userid: null,
    interval: 30,
  },
  loading: false,
  error: null,
};

const gearDataSlice = createSlice({
  name: "gearData",
  initialState,
  reducers: {
    setGearData: (state, action: PayloadAction<RawGearData[]>) => {
      state.gearData = action.payload;
      state.error = null;
    },
    setSelectedVehicle: (
      state,
      action: PayloadAction<string | number | null>
    ) => {
      state.selectedVehicle = action.payload;
    },
    setDateRange: (
      state,
      action: PayloadAction<{ startDate: string; endDate: string }>
    ) => {
      state.dateRange = action.payload;
    },
    setFilters: (
      state,
      action: PayloadAction<Partial<GearDataState["filters"]>>
    ) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
      state.loading = false;
    },
    clearGearData: (state) => {
      state.gearData = [];
      state.error = null;
    },
    resetFilters: (state) => {
      state.filters = initialState.filters;
      state.dateRange = initialState.dateRange;
      state.selectedVehicle = null;
    },
  },
});

export const {
  setGearData,
  setSelectedVehicle,
  setDateRange,
  setFilters,
  setLoading,
  setError,
  clearGearData,
  resetFilters,
} = gearDataSlice.actions;

export default gearDataSlice.reducer;
