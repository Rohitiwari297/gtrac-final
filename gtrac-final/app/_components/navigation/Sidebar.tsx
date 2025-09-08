"use client";

import { RootState } from "@/app/_globalRedux/store";
import { isCheckInAccount } from "@/app/helpers/isCheckInAccount";
import resetDashboardAndTripSystemState from "@/app/helpers/resetDashboardAndTripSystemState";
import reports, { ReportArr } from "@/lib/reports";
import {
  AlcoholDrivingIcon,
  AlertsIcon,
  CurrentMonthReportIcon,
  DashboardIcon,
  OldReportsIcon,
  RawReportIcon,
  ReportsIcon,
  SubUsersIcon,
  TemperatureReportIcon,
  TripSystemIcon,
  VehicleStatusReportIcon,
  ReportIcon,
} from "@/public/assets/svgs/nav";
import {
  AppstoreFilled,
  LeftCircleOutlined,
  RightCircleOutlined,
} from "@ant-design/icons";
import { Button, ConfigProvider, Input, Layout, Menu, Modal } from "antd";
import { PositionType } from "antd/es/image/style";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

const { Sider } = Layout;

const Sidebar = ({ children }: { children: ReactNode }) => {
  const [authLocal, setAuthLocal] = useState<any>();
  const {
    extra,
    userId,
    groupId,
    isTemp,
    parentUser,
    accessLabel,
    isMarketVehicle,
    isPadlock,
    password,
    isVideoTelematics,
  } = useSelector((state: RootState) => state.auth);

  const [reportsForCurrentUser, setReportsForCurrentUser] = useState<
    ReportArr[]
  >([]);

  useEffect(() => {
    const getUserReports = async () => {
      if (window) {
        let tempAuth: any;

        tempAuth = JSON.parse(localStorage.getItem("auth-session") || "{}");

        if (tempAuth) {
          const isEcoGpsAll =
            Number(tempAuth.userId) === 6258 ||
            Number(tempAuth.parentUser) === 6258;
          setAuthLocal(tempAuth);

          const reportsData = reports({
            userId: tempAuth.userId,
            parent_id: tempAuth.parentUser,
            extra: tempAuth.extra,
            groupId: tempAuth.groupId,
          });

          const tempFilteredReports = reportsData.filter((report) => {
            return (
              Number(report.userId) === Number(tempAuth.userId) ||
              (report?.showParent === true &&
                Number(tempAuth.parentUser) !== 1 &&
                Number(report.parentUser) === Number(tempAuth.parentUser)) ||
              (isEcoGpsAll &&
                Number(tempAuth.parentUser) !== 1 &&
                Number(report.parentUser) === Number(tempAuth.parentUser))
            );
          });

          if (tempFilteredReports.length) {
            if (tempFilteredReports[0].reports) {
              setReportsForCurrentUser(tempFilteredReports[0].reports);
            }
          }
        }
      }
    };

    getUserReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [collapsed, setCollapsed] = useState<boolean>(true);
  const pathname = usePathname();
  const dispatch = useDispatch();
  const selectedKeys = [pathname];
  const [isTripOnwardOutward, setIsTripOnwardOutward] =
    useState<boolean>(false);
  const [isVehicleImmobilize, setIsVehicleImmobilize] =
    useState<boolean>(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] =
    useState<boolean>(false);
  const [enteredPassword, setEnteredPassword] = useState<string>("");
  const [passwordError, setPasswordError] = useState<string>("");

  const handlePasswordVerification = () => {
    if (enteredPassword === password) {
      setIsPasswordModalOpen(false);
      setIsVehicleImmobilize(true);
      setEnteredPassword("");
      setPasswordError("");
    } else {
      setPasswordError("Incorrect password. Please try again.");
    }
  };

  return (
    <Layout className="h-[calc(100vh-62px)] overflow-hidden">
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        collapsedWidth={70}
        width={200}
      >
        <ConfigProvider
          theme={{
            components: {
              Menu: {
                colorBgContainer: "#FFFFFF",
              },
            },
          }}
        >
          <Menu
            mode="inline"
            className="h-[calc(100vh-60px)]  relative z-40"
            selectedKeys={selectedKeys}
            onClick={(info) => {
              if (info.key === "/dashboard") {
                resetDashboardAndTripSystemState(dispatch);
              }
            }}
            items={[
              ...(isCheckInAccount(Number(userId)) || Number(userId) === 87101
                ? []
                : accessLabel === 10
                ? [
                    ...(Number(userId) === 87205
                      ? [
                          {
                            key: "/dashboard",
                            icon: (
                              <Image
                                src={DashboardIcon}
                                alt="dashboard icon"
                                width={14}
                                height={14}
                              />
                            ),
                            label: (
                              <a
                                href="/dashboard"
                                target="_blank"
                                referrerPolicy="no-referrer"
                              >
                                Dashboard
                              </a>
                            ),
                          },
                          {
                            key: "/trip-report",
                            icon: (
                              <Image
                                src={TripSystemIcon}
                                alt="trip report"
                                width={14}
                                height={14}
                              />
                            ),
                            label: (
                              <a
                                href={`/dashboard/all-reports/trip-report`}
                                target="_blank"
                                referrerPolicy="no-referrer"
                              >
                                Trip Report
                              </a>
                            ),
                          },

                          ...(isVideoTelematics
                            ? [
                                {
                                  key: "/dashboard/alerts",
                                  icon: (
                                    <Image
                                      src={AlertsIcon}
                                      alt="alerts"
                                      width={14}
                                      height={14}
                                    />
                                  ),
                                  label: (
                                    <a
                                      href="/dashboard/alerts"
                                      target="_blank"
                                      referrerPolicy="no-referrer"
                                    >
                                      Alerts
                                    </a>
                                  ),

                                  children: [
                                    {
                                      key: "gps_alerts",
                                      icon: (
                                        <Image
                                          src={ReportsIcon}
                                          alt="all reports"
                                          width={14}
                                          height={14}
                                        />
                                      ),
                                      label: (
                                        <a
                                          href="/dashboard/gps-alerts"
                                          target="_blank"
                                          referrerPolicy="no-referrer"
                                        >
                                          Gps Alerts
                                        </a>
                                      ),
                                    },
                                    {
                                      key: "reminders",
                                      icon: (
                                        <Image
                                          src={ReportsIcon}
                                          alt="all reports"
                                          width={14}
                                          height={14}
                                        />
                                      ),
                                      label: (
                                        <a
                                          href="/dashboard/reminders"
                                          target="_blank"
                                          referrerPolicy="no-referrer"
                                        >
                                          Reminders
                                        </a>
                                      ),
                                    },
                                    {
                                      key: "video_alerts",
                                      icon: (
                                        <Image
                                          src={ReportsIcon}
                                          alt="all reports"
                                          width={14}
                                          height={14}
                                        />
                                      ),
                                      label: (
                                        <a
                                          href="/dashboard/adas-alerts"
                                          target="_blank"
                                          referrerPolicy="no-referrer"
                                        >
                                          Adas Alerts
                                        </a>
                                      ),
                                    },
                                    {
                                      key: "alert_popup",
                                      icon: (
                                        <Image
                                          src={ReportsIcon}
                                          alt="alert popup"
                                          width={14}
                                          height={14}
                                        />
                                      ),
                                      label: (
                                        <a
                                          href="/dashboard/alert-popup"
                                          target="_blank"
                                          referrerPolicy="no-referrer"
                                        >
                                          Alert Popup
                                        </a>
                                      ),
                                    },
                                  ],
                                },
                              ]
                            : [
                                {
                                  key: "/dashboard/alerts",
                                  icon: (
                                    <Image
                                      src={AlertsIcon}
                                      alt="alerts"
                                      width={14}
                                      height={14}
                                    />
                                  ),
                                  children: [
                                    {
                                      key: "gps_alerts",
                                      icon: (
                                        <Image
                                          src={ReportsIcon}
                                          alt="all reports"
                                          width={14}
                                          height={14}
                                        />
                                      ),
                                      label: (
                                        <a
                                          href="/dashboard/gps-alerts"
                                          target="_blank"
                                          referrerPolicy="no-referrer"
                                        >
                                          Gps Alerts
                                        </a>
                                      ),
                                    },
                                    {
                                      key: "reminders",
                                      icon: (
                                        <Image
                                          src={ReportsIcon}
                                          alt="all reports"
                                          width={14}
                                          height={14}
                                        />
                                      ),
                                      label: (
                                        <a
                                          href="/dashboard/reminders"
                                          target="_blank"
                                          referrerPolicy="no-referrer"
                                        >
                                          Reminders
                                        </a>
                                      ),
                                    },
                                    {
                                      key: "alert_popup",
                                      icon: (
                                        <Image
                                          src={ReportsIcon}
                                          alt="alert popup"
                                          width={14}
                                          height={14}
                                        />
                                      ),
                                      label: (
                                        <a
                                          href="/dashboard/alert-popup"
                                          target="_blank"
                                          referrerPolicy="no-referrer"
                                        >
                                          Alert Popup
                                        </a>
                                      ),
                                    },
                                  ],
                                },
                              ]),
                        ]
                      : []),
                    Number(userId) === 87170 ||
                    Number(userId) === 78560 ||
                    Number(userId) === 833176 ||
                    Number(userId) === 833177 ||
                    Number(userId) === 833178
                      ? {
                          key: "temperature-report",
                          icon: (
                            <Image
                              src={TemperatureReportIcon}
                              alt="temperature report"
                              width={14}
                              height={14}
                            />
                          ),
                          label: (
                            <a
                              href={`https://gtrac.in/newtracking/reports/all_reports_of_vehicle.php?report=Journey&token=${groupId}&userid=${userId}&extra=${extra}&puserid=${parentUser}`}
                              target="_blank"
                              referrerPolicy="no-referrer"
                            >
                              Temperature
                            </a>
                          ),
                        }
                      : null,
                  ]
                : [
                    ...(Number(userId) === 87310 ||
                    Number(parentUser) === 87310 ||
                    Number(userId) === 78443 ||
                    Number(userId) === 833176 ||
                    Number(userId) === 833177 ||
                    Number(userId) === 833178
                      ? [
                          {
                            key: "/dashboard",
                            icon: (
                              <Image
                                src={DashboardIcon}
                                alt="dashboard icon"
                                width={14}
                                height={14}
                              />
                            ),
                            label: (
                              <a
                                href="/dashboard"
                                target="_blank"
                                referrerPolicy="no-referrer"
                              >
                                Dashboard
                              </a>
                            ),
                          },
                        ]
                      : [
                          {
                            key: "/dashboard/overview",

                            icon: (
                              <AppstoreFilled style={{ color: "#478C83" }} />
                            ),
                            label: (
                              <a
                                href="/dashboard/overview"
                                target="_blank"
                                referrerPolicy="no-referrer"
                              >
                                Overview
                              </a>
                            ),
                          },
                          {
                            key: "/dashboard/all-reports",
                            icon: (
                              <Image
                                src={ReportsIcon}
                                alt="all reports"
                                width={14}
                                height={14}
                              />
                            ),
                            label: "All Reports",
                            children: [
                              {
                                key: "/dashboard/all-reports/old-reports",
                                icon: (
                                  <Image
                                    src={OldReportsIcon}
                                    alt="old report"
                                    width={14}
                                    height={14}
                                  />
                                ),
                                label: (
                                  <a
                                    href="/dashboard/all-reports/old-reports"
                                    target="_blank"
                                    referrerPolicy="no-referrer"
                                  >
                                    Old Reports
                                  </a>
                                ),
                              },

                              Number(userId) === 5275
                                ? {
                                    key: "/dashboard/all-reports/trip-report",
                                    icon: (
                                      <Image
                                        src={TripSystemIcon}
                                        alt="Trip Report"
                                        width={14}
                                        height={14}
                                      />
                                    ),
                                    label: (
                                      <a
                                        onClick={() => {
                                          setIsTripOnwardOutward(true);
                                        }}
                                      >
                                        Trip Onward/Outward Report
                                      </a>
                                    ),
                                  }
                                : null,
                              accessLabel === 6
                                ? {
                                    key: "/dashboard/all-reports/elock-reports",
                                    icon: (
                                      <Image
                                        src={ReportsIcon}
                                        alt="elock report"
                                        width={14}
                                        height={14}
                                      />
                                    ),
                                    label: (
                                      <a
                                        href={`https://gtrac.in/trackingyatayaat/reports/reports_controller_alert_next.php?token=${groupId}&userid=${userId}`}
                                        target="_blank"
                                        referrerPolicy="no-referrer"
                                      >
                                        Elock
                                      </a>
                                    ),
                                  }
                                : null,

                              Number(userId) === 4315
                                ? {
                                    key: "/dashboard/all-reports/vehicle-status-report",
                                    icon: (
                                      <Image
                                        src={VehicleStatusReportIcon}
                                        alt="vehicle status report"
                                        width={14}
                                        height={14}
                                      />
                                    ),
                                    label: (
                                      <a
                                        href={`https://gtrac.in/newtracking/reports/vehicle_status.php?token=${groupId}&userid=${userId}`}
                                        target="_blank"
                                        referrerPolicy="no-referrer"
                                      >
                                        Vehicle Status
                                      </a>
                                    ),
                                  }
                                : Number(userId) === 83823 ||
                                  Number(userId) === 85182 ||
                                  Number(userId) === 81544 ||
                                  Number(parentUser) === 81544
                                ? {
                                    key: "/dashboard/all-reports/vehicle-status-report",
                                    icon: (
                                      <Image
                                        src={VehicleStatusReportIcon}
                                        alt="vehicle status report"
                                        width={14}
                                        height={14}
                                      />
                                    ),
                                    label: (
                                      <a
                                        href={`https://gtrac.in/newtracking/chk_all_veh_data_next.php?token=${groupId}&userid=${userId}`}
                                        target="_blank"
                                        referrerPolicy="no-referrer"
                                      >
                                        Vehicle Status
                                      </a>
                                    ),
                                  }
                                : {
                                    key: "/dashboard/all-reports/vehicle-status-report",
                                    icon: (
                                      <Image
                                        src={VehicleStatusReportIcon}
                                        alt="vehicle status report"
                                        width={14}
                                        height={14}
                                      />
                                    ),
                                    label: (
                                      <a
                                        href="/dashboard/all-reports/vehicle-status-report"
                                        target="_blank"
                                        referrerPolicy="no-referrer"
                                      >
                                        Vehicle Status
                                      </a>
                                    ),
                                  },
                              {
                                key: "/dashboard/all-reports/current-month-report",
                                icon: (
                                  <Image
                                    src={CurrentMonthReportIcon}
                                    alt="current month report"
                                    width={14}
                                    height={14}
                                  />
                                ),
                                label: (
                                  <a
                                    href={`https://gtrac.in/newtracking/reports/currentmonth.php?token=${groupId}&userid=${userId}&extra=${extra}`}
                                    target="_blank"
                                    referrerPolicy="no-referrer"
                                  >
                                    Current Month
                                  </a>
                                ),
                              },
                              isTemp
                                ? {
                                    key: "temperature-report",
                                    icon: (
                                      <Image
                                        src={TemperatureReportIcon}
                                        alt="temperature report"
                                        width={14}
                                        height={14}
                                      />
                                    ),
                                    label: (
                                      <a
                                        href={`https://gtrac.in/newtracking/reports/all_reports_of_vehicle.php?report=Journey&token=${groupId}&userid=${userId}&extra=${extra}&puserid=${parentUser}`}
                                        target="_blank"
                                        referrerPolicy="no-referrer"
                                      >
                                        Temperature
                                      </a>
                                    ),
                                  }
                                : null,

                              {
                                key: "/dashboard/all-reports/detailed-report",
                                icon: (
                                  <Image
                                    src={RawReportIcon}
                                    alt="detailed report"
                                    width={14}
                                    height={14}
                                  />
                                ),
                                label: (
                                  <a
                                    href="/dashboard/all-reports/detailed-report"
                                    target="_blank"
                                    referrerPolicy="no-referrer"
                                  >
                                    Detailed
                                  </a>
                                ),
                              },

                              Number(userId) === 83458 ||
                              Number(parentUser) === 83458
                                ? {
                                    key: "/newtracking/reports/instantveh.php",
                                    icon: (
                                      <Image
                                        src={ReportsIcon}
                                        alt="driver alcohol status"
                                        width={16}
                                        height={16}
                                      />
                                    ),
                                    label: (
                                      <a
                                        href="https://gtrac.in/newtracking/reports/instantveh.php"
                                        target="_blank"
                                        referrerPolicy="no-referrer"
                                      >
                                        Overall Device Status
                                      </a>
                                    ),
                                  }
                                : null,

                              isMarketVehicle || isPadlock
                                ? {
                                    key: "/dashboard/all-reports/vehicle-allocation-report",
                                    icon: (
                                      <Image
                                        src={ReportsIcon}
                                        alt="vehicle allocation report"
                                        width={14}
                                        height={14}
                                      />
                                    ),
                                    label: (
                                      <a
                                        href="/dashboard/all-reports/vehicle-allocation-report"
                                        target="_blank"
                                        referrerPolicy="no-referrer"
                                      >
                                        Vehicle Allocation Report
                                      </a>
                                    ),
                                  }
                                : null,

                              password
                                ? {
                                    key: "",
                                    icon: (
                                      <Image
                                        src={ReportsIcon}
                                        alt="vehicle immobilize"
                                        width={14}
                                        height={14}
                                      />
                                    ),
                                    label: (
                                      <a
                                        onClick={() =>
                                          setIsPasswordModalOpen(true)
                                        }
                                      >
                                        Vehicle Immobilize
                                      </a>
                                    ),
                                  }
                                : null,

                              Number(userId) === 80758 ||
                              Number(userId) === 81707
                                ? {
                                    key: "trip-report",
                                    icon: (
                                      <Image
                                        src={ReportsIcon}
                                        alt="trip report"
                                        width={14}
                                        height={14}
                                      />
                                    ),
                                    label: (
                                      <a
                                        href={`https://gtrac.in/trackingyatayaat/reports/poireportokara.php?token=${groupId}&userid=${userId}&extra=${extra}&puserid=${parentUser}`}
                                        target="_blank"
                                        referrerPolicy="no-referrer"
                                      >
                                        Trip Report
                                      </a>
                                    ),
                                  }
                                : null,

                              Number(userId) === 6258
                                ? {
                                    key: "panic-not-working",
                                    icon: (
                                      <Image
                                        src={ReportsIcon}
                                        alt="panic not working"
                                        width={14}
                                        height={14}
                                      />
                                    ),
                                    label: (
                                      <a
                                        href={`https://gtrac.in/trackingyatayaat/reports/panicnotworking.php?token=${groupId}&userid=${userId}&extra=${extra}&puserid=${parentUser}`}
                                        target="_blank"
                                        referrerPolicy="no-referrer"
                                      >
                                        Panic Not Working
                                      </a>
                                    ),
                                  }
                                : null,

                              ...reportsForCurrentUser.map((report) => ({
                                key: report.url,
                                icon: (
                                  <Image
                                    src={ReportsIcon}
                                    alt="reports icon"
                                    width={14}
                                    height={14}
                                  />
                                ),
                                label: (
                                  <a
                                    href={`${
                                      report.url[report.url.length - 1] === "="
                                        ? `${report.url}${extra}`
                                        : report.url
                                    }`}
                                    target="_blank"
                                    referrerPolicy="no-referrer"
                                  >
                                    {report.title}
                                  </a>
                                ),
                              })),
                            ],
                          },

                          {
                            key: "/dashboard/manage-sub-users",
                            icon: (
                              <Image
                                src={SubUsersIcon}
                                alt="manage sub users"
                                width={14}
                                height={14}
                              />
                            ),
                            label: (
                              <a
                                href="/dashboard/manage-sub-users"
                                target="_blank"
                                referrerPolicy="no-referrer"
                              >
                                Manage Sub Users
                              </a>
                            ),
                          },
                          ...(accessLabel === 6
                            ? [
                                {
                                  key: "/dashboard/elock-alerts",
                                  icon: (
                                    <Image
                                      src={AlertsIcon}
                                      alt="elock icon"
                                      width={14}
                                      height={14}
                                    />
                                  ),
                                  label: (
                                    <a
                                      href="/dashboard/elock-alerts"
                                      target="_blank"
                                      referrerPolicy="no-referrer"
                                    >
                                      Elock Alerts
                                    </a>
                                  ),
                                },
                              ]
                            : isVideoTelematics
                            ? [
                                {
                                  key: "/dashboard/alerts",
                                  icon: (
                                    <Image
                                      src={AlertsIcon}
                                      alt="alerts"
                                      width={14}
                                      height={14}
                                    />
                                  ),
                                  label: (
                                    <a
                                      href="/dashboard/alerts"
                                      target="_blank"
                                      referrerPolicy="no-referrer"
                                    >
                                      Alerts
                                    </a>
                                  ),

                                  children: [
                                    {
                                      key: "gps_alerts",
                                      icon: (
                                        <Image
                                          src={ReportsIcon}
                                          alt="all reports"
                                          width={14}
                                          height={14}
                                        />
                                      ),
                                      label: (
                                        <a
                                          href="/dashboard/gps-alerts"
                                          target="_blank"
                                          referrerPolicy="no-referrer"
                                        >
                                          Gps Alerts
                                        </a>
                                      ),
                                    },
                                    {
                                      key: "reminders",
                                      icon: (
                                        <Image
                                          src={ReportsIcon}
                                          alt="all reports"
                                          width={14}
                                          height={14}
                                        />
                                      ),
                                      label: (
                                        <a
                                          href="/dashboard/reminders"
                                          target="_blank"
                                          referrerPolicy="no-referrer"
                                        >
                                          Reminders
                                        </a>
                                      ),
                                    },
                                    {
                                      key: "video_alerts",
                                      icon: (
                                        <Image
                                          src={ReportsIcon}
                                          alt="all reports"
                                          width={14}
                                          height={14}
                                        />
                                      ),
                                      label: (
                                        <a
                                          href="/dashboard/adas-alerts"
                                          target="_blank"
                                          referrerPolicy="no-referrer"
                                        >
                                          Adas Alerts
                                        </a>
                                      ),
                                    },
                                    {
                                      key: "alert_popup",
                                      icon: (
                                        <Image
                                          src={ReportsIcon}
                                          alt="alert popup"
                                          width={14}
                                          height={14}
                                        />
                                      ),
                                      label: (
                                        <a
                                          href="/dashboard/alert-popup"
                                          target="_blank"
                                          referrerPolicy="no-referrer"
                                        >
                                          Alert Popup
                                        </a>
                                      ),
                                    },
                                  ],
                                },
                              ]
                            : [
                                {
                                  key: "/dashboard/alerts",
                                  icon: (
                                    <Image
                                      src={AlertsIcon}
                                      alt="alerts"
                                      width={14}
                                      height={14}
                                    />
                                  ),
                                  label: (
                                    <a
                                      href="/dashboard/gps-alerts"
                                      target="_blank"
                                      referrerPolicy="no-referrer"
                                    >
                                      Alerts
                                    </a>
                                  ),
                                  children: [
                                    {
                                      key: "gps_alerts",
                                      icon: (
                                        <Image
                                          src={ReportsIcon}
                                          alt="all reports"
                                          width={14}
                                          height={14}
                                        />
                                      ),
                                      label: (
                                        <a
                                          href="/dashboard/gps-alerts"
                                          target="_blank"
                                          referrerPolicy="no-referrer"
                                        >
                                          Gps Alerts
                                        </a>
                                      ),
                                    },
                                    {
                                      key: "reminders",
                                      icon: (
                                        <Image
                                          src={ReportsIcon}
                                          alt="all reports"
                                          width={14}
                                          height={14}
                                        />
                                      ),
                                      label: (
                                        <a
                                          href="/dashboard/reminders"
                                          target="_blank"
                                          referrerPolicy="no-referrer"
                                        >
                                          Reminders
                                        </a>
                                      ),
                                    },
                                    {
                                      key: "alert_popup",
                                      icon: (
                                        <Image
                                          src={ReportsIcon}
                                          alt="alert popup"
                                          width={14}
                                          height={14}
                                        />
                                      ),
                                      label: (
                                        <a
                                          href="/dashboard/alert-popup"
                                          target="_blank"
                                          referrerPolicy="no-referrer"
                                        >
                                          Alert Popup
                                        </a>
                                      ),
                                    },
                                  ],
                                },

                                {
                                  key: "/dashboard/trip-management",
                                  icon: (
                                    <Image
                                      src={TripSystemIcon}
                                      alt="dashboard icon"
                                      width={16}
                                      height={16}
                                    />
                                  ),
                                  label: (
                                    <a
                                      href="/dashboard/trip-management"
                                      target="_blank"
                                      referrerPolicy="no-referrer"
                                    >
                                      trip report
                                    </a>
                                  ),
                                },
                              ]),
                        ]),

                    {
                      key: "5",
                      icon: collapsed ? (
                        <RightCircleOutlined />
                      ) : (
                        <LeftCircleOutlined width={20} />
                      ),
                      label: collapsed ? "Expand" : "Collapse",
                      onClick: () => setCollapsed(!collapsed),
                      style: {
                        position: "absolute" as PositionType,
                        bottom: 2,
                      },
                    },
                  ]),

              Number(userId) === 3212 || Number(parentUser) === 3212
                ? {
                    key: "/dashboard/driver-alcohol-status",
                    icon: (
                      <Image
                        src={AlcoholDrivingIcon}
                        alt="driver alcohol status"
                        width={16}
                        height={16}
                      />
                    ),
                    label: (
                      <a
                        href="/dashboard/driver-alcohol-status"
                        target="_blank"
                        referrerPolicy="no-referrer"
                      >
                        Driver Alcohol Status
                      </a>
                    ),
                  }
                : null,

              Number(userId) === 833193
                ? {
                    key: "/dashboard/all-reports/fuel-report",
                    icon: (
                      <Image
                        src={ReportIcon}
                        alt="Report"
                        width={16}
                        height={16}
                      />
                    ),
                    label: (
                      <a
                        href="/dashboard/all-reports/fuel-report"
                        target="_blank"
                        referrerPolicy="no-referrer"
                      >
                        Fuel Report
                      </a>
                    ),
                  }
                : null,
              Number(userId) === 833193
                ? {
                    key: "/dashboard/attendance-dashboard",
                    icon: (
                      <Image
                        src={ReportsIcon}
                        alt="Dashboard"
                        width={16}
                        height={16}
                      />
                    ),
                    label: (
                      <a
                        href="/dashboard/attendance-dashboard"
                        target="_blank"
                        referrerPolicy="no-referrer"
                      >
                        Attendance Dashboard
                      </a>
                    ),
                  }
                : null,
              Number(userId) === 833105
                ? {
                    key: "/dashboard/fleet-report",
                    icon: (
                      <Image
                        src={ReportIcon}
                        alt="fleet report"
                        width={16}
                        height={16}
                      />
                    ),
                    label: (
                      <a
                        href="/dashboard/fleet-report"
                        target="_blank"
                        referrerPolicy="no-referrer"
                      >
                        Fleet Report
                      </a>
                    ),
                  }
                : null,
            ]}
          />
        </ConfigProvider>
      </Sider>

      <Modal
        open={isPasswordModalOpen}
        onCancel={() => {
          setIsPasswordModalOpen(false);
          setEnteredPassword("");
          setPasswordError("");
        }}
        title="Enter Password"
        footer={[
          <Button
            key="cancel"
            onClick={() => {
              setIsPasswordModalOpen(false);
              setEnteredPassword("");
              setPasswordError("");
            }}
          >
            Cancel
          </Button>,
          <Button
            key="submit"
            type="primary"
            onClick={handlePasswordVerification}
          >
            Verify
          </Button>,
        ]}
      >
        <div className="py-4">
          <Input.Password
            placeholder="Enter password"
            value={enteredPassword}
            onChange={(e) => setEnteredPassword(e.target.value)}
            onPressEnter={handlePasswordVerification}
          />
          {passwordError && (
            <p className="text-red-500 mt-2">{passwordError}</p>
          )}
        </div>
      </Modal>

      <Modal
        open={isTripOnwardOutward}
        onCancel={() => setIsTripOnwardOutward(false)}
        footer={null}
        style={{ top: 20 }}
        width="auto"
      >
        <iframe
          title="map"
          src={`https://gtrac.in/newtracking/gatewayTab.php#tab2`}
          style={{ height: "90vh", width: "100%" }}
        />
      </Modal>

      <Modal
        open={isVehicleImmobilize}
        onCancel={() => setIsVehicleImmobilize(false)}
        footer={null}
        style={{ top: 20 }}
        width="auto"
      >
        <iframe
          title="vehicle-immobilize"
          src={`https://gtrac.in/newtracking/reports/ImmobilizeSetall.php?token=${groupId}&userid=${userId}`}
          style={{ height: "90vh", width: "100%" }}
        />
      </Modal>

      <Layout className="relative" style={{ background: "#F6F8F6" }}>
        {children}
      </Layout>
    </Layout>
  );
};

export default Sidebar;
