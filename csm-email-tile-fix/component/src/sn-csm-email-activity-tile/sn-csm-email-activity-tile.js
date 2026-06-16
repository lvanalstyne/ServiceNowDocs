import { createCustomElement } from '@servicenow/ui-core';
import { EmailTile } from '@servicenow/now-activity-stream-common';
import { getView as view, getCalculatedInitialState } from './TileUtil';
import styles from './_tilestyles.scss';

// NOTE: This tag MUST be globally unique and MUST NOT equal the stock
// 'sn-csm-email-activity-tile' (that tag is owned by the read-only
// sn-csm-custom-activity-tile scope). Set it to match the tag the ServiceNow
// CLI generated for this component in your scope, e.g. 'x-pcg-csm-email-activity-tile'.
// getComponentName() returns this value and TileUtil's expandAndFetch compares
// against it to trigger the email-reply fetch, so keep it consistent everywhere.
export const CustomEmail = 'x-pcg-csm-email-activity-tile';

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
