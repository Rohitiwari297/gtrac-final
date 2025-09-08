"use client";

import { Badge, Card, Tooltip } from "antd";
import Image from "next/image";
import markerIcon from "@/public/assets/svgs/common/marker-icon.svg";
import cancelMarkerIcon from "@/public/assets/svgs/common/marker-icon-cancel.svg";
import poiIcon from "@/public/assets/svgs/common/poi-icon.svg";
import driverIcon from "@/public/assets/svgs/common/driver.svg";
import emtIcon from "@/public/assets/svgs/common/emt.svg";
import drunkDriverIcon from "@/public/assets/svgs/common/drunk_driver.svg";
import { VehicleData } from "@/app/_globalRedux/services/types/getListVehiclesmobTypes";
import { useDispatch, useSelector } from "react-redux";
import {
  setNearbyVehicles,
  setSelectedVehicleStatus,
} from "@/app/_globalRedux/dashboard/selectedVehicleSlice";
import { setSelectedVehicleCustomRange } from "@/app/_globalRedux/dashboard/selectedVehicleCustomRangeSlice";
import { setOpenStoppageIndex } from "@/app/_globalRedux/dashboard/mapSlice";
import { RootState } from "@/app/_globalRedux/store";
import moreIcon from "@/public/assets/svgs/common/more-icon.svg";
import {
  setDriverInfoIndex,
  setOptionsIndex,
} from "@/app/_globalRedux/dashboard/optionsSlice";
import { Options } from "./vehicleOverviewCard/Options";
import { Elock } from "./Elock";
import { ShareUrl } from "./vehicleOverviewCard/ShareUrl";
import { MapYourVehicle } from "./vehicleOverviewCard/MapYourVehicle";
import { setRadiusInKilometers } from "@/app/_globalRedux/dashboard/nearbyVehicleSlice";
import { CreatePOI } from "./vehicleOverviewCard/CreatePOI";
import {
  FormOutlined,
  LeftCircleOutlined,
  LockOutlined,
  RightCircleOutlined,
  VideoCameraTwoTone,
  WarningOutlined,
} from "@ant-design/icons";
import { NoGpsKm } from "./noGpsKm";
import { PowerDisconnected } from "./powerDisconnected";
import checkIfIgnitionOnOrOff from "@/app/helpers/checkIfIgnitionOnOrOff";
import { getAlcoholStatus } from "@/app/helpers/getAlcholStatus";
import { MouseEvent, useMemo, useState } from "react";
import { getLatestGPSTime } from "./utils/getLatestGPSTime";
import {
  setVehicleItnaryWithPath,
  vehicleItnaryWithPathInitialState,
} from "@/app/_globalRedux/dashboard/vehicleItnaryWithPathSlice";
import { setLiveVehicleItnaryWithPath } from "@/app/_globalRedux/dashboard/liveVehicleSlice";
import { trackingDashboard } from "@/app/_globalRedux/services/trackingDashboard";
import { isCheckInAccount } from "@/app/helpers/isCheckInAccount";
import { Padlock } from "./Padlock";
import moment from "moment";
import { setVehicleDetailsStatus } from "@/app/_globalRedux/dashboard/isVehicleStatusOrTripStatusActive";
import { DTC } from "./DTC";
import { isKmtAccount } from "@/app/helpers/isKmtAccount";
import { Fuel } from "./Fuel";
import { isHourAgo } from "./utils/isHourAgo";
import { getGPSOrElock } from "./utils/getNormalOrControllerId";
import { setSelectedVehicleDeviceId } from "@/app/_globalRedux/dashboard/videoTelematics";
import { DriversInfo } from "./vehicleOverviewCard/DriverInfo";
import { useGetAmbulanceEmployeesQuery } from "@/app/_globalRedux/services/ambulancetracking";


