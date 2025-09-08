'use client';

import { useState } from 'react';
import { ArrowDownOutlined, CalendarOutlined, CarOutlined, DownloadOutlined, LockFilled, VideoCameraFilled } from '@ant-design/icons';
import VehicleStatsCards from './VehicleStatsCards';
import { Button, Dropdown, Space } from 'antd';
import PerformanceMetrics from './PerformanceMetrics';
import OverviewSidebar from './OverviewSidebar';
import ChartsSection from './ChartsSection';
import { MenuProps } from 'antd/lib';
import moment from 'moment';

export const OverviewDashboard = () => {
	const [selectedDateRange, setSelectedDateRange] = useState('Last 7 Days');
	const [selectedDateRangeDateJs, setSelectedDateRangeDateJs] = useState<Date[]>([new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), new Date()]);

	const dateRanges = ['Last 7 Days', 'Last 30 Days', 'This Month', 'Last Month'];

	const handleDateRangeChange = (range: string) => {
		setSelectedDateRange(range);
		switch (range) {
			case 'Last 7 Days':
				setSelectedDateRangeDateJs([new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), new Date()]);
				break;
			case 'Last 30 Days':
				setSelectedDateRangeDateJs([new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), new Date()]);
				break;
			case 'This Month':
				setSelectedDateRangeDateJs([new Date(new Date().getFullYear(), new Date().getMonth(), 1), new Date()]);
				break;
			case 'Last Month':
				const lastMonth = new Date();
				lastMonth.setMonth(lastMonth.getMonth() - 1);
				setSelectedDateRangeDateJs([
					new Date(lastMonth.getFullYear(), lastMonth.getMonth(), 1),
					new Date(lastMonth.getFullYear(), lastMonth.getMonth() + 1, 0),
				]);
				break;
			default:
				setSelectedDateRangeDateJs([new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), new Date()]);
		}
	};
	const [expandedSection, setExpandedSection] = useState<'ALERTS' | 'TRENDS' | 'ANALYSIS'>('ALERTS');

	const items: MenuProps['items'] = dateRanges.map((range) => ({
		key: range,
		label: (
			<div onClick={() => handleDateRangeChange(range)} className='text-sm py-1'>
				{range}
			</div>
		),
	}));

	return (
		<div className='bg-neutral-50 min-h-screen p-4'>
			<div className='flex justify-between items-center mb-2'>
				<div className='flex gap-4 items-center'>
					<h1 className='text-2xl font-semibold text-gray-900'>Dashboard</h1>
					<div className='flex items-center gap-2 text-gray-600'>
						<span className='font-normal'>Show:</span>

						<Dropdown menu={{ items }} trigger={['click']}>
							<a onClick={(e) => e.preventDefault()}>
								<Space>
									{selectedDateRange}
									<ArrowDownOutlined className='text-xs' />
								</Space>
							</a>
						</Dropdown>
					</div>
				</div>
				<div className='flex items-center gap-2'>
					<Button className='px-4 py-2 text-gray-600 bg-white border rounded-lg hover:bg-gray-50'>
						<LockFilled /> Lock
					</Button>
					<Button className='px-4 py-2 text-gray-600 bg-white border rounded-lg hover:bg-gray-50'>
						<VideoCameraFilled /> Dashboard
					</Button>
					<Button className='px-4 py-2 rounded-lg hover:bg-blue-600' style={{ background: '#3b82f6', color: 'white' }}>
						<DownloadOutlined /> Export
					</Button>
				</div>
			</div>

			<div className='grid grid-cols-12 gap-3'>
				<div className='col-span-7'>
					<div>
						<div className='bg-white flex justify-between rounded-md items-center py-2 px-4 border-b shadow-sm border border-gray-200'>
							<div className='flex items-center gap-2'>
								<CarOutlined className='text-gray-600' />
								<span className='font-medium text-gray-900'>Vehicle</span>
							</div>
							<div className='flex items-center gap-4'>
								<div className='flex items-center gap-2'>
									<CalendarOutlined className='text-gray-600' />
									<span className='text-gray-600'>
										{Array.isArray(selectedDateRangeDateJs)
											? `${moment(selectedDateRangeDateJs[0]).format('Do MMM, YYYY')} - ${moment(selectedDateRangeDateJs[1]).format('Do MMM, YYYY')}`
											: moment(selectedDateRangeDateJs).format('Do, MMM YYYY')}
									</span>
								</div>
							</div>
						</div>

						<VehicleStatsCards />
					</div>
				</div>
				<div className='col-span-5'>
					<PerformanceMetrics />
				</div>

				<div className='col-span-3'>
					<OverviewSidebar expandedSection={expandedSection} setExpandedSection={setExpandedSection} />
				</div>

				<div className='col-span-9'>
					<ChartsSection expandedSection={expandedSection} selectedDateRangeDateJs={selectedDateRangeDateJs} />
				</div>
			</div>
		</div>
	);
};
