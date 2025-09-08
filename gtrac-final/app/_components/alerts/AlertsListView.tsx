'use client';

import React, { useState, useMemo } from 'react';
import { AlertByDayEvents } from '@/app/_globalRedux/services/types/alerts';
import { Card, Tag, Button, Tooltip, Spin, Empty, Dropdown, Input, Select } from 'antd';
import { ClockCircleOutlined, EnvironmentOutlined, CarOutlined, AlertOutlined, FilterOutlined, DownloadOutlined } from '@ant-design/icons';
import moment from 'moment';
import { openNotification } from '../dashboard/alertsNotification/AlertNotifications';
import { isValidDTCAlert } from './View';
import { NotificationInstance } from 'antd/es/notification/interface';
import { DownloadReportsModal } from '../common/DownloadReportsModal';
import { DownloadReportTs } from '../common/CustomTableN';

interface AlertsListViewProps {
	adjustedAlertsAsList: AlertByDayEvents[];
	filteredAlerts: AlertByDayEvents[];
	loading: boolean;
	selectedAlert: string | undefined;
	fetchUpdatedAlertsNotificationCard: (alertType?: string) => void;
	api: NotificationInstance;
	filters: {
		vehicleNo: string;
		alertType: string;
		location: string;
		status: string;
	};
	getFilterDropdown: () => React.JSX.Element;
}

