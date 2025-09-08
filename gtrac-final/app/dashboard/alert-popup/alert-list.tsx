"use client";

import {
  useGetElockAlertsQuery,
  useGetFuelAlertsQuery,
  useGetPanicAlertsQuery,
  useGetTemperatureAlertsQuery,
} from "@/app/_globalRedux/services/gtrac_newtracking";
import { useGetNormalAlertsQuery } from "@/app/_globalRedux/services/reactApi";
import { GetAlertsPopupsResponse } from "@/app/_globalRedux/services/types/alerts";
import { RootState } from "@/app/_globalRedux/store";
import {
  AlertOutlined,
  CarOutlined,
  ClockCircleOutlined,
  EnvironmentOutlined,
  MessageOutlined,
} from "@ant-design/icons";
import { DatePicker, Select, Switch } from "antd";
import dayjs from "dayjs";
import isBetween from "dayjs/plugin/isBetween";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
dayjs.extend(isBetween);

const { Option } = Select;
const { RangePicker } = DatePicker;

const checkIfUserNeedsAlerts = (userId: number, parentUser: number) => {
  const validUserIds = [
    3097, 3117, 3165, 3189, 3212, 3317, 3358, 4071, 87305, 5360, 5459, 6258,
    7351, 81023, 81491, 81544, 81715, 83199, 83213, 83636, 84477, 84550, 84712,
    85013, 85086, 85097, 85380, 85682, 86085, 86736, 86760, 86764, 86913, 6347,
    3356, 87470, 83459, 85182, 84435,
  ];
  return validUserIds.includes(userId) || validUserIds.includes(parentUser);
};

