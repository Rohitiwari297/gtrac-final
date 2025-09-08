'use client';

import { VehicleData } from '@/app/_globalRedux/services/types/getListVehiclesmobTypes';
import { RootState } from '@/app/_globalRedux/store';
import { LockOutlined, UnlockOutlined } from '@ant-design/icons';
import { Tooltip } from 'antd';
import React from 'react';
import { useSelector } from 'react-redux';
import { useRouter } from 'next/navigation';
export const Elock = ({ data }: { data: VehicleData }) => {
	const { userId, groupId, accessLabel } = useSelector((state: RootState) => state.auth);

	const isElockVehicle = accessLabel === 6;


	const router = useRouter();
	const handleElockClick = () => {
		let id = data.vehReg;
		let latlong = data.GPSInfo.latlong;
		// Pass vehicle data as query string (JSON encoded)
		const encodedData = encodeURIComponent(JSON.stringify(data));
		router.push(`/dashboard/e-lock/${id}?latlong=${latlong}`);
		window.open(`/dashboard/e-lock/${id}?latlong=${latlong}`, "_blank");
	};

	return (
		<>
			{isElockVehicle && (
				<>
					{data.gpsDtl.acState === 'Off' ? (
						<Tooltip title='E-Lock Locked' mouseEnterDelay={1}>
							<div onClick={handleElockClick}>
								<LockOutlined style={{ fontSize: '20px', color: '#478C83' }} />
							</div>
						</Tooltip>
					) : data.gpsDtl.acState === 'On' ? (
						<Tooltip title='E-Lock Unlocked' mouseEnterDelay={1}>
							<div onClick={handleElockClick}>
								<UnlockOutlined style={{ fontSize: '20px', color: '#BF2E39' }} />
							</div>
						</Tooltip>
					) : null}
				</>
			)}
		</>
	);
};
