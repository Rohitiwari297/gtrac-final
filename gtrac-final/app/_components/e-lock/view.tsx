"use client";

import {
  MinusOutlined,
  FullscreenOutlined,
  LockOutlined,
  EnvironmentOutlined,
} from "@ant-design/icons";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";

// Redux-toolkit
import { RootState } from "@/app/_globalRedux/store";
import { useSelector, useDispatch } from "react-redux";
import { useSearchParams } from "next/navigation";

// Leaflet
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Import based on how it's exported in your file
import { fetchVehicleData } from "../../_globalRedux/services/vehicleDetails";
import { Group } from "antd/es/avatar";

// Create a default icon
const defaultIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Define type for API response
type VehicleApiResponse = {
  DriverName?: string;
  GPSInfo?: { latlong?: [number, number] };
  LastUpdate?: string;
  VRID?: string;
  Speed?: number;
  Vendor?: string;
  DriverCode?: string;
  DriverMobile?: string;
  DriverLicense?: string;
  RunningHours?: string;
  IdleHours?: string;
  Source?: string;
  Destination?: string;
  CurrentLocation?: string;
  LockEngagedTime?: string;
  DoorStatus?: string;
  LockStatus?: string;
  Alerts?: Array<{
    Title: string;
    Description: string;
    Time: string;
    Remarks: string;
  }>;
  [key: string]: any;
};

// Apply globally
L.Marker.prototype.options.icon = defaultIcon;

