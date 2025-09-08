"use client";

import { FireFilled, FireOutlined } from "@ant-design/icons";
import { useDispatch, useSelector } from "react-redux";

import { toggleFuelFilter } from "@/app/_globalRedux/dashboard/fuelFilterSlice";
import { RootState } from "@/app/_globalRedux/store";

const FuelSort = () => {
  const dispatch = useDispatch();

  const isActive = useSelector(
    (state: RootState) => state.fuelFilter.onlyFuelEnabled
  );

  const toggleIcon = () => {
    dispatch(toggleFuelFilter());
  };

  return (
    <div
      className="rounded-full border-gray-600 border-2 relative z-20 block -ml-6 mr-12 shadow-md"
      onClick={toggleIcon}
    >
      <div className="rounded-full border-white border-2 overflow-clip cursor-pointer hover:opacity-90 transition">
        <div className="px-1 py-1 flex items-center justify-center rounded-full">
          {isActive ? (
            <FireFilled className="text-primary-green text-lg" />
          ) : (
            <FireOutlined className="text-primary-green text-lg" />
          )}
        </div>
      </div>
    </div>
  );
};

export default FuelSort;