export const VehicleOverviewCard = ({
  vehicleData,
}: {
  vehicleData: VehicleData;
}) => {
  const currentModeArr = vehicleData.gpsDtl.mode.split("");
  const selectedVehicle = useSelector(
    (state: RootState) => state.selectedVehicle
  );
  const auth = useSelector((state: RootState) => state.auth);
  const [overviewSliderStyle, setOverviewSliderStyle] = useState(0);

  // Fetch ambulance data for user 833193
  const {
    data: ambulanceData,
    error,
    isLoading,
  } = useGetAmbulanceEmployeesQuery(undefined, {
    skip: Number(auth.userId) !== 833193,
  });

  const dispatch = useDispatch();

  const checkIfDriverNameAndNumberExists = () => {
    if (
      vehicleData.drivers.driverName &&
      vehicleData.drivers.driverName.trim().toLowerCase() !== "na" &&
      vehicleData.drivers.phoneNumber &&
      vehicleData.drivers.phoneNumber.trim().toLowerCase() !== "na"
    ) {
      if (vehicleData.drivers.driverName && vehicleData.drivers.phoneNumber) {
        return `${vehicleData.drivers.driverName} / ${vehicleData.drivers.phoneNumber}`;
      } else {
        return "NA";
      }
    } else {
      return "NA";
    }
  };

  const getCurrentDriverForAmbulance = () => {
    if (Number(auth.userId) === 833193 && ambulanceData) {
      const dataArray = ambulanceData;

      const matchedAmbulance = dataArray.find(
        (ambulance) => ambulance.ambulanceNumber === vehicleData.vehReg
      );

      if (matchedAmbulance?.currentDriver) {
        // Return the full driver object with attendance information
        return {
          ...matchedAmbulance.currentDriver,
          attendance: matchedAmbulance.currentDriver.attendances || null,
        };
      }

      return null;
    }
    return null;
  };

  const getCurrentEmtForAmbulance = () => {
    if (Number(auth.userId) === 833193 && ambulanceData) {
      const dataArray = ambulanceData;

      const matchedAmbulance = dataArray.find(
        (ambulance) => ambulance.ambulanceNumber === vehicleData.vehReg
      );

      if (matchedAmbulance?.currentEmt) {
        // Return the full EMT object with attendance information
        return {
          ...matchedAmbulance.currentEmt,
          attendance: matchedAmbulance.currentEmt.attendances || null,
        };
      }

      return null;
    }
    return null;
  };

  const activeItemsCount = useMemo(() => {
    let count = isCheckInAccount(Number(auth.userId)) ? 1 : 3;

    if (isCheckInAccount(Number(auth.userId))) count++;
    if (auth.isAc && !isCheckInAccount(Number(auth.userId))) count++;
    if (auth.isTemp) count = count + 3;
    if (auth.isEveVehicle) count++;
    if (auth.isMarketVehicle || auth.isPadlock || auth.isEveVehicle) count++;
    if (auth.isOdometer || auth.isEveVehicle) count++;
    if (vehicleData.tyres) count++; // Add count for tyres if available

    return count;
  }, [auth, vehicleData.tyres]);

  const maxSliderValue = useMemo(
    () => activeItemsCount * 80,
    [activeItemsCount]
  );

  const containerWidth = 260;

  const handleRightClick = (e: MouseEvent) => {
    e.stopPropagation();
    setOverviewSliderStyle((prev) => {
      const remainingScrollSpace = maxSliderValue + prev - containerWidth;

      if (remainingScrollSpace > 0) {
        return prev - 100;
      } else {
        return prev;
      }
    });
  };

  const handleLeftClick = (e: MouseEvent) => {
    e.stopPropagation();
    setOverviewSliderStyle((prev) => {
      if (overviewSliderStyle === 0) {
        return prev;
      } else {
        return prev + 100;
      }
    });
  };

  const getColorFromDTCStatusTag = (
    status: "Good" | "GREEN" | "Moderate" | "YELLOW" | "Severe" | "RED"
  ) => {
    if (status === "Good" || status === "GREEN") {
      return "green";
    } else if (status === "Moderate" || status === "YELLOW") {
      return "yellow";
    } else if (status === "Severe" || status === "RED") {
      return "red";
    } else {
      return "green";
    }
  };

  const handleVehicleSelect = () => {
    dispatch(
      trackingDashboard.util.invalidateTags(["Selected-Vehicle-Itinerary"])
    );
    dispatch(
      trackingDashboard.util.invalidateTags(["Selected-Vehicle-Diagnostic"])
    );
    dispatch(
      setSelectedVehicleCustomRange({
        dateRangeToDisplay: { startDate: "", endDate: "" },
        dateRangeForDataFetching: { startDate: "", endDate: "" },
        customRangeSelected: "Today",
        previousDateRange: { startDate: "", endDate: "" },
      })
    );
    dispatch(setVehicleItnaryWithPath(vehicleItnaryWithPathInitialState));
    dispatch(setLiveVehicleItnaryWithPath(vehicleItnaryWithPathInitialState));

    dispatch(setOpenStoppageIndex(-1));
    dispatch(
      setSelectedVehicleStatus({
        ...vehicleData,
        searchType: "",
        selectedVehicleHistoryTab: selectedVehicle.selectedVehicleHistoryTab,
        nearbyVehicles: [],
        prevVehicleSelected: selectedVehicle.prevVehicleSelected,
      })
    );
    dispatch(setNearbyVehicles(undefined));
    dispatch(setRadiusInKilometers(0));
  };

  const getVehicleModeColor = (
    mode: "RUNNING" | "STOPPED" | "IDLE" | "NOT WORKING"
  ) => {
    if (mode === "RUNNING") {
      return "text-primary-green";
    } else if (mode === "STOPPED") {
      return "text-red-600";
    } else if (mode === "IDLE") {
      return "text-yellow-600";
    } else if (mode === "NOT WORKING") {
      return "text-red-600";
    } else {
      return "";
    }
  };

  return (
    <div className="relative select-none ">
      {isCheckInAccount(Number(auth.userId)) ? null : (
        <>
          <ShareUrl vehicleData={vehicleData} />
          <Options vehicleData={vehicleData} />
          <MapYourVehicle vehicleData={vehicleData} />
          <DriversInfo vehicleData={vehicleData} />
          <CreatePOI vehicleData={vehicleData} type="Vehicle_Based" />
        </>
      )}

      <div>
        {auth.accessLabel === 6 &&
        vehicleData.ELOCKInfo &&
        vehicleData.ELOCKInfo.Unhealthy &&
        vehicleData.ELOCKInfo.Unhealthy.data &&
        Array.isArray(vehicleData.ELOCKInfo.Unhealthy.data) &&
        vehicleData.ELOCKInfo.Unhealthy.data[0] == 1 ? (
          <Tooltip
            title={vehicleData.ELOCKInfo.UnhealthyDesc ?? ""}
            placement="rightTop"
          >
            <div>
              <Badge.Ribbon text="Unhealthy" color="#C12F3B" className="z-10" />
            </div>
          </Tooltip>
        ) : null}
        <div className="h-2"></div>

        <Card
          className={`text-wrap overflow-clip shadow-xl  shadow-s-dark text-sm rounded-3xl cursor-pointer`}
          styles={{
            body: {
              borderRadius: ".5rem",
              border:
                selectedVehicle.vId === vehicleData.vId
                  ? "1.5px solid #478C83"
                  : "1.5px solid transparent",
              background:
                vehicleData.gpsDtl.immoblizeStatus == 1 &&
                !isKmtAccount(Number(auth.userId), Number(auth.parentUser))
                  ? "white"
                  : "white",
            },
          }}
          onClick={() => {
            handleVehicleSelect();
            dispatch(setVehicleDetailsStatus({ type: "vehicle" }));
          }}
        >
          <div className="flex flex-col items-baseline gap-0.5 overflow-hidden relative">
            <div className="flex justify-between items-start gap-1 w-full">
              <div>
                <div className="flex items-center gap-2">
                  <p className={`font-extrabold text-base break-all`}>
                    {vehicleData.vehReg}
                  </p>
                  {vehicleData.gpsDtl.model && (
                    <p className="text-xs text-gray-700 font-medium">
                      {vehicleData.gpsDtl.model.length < 20 &&
                        vehicleData.gpsDtl.model}
                    </p>
                  )}
                </div>
                {vehicleData.gpsDtl.tyres && (
                  <p className="text-xs text-gray-500">
                    Tyres: {vehicleData.gpsDtl.tyres}
                  </p>
                )}
                {/* )} */}

                {vehicleData.gpsDtl.mode !== "RUNNING" &&
                !isCheckInAccount(Number(auth.userId)) &&
                vehicleData.gpsDtl.speed === 0 ? (
                  <p className="text-xs font-bold text-red-600">
                    {vehicleData.gpsDtl.mode === "NOT WORKING"
                      ? "Not Working Hours: "
                      : `${currentModeArr[0]}${currentModeArr
                          .slice(1, currentModeArr.length)
                          .join("")
                          .toLowerCase()} since: `}
                    <span className="font-bold">
                      {vehicleData.gpsDtl.mode === "NOT WORKING"
                        ? `${vehicleData.gpsDtl.notworkingHrs} hrs`
                        : vehicleData.gpsDtl.modeTime}
                    </span>
                  </p>
                ) : null}
                {`${auth.userId}` === "81491" ? (
                  <p className="text-xs font-bold mb-2 mt-0.5">
                    Odometer Reading: {vehicleData.gpsDtl.tel_odometer} KM
                  </p>
                ) : null}

                <p
                  className={`text-xs font-semibold text-gray-500 ${getVehicleModeColor(
                    vehicleData.gpsDtl.mode
                  )}`}
                >
                  Last data received at{" "}
                  {auth.accessLabel === 6
                    ? getGPSOrElock(vehicleData) === "GPS"
                      ? vehicleData?.GPSInfo?.gpstime
                      : vehicleData?.ELOCKInfo?.gpstime
                    : vehicleData?.gpsDtl?.latLngDtl?.gpstime}
                </p>
              </div>

              <div className="flex gap-1 items-center mt-2">
                <div className="flex items-center gap-2">
                  <NoGpsKm data={vehicleData} />
                  <PowerDisconnected data={vehicleData} />
                  <Elock data={vehicleData} />
                  <Padlock data={vehicleData} />
                  <DTC data={vehicleData} />
                  <Fuel data={vehicleData} />

                  {auth.isVideoTelematics && vehicleData.gpsDtl.model ? (
                    <Tooltip title="Video Telematics" mouseEnterDelay={2}>
                      <div
                        className="rounded-full px-1 py-0.5 bg-light-glow-green text-green-50"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleVehicleSelect();
                          dispatch(setVehicleDetailsStatus({ type: "video" }));
                          vehicleData.gpsDtl.model !== null &&
                            dispatch(
                              setSelectedVehicleDeviceId(
                                vehicleData.gpsDtl.model
                              )
                            );
                        }}
                      >
                        <VideoCameraTwoTone twoToneColor={"#478C83"} />
                      </div>
                    </Tooltip>
                  ) : null}
                </div>

                {vehicleData.gpsDtl.alertCount > 0 ? (
                  <WarningOutlined
                    color=""
                    style={{ fontSize: "20px", color: "#FED400" }}
                  />
                ) : null}

                {isCheckInAccount(Number(auth.userId)) ? null : (
                  <div
                    className="flex items-center"
                    onClick={(e) => {
                      e.stopPropagation();
                      dispatch(setOptionsIndex(vehicleData.vId));
                    }}
                  >
                    <Tooltip title="Options" mouseEnterDelay={2}>
                      <div className="p-2 px-3 bg-white rounded-full ">
                        <div className="w-[3px] relative select-none ">
                          <Image
                            src={moreIcon}
                            width={20}
                            height={20}
                            alt="more dropdown icon"
                            className="-mb-[2px] rotate-90"
                          />
                        </div>
                      </div>
                    </Tooltip>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1 mb-1">
              <div className="font-bold text-gray-600 w-6 relative overflow-visible">
                <Tooltip
                  title={
                    vehicleData.GPSInfo.gps_fix !== 1 && auth.accessLabel === 6
                      ? "Gps location not fixed"
                      : auth.accessLabel === 6
                      ? "Gps location"
                      : "Current Location"
                  }
                  placement="left"
                  mouseEnterDelay={1}
                >
                  {vehicleData.GPSInfo.gps_fix !== 1 &&
                  auth.accessLabel === 6 ? (
                    <Image
                      src={cancelMarkerIcon}
                      alt="current location"
                      width={20}
                      height={25}
                      className="relative z-0"
                    />
                  ) : (
                    <Image
                      src={markerIcon}
                      alt="current location"
                      width={20}
                      height={25}
                      className="relative z-0"
                    />
                  )}
                </Tooltip>
              </div>

              <Tooltip
                title={`${
                  auth.accessLabel === 6
                    ? vehicleData.GPSInfo.addr?.replaceAll("_", " ")
                    : vehicleData.gpsDtl.latLngDtl.addr?.replaceAll("_", " ")
                }`}
                placement="right"
                mouseEnterDelay={1}
              >
                <p
                  className={`text-sm  truncate w-[310px]  ${
                    getLatestGPSTime(vehicleData) === "GPS"
                      ? "text-primary-green"
                      : ""
                  }`}
                >
                  {auth.accessLabel === 6 &&
                  isHourAgo(vehicleData.GPSInfo.gpstime)
                    ? "Cabin device not working"
                    : auth.accessLabel === 6 &&
                      vehicleData.GPSInfo.gps_fix !== 1
                    ? vehicleData.GPSInfo.addr?.replaceAll("_", " ")
                    : vehicleData.gpsDtl.latLngDtl.addr
                    ? vehicleData.gpsDtl.latLngDtl.addr?.replaceAll("_", " ")
                    : ""}
                </p>
              </Tooltip>
            </div>
            {auth.accessLabel === 6 ? (
              <div className="flex items-center gap-1 mb-1">
                <div className="font-bold text-gray-600 w-6 relative">
                  <Tooltip
                    title={
                      vehicleData.ELOCKInfo.gps_fix !== 1
                        ? "Elock location not fixed"
                        : "Elock location"
                    }
                    placement="left"
                    mouseEnterDelay={1}
                  >
                    {vehicleData.ELOCKInfo.gps_fix !== 1 ? (
                      <div className="w-[20px] h-[2px] bg-black rotate-45 absolute top-[11.9px] -right-[0.5px] rounded-md"></div>
                    ) : null}
                    <LockOutlined style={{ fontSize: "20px" }} />
                  </Tooltip>
                </div>
                <Tooltip
                  title={`${vehicleData.ELOCKInfo.addr?.replaceAll("_", " ")}`}
                  placement="right"
                  mouseEnterDelay={1}
                >
                  <p
                    className={`text-sm  truncate w-[310px]  ${
                      getLatestGPSTime(vehicleData) === "ELOCK"
                        ? "text-primary-green"
                        : ""
                    }`}
                  >
                    {auth.accessLabel === 6 &&
                    isHourAgo(vehicleData.ELOCKInfo.gpstime)
                      ? "Elock device not working"
                      : auth.accessLabel === 6 &&
                        vehicleData.ELOCKInfo.gps_fix !== 1
                      ? vehicleData.ELOCKInfo.addr?.replaceAll("_", " ")
                      : vehicleData.gpsDtl.latLngDtl.addr
                      ? vehicleData.gpsDtl.latLngDtl.addr?.replaceAll("_", " ")
                      : ""}
                  </p>
                </Tooltip>
              </div>
            ) : null}

            {isCheckInAccount(Number(auth.userId)) ? null : (
              <div className="flex items-center gap-1 mb-1">
                <div className="font-bold text-gray-600 w-6 ">
                  <Tooltip
                    title={
                      Number(auth.userId) === 87364 ||
                      Number(auth.parentUser) === 87364
                        ? "Geofence"
                        : "POI"
                    }
                    placement="left"
                    mouseEnterDelay={1}
                  >
                    <Image
                      src={poiIcon}
                      alt="current location"
                      width={20}
                      height={26}
                    />
                  </Tooltip>
                </div>
                <Tooltip
                  title={`${vehicleData.gpsDtl.latLngDtl.poi?.replaceAll(
                    "_",
                    " "
                  )}`}
                  placement="right"
                  mouseEnterDelay={1}
                >
                  <p className="text-sm truncate w-[310px]">
                    {Number(auth.userId) === 87364 ||
                    Number(auth.parentUser) === 87364
                      ? vehicleData.gpsDtl.latLngDtl.poi &&
                        vehicleData.gpsDtl.latLngDtl.poi?.replaceAll(
                          "_",
                          " "
                        ) === "Inside POI"
                        ? "Inside Geofence"
                        : vehicleData.gpsDtl.latLngDtl.poi?.replaceAll(
                            "_",
                            " "
                          ) === "No Nearest POI"
                        ? "No Nearest Geofence"
                        : vehicleData.gpsDtl.latLngDtl.poi?.replaceAll("_", " ")
                      : vehicleData.gpsDtl.latLngDtl.poi?.replaceAll("_", " ")}
                  </p>
                </Tooltip>
              </div>
            )}

            {isCheckInAccount(Number(auth.userId)) ? null : Number(
                auth.userId
              ) === 833193 ? (
              <div className="flex items-center gap-1 mb-1">
                <div className="font-bold text-gray-600 w-6 ">
                  <Tooltip title="Driver" placement="left" mouseEnterDelay={1}>
                    <Image
                      src={driverIcon}
                      alt="driver"
                      width={30}
                      height={26}
                    />
                  </Tooltip>
                </div>
                <div className="flex gap-2 truncate w-[310px]">
                  <div className="flex flex-col">
                    <Tooltip
                      title={`${
                        getCurrentDriverForAmbulance()?.name || "No Driver"
                      }`}
                      placement="right"
                      mouseEnterDelay={1}
                    >
                      <p className="text-xs font-semibold">
                        {(() => {
                          const driver = getCurrentDriverForAmbulance();
                          return driver?.name || "No Driver";
                        })()}
                      </p>
                    </Tooltip>
                    {getCurrentDriverForAmbulance()?.employeeSystemId && (
                      <Tooltip
                        title={`Employee ID: ${
                          getCurrentDriverForAmbulance()?.employeeSystemId ||
                          "N/A"
                        }`}
                        placement="right"
                        mouseEnterDelay={1}
                      >
                        <p className="text-[10px] text-gray-600">
                          {(() => {
                            const driver = getCurrentDriverForAmbulance();
                            return driver?.employeeSystemId || "";
                          })()}
                        </p>
                      </Tooltip>
                    )}
                    {(() => {
                      const driver = getCurrentDriverForAmbulance();
                      const attendance = driver?.attendance;
                      return attendance ? (
                        <Tooltip
                          title={`Attendance: ${attendance.punchTime || "N/A"}`}
                          placement="right"
                          mouseEnterDelay={1}
                        >
                          <p className="text-[10px] text-green-600">
                            {attendance.punchTime || "Present"}
                          </p>
                        </Tooltip>
                      ) : null;
                    })()}
                  </div>
                  <div className="border h-10 mx-0.5 bg-gray-900" />
                  <div className="font-bold text-gray-600 w-6 pt-2">
                    <Tooltip title="EMT" placement="left" mouseEnterDelay={1}>
                      <Image src={emtIcon} alt="emt" width={26} height={26} />
                    </Tooltip>
                  </div>
                  <div className="flex flex-col">
                    <Tooltip
                      title={`${getCurrentEmtForAmbulance()?.name || "No EMT"}`}
                      placement="right"
                      mouseEnterDelay={1}
                    >
                      <p className="text-xs font-semibold">
                        {(() => {
                          const emt = getCurrentEmtForAmbulance();
                          return emt?.name || "No EMT";
                        })()}
                      </p>
                    </Tooltip>
                    {getCurrentEmtForAmbulance()?.employeeSystemId && (
                      <Tooltip
                        title={`Employee ID: ${
                          getCurrentEmtForAmbulance()?.employeeSystemId || "N/A"
                        }`}
                        placement="right"
                        mouseEnterDelay={1}
                      >
                        <p className="text-[10px] text-gray-600">
                          {(() => {
                            const emt = getCurrentEmtForAmbulance();
                            return emt?.employeeSystemId || "";
                          })()}
                        </p>
                      </Tooltip>
                    )}
                    {(() => {
                      const emt = getCurrentEmtForAmbulance();
                      const attendance = emt?.attendance;
                      return attendance ? (
                        <Tooltip
                          title={`Attendance: ${attendance.punchTime || "N/A"}`}
                          placement="right"
                          mouseEnterDelay={1}
                        >
                          <p className="text-[10px] text-blue-600">
                            {attendance.punchTime || "Present"}
                          </p>
                        </Tooltip>
                      ) : null;
                    })()}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-1 mb-1">
                {auth.isAlcohol && getAlcoholStatus(vehicleData) ? (
                  <div className="font-bold text-gray-600 w-6 ">
                    <Tooltip
                      title="Driver is drunk"
                      placement="left"
                      mouseEnterDelay={1}
                    >
                      <Image
                        src={drunkDriverIcon}
                        alt="driver"
                        width={24}
                        height={30}
                      />
                    </Tooltip>
                  </div>
                ) : (
                  <div className="font-bold text-gray-600 w-6 ">
                    <Tooltip
                      title="Driver"
                      placement="left"
                      mouseEnterDelay={1}
                    >
                      <Image
                        src={driverIcon}
                        alt="driver"
                        width={50}
                        height={26}
                      />
                    </Tooltip>
                  </div>
                )}
                <div className="flex gap-2 truncate w-[310px]">
                  <Tooltip
                    title={`${vehicleData.drivers.driverName}`}
                    placement="right"
                    mouseEnterDelay={1}
                  >
                    <p className="text-sm">
                      {checkIfDriverNameAndNumberExists()}
                    </p>
                  </Tooltip>
                  <div
                    className="text-primary-green"
                    onClick={(e) => {
                      e.stopPropagation();
                      dispatch(setDriverInfoIndex(vehicleData.vId));
                      dispatch(setOptionsIndex(-1));
                    }}
                  >
                    <Tooltip
                      title={
                        checkIfDriverNameAndNumberExists() === "NA"
                          ? "Create Driver"
                          : "Edit Driver"
                      }
                      mouseEnterDelay={1}
                    >
                      <FormOutlined />
                    </Tooltip>
                  </div>
                </div>
              </div>
            )}

            <div className="flex mt-4 w-full text-center overflow-hidden relative">
              <div className="flex items-center bg-white h-[84px] mr-2 z-10">
                <div
                  className={`hover:opacity-50 ${
                    overviewSliderStyle === 0
                      ? "opacity-50 cursor-not-allowed"
                      : "opacity-100 cursor-pointer"
                  }transition-opacity duration-300`}
                  onClick={(e) => {
                    handleLeftClick(e);
                  }}
                >
                  <LeftCircleOutlined />
                </div>
              </div>

              <div id="items">
                <div
                  className="flex gap-4 text-center overflow-hidden w-[100%] relative"
                  style={{
                    transform: `${
                      maxSliderValue <= 260
                        ? "translateX(0px)"
                        : `translateX(${overviewSliderStyle}px)`
                    }`,
                    transition: "transform 0.3s ease",
                  }}
                >
                  <a
                    href={`https://www.google.com/maps/search/${vehicleData.gpsDtl.latLngDtl.lat},${vehicleData.gpsDtl.latLngDtl.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => {
                      e.stopPropagation();
                    }}
                    className="z-20 relative"
                  >
                    <div className="border border-gray-300 px-2 py-3 rounded-lg text-xs w-20 h-[84px] min-w-[80px]">
                      <div className="font-bold">
                        {vehicleData.gpsDtl.latLngDtl.lat.toFixed(4)}{" "}
                        {vehicleData.gpsDtl.latLngDtl.lng.toFixed(4)}
                      </div>
                      <div className="mt-1">Lat | Lng</div>
                    </div>
                  </a>
                  {isCheckInAccount(Number(auth.userId)) ? null : (
                    <div className="border border-gray-300 px-2 py-3 rounded-lg text-xs w-20 h-[84px] min-w-[80px]">
                      <div className="font-bold">
                        {checkIfIgnitionOnOrOff({
                          ignitionState:
                            vehicleData.gpsDtl.ignState.toLowerCase() as
                              | "off"
                              | "on",
                          speed: vehicleData.gpsDtl.speed,
                          mode: vehicleData.gpsDtl.mode,
                        }) === "On"
                          ? vehicleData.gpsDtl.speed
                          : 0}{" "}
                        km/h
                      </div>
                      <div className="mt-1">Speed</div>
                    </div>
                  )}
                  {isCheckInAccount(Number(auth.userId)) ||
                  auth.accessLabel == 4 ? null : (
                    <div className="border border-gray-300 px-2 py-3 rounded-lg text-xs w-20 h-[84px] min-w-[80px]">
                      <div className="font-bold">
                        {vehicleData.gpsDtl.ignState.slice(0, 1).toUpperCase() +
                          vehicleData.gpsDtl.ignState.slice(1).toLowerCase()}
                      </div>
                      <div className="mt-1">Ignition</div>
                    </div>
                  )}

                  {auth.isAc &&
                  !isCheckInAccount(Number(auth.userId)) &&
                  auth.accessLabel !== 4 ? (
                    <div className="border border-gray-300 px-2 py-3 rounded-lg text-xs w-20 h-[84px] min-w-[80px]">
                      <div className="font-bold">
                        {vehicleData.gpsDtl.acState}
                      </div>
                      <div className="mt-1">AC</div>
                    </div>
                  ) : null}

                  {auth.isTemp ? (
                    <div className="border border-gray-300 px-2 py-3 rounded-lg text-xs min-w-20 h-[84px]">
                      <div className="font-bold">
                        {vehicleData.gpsDtl.temperature?.toFixed(2)} °C
                      </div>
                      <div className="mt-1">Temp</div>
                    </div>
                  ) : null}

                  {auth.isTemp ? (
                    <div className="border border-gray-300 px-2 py-3 rounded-lg text-xs min-w-20 h-[84px]">
                      <div className="font-bold">
                        {vehicleData.gpsDtl.alcoholLevel} °C
                      </div>
                      <div className="mt-1">Humidity</div>
                    </div>
                  ) : null}

                  {auth.isEveVehicle ? (
                    <div className="border border-gray-300 px-2 py-3 rounded-lg text-xs w-20 h-[84px] min-w-[80px]">
                      <div className="font-bold">
                        {vehicleData.gpsDtl.tel_rfid} km
                      </div>
                      <div className="mt-1">Distance to Empty</div>
                    </div>
                  ) : null}

                  {auth.isMarketVehicle || auth.isEveVehicle ? (
                    <div className="border border-gray-300 px-2 py-3 rounded-lg text-xs w-20 h-[84px] min-w-[80px]">
                      <div className="font-bold">
                        {auth.isCrackPadlock
                          ? vehicleData.gpsDtl.percentageBttry
                          : vehicleData.gpsDtl.main_powervoltage
                          ? vehicleData.gpsDtl.main_powervoltage.toFixed(2)
                          : "0"}
                        {auth.isCrackPadlock ? "" : "%"}
                      </div>
                      <div className="mt-1">Battery Status</div>
                    </div>
                  ) : null}

                  {auth.isPadlock ? (
                    <div className="border border-gray-300 px-2 py-3 rounded-lg text-xs w-20 h-[84px] min-w-[80px]">
                      <div className="font-bold">
                        {auth.isCrackPadlock
                          ? vehicleData.gpsDtl.percentageBttry
                          : vehicleData.gpsDtl.volt
                          ? vehicleData.gpsDtl.volt >= 4
                            ? 100
                            : vehicleData.gpsDtl.volt === 3.9
                            ? 80
                            : vehicleData.gpsDtl.volt === 3.8
                            ? 40
                            : vehicleData.gpsDtl.volt <= 3.7
                            ? 20
                            : 0
                          : "0"}
                        {auth.isCrackPadlock ? "" : "%"}
                      </div>
                      <div className="mt-1">Battery Status</div>
                    </div>
                  ) : auth.accessLabel === 4 &&
                    Number(auth.userId) !== 833087 ? (
                    <div className="border border-gray-300 px-2 py-3 rounded-lg text-xs w-20 h-[84px] min-w-[80px]">
                      <div className="font-bold">
                        {vehicleData.gpsDtl.percentageBttry}%
                      </div>
                      <div className="mt-1">Battery Status</div>
                    </div>
                  ) : null}

                  {Number(auth.userId) === 833087 ? (
                    <div className="border border-gray-300 px-2 py-3 rounded-lg text-xs w-20 h-[84px] min-w-[80px]">
                      <div className="font-bold">
                        {Math.floor(vehicleData.gpsDtl.main_powervoltage) >=
                        12 ? (
                          "100%"
                        ) : Math.floor(vehicleData.gpsDtl.main_powervoltage) ===
                          11 ? (
                          "80%"
                        ) : Math.floor(vehicleData.gpsDtl.main_powervoltage) ===
                          10 ? (
                          "60%"
                        ) : Math.floor(vehicleData.gpsDtl.main_powervoltage) ===
                          9 ? (
                          Math.floor(vehicleData.gpsDtl.main_powervoltage) ===
                          8 ? (
                            "20%"
                          ) : Math.floor(vehicleData.gpsDtl.main_powervoltage) <
                            8 ? (
                            <p className="text-bold text-yellow-500">Low</p>
                          ) : (
                            <p className="text-bold text-yellow-500">Low</p>
                          )
                        ) : (
                          <p className="text-bold text-yellow-500">Low</p>
                        )}
                      </div>
                      <div className="mt-1">Battery Status</div>
                    </div>
                  ) : null}

                  {isCheckInAccount(Number(auth.userId)) ? (
                    <>
                      <div className="border border-gray-300 px-2 py-3 rounded-lg text-xs w-20 h-[84px] min-w-[80px]">
                        <div className="font-bold">
                          {vehicleData.gpsDtl.volt} %
                        </div>
                        <div className="mt-1">Mobile Battery</div>
                      </div>
                      <div className="border border-gray-300 px-2 py-3 rounded-lg text-xs w-20 h-[84px] min-w-[80px]">
                        <div
                          className={`font-bold ${
                            moment(
                              vehicleData.gpsDtl.latLngDtl.gpstime
                            ).date() === moment().date()
                              ? "text-primary-green"
                              : "text-red-700"
                          }`}
                        >
                          {moment(
                            vehicleData.gpsDtl.latLngDtl.gpstime
                          ).date() === moment().date()
                            ? "Checked In"
                            : "Not Checked"}
                        </div>
                        <div
                          className={`mt-1 ${
                            moment(
                              vehicleData.gpsDtl.latLngDtl.gpstime
                            ).date() === moment().date()
                              ? "text-primary-green"
                              : "text-red-700"
                          }`}
                        >
                          Status
                        </div>
                      </div>
                    </>
                  ) : null}

                  {auth.isOdometer || auth.isEveVehicle ? (
                    <div className="border border-gray-300 px-2 py-3 rounded-lg text-xs w-20 h-[84px] min-w-[80px]">
                      <div className="font-bold">
                        {vehicleData.gpsDtl.tel_odometer
                          ? vehicleData.gpsDtl.tel_odometer.toFixed(2)
                          : "0.00"}{" "}
                        km
                      </div>
                      <div className="mt-1">Odometer</div>
                    </div>
                  ) : null}

                  {vehicleData.tyres ? (
                    <div className="border border-gray-300 px-2 py-3 rounded-lg text-xs w-20 h-[84px] min-w-[80px]">
                      <div className="font-bold">{vehicleData.tyres}</div>
                      <div className="mt-1">Tyres</div>
                    </div>
                  ) : null}
                </div>
              </div>
              <div className="flex items-center bg-white h-[84px] z-10 absolute right-0">
                <div
                  className={`hover:opacity-50 ${
                    overviewSliderStyle + maxSliderValue - containerWidth <= 0
                      ? "opacity-50 cursor-not-allowed"
                      : "opacity-100 cursor-pointer"
                  }transition-opacity duration-300`}
                  onClick={(e) => {
                    handleRightClick(e);
                  }}
                >
                  <RightCircleOutlined />
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