export function View({ vehReg }: { vehReg: string },{latlong}: {latlong: [number, number]}) {
  const dispatch = useDispatch();
  const searchParams = useSearchParams();

  // Redux state
  const { data: vehicleData, loading, error } = useSelector((state: RootState) => state.vehicle);
  const allVehicles = useSelector((state: RootState) => state.allVehicles);

  // Match vehicle
  const matchedVehicle = allVehicles.find(
    (vehicle) => decodeURIComponent(vehicle.veh_reg) === decodeURIComponent(vehReg)
  );

  const [isLocked, setIsLocked] = useState(true);
  const [apiStatus, setApiStatus] = useState<string>("idle");

  // Get from localStorage first
  const storedToken = typeof window !== "undefined" ? localStorage.getItem("token") : "";
  const storedUserId = typeof window !== "undefined" ? localStorage.getItem("userId") : "";
  const { groupId: reduxToken, userId: reduxUserId } = useSelector((state: RootState) => state.auth);
  const token = reduxToken || storedToken;
  const userId = reduxUserId || storedUserId;
  // Or fallback to URL params
  

  // Debugging
  console.log(" API Parameters:", {
    vehReg: decodeURIComponent(vehReg),
    groupId: token || storedToken,
    userId: userId,
    hasAllParams: vehReg && token && userId,
  });

  // Fetch data
  // Fix useEffect dependency and API call
useEffect(() => {
  // Check if all required params are available
  if (vehReg && token && userId) {
    console.log("Starting API call with:", { vehReg, token, userId });
    setApiStatus("loading");

    dispatch(fetchVehicleData({ token, vehreg: vehReg, userId }) as any)
      .unwrap()
      .then((result: VehicleApiResponse) => {
        console.log("API Response Success:", result);
        setApiStatus("success");
        // Optionally update local state if needed
        // setVehicleDetails(result);
      })
      .catch((error: any) => {
        console.error("API Response Error:", error);
        setApiStatus("error");
      });
  } else {
    console.warn("⏸ Missing parameters for API call:", {
      vehReg: vehReg || "MISSING",
      token: token || "MISSING",
      authUserId: userId || "MISSING",
    });
    setApiStatus("missing_params");
  }
}, [vehReg, token, userId, dispatch]);


  // Return statement remains unchanged as requested
  return (  
    <div className="bg-white flex min-h-screen overflow-scroll ">
      <div className="flex w-full">
        <div>
          {/*  */}
          <header className="flex h-12 w-[860px] bg-white border-b px-6 justify-between items-center">
            {/*  */}
            <div className=" flex gap-3 font-bold text-sm">
              <img src="/assets/elock/bus.png" className="w-10" alt="logo" />
             <p className="text-lg">
                {vehReg.replace(/%/g, " ") || "Unknown Vehicle"}
              </p>
            </div>

            {/*  */}
            <div className="flex gap-5 text-sm items-center justify-center mt-1 ">
              <ul className="justify-center items-center ">
                <img
                  className=" font-medium cursor-pointer"
                  src="/assets/elock/gps.png"
                  alt=""
                  width="20px"
                />
                <p className="text-[10px]">GPS</p>
              </ul>
              <ul className="justify-center items-center">
                <img
                  className="ml-3 font-medium"
                  src="/assets/elock/connected.png"
                  width="20px"
                ></img>
                <p className="text-[10px]">Connected</p>
              </ul>
              <ul className="justify-center items-center">
                <img
                  className="ml-3"
                  src="/assets/elock/dooropen.png"
                  width="15px"
                ></img>
                <p className="text-[10px]">Door open</p>
              </ul>
              <ul className="justify-center items-center">
                <img
                  className="flex gap-2 text-gray-600 ml-2"
                  src="/assets/elock/unlock.png"
                  width="15px"
                ></img>
                <p className="text-[10px]">Unlock</p>
              </ul>
            </div>
          </header>

          {/*  */}
          <div className="flex gap-3 ml-2 mt-3">
            <div className="border rounded-lg w-[270px] h-auto  bg-white text-xs">
              <div className="bg-gray-100 font-semibold h-10 flex items-center px-3 text-[13px] rounded-t-lg">
                Basic Information
              </div>
              <div className="flex justify-between p-2 border-b h-8 text-xs text-gray-700">
                <p>Last Update :</p>
                <p>{matchedVehicle?.veh_reg || "N/A"}</p>
              </div>
              <div className="flex justify-between p-2 border-b h-8 text-xs text-gray-700">
                <p>VR ID :</p>
                <p>111KV27VZ</p>
              </div>
              <div className="flex justify-between p-2 border-b h-8 text-xs text-gray-700">
                <p>Speed :</p>
                <p>58 km/h</p>
              </div>
              <div className="flex justify-between p-2  h-8 text-xs text-gray-700">
                <p>Vendor :</p>
                <p>N/A</p>
              </div>
            </div>

            <div className="border rounded-lg w-[270px] h-auto  bg-white">
              <div className="bg-gray-100 font-semibold h-10 flex items-center px-3 text-[13px] rounded-t-lg">
                Driver Information
              </div>
              <div className="flex justify-between p-2 border-b h-8 text-xs text-gray-700">
                <p>Driver Code :</p>
                <p>232323</p>
              </div>
              <div className="flex justify-between p-2 border-b h-8 text-xs text-gray-700">
                <p>Driver Name :</p>
                <p>Sourav</p>
              </div>
              <div className="flex justify-between p-2 border-b h-8 text-xs text-gray-700">
                <p>Mobile :</p>
                <p>7482382982</p>
              </div>
              <div className="flex justify-between p-2 h-8 text-xs text-gray-700">
                <p>Vendor :</p>
                <p>N/A</p>
              </div>
            </div>

            {/* Card 3 */}
            <div className="border rounded-lg w-[270px] h-auto  bg-white">
              <div className="bg-gray-100 font-semibold h-10 flex items-center px-3 text-[13px] rounded-t-lg">
                Operation Status
              </div>
              <div className="flex justify-between p-2 border-b text-xs h-8 text-gray-700">
                <p>Running Hrs :</p>
                <p>00:00:00</p>
              </div>
              <div className="flex justify-between p-2 border-b h-8 text-xs text-gray-700">
                <p>Idle Hrs :</p>
                <p>24:00:00</p>
              </div>
              <div className="flex justify-between p-2 border-b h-8 text-xs text-gray-700">
                <p>Source :</p>
                <p>DED3</p>
              </div>
              <div className="flex justify-between p-2 h-8 text-xs text-gray-700">
                <p>Destination :</p>
                <p>PNQ3</p>
              </div>
            </div>
          </div>

          {/*  */}
          <div className="flex flex-col justify-center gap-2 ml-2 text-xs mt-3 p-4 bg-white border rounded-lg w-[833px]">
            <p>
              <span>
                <EnvironmentOutlined />
              </span>
              <span className="ml-1 font-semibold">Current Location: </span>
              Bangalore - Hyderabad Highway, Andhra Pradesh, India
            </p>
            <p className=" border-t pt-1.5 ">
              <span>
                <LockOutlined />
              </span>
              <span className="ml-1 mt-3 font-semibold">
                Lock Engaged Date & Time:{" "}
              </span>
              06-08-2025 20:15:24
            </p>
          </div>

          {/*  */}
          <div className="ml-2  flex mt-7 text-xs">
            <button
              onClick={() => setIsLocked(true)}
              className={`w-auto h-8 px-4 py-2 rounded-lg relative z-20
          ${isLocked ? "bg-blue-500 text-white" : "bg-gray-100 text-black  "}`}
            >
              Alert Reaport
            </button>
            <button
              onClick={() => setIsLocked(false)}
              className={`w-auto h-8 px-4 py-2 text-xs rounded-lg -ml-3 relative z-10 
              ${
                isLocked
                  ? "bg-gray-100 text-black border "
                  : "bg-blue-500 text-white"
              }`}
            >
              Un-lock Report
            </button>
          </div>
          {/*  */}
          <div className="flex flex-col gap-3 p-2 w-[846px]">
            {/*  */}
            <div className="flex items-center justify-between ">
              <p className="font-semibold text-[15px]">
                {isLocked ? "Alert Report " : "Un-lock Report"}
              </p>
              <div className="flex space-x-2">
                <button className="px-4 py-1 rounded-md bg-blue-500 text-white text-xs ">
                  Today
                </button>
                <button className="px-4 py-1 rounded-md bg-gray-100 text-xs ">
                  Week
                </button>
                <button className="px-4 py-1 rounded-md bg-gray-100 text-xs ">
                  Alert Report
                </button>
              </div>
            </div>

            {/*  */}
            <div className="overflow-x-auto mb-20 rounded-md  border ">
              <table className="min-w-full text-sm text-left">
                <thead className="bg-gray-100 text-gray-400 text-xs">
                  <tr>
                    <th className="px-4 py-2 border">Title</th>
                    <th className="px-4 py-2 border">Description</th>
                    <th className="px-4 py-2 border">Time</th>
                    <th className="px-4 py-2 border">Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="hover:bg-gray-50 text-xs">
                    <td className="px-4 py-2 border">
                      Elock Alerts--Outside POI
                    </td>
                    <td className="px-4 py-2 border">Lock - Unlocked</td>
                    <td className="px-4 py-2 border">04-08-2025 08:48:36</td>
                    <td className="px-4 py-2 border">IN HUB</td>
                  </tr>
                  <tr className="hover:bg-gray-50 text-xs">
                    <td className="px-4 py-2 border">
                      Elock Alerts--Outside POI
                    </td>
                    <td className="px-4 py-2 border">Lock - Unlocked</td>
                    <td className="px-4 py-2 border">04-08-2025 08:48:36</td>
                    <td className="px-4 py-2 border">Check via video call</td>
                  </tr>
                  <tr className="hover:bg-gray-50 text-xs">
                    <td className="px-4 py-2 border">
                      Elock Alerts--Outside POI
                    </td>
                    <td className="px-4 py-2 border">Lock - Unlocked</td>
                    <td className="px-4 py-2 border">04-08-2025 08:48:36</td>
                    <td className="px-4 py-2 border">Check via video call</td>
                  </tr>
                  <tr className="hover:bg-gray-50 text-xs">
                    <td className="px-4 py-2 border">
                      Elock Alerts--Outside POI
                    </td>
                    <td className="px-4 py-2 border">Lock - Unlocked</td>
                    <td className="px-4 py-2 border">04-08-2025 08:48:36</td>
                    <td className="px-4 py-2 border">Check via video call</td>
                  </tr>
                  <tr className="hover:bg-gray-50 text-xs">
                    <td className="px-4 py-2 border">
                      Elock Alerts--Outside POI
                    </td>
                    <td className="px-4 py-2 border">Lock - Unlocked</td>
                    <td className="px-4 py-2 border">04-08-2025 08:48:36</td>
                    <td className="px-4 py-2 border">Check via video call</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div className="w-full h-[580px]">
          <div className="flex overflow-hidden h-12  bg-white border justify-between items-center">
            {/*  */}
            <div className="flex items-center justify-between gap-32 ml-5 h-64">
              <h6 className="font-medium ">Live Location</h6>
              <ul className="flex gap-3 text-xs  text-gray-600">
                <li className="cursor-pointer ml-12">
                  <MinusOutlined />
                </li>
                <li className="cursor-pointer ">
                  <FullscreenOutlined />
                </li>
              </ul>
            </div>
          </div>

          <div className="map h-full border">
            <MapContainer
        center={[23.2599, 77.4126]} // Center of India
        zoom={5}
        style={{ height: "105vh", width: "100%" }}
      >
        {/* Base tiles */}
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
        />

        {/* Delhi */}
        <Marker position={[28.6139, 77.209]}>
          <Popup>New Delhi - Capital of India</Popup>
        </Marker>

        
      </MapContainer>
          </div>
        </div>
      </div>
    </div>
  );
  
}