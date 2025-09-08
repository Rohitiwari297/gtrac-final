import { operatorFilterFn } from "@/app/helpers/customTableFilterFns";
import { Cell, ColumnDef, HeaderContext, Row } from "@tanstack/react-table";
import { DownloadReportTs } from "../../common/CustomTableN";
import { isSinghTransportAccount } from "@/app/helpers/isSinghTransport";
import moment from "moment";

interface TableRow {
  [key: string]: any;
}

export const getTripsColumns = ({
  data,
  userId,
  setTripEndModal,
  isTripHistory = false,
}: {
  data: getTripVehiclesResponse | undefined;
  userId: string;
  setTripEndModal?: React.Dispatch<
    React.SetStateAction<PlannedTrips | undefined>
  >;
  isTripHistory?: boolean;
}) => {
  let additionalColKeys: string[] = [];
  if (data && data.list && data.list[0]?.extraInfo !== null) {
    // todo make the keys dependent on a field in auth
    const additionalColKeysInJSON = JSON.parse(
      localStorage.getItem("auth-session") || "-"
    ).extraInfo;
    additionalColKeys = JSON.parse(additionalColKeysInJSON || "[]");
  }

  const cols: ColumnDef<TableRow>[] = [
    {
      accessorKey: "lorry_no",
      header: "Vehicle Number",
      footer: (props: any) => props.column.id,
      filterFn: (row: any, id: any, value: any) =>
        operatorFilterFn(row, id, value),
    },
    {
      accessorKey: "departure_date",
      header: "Departure Date",
      footer: (props: any) => props.column.id,
      filterFn: (row: any, id: any, value: any) =>
        operatorFilterFn(row, id, value),
    },
    {
      accessorKey: "party_name",
      header: "Party Name",
      footer: (props: any) => props.column.id,
      filterFn: (row: any, id: any, value: any) =>
        operatorFilterFn(row, id, value),
    },
    {
      accessorKey: "station_from_location",
      header: "Start Location",
      footer: (props: any) => props.column.id,
      filterFn: (row: any, id: any, value: any) =>
        operatorFilterFn(row, id, value),
    },
    {
      accessorKey: "SourceOut",
      header: "Start Time",
      cell: ({ row }: { cell: Cell<TableRow, unknown>; row: Row<TableRow> }) =>
        row.original?.SourceOut
          ? moment(row.original.SourceOut).format("DD MMM YYYY HH:mm")
          : "-",
      footer: (props: any) => props.column.id,
      filterFn: (row: any, id: any, value: any) =>
        operatorFilterFn(row, id, value),
    },
    {
      accessorKey: "station_to_location",
      header: "End Location",
      footer: (props: any) => props.column.id,
      filterFn: (row: any, id: any, value: any) =>
        operatorFilterFn(row, id, value),
    },
    {
      accessorKey: "trip_complted_datebysystem",
      header: "End Time",
      cell: ({ row }: { cell: Cell<TableRow, unknown>; row: Row<TableRow> }) =>
        row.original?.trip_complted_datebysystem
          ? moment(
              row.original.trip_complted_datebysystem,
              "YYYY-MM-DD HH:mm:ss"
            ).format("DD MMM YYYY HH:mm")
          : "-",
      footer: (props: any) => props.column.id,
      filterFn: (row: any, id: any, value: any) =>
        operatorFilterFn(row, id, value),
    },

    ...(additionalColKeys.length > 0
      ? additionalColKeys.map((key) => {
          return {
            header: key,
            cell: ({
              cell,
              row,
            }: {
              cell: Cell<TableRow, unknown>;
              row: Row<TableRow>;
            }) =>
              row.original.extraInfo
                ? JSON.parse(row.original.extraInfo)[key]
                : "-",
            footer: (props: HeaderContext<TableRow, unknown>) =>
              props.column.id,
          };
        })
      : []),
    ...(isSinghTransportAccount(userId)
      ? [
          {
            accessorKey: "from_temp",
            header: "Temp Range From",
            footer: (props: any) => props.column.id,
            filterFn: (row: any, id: any, value: any) =>
              operatorFilterFn(row, id, value),
          },
          {
            accessorKey: "To_temp",
            header: "Temp Range To",
            footer: (props: any) => props.column.id,
            filterFn: (row: any, id: any, value: any) =>
              operatorFilterFn(row, id, value),
          },
          {
            accessorKey: "lorry_type",
            header: "LR Number",
            cell: ({
              cell,
              row,
            }: {
              cell: Cell<TableRow, unknown>;
              row: Row<TableRow>;
            }) =>
              row.original.lorry_type !== "Ref" &&
              row.original.lorry_type !== "Non ref" &&
              row.original.lorry_type !== "normal"
                ? row.original.lorry_type
                : "-",
            footer: (props: any) => props.column.id,
            filterFn: (row: any, id: any, value: any) =>
              operatorFilterFn(row, id, value),
          },
          {
            accessorKey: "createdBy",
            header: "Created By",
            cell: ({
              cell,
              row,
            }: {
              cell: Cell<TableRow, unknown>;
              row: Row<TableRow>;
            }) => (row.original.createdBy ? row.original.createdBy : "-"),
            footer: (props: any) => props.column.id,
            filterFn: (row: any, id: any, value: any) =>
              operatorFilterFn(row, id, value),
          },
          {
            accessorKey: "createdAt",
            header: "Created At",
            cell: ({
              cell,
              row,
            }: {
              cell: Cell<TableRow, unknown>;
              row: Row<TableRow>;
            }) =>
              row.original?.createdAt
                ? moment(row.original.createdAt).format("DD MMM YYYY HH:mm")
                : "-",
            footer: (props: any) => props.column.id,
            filterFn: (row: any, id: any, value: any) =>
              operatorFilterFn(row, id, value),
          },
          ...(isTripHistory
            ? []
            : [
                {
                  accessorKey: "-",
                  header: "Close Trip",
                  footer: (props: any) => props.column.id,
                  cell: ({ row }: { row: Row<TableRow> }) => (
                    <div
                      className="flex justify-center items-center text-primary-green font-proxima font-medium cursor-pointer hover:text-[#58a89d] transition-colors duration-300"
                      onClick={() => {
                        if (setTripEndModal)
                          setTripEndModal(row.original as any);
                      }}
                    >
                      Close Trip ({row.original.trip_id})
                    </div>
                  ),
                },
              ]),
        ]
      : [
          {
            accessorKey:
              Number(userId) === 80933 || Number(userId) === 6347
                ? "vaiOne"
                : "viaOne",
            header: "Vai 1",
            footer: (props: any) => props.column.id,
            cell: ({
              row,
            }: {
              cell: Cell<TableRow, unknown>;
              row: Row<TableRow>;
            }) =>
              Number(userId) === 80933 || Number(userId) === 6347
                ? row.original.vaiOne
                : row.original.viaOne,
            filterFn: (row: any, id: any, value: any) =>
              operatorFilterFn(row, id, value),
          },
          {
            accessorKey:
              Number(userId) === 80933 || Number(userId) === 6347
                ? "vaiOneInTime"
                : "viaOneInTime",
            header: "Vai 1 in-time",
            footer: (props: any) => props.column.id,
            cell: ({
              row,
            }: {
              cell: Cell<TableRow, unknown>;
              row: Row<TableRow>;
            }) =>
              row.original.vaiOneInTime &&
              row.original.vaiOneInTime !== "01 Jan 1970 05:30:00" &&
              (Number(userId) === 80933 || Number(userId) === 6347)
                ? `${row.original.vaiOneInTime}`
                : row.original.viaOneInTime &&
                  row.original.viaOneInTime !== "01 Jan 1970 05:30:00"
                ? `${row.original.viaOneInTime}`
                : "-",
            filterFn: (row: any, id: any, value: any) =>
              operatorFilterFn(row, id, value),
          },
          {
            accessorKey:
              Number(userId) === 80933 || Number(userId) === 6347
                ? "vaiOneOutTime"
                : "viaOneOutTime",
            header: "Vai 1 out-time",
            footer: (props: any) => props.column.id,
            cell: ({
              row,
            }: {
              cell: Cell<TableRow, unknown>;
              row: Row<TableRow>;
            }) =>
              row.original.vaiOneOutTime &&
              row.original.vaiOneOutTime !== "01 Jan 1970 05:30:00" &&
              (Number(userId) === 80933 || Number(userId) === 6347)
                ? `${row.original.vaiOneOutTime}`
                : row.original.viaOneOutTime &&
                  row.original.viaOneOutTime !== "01 Jan 1970 05:30:00"
                ? `${row.original.viaOneOutTime}`
                : "-",
            filterFn: (row: any, id: any, value: any) =>
              operatorFilterFn(row, id, value),
          },
          {
            accessorKey:
              Number(userId) === 80933 || Number(userId) === 6347
                ? "vaiTwo"
                : "viaTwo",
            header: "Vai 2",
            footer: (props: any) => props.column.id,
            cell: ({
              row,
            }: {
              cell: Cell<TableRow, unknown>;
              row: Row<TableRow>;
            }) =>
              Number(userId) === 80933 || Number(userId) === 6347
                ? row.original.vaiTwo
                : row.original.viaTwo,
            filterFn: (row: any, id: any, value: any) =>
              operatorFilterFn(row, id, value),
          },
          {
            accessorKey:
              Number(userId) === 80933 || Number(userId) === 6347
                ? "vaiTwoInTime"
                : "viaTwoInTime",
            header: "Vai 2 in-time",
            footer: (props: any) => props.column.id,
            cell: ({
              row,
            }: {
              cell: Cell<TableRow, unknown>;
              row: Row<TableRow>;
            }) =>
              row.original.vaiTwoInTime &&
              row.original.vaiTwoInTime !== "01 Jan 1970 05:30:00" &&
              (Number(userId) === 80933 || Number(userId) === 6347)
                ? `${row.original.vaiTwoInTime}`
                : row.original.viaTwoInTime &&
                  row.original.viaTwoInTime !== "01 Jan 1970 05:30:00"
                ? `${row.original.viaTwoInTime}`
                : "-",
            filterFn: (row: any, id: any, value: any) =>
              operatorFilterFn(row, id, value),
          },
          {
            accessorKey:
              Number(userId) === 80933 || Number(userId) === 6347
                ? "vaiTwoOutTime"
                : "viaTwoOutTime",
            header: "Vai 2 out-time",
            footer: (props: any) => props.column.id,
            cell: ({
              row,
            }: {
              cell: Cell<TableRow, unknown>;
              row: Row<TableRow>;
            }) =>
              row.original.vaiTwoOutTime &&
              row.original.vaiTwoOutTime !== "01 Jan 1970 05:30:00" &&
              (Number(userId) === 80933 || Number(userId) === 6347)
                ? `${row.original.vaiTwoOutTime}`
                : row.original.viaTwoOutTime &&
                  row.original.viaTwoOutTime !== "01 Jan 1970 05:30:00"
                ? `${row.original.viaTwoOutTime}`
                : "-",
            filterFn: (row: any, id: any, value: any) =>
              operatorFilterFn(row, id, value),
          },
          {
            accessorKey:
              Number(userId) === 80933 || Number(userId) === 6347
                ? "vaiThree"
                : "viaThree",
            header: "Vai 3",
            footer: (props: any) => props.column.id,
            cell: ({
              row,
            }: {
              cell: Cell<TableRow, unknown>;
              row: Row<TableRow>;
            }) =>
              Number(userId) === 80933 || Number(userId) === 6347
                ? row.original.vaiThree
                : row.original.viaThree,
            filterFn: (row: any, id: any, value: any) =>
              operatorFilterFn(row, id, value),
          },
          {
            accessorKey:
              Number(userId) === 80933 || Number(userId) === 6347
                ? "vaiThreeInTime"
                : "viaThreeInTime",
            header: "Vai 3 in-time",
            footer: (props: any) => props.column.id,
            cell: ({
              row,
            }: {
              cell: Cell<TableRow, unknown>;
              row: Row<TableRow>;
            }) =>
              row.original.vaiThreeInTime &&
              row.original.vaiThreeInTime !== "01 Jan 1970 05:30:00" &&
              (Number(userId) === 80933 || Number(userId) === 6347)
                ? `${row.original.vaiThreeInTime}`
                : row.original.viaThreeInTime &&
                  row.original.viaThreeInTime !== "01 Jan 1970 05:30:00"
                ? `${row.original.viaThreeInTime}`
                : "-",
            filterFn: (row: any, id: any, value: any) =>
              operatorFilterFn(row, id, value),
          },
          {
            accessorKey:
              Number(userId) === 80933 || Number(userId) === 6347
                ? "vaiThreeOutTime"
                : "viaThreeOutTime",
            header: "Vai 3 out-time",
            footer: (props: any) => props.column.id,
            cell: ({
              row,
            }: {
              cell: Cell<TableRow, unknown>;
              row: Row<TableRow>;
            }) =>
              row.original.vaiThreeOutTime &&
              row.original.vaiThreeOutTime !== "01 Jan 1970 05:30:00" &&
              (Number(userId) === 80933 || Number(userId) === 6347)
                ? `${row.original.vaiThreeOutTime}`
                : row.original.viaThreeOutTime &&
                  row.original.viaThreeOutTime !== "01 Jan 1970 05:30:00"
                ? `${row.original.viaThreeOutTime}`
                : "-",
            filterFn: (row: any, id: any, value: any) =>
              operatorFilterFn(row, id, value),
          },
          {
            accessorKey:
              Number(userId) === 80933 || Number(userId) === 6347
                ? "vaiFour"
                : "viaFour",
            header: "Vai 4",
            footer: (props: any) => props.column.id,
            cell: ({
              row,
            }: {
              cell: Cell<TableRow, unknown>;
              row: Row<TableRow>;
            }) =>
              Number(userId) === 80933 || Number(userId) === 6347
                ? row.original.vaiFour
                : row.original.viaFour,
            filterFn: (row: any, id: any, value: any) =>
              operatorFilterFn(row, id, value),
          },
          {
            accessorKey:
              Number(userId) === 80933 || Number(userId) === 6347
                ? "vaiFourInTime"
                : "viaFourInTime",
            header: "Vai 4 in-time",
            footer: (props: any) => props.column.id,
            cell: ({
              row,
            }: {
              cell: Cell<TableRow, unknown>;
              row: Row<TableRow>;
            }) =>
              row.original.vaiFourInTime &&
              row.original.vaiFourInTime !== "01 Jan 1970 05:30:00" &&
              (Number(userId) === 80933 || Number(userId) === 6347)
                ? `${row.original.vaiFourInTime}`
                : row.original.viaFourInTime &&
                  row.original.viaFourInTime !== "01 Jan 1970 05:30:00"
                ? `${row.original.viaFourInTime}`
                : "-",
            filterFn: (row: any, id: any, value: any) =>
              operatorFilterFn(row, id, value),
          },
          {
            accessorKey:
              Number(userId) === 80933 || Number(userId) === 6347
                ? "vaiFourOutTime"
                : "viaFourOutTime",
            header: "Vai 4 out-time",
            footer: (props: any) => props.column.id,
            cell: ({
              row,
            }: {
              cell: Cell<TableRow, unknown>;
              row: Row<TableRow>;
            }) =>
              row.original.vaiFourOutTime &&
              row.original.vaiFourOutTime !== "01 Jan 1970 05:30:00" &&
              (Number(userId) === 80933 || Number(userId) === 6347)
                ? `${row.original.vaiFourOutTime}`
                : row.original.viaFourOutTime &&
                  row.original.viaFourOutTime !== "01 Jan 1970 05:30:00"
                ? `${row.original.viaFourOutTime}`
                : "-",
            filterFn: (row: any, id: any, value: any) =>
              operatorFilterFn(row, id, value),
          },
        ]),
  ];

  return cols;
};

