"use client";

import {
  useLazyConvertLatLngToAddressQuery,
  useLazyGetKuberFuelFillingAndTheftQuery,
} from "@/app/_globalRedux/services/trackingDashboard";
import { VehicleData } from "@/app/_globalRedux/services/types/getListVehiclesmobTypes";
import { RootState } from "@/app/_globalRedux/store";
import { SerializedError } from "@reduxjs/toolkit";
import { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import {
  ConfigProvider,
  Empty,
  InputNumber,
  Spin,
  Tabs,
  TabsProps,
  Tooltip,
} from "antd";
import type { ColumnsType } from "antd/lib/table";
import moment from "moment";
import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { AdblueChart, FuelChart } from "./FuelAndAdBlueChart";
import {
  AdblueAndFuelTable,
  AdblueAndFuelTableKuber,
  NewFuelTrackingTable,
} from "./FuelAndAdBlueTable";

export type Point = {
  odometer: string;
  fuel: number;
  adblue: number;
  time: string;
  gps_latitude: number | null;
  gps_longitude: number | null;
  location: string;
  event: "filled" | "theft" | null;
  amountFilled: number | null;
  amountStolen: number | null;
  distanceSinceLastFill: number | null;
};

export type FillTheftLogPoint = {
  sys_service_id: number;
  type: string;
  latitude: number;
  longitude: number;
  typeId: string;
  value: string;
  fillingTime: string;
  event_address: string;
};

export function computeMetrics(
  data: Point[],
  key: "fuel" | "adblue",
  threshold: number,
  distanceWindow: number = 10,
  timeWindow: number = 10 * 60 * 1000
) {
  if (data.length === 0) return [];

  const fillEvents: {
    index: number;
    amountFilled: number;
    distanceSinceLastFill: number;
  }[] = [];
  let lastFillOdometer = data[0]?.odometer ?? "0";

  for (let i = 1; i < data.length; i++) {
    const prev = data[i - 1];
    const curr = data[i];
    const diff = curr[key] - prev[key];
    if (diff > threshold) {
      const distanceSinceLastFill =
        Number(curr.odometer) - Number(lastFillOdometer);
      fillEvents.push({ index: i, amountFilled: diff, distanceSinceLastFill });
      lastFillOdometer = curr.odometer;
    }
  }

  const buckets = groupIntoBuckets(data, 5);

  const theftEvents: { index: number; amountStolen: number }[] = [];
  for (const bucket of buckets) {
    if (bucket.length >= 2) {
      const first = bucket[0];
      const last = bucket[bucket.length - 1];
      const diff = last[key] - first[key];
      if (diff < -threshold) {
        const index = data.indexOf(last);
        theftEvents.push({ index, amountStolen: -diff });
      }
    }
  }

  const hasNearbyTheft = (fillIndex: number) => {
    return theftEvents.some((theft) => {
      const timeDiff =
        new Date(data[fillIndex].time).getTime() -
        new Date(data[theft.index].time).getTime();
      const distance = Math.abs(
        Number(data[fillIndex].odometer) - Number(data[theft.index].odometer)
      );
      return (
        theft.index < fillIndex &&
        timeDiff <= timeWindow &&
        distance <= distanceWindow
      );
    });
  };

  const hasNearbyFill = (theftIndex: number) => {
    return fillEvents.some((fill) => {
      const timeDiff =
        new Date(data[fill.index].time).getTime() -
        new Date(data[theftIndex].time).getTime();
      const distance = Math.abs(
        Number(data[fill.index].odometer) - Number(data[theftIndex].odometer)
      );
      return (
        fill.index > theftIndex &&
        timeDiff <= timeWindow &&
        distance <= distanceWindow
      );
    });
  };

  return data.map((point, index) => {
    const fillEvent = fillEvents.find((e) => e.index === index);
    const theftEvent = theftEvents.find((e) => e.index === index);

    if (fillEvent && !hasNearbyTheft(index)) {
      return {
        ...point,
        event: "filled",
        amountFilled: fillEvent.amountFilled,
        distanceSinceLastFill: fillEvent.distanceSinceLastFill,
        amountStolen: null,
      };
    } else if (theftEvent && !hasNearbyFill(index)) {
      return {
        ...point,
        event: "theft",
        amountStolen: theftEvent.amountStolen,
        amountFilled: null,
        distanceSinceLastFill: null,
      };
    } else {
      return {
        ...point,
        event: null,
        amountFilled: null,
        amountStolen: null,
        distanceSinceLastFill: null,
      };
    }
  });
}

function groupIntoBuckets(points: Point[], intervalMinutes: number) {
  const buckets: { [key: number]: Point[] } = {};
  const referenceTime = new Date(points[0].time).getTime();

  points.forEach((point) => {
    const timeDiff = new Date(point.time).getTime() - referenceTime;
    const intervalIndex = Math.floor(timeDiff / (intervalMinutes * 60 * 1000));
    if (!buckets[intervalIndex]) {
      buckets[intervalIndex] = [];
    }
    buckets[intervalIndex].push(point);
  });

  return Object.values(buckets);
}

export const FuelAdblueTabs = ({
  data,
  rawData,
  fuelTrackingData,
  isLoading,
  error,
  startDate,
  endDate,
}: {
  data: VehicleData;
  rawData: GetRawDataWithoutLocationApiResponse | undefined;
  fuelTrackingData: any;
  isLoading: boolean;
  error: FetchBaseQueryError | SerializedError | undefined;
  startDate: Date;
  endDate: Date;
}) => {
  const { userId } = useSelector((state: RootState) => state.auth);
  const [convertToLocation] = useLazyConvertLatLngToAddressQuery();
  const [getFuelFilledTheftKuberTrigger] =
    useLazyGetKuberFuelFillingAndTheftQuery();

  const [fuelData, setFuelData] = useState<Point[]>([]);
  const [adblueData, setAdblueData] = useState<Point[]>([]);
  const [fuelEvents, setFuelEvents] = useState<Point[]>([]);
  const [adblueEvents, setAdblueEvents] = useState<Point[]>([]);
  const [fuelFillingEvents, setFuelFillingEvents] = useState<
    FillTheftLogPoint[]
  >([]);
  const [fuelTheftEvents, setFuelTheftEvents] = useState<FillTheftLogPoint[]>(
    []
  );

  // New fuel tracking data processing
  const [newFuelFillingEvents, setNewFuelFillingEvents] = useState<any[]>([]);
  const [newFuelTheftEvents, setNewFuelTheftEvents] = useState<any[]>([]);
  const [manualFillings, setManualFillings] = useState<{
    [key: string]: number;
  }>({});

  const fuelThreshold = Number(userId) === 833193 ? 10 : 50;
  const adblueThrreshold = 10;

  const MIN_TIME_DIFF_MINUTES = 10;

  const fuelFilledPercentage = data.gpsDtl.fuel ?? 0;
  const fuelCapacity = data.vehicleFuelCapacity ?? 0;

  // Get fuel from the last non-zero data point in the graph instead of current GPS data
  const getLastFuelFromData = () => {
    const isSpecialUser = Number(userId) === 833193;

    // For user 833193, check if we have fuelTrackingData first
    if (fuelTrackingData?.list && isSpecialUser) {
      // Use the exact same filtering and sorting logic as in FuelChart for user 833193
      const fuelLevelEntries = fuelTrackingData.list
        .filter(
          (item: any) =>
            item.fueltype === "Fuel" &&
            item.rv !== undefined &&
            item.rv !== null &&
            item.rv > 5
        )
        .sort((a: any, b: any) => Number(a.odometer) - Number(b.odometer));

      if (fuelLevelEntries.length > 0) {
        // Get the last item (highest odometer) - same as chart logic
        const lastDataPoint = fuelLevelEntries[fuelLevelEntries.length - 1];
        return lastDataPoint?.rv || 0;
      }
    }

    // For other users, use fuelData (same as what FuelChart uses as rawData)
    if (!isSpecialUser) {
      // The chart uses fuelData as rawData, so we should use fuelData too
      if (fuelData.length === 0) {
        return 0;
      }

      // Sort by odometer (highest first) and find the last non-zero fuel value
      const sortedByOdometer = [...fuelData].sort(
        (a, b) => Number(b.odometer) - Number(a.odometer)
      );

      // Find the first (highest odometer) data point with fuel > 0
      for (let i = 0; i < sortedByOdometer.length; i++) {
        const dataPoint = sortedByOdometer[i];
        const fuelValue = Number(dataPoint?.fuel);
        if (dataPoint?.fuel && fuelValue > 0) {
          return fuelValue;
        }
      }
    } else {
      // For user 833193 fallback: use fuelData
      if (fuelData.length === 0) return 0;
      const sortedFuelData = [...fuelData].sort(
        (a, b) => Number(b.odometer) - Number(a.odometer)
      );
      const lastDataPoint = sortedFuelData[0];
      return Number(lastDataPoint?.fuel) || 0;
    }

    // If no data found, return 0
    return 0;
  };

  const actualFuel = getLastFuelFromData();

  const adblueFilledPercentage = data.gpsDtl.adblue ?? 0;
  const adblueCapacity = data.vehicleAdblueCapacity ?? 0;
  const actualadblue =
    Number(userId) == 833193
      ? adblueCapacity
      : adblueCapacity * (adblueFilledPercentage / 100);

  const checkIfFuelOrAblueFilledOrStolen = ({
    points,
    pt,
    type,
    i,
  }: {
    points: Point[];
    pt: Point;
    type: "adblue" | "fuel";
    i: number;
  }) => {
    if (!points[i - 1]) return;

    const prevValue = points[i - 1][type];
    const currValue = pt[type];
    const diff = currValue - prevValue;
    const threshold = type === "adblue" ? 20 : 50;

    if (diff > threshold) {
      return true;
    } else if (prevValue - currValue > threshold) {
      return true;
    }

    return false;
  };

  useEffect(() => {
    if (!rawData?.rawdata) {
      setFuelData([]);
      setAdblueData([]);
      return;
    }

    // Raw mapping (no filters, no sorting) to ensure every data point is rendered
    const mappedRaw: Point[] = rawData.rawdata.map((item: any) => ({
      odometer:
        item.tel_odometer?.toFixed(0) ?? item.jny_distance?.toFixed(0) ?? "",
      fuel: item.tel_fuel,
      adblue: item.adblue,
      time: item.gps_time || item.gpstimeformatted,
      gps_latitude: item.gps_latitude ?? null,
      gps_longitude: item.gps_longitude ?? null,
      location: "Unknown Location",
      event: null,
      amountFilled: null,
      amountStolen: null,
      distanceSinceLastFill: null,
    }));

    // Filtered+sampled mapping (kept for AdBlue and for user 833193)
    const mappedForFilter: Point[] = rawData.rawdata
      .filter((p) => p.tel_fuel !== undefined && p.tel_fuel !== null)
      .map((item: any) => ({
        odometer:
          item.tel_odometer?.toFixed(0) ?? item.jny_distance?.toFixed(0) ?? "",
        fuel: item.tel_fuel,
        adblue: item.adblue,
        time: item.gps_time || item.gpstimeformatted,
        gps_latitude: item.gps_latitude ?? null,
        gps_longitude: item.gps_longitude ?? null,
        location: "Unknown Location",
        event: null,
        amountFilled: null,
        amountStolen: null,
        distanceSinceLastFill: null,
      }))
      .sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());

    const filterByTime = (points: Point[]) => {
      const filtered: Point[] = [];

      // For userId 833193, use simpler time-based filtering without event detection
      if (Number(userId) === 833193) {
        points.forEach((pt) => {
          if (filtered.length === 0) {
            filtered.push(pt);
          } else if (
            moment(pt.time).diff(
              moment(filtered[filtered.length - 1].time),
              "minutes"
            ) >= MIN_TIME_DIFF_MINUTES
          ) {
            filtered.push(pt);
          }
        });
        return filtered;
      }

      // Original logic for other users (used for AdBlue only)
      points.forEach((pt, i) => {
        const ifAdblueFilledOrStolen = checkIfFuelOrAblueFilledOrStolen({
          points,
          pt,
          i,
          type: "adblue",
        });
        const ifFuelFilledOrStolen = checkIfFuelOrAblueFilledOrStolen({
          points,
          pt,
          i,
          type: "fuel",
        });

        if (filtered.length === 0) {
          filtered.push(pt);
        } else if (ifAdblueFilledOrStolen || ifFuelFilledOrStolen) {
          filtered.push(pt);
        } else if (
          moment(pt.time).diff(
            moment(filtered[filtered.length - 1].time),
            "minutes"
          ) >= MIN_TIME_DIFF_MINUTES
        ) {
          filtered.push(pt);
        }
      });
      return filtered;
    };

    if (Number(userId) !== 833193) {
      // Fuel: raw, unsampled; AdBlue: filtered sampling retained + filter adblue >= 1
      setFuelData(mappedRaw);
      setAdblueData(
        filterByTime(
          mappedForFilter.filter((pt) => pt.adblue <= 50 && pt.adblue >= 1)
        )
      );
    } else {
      // 833193: keep filtered sampling for both
      setFuelData(
        filterByTime(
          mappedForFilter.filter(
            (pt) => typeof pt.fuel === "number" && pt.fuel > 0
          )
        )
      );
      setAdblueData(
        filterByTime(
          mappedForFilter.filter((pt) => pt.adblue <= 50 && pt.adblue >= 1)
        )
      );
    }
  }, [rawData, userId]);

  useEffect(() => {
    if (Number(userId) !== 833193) {
      const process = async (
        points: Point[],
        key: "fuel" | "adblue",
        setter: React.Dispatch<React.SetStateAction<Point[]>>
      ) => {
        const enriched = computeMetrics(
          points,
          key,
          key === "adblue" ? adblueThrreshold : fuelThreshold
        ).filter((pt) => pt.event !== null);

        const resolved = await Promise.all(
          enriched.map(async (pt) => {
            try {
              if (pt.gps_latitude != null && pt.gps_longitude != null) {
                const { data: addressData } = await convertToLocation({
                  userId: Number(userId),
                  latitude: pt.gps_latitude,
                  longitude: pt.gps_longitude,
                });
                return {
                  ...pt,
                  location:
                    addressData?.loc.replaceAll("_", " ") ?? "Unknown Location",
                  event: pt.event as "filled" | "theft" | null,
                };
              }
            } catch {}
            return {
              ...pt,
              location: "Unknown Location",
              event: pt.event as "filled" | "theft" | null,
            };
          })
        );
        setter(resolved);
      };

      if (fuelData.length > 0) process(fuelData, "fuel", setFuelEvents);
      if (adblueData.length > 0) process(adblueData, "adblue", setAdblueEvents);
    }
  }, [fuelData, adblueData, convertToLocation, userId]);

  useEffect(() => {
    if (Number(userId) === 833193) {
      getFuelFilledTheftKuberTrigger({
        userId: Number(userId),
        vehId: data.vId,
        startDate: moment(startDate).format("YYYY-MM-DD HH:mm"),
        endDate: moment(endDate).format("YYYY-MM-DD HH:mm"),
        type: 1,
      }).then(({ data }) => {
        if (data) {
          data.list &&
            Array.isArray(data.list) &&
            setFuelFillingEvents(data.list);
        }
      });

      getFuelFilledTheftKuberTrigger({
        userId: Number(userId),
        vehId: data.vId,
        startDate: moment(startDate).format("YYYY-MM-DD HH:mm"),
        endDate: moment(endDate).format("YYYY-MM-DD HH:mm"),
        type: 3,
      }).then(({ data }) => {
        if (data) {
          data.list &&
            Array.isArray(data.list) &&
            setFuelTheftEvents(data.list);
        }
      });
    }
  }, [userId, startDate, endDate]);

  // Process new fuel tracking data
  useEffect(() => {
    if (fuelTrackingData?.list && Number(userId) === 833193) {
      // Process fuel filling events (only "Fuel Filling" entries)
      const fillingEvents = fuelTrackingData.list
        .filter((item: any) => item.fueltype === "Fuel Filling")
        .map((item: any) => ({
          gps_time: item.gps_time,
          odometer: item.odometer,
          fillingtheftaddress: item.fillingtheftaddress,
          filling: item.filling,
          fueltype: item.fueltype,
        }));

      setNewFuelFillingEvents(fillingEvents);

      // For theft events, we're not showing anything as per requirement
      setNewFuelTheftEvents([]);
    }
  }, [fuelTrackingData, userId]);

  // Define interfaces outside the function for better TypeScript support
  interface ManualFillingRecord {
    time: string;
    odometer: string;
    amountFilled: number | null;
  }

  const columns = (opts: {
    type: "fuel" | "adblue";
    event: "filled" | "theft";
  }): ColumnsType<any> => {
    const baseColumns: any[] = [
      {
        title: "Time",
        dataIndex: "time",
        render: (val: string) => moment(val).format("DD MMM, YYYY HH:mm"),
      },
      {
        title: "Odometer",
        dataIndex: "odometer",
        render: (val: string) => Number(val).toLocaleString(),
      },
      {
        title: "Location",
        dataIndex: "location",
        render: (val: string) => (
          <Tooltip title={val.length > 25 ? val : ""}>
            {val.slice(0, 25)}
          </Tooltip>
        ),
      },
      opts.event === "filled"
        ? {
            title: opts.type === "fuel" ? "Fuel Filled" : "AdBlue Filled",
            dataIndex: "amountFilled",
            render: (val: number | null) =>
              val != null ? val.toFixed(2) : "–",
          }
        : {
            title: opts.type === "fuel" ? "Fuel Stolen" : "AdBlue Stolen",
            dataIndex: "amountStolen",
            render: (val: number | null) =>
              val != null ? val.toFixed(2) : "–",
          },
    ];

    // Add Manual Filling and Fuel Accuracy columns for all users and fuel filled events
    if (opts.type === "fuel" && opts.event === "filled") {
      baseColumns.push(
        {
          title: "Manual Filling",
          key: "manualFilling",
          width: 120,
          render: (_: any, record: ManualFillingRecord) => {
            const recordKey = `${record.time}_${record.odometer}`;
            return (
              <InputNumber
                size="small"
                min={0}
                precision={2}
                placeholder="0"
                value={manualFillings[recordKey]}
                onChange={(value: number | null) => {
                  setManualFillings((prev) => ({
                    ...prev,
                    [recordKey]: value || 0,
                  }));
                }}
                style={{ width: 80 }}
              />
            );
          },
        },
        {
          title: "Fuel Accuracy",
          key: "fuelAccuracy",
          width: 120,
          render: (_: any, record: ManualFillingRecord) => {
            const recordKey = `${record.time}_${record.odometer}`;
            const fuelFilled: number = record.amountFilled || 0;
            const manualFilled: number = manualFillings[recordKey] || 0;
            const tankCapacity: number = fuelCapacity || 1; // Prevent division by zero

            const accuracy: number =
              100 - (Math.abs(fuelFilled - manualFilled) / tankCapacity) * 100;

            return (
              <span
                style={{
                  color:
                    accuracy >= 90
                      ? "#478c83"
                      : accuracy >= 70
                      ? "#faad14"
                      : "#ff4d4f",
                  fontWeight: "bold",
                }}
              >
                {accuracy.toFixed(1)}%
              </span>
            );
          },
        }
      );
    }

    return baseColumns;
  };

  const columnsKuber = (opts: {
    type: "fuel" | "adblue";
    event: "filled" | "theft";
  }): ColumnsType<any> => [
    {
      title: "Time",
      dataIndex: "fillingTime",
      render: (val: string) => moment(val).format("DD MMM, YYYY HH:mm"),
    },
    {
      title: "Location",
      dataIndex: "event_address",
      render: (val: string) => (
        <Tooltip title={val?.length > 25 ? val : ""}>
          {val?.slice(0, 25)}
        </Tooltip>
      ),
    },

    {
      title: opts.event === "filled" ? "Fill Value" : "Theft Value",
      dataIndex: "value",
      render: (val: number | null) => (val != null ? val : "–"),
    },
  ];

  // New columns for fuel tracking data
  const newFuelTrackingColumns = (): ColumnsType<any> => [
    {
      title: "Time",
      dataIndex: "gps_time",
      render: (val: string) => moment(val).format("DD MMM, YYYY HH:mm"),
    },
    {
      title: "Odometer",
      dataIndex: "odometer",
      render: (val: number) => val || "–",
    },
    {
      title: "Location",
      dataIndex: "fillingtheftaddress",
      render: (val: string) => (
        <Tooltip title={val?.length > 25 ? val : ""}>
          {val?.slice(0, 25) || "–"}
        </Tooltip>
      ),
    },
    {
      title: "Fuel Filled",
      dataIndex: "filling",
      render: (val: number) => (val ? val.toFixed(2) : "–"),
    },
    {
      title: "Manual Filling",
      key: "manualFilling",
      width: 120,
      render: (_, record: any) => {
        const recordKey = `${record.gps_time}_${record.odometer}`;
        return (
          <InputNumber
            size="small"
            min={0}
            precision={2}
            placeholder="0"
            value={manualFillings[recordKey]}
            onChange={(value) => {
              setManualFillings((prev) => ({
                ...prev,
                [recordKey]: value || 0,
              }));
            }}
            style={{ width: 80 }}
          />
        );
      },
    },
    {
      title: "Fuel Accuracy",
      key: "fuelAccuracy",
      width: 120,
      render: (_, record: any) => {
        const recordKey = `${record.gps_time}_${record.odometer}`;
        const fuelFilled = record.filling || 0;
        const manualFilled = manualFillings[recordKey] || 0;
        const tankCapacity = fuelCapacity || 1; // Prevent division by zero

        const accuracy =
          100 - (Math.abs(fuelFilled - manualFilled) / tankCapacity) * 100;

        return (
          <span
            style={{
              color:
                accuracy >= 90
                  ? "#478c83"
                  : accuracy >= 70
                  ? "#faad14"
                  : "#ff4d4f",
              fontWeight: "bold",
            }}
          >
            {accuracy.toFixed(1)}%
          </span>
        );
      },
    },
  ];

  const TheftAndFilledLegends = ({ type }: { type: "adblue" | "fuel" }) => {
    return (
      <div className="flex items-center justify-between mr-8">
        <div className="w-1 h-1"></div>
        <div className="flex items-center justify-center gap-4">
          <div className="flex gap-2 items-center">
            <div className="w-4 h-4 bg-rose-500 rounded-md" />
            Theft
          </div>
          <div className="flex gap-2 items-center">
            <div className="w-4 h-4 bg-teal-500 rounded-md" />
            Filled
          </div>
        </div>

        <div>
          {type === "fuel" ? (
            <div className="bg-black text-white shadow-inner py-1.5 px-2 rounded-sm">
              Fuel:{" "}
              {actualFuel &&
              (typeof actualFuel === "number" || !isNaN(Number(actualFuel)))
                ? Number(actualFuel).toFixed(0)
                : 0}{" "}
              L
            </div>
          ) : (
            <div className="bg-black text-white shadow-inner py-1.5 px-2 rounded-sm">
              Adblue: {actualadblue ? actualadblue.toFixed(0) : 0} L
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderTabContent = (type: "fuel" | "adblue", events: Point[]) => (
    <div className="max-h-[60vh] overflow-scroll space-y-6 relative">
      {(type === "fuel" && fuelData.length === 0) ||
      (type === "adblue" && adblueData.length === 0) ? (
        <Empty
          description={`No ${type === "fuel" ? "Fuel" : "AdBlue"} Events Found`}
          className="mt-10"
        />
      ) : (
        <>
          <TheftAndFilledLegends type={type} />
          {type === "fuel" ? (
            <FuelChart data={data} rawData={fuelData} />
          ) : (
            <AdblueChart data={data} rawData={adblueData} />
          )}

          <AdblueAndFuelTable
            type={type}
            data={events.filter((row) => row.event === "filled")}
            title={`${type === "fuel" ? "Fuel" : "AdBlue"} Filled Log`}
            columns={columns({ type, event: "filled" })}
            event="filed"
          />

          <AdblueAndFuelTable
            type={type}
            data={events.filter((row) => row.event === "theft")}
            title={`${type === "fuel" ? "Fuel" : "AdBlue"} Theft Log`}
            columns={columns({ type, event: "theft" })}
            event="theft"
          />
        </>
      )}
    </div>
  );

  const renderTabContentKuber = (
    type: "fuel" | "adblue",
    fillEvents: FillTheftLogPoint[],
    theftEvents: FillTheftLogPoint[]
  ) => (
    <div className="max-h-[60vh] overflow-scroll space-y-6 relative">
      {(type === "fuel" && fuelData.length === 0) ||
      (type === "adblue" && adblueData.length === 0) ? (
        <Empty
          description={`No ${type === "fuel" ? "Fuel" : "AdBlue"} Events Found`}
          className="mt-10"
        />
      ) : (
        <>
          <TheftAndFilledLegends type={type} />
          {type === "fuel" ? (
            <FuelChart data={data} rawData={fuelData} />
          ) : (
            <AdblueChart data={data} rawData={adblueData} />
          )}

          <AdblueAndFuelTableKuber
            type={type}
            data={fillEvents}
            title={`${type === "fuel" ? "Fuel" : "AdBlue"} Filled Log`}
            columns={columnsKuber({ type, event: "filled" })}
            event="filed"
          />

          <AdblueAndFuelTableKuber
            type={type}
            data={theftEvents}
            title={`${type === "fuel" ? "Fuel" : "AdBlue"} Theft Log`}
            columns={columnsKuber({ type, event: "theft" })}
            event="theft"
          />
        </>
      )}
    </div>
  );

  // New render function for fuel tracking data
  const renderNewFuelTrackingContent = () => {
    // For userId 833193, ensure raw fuel data has no events to prevent double dots
    const cleanRawData = fuelData.map((point) => ({
      ...point,
      event: null,
      amountFilled: null,
      amountStolen: null,
      distanceSinceLastFill: null,
    }));

    return (
      <div className="max-h-[60vh] overflow-scroll space-y-6 relative">
        {newFuelFillingEvents.length === 0 &&
        newFuelTheftEvents.length === 0 ? (
          <Empty description="No Fuel Events Found" className="mt-10" />
        ) : (
          <>
            <TheftAndFilledLegends type="fuel" />
            <FuelChart
              data={data}
              rawData={cleanRawData}
              fuelFillingEvents={newFuelFillingEvents}
              fuelTheftEvents={newFuelTheftEvents}
              fuelTrackingRawData={fuelTrackingData}
            />

            <NewFuelTrackingTable
              type="fuel"
              data={newFuelFillingEvents}
              title="Fuel Filled Log"
              columns={newFuelTrackingColumns()}
              event="filed"
            />

            <NewFuelTrackingTable
              type="fuel"
              data={newFuelTheftEvents}
              title="Fuel Theft Log"
              columns={newFuelTrackingColumns()}
              event="theft"
            />
          </>
        )}
      </div>
    );
  };

  const items: TabsProps["items"] = [
    {
      key: "fuel",
      label: "Fuel",
      children: isLoading ? (
        <div className="flex justify-center items-center py-5">
          <Spin spinning size="large" />
        </div>
      ) : Number(userId) === 833193 ? (
        fuelTrackingData?.list ? (
          renderNewFuelTrackingContent()
        ) : (
          renderTabContentKuber("fuel", fuelFillingEvents, fuelTheftEvents)
        )
      ) : (
        renderTabContent("fuel", fuelEvents)
      ),
    },
    ...(Number(userId) === 833193
      ? []
      : [
          {
            key: "adblue",
            label: "AdBlue",
            children: isLoading ? (
              <div className="flex justify-center items-center py-5">
                <Spin spinning size="large" />
              </div>
            ) : (
              renderTabContent("adblue", adblueEvents)
            ),
          },
        ]),
  ];

  return (
    <ConfigProvider theme={{ components: { Tabs: { titleFontSizeSM: 16 } } }}>
      <Tabs
        defaultActiveKey="fuel"
        items={items}
        size="small"
        tabBarStyle={{ fontWeight: 400, fontSize: 16, marginLeft: 24 }}
      />
    </ConfigProvider>
  );
};
