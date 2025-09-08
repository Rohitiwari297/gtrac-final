"use client";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { AmbulanceEmployee } from "../services/ambulancetracking";

export interface AmbulanceTrackingState {
  ambulances: AmbulanceEmployee[];
  selectedAmbulance: AmbulanceEmployee | null;
  isLoading: boolean;
  error: string | null;
  lastUpdated: string | null;
}

export const initialAmbulanceTrackingState: AmbulanceTrackingState = {
  ambulances: [],
  selectedAmbulance: null,
  isLoading: false,
  error: null,
  lastUpdated: null,
};

export const ambulanceTrackingSlice = createSlice({
  name: "ambulanceTracking",
  initialState: initialAmbulanceTrackingState,
  reducers: {
    setAmbulances: (state, action: PayloadAction<AmbulanceEmployee[]>) => {
      state.ambulances = action.payload;
      state.lastUpdated = new Date().toISOString();
      state.error = null;
    },
    setSelectedAmbulance: (
      state,
      action: PayloadAction<AmbulanceEmployee | null>
    ) => {
      state.selectedAmbulance = action.payload;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    updateAmbulanceEmployee: (
      state,
      action: PayloadAction<{
        ambulanceNumber: string;
        employeeType: "currentEmt" | "currentDriver";
        employeeData: any;
      }>
    ) => {
      const { ambulanceNumber, employeeType, employeeData } = action.payload;
      const ambulanceIndex = state.ambulances.findIndex(
        (amb) => amb.ambulanceNumber === ambulanceNumber
      );

      if (ambulanceIndex !== -1) {
        state.ambulances[ambulanceIndex][employeeType] = employeeData;
      }

      // Update selected ambulance if it matches
      if (state.selectedAmbulance?.ambulanceNumber === ambulanceNumber) {
        state.selectedAmbulance[employeeType] = employeeData;
      }
    },
    clearAmbulanceData: (state) => {
      state.ambulances = [];
      state.selectedAmbulance = null;
      state.error = null;
      state.lastUpdated = null;
    },
    resetAmbulanceTracking: () => {
      return initialAmbulanceTrackingState;
    },
  },
});

export const {
  setAmbulances,
  setSelectedAmbulance,
  setLoading,
  setError,
  updateAmbulanceEmployee,
  clearAmbulanceData,
  resetAmbulanceTracking,
} = ambulanceTrackingSlice.actions;

export default ambulanceTrackingSlice.reducer;
