'use client';

import { setAllMarkers } from '@/app/_globalRedux/dashboard/markersSlice';
import { initialSelectedVehicleState, setSelectedVehicleBySelectElement } from '@/app/_globalRedux/dashboard/selectedVehicleSlice';
import { RootState } from '@/app/_globalRedux/store';
import { ArrowRightOutlined, CloseOutlined, PlayCircleOutlined } from '@ant-design/icons';
import { Button, Modal, Tabs, Tooltip } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { VehicleDetailsSelect } from '../VehicleDetailsSelect';
import { setVehicleDetailsStatus } from '@/app/_globalRedux/dashboard/isVehicleStatusOrTripStatusActive';
import Image from 'next/image';
import BlurBg from '@/public/assets/images/common/blurbg.jpg';
import { useGetMettaxAlarmsMutation, useGetMettaxDeviceInfoMutation } from '@/app/_globalRedux/services/mettax';
import { setChannels } from '@/app/_globalRedux/dashboard/videoTelematics';
import { getToken as getIndiaToken } from '@/lib/mettax';
import { getToken } from '@/lib/singapore-mettax';
import moment from 'moment';
import { useInView } from 'react-intersection-observer';
import { VideoAlarmsRecord } from '@/app/_globalRedux/services/types/post/getVideoAlerts';
import { getAlarmName, VideoAlarmType } from '@/app/helpers/getVideoAlertName';
import { AlarmType } from '@/app/_globalRedux/services/types/post/videoAlerts';
import { getAlertsWithVideoPlayback } from '@/app/helpers/getAlertsWithVideoPlayback';
import VideoAlertPlayback from './VideoAlertPlayback';
import { setHours, setMinutes } from 'date-fns';
import { CustomRangePickerReuse } from '../CustomRangePickerReuse';
import { useIndiaGetMettaxAlarmsMutation, useIndiaGetMettaxDeviceInfoMutation } from '@/app/_globalRedux/services/indiaMettax';

const selectedStyles = {
	selectorBg: 'transparent',
	colorBorder: 'transparent',
	fontSize: 19,
	optionFontSize: 14,
	optionPadding: '5px',
	optionSelectedColor: '#000',
};

