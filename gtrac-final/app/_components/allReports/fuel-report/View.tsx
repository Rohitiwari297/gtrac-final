"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/app/_globalRedux/store";
import { useGetAllVehiclesQuery } from "@/app/_globalRedux/services/trackingDashboard";
import {
  Card,
  Spin,
  List,
  Typography,
  Checkbox,
  DatePicker,
  Button,
  Table,
  message,
  Input,
  Badge,
} from "antd";
import { TruckOutlined, SearchOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import axios from "axios";

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

type Vehicle = {
  id: number;
  veh_reg: string;
  veh_body?: string;
};

type FuelRecord = {
  id: number;
  sys_service_id: number;
  gps_time: string;
  rec_time: string;
  filling: number;
  fueltype: string;
  veh_reg?: string;
};

const View = () => {
  const { groupId: token, userId } = useSelector(
    (state: RootState) => state.auth
  );
  const [selectedVehicles, setSelectedVehicles] = useState<number[]>([]);
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(
    [dayjs().startOf("day"), dayjs().endOf("day")]
  );
  const [fuelData, setFuelData] = useState<FuelRecord[]>([]);
  const [loadingFuelData, setLoadingFuelData] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const { data, isLoading, error } = useGetAllVehiclesQuery({
    token,
  });

  const vehicles = useMemo(
    () =>
      data?.list?.map((v: any) => ({
        ...v,
        id: Number(v.id),
      })) || [],
    [data]
  );

  // Filter vehicles based on search term
  const filteredVehicles = useMemo(() => {
    if (!searchTerm) return vehicles;
    return vehicles.filter((vehicle) =>
      vehicle.veh_reg.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [vehicles, searchTerm]);

  // Auto-load today's data when vehicles are selected (but not during search)
  useEffect(() => {
    if (selectedVehicles.length > 0 && dateRange && !searchTerm) {
      handleSubmit();
    }
  }, [selectedVehicles]);

  const handleVehicleSelect = (vehicleId: number, checked: boolean) => {
    if (checked) {
      setSelectedVehicles((prev) => [...prev, vehicleId]);
    } else {
      setSelectedVehicles((prev) => prev.filter((id) => id !== vehicleId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedVehicles(filteredVehicles.map((v) => v.id));
    } else {
      setSelectedVehicles([]);
    }
  };

  const handleSubmit = async () => {
    if (selectedVehicles.length === 0) {
      message.warning("Please select at least one vehicle");
      return;
    }

    if (!dateRange) {
      message.warning("Please select date range");
      return;
    }

    setLoadingFuelData(true);
    const allFuelData: FuelRecord[] = [];

    try {
      for (const vehicleId of selectedVehicles) {
        const vehicle = vehicles.find((v) => v.id === vehicleId);
        const startDate = dateRange[0].format("YYYY-MM-DD HH:mm");
        const endDate = dateRange[1].format("YYYY-MM-DD HH:mm");

        // Use the correct API endpoint
        const apiUrl = `${
          process.env.NEXT_PUBLIC_TRACKING_DASHBOARD
        }/getAllfueldatagraph?sys_service_id=${vehicleId}&startdate=${encodeURIComponent(
          startDate
        )}&enddate=${encodeURIComponent(endDate)}&TypeFT=1&userid=${userId}`;

        const response = await axios.get(apiUrl);

        if (response.data.success && response.data.list) {
          const vehicleFuelData = response.data.list
            .filter((item: any) => item.fueltype === "Fuel Filling") // Only show Fuel Filling events
            .map((item: any) => ({
              id: item.id || Math.random(),
              sys_service_id: item.sys_service_id,
              gps_time: item.gps_time,
              rec_time: item.rec_time,
              filling: item.filling,
              fueltype: item.fueltype,
              veh_reg: vehicle?.veh_reg || `Vehicle ${vehicleId}`,
            }));

          allFuelData.push(...vehicleFuelData);
        }
      }

      setFuelData(allFuelData);
    } catch (error) {
      console.error("Error fetching fuel data:", error);
      message.error("Failed to fetch fuel data");
    } finally {
      setLoadingFuelData(false);
    }
  };

  const columns = [
    {
      title: "Sr. No.",
      key: "serial",
      width: 80,
      render: (_: any, __: any, index: number) => index + 1,
    },
    {
      title: "Vehicle Number",
      dataIndex: "veh_reg",
      key: "veh_reg",
      width: 150,
    },
    {
      title: "GPS Time",
      dataIndex: "gps_time",
      key: "gps_time",
      width: 180,
      render: (time: string) => dayjs(time).format("YYYY-MM-DD HH:mm:ss"),
    },

    {
      title: "Event",
      dataIndex: "fueltype",
      key: "fueltype",
      width: 120,
      render: (fueltype: string) => (
        <Badge
          color="#52c41a"
          text={fueltype}
          style={{
            color: "white",
            padding: "4px 8px",
            borderRadius: "14px",
            fontSize: "12px",
          }}
          className="bg-primary-green"
        />
      ),
    },
    {
      title: "Fillings",
      dataIndex: "filling",
      key: "filling",
      width: 100,
      render: (filling: number) => (filling ? `${filling} L` : "0 L"),
    },
  ];

  if (isLoading) {
    return (
      <div className="w-full h-[calc(100vh-200px)] flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-[calc(100vh-200px)] flex items-center justify-center">
        <Text type="danger">Error loading vehicles data</Text>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <div className="w-64 min-w-64 border-r border-gray-300 pr-4 pl-3 pt-3 flex flex-col">
        <div className="flex flex-col items-center mb-4">
          <TruckOutlined className="text-4xl text-blue-500 mb-2" />
          <Text strong className="text-lg">
            Selected: {selectedVehicles.length}
          </Text>
        </div>

        {/* Search Input */}
        <div className="mb-4">
          <Input
            placeholder="Search vehicle number..."
            prefix={<SearchOutlined />}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            allowClear
          />
        </div>

        <div className="mb-4">
          <Checkbox
            checked={
              selectedVehicles.length === filteredVehicles.length &&
              filteredVehicles.length > 0
            }
            indeterminate={
              selectedVehicles.length > 0 &&
              selectedVehicles.length < filteredVehicles.length
            }
            onChange={(e) => handleSelectAll(e.target.checked)}
            className="mb-2"
          >
            Select All
          </Checkbox>
        </div>

        <Card className="flex-1 overflow-y-auto">
          <div className="h-full overflow-y-auto">
            <List
              dataSource={filteredVehicles}
              renderItem={(vehicle: Vehicle) => (
                <List.Item className="!px-0 !py-2">
                  <Checkbox
                    checked={selectedVehicles.includes(vehicle.id)}
                    onChange={(e) =>
                      handleVehicleSelect(vehicle.id, e.target.checked)
                    }
                    className="w-full"
                  >
                    <div className="ml-2">
                      <Text strong>{vehicle.veh_reg}</Text>
                    </div>
                  </Checkbox>
                </List.Item>
              )}
              locale={{
                emptyText: searchTerm
                  ? "No vehicles match your search"
                  : "No vehicles found",
              }}
            />
          </div>
        </Card>
      </div>

      {/* Main Content */}
      <div className="flex flex-col flex-1 p-4 overflow-hidden">
        <Title level={2} className="mb-4">
          Fuel Report
        </Title>

        {/* Filters */}
        <div className="flex gap-4 mb-6 items-center">
          <RangePicker
            value={dateRange}
            onChange={(dates) => {
              if (dates && dates[0] && dates[1]) {
                setDateRange([dates[0], dates[1]]);
              } else {
                setDateRange(null);
              }
            }}
            format="YYYY-MM-DD"
            placeholder={["Start Date", "End Date"]}
          />
          <Button
            type="primary"
            onClick={handleSubmit}
            loading={loadingFuelData}
            disabled={selectedVehicles.length === 0 || !dateRange}
          >
            Submit
          </Button>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <Table
            dataSource={fuelData}
            columns={columns}
            className="border rounded-md border-gray-300 flex-1 px-3"
            loading={loadingFuelData}
            rowKey="id"
            pagination={{
              pageSize: 50,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total, range) =>
                `${range[0]}-${range[1]} of ${total} items`,
              className: "!mt-4 !mb-0 px-4 py-2",
            }}
            scroll={{ y: "calc(100vh - 400px)" }}
          />
        </div>
      </div>
    </div>
  );
};

export default View;
