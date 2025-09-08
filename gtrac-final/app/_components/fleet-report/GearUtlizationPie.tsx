import React, { useEffect, useState } from "react";
import GearPieChart from "./GearPieChart";

export const GearUtilizationPie = ({ vehId }: { vehId: string | number }) => {
  const [gears, setGears] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const startdate = "2025-08-18 00:00";
    const enddate = "2025-08-19 14:53";
    const requestfor = 0;
    const userid = 833105;
    const interval = 0;
    const url = `${
      process.env.NEXT_PUBLIC_TRACKING_DASHBOARD
    }/GetRawGearDatavehIdBydate?vId=${vehId}&startdate=${encodeURIComponent(
      startdate
    )}&enddate=${encodeURIComponent(
      enddate
    )}&requestfor=${requestfor}&userid=${userid}&interval=${interval}`;
    fetch(url)
      .then(async (res) => {
        if (res.status === 200 || res.status === 201) {
          return res.json();
        } else {
          const text = await res.text();
          throw new Error(`Unexpected status ${res.status}: ${text}`);
        }
      })
      .then((data) => {
        console.log("Gear API response:", data);
        if (Array.isArray(data.rawdata)) {
          const gearArr = data.rawdata
            .map((d: any) => d.gear)
            .filter((g: any) => typeof g === "number");
          setGears(gearArr);
        } else {
          setGears([]);
        }
        setLoading(false);
      })
      .catch((err) => {
        setError("Error loading gear data: " + err.message);
        setLoading(false);
      });
  }, [vehId]);

  if (loading) return <div className="animate-pulse">Loading gear data...</div>;
  if (error) return <div>{error}</div>;
  if (gears.length === 0) {
    return <div>No gear data available for this vehicle.</div>;
  }
  return <GearPieChart gearData={gears} />;
};
