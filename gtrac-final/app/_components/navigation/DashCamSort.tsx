"use client";

import React from "react";
import { VideoCameraOutlined, VideoCameraFilled } from "@ant-design/icons";
import { useDispatch, useSelector } from "react-redux";
import { toggleVideoFilter } from "@/app/_globalRedux/dashboard/videoFilterSlice";
import { RootState } from "@/app/_globalRedux/store";

const DashCamSort = () => {
  const dispatch = useDispatch();

  const isActive = useSelector(
    (state: RootState) => state.videoFilter.onlyVideoEnabled
  );

  const toggleIcon = () => {
    dispatch(toggleVideoFilter());
  };

  return (
    <div
      className="rounded-full border-gray-600 border-2 relative z-20 block -ml-6 mr-12 shadow-md"
      onClick={toggleIcon}
    >
      <div className="rounded-full border-white border-2 overflow-clip cursor-pointer hover:opacity-90 transition">
        <div className="px-1 py-1 flex items-center justify-center rounded-full">
          {isActive ? (
            <VideoCameraFilled className="text-primary-green text-lg" />
          ) : (
            <VideoCameraOutlined className="text-primary-green text-lg" />
          )}
        </div>
      </div>
    </div>
  );
};

export default DashCamSort;