export const downloadTripReport = ({
  data,
  setDownloadReport,
  userId,
}: {
  data: getTripVehiclesResponse | undefined;
  userId: string;
  setDownloadReport: React.Dispatch<
    React.SetStateAction<DownloadReportTs | undefined>
  >;
}) => {
  if (!data) return;

  let additionalColKeys: string[] = [];
  if (data && data.list && data.list[0].extraInfo !== null) {
    // todo make the keys dependent on a field in auth
    const additionalColKeysInJSON = JSON.parse(
      localStorage.getItem("auth-session") || "-"
    ).extraInfo;
    additionalColKeys = JSON.parse(additionalColKeysInJSON || "[]");
  }

  let rows: any[] = data.list.map((item, index) => ({
    ["Vehicle Number"]: item.lorry_no,
    ["Departure Date"]: item.departure_date,
    ["Party Name"]: item.party_name,
    ["Start Location"]: item.station_from_location,
    ["Start Time"]: item.SourceOut
      ? moment(item.SourceOut).format("DD MMM YYYY HH:mm")
      : "-",
    ["End Location"]: item.station_to_location,
    ["End Time"]: item.trip_complted_datebysystem
      ? moment(item.trip_complted_datebysystem, "YYYY-MM-DD HH:mm:ss").format(
          "DD MMM YYYY HH:mm"
        )
      : "-",
    ...(additionalColKeys.length > 0
      ? additionalColKeys.map((key) => {
          return {
            [key]: item.extraInfo ? JSON.parse(item.extraInfo)[key] : "-",
          };
        })
      : null),

    ...(isSinghTransportAccount(userId)
      ? {
          ["Temnp Range From"]: item.from_temp,
          ["Temp Range To"]: item.To_temp,
          ["LR Number"]:
            item.lorry_type !== "Ref" &&
            item.lorry_type !== "Non ref" &&
            item.lorry_type !== "normal"
              ? item.lorry_type
              : "-",
          ["Created By"]: item.createdBy ? item.createdBy : "",
          ["Created At"]: item.createdAt
            ? moment(item.createdAt).format("DD MMM YYYY HH:mm")
            : "",
        }
      : {}),

    ...(isSinghTransportAccount(userId)
      ? {}
      : {
          ["Vai 1"]: item.vaiOne ?? "-",
          ["Vai 1 In Time"]:
            item.vaiOneInTime !== "01 Jan 1970 05:30:00"
              ? item.vaiOneInTime
              : "-",
          ["Vai 1 Out Time"]:
            item.vaiOneOutTime !== "01 Jan 1970 05:30:00"
              ? item.vaiOneOutTime
              : "-",
          ["Vai 2"]: item.vaiTwo ?? "-",
          ["Vai 2 In Time"]:
            item.vaiTwoInTime !== "01 Jan 1970 05:30:00"
              ? item.vaiTwoInTime
              : "-",
          ["Vai 2 Out Time"]:
            item.vaiTwoOutTime !== "01 Jan 1970 05:30:00"
              ? item.vaiTwoOutTime
              : "-",
          ["Vai 3"]: item.vaiThree ?? "-",
          ["Vai 3 In Time"]:
            item.vaiThreeInTime !== "01 Jan 1970 05:30:00"
              ? item.vaiThreeInTime
              : "-",
          ["Vai 3 Out Time"]:
            item.vaiThreeOutTime !== "01 Jan 1970 05:30:00"
              ? item.vaiThreeOutTime
              : "-",
          ["Vai 4"]: item.vaiFour ?? "-",
          ["Vai 4 In Time"]:
            item.vaiFourInTime !== "01 Jan 1970 05:30:00"
              ? item.vaiFourInTime
              : "-",
          ["Vai 4 Out Time"]:
            item.vaiFourOutTime !== "01 Jan 1970 05:30:00"
              ? item.vaiFourOutTime
              : "-",
        }),
  }));

  const head = Object.keys(rows[0]);

  const body = rows.map((row) => Object.values(row));

  let columnsStyles: any = {};

  body[0].map((value: any, index) => {
    columnsStyles[index] = {
      cellWidth: value.toString().length > 10 ? 50 : 20,
    };
  });

  setDownloadReport({
    title: "Trip Report",
    excel: { title: "Trip Report", rows, footer: [] },
    pdf: {
      head: [head],
      body: body,
      title: "Trip Report",
      pageSize: "a3",
      userOptions: {
        columnStyles: columnsStyles,
      },
    },
  });
};
