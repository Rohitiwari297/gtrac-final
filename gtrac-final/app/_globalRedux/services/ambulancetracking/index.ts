import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

// Define the response type for ambulance employee
export interface AmbulanceEmployeeResponse {
  success: boolean;
  message: string;
  data: AmbulanceEmployee[];
}

export interface AmbulanceEmployee {
  ambulanceNumber: string;
  sysServiceId: string;
  date: string;
  currentEmt: EmployeeDetail;
  currentDriver: EmployeeDetail;
}

export interface EmployeeDetail {
  name: string;
  employeeSystemId: string;
  phoneNumber: string;
  category: "emt" | "driver";
  attendances: Attendance;
}

export interface Attendance {
  punchTime: string;
  punchLocation: string;
}

export const ambulanceTrackingApi = createApi({
  reducerPath: "ambulanceTrackingApi",
  refetchOnFocus: false,

  baseQuery: fetchBaseQuery({
    baseUrl: "/api/ambulance",
    timeout: 120000,
    prepareHeaders: (headers) => {
      headers.set('Accept', 'application/json');
      headers.set('Content-Type', 'application/json');
      return headers;
    },
  }),

  tagTypes: ["Ambulance-Employees"],

  endpoints: (builder) => ({
    getAmbulanceEmployees: builder.query<AmbulanceEmployee[], void>({
      query: () => ({
        url: "",
        method: "GET",
      }),
      providesTags: ["Ambulance-Employees"],
      transformErrorResponse: (response: any) => {
        console.error('Ambulance API Error:', response);
        return {
          status: response.status,
          data: response.data || 'Unknown error occurred',
        };
      },
    }),
  }),
});

export const {
  useGetAmbulanceEmployeesQuery,
  useLazyGetAmbulanceEmployeesQuery,
} = ambulanceTrackingApi;
