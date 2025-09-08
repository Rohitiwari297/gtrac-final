'use client';

import React, { useState } from 'react';
import { Tabs, TabsProps } from 'antd';
import { VehicleAlertCards } from './VehicleAlertCards';
import VehicleHealthCards from './VehicleHealthCards';
import { FolderOpenOutlined } from '@ant-design/icons';
import { RootState } from '@/app/_globalRedux/store';
import { useSelector } from 'react-redux';
import { isKmtAccount } from '@/app/helpers/isKmtAccount';

export const VehicleAlertsTabs = () => {
	const [tabsLabelStyling, setTabsLabelStyling] = useState({ key: 'vehicle', style: 'bg-white text-neutral-700' });
	const { userId, parentUser } = useSelector((state: RootState) => state.auth);
	const selectedVehicle = useSelector((state: RootState) => state.selectedVehicle);
	const onChange = (key: string) => {
		setTabsLabelStyling((prev) => ({ ...prev, key }));
	};

	const items: TabsProps['items'] = [
		{
			key: 'vehicle',
			label: 'Vehicle',
			children: (
				<div>
					<VehicleAlertCards />
				</div>
			),
		},
		{
			key: 'reminders',
			label: 'Reminders',
			children: (
				<div className='text-4xl text-neutral-400 w-full h-[200px] flex gap-2 justify-center items-center'>
					<div>
						<div className='flex items-center justify-center w-full'>
							<FolderOpenOutlined />
						</div>
						<p className='text-base text-neutral-500 font-semibold'>No Data Found</p>
					</div>
				</div>
			),
		},
		...(selectedVehicle.gpsDtl.immoblizeStatus === 1
			? [
					{
						key: 'health',
						label: 'Health',
						children: (
							<div>
								<VehicleHealthCards />
							</div>
						),
					},
			  ]
			: []),
	];

	return <Tabs items={items} activeKey={tabsLabelStyling.key} onChange={onChange} />;
};