const AlertList = ({ initialUserId }: { initialUserId?: string }) => {
  const auth = JSON.parse(
    localStorage.getItem("auth-session") || `{ "userId": "", "groupId": "" }`
  );
  const parentUser = useSelector((state: RootState) => state.auth.parentUser);
  const userId = initialUserId || auth.userId;

  const [filters, setFilters] = useState({
    status: "",
    dateRange: null as [dayjs.Dayjs, dayjs.Dayjs] | null, // Allow null for "show all"
    showOnlyNotificationAlerts: false, // Default to false to show all alerts initially
  });

  type AlertsData = {
    elockAlerts: GetAlertsPopupsResponse[];
    temperatureAlerts: GetAlertsPopupsResponse[];
    fuelAlerts: GetAlertsPopupsResponse[];
    panicAlerts: GetAlertsPopupsResponse[];
    normalAlerts: GetAlertsPopupsResponse[];
    videoAlerts: GetAlertsPopupsResponse[];
  };

  const [data, setData] = useState<AlertsData>({
    elockAlerts: [],
    temperatureAlerts: [],
    fuelAlerts: [],
    panicAlerts: [],
    normalAlerts: [],
    videoAlerts: [],
  });

  const queryParams = {
    token: auth.groupId,
    userId,
    puserId: parentUser,
  };

  const shouldFetch =
    auth.groupId &&
    userId &&
    parentUser &&
    checkIfUserNeedsAlerts(Number(userId), Number(parentUser));

  const {
    data: alertsElockRes,
    error: elockError,
    isLoading: elockLoading,
  } = useGetElockAlertsQuery(queryParams, {
    skip: !shouldFetch,
  });
  const {
    data: alertsTempRes,
    error: tempError,
    isLoading: tempLoading,
  } = useGetTemperatureAlertsQuery(queryParams, {
    skip: !shouldFetch, // Temporarily remove group restriction
  });
  const {
    data: alertsPanicRes,
    error: panicError,
    isLoading: panicLoading,
  } = useGetPanicAlertsQuery(queryParams, {
    skip: !shouldFetch,
  });
  const {
    data: alertsFuelRes,
    error: fuelError,
    isLoading: fuelLoading,
  } = useGetFuelAlertsQuery(queryParams, {
    skip: !shouldFetch, // Temporarily remove group restriction
  });
  const {
    data: alertsNormalRes,
    error: normalError,
    isLoading: normalLoading,
  } = useGetNormalAlertsQuery(
    { token: Number(auth.groupId) === 5267 ? 6364 : Number(auth.groupId) },
    {
      skip: !auth.groupId,
    }
  );

  useEffect(() => {
    const filterByStatusAndDate = (alerts: any[]) => {
      return alerts.filter((alert) => {
        // Date filtering - check if alert date is within the selected range
        let dateMatch = true;
        if (
          alert.datetime &&
          filters.dateRange &&
          Array.isArray(filters.dateRange) &&
          filters.dateRange.length === 2 &&
          filters.dateRange[0] &&
          filters.dateRange[1]
        ) {
          const alertDate = dayjs(alert.datetime, "YYYY-MM-DD HH:mm:ss");
          const startDate = filters.dateRange[0].startOf("day");
          const endDate = filters.dateRange[1].endOf("day");
          dateMatch = alertDate.isBetween(startDate, endDate, null, "[]");
        }

        let statusMatch = true;

        return dateMatch && statusMatch;
      });
    };

    const checkIfIsWhithinFifteenMinutesForGatewayrail = (
      alert: GetAlertsPopupsResponse[]
    ) => {
      if (Number(userId) !== 5275) return alert;

      const tempAlerts = alert.filter((alertItem) => {
        if (alertItem.datetime) {
          const dataDate = dayjs(alertItem.datetime, "YYYY-MM-DD HH:mm:ss");
          return dataDate.isAfter(dayjs().subtract(15, "minutes"));
        }
        return false;
      });
      return tempAlerts;
    };

    let filteredAlertsElockRes,
      filteredAlertsTempRes,
      filteredAlertsFuelRes,
      filteredAlertsPanicRes,
      filteredAlertsNormalRes;

    if (filters.showOnlyNotificationAlerts) {
      filteredAlertsElockRes =
        alertsElockRes &&
        alertsElockRes.length > 0 &&
        !alertsElockRes[0]?.status
          ? alertsElockRes
          : [];
      filteredAlertsTempRes =
        alertsTempRes && alertsTempRes.length > 0 && !alertsTempRes[0]?.status
          ? alertsTempRes
          : [];
      filteredAlertsFuelRes =
        alertsFuelRes && alertsFuelRes.length > 0 && !alertsFuelRes[0]?.status
          ? alertsFuelRes
          : [];
      filteredAlertsPanicRes =
        alertsPanicRes &&
        alertsPanicRes.length > 0 &&
        !alertsPanicRes[0]?.status
          ? alertsPanicRes
          : [];
      filteredAlertsNormalRes =
        alertsNormalRes &&
        alertsNormalRes.length > 0 &&
        !alertsNormalRes[0]?.status
          ? checkIfIsWhithinFifteenMinutesForGatewayrail(alertsNormalRes)
          : [];
    } else {
      // Show all alerts
      filteredAlertsElockRes = alertsElockRes || [];
      filteredAlertsTempRes = alertsTempRes || [];
      filteredAlertsFuelRes = alertsFuelRes || [];
      filteredAlertsPanicRes = alertsPanicRes || [];
      filteredAlertsNormalRes = alertsNormalRes || [];
    }

    setData({
      elockAlerts: filterByStatusAndDate(filteredAlertsElockRes),
      temperatureAlerts: filterByStatusAndDate(filteredAlertsTempRes),
      fuelAlerts: filterByStatusAndDate(filteredAlertsFuelRes),
      panicAlerts: filterByStatusAndDate(filteredAlertsPanicRes),
      normalAlerts: filterByStatusAndDate(filteredAlertsNormalRes),
      videoAlerts: [],
    });
  }, [
    alertsElockRes,
    alertsTempRes,
    alertsFuelRes,
    alertsPanicRes,
    alertsNormalRes,
    filters,
    userId,
  ]);

  const renderAlerts = (title: string, alerts: GetAlertsPopupsResponse[]) => {
    if (!alerts.length) return null;

    return (
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-blue-700 mb-2">{title}</h3>
        <ul className="space-y-4">
          {alerts.map((alert) => {
            const parts = alert.msg?.split(",") || [];
            const vehicleLine = parts.slice(0, 2).join(" ").trim();
            const locationLine = parts[2]?.trim();
            return (
              <div
                className="w-full bg-gray-50 border border-gray-300 shadow-sm h-36 m-2 rounded-xl p-3"
                key={alert.alert_id}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="px-2 py-0.5 bg-blue-200 text-blue-800 border rounded-md flex items-center space-x-1">
                      <AlertOutlined />
                      <p className="font-semibold">{alert.alert_type}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <CarOutlined className="mr-1" />
                      {alert.vehicleno}
                    </div>
                  </div>

                  <div className="flex space-x-1 text-sm items-center">
                    <p>Alert Count</p>
                    <p className="flex items-center justify-center text-xs text-blue-900 border rounded-full bg-blue-300 w-5 h-5">
                      {alert.alertcount}
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3 mt-5">
                  <div className="text-gray-600 space-y-1 text-sm">
                    <div className="flex items-start space-x-1">
                      <MessageOutlined className="text-gray-500 mt-1" />
                      <span>{vehicleLine}</span>
                    </div>
                    {locationLine && (
                      <div className="flex items-start space-x-1">
                        <EnvironmentOutlined className="mt-[2px]" />
                        <span>{locationLine}</span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-2 mt-2 line-clamp-5">
                  <ClockCircleOutlined className="text-gray-500 mr-1" />
                  <p className="text-gray-600">{alert.datetime}</p>
                </div>
              </div>
            );
          })}
        </ul>
      </div>
    );
  };

  return (
    <div className="p-4 overflow-y-auto">
      <h2 className="text-3xl font-semibold my-4 text-gray-800">
        Alert Popup Dashboard
      </h2>

      {/* Filters */}
      <div className="bg-white p-8 rounded shadow mb-6 max-w-7xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Date Range</label>
            <RangePicker
              value={filters.dateRange}
              onChange={(dates) => {
                if (dates && dates.length === 2) {
                  setFilters((prev) => ({
                    ...prev,
                    dateRange: dates as [dayjs.Dayjs, dayjs.Dayjs],
                  }));
                } else {
                  setFilters((prev) => ({
                    ...prev,
                    dateRange: null as any,
                  }));
                }
              }}
              style={{ width: "100%" }}
              format="YYYY-MM-DD"
              placeholder={["Start Date", "End Date"]}
            />
            <div className="text-xs text-gray-500 mt-1">
              Leave empty to show all dates
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Filter Type
            </label>
            <div className="flex items-center space-x-2 mt-2">
              <Switch
                checked={filters.showOnlyNotificationAlerts}
                onChange={(checked) =>
                  setFilters((prev) => ({
                    ...prev,
                    showOnlyNotificationAlerts: checked,
                  }))
                }
              />
              <span className="text-sm">
                {filters.showOnlyNotificationAlerts
                  ? "Notification Alerts Only"
                  : "All Alerts"}
              </span>
            </div>
            <div className="text-xs text-gray-500 mt-1">
              Toggle to match notification count
            </div>
          </div>
        </div>
      </div>

      {renderAlerts("E-lock Alerts", data.elockAlerts)}
      {renderAlerts("Temperature Alerts", data.temperatureAlerts)}
      {renderAlerts("Fuel Alerts", data.fuelAlerts)}
      {renderAlerts("Panic Alerts", data.panicAlerts)}
      {renderAlerts("Normal Alerts", data.normalAlerts)}
      {renderAlerts("Video Alerts", data.videoAlerts)}

      <div className="mt-6 text-sm text-gray-600">
        Total Alerts:{" "}
        <span className="font-bold text-black">
          {data.elockAlerts.length +
            data.temperatureAlerts.length +
            data.fuelAlerts.length +
            data.panicAlerts.length +
            data.normalAlerts.length}
        </span>
      </div>
    </div>
  );
};

export default AlertList;
