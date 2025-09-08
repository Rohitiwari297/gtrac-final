"use client";

import VehicleUsage from "./VehicleUsage";

// Helper component to connect Redux and render GearPieChart

import {
  useGetAlertsByDateQuery,
  useGetDTCResultQuery,
  useGetVehiclesByStatusQuery,
} from "@/app/_globalRedux/services/trackingDashboard";
import { RootState } from "@/app/_globalRedux/store";
import {
  Button,
  Card,
  ConfigProvider,
  Segmented,
  Spin,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ColumnsType, TableProps } from "antd/es/table";
import type { FilterDropdownProps } from "antd/es/table/interface";
import Image from "next/image";
import React, { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { GearUtilizationPie } from "./GearUtlizationPie";

const faultCategoryColors: Record<string, string> = {
  Battery: "#FF9800",
  General: "#2196F3",
  "Simulated Category": "#9C27B0",
  Engine: "#4CAF50",
  Sensor: "#F44336",
  Brake: "#795548",
  Acceleration: "#00BCD4",
  // Add more mappings as needed
};

function getCategoryColor(category: string) {
  return faultCategoryColors[category] || "#607D8B";
}

// Generate a light shade for background
function getLightColor(hex: string, percent = 0.85) {
  let r = 0,
    g = 0,
    b = 0;
  if (hex.length === 7) {
    r = parseInt(hex.slice(1, 3), 16);
    g = parseInt(hex.slice(3, 5), 16);
    b = parseInt(hex.slice(5, 7), 16);
  }
  r = Math.round(r + (255 - r) * percent);
  g = Math.round(g + (255 - g) * percent);
  b = Math.round(b + (255 - b) * percent);
  return `rgb(${r},${g},${b})`;
}

const { Title } = Typography;

function parseModel(model = "") {
  const parts = typeof model === "string" ? model.split(" ") : [];
  let make = "";
  let bsLevel = "";
  let year = "";
  if (parts.length >= 3) {
    make = parts[0];
    bsLevel = parts[1];
    year = parts[2];
  } else if (parts.length === 2) {
    make = parts[0];
    bsLevel = parts[1];
  } else if (parts.length === 1) {
    make = parts[0];
  }
  return { make, bsLevel, year };
}

type FleetReportRow = {
  key: string | number;
  vehReg: string;
  make: string;
  year: string;
  bsLevel: string;
  faultCategories?: string;
  alerts?: any[];
  mileage?: any;
  idle?: any;
  speed?: any;
};

const FleetReportPage = () => {
  const { userId, groupId, parentUser } = useSelector(
    (state: RootState) => state.auth
  ) || {
    userId: "833105",
    groupId: "59872",
    parentUser: "1",
  };

  const { data, isLoading } = useGetVehiclesByStatusQuery({
    token: groupId?.toString() || "59872",
    userId: userId?.toString() || "833105",
    pUserId: parentUser?.toString() || "1",
    mode: "",
  });

  const { data: dtcApiData } = useGetDTCResultQuery({
    vehicleId: 0,
    token: groupId?.toString() || "59872",
  });

  const { data: allAlertsApiData, isLoading: allAlertsLoading } =
    useGetAlertsByDateQuery({
      userId: userId?.toString() || "833105",
      token: groupId?.toString() || "59872",
      alertType: "All",
      startDateTime: "2025-08-19 00:00",
      endDateTime: "2025-08-19 12:41",
      vehReg: "",
      vehId: 0,
    });

  const [dtcResults, setDtcResults] = useState<Record<string, any>>({});

  // Fetch all DTC results once and build sys_service_id lookup
  useEffect(() => {
    // Use Redux API result instead of manual fetch
    if (dtcApiData && Array.isArray(dtcApiData.list)) {
      const dtcMap: Record<string, any> = {};
      dtcApiData.list.forEach((dtc: any) => {
        if (dtc.sys_service_id) {
          dtcMap[String(dtc.sys_service_id)] = dtc;
        }
      });
      setDtcResults(dtcMap);
    } else {
      setDtcResults({});
    }
  }, [dtcApiData]);

  const [alertsData, setAlertsData] = useState<Record<string, any[]>>({});
  const [alertsLoading, setAlertsLoading] = useState<boolean>(true);

  // Fetch all alerts once and build vehicle_no lookup
  useEffect(() => {
    // Use Redux API result instead of manual fetch
    setAlertsLoading(allAlertsLoading);
    if (allAlertsApiData && Array.isArray(allAlertsApiData.list)) {
      const alertMap: Record<string, any[]> = {};
      allAlertsApiData.list.forEach((alertGroup: any) => {
        Object.keys(alertGroup).forEach((key) => {
          if (Array.isArray(alertGroup[key])) {
            alertGroup[key].forEach((alert: any) => {
              if (alert.vehicle_no) {
                if (!alertMap[alert.vehicle_no])
                  alertMap[alert.vehicle_no] = [];
                alertMap[alert.vehicle_no].push(alert);
              }
            });
          }
        });
      });
      setAlertsData(alertMap);
    } else {
      setAlertsData({});
    }
  }, [allAlertsApiData, allAlertsLoading]);

  const [mileageData, setMileageData] = useState<Record<string, any>>({});
  const [mileageLoading, setMileageLoading] = useState<boolean>(true);

  // Fetch mileage and kilometer data for all vehicles
  useEffect(() => {
    async function fetchAllMileage() {
      setMileageLoading(true);
      if (!data?.list) return;
      const promises = data.list.map((item: any) =>
        fetch(
          `${process.env.NEXT_PUBLIC_TRACKING_DASHBOARD}/getpathwithDateDaignostic?vId=${item.vId}&startdate=2025-08-19%2000:00&enddate=2025-08-19%2023:59&requestfor=0&userid=833105`
        )
          .then((res) => res.json())
          .then((mileage) => ({ vId: item.vId, mileage }))
          .catch(() => ({ vId: item.vId, mileage: null }))
      );
      const results = await Promise.all(promises);
      const mileageMap: Record<string, any> = {};
      results.forEach(({ vId, mileage }) => {
        mileageMap[vId] = mileage;
      });
      setMileageData(mileageMap);
      setMileageLoading(false);
    }
    fetchAllMileage();
  }, [data]);

  const tableData: FleetReportRow[] = useMemo(() => {
    if (!data?.list) return [];
    return data.list.map((item: any) => {
      const { make, bsLevel, year } = parseModel(item.gpsDtl?.model || "");
      // speed is inside gpsDtl in the API response
      const speed =
        typeof item.gpsDtl?.speed === "number"
          ? item.gpsDtl.speed
          : Number(item.gpsDtl?.speed);

      let faultCategories = "";
      const dtc = dtcResults[String(item.vId)];
      if (dtc && typeof dtc === "object") {
        const categories: string[] = [];
        for (let i = 1; i <= 10; i++) {
          const cat = dtc[`SPN${i}_Category`];
          if (cat) categories.push(cat);
        }
        faultCategories = categories.join(", ");
      }
      // Get alerts for this vehicle
      const alerts = alertsData[item.vehReg] || [];
      // Get mileage data for this vehicle
      const mileage = mileageData[item.vId];
      // Calculate Idle value
      let idleValue = null;
      if (mileage && Array.isArray(mileage.data) && mileage.data.length > 0) {
        const first = mileage.data[0]?.engineTotalIdleFuelUsedend;
        const last =
          mileage.data[mileage.data.length - 1]?.engineTotalIdleFuelUsedend;
        if (first !== undefined && last !== undefined) {
          idleValue = Math.abs(Number(last) - Number(first));
        }
      }
      return {
        key: item.vId,
        vehReg: item.vehReg,
        make,
        year,
        bsLevel,
        faultCategories,
        alerts,
        mileage,
        idle: idleValue,
        speed,
      };
    });
  }, [data, dtcResults, alertsData, mileageData]);

  // Get unique values for filters
  const vehicleNumbers = useMemo(
    () =>
      Array.from(new Set(tableData.map((row) => row.vehReg))).filter(Boolean),
    [tableData]
  );
  const makes = useMemo(
    () => Array.from(new Set(tableData.map((row) => row.make))).filter(Boolean),
    [tableData]
  );
  const years = useMemo(
    () => Array.from(new Set(tableData.map((row) => row.year))).filter(Boolean),
    [tableData]
  );
  const bsLevels = useMemo(
    () =>
      Array.from(new Set(tableData.map((row) => row.bsLevel))).filter(Boolean),
    [tableData]
  );
  // Unique fault categories (split by comma, flatten, filter empty, dedupe)
  const faultCategoriesList = useMemo(() => {
    const allCats = tableData
      .map(
        (row) =>
          row.faultCategories
            ?.split(",")
            .map((cat) => cat.trim())
            .filter(Boolean) || []
      )
      .flat();
    return Array.from(new Set(allCats)).filter(Boolean);
  }, [tableData]);
  // Unique alert categories (exception_type) from all alerts
  const alertCategoriesList = useMemo(() => {
    const allAlerts = Object.values(alertsData).flat();
    const allTypes = allAlerts.map((a) => a.exception_type).filter(Boolean);
    return Array.from(new Set(allTypes)).filter(Boolean);
  }, [alertsData]);

  // Filter state
  const [filteredVehReg, setFilteredVehReg] = React.useState<string[]>([]);
  const [filteredMake, setFilteredMake] = React.useState<string[]>([]);
  const [filteredYear, setFilteredYear] = React.useState<string[]>([]);
  const [filteredBSLevel, setFilteredBSLevel] = React.useState<string[]>([]);
  const [filteredFaultCategories, setFilteredFaultCategories] = React.useState<
    string[]
  >([]);
  const [filteredAlertCategories, setFilteredAlertCategories] = useState<
    string[]
  >([]);
  const [filteredMileage, setFilteredMileage] = useState<string[]>([]);
  const [filteredKilometers, setFilteredKilometers] = useState<string[]>([]);

  // Sorting state
  const [sortInfo, setSortInfo] = React.useState<{
    columnKey?: string;
    order?: "ascend" | "descend";
  }>({});

  // Filtered data
  const filteredData = useMemo(() => {
    return tableData.filter((row) => {
      const vehRegMatch =
        filteredVehReg.length === 0 || filteredVehReg.includes(row.vehReg);
      const makeMatch =
        filteredMake.length === 0 || filteredMake.includes(row.make);
      const yearMatch =
        filteredYear.length === 0 || filteredYear.includes(row.year);
      const speed =
        filteredVehReg.length === 0 || filteredVehReg.includes(row.speed);
      const bsLevelMatch =
        filteredBSLevel.length === 0 || filteredBSLevel.includes(row.bsLevel);
      const faultCatMatch =
        filteredFaultCategories.length === 0 ||
        (row.faultCategories &&
          row.faultCategories
            .split(",")
            .map((cat) => cat.trim())
            .some((cat) => filteredFaultCategories.includes(cat)));

      const alertCatMatch =
        filteredAlertCategories.length === 0 ||
        (row.alerts &&
          Array.from(
            new Set(row.alerts.map((a) => a.exception_type).filter(Boolean))
          ).some((type) => filteredAlertCategories.includes(type)));
      // Mileage filter
      const mileageValue = row.mileage?.totalmileage
        ? Number(row.mileage.totalmileage)
        : null;
      let mileageMatch = true;
      if (filteredMileage.length > 0) {
        mileageMatch = filteredMileage.some((range) => {
          if (range === "0 to 2")
            return (
              mileageValue !== null && mileageValue >= 0 && mileageValue < 2
            );
          if (range === "2 to 4")
            return (
              mileageValue !== null && mileageValue >= 2 && mileageValue < 4
            );
          if (range === "4 to 5")
            return (
              mileageValue !== null && mileageValue >= 4 && mileageValue < 5
            );
          if (range === "5 and above")
            return mileageValue !== null && mileageValue >= 5;
          return false;
        });
      }
      // Kilometers filter
      const kmValue = row.mileage?.totalDistance
        ? Number(row.mileage.totalDistance)
        : null;
      let kmMatch = true;
      if (filteredKilometers.length > 0) {
        kmMatch = filteredKilometers.some((range) => {
          if (range === "0 to 100")
            return kmValue !== null && kmValue >= 0 && kmValue < 100;
          if (range === "100 to 250")
            return kmValue !== null && kmValue >= 100 && kmValue < 250;
          if (range === "250 to 500")
            return kmValue !== null && kmValue >= 250 && kmValue < 500;
          if (range === "500 to 1000")
            return kmValue !== null && kmValue >= 500 && kmValue < 1000;
          if (range === "1000 and above")
            return kmValue !== null && kmValue >= 1000;
          return false;
        });
      }
      return (
        vehRegMatch &&
        makeMatch &&
        yearMatch &&
        bsLevelMatch &&
        faultCatMatch &&
        alertCatMatch &&
        mileageMatch &&
        kmMatch
      );
    });
  }, [
    tableData,
    filteredVehReg,
    filteredMake,
    filteredYear,
    filteredBSLevel,
    filteredFaultCategories,
    filteredAlertCategories,
    filteredKilometers,
    filteredMileage,
  ]);

  // Helper for filter dropdown
  function getFilterDropdown(
    options: string[],
    selected: string[],
    setSelected: (v: string[]) => void
  ) {
    const Dropdown = (props: FilterDropdownProps) => {
      const { setSelectedKeys, selectedKeys, confirm, clearFilters } = props;
      return (
        <div style={{ padding: 8 }}>
          <Spin spinning={isLoading}>
            <div style={{ maxHeight: 200, overflowY: "auto" }}>
              <Table
                dataSource={options.map((opt) => ({ value: opt, key: opt }))}
                columns={[
                  {
                    title: "Select",
                    dataIndex: "value",
                    key: "value",
                    render: (value: string) => (
                      <div>
                        <input
                          type="checkbox"
                          checked={selected.includes(value)}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            let newSelected = checked
                              ? [...selected, value]
                              : selected.filter((v) => v !== value);
                            setSelected(newSelected);
                            setSelectedKeys(newSelected);
                          }}
                        />{" "}
                        {value}
                      </div>
                    ),
                  },
                ]}
                pagination={false}
                showHeader={false}
              />
            </div>
            <div style={{ marginTop: 8, textAlign: "right" }}>
              <Button
                type="primary"
                size="small"
                onClick={() => confirm()}
                style={{ marginRight: 8 }}
              >
                OK
              </Button>
              <Button
                size="small"
                onClick={() => {
                  clearFilters?.();
                  setSelected([]);
                }}
              >
                Reset
              </Button>
            </div>
          </Spin>
        </div>
      );
    };
    Dropdown.displayName = "FilterDropdown";
    return Dropdown;
  }

  const filterColumns: ColumnsType<FleetReportRow> = [
    {
      title: "Vehicle Number",
      dataIndex: "vehReg",
      key: "vehReg",
      render: (text: string) => <b>{text}</b>,
      filterDropdown: getFilterDropdown(
        vehicleNumbers,
        filteredVehReg,
        setFilteredVehReg
      ),
      filteredValue: filteredVehReg,
      onFilter: (value, record) =>
        filteredVehReg.length === 0 || filteredVehReg.includes(record.vehReg)
          ? true
          : false,
      sorter: (a, b) => a.vehReg.localeCompare(b.vehReg),
      sortOrder: sortInfo.columnKey === "vehReg" ? sortInfo.order : undefined,
    },
    {
      title: "Make",
      dataIndex: "make",
      key: "make",
      filterDropdown: getFilterDropdown(makes, filteredMake, setFilteredMake),
      filteredValue: filteredMake,
      onFilter: (value, record) =>
        filteredMake.length === 0 || filteredMake.includes(record.make)
          ? true
          : false,
      sorter: (a, b) => a.make.localeCompare(b.make),
      sortOrder: sortInfo.columnKey === "make" ? sortInfo.order : undefined,
    },
    {
      title: "Year",
      dataIndex: "year",
      key: "year",
      filterDropdown: getFilterDropdown(years, filteredYear, setFilteredYear),
      filteredValue: filteredYear,
      onFilter: (value, record) =>
        filteredYear.length === 0 || filteredYear.includes(record.year)
          ? true
          : false,
      sorter: (a, b) => a.year.localeCompare(b.year),
      sortOrder: sortInfo.columnKey === "year" ? sortInfo.order : undefined,
    },
    {
      title: "BS Level",
      dataIndex: "bsLevel",
      key: "bsLevel",
      filterDropdown: getFilterDropdown(
        bsLevels,
        filteredBSLevel,
        setFilteredBSLevel
      ),
      filteredValue: filteredBSLevel,
      onFilter: (value, record) =>
        filteredBSLevel.length === 0 || filteredBSLevel.includes(record.bsLevel)
          ? true
          : false,
      sorter: (a, b) => a.bsLevel.localeCompare(b.bsLevel),
      sortOrder: sortInfo.columnKey === "bsLevel" ? sortInfo.order : undefined,
    },
    {
      title: "Fault Code Category",
      dataIndex: "faultCategories",
      key: "faultCategories",
      render: (text: string) => {
        if (!text) return "-";
        const cats = text
          .split(",")
          .map((cat) => cat.trim())
          .filter(Boolean);
        return (
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            {cats.map((cat, idx) => {
              const color = getCategoryColor(cat);
              const bg = getLightColor(color);
              return (
                <Tag
                  key={cat + idx}
                  style={{
                    border: `2px solid ${color}`,
                    color: color,
                    background: bg,
                    fontWeight: 500,
                    borderRadius: 6,
                    padding: "2px 8px",
                  }}
                >
                  {cat}
                </Tag>
              );
            })}
          </div>
        );
      },
      filterDropdown: getFilterDropdown(
        faultCategoriesList,
        filteredFaultCategories,
        setFilteredFaultCategories
      ),
      filteredValue: filteredFaultCategories,
      onFilter: (value, record) =>
        filteredFaultCategories.length === 0 ||
        (record.faultCategories &&
          record.faultCategories
            .split(",")
            .map((cat) => cat.trim())
            .some((cat) => filteredFaultCategories.includes(cat)))
          ? true
          : false,
    },
    {
      title: "Alerts",
      dataIndex: "alerts",
      key: "alerts",
      render: (alerts: any[], row: FleetReportRow) => {
        if (alertsLoading) {
          return <Spin size="small" />;
        }
        if (!alerts || alerts.length === 0) return "-";
        // Get unique exception_type values
        const uniqueTypes = Array.from(
          new Set(alerts.map((a) => a.exception_type).filter(Boolean))
        );
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {uniqueTypes.map((type, idx) => (
              <Tag
                key={type + idx}
                color="#e91e63"
                style={{
                  fontWeight: 600,
                  borderRadius: 6,
                  padding: "2px 6px",
                  textAlign: "center",
                }}
              >
                {type}
              </Tag>
            ))}
          </div>
        );
      },
      filterDropdown: getFilterDropdown(
        alertCategoriesList,
        filteredAlertCategories,
        setFilteredAlertCategories
      ),
      filteredValue: filteredAlertCategories,
      onFilter: (value, record) =>
        filteredAlertCategories.length === 0 ||
        (record.alerts &&
          Array.from(
            new Set(record.alerts.map((a) => a.exception_type).filter(Boolean))
          ).some((type) => filteredAlertCategories.includes(type)))
          ? true
          : false,
    },
    {
      title: "Mileage",
      dataIndex: "mileage",
      key: "mileage",
      render: (mileage: any) => {
        if (mileageLoading) return <Spin size="small" />;
        if (!mileage || !mileage.totalmileage) return "-";
        return mileage.totalmileage;
      },
      filterDropdown: getFilterDropdown(
        ["0 to 2", "2 to 4", "4 to 5", "5 and above"],
        filteredMileage,
        setFilteredMileage
      ),
      filteredValue: filteredMileage,
      onFilter: (value, record) => {
        const mileageValue = record.mileage?.totalmileage
          ? Number(record.mileage.totalmileage)
          : null;
        if (value === "0 to 2")
          return mileageValue !== null && mileageValue >= 0 && mileageValue < 2;
        if (value === "2 to 4")
          return mileageValue !== null && mileageValue >= 2 && mileageValue < 4;
        if (value === "4 to 5")
          return mileageValue !== null && mileageValue >= 4 && mileageValue < 5;
        if (value === "5 and above")
          return mileageValue !== null && mileageValue >= 5;
        return false;
      },
      sorter: (a, b) => {
        const aVal = a.mileage?.totalmileage
          ? Number(a.mileage.totalmileage)
          : 0;
        const bVal = b.mileage?.totalmileage
          ? Number(b.mileage.totalmileage)
          : 0;
        return aVal - bVal;
      },
      sortOrder: sortInfo.columnKey === "mileage" ? sortInfo.order : undefined,
    },
    {
      title: "Kilometers",
      dataIndex: "mileage",
      key: "kilometers",
      render: (mileage: any) => {
        if (mileageLoading) return <Spin size="small" />;
        if (!mileage || !mileage.totalDistance) return "-";
        return mileage.totalDistance;
      },
      filterDropdown: getFilterDropdown(
        [
          "0 to 100",
          "100 to 250",
          "250 to 500",
          "500 to 1000",
          "1000 and above",
        ],
        filteredKilometers,
        setFilteredKilometers
      ),
      filteredValue: filteredKilometers,
      onFilter: (value, record) => {
        const parseKm = (val: any) => {
          if (typeof val === "number") return val;
          if (!val) return 0;
          const num = String(val).replace(/[^\d.]/g, "");
          return Number(num) || 0;
        };
        const kmValue = parseKm(record.mileage?.totalDistance);
        if (value === "0 to 100") return kmValue >= 0 && kmValue < 100;
        if (value === "100 to 250") return kmValue >= 100 && kmValue < 250;
        if (value === "250 to 500") return kmValue >= 250 && kmValue < 500;
        if (value === "500 to 1000") return kmValue >= 500 && kmValue < 1000;
        if (value === "1000 and above") return kmValue >= 1000;
        return false;
      },
      sorter: (a, b) => {
        const parseKm = (val: any) => {
          if (typeof val === "number") return val;
          if (!val) return 0;
          const num = String(val).replace(/[^\d.]/g, "");
          return Number(num) || 0;
        };
        const aVal = parseKm(a.mileage?.totalDistance);
        const bVal = parseKm(b.mileage?.totalDistance);
        return aVal - bVal;
      },
      sortOrder:
        sortInfo.columnKey === "kilometers" ? sortInfo.order : undefined,
    },
    {
      title: "Idle",
      dataIndex: "idle",
      key: "idle",
      render: (idle: any) => {
        if (mileageLoading) return <Spin size="small" />;
        return idle !== null && idle !== undefined ? idle : "-";
      },
      sorter: (a, b) => {
        const aVal =
          a.idle !== null && a.idle !== undefined ? Number(a.idle) : 0;
        const bVal =
          b.idle !== null && b.idle !== undefined ? Number(b.idle) : 0;
        return aVal - bVal;
      },
      sortOrder: sortInfo.columnKey === "idle" ? sortInfo.order : undefined,
    },
  ];

  const handleTableChange: TableProps<FleetReportRow>["onChange"] = (
    pagination,
    filters,
    sorter
  ) => {
    if (!Array.isArray(sorter)) {
      if (sorter.order === null || !sorter.order) {
        // Reset sort state when order is cleared
        setSortInfo({});
      } else {
        setSortInfo({
          columnKey: sorter.columnKey ? String(sorter.columnKey) : undefined,
          order: sorter.order,
        });
      }
    }
  };

  // Tab state for each card
  const [cardTabs, setCardTabs] = useState<Record<string, string>>({});

  const handleTabChange = (key: string, tab: string) => {
    setCardTabs((prev) => ({ ...prev, [key]: tab }));
  };

  return (
    <Card className="">
      <Title level={3} style={{ marginBottom: 16 }}>
        Fleet Report
      </Title>
      <Spin spinning={isLoading} tip="Loading vehicles...">
        <div
          style={{ overflowX: "auto", whiteSpace: "nowrap", paddingBottom: 24 }}
        >
          {filteredData.map((row, idx) => {
            const tab = cardTabs[row.key] || "Summary";
            return (
              <div
                key={row.key}
                style={{
                  display: "inline-block",
                  verticalAlign: "top",
                  width: 420,
                  marginRight: 24,
                  background: "#fff",
                  borderRadius: 12,
                  boxShadow: "0px 5px 8px #eee",
                  padding: 16,
                  minHeight: 400,
                  maxHeight: 400,
                  border: "1px solid #f0f0f0",
                  overflowY: "scroll",
                  position: "relative",
                }}
              >
                {/* Truck icon at top */}
                <div className="flex items-center justify-center mb-4 space-x-4">
                  <div style={{ textAlign: "center", marginBottom: 8 }}>
                    <Image
                      src="/assets/images/box-truck.png"
                      alt="Truck"
                      width={60}
                      height={60}
                      style={{ objectFit: "contain" }}
                    />
                  </div>
                  {/* Title */}
                  <div style={{ textAlign: "center", marginBottom: 8 }}>
                    <b style={{ fontSize: 18 }}>{row.vehReg}</b>
                    <div style={{ fontSize: 14, color: "#888" }}>
                      {row.make} {row.bsLevel} {row.year}
                    </div>
                  </div>
                </div>
                {/* Tabs after vehicle info */}
                <ConfigProvider
                  theme={{
                    components: {
                      Segmented: {
                        itemSelectedBg: "#478c83",
                        itemSelectedColor: "#fff",
                      },
                    },
                  }}
                >
                  <Segmented
                    options={[
                      {
                        label: <span style={{ fontWeight: 600 }}>Summary</span>,
                        value: "Summary",
                      },
                      {
                        label: (
                          <span style={{ fontWeight: 600 }}>Vehicle Usage</span>
                        ),
                        value: "Vehicle Usage",
                      },
                      {
                        label: (
                          <span style={{ fontWeight: 600 }}>
                            Gear Utilization
                          </span>
                        ),
                        value: "Gear Utilization",
                      },
                    ]}
                    value={tab}
                    onChange={(tab) =>
                      handleTabChange(String(row.key), tab as string)
                    }
                    style={{
                      marginBottom: 16,
                      display: "flex",
                      justifyContent: "center",
                    }}
                    block
                  />
                </ConfigProvider>
                {tab === "Summary" && (
                  <>
                    {/* Fault Code Category */}
                    <hr className="border-gray-300 mb-2" />
                    <div style={{ marginBottom: 8, textAlign: "center" }}>
                      <b>Fault Code Category</b>
                      <div
                        style={{
                          display: "flex",
                          gap: 4,
                          marginTop: 4,
                          justifyContent: "center",
                          flexWrap: "wrap",
                        }}
                      >
                        {row.faultCategories
                          ? row.faultCategories.split(",").map((cat, i) => (
                              <Tag
                                key={cat + i}
                                color={getCategoryColor(cat.trim())}
                              >
                                {cat.trim()}
                              </Tag>
                            ))
                          : "-"}
                      </div>
                    </div>
                    <hr className="border-gray-300 mb-2" />
                    {/* Mileage and Kilometers side by side */}
                    <div style={{ display: "flex", gap: 12, marginBottom: 8 }}>
                      <div style={{ flex: 1, textAlign: "center" }}>
                        <b>Mileage</b>
                        <div>
                          {mileageLoading ? (
                            <Spin size="small" />
                          ) : (
                            row.mileage?.totalmileage ?? "-"
                          )}
                        </div>
                      </div>
                      <div className="border border-gray-300" />
                      <div style={{ flex: 1, textAlign: "center" }}>
                        <b>Kilometers</b>
                        <div>
                          {mileageLoading ? (
                            <Spin size="small" />
                          ) : (
                            row.mileage?.totalDistance ?? "-"
                          )}
                        </div>
                      </div>
                    </div>
                    <hr className="border-gray-300 mb-2" />
                    {/* Alerts */}
                    <div style={{ marginBottom: 8, textAlign: "center" }}>
                      <b>Alerts</b>
                      <div
                        style={{
                          display: "flex",
                          gap: 4,
                          flexWrap: "wrap",
                          marginTop: 4,
                          justifyContent: "center",
                        }}
                      >
                        {alertsLoading ? (
                          <Spin size="small" />
                        ) : row.alerts && row.alerts.length > 0 ? (
                          Array.from(
                            new Set(
                              row.alerts
                                .map((a) => a.exception_type)
                                .filter(Boolean)
                            )
                          ).map((type, i) => (
                            <Tag key={type + i} color="#e91e63">
                              {type}
                            </Tag>
                          ))
                        ) : (
                          "-"
                        )}
                      </div>
                    </div>
                    <hr className="border-gray-300 mb-2" />
                    {/* Fuel Idling & Fuel Theft */}
                    <div style={{ display: "flex", gap: 12, marginBottom: 8 }}>
                      <div style={{ flex: 1, textAlign: "center" }}>
                        <b>Fuel Idling</b>
                        <div>
                          {mileageLoading ? (
                            <Spin size="small" />
                          ) : row.idle !== null && row.idle !== undefined ? (
                            row.idle
                          ) : (
                            "-"
                          )}
                        </div>
                      </div>
                      <div className="border border-gray-300" />
                      <div style={{ flex: 1, textAlign: "center" }}>
                        <b>Fuel Theft</b>
                        <div style={{ color: "#e53935", fontWeight: "bold" }}>
                          0
                        </div>
                      </div>
                    </div>
                    <hr className="border-gray-300 mb-2" />
                  </>
                )}
                {tab === "Gear Utilization" && (
                  <div style={{ textAlign: "center", padding: 24 }}>
                    <b>Gear Utilization</b>
                    <div style={{ marginTop: 16 }}>
                      <GearUtilizationPie vehId={row.key} />
                    </div>
                  </div>
                )}
                {tab === "Vehicle Usage" && (
                  <VehicleUsage
                    mileageLoading={mileageLoading}
                    mileage={row.mileage}
                    isLoading={isLoading}
                    speed={row.speed}
                  />
                )}
              </div>
            );
          })}
        </div>
      </Spin>
    </Card>
  );
};

export default FleetReportPage;