const VideoOverview = () => {
	const dispatch = useDispatch();
	const selectedVehicle = useSelector((state: RootState) => state.selectedVehicle);
	const collapseVehicleStatusToggle = useSelector((state: RootState) => state.collapseVehicleStatusToggle);
	const markers = useSelector((state: RootState) => state.markers);
	const { channels, selectedVehicleDeviceId } = useSelector((state: RootState) => state.videoTelematics);
	const { userId } = useSelector((state: RootState) => state.auth);

	const [getMettaxDeviceInfo] = useGetMettaxDeviceInfoMutation();
	const [videoAlertsTrigger, { isLoading: isFetchingAlarms }] = useGetMettaxAlarmsMutation();

	const [getIndiatMettaxDeviceInfo] = useIndiaGetMettaxDeviceInfoMutation();
	const [indiaVideoAlertsTrigger, { isLoading: isIndiaFetchingAlarms }] = useIndiaGetMettaxAlarmsMutation();

	const [activeChannelId, setActiveChannelId] = useState<number[]>([]);
	const [visibleDetailsStyling, setVisibleDetailsStyling] = useState('');
	const [channelsVideoLinks, setChannelsVideoLinks] = useState<string[]>([]);

	const alarms = useRef<VideoAlarmsRecord[]>([]);
	const allAlarms = useRef<VideoAlarmsRecord[]>([]);

	const [pageIndex, setPageIndex] = useState(1);
	const [hasMore, setHasMore] = useState(true);
	const [selectedAlarm, setSelectedAlarm] = useState<VideoAlarmsRecord | null>(null);
	const [isError, setIsError] = useState(false);

	const [customDateRange, setCustomDateRange] = useState([setHours(setMinutes(new Date(), 0), 0), new Date()]);

	const [ref, inView] = useInView({
		threshold: 0,
	});

	const setChannelsFn = async () => {
		try {
			const response =
				Number(userId) === 5360
					? await getIndiatMettaxDeviceInfo({
							model: selectedVehicleDeviceId,
					  }).unwrap()
					: await getMettaxDeviceInfo({
							model: selectedVehicleDeviceId,
					  }).unwrap();

			const channelObj = (await JSON.parse(response.data.channelName)) as Array<{ id: number; name: string }>;
			dispatch(setChannels(channelObj.map((channel) => channel.id)));
		} catch (error) {
			console.log(error);
		}
	};

	useEffect(() => {
		setIsError(false);
	}, [selectedVehicle]);

	// Fetch alarms when selectedVehicle or pageIndex changes
	useEffect(() => {
		if (isError === false) {
			if (selectedVehicle.gpsDtl.model !== null && hasMore) {
				if (Number(userId) === 5360) {
					indiaVideoAlertsTrigger({
						startTime: moment(customDateRange[0]).format('YYYY-MM-DD HH:mm:ss'),
						endTime: moment(customDateRange[1]).format('YYYY-MM-DD HH:mm:ss'),
						deviceIds: selectedVehicle.gpsDtl.model,
						alarmType: null,
						pageSize: 100,
						pageIndex,
					}).then((response) => {
						if (response.data && response.data.code === 63001) {
							setIsError(true);
						}
						if (response.data && response.data.data) {
							const newAlarms = response.data.data.records;
							const filteredNewAlarms = newAlarms.filter((alarm) => getAlertsWithVideoPlayback({ alarmType: alarm.alarmType as AlarmType }));
							const updatedAlarms = [...alarms.current, ...filteredNewAlarms];

							alarms.current = updatedAlarms;
							const total = response.data.data.total;
							if (updatedAlarms.length >= total) {
								setHasMore(false);
							}
						}
					});
				} else {
					videoAlertsTrigger({
						startTime: moment(customDateRange[0]).format('YYYY-MM-DD HH:mm:ss'),
						endTime: moment(customDateRange[1]).format('YYYY-MM-DD HH:mm:ss'),
						deviceIds: selectedVehicle.gpsDtl.model,
						alarmType: null,
						pageSize: 100,
						pageIndex,
					}).then((response) => {
						if (response.data && response.data.code === 63001) {
							setIsError(true);
						}
						if (response.data && response.data.data) {
							const newAlarms = response.data.data.records;
							const filteredNewAlarms = newAlarms.filter((alarm) => getAlertsWithVideoPlayback({ alarmType: alarm.alarmType as AlarmType }));
							const updatedAlarms = [...alarms.current, ...filteredNewAlarms];

							alarms.current = updatedAlarms;
							const total = response.data.data.total;
							if (updatedAlarms.length >= total) {
								setHasMore(false);
							}
						}
					});
				}
			}
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [selectedVehicle, pageIndex, hasMore, videoAlertsTrigger, indiaVideoAlertsTrigger, alarms]);

	// Reset alarms when selectedVehicle changes
	useEffect(() => {
		alarms.current = [];
		allAlarms.current = [];
		setPageIndex(1);
		setHasMore(true);
	}, [selectedVehicle, customDateRange]);

	// Fetch alarms when selectedVehicle on custom Date range change
	useEffect(() => {
		if (selectedVehicle.gpsDtl.model !== null) {
			videoAlertsTrigger({
				startTime: moment(customDateRange[0]).format('YYYY-MM-DD HH:mm:ss'),
				endTime: moment(customDateRange[1]).format('YYYY-MM-DD HH:mm:ss'),
				deviceIds: selectedVehicle.gpsDtl.model,
				alarmType: null,
				pageSize: 100,
				pageIndex,
			}).then((response) => {
				if (response.data && response.data.code === 63001) {
					setIsError(true);
				}
				if (response.data && response.data.data) {
					const newAlarms = response.data.data.records;

					const filteredNewAlarms = newAlarms.filter((alarm) => getAlertsWithVideoPlayback({ alarmType: alarm.alarmType as AlarmType }));

					const updatedAlarms = [...alarms.current, ...filteredNewAlarms];
					alarms.current = updatedAlarms;

					const allAlarmsData = [...allAlarms.current, ...newAlarms];
					allAlarms.current = allAlarmsData;

					const total = response.data.data.total;
					if (allAlarmsData.length >= total) {
						setHasMore(false);
					}
				}
			});
		}

		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [customDateRange]);

	// Infinite scroll: increment pageIndex when the last element is in view
	useEffect(() => {
		if (Number(userId) === 5360) {
			if (inView && hasMore && !isIndiaFetchingAlarms && isError === false) {
				setPageIndex((prev) => prev + 1);
			} else if (inView && hasMore && !isFetchingAlarms && isError === false) {
				setPageIndex((prev) => prev + 1);
			}
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [inView, hasMore, isFetchingAlarms, isIndiaFetchingAlarms]);

	useEffect(
		() => {
			if (selectedVehicle.vId === 0) {
				if (collapseVehicleStatusToggle) {
					setVisibleDetailsStyling('-translate-x-[442px]');
				} else {
					setVisibleDetailsStyling('-translate-x-[20px]');
				}
			} else if (selectedVehicle.vId !== 0) {
				if (collapseVehicleStatusToggle) {
					setVisibleDetailsStyling('translate-x-[20px]');
				} else {
					setVisibleDetailsStyling('translate-x-[442px]');
				}
				dispatch(setChannels([]));
				setChannelsFn();
			}
		},

		// eslint-disable-next-line react-hooks/exhaustive-deps
		[selectedVehicle, collapseVehicleStatusToggle, dispatch]
	);

	useEffect(() => {
		if (channels.length > 0) {
			if (Number(userId) === 5360) {
				getIndiaToken().then((token) => {
					const channelsLinksList: string[] = [];
					channels.forEach((channel) => {
						const link = `${process.env.NEXT_PUBLIC_INDIA_METTAX_API}/h5/#/live/v2?deviceId=${selectedVehicleDeviceId}&channelId=${channel}&token=${token}`;
						channelsLinksList.push(link);
					});
					setChannelsVideoLinks(channelsLinksList);
				});
			} else {
				getToken().then((token) => {
					const channelsLinksList: string[] = [];
					channels.forEach((channel) => {
						const link = `${process.env.NEXT_PUBLIC_METTAX_API}/h5/#/live/v2?deviceId=${selectedVehicleDeviceId}&channelId=${channel}&token=${token}`;
						channelsLinksList.push(link);
					});
					setChannelsVideoLinks(channelsLinksList);
				});
			}
			setActiveChannelId([]);
		}
	}, [channels, selectedVehicleDeviceId]);

	return (
		<div
			className={`ml-2 absolute py-[22px] z-20 ${visibleDetailsStyling} min-w-[450px] w-[450px] bg-white h-[calc(100vh-60px)] transition-all duration-300`}
		>
			<div className='flex items-center justify-between px-5 mb-4'>
				<div className='flex gap-2 items-start flex-col'>
					<p className='text-primary-green font-semibold text-sm ml-1'>Video Overview</p>
					<div className='w-full'>
						<VehicleDetailsSelect selectedStyles={selectedStyles} type='' />
					</div>
				</div>
				<Tooltip title='Close' placement='right' mouseEnterDelay={1}>
					<div
						className='pr-1'
						onClick={() => {
							dispatch(setSelectedVehicleBySelectElement(initialSelectedVehicleState));
							setActiveChannelId([]);
							dispatch(setAllMarkers(markers.map((m) => ({ ...m, isVisible: true, isVisibility: true, visibility: true }))));
							dispatch(setVehicleDetailsStatus({ type: 'vehicle' }));
						}}
					>
						<CloseOutlined className='cursor-pointer' />
					</div>
				</Tooltip>
			</div>

			<div className='space-y-2 px-6 mt-4 flex-col items-center'>
				<Tabs
					defaultActiveKey=''
					items={[
						{
							label: 'Live Stream',
							key: 'live_stream',
							children: (
								<div className='overflow-y-scroll h-[calc(100vh-240px)] space-y-2'>
									{channels.map((channel, index) => (
										<div key={channel} className='aspect-video relative'>
											{activeChannelId.includes(channel) ? (
												<iframe src={channelsVideoLinks[index]} className='w-full h-full rounded-lg shadow-lg' allowFullScreen />
											) : (
												<div className='w-full h-full relative rounded-lg overflow-hidden'>
													<div className='absolute inset-0 bg-gray-200 blur-lg'>
														<Image src={BlurBg} alt='Placeholder' fill />
													</div>
													<button
														onClick={() => {
															setActiveChannelId((prev) => [...prev, channel]);
														}}
														className='absolute inset-0 flex items-center justify-center hover:bg-black/10 transition-colors'
													>
														<PlayCircleOutlined className='text-white text-4xl opacity-80 hover:opacity-100 transition-opacity' />
													</button>
												</div>
											)}
										</div>
									))}
								</div>
							),
						},
						{
							label: 'Video Alarms',
							key: 'video_alarms',
							children: (
								<>
									<div className='mb-4'>
										<CustomRangePickerReuse customDateRange={customDateRange} setCustomDateRange={setCustomDateRange} />
									</div>
									<div className='overflow-y-scroll h-[calc(100vh-340px)] space-y-2'>
										{alarms.current.length === 0 && ((Number(userId) === 5360 && !isIndiaFetchingAlarms) || !isFetchingAlarms) ? (
											<p>No alarms found.</p>
										) : (
											alarms.current.map((alarm) => (
												<div key={alarm.id} className='bg-white p-4 rounded shadow'>
													<div>
														<p>
															<strong>Type:</strong> {getAlarmName(alarm.alarmType as VideoAlarmType)}
														</p>
														<p>
															<strong>Time:</strong> {alarm.alarmTs}
														</p>
													</div>
													<div className='w-full flex justify-end'>
														<Button type='text' onClick={() => setSelectedAlarm(alarm)}>
															View Details <ArrowRightOutlined />
														</Button>
													</div>
												</div>
											))
										)}

										{((Number(userId) === 5360 && isIndiaFetchingAlarms) || isFetchingAlarms) && <p>Loading more alarms...</p>}
										<div ref={ref} />
									</div>
								</>
							),
						},
					]}
				/>
			</div>

			<Modal
				title={
					selectedAlarm ? (
						<div className='flex justify-between items-center mt-2'>
							<div>
								<p className='text-xs'>Alert Details</p>
								<p className='text-lg font-semibold'>{getAlarmName(selectedAlarm.alarmType as AlarmType)}</p>
							</div>
							<div>
								<p className='text-lg font-semibold'>{selectedAlarm.deviceName}</p>
							</div>
						</div>
					) : (
						'Alert Details'
					)
				}
				style={{ top: 30, position: 'relative' }}
				width={'60%'}
				open={!!selectedAlarm}
				onCancel={() => setSelectedAlarm(null)}
				footer={null}
			>
				{selectedAlarm ? (
					<>
						<div className='flex gap-5'>
							<p>
								Alarm Start Time: <span className='font-medium'>{selectedAlarm.alarmTs}</span>
							</p>
							<hr />
							<p>
								Alarm End Time: <span className='font-medium'>{selectedAlarm.alarmTsEnd}</span>
							</p>
						</div>

						<VideoAlertPlayback selectedAlarm={selectedAlarm} />
					</>
				) : null}
			</Modal>
		</div>
	);
};

export default VideoOverview;
