"use client";

import {
  ClearOutlined,
  DownloadOutlined,
  FilterOutlined,
  PlusCircleFilled,
  SettingFilled,
} from "@ant-design/icons";
import {
  Button,
  Card,
  Dropdown,
  Input,
  notification,
  Select,
  Tag,
  Tooltip,
} from "antd";
import { AlertsManagement, AlertsListView } from "./index";
import {
  Dispatch,
  SetStateAction,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from "react";
import { RootState } from "@/app/_globalRedux/store";
import { useSelector } from "react-redux";
import {
  useLazyGetAlertsByDateQuery,
  useLazyGetDTCResultQuery,
} from "@/app/_globalRedux/services/trackingDashboard";
import moment from "moment";
import {
  AlertByDateLorryData,
  AlertByDayEvents,
} from "@/app/_globalRedux/services/types/alerts";
import { useGetUserAlertsQuery } from "@/app/_globalRedux/services/yatayaat";
import CustomDatePicker from "../common/datePicker";
import { setHours, setMinutes } from "date-fns";
import React from "react";
import { isKmtAccount } from "@/app/helpers/isKmtAccount";
import { covertDtcToAlerts } from "./covertDtctoAlerts";
import { DownloadReportTs } from "../common/CustomTableN";
import { DownloadReportsModal } from "../common";

type DTCAlerts =
  | "Acceleration"
  | "Battery"
  | "Brake"
  | "Engine"
  | "SafetySystems"
  | "Sensor"
  | "General";
const validDTCAlerts: DTCAlerts[] = [
  "Acceleration",
  "Battery",
  "Brake",
  "Engine",
  "SafetySystems",
  "Sensor",
  "General",
];

export function isValidDTCAlert(value: any): value is DTCAlerts {
  return validDTCAlerts.includes(value);
}

export function getDTCTypeFromLabel(label: string): DTCAlerts | null {
  return isValidDTCAlert(label) ? label : null;
}

export function isDTCLabel(label: string): boolean {
  return isValidDTCAlert(label);
}

const getResponseFieldName = (apiParamName: string): string => {
  const fieldMapping: { [key: string]: string } = {
    harshAcceleration: "harshacc",
    harshBreaking: "harshBreak",
    ContinousDrive: "contineousDrive",
    Freewheeling: "freewheeling",
    freewheelingWrong: "freewheelingWrong",
    NightDrive: "nightdrive",
    padlock: "padlock",
    Internalpower: "internalPower",
    Overspeeding: "overspeed",
    MainpowerConnected: "MainpowerConnected",
    Mainpower: "mainpower",
    PoscoOverspeed: "PoscoOverspeed",
    alcohol: "alcohol",
  };

  return fieldMapping[apiParamName] || apiParamName;
};

const getAdjustedAlerts = ({
  data,
  setAdjustAlertsAsList,
  setAlertCount,
  isPolling,
  dtcAlerts,
  selectedAlertOption,
  isDTC,
}: {
  data: AlertByDateLorryData[];
  setAdjustAlertsAsList: Dispatch<SetStateAction<AlertByDayEvents[]>>;
  setAlertCount: Dispatch<
    SetStateAction<
      {
        value:
          | "acceleration"
          | "battery"
          | "brake"
          | "engine"
          | "safetySystems"
          | "sensor"
          | "general"
          | "contineousDrive"
          | "padlock"
          | "freewheeling"
          | "freewheelingWrong"
          | "harshAcceleration"
          | "harshBreak"
          | "internalPower"
          | "overspeedKMT"
          | "MainpowerConnected"
          | "mainpower"
          | "nightdrive"
          | "PoscoOverspeed"
          | "alcohol";
        title: string;
        count: number;
        type: "DRIVER_BEHAVIOUR" | "OTHERS" | "DTC";
        label: string;
        isNewData: boolean;
      }[]
    >
  >;
  isPolling?: boolean;
  dtcAlerts?: AlertByDayEvents[] | null;
  selectedAlertOption: string | undefined;
  isDTC: boolean;
}) => {
  if (data && data.length) {
    const alert = data[0];
    const tempAlerts: AlertByDayEvents[] = [
      ...(alert.contineousDrive ? alert.contineousDrive : []),
      ...(alert.padlock ? alert.padlock : []),
      ...(alert.freewheeling ? alert.freewheeling : []),
      ...(alert.freewheelingWrong ? alert.freewheelingWrong : []),
      ...(alert.harshBreak ? alert.harshBreak : []),
      ...(alert.harshacc ? alert.harshacc : []),
      ...(alert.highenginetemperature ? alert.highenginetemperature : []),
      ...(alert.idle
        ? alert.idle.map((idleAlert) => ({
            ...idleAlert,
            AlertStatus: idleAlert.remark ? "Closed" : "Open",
          }))
        : []),
      ...(alert.internalPower ? alert.internalPower : []),
      ...(alert.lowengineoilpressure ? alert.lowengineoilpressure : []),
      ...(alert.mainpower ? alert.mainpower : []),
      ...(alert.MainpowerConnected ? alert.MainpowerConnected : []),
      ...(alert.nightdrive ? alert.nightdrive : []),
      ...(alert.overspeed ? alert.overspeed : []),
      ...(alert.overspeedKMT ? alert.overspeedKMT : []),
      ...(alert.panic ? alert.panic : []),
      ...(alert.services ? alert.services : []),
      ...(alert.document ? alert.document : []),
      ...(alert.transitdelay ? alert.transitdelay : []),
      ...(alert.unlockonmove ? alert.unlockonmove : []),
      ...(alert.PoscoOverspeed ? alert.PoscoOverspeed : []),
      ...(alert.geofence ? alert.geofence : []),
      ...(alert.alcohol ? alert.alcohol : []),
    ];

    tempAlerts.sort((a, b) => {
      if (a.endtime && b.endtime)
        moment(b.endtime).unix() - moment(a.endtime).unix();
      return moment(b.starttime).unix() - moment(a.starttime).unix();
    });

    if (isDTC) {
      if (
        dtcAlerts &&
        (selectedAlertOption === "All" ||
          selectedAlertOption === undefined ||
          selectedAlertOption === "")
      ) {
        tempAlerts.push(...dtcAlerts);
      } else if (
        selectedAlertOption &&
        isDTCLabel(selectedAlertOption) &&
        dtcAlerts
      ) {
        const dtcType = getDTCTypeFromLabel(selectedAlertOption);
        if (dtcType) {
          const filteredAlerts = dtcAlerts.filter(
            (alert) => alert.exception_type === dtcType
          );
          tempAlerts.push(...filteredAlerts);
        }
      }
    }

    setAdjustAlertsAsList(tempAlerts);

    setAlertCount((prev) => {
      const updatedCounts = prev.map((alertType) => {
        const oldCount = alertType.count;

        if (alertType.type === "DTC") {
          const dtcCount =
            isDTC && dtcAlerts
              ? dtcAlerts.filter(
                  (item) => item.exception_type === alertType.label
                ).length
              : 0;
          return {
            ...alertType,
            count: dtcCount,
            isNewData: isPolling ? oldCount !== dtcCount : alertType?.isNewData,
          };
        } else {
          const responseFieldName = getResponseFieldName(alertType.value);
          const regularAlertsCount =
            (alert[responseFieldName as keyof typeof alert] as [])?.length || 0;
          return {
            ...alertType,
            count: regularAlertsCount,
            isNewData: isPolling
              ? oldCount !== regularAlertsCount
              : alertType?.isNewData,
          };
        }
      });

      const totalFromCategories = updatedCounts.reduce(
        (sum, category) => sum + category.count,
        0
      );

      return updatedCounts;
    });
  }
};

type AllColumnTypes = {
  ["Alert Type"]: boolean;
  ["Vehicle No"]: boolean;
  ["Start Time"]: boolean;
  ["End Time"]: boolean;
  ["Start Location"]: boolean;
  ["End Location"]: boolean;
  Distance: boolean;
  ["End Location"]: boolean;
  ["End Time"]: boolean;
  Duration: boolean;
  Speed: boolean;
  ["Running Hrs"]: boolean;
  ["Total Stoppages"]: boolean;
  ["Alert Receiving Time"]: boolean;
  ["Halting Hour"]: boolean;
  ["Invoice No"]: boolean;
  ["Invoice Date"]: boolean;
  ["Remarks"]: boolean;
  ["Alert Status"]: boolean;
  ["Deviate Route"]: boolean;
  Description: boolean;
  Alert: boolean;
  SetAt: boolean;
  Severity: boolean;
  Code: boolean;
};

const allColumnTypes: AllColumnTypes = {
  ["Alert Type"]: true,
  ["Vehicle No"]: true,
  ["Start Time"]: true,
  ["End Time"]: true,
  ["Start Location"]: true,
  ["End Location"]: true,
  ["Halting Hour"]: true,
  Distance: true,
  Duration: true,
  Speed: true,
  ["Running Hrs"]: true,
  ["Total Stoppages"]: true,
  ["Alert Receiving Time"]: true,
  ["Invoice No"]: true,
  ["Invoice Date"]: true,
  ["Remarks"]: true,
  ["Alert Status"]: true,
  ["Deviate Route"]: true,
  Description: true,
  Alert: true,
  SetAt: true,
  Severity: true,
  Code: true,
};

const allAlertOptions = [
  {
    label: "All",
    value: "All",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      Speed: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },

  {
    label: "Harsh Acceleration",
    value: "harshAcceleration",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      Distance: false,
      Duration: false,
      Speed: false,
      ["Start Location"]: false,
      ["End Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Harsh Break",
    value: "harshBreaking",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      Distance: false,
      Duration: false,
      Speed: false,
      ["End Location"]: false,
      ["End Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Main Power Disconnect",
    value: "Mainpower",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      Distance: false,
      Duration: false,
      Speed: false,
      ["End Location"]: false,
      ["End Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Main power disconnected",
    value: "Mainpower",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      Distance: false,
      Duration: false,
      Speed: false,
      ["End Location"]: false,
      ["End Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Main Power Connected",
    value: "MainpowerConnected",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      Distance: false,
      Duration: false,
      Speed: false,
      ["End Location"]: false,
      ["End Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Internal Battery Disconnected",
    value: "Internalpower",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      Speed: false,
      Distance: false,
      Duration: false,
      ["End Location"]: false,
      ["End Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Overspeed",
    value: "Overspeeding",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "OverSpeed",
    value: "OverSpeed",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Free Wheeling",
    value: "Freewheeling",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Diagnosed RPM",
    value: "freewheelingWrong",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Continuous Drive",
    value: "ContinousDrive",
    columns: {
      ...allColumnTypes,
      Distance: false,
      Speed: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },

  {
    label: "Padlock",
    value: "padlock",
    columns: {
      ...allColumnTypes,
      Distance: false,
      Speed: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },

  {
    label: "Posco Overspeed",
    value: "PoscoOverspeed",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "idle",
    value: "Idle",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["End Location"]: false,
      ["End Time"]: false,
      ["Speed"]: false,
      Distance: false,
      Duration: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },

  {
    label: "Posco Overspeed",
    value: "PoscoOverspeed",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },

  {
    label: "Idle",
    value: "Idle",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["End Location"]: false,
      ["End Time"]: false,
      ["Speed"]: false,
      Distance: false,
      Duration: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "GeoFence",
    value: "GeoFence",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["End Location"]: false,
      ["End Time"]: false,
      ["Speed"]: false,
      Distance: false,
      Duration: false,
      ["Halting Hour"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Panic",
    value: "Panic",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "AC",
    value: "AC",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },

  {
    label: "GPS Disconnect",
    value: "GPS Disconnect",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "High Engine Temperature",
    value: "High Engine Temperature",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Idling",
    value: "Idling",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["End Location"]: false,
      ["End Time"]: false,
      ["Speed"]: false,
      Distance: false,
      Duration: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Ignition",
    value: "Ignition",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Ignition Night",
    value: "Ignition Night",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Low Engine Oil Pressure",
    value: "Low Engine Oil Pressure",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Service",
    value: "Service",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Document",
    value: "Document",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Temperature",
    value: "Temperature",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Unlock on move",
    value: "UnlockOnMove",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Unlock On Move",
    value: "unlockonmove",
    columns: {
      ...allColumnTypes,
      ["End Location"]: false,
      Distance: false,
      Duration: false,
      Speed: false,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
  {
    label: "Acceleration",
    value: "Acceleration",
    columns: {
      ...allColumnTypes,
      ["Start Time"]: false,
      ["End Time"]: false,
      ["End Location"]: false,
      ["Halting Hour"]: false,
      Duration: false,
      Remarks: false,
      Speed: false,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Invoice No"]: false,
      ["Alert Status"]: false,
    },
  },
  {
    label: "Battery",
    value: "Battery",
    columns: {
      ...allColumnTypes,
      ["Start Time"]: false,
      ["End Time"]: false,
      ["End Location"]: false,
      ["Halting Hour"]: false,
      Duration: false,
      Remarks: false,
      Speed: false,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Invoice No"]: false,
      ["Alert Status"]: false,
    },
  },
  {
    label: "Brake",
    value: "Brake",
    columns: {
      ...allColumnTypes,
      ["Start Time"]: false,
      ["End Time"]: false,
      ["End Location"]: false,
      ["Halting Hour"]: false,
      Duration: false,
      Remarks: false,
      Speed: false,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Invoice No"]: false,
      ["Alert Status"]: false,
    },
  },
  {
    label: "Engine",
    value: "engine",
    columns: {
      ...allColumnTypes,
      ["Start Time"]: false,
      ["End Time"]: false,
      ["End Location"]: false,
      ["Halting Hour"]: false,
      Duration: false,
      Remarks: false,
      Speed: false,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Invoice No"]: false,
      ["Alert Status"]: false,
    },
  },
  {
    label: "Safety Systems",
    value: "safetySystems",
    columns: {
      ...allColumnTypes,
      ["Start Time"]: false,
      ["End Time"]: false,
      ["End Location"]: false,
      ["Halting Hour"]: false,
      Duration: false,
      Remarks: false,
      Speed: false,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Invoice No"]: false,
      ["Alert Status"]: false,
    },
  },
  {
    label: "Sensor",
    value: "sensor",
    columns: {
      ...allColumnTypes,
      ["Start Time"]: false,
      ["End Time"]: false,
      ["End Location"]: false,
      ["Halting Hour"]: false,
      Duration: false,
      Remarks: false,
      Speed: false,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Invoice No"]: false,
      ["Alert Status"]: false,
    },
  },
  {
    label: "General",
    value: "general",
    columns: {
      ...allColumnTypes,
      ["Start Time"]: false,
      ["End Time"]: false,
      ["End Location"]: false,
      ["Halting Hour"]: false,
      Duration: false,
      Remarks: false,
      Speed: false,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Invoice No"]: false,
      ["Alert Status"]: false,
    },
  },
  {
    label: "Alcohol",
    value: "Alcohol",
    columns: {
      ...allColumnTypes,
      ["Running Hrs"]: false,
      ["Total Stoppages"]: false,
      ["Alert Receiving Time"]: false,
      ["Halting Hour"]: false,
      ["Invoice No"]: false,
      ["Invoice Date"]: false,
      ["Remarks"]: false,
      ["Alert Status"]: false,
      ["Deviate Route"]: false,
      Description: false,
      Alert: false,
      SetAt: false,
      Severity: false,
      Code: false,
    },
  },
];

export const View = () => {
  const [isAlertManagement, setIsAlertManagement] = useState(false);
  const [modalViewToggle, setModalViewToggle] = useState<
    "DETAILS" | "EDIT" | "CREATE"
  >("DETAILS");
  const [isModalActive, setIsModalActive] = useState(false);
  const [isDrawerActive, setIsDrawerActive] = useState(false);
  const [
    isServicesAndDocumentsDrawerActive,
    setIsServicesAndDocumentsDrawerActive,
  ] = useState(false);
  const [alertOptions, setAlertOptions] =
    useState<{ label: string; value: string; columns: AllColumnTypes }[]>();
  const allVehicles = useSelector((state: RootState) => state.allVehicles);
  const [isPollingEnabled, setIsPollingEnabled] = useState(true);
  const [selectedAlertOption, setSelectedAlertOption] = useState<{
    label: string;
    value: string;
    columns: AllColumnTypes;
  }>();
  const [adjustedAlertsAsList, setAdjustedAlertsAsList] = useState<
    AlertByDayEvents[]
  >([]);
  const { userId, groupId, parentUser } = useSelector(
    (state: RootState) => state.auth
  );
  const selectedVehicle = useSelector(
    (state: RootState) => state.selectedVehicle
  );
  const [loading, setLoading] = useState(true);
  const [categoryLoading, setCategoryLoading] = useState<{
    [key: string]: boolean;
  }>({});
  const [alertCount, setAlertCount] = useState<
    {
      value:
        | "acceleration"
        | "battery"
        | "brake"
        | "engine"
        | "safetySystems"
        | "sensor"
        | "general"
        | "contineousDrive"
        | "padlock"
        | "freewheeling"
        | "freewheelingWrong"
        | "harshAcceleration"
        | "harshBreak"
        | "internalPower"
        | "overspeedKMT"
        | "MainpowerConnected"
        | "mainpower"
        | "nightdrive"
        | "PoscoOverspeed"
        | "alcohol";
      title: string;
      count: number;
      type: "DRIVER_BEHAVIOUR" | "OTHERS" | "DTC";
      label: string;
      isNewData: boolean;
    }[]
  >(() => {
    const allAlertCounts = [
      {
        label: "Acceleration",
        title: "Acceleration",
        value: "acceleration" as const,
        type: "DTC" as const,
        count: 0,
        isNewData: false,
      },
      {
        label: "Battery",
        title: "Battery",
        value: "battery" as const,
        type: "DTC" as const,
        count: 0,
        isNewData: false,
      },
      {
        label: "Brake",
        title: "Brake",
        value: "brake" as const,
        type: "DTC" as const,
        count: 0,
        isNewData: false,
      },
      {
        label: "Engine",
        title: "Engine",
        value: "engine" as const,
        type: "DTC" as const,
        count: 0,
        isNewData: false,
      },
      {
        label: "SafetySystems",
        title: "Safety Systems",
        value: "safetySystems" as const,
        type: "DTC" as const,
        count: 0,
        isNewData: false,
      },
      {
        label: "Sensor",
        title: "Sensor",
        value: "sensor" as const,
        type: "DTC" as const,
        count: 0,
        isNewData: false,
      },
      {
        label: "General",
        title: "General",
        value: "general" as const,
        type: "DTC" as const,
        count: 0,
        isNewData: false,
      },

      {
        label: "Continuous Drive",
        title: "Continuous Drive",
        value: "contineousDrive" as const,
        type: "DRIVER_BEHAVIOUR" as const,
        count: 0,
        isNewData: false,
      },
      {
        label: "Free Wheeling",
        title: "Free Wheeling",
        value: "freewheeling" as const,
        type: "DRIVER_BEHAVIOUR" as const,
        count: 0,
        isNewData: false,
      },
      {
        label: "Diagnosed RPM",
        title: "Diagnosed RPM",
        value: "freewheelingWrong" as const,
        type: "DRIVER_BEHAVIOUR" as const,
        count: 0,
        isNewData: false,
      },
      {
        label: "Harsh Acceleration",
        title: "Harsh Acceleration",
        value: "harshAcceleration" as const,
        type: "DRIVER_BEHAVIOUR" as const,
        count: 0,
        isNewData: false,
      },
      {
        label: "Harsh Break",
        title: "Harsh Break",
        value: "harshBreak" as const,
        type: "DRIVER_BEHAVIOUR" as const,
        count: 0,
        isNewData: false,
      },
      {
        label: "Night Drive",
        title: "Night Drive",
        value: "nightdrive" as const,
        type: "DRIVER_BEHAVIOUR" as const,
        count: 0,
        isNewData: false,
      },

      {
        label: "Padlock",
        title: "Padlock",
        value: "padlock" as const,
        type: "OTHERS" as const,
        count: 0,
        isNewData: false,
      },
      {
        label: "Internal Battery Disconnected",
        title: "Internal Battery Disconnected",
        value: "internalPower" as const,
        type: "OTHERS" as const,
        count: 0,
        isNewData: false,
      },
      {
        label: "Overspeed",
        title: "Overspeed",
        value: "overspeedKMT" as const,
        type: "OTHERS" as const,
        count: 0,
        isNewData: false,
      },
      {
        label: "Main Power Connected",
        title: "Main Power Connected",
        value: "MainpowerConnected" as const,
        type: "OTHERS" as const,
        count: 0,
        isNewData: false,
      },
      {
        label: "Main Power Disconnected",
        title: "Main Power Disconnected",
        value: "mainpower" as const,
        type: "OTHERS" as const,
        count: 0,
        isNewData: false,
      },
      {
        label: "Posco Overspeed",
        title: "Posco Overspeed",
        value: "PoscoOverspeed" as const,
        type: "OTHERS" as const,
        count: 0,
        isNewData: false,
      },
      {
        label: "Alcohol",
        title: "Alcohol",
        value: "alcohol" as const,
        type: "DRIVER_BEHAVIOUR" as const,
        count: 0,
        isNewData: false,
      },
    ];

    // Filter out specific categories for user ID 833105
    return Number(userId) === 833105
      ? allAlertCounts.filter(
          (category) =>
            ![
              "Continuous Drive",
              "Night Drive",
              "Alcohol",
              "Padlock",
              "Overspeed",
              "Posco Overspeed",
            ].includes(category.label)
        )
      : allAlertCounts;
  });

  const [currentTime, setCurrentTime] = useState(new Date());

  const [pollingInterval, setPollingInterval] = useState(1);

  const [getAlertsByDateTrigger, { isUninitialized }] =
    useLazyGetAlertsByDateQuery();
  const [getDtcAlertsTrigger] = useLazyGetDTCResultQuery();

  const { data: alertsByUserData, isLoading: isGetAlertByUserDataLoading } =
    useGetUserAlertsQuery(
      { token: groupId, userId: userId },
      { skip: !groupId || !userId }
    );

  const isGetAlertsByDateLoading = useSelector((state: RootState) =>
    Object.values(state.allTripApi.queries).some(
      (query) =>
        query &&
        query.endpointName === "getAlertsByDate" &&
        query.status === "pending"
    )
  );

  const [api, notificationContextHolder] = notification.useNotification({
    duration: 0,
    placement: "bottomRight",
    maxCount: 1,
  });

  const [customDateRange, setCustomDateRange] = useState([
    setHours(setMinutes(new Date(), 0), 0),
    new Date(),
  ]);
  const [customDateRangeChanged, setCustomDateRangeChanged] = useState(false);

  const checkIfKmtOrKmtSubUser = () => {
    return (
      Number(userId) === 3356 ||
      Number(parentUser) === 3356 ||
      Number(userId) === 82815 ||
      Number(parentUser) === 82815 ||
      Number(userId) === 84245 ||
      Number(userId) === 83567 ||
      Number(userId) === 84343 ||
      Number(userId) === 78069 ||
      Number(userId) === 81858 ||
      Number(userId) === 81841 ||
      Number(userId) === 5982 ||
      Number(userId) === 79918 ||
      Number(userId) === 81357 ||
      Number(userId) === 81358 ||
      Number(userId) === 85939 ||
      Number(userId) === 82600 ||
      Number(userId) === 84278 ||
      Number(userId) === 85048 ||
      Number(userId) === 87470 ||
      Number(parentUser) === 87470 ||
      Number(userId) === 833105
    );
  };

  useEffect(() => {
    if (!isGetAlertByUserDataLoading) {
      if (checkIfKmtOrKmtSubUser()) {
        setAlertOptions([
          {
            label: "Harsh Acceleration",
            value: "harshAcceleration",
            columns: {
              ...allColumnTypes,
              ["Running Hrs"]: false,
              ["Total Stoppages"]: false,
              ["Alert Receiving Time"]: false,
              Distance: false,
              Duration: false,
              Speed: false,
              ["Start Location"]: false,
              ["End Time"]: false,
              ["Remarks"]: false,
              ["Invoice Date"]: false,
              ["Invoice No"]: false,
              ["Halting Hour"]: false,
              ["Alert Status"]: false,
              Description: false,
              Alert: false,
              SetAt: false,
              Severity: false,
              Code: false,
            },
          },
          {
            label: "Harsh Break",
            value: "harshBreaking",
            columns: {
              ...allColumnTypes,
              ["Running Hrs"]: false,
              ["Total Stoppages"]: false,
              ["Alert Receiving Time"]: false,
              Distance: false,
              Duration: false,
              Speed: false,
              ["End Location"]: false,
              ["End Time"]: false,
              ["Remarks"]: false,
              ["Invoice Date"]: false,
              ["Invoice No"]: false,
              ["Halting Hour"]: false,
              ["Alert Status"]: false,
              Description: false,
              Alert: false,
              SetAt: false,
              Severity: false,
              Code: false,
            },
          },
          {
            label: "Main Power Disconnected",
            value: "Mainpower",
            columns: {
              ...allColumnTypes,
              ["Running Hrs"]: false,
              ["Total Stoppages"]: false,
              ["Alert Receiving Time"]: false,
              Distance: false,
              Duration: false,
              Speed: false,
              ["End Location"]: false,
              ["End Time"]: false,
              ["Remarks"]: false,
              ["Invoice Date"]: false,
              ["Invoice No"]: false,
              ["Halting Hour"]: false,
              ["Alert Status"]: false,
              Description: false,
              Alert: false,
              SetAt: false,
              Severity: false,
              Code: false,
            },
          },
          {
            label: "Main Power Connected",
            value: "MainpowerConnected",
            columns: {
              ...allColumnTypes,
              ["Running Hrs"]: false,
              ["Total Stoppages"]: false,
              ["Alert Receiving Time"]: false,
              Distance: false,
              Duration: false,
              Speed: false,
              ["End Location"]: false,
              ["End Time"]: false,
              ["Remarks"]: false,
              ["Invoice Date"]: false,
              ["Invoice No"]: false,
              ["Halting Hour"]: false,
              ["Alert Status"]: false,
              Description: false,
              Alert: false,
              SetAt: false,
              Severity: false,
              Code: false,
            },
          },
          {
            label: "Internal Battery Disconnected",
            value: "Internalpower",
            columns: {
              ...allColumnTypes,
              ["Running Hrs"]: false,
              ["Total Stoppages"]: false,
              ["Alert Receiving Time"]: false,
              Speed: false,
              Distance: false,
              Duration: false,
              ["End Location"]: false,
              ["End Time"]: false,
              ["Remarks"]: false,
              ["Invoice Date"]: false,
              ["Invoice No"]: false,
              ["Halting Hour"]: false,
              ["Alert Status"]: false,
              Description: false,
              Alert: false,
              SetAt: false,
              Severity: false,
              Code: false,
            },
          },
          {
            label: "Overspeed",
            value: "Overspeeding",
            columns: {
              ...allColumnTypes,
              ["Running Hrs"]: false,
              ["Total Stoppages"]: false,
              ["Alert Receiving Time"]: false,
              ["Remarks"]: false,
              ["Invoice Date"]: false,
              ["Invoice No"]: false,
              ["Halting Hour"]: false,
              ["Alert Status"]: false,
              Description: false,
              Alert: false,
              SetAt: false,
              Severity: false,
              Code: false,
            },
          },
          {
            label: "Free Wheeling",
            value: "Freewheeling",
            columns: {
              ...allColumnTypes,
              ["Running Hrs"]: false,
              ["Total Stoppages"]: false,
              ["Alert Receiving Time"]: false,
              ["Remarks"]: false,
              ["Invoice Date"]: false,
              ["Invoice No"]: false,
              ["Halting Hour"]: false,
              ["Alert Status"]: false,
              Description: false,
              Alert: false,
              SetAt: false,
              Severity: false,
              Code: false,
            },
          },
          {
            label: "Diagnosed RPM",
            value: "freewheelingWrong",
            columns: {
              ...allColumnTypes,
              ["Running Hrs"]: false,
              ["Total Stoppages"]: false,
              ["Alert Receiving Time"]: false,
              ["Remarks"]: false,
              ["Invoice Date"]: false,
              ["Invoice No"]: false,
              ["Halting Hour"]: false,
              ["Alert Status"]: false,
            },
          },
          {
            label: "Continuous Drive",
            value: "ContinousDrive",
            columns: {
              ...allColumnTypes,
              Distance: false,
              Speed: false,
              ["Remarks"]: false,
              ["Invoice Date"]: false,
              ["Invoice No"]: false,
              ["Halting Hour"]: false,
              ["Alert Status"]: false,
              Description: false,
              Alert: false,
              SetAt: false,
              Severity: false,
              Code: false,
            },
          },
          {
            label: "Night Drive",
            value: "NightDrive",
            columns: {
              ...allColumnTypes,
              ["Running Hrs"]: false,
              ["Total Stoppages"]: false,
              ["Alert Receiving Time"]: false,
              ["Remarks"]: false,
              ["Invoice Date"]: false,
              ["Invoice No"]: false,
              ["Halting Hour"]: false,
              ["Alert Status"]: false,
              Description: false,
              Alert: false,
              SetAt: false,
              Severity: false,
              Code: false,
            },
          },
          {
            label: "Posco Overspeed",
            value: "PoscoOverspeed",
            columns: {
              ...allColumnTypes,
              ["Running Hrs"]: false,
              ["Total Stoppages"]: false,
              ["Alert Receiving Time"]: false,
              ["Remarks"]: false,
              ["Invoice Date"]: false,
              ["Invoice No"]: false,
              ["Halting Hour"]: false,
              ["Alert Status"]: false,
              Description: false,
              Alert: false,
              SetAt: false,
              Severity: false,
              Code: false,
            },
          },
          {
            label: "Acceleration",
            value: "Acceleration",
            columns: {
              ...allColumnTypes,
              ["Start Time"]: false,
              ["End Time"]: false,
              ["End Location"]: false,
              ["Halting Hour"]: false,
              Duration: false,
              Remarks: false,
              Speed: false,
              ["Running Hrs"]: false,
              ["Total Stoppages"]: false,
              ["Alert Receiving Time"]: false,
              ["Invoice No"]: false,
              ["Alert Status"]: false,
            },
          },
          {
            label: "Battery",
            value: "Battery",
            columns: {
              ...allColumnTypes,
              ["Start Time"]: false,
              ["End Time"]: false,
              ["End Location"]: false,
              ["Halting Hour"]: false,
              Duration: false,
              Remarks: false,
              Speed: false,
              ["Running Hrs"]: false,
              ["Total Stoppages"]: false,
              ["Alert Receiving Time"]: false,
              ["Invoice No"]: false,
              ["Alert Status"]: false,
            },
          },
          {
            label: "Brake",
            value: "Brake",
            columns: {
              ...allColumnTypes,
              ["Start Time"]: false,
              ["End Time"]: false,
              ["End Location"]: false,
              ["Halting Hour"]: false,
              Duration: false,
              Remarks: false,
              Speed: false,
              ["Running Hrs"]: false,
              ["Total Stoppages"]: false,
              ["Alert Receiving Time"]: false,
              ["Invoice No"]: false,
              ["Alert Status"]: false,
            },
          },
          {
            label: "Engine",
            value: "Engine",
            columns: {
              ...allColumnTypes,
              ["Start Time"]: false,
              ["End Time"]: false,
              ["End Location"]: false,
              ["Halting Hour"]: false,
              Duration: false,
              Remarks: false,
              Speed: false,
              ["Running Hrs"]: false,
              ["Total Stoppages"]: false,
              ["Alert Receiving Time"]: false,
              ["Invoice No"]: false,
              ["Alert Status"]: false,
            },
          },
          {
            label: "SafetySystems",
            value: "SafetySystems",
            columns: {
              ...allColumnTypes,
              ["Start Time"]: false,
              ["End Time"]: false,
              ["End Location"]: false,
              ["Halting Hour"]: false,
              Duration: false,
              Remarks: false,
              Speed: false,
              ["Running Hrs"]: false,
              ["Total Stoppages"]: false,
              ["Alert Receiving Time"]: false,
              ["Invoice No"]: false,
              ["Alert Status"]: false,
            },
          },
          {
            label: "Sensor",
            value: "Sensor",
            columns: {
              ...allColumnTypes,
              ["Start Time"]: false,
              ["End Time"]: false,
              ["End Location"]: false,
              ["Halting Hour"]: false,
              Duration: false,
              Remarks: false,
              Speed: false,
              ["Running Hrs"]: false,
              ["Total Stoppages"]: false,
              ["Alert Receiving Time"]: false,
              ["Invoice No"]: false,
              ["Alert Status"]: false,
            },
          },
          {
            label: "General",
            value: "General",
            columns: {
              ...allColumnTypes,
              ["Start Time"]: false,
              ["End Time"]: false,
              ["End Location"]: false,
              ["Halting Hour"]: false,
              Duration: false,
              Remarks: false,
              Speed: false,
              ["Running Hrs"]: false,
              ["Total Stoppages"]: false,
              ["Alert Receiving Time"]: false,
              ["Invoice No"]: false,
              ["Alert Status"]: false,
            },
          },
          {
            label: "Alcohol",
            value: "Alcohol",
            columns: {
              ...allColumnTypes,
              ["Running Hrs"]: false,
              ["Total Stoppages"]: false,
              ["Alert Receiving Time"]: false,
              ["Remarks"]: false,
              ["Invoice Date"]: false,
              ["Invoice No"]: false,
              ["Halting Hour"]: false,
              ["Alert Status"]: false,
              Description: false,
              Alert: false,
              SetAt: false,
              Severity: false,
              Code: false,
            },
          },
        ]);
      } else {
        if (
          !isGetAlertByUserDataLoading &&
          alertsByUserData &&
          alertsByUserData.length
        ) {
          const alertOptionFilteredByUser = allAlertOptions.filter((option) =>
            alertsByUserData?.some(
              (alert: string | { status: string }) =>
                (typeof alert === "string" && alert === option.label) ||
                option.label === "All"
            )
          );

          // Further filter for user ID 833105 to hide restricted categories
          const finalFilteredOptions =
            Number(userId) === 833105
              ? alertOptionFilteredByUser.filter(
                  (option) =>
                    ![
                      "Continuous Drive",
                      "Night Drive",
                      "Alcohol",
                      "Padlock",
                      "Overspeed",
                      "Posco Overspeed",
                    ].includes(option.label)
                )
              : alertOptionFilteredByUser;

          setAlertOptions(finalFilteredOptions);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGetAlertByUserDataLoading]);

  // Update alertCount when userId changes to ensure filtering is applied
  useEffect(() => {
    if (userId) {
      const allAlertCounts = [
        {
          label: "Acceleration",
          title: "Acceleration",
          value: "acceleration" as const,
          type: "DTC" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "Battery",
          title: "Battery",
          value: "battery" as const,
          type: "DTC" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "Brake",
          title: "Brake",
          value: "brake" as const,
          type: "DTC" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "Engine",
          title: "Engine",
          value: "engine" as const,
          type: "DTC" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "SafetySystems",
          title: "Safety Systems",
          value: "safetySystems" as const,
          type: "DTC" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "Sensor",
          title: "Sensor",
          value: "sensor" as const,
          type: "DTC" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "General",
          title: "General",
          value: "general" as const,
          type: "DTC" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "Continuous Drive",
          title: "Continuous Drive",
          value: "contineousDrive" as const,
          type: "DRIVER_BEHAVIOUR" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "Free Wheeling",
          title: "Free Wheeling",
          value: "freewheeling" as const,
          type: "DRIVER_BEHAVIOUR" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "Diagnosed RPM",
          title: "Diagnosed RPM",
          value: "freewheelingWrong" as const,
          type: "DRIVER_BEHAVIOUR" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "Harsh Acceleration",
          title: "Harsh Acceleration",
          value: "harshAcceleration" as const,
          type: "DRIVER_BEHAVIOUR" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "Harsh Break",
          title: "Harsh Break",
          value: "harshBreak" as const,
          type: "DRIVER_BEHAVIOUR" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "Night Drive",
          title: "Night Drive",
          value: "nightdrive" as const,
          type: "DRIVER_BEHAVIOUR" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "Padlock",
          title: "Padlock",
          value: "padlock" as const,
          type: "OTHERS" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "Internal Battery Disconnected",
          title: "Internal Battery Disconnected",
          value: "internalPower" as const,
          type: "OTHERS" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "Overspeed",
          title: "Overspeed",
          value: "overspeedKMT" as const,
          type: "OTHERS" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "Main Power Connected",
          title: "Main Power Connected",
          value: "MainpowerConnected" as const,
          type: "OTHERS" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "Main Power Disconnected",
          title: "Main Power Disconnected",
          value: "mainpower" as const,
          type: "OTHERS" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "Posco Overspeed",
          title: "Posco Overspeed",
          value: "PoscoOverspeed" as const,
          type: "OTHERS" as const,
          count: 0,
          isNewData: false,
        },
        {
          label: "Alcohol",
          title: "Alcohol",
          value: "alcohol" as const,
          type: "DRIVER_BEHAVIOUR" as const,
          count: 0,
          isNewData: false,
        },
      ];

      // Filter out specific categories for user ID 833105
      const filteredAlertCount =
        Number(userId) === 833105
          ? allAlertCounts.filter(
              (category) =>
                ![
                  "Continuous Drive",
                  "Night Drive",
                  "Alcohol",
                  "Padlock",
                  "Overspeed",
                  "Posco Overspeed",
                ].includes(category.label)
            )
          : allAlertCounts;

      setAlertCount(filteredAlertCount);
    }
  }, [userId]);

  useEffect(() => {
    if (isPollingEnabled) {
      const intervalId = setInterval(() => {
        setPollingInterval((prevCount) => {
          return prevCount + 1;
        });
        setCurrentTime(new Date());
      }, 900000);

      return () => {
        clearInterval(intervalId);
      };
    } else {
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPollingEnabled]);

  useEffect(() => {
    if (userId && alertOptions && alertOptions.length > 0) {
      setSelectedAlertOption(alertOptions[0]);

      const isKMTAccount = isKmtAccount(Number(userId), Number(parentUser));
      const allCategoriesToLoad = [
        {
          label: "Continuous Drive",
          apiType: "ContinousDrive",
          type: "DRIVER_BEHAVIOUR",
        },
        {
          label: "Free Wheeling",
          apiType: "Freewheeling",
          type: "DRIVER_BEHAVIOUR",
        },
        {
          label: "Diagnosed RPM",
          apiType: "freewheelingWrong",
          type: "DRIVER_BEHAVIOUR",
        },
        {
          label: "Harsh Acceleration",
          apiType: "harshAcceleration",
          type: "DRIVER_BEHAVIOUR",
        },
        {
          label: "Harsh Break",
          apiType: "harshBreaking",
          type: "DRIVER_BEHAVIOUR",
        },
        {
          label: "Night Drive",
          apiType: "NightDrive",
          type: "DRIVER_BEHAVIOUR",
        },
        { label: "Padlock", apiType: "padlock", type: "OTHERS" },
        {
          label: "Internal Battery Disconnected",
          apiType: "Internalpower",
          type: "OTHERS",
        },
        { label: "Overspeed", apiType: "Overspeeding", type: "OTHERS" },
        {
          label: "Main Power Connected",
          apiType: "MainpowerConnected",
          type: "OTHERS",
        },
        {
          label: "Main Power Disconnected",
          apiType: "Mainpower",
          type: "OTHERS",
        },
        { label: "Posco Overspeed", apiType: "PoscoOverspeed", type: "OTHERS" },
        { label: "Alcohol", apiType: "alcohol", type: "DRIVER_BEHAVIOUR" },
      ];

      // Filter out specific categories for user ID 833105
      const categoriesToLoad =
        Number(userId) === 833105
          ? allCategoriesToLoad.filter(
              (category) =>
                ![
                  "Continuous Drive",
                  "Night Drive",
                  "Alcohol",
                  "Padlock",
                  "Overspeed",
                  "Posco Overspeed",
                ].includes(category.label)
            )
          : allCategoriesToLoad;

      categoriesToLoad.forEach((category) => {
        fetchCategoryAlerts({
          alertType: category.apiType,
          categoryLabel: category.label,
          isPolling: false,
          isDTC: false,
        });
      });

      if (isKMTAccount) {
        getDtcAlertsTrigger({ vehicleId: 0, token: groupId }).then(
          ({ data: dtcData }) => {
            if (dtcData && dtcData.list.length > 0) {
              const convertedDTCAlerts = covertDtcToAlerts(
                dtcData.list,
                allVehicles
              );

              setAlertCount((prev) =>
                prev.map((category) => {
                  if (category.type === "DTC") {
                    const dtcCount = convertedDTCAlerts.filter(
                      (item) => item.exception_type === category.label
                    ).length;
                    return {
                      ...category,
                      count: dtcCount,
                      isNewData: false,
                    };
                  }
                  return category;
                })
              );
            }
          }
        );
      }

      getAlertsByDateTrigger({
        userId: userId,
        startDateTime: moment(new Date())
          .startOf("day")
          .format("YYYY-MM-DD HH:mm:ss"),
        endDateTime: moment(new Date()).format("YYYY-MM-DD HH:mm:ss"),
        alertType: alertOptions[0].value,
        token: groupId,
        vehReg: isKMTAccount ? selectedVehicle.vehReg : 0,
        vehId: isKMTAccount ? selectedVehicle.vId : 0,
      }).then(({ data }) => {
        if (data && data.list.length > 0) {
          const alert = data.list[0];
          const tempAlerts: AlertByDayEvents[] = [
            ...(alert.contineousDrive ? alert.contineousDrive : []),
            ...(alert.padlock ? alert.padlock : []),
            ...(alert.freewheeling ? alert.freewheeling : []),
            ...(alert.freewheelingWrong ? alert.freewheelingWrong : []),
            ...(alert.harshBreak ? alert.harshBreak : []),
            ...(alert.harshacc ? alert.harshacc : []),
            ...(alert.highenginetemperature ? alert.highenginetemperature : []),
            ...(alert.idle
              ? alert.idle.map((idleAlert) => ({
                  ...idleAlert,
                  AlertStatus: idleAlert.remark ? "Closed" : "Open",
                }))
              : []),
            ...(alert.internalPower ? alert.internalPower : []),
            ...(alert.lowengineoilpressure ? alert.lowengineoilpressure : []),
            ...(alert.mainpower ? alert.mainpower : []),
            ...(alert.MainpowerConnected ? alert.MainpowerConnected : []),
            ...(alert.nightdrive ? alert.nightdrive : []),
            ...(alert.overspeed ? alert.overspeed : []),
            ...(alert.overspeedKMT ? alert.overspeedKMT : []),
            ...(alert.panic ? alert.panic : []),
            ...(alert.services ? alert.services : []),
            ...(alert.document ? alert.document : []),
            ...(alert.transitdelay ? alert.transitdelay : []),
            ...(alert.unlockonmove ? alert.unlockonmove : []),
            ...(alert.PoscoOverspeed ? alert.PoscoOverspeed : []),
            ...(alert.geofence ? alert.geofence : []),
            ...(alert.alcohol ? alert.alcohol : []),
          ];

          tempAlerts.sort((a, b) => {
            if (a.endtime && b.endtime)
              moment(b.endtime).unix() - moment(a.endtime).unix();
            return moment(b.starttime).unix() - moment(a.starttime).unix();
          });

          setAdjustedAlertsAsList(tempAlerts);
        }
        setLoading(false);
      });
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, alertOptions]);

  const fetchCategoryAlerts = ({
    alertType,
    categoryLabel,
    isPolling,
    isDTC,
    useCustomDateRange = false,
  }: {
    alertType: string;
    categoryLabel: string;
    isPolling?: boolean;
    isDTC: boolean;
    useCustomDateRange?: boolean;
  }) => {
    setCategoryLoading((prev) => ({ ...prev, [categoryLabel]: true }));

    const startDateTime =
      useCustomDateRange && customDateRange.length && customDateRange[0]
        ? moment(customDateRange[0]).format("YYYY-MM-DD HH:mm:ss")
        : moment(new Date()).startOf("day").format("YYYY-MM-DD HH:mm:ss");

    const endDateTime =
      useCustomDateRange && customDateRange.length && customDateRange[1]
        ? moment(customDateRange[1]).format("YYYY-MM-DD HH:mm:ss")
        : moment(new Date()).format("YYYY-MM-DD HH:mm:ss");

    getAlertsByDateTrigger({
      userId: userId,
      startDateTime,
      endDateTime,
      alertType: alertType,
      token: groupId,
      vehReg: isKmtAccount(Number(userId), Number(parentUser))
        ? selectedVehicle.vehReg
        : 0,
      vehId: isKmtAccount(Number(userId), Number(parentUser))
        ? selectedVehicle.vId
        : 0,
    })
      .then(({ data }) => {
        if (data && data.list.length > 0) {
          const alert = data.list[0];

          setAlertCount((prev) =>
            prev.map((category) => {
              if (category.label === categoryLabel && category.type !== "DTC") {
                const responseFieldName = getResponseFieldName(category.value);
                const regularAlertsCount =
                  (alert[responseFieldName as keyof typeof alert] as [])
                    ?.length || 0;

                return {
                  ...category,
                  count: regularAlertsCount,
                  isNewData: isPolling
                    ? category.count !== regularAlertsCount
                    : category.isNewData,
                };
              }
              return category;
            })
          );
        }
        setCategoryLoading((prev) => ({ ...prev, [categoryLabel]: false }));
      })
      .catch((error) => {
        setCategoryLoading((prev) => ({ ...prev, [categoryLabel]: false }));
      });
  };

  const fetchAllAlerts = (useCustomDate = false) => {
    if (userId && isPollingEnabled && pollingInterval > 0) {
      const allCategoriesToPoll = [
        {
          label: "Continuous Drive",
          apiType: "ContinousDrive",
          type: "DRIVER_BEHAVIOUR",
        },
        {
          label: "Free Wheeling",
          apiType: "Freewheeling",
          type: "DRIVER_BEHAVIOUR",
        },
        {
          label: "Diagnosed RPM",
          apiType: "freewheelingWrong",
          type: "DRIVER_BEHAVIOUR",
        },
        {
          label: "Harsh Acceleration",
          apiType: "harshAcceleration",
          type: "DRIVER_BEHAVIOUR",
        },
        {
          label: "Harsh Break",
          apiType: "harshBreaking",
          type: "DRIVER_BEHAVIOUR",
        },
        {
          label: "Night Drive",
          apiType: "NightDrive",
          type: "DRIVER_BEHAVIOUR",
        },
        { label: "Padlock", apiType: "padlock", type: "OTHERS" },
        {
          label: "Internal Battery Disconnected",
          apiType: "Internalpower",
          type: "OTHERS",
        },
        { label: "Overspeed", apiType: "Overspeeding", type: "OTHERS" },
        {
          label: "Main Power Connected",
          apiType: "MainpowerConnected",
          type: "OTHERS",
        },
        {
          label: "Main Power Disconnected",
          apiType: "Mainpower",
          type: "OTHERS",
        },
        { label: "Posco Overspeed", apiType: "PoscoOverspeed", type: "OTHERS" },
        { label: "Alcohol", apiType: "alcohol", type: "DRIVER_BEHAVIOUR" },
      ];

      // Filter out specific categories for user ID 833105
      const categoriesToPoll =
        Number(userId) === 833105
          ? allCategoriesToPoll.filter(
              (category) =>
                ![
                  "Continuous Drive",
                  "Night Drive",
                  "Alcohol",
                  "Padlock",
                  "Overspeed",
                  "Posco Overspeed",
                ].includes(category.label)
            )
          : allCategoriesToPoll;

      categoriesToPoll.forEach((category) => {
        fetchCategoryAlerts({
          alertType: category.apiType,
          categoryLabel: category.label,
          isPolling: !useCustomDate,
          isDTC: category.type === "DTC",
          useCustomDateRange: useCustomDate,
        });
      });
    }
  };

  useEffect(() => {
    fetchAllAlerts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pollingInterval, userId, isPollingEnabled]);

  const fetchUpdatedAlertsListOnly = ({
    alertType,
    endTime,
    startTime,
    isDTC,
    selectedAlertOptionValue,
  }: {
    alertType?: string;
    startTime?: Date;
    endTime?: Date;
    isDTC: boolean;
    selectedAlertOptionValue?: string;
  }) => {
    setLoading(true);

    getAlertsByDateTrigger({
      userId: userId,
      startDateTime: startTime
        ? moment(startTime).format("YYYY-MM-DD HH:mm:ss")
        : customDateRange.length && customDateRange[0]
        ? moment(customDateRange[0]?.toISOString()).format("YYYY-MM-DD HH:mm")
        : moment(new Date()).startOf("day").format("YYYY-MM-DD HH:mm:ss"),
      endDateTime: endTime
        ? moment(endTime).format("YYYY-MM-DD HH:mm:ss")
        : customDateRange.length && customDateRange[1]
        ? moment(customDateRange[1]?.toISOString()).format("YYYY-MM-DD HH:mm")
        : moment(new Date()).format("YYYY-MM-DD HH:mm:ss"),
      alertType: customDateRangeChanged
        ? "All"
        : alertType || (selectedAlertOption ? selectedAlertOption.value : ""),
      token: groupId,
      vehReg: isKmtAccount(Number(userId), Number(parentUser))
        ? selectedVehicle.vehReg
        : 0,
      vehId: isKmtAccount(Number(userId), Number(parentUser))
        ? selectedVehicle.vId
        : 0,
    }).then(({ data }) => {
      const isKMTAccount = isKmtAccount(Number(userId), Number(parentUser));

      if (isKMTAccount && isDTC) {
        getDtcAlertsTrigger({ vehicleId: 0, token: groupId }).then(
          ({ data: dtcData }) => {
            if (dtcData && dtcData.list.length > 0) {
              const convertedDTCAlerts = covertDtcToAlerts(
                dtcData.list,
                allVehicles
              );

              if (
                selectedAlertOptionValue &&
                isDTCLabel(selectedAlertOptionValue)
              ) {
                const dtcType = getDTCTypeFromLabel(selectedAlertOptionValue);
                if (dtcType) {
                  const filteredDTCAlerts = convertedDTCAlerts.filter(
                    (alert) => alert.exception_type === dtcType
                  );
                  setAdjustedAlertsAsList(filteredDTCAlerts);
                } else {
                  setAdjustedAlertsAsList(convertedDTCAlerts);
                }
              } else {
                setAdjustedAlertsAsList(convertedDTCAlerts);
              }
            }
            setLoading(false);
            setCustomDateRangeChanged(false);
            endTime ? setCurrentTime(endTime) : setCurrentTime(new Date());
          }
        );
      } else if (data && data.list.length > 0) {
        const alert = data.list[0];
        const tempAlerts: AlertByDayEvents[] = [
          ...(alert.contineousDrive ? alert.contineousDrive : []),
          ...(alert.padlock ? alert.padlock : []),
          ...(alert.freewheeling ? alert.freewheeling : []),
          ...(alert.freewheelingWrong ? alert.freewheelingWrong : []),
          ...(alert.harshBreak ? alert.harshBreak : []),
          ...(alert.harshacc ? alert.harshacc : []),
          ...(alert.highenginetemperature ? alert.highenginetemperature : []),
          ...(alert.idle
            ? alert.idle.map((idleAlert) => ({
                ...idleAlert,
                AlertStatus: idleAlert.remark ? "Closed" : "Open",
              }))
            : []),
          ...(alert.internalPower ? alert.internalPower : []),
          ...(alert.lowengineoilpressure ? alert.lowengineoilpressure : []),
          ...(alert.mainpower ? alert.mainpower : []),
          ...(alert.MainpowerConnected ? alert.MainpowerConnected : []),
          ...(alert.nightdrive ? alert.nightdrive : []),
          ...(alert.overspeed ? alert.overspeed : []),
          ...(alert.overspeedKMT ? alert.overspeedKMT : []),
          ...(alert.panic ? alert.panic : []),
          ...(alert.services ? alert.services : []),
          ...(alert.document ? alert.document : []),
          ...(alert.transitdelay ? alert.transitdelay : []),
          ...(alert.unlockonmove ? alert.unlockonmove : []),
          ...(alert.PoscoOverspeed ? alert.PoscoOverspeed : []),
          ...(alert.geofence ? alert.geofence : []),
          ...(alert.alcohol ? alert.alcohol : []),
        ];

        tempAlerts.sort((a, b) => {
          if (a.endtime && b.endtime)
            return moment(b.endtime).unix() - moment(a.endtime).unix();
          return moment(b.starttime).unix() - moment(a.starttime).unix();
        });

        setAdjustedAlertsAsList(tempAlerts);
        setLoading(false);
        setCustomDateRangeChanged(false);
        endTime ? setCurrentTime(endTime) : setCurrentTime(new Date());
      } else {
        setAdjustedAlertsAsList([]);
        setLoading(false);
        setCustomDateRangeChanged(false);
      }
    });
  };

  const fetchUpdatedAlertsNotificationCard = (alertType?: string) => {
    setLoading(true);

    getAlertsByDateTrigger({
      userId: userId,
      startDateTime:
        customDateRange.length && customDateRange[0]
          ? moment(customDateRange[0]?.toISOString()).format("YYYY-MM-DD HH:mm")
          : moment(new Date()).startOf("day").format("YYYY-MM-DD HH:mm:ss"),
      endDateTime:
        customDateRange.length && customDateRange[1]
          ? moment(customDateRange[1]?.toISOString()).format("YYYY-MM-DD HH:mm")
          : moment(new Date()).format("YYYY-MM-DD HH:mm:ss"),
      alertType: customDateRangeChanged
        ? "All"
        : alertType || (selectedAlertOption ? selectedAlertOption.value : ""),
      token: groupId,
      vehReg: isKmtAccount(Number(userId), Number(parentUser))
        ? selectedVehicle.vehReg
        : 0,
      vehId: isKmtAccount(Number(userId), Number(parentUser))
        ? selectedVehicle.vId
        : 0,
    }).then(({ data }) => {
      const isKMTAccount = isKmtAccount(Number(userId), Number(parentUser));
      let convertedDTCAlerts: AlertByDayEvents[] | null = null;
      if (isKMTAccount) {
        getDtcAlertsTrigger({ vehicleId: 0, token: groupId }).then(
          ({ data: dtcData }) => {
            if (dtcData && dtcData.list.length > 0) {
              convertedDTCAlerts = covertDtcToAlerts(dtcData.list, allVehicles);

              if (data) {
                getAdjustedAlerts({
                  data: data.list,
                  setAdjustAlertsAsList: setAdjustedAlertsAsList,
                  setAlertCount,
                  dtcAlerts: convertedDTCAlerts,
                  selectedAlertOption: alertType,
                  isDTC: true,
                });
                setLoading(false);

                setCurrentTime(new Date());
                setCustomDateRangeChanged(false);
              }
            }
          }
        );
      } else if (data) {
        getAdjustedAlerts({
          data: data.list,
          setAdjustAlertsAsList: setAdjustedAlertsAsList,
          setAlertCount,
          selectedAlertOption: alertType,
          isDTC: false,
        });
        setLoading(false);

        setCurrentTime(new Date());
        setCustomDateRangeChanged(false);
      }
    });
  };

  const [filters, setFilters] = useState<{
    vehicleNo: string;
    alertType: string;
    location: string;
    status: string;
  }>({
    vehicleNo: "",
    alertType: "",
    location: "",
    status: "",
  });
  const filtersDeffered = useDeferredValue(filters);
  const [downloadReport, setDownloadReport] = useState<
    DownloadReportTs | undefined
  >();
  const isFiltersLoading =
    filtersDeffered.alertType !== filters.alertType ||
    filtersDeffered.location !== filters.location ||
    filtersDeffered.status !== filters.status ||
    filtersDeffered.vehicleNo !== filters.vehicleNo;

  const filteredAlerts = useMemo(() => {
    if (!adjustedAlertsAsList) return [];

    return adjustedAlertsAsList.filter((alert) => {
      const matchesVehicle =
        !filtersDeffered.vehicleNo ||
        alert.vehicle_no
          .toString()
          .toLowerCase()
          .includes(filtersDeffered.vehicleNo.toLowerCase());

      const matchesAlertType =
        !filtersDeffered.alertType ||
        alert.exception_type
          .toLowerCase()
          .includes(filtersDeffered.alertType.toLowerCase());

      const matchesLocation =
        !filtersDeffered.location ||
        (alert.startlocation &&
          alert.startlocation
            .toLowerCase()
            .includes(filtersDeffered.location.toLowerCase())) ||
        (alert.endlocation &&
          alert.endlocation
            .toLowerCase()
            .includes(filtersDeffered.location.toLowerCase()));

      const alertStatus = alert.remark ? "closed" : "open";
      const matchesStatus =
        !filtersDeffered.status ||
        alertStatus === filtersDeffered.status.toLowerCase();

      return (
        matchesVehicle && matchesAlertType && matchesLocation && matchesStatus
      );
    });
  }, [adjustedAlertsAsList, filtersDeffered]);

  const clearFilters = () => {
    setFilters({
      vehicleNo: "",
      alertType: "",
      location: "",
      status: "",
    });
  };

  const getFilterDropdown = () => {
    const isIDLE =
      (selectedAlertOption && selectedAlertOption.label === "idle") ||
      (selectedAlertOption && selectedAlertOption.label === "Idle");
    const isDTC = isValidDTCAlert(
      selectedAlertOption && selectedAlertOption.label
    );

    return (
      <div className="p-4 w-80 bg-white border border-gray-200 rounded-lg shadow-lg">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Vehicle Number
            </label>
            <Input
              placeholder="Filter by vehicle number"
              value={filters.vehicleNo}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, vehicleNo: e.target.value }))
              }
              className="w-full"
              size="small"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Alert Type
            </label>
            <Input
              placeholder="Filter by alert type"
              value={filters.alertType}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, alertType: e.target.value }))
              }
              className="w-full"
              size="small"
            />
          </div>

          {!isDTC ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Location
              </label>
              <Input
                placeholder="Filter by location"
                value={filters.location}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, location: e.target.value }))
                }
                className="w-full"
                size="small"
              />
            </div>
          ) : null}

          {isIDLE ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <Select
                placeholder="Filter by status"
                value={filters.status || undefined}
                onChange={(value) =>
                  setFilters((prev) => ({ ...prev, status: value || "" }))
                }
                className="w-full"
                size="small"
                allowClear
                options={[
                  { value: "open", label: "Open" },
                  { value: "closed", label: "Closed" },
                ]}
              />
            </div>
          ) : null}

          <div className="flex justify-between pt-2">
            <Button
              onClick={clearFilters}
              icon={<ClearOutlined />}
              size="small"
            >
              Clear
            </Button>
          </div>
        </div>
      </div>
    );
  };

  const handleDownload = () => {
    const validDTCAlert = isValidDTCAlert(
      selectedAlertOption && selectedAlertOption.label
    );
    const alerts = filteredAlerts;

    if (validDTCAlert) {
      const rows = alerts.map((vehicle: AlertByDayEvents) => ({
        ["Vehicle No"]: vehicle.vehicle_no,
        ["Alert Type"]: vehicle.exception_type,
        ["Description"]: vehicle.startlocation,
        ["Code"]: vehicle.route_name,
        ["Severity"]: vehicle.InvoiceDate,
      }));

      const head = Object.keys(rows[0] || {});
      const body = rows.map((row) => Object.values(row));

      setDownloadReport({
        title: `${
          selectedAlertOption && selectedAlertOption.label
        } Alert Report`,
        excel: {
          title: `${selectedAlertOption && selectedAlertOption.label}`,
          rows,
          footer: [],
        },
        pdf: {
          head: [head],
          body: body,
          title: `${
            selectedAlertOption && selectedAlertOption.label
          } Alert Report`,
          pageSize: "a3",
        },
      });
    } else {
      const rows = alerts.map((vehicle: AlertByDayEvents) => ({
        ["Alert Type"]: vehicle.exception_type,
        ["Vehicle No"]: vehicle.vehicle_no,
        ["Start Time"]: vehicle.starttime
          ? moment(new Date(vehicle.starttime)).format("DD-MM-yyyy HH:mm:ss")
          : "",
        ["Start Location"]: vehicle.startlocation
          ? vehicle.startlocation?.replaceAll("_", " ")
          : "",
        ["End Time"]:
          vehicle.endtime && vehicle.journey_statusfinal !== "Ongoing"
            ? moment(new Date(vehicle.endtime)).format("DD-MM-yyyy HH:mm:ss")
            : vehicle.journey_statusfinal === "Ongoing"
            ? "Ongoing"
            : "",
        ["End Location"]: vehicle.endlocation
          ? vehicle.endlocation?.replaceAll("_", " ")
          : "",
        Distance:
          vehicle.KM && vehicle.KM !== "NA"
            ? Number(vehicle.KM).toFixed(2)
            : "",
        Duration: vehicle.duration || "",
        Speed: vehicle.speed || "",
        ["Halting Hour"]: vehicle.hour || "",
        ["Remarks"]: vehicle.remark || "",
        ["Alert Status"]: vehicle.remark ? "Closed" : "Open",
      }));

      const head = Object.keys(rows[0] || {});
      const body = rows.map((row) => Object.values(row));

      setDownloadReport({
        title: `${
          selectedAlertOption && selectedAlertOption.label
        } Alert Report`,
        excel: {
          title: `${selectedAlertOption && selectedAlertOption.label}`,
          rows,
          footer: [],
        },
        pdf: {
          head: [head],
          body: body,
          title: `${
            selectedAlertOption && selectedAlertOption.label
          } Alert Report`,
          pageSize: "a3",
        },
      });
    }
  };

  return (
    <div>
      <Card
        styles={{
          body: {
            padding: 0,
            background: "transparent",
            borderRadius: "0px",
            border: 0,
          },
        }}
        style={{
          borderRadius: "0px",
          background: "transparent",
          border: 0,
          boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.1)",
        }}
      >
        <div className="w-full flex items-center justify-between bg-white px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            {isAlertManagement ? (
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-gray-800">
                  <span
                    className="text-gray-500 cursor-pointer hover:text-gray-700 transition-colors"
                    onClick={() => setIsAlertManagement(false)}
                  >
                    Alerts
                  </span>
                  <span className="text-gray-400 mx-2">/</span>
                  <span>Alerts Management</span>
                </h1>
              </div>
            ) : (
              <h1 className="text-2xl font-bold text-gray-800">
                Vehicle Alerts
              </h1>
            )}
          </div>
          <div className="flex items-center gap-4">
            {isAlertManagement ? (
              <div className="flex items-center gap-3">
                <Tooltip title="Create Alert" mouseEnterDelay={1}>
                  <Button
                    type="primary"
                    icon={<PlusCircleFilled />}
                    className="bg-blue-600 hover:bg-blue-700 border-blue-600"
                    onClick={() => {
                      setIsModalActive(true);
                      setModalViewToggle("CREATE");
                    }}
                  >
                    Create Alert
                  </Button>
                </Tooltip>
              </div>
            ) : (
              <div className="flex gap-3 items-center">
                <div className="w-[350px]">
                  <CustomDatePicker
                    dateRange={customDateRange}
                    setDateRange={(e) => {
                      setCustomDateRange(e);
                      setCustomDateRangeChanged(true);
                    }}
                    datePickerStyles="h-[30px] rounded-lg border-gray-300"
                    disabled={
                      isGetAlertsByDateLoading ||
                      loading ||
                      alertCount.length === 0 ||
                      alertOptions === undefined ||
                      alertOptions.length === 0
                    }
                  />
                </div>

                <Button
                  type="primary"
                  size="middle"
                  className="bg-emerald-600 hover:bg-emerald-700 border-emerald-600 px-6"
                  disabled={
                    isGetAlertsByDateLoading ||
                    loading ||
                    alertCount.length === 0 ||
                    alertOptions === undefined ||
                    alertOptions.length === 0
                  }
                  onClick={() => {
                    // If custom date range is set, use it for fetching alerts
                    if (customDateRangeChanged) {
                      fetchAllAlerts(true);
                      // Also fetch the list view data with custom date range
                      fetchUpdatedAlertsNotificationCard();
                    } else {
                      fetchAllAlerts();
                    }
                  }}
                >
                  Submit
                </Button>
              </div>
            )}

            <Tooltip
              title={isAlertManagement ? "View Alerts" : "Alerts Management"}
              mouseEnterDelay={1}
            >
              <Button
                type="text"
                icon={<SettingFilled />}
                className="text-gray-600 hover:text-gray-800 hover:bg-gray-100"
                onClick={() => setIsAlertManagement((prev) => !prev)}
              />
            </Tooltip>
          </div>
        </div>
        {notificationContextHolder}
        {isAlertManagement ? (
          <AlertsManagement
            modalViewToggle={modalViewToggle}
            setModalViewToggle={setModalViewToggle}
            isModalActive={isModalActive}
            setIsModalActive={setIsModalActive}
            isDrawerActive={isDrawerActive}
            setIsDrawerActive={setIsDrawerActive}
            isServicesAndDocumentsDrawerActive={
              isServicesAndDocumentsDrawerActive
            }
            setIsServicesAndDocumentsDrawerActive={
              setIsServicesAndDocumentsDrawerActive
            }
          />
        ) : (
          <>
            {Number(userId) === 3356 ||
            Number(parentUser) === 3356 ||
            Number(userId) === 82815 ||
            Number(userId) === 87470 ||
            Number(parentUser) === 87470 ||
            Number(userId) === 833105 ||
            (Number(parentUser) === 82815 &&
              alertOptions &&
              alertOptions.length > 0) ? (
              <div className="flex">
                <div className="w-72 bg-white  shadow-sm max-h-[calc(100vh-125px)] overflow-y-auto">
                  <div className="">
                    <div className="bg-blue-50 px-3 py-2 sticky top-0 z-10">
                      <h3 className="font-medium text-blue-800 text-xs uppercase tracking-wide">
                        Driver Behaviour (
                        {alertCount
                          .filter(
                            (option) => option.type === "DRIVER_BEHAVIOUR"
                          )
                          .reduce((sum, option) => sum + option.count, 0)}
                        )
                      </h3>
                    </div>
                    <div className="p-1 space-y-0.5">
                      {alertCount
                        .filter((option) => option.type === "DRIVER_BEHAVIOUR")
                        .map((option) => (
                          <div
                            key={option.value}
                            className={`flex items-center justify-between px-3 py-2 cursor-pointer transition-all duration-150 relative ${
                              selectedAlertOption &&
                              selectedAlertOption.label === option.label
                                ? "bg-blue-100 border-l-3 border-blue-500"
                                : "hover:bg-blue-25 hover:bg-opacity-50"
                            }`}
                            onClick={() => {
                              // Find matching alert option, or create one from allAlertOptions if not found
                              let matchingAlert = alertOptions?.find(
                                (alert) => alert.label === option.label
                              );

                              if (!matchingAlert) {
                                // Fallback: find from allAlertOptions
                                matchingAlert = allAlertOptions.find(
                                  (alert) => alert.label === option.label
                                );
                              }

                              if (matchingAlert) {
                                setSelectedAlertOption(matchingAlert);
                                setAlertCount((prev) =>
                                  prev.map((prevOption) => {
                                    if (prevOption.value === option.value) {
                                      return {
                                        ...prevOption,
                                        isNewData: false,
                                      };
                                    }
                                    return prevOption;
                                  })
                                );
                                fetchUpdatedAlertsListOnly({
                                  alertType: matchingAlert.value,
                                  isDTC: false,
                                });
                              }
                            }}
                          >
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium text-gray-700 text-xs truncate">
                                {option.title}
                              </h4>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                                {option.count}
                              </span>
                              {categoryLoading[option.label] && (
                                <div className="w-3 h-3 border border-blue-600 border-t-transparent rounded-full animate-spin" />
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>

                  <div className="">
                    <div className="bg-orange-50 px-3 py-2 sticky top-0 z-10">
                      <h3 className="font-medium text-orange-800 text-xs uppercase tracking-wide">
                        Others (
                        {alertCount
                          .filter((option) => option.type === "OTHERS")
                          .reduce((sum, option) => sum + option.count, 0)}
                        )
                      </h3>
                    </div>
                    <div className="p-1 space-y-0.5">
                      {alertCount
                        .filter((option) => option.type === "OTHERS")
                        .map((option) => (
                          <div
                            key={option.value}
                            className={`flex items-center justify-between px-3 py-2 cursor-pointer transition-all duration-150 relative ${
                              selectedAlertOption &&
                              selectedAlertOption.label === option.label
                                ? "bg-orange-100 border-l-3 border-orange-500"
                                : "hover:bg-orange-25 hover:bg-opacity-50"
                            }`}
                            onClick={() => {
                              // Find matching alert option, or create one from allAlertOptions if not found
                              let matchingAlert = alertOptions?.find(
                                (alert) => alert.label === option.label
                              );

                              if (!matchingAlert) {
                                // Fallback: find from allAlertOptions
                                matchingAlert = allAlertOptions.find(
                                  (alert) => alert.label === option.label
                                );
                              }

                              if (matchingAlert) {
                                setSelectedAlertOption(matchingAlert);
                                setAlertCount((prev) =>
                                  prev.map((prevOption) => {
                                    if (prevOption.value === option.value) {
                                      return {
                                        ...prevOption,
                                        isNewData: false,
                                      };
                                    }
                                    return prevOption;
                                  })
                                );
                                fetchUpdatedAlertsListOnly({
                                  alertType: matchingAlert.value,
                                  isDTC: false,
                                });
                              }
                            }}
                          >
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium text-gray-700 text-xs truncate">
                                {option.title}
                              </h4>
                            </div>
                            <span className="text-xs font-semibold text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded ml-2">
                              {option.count}
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>

                  <div>
                    <div className="bg-red-50 px-3 py-2 sticky top-0 z-10">
                      <h3 className="font-medium text-red-800 text-xs uppercase tracking-wide">
                        DTC (
                        {alertCount
                          .filter((option) => option.type === "DTC")
                          .reduce((sum, option) => sum + option.count, 0)}
                        )
                      </h3>
                    </div>
                    <div className="p-1 space-y-0.5">
                      {alertCount
                        .filter((option) => option.type === "DTC")
                        .map((option) => (
                          <div
                            key={option.value}
                            className={`flex items-center justify-between px-3 py-2 cursor-pointer transition-all duration-150 relative ${
                              selectedAlertOption &&
                              selectedAlertOption.label === option.label
                                ? "bg-red-100 border-l-3 border-red-500"
                                : "hover:bg-red-25 hover:bg-opacity-50"
                            }`}
                            onClick={() => {
                              // Find matching alert option, or create one from allAlertOptions if not found
                              let matchingAlert = alertOptions?.find(
                                (alert) => alert.label === option.label
                              );

                              if (!matchingAlert) {
                                // Fallback: find from allAlertOptions
                                matchingAlert = allAlertOptions.find(
                                  (alert) => alert.label === option.label
                                );
                              }

                              if (matchingAlert) {
                                setSelectedAlertOption(matchingAlert);
                                setAlertCount((prev) =>
                                  prev.map((prevOption) => {
                                    if (prevOption.value === option.value) {
                                      return {
                                        ...prevOption,
                                        isNewData: false,
                                      };
                                    }
                                    return prevOption;
                                  })
                                );
                                fetchUpdatedAlertsListOnly({
                                  alertType: option.label,
                                  selectedAlertOptionValue: option.label,
                                  isDTC: true,
                                });
                              }
                            }}
                          >
                            {option.isNewData && (
                              <div className="absolute top-0 right-0 w-1.5 h-1.5 bg-green-500 rounded-full" />
                            )}
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium text-gray-700 text-xs truncate">
                                {option.title}
                              </h4>
                            </div>
                            <span className="text-xs font-semibold text-red-600 bg-red-50 px-1.5 py-0.5 rounded ml-2">
                              {option.count}
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>

                <div className="flex-1 bg-white shadow-sm border-l border-gray-200">
                  <div className="flex items-center justify-between px-6 py-4 bg-gray-50 drop-shadow-sm">
                    <div className="flex items-center justify-between gap-6 w-full">
                      <div className="flex items-center">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-600">
                            {filteredAlerts.length !==
                              adjustedAlertsAsList.length &&
                              `(of ${adjustedAlertsAsList.length})`}
                          </span>
                          {(filters.vehicleNo ||
                            filters.alertType ||
                            filters.location ||
                            filters.status) && (
                            <Tag color="blue" className="text-xs">
                              Filtered
                            </Tag>
                          )}
                        </div>
                        <div className="flex items-center">
                          <span className="text-sm text-gray-600">
                            Auto Refresh:
                          </span>
                          <button
                            className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                              isPollingEnabled
                                ? "bg-green-100 text-green-700 hover:bg-green-200"
                                : "bg-red-100 text-red-700 hover:bg-red-200"
                            }`}
                            onClick={() => setIsPollingEnabled((prev) => !prev)}
                          >
                            {isPollingEnabled ? "ON" : "OFF"}
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Dropdown
                          trigger={["click"]}
                          dropdownRender={() => getFilterDropdown()}
                          placement="bottomRight"
                        >
                          <Button
                            icon={<FilterOutlined />}
                            size="small"
                            className={`${
                              filters.vehicleNo ||
                              filters.alertType ||
                              filters.location ||
                              filters.status
                                ? "border-blue-500 text-blue-600"
                                : ""
                            }`}
                          >
                            Filter
                          </Button>
                        </Dropdown>
                        <Button
                          icon={<DownloadOutlined />}
                          onClick={handleDownload}
                          size="small"
                          disabled={filteredAlerts.length === 0}
                        >
                          Download
                        </Button>
                      </div>
                    </div>
                  </div>
                  <div className="pb-4">
                    <div className="flex items-center gap-2 pt-2 pb-2 mb-2 pl-6 text-sm bg-gray-100">
                      <span className="text-sm text-gray-600">
                        Last Updated:
                      </span>
                      <span className="text-sm font-medium text-gray-800">
                        {currentTime.toLocaleString("en-US", { hour12: true })}
                      </span>
                    </div>
                    <AlertsListView
                      adjustedAlertsAsList={adjustedAlertsAsList}
                      filteredAlerts={filteredAlerts}
                      loading={
                        loading ||
                        alertCount.length === 0 ||
                        alertOptions === undefined ||
                        alertOptions.length === 0 ||
                        isFiltersLoading
                      }
                      selectedAlert={
                        selectedAlertOption && selectedAlertOption.label
                      }
                      fetchUpdatedAlertsNotificationCard={
                        fetchUpdatedAlertsNotificationCard
                      }
                      api={api}
                      getFilterDropdown={getFilterDropdown}
                      filters={filters}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="">
                <div className="bg-white shadow-sm b">
                  <div className="flex items-center justify-between px-6 py-4 bg-gray-50 drop-shadow-sm">
                    <div className="flex items-center justify-between gap-6 w-full">
                      <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-600">
                            Total Alerts: {filteredAlerts.length}{" "}
                            {filteredAlerts.length !==
                              adjustedAlertsAsList.length &&
                              `(of ${adjustedAlertsAsList.length})`}
                          </span>
                          {(filters.vehicleNo ||
                            filters.alertType ||
                            filters.location ||
                            filters.status) && (
                            <Tag color="blue" className="text-xs">
                              Filtered
                            </Tag>
                          )}
                        </div>
                        <div className="flex items-center">
                          <span className="text-sm text-gray-600">
                            Auto Refresh:
                          </span>
                          <button
                            className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                              isPollingEnabled
                                ? "bg-green-100 text-green-700 hover:bg-green-200"
                                : "bg-red-100 text-red-700 hover:bg-red-200"
                            }`}
                            onClick={() => setIsPollingEnabled((prev) => !prev)}
                          >
                            {isPollingEnabled ? "ON" : "OFF"}
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Dropdown
                          trigger={["click"]}
                          dropdownRender={() => getFilterDropdown()}
                          placement="bottomRight"
                        >
                          <Button
                            icon={<FilterOutlined />}
                            size="small"
                            className={`${
                              filters.vehicleNo ||
                              filters.alertType ||
                              filters.location ||
                              filters.status
                                ? "border-blue-500 text-blue-600"
                                : ""
                            }`}
                          >
                            Filter
                          </Button>
                        </Dropdown>
                        <Button
                          icon={<DownloadOutlined />}
                          onClick={handleDownload}
                          size="small"
                          disabled={filteredAlerts.length === 0}
                        >
                          Download
                        </Button>
                      </div>
                    </div>
                  </div>
                  <div className="p-4">
                    <AlertsListView
                      adjustedAlertsAsList={adjustedAlertsAsList}
                      filteredAlerts={filteredAlerts}
                      loading={
                        loading ||
                        alertCount.length === 0 ||
                        alertOptions === undefined ||
                        alertOptions.length === 0
                      }
                      selectedAlert={
                        selectedAlertOption && selectedAlertOption.label
                      }
                      fetchUpdatedAlertsNotificationCard={
                        fetchUpdatedAlertsNotificationCard
                      }
                      api={api}
                      getFilterDropdown={getFilterDropdown}
                      filters={filters}
                    />
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
      <DownloadReportsModal
        downloadReport={downloadReport}
        setDownloadReport={setDownloadReport}
      />
    </div>
  );
};