const AlertsListView: React.FC<AlertsListViewProps> = ({
	filteredAlerts,
	adjustedAlertsAsList,
	loading,
	selectedAlert,
	fetchUpdatedAlertsNotificationCard,
	api,
	filters,
	getFilterDropdown,
}) => {
	if (loading) {
		return (
			<div className='flex justify-center items-center h-[calc(100vh-230px)]'>
				<Spin size='large' tip='Loading alerts...' />
			</div>
		);
	}

	if (!adjustedAlertsAsList || adjustedAlertsAsList.length === 0) {
		return (
			<div className='flex justify-center items-center h-64'>
				<Empty description='No alerts found' />
			</div>
		);
	}

	const getAlertTypeColor = (alertType: string) => {
		const type = alertType?.toLowerCase();
		if (type?.includes('harsh') || type?.includes('overspeed') || type?.includes('acceleration') || type?.includes('brake')) {
			return 'red';
		}
		if (type?.includes('power') || type?.includes('battery') || type?.includes('engine')) {
			return 'orange';
		}
		if (type?.includes('idle') || type?.includes('geofence')) {
			return 'blue';
		}
		return 'default';
	};

	const getSeverityColor = (severity: string) => {
		switch (severity?.toLowerCase()) {
			case 'minor':
				return 'yellow';
			case 'moderate':
				return 'orange';
			case 'major':
			case 'critical':
				return 'red';
			default:
				return 'default';
		}
	};

	const formatDateTime = (dateTime: string) => {
		return moment(dateTime).format('DD MMM YYYY, hh:mm A');
	};

	const formatLocation = (location: string) => {
		return location?.replaceAll('_', ' ') || 'N/A';
	};

	return (
		<>
			<div className='space-y-4 px-4 max-h-[calc(100vh-230px)] overflow-y-auto'>
				{filteredAlerts.map((alert, index) => (
					<Card
						key={`${alert.id}-${index}`}
						className='hover:shadow-md transition-shadow border-l-8'
						style={{
							borderLeftColor:
								getAlertTypeColor(alert.exception_type) === 'red'
									? '#ef4444'
									: getAlertTypeColor(alert.exception_type) === 'orange'
									? '#f97316'
									: getAlertTypeColor(alert.exception_type) === 'blue'
									? '#3b82f6'
									: '#6b7280',
						}}
						size='small'
					>
						<div className='space-y-3'>
							<div className='flex justify-between items-start'>
								<div className='flex items-center gap-3'>
									<Tag color={getAlertTypeColor(alert.exception_type)} icon={<AlertOutlined />}>
										{alert.exception_type}
									</Tag>
									<div className='flex items-center gap-2 text-gray-600'>
										<CarOutlined />
										<span className='font-medium'>{alert.vehicle_no}</span>
									</div>
								</div>
								{isValidDTCAlert(selectedAlert) && alert.InvoiceDate && <Tag color={getSeverityColor(alert.InvoiceDate)}>{alert.InvoiceDate}</Tag>}
							</div>

							<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
								<div className='flex items-center gap-2 text-sm text-gray-600'>
									<ClockCircleOutlined />
									<div>
										<span className='font-medium'>Start:</span> {formatDateTime(alert.starttime)}
									</div>
								</div>
								{alert.endtime && alert.journey_statusfinal !== 'Ongoing' && (
									<div className='flex items-center gap-2 text-sm text-gray-600'>
										<ClockCircleOutlined />
										<div>
											<span className='font-medium'>End:</span> {formatDateTime(alert.endtime)}
										</div>
									</div>
								)}
								{alert.journey_statusfinal === 'Ongoing' && (
									<div className='flex items-center gap-2 text-sm'>
										<Tag color='geekblue'>Ongoing</Tag>
									</div>
								)}
							</div>

							<div className='space-y-2'>
								{alert.startlocation && (
									<div className='flex items-start gap-2 text-sm text-gray-600'>
										<EnvironmentOutlined className='mt-1' />
										<div>
											<span className='font-medium'>{isValidDTCAlert(selectedAlert) ? 'Description:' : 'Start Location:'}</span>
											<Tooltip title={formatLocation(alert.startlocation)}>
												<span className='ml-2'>
													{formatLocation(alert.startlocation).length > 80
														? `${formatLocation(alert.startlocation).substring(0, 80)}...`
														: formatLocation(alert.startlocation)}
												</span>
											</Tooltip>
										</div>
									</div>
								)}
								{alert.endlocation && !isValidDTCAlert(selectedAlert) && (
									<div className='flex items-start gap-2 text-sm text-gray-600'>
										<EnvironmentOutlined className='mt-1' />
										<div>
											<span className='font-medium'>End Location:</span>
											<Tooltip title={formatLocation(alert.endlocation)}>
												<span className='ml-2'>
													{formatLocation(alert.endlocation).length > 80
														? `${formatLocation(alert.endlocation).substring(0, 80)}...`
														: formatLocation(alert.endlocation)}
												</span>
											</Tooltip>
										</div>
									</div>
								)}
							</div>

							<div className='grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600'>
								{alert.duration ? (
									<div>
										<span className='font-medium'>Duration:</span>
										<span className='ml-1'>{alert.duration}</span>
									</div>
								) : null}
								{alert.speed ? (
									<div>
										<span className='font-medium'>Speed:</span>
										<span className='ml-1'>{alert.speed} Km/h</span>
									</div>
								) : null}
								{alert.hour ? (
									<div>
										<span className='font-medium'>Halting Hour:</span>
										<span className='ml-1'>{alert.hour}</span>
									</div>
								) : null}
							</div>

							{isValidDTCAlert(selectedAlert) && alert.route_name ? (
								<div className='text-sm text-gray-600'>
									<span className='font-medium'>Code:</span>
									<span className='ml-1'>{alert.route_name}</span>
								</div>
							) : null}

							{selectedAlert === 'idle' || selectedAlert === 'Idle' ? (
								<div className='flex items-center justify-between pt-2'>
									<div className='text-sm text-gray-600'>
										<span className='font-medium'>Remarks:</span>
										<span className='ml-1'>{alert.remark || 'No remarks'}</span>
									</div>
									{!alert.remark && (
										<Button
											size='small'
											type='primary'
											onClick={() => {
												openNotification({
													description: `Vehicle number ${alert.vehicle_no} has been idle for ${alert.hour} hours`,
													vehicleNumber: `${alert.vehicle_no}`,
													title: 'Idle',
													type: 'Idle',
													alertId: `${alert.id}`,
													vehicleId: alert.service_id,
													dateTime: alert.starttime,
													api: api,
													key: `${alert.id}` + `${alert.vehicle_no}`,
													from: 'ALERTS_TABLE',
													fetchUpdatedAlerts: fetchUpdatedAlertsNotificationCard,
												});
											}}
										>
											Add Remark
										</Button>
									)}
								</div>
							) : null}

							{/* Alert Status - Only for idle alerts */}
							{selectedAlert === 'idle' || selectedAlert === 'Idle' ? (
								<div className='text-sm text-gray-600'>
									<span className='font-medium'>Status:</span>
									<Tag className='ml-1' color={alert.remark ? 'green' : 'red'}>
										{alert.remark ? 'Closed' : 'Open'}
									</Tag>
								</div>
							) : null}
						</div>
					</Card>
				))}
			</div>
		</>
	);
};

export default AlertsListView;
