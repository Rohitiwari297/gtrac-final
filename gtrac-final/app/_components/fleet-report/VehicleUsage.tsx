import React from "react";
import { Spin } from "antd";

export type VehicleUsageProps = {
  mileageLoading: boolean;
  mileage?: {
    runningTime?: number | null;
    totalDistance?: number | null;
    totalFuelConsumedT?: number | null;
    totalAdBlueConsumed?: number | null;
  };
  isLoading: boolean;
  speed?: number | null;
};

const VehicleUsage: React.FC<VehicleUsageProps> = ({
  mileageLoading,
  mileage,
  isLoading,
  speed,
}) => (
  <>
    {/* Fault Code Category */}
    <hr className="border-gray-300 mb-2" />
    <div style={{ marginBottom: 8, textAlign: "center" }}>
      <b>Engine Running Hours</b>
      <div
        style={{
          display: "flex",
          gap: 4,
          marginTop: 4,
          justifyContent: "center",
          flexWrap: "wrap",
        }}
      >
        {mileageLoading ? (
          <Spin size="small" />
        ) : mileage?.runningTime !== null &&
          mileage?.runningTime !== undefined ? (
          mileage?.runningTime
        ) : (
          "-"
        )}
      </div>
    </div>
    <hr className="border-gray-300 mb-2" />
    {/* Alerts */}
    <div style={{ marginBottom: 8, textAlign: "center" }}>
      <b>Total Distance</b>
      <div
        style={{
          display: "flex",
          gap: 4,
          flexWrap: "wrap",
          marginTop: 4,
          justifyContent: "center",
        }}
      >
        {mileageLoading ? (
          <Spin size="small" />
        ) : mileage?.totalDistance !== null &&
          mileage?.totalDistance !== undefined ? (
          mileage?.totalDistance
        ) : (
          "-"
        )}
      </div>
    </div>
    <hr className="border-gray-300 mb-2" />
    {/* Mileage and Kilometers side by side */}
    <div style={{ display: "flex", gap: 12, marginBottom: 8 }}>
      <div style={{ flex: 1, textAlign: "center" }}>
        <b>Fuel Consumed</b>
        <div>
          {mileageLoading ? (
            <Spin size="small" />
          ) : (
            mileage?.totalFuelConsumedT ?? "-"
          )}
        </div>
      </div>
      <div className="border border-gray-300" />
      <div style={{ flex: 1, textAlign: "center" }}>
        <b>AdBlue Consumed</b>
        <div>
          {mileageLoading ? (
            <Spin size="small" />
          ) : (
            mileage?.totalAdBlueConsumed ?? "N/A"
          )}
        </div>
      </div>
    </div>
    <hr className="border-gray-300 mb-2" />
    {/* Fuel Idling & Fuel Theft */}
    <div style={{ marginBottom: 8 }}>
      <div style={{ flex: 1, textAlign: "center" }}>
        <b>Average Speed</b>
        <div>
          {isLoading ? (
            <Spin size="small" />
          ) : speed !== null && speed !== undefined ? (
            `${speed} km/h`
          ) : (
            "-"
          )}
        </div>
      </div>
    </div>
  </>
);

export default VehicleUsage;
