import { createCustomElement } from '@servicenow/ui-core';
import { EmailTile } from '@servicenow/now-activity-stream-common';
import { getView as view, getCalculatedInitialState } from './TileUtil';
import styles from './_tilestyles.scss';

export const CustomEmail = 'sn-csm-email-activity-tile';

export class CustomEmailTile extends EmailTile {
	getCalculatedInitialState(host, properties) {
		return getCalculatedInitialState(host, properties);
	}
	getComponentName() {
		return CustomEmail;
	}

	getStyles() {
		return `${super.getStyles()} ${styles}`;
	}

	getSummary(state) {
		const {
			properties: { subject = '' }
		} = state;

		return subject;
	}

	getView(state, coeffects) {
		return view(state, coeffects, this);
	}
}

const customEmailTile = new CustomEmailTile();
createCustomElement(CustomEmail, customEmailTile.getCustomElementParts());
