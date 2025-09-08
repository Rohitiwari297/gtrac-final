import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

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

export interface GearApiResponse {
  message: string;
  success: boolean;
  fromTime: string;
  toTime: string;
  rawdata: RawGearData[];
}

export const gearDataApi = createApi({
  reducerPath: "gearDataApi",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_TRACKING_DASHBOARD,
  }),
  endpoints: (builder) => ({
    getRawGearDataByVehId: builder.query<
      GearApiResponse,
      {
        vId: number;
        startdate: string;
        enddate: string;
        requestfor: number;
        userid: number;
        interval: number;
      }
    >({
      query: ({ vId, startdate, enddate, requestfor, userid, interval }) =>
        `GetRawGearDatavehIdBydate?vId=${vId}&startdate=${encodeURIComponent(
          startdate
        )}&enddate=${encodeURIComponent(
          enddate
        )}&requestfor=${requestfor}&userid=${userid}&interval=${interval}`,
    }),
  }),
});

export const { useGetRawGearDataByVehIdQuery } = gearDataApi;
