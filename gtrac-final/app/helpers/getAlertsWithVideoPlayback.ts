import { AlarmType } from '../_globalRedux/services/types/post/videoAlerts';

// "alarmName": "Smoking"
export const getAlertsWithVideoPlayback = ({ alarmType }: { alarmType: AlarmType }) => {
	let isAlertsWithVideoPlayback = false;
	if (
		alarmType === 'fatigueWarn' ||
		alarmType === 'forwardCollisionWarning' ||
		alarmType === 'handheldPhoneCall' ||
		alarmType === 'longTimeWithoutLookingAhead' ||
		alarmType === 'pedestrianBang'
	) {
		isAlertsWithVideoPlayback = true;
	}
	return isAlertsWithVideoPlayback;
};
