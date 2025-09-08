"use client";

import { BarChartOutlined } from "@ant-design/icons";
import Image from "next/image";
import React, { useEffect, useState } from "react";

import TotalKmIcon from "@/public/assets/svgs/overview/total_km.svg";
import MileageIcon from "@/public/assets/svgs/overview/mileage.svg";
import FuelIcon from "@/public/assets/svgs/overview/fuel.svg";
import { useLazyGetConsolidateDetailQuery } from "@/app/_globalRedux/services/trackingDashboard";
import { useSelector } from "react-redux";
import { RootState } from "@/app/_globalRedux/store";
import moment from "moment";

interface MetricItemProps {
  icon: React.ReactNode;
  value: string;
  label: string;
  color: string;
  size?: "small" | "middle";
}

const MetricItem = ({ icon, value, label, color, size }: MetricItemProps) => {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`${
          size === "small" ? "w-8 h-8" : "w-10 h-10"
        } rounded-full flex items-center justify-center ${color}`}
      >
        {icon}
      </div>
      <div>
        <p
          className={`${
            size === "small" ? "text-base" : "text-lg"
          } font-bold text-gray-900`}
        >
          {value}
        </p>
        <p
          className={`${
            size === "small" ? "text-xs" : "text-sm"
          } font-light text-gray-500`}
        >
          {label}
        </p>
      </div>
    </div>
  );
};

const PerformanceMetrics = () => {
  const { userId, groupId } = useSelector((state: RootState) => state.auth);

  const [getConsolidateDetailTrigger] = useLazyGetConsolidateDetailQuery();
  const [yesterdaysConsolidatedData, setYesterdaysConsolidatedData] = useState<
    | { totalKm: string; totalFuelConsumed: string; totalMileagePerKm: string }
    | undefined
  >({
    totalKm: "",
    totalFuelConsumed: "",
    totalMileagePerKm: "",
  });

  useEffect(() => {
    if (userId) {
      getConsolidateDetailTrigger({
        token: groupId,
        userId,
        startDate: moment(new Date()).subtract(1, "day").format("YYYY-MM-DD"),
      }).then(({ data }) => {
        const totalKm =
          data?.list?.reduce((sum, p) => p.Total_KM + sum, 0) ?? 0;
        const totalMileagePerKm = 2.9;
        const toalFuelConsumed = totalKm / totalMileagePerKm;

        setYesterdaysConsolidatedData({
          totalKm: `${totalKm?.toFixed(2)}`,
          totalFuelConsumed: `${toalFuelConsumed?.toFixed(2)}`,
          totalMileagePerKm: `${totalMileagePerKm?.toFixed(2)}`,
        });
      });
    }
  }, [userId]);
  return (
    <div className="bg-white rounded-md shadow-sm border border-gray-200 min-h-[166px] max-h-[166px]">
      <div className="border-b border-gray-200 pb-2 mb-4 py-2 px-3">
        <div className="mx-2 flex items-center gap-2">
          <BarChartOutlined className="text-gray-600" />
          <span className="font-medium text-gray-900">
            Yesterday&lsquo;s Performance
          </span>
        </div>
      </div>

      <div className=" mx-2 flex gap-5">
        <div className="ml-4">
          <MetricItem
            icon={
              <div>
                <Image
                  src={TotalKmIcon}
                  alt="TableView"
                  width={60}
                  height={60}
                />
              </div>
            }
            value={yesterdaysConsolidatedData?.totalKm ?? ""}
            size="middle"
            label="Total Km"
            color="bg-blue-50"
          />
          <div className="flex items-start gap-2 ml-3 mt-1.5">
            <div className="w-2 h-2 rounded-full flex items-center justify-center bg-blue-500 mt-1.5" />
            <p className="text-xs font-semibold text-gray-800">
              Driven km is above set <br />
              range.
            </p>
          </div>
        </div>
        <div className="max-w-[1px] w-[1px] h-[100px] bg-gray-200" />

        <div className="flex flex-col space-y-2.5">
          <MetricItem
            icon={
              <div>
                <Image src={FuelIcon} alt="TableView" width={60} height={60} />
              </div>
            }
            value={yesterdaysConsolidatedData?.totalFuelConsumed ?? ""}
            size="small"
            label="Total Fuel Consumed"
            color="bg-orange-50"
          />
          <MetricItem
            icon={
              <div>
                <Image
                  src={MileageIcon}
                  alt="TableView"
                  width={60}
                  height={60}
                />
              </div>
            }
            value={yesterdaysConsolidatedData?.totalMileagePerKm ?? ""}
            size="small"
            label="Total Mileage Per Km/Ltr"
            color="bg-orange-50"
          />
        </div>
      </div>
    </div>
  );
};

export default PerformanceMetrics;
