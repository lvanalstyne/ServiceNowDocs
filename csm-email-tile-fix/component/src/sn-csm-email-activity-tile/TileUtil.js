import {
	TILE_COLLAPSED_ACTION,
	TILE_EXPANDED_ACTION,
	forceExpandedPayload
} from '@servicenow/now-activity-stream-common/src/components/tiles/ExpandCollapseBehavior';
import { track } from '@servicenow/now-activity-stream-common/src/shared/UXMetrics.js';
import { AUTHOR_LABEL as authorLabel } from '@servicenow/now-activity-stream-common/src/translations';
import { NewActivityMarker } from '@servicenow/now-activity-stream-common';
import { TOOLTIP_ADD_TARGET, TOOLTIP_REMOVE_TARGET } from '@servicenow/behavior-tooltip';
import { getTileInitialState } from '@servicenow/now-activity-stream-common/src/components/tiles/tilePropsKeeper';
import {
	EXTERNAL,
	WORK_NOTE_HEADER_SUMMARY,
	COMMENT_HEADER_SUMMARY,
	SENT_EMAIL_HEADER_SUMMARY,
	RECEIVED_EMAIL_HEADER_SUMMARY,
	ATTACHMENT_HEADER_SUMMARY,
	REMOVED,
	FROM,
	ADDED,
	TO,
	TABLE,
	EMAIL_SENT_TITLE,
	ADDITIONAL_COMMENTS_TITLE,
	WORK_NOTES_TITLE,
	EMAIL_RECEIVED_TITLE
} from '../translate';
import { CustomEmail } from './sn-csm-email-activity-tile';
import { Fragment } from '@servicenow/ui-renderer-snabbdom';

const JOURNAL_TILE = 'journal-tile';
const TRACKING_EVENT_NAME = 'Activity stream tiles activity';
const EMAIL_TILE = 'email-tile';
const JOURNAL_TABLE = 'sys_journal_field';
const EMAIL_TABLE = 'sys_email';
const TILE_BACKGROUND_COLOR_VARIANT = 'ws_activity_tile_color_variant';

const NOT_AI = 'NONE';

var isInitialLoadComplete = false;

const expandAndFetch = (dispatch, eventSysId, tileObj, coeffects, eventTitle) => {
	dispatch(TILE_EXPANDED_ACTION);
	if (tileObj.getComponentName() === CustomEmail) {
		dispatch(
			'NOW_ACTIVITY_STREAM_CONNECTED#EMAIL_REPLY_REQUESTED',
			{ emailSysIds: [eventSysId], sortDesc: true, useSizeLimit: false },
			{ eventSysId }
		);
	}
	track(
		TRACKING_EVENT_NAME,
		{ postType: eventTitle, sysId: eventSysId, category: 'Context gathering', operationName: 'Tile expand' },
		coeffects
	);
};

const tileCollapse = (dispatch, eventSysId, tileObj, coeffects, eventTitle) => {
	dispatch(TILE_COLLAPSED_ACTION);
	track(
		TRACKING_EVENT_NAME,
		{ postType: eventTitle, sysId: eventSysId, category: 'Context gathering', operationName: 'Tile collapse' },
		coeffects
	);
};

export const addTooltipTarget = (dispatch, elm) => {
	dispatch(TOOLTIP_ADD_TARGET, { target: elm });
};

export const removeTooltipTarget = (dispatch, elm) => {
	dispatch(TOOLTIP_REMOVE_TARGET, { target: elm });
};

const renderTime = (activated, dispatch, timeText, alternateTime) => {
	//added null check before calling toString
	const tooltipContent = alternateTime ? alternateTime.toString() : '';
	const displayTime = timeText ? timeText.toString() : '';
	return activated ? (
		<time
			data-tooltip={tooltipContent}
			hook-insert={({ elm }) => {
				addTooltipTarget(dispatch, elm);
			}}
			hook-destroy={({ elm }) => {
				removeTooltipTarget(dispatch, elm);
			}}
		>
			{displayTime}
		</time>
	) : (
		<span>{displayTime}</span>
	);
};

export function getCalculatedInitialState(host, properties) {
	const {
		supplemental = {},
		expanded = false,
		expandedTimestamp = 0,
		hasSearchMatch = false,
		activityStream,
		activityStream: { searchTimestamp },
		eventTable,
		eventSysId
	} = properties;
	const initState = getTileInitialState({ properties });
	const { expandedTimestamp: expandedTimestampFromState = 0 } = initState;
	const updatedExpandedTimeStamp = Math.max(expandedTimestamp, expandedTimestampFromState);
	var expandIfFirstCommunicationTile = false;
	if (eventTable === JOURNAL_TABLE || eventTable === EMAIL_TABLE) {
		expandIfFirstCommunicationTile = checkFirstCommunicationTile(activityStream, eventSysId);
		if ((expanded || hasSearchMatch || expandIfFirstCommunicationTile) && eventTable === EMAIL_TABLE) {
			if (isInitialLoadComplete) {
				isInitialLoadComplete = false;
			}
		}
	}

	const forceExpandUpdate = updatedExpandedTimeStamp <= searchTimestamp ? forceExpandedPayload(hasSearchMatch) : {};
	return {
		expanded: expanded || hasSearchMatch || expandIfFirstCommunicationTile,
		supplemental,
		...initState,
		expandedTimestamp: updatedExpandedTimeStamp,
		...forceExpandUpdate
	};
}

function checkFirstCommunicationTile(activityStream, eventSysId) {
	const { events } = activityStream;
	var eventId = -1;
	for (var i = 0; i < events.length; i++) {
		if (events[i].tile === JOURNAL_TILE || events[i].tile === EMAIL_TILE) {
			eventId = events[i].eventSysId;
			break;
		}
	}

	if (eventSysId === eventId) {
		return true;
	}
	return false;
}
function getMetaTagAndTimeJsx(tag, showTimeAgo, activated, dispatch, formattedAltTime, displayTime, attachmentCount) {
	return (
		<div className="time-container time-container-inline">
			<div className="highlight-value highlight-value-local">
				{tag && tag !== EXTERNAL && (
					<div aria-label={tag} className="tag-value tag-value-local tag-value-local-margin">
						{tag}
					</div>
				)}
				{attachmentCount > 0 ? (
					<div className="meta attachment-icon-container">
						<span>{attachmentCount}</span>
						<now-icon
							class="now-accordion-item-button-icon"
							variant="tertiary"
							icon="paperclip-outline"
							dir="ltr"
							bare={true}
							size="sm"
							hidePadding={true}
						></now-icon>
					</div>
				) : (
					''
				)}
			</div>
			{showTimeAgo && (
				<span aria-label={formattedAltTime} className="meta time-ago">
					{renderTime(activated, dispatch, formattedAltTime, displayTime)}
				</span>
			)}
		</div>
	);
}
function renderCollapsedMeta(tag, showTimeAgo, activated, dispatch, formattedAltTime, displayTime, attachmentCount) {
	return (
		<div className="time-container">
			<div className="highlight-value highlight-value-local">
				{tag && tag !== EXTERNAL && (
					<div aria-label={tag} className="tag-value tag-value-local">
						{tag}
					</div>
				)}
			</div>
			{tag && tag !== EXTERNAL && <span className={'meta-after'}>{<span> . </span>}</span>}
			{attachmentCount > 0 ? (
				<div className="meta attachment-icon-container">
					<span>{attachmentCount}</span>
					<now-icon
						class="now-accordion-item-button-icon"
						variant="tertiary"
						icon="paperclip-outline"
						dir="ltr"
						bare={true}
						size="sm"
						hidePadding={true}
					></now-icon>
				</div>
			) : (
				''
			)}
			{attachmentCount > 0 && <span className={'meta-after'}>{<span> . </span>}</span>}
			{showTimeAgo && (
				<span aria-label={formattedAltTime} className="meta time-ago">
					{renderTime(activated, dispatch, formattedAltTime, displayTime)}
				</span>
			)}
		</div>
	);
}

function renderExpandedMetaMedium(
	tag,
	showTimeAgo,
	subtitleArea,
	activated,
	dispatch,
	formattedAltTime,
	displayTime,
	attachmentCount
) {
	return (
		<div className="time-container">
			<div className="highlight-value highlight-value-local">
				{tag && tag !== EXTERNAL && (
					<div aria-label={tag} className="tag-value tag-value-local">
						{tag}
					</div>
				)}
			</div>
			{tag && tag !== EXTERNAL && <span className={'meta-after'}>{<span> . </span>}</span>}
			{<span className={'meta'}>{<span>{subtitleArea}</span>}</span>}
			{<span className={'meta-after'}>{<span> . </span>}</span>}
			{attachmentCount > 0 ? (
				<div className="meta attachment-icon-container">
					<span>{attachmentCount}</span>
					<now-icon
						class="now-accordion-item-button-icon"
						variant="tertiary"
						icon="paperclip-outline"
						dir="ltr"
						bare={true}
						size="sm"
						hidePadding={true}
					></now-icon>
				</div>
			) : (
				''
			)}
			{attachmentCount > 0 && <span className={'meta-after'}>{<span> . </span>}</span>}
			{showTimeAgo && (
				<span className={'meta time-ago'}>
					<span>{renderTime(activated, dispatch, formattedAltTime, displayTime)}</span>
				</span>
			)}
			{<span className={'meta-after'}>{<span> . </span>}</span>}
			{showTimeAgo && (
				<span className={'meta'}>
					<span>{renderTime(activated, dispatch, displayTime, formattedAltTime)}</span>
				</span>
			)}
		</div>
	);
}

function renderExpandedMetaSmall(tag, subtitleArea, attachmentCount) {
	return (
		<div className="time-container">
			<div className="highlight-value highlight-value-local">
				{tag && tag !== EXTERNAL && (
					<div aria-label={tag} className="tag-value tag-value-local">
						{tag}
					</div>
				)}
			</div>
			{tag && tag !== EXTERNAL && <span className={'meta-after'}>{<span> . </span>}</span>}
			{<span className={'meta'}>{<span>{subtitleArea}</span>}</span>}
			{attachmentCount > 0 && <span className={'meta-after'}>{<span> . </span>}</span>}
			{attachmentCount > 0 ? (
				<div className="meta attachment-icon-container">
					<span>{attachmentCount}</span>
					<now-icon
						class="now-accordion-item-button-icon"
						variant="tertiary"
						icon="paperclip-outline"
						dir="ltr"
						bare={true}
						size="sm"
						hidePadding={true}
					></now-icon>
				</div>
			) : (
				''
			)}
		</div>
	);
}

// We are creating a new getFieldDictionaryAttribute method because the existing method in now-activity-stream-common/JournalTile cannot be overridden.
// By default, we are seeing a yellow background color for worknotes, which we do not want to display.
// We only want to show background colors for tiles when the property value ws_activity_tile_color_variant is set in the dictionary.
// Documentation can be found here: https://www.servicenow.com/docs/bundle/yokohama-platform-user-interface/page/administer/configurable-workspace/task/config-journal-field-icons-and-colors.html
// DEFECT - DEF0689098

export const getFieldDictionaryAttribute = (state, attrName) => {
	if (!state.properties.activityStream.fields) {
		return '';
	}
	const fieldInfo = state.properties.activityStream.fields.get(state.properties.subtype);
	if (fieldInfo && fieldInfo.dictionaryAttributes.has(attrName)) {
		return fieldInfo.dictionaryAttributes.get(attrName);
	}
	return '';
};

function getHeaderSummary(state) {
	const { targetTable, targetName, fieldLabel, targetLabel, operation, eventTable, eventTitle } = state.properties;

	let headerSummary = ' ';

	if (eventTable === 'sys_journal_field') {
		if (eventTitle === WORK_NOTES_TITLE) {
			headerSummary += WORK_NOTE_HEADER_SUMMARY;
		} else if (eventTitle === ADDITIONAL_COMMENTS_TITLE) {
			headerSummary += COMMENT_HEADER_SUMMARY;
		}
	} else if (eventTable === 'sys_email') {
		if (eventTitle === EMAIL_SENT_TITLE) {
			headerSummary += SENT_EMAIL_HEADER_SUMMARY;
		} else if (eventTitle === EMAIL_RECEIVED_TITLE) {
			// FIX (PRB2003105 / KB3025082): an inbound email (EMAIL_RECEIVED_TITLE,
			// "Email received") is one the named party SENT to us. The stock code
			// summarised it as "<name> received an email", implying they received it.
			// Use the "sent an email" summary so the collapsed tile reads
			// "<name> sent an email". The expanded title EMAIL_RECEIVED_TITLE is
			// intentionally left unchanged.
			headerSummary += SENT_EMAIL_HEADER_SUMMARY;
		}
	} else if (eventTable === 'sys_attachment') {
		headerSummary += ATTACHMENT_HEADER_SUMMARY;
	} else if (eventTable === 'sys_audit_relation') {
		if (operation == 'target_deleted') {
			headerSummary += ` ${REMOVED} ${targetLabel} ${targetName} ${FROM} ${targetTable} ${TABLE}`;
		} else if (operation == 'added') {
			headerSummary += ` ${ADDED} ${fieldLabel} ${TO} ${targetLabel} ${targetName} `;
		} else if (operation == 'removed') {
			headerSummary += ` ${REMOVED} ${fieldLabel} ${FROM} ${targetLabel} ${targetName}`;
		}
	}

	return headerSummary;
}

export const getView = (state, coeffects, tileObj, tag = '') => {
	const { dispatch } = coeffects;
	const { expanded, properties } = state;
	const {
		activated,
		activityStream = {},
		author,
		eventTitle,
		timeAgo,
		showTags,
		showTimeAgo,
		content,
		eventSysId,
		showNewActivityMarker,
		eventTable,
		subject,
		userSysId = ''
	} = properties;
	const { displayIndex, userReferences = {} } = activityStream;
	const { time, words, alternate, timestamp } = timeAgo;
	//changes to consider different variables for different time format pref selected
	const formattedAltTime = words ? words.toString() : alternate ? alternate.toString() : '';
	const displayTime = timestamp ? timestamp : time;
	const headerActionsList = tileObj.renderActionsList(state, activated);
	const subtitleArea = tileObj.renderSubtitleArea(state);
	let summary = tileObj.getSummary(state);
	let headerSummary = getHeaderSummary(state);
	const icon = tileObj.getIconArea(state, activated);
	const backgroundColorVariantClassName = `color-variant-${
		getFieldDictionaryAttribute(state, TILE_BACKGROUND_COLOR_VARIANT) || 'neutral'
	}`;
	const infodensity = state.behaviors?.theme?.infodensity || 'default';
	const densityClass = infodensity == 'default' ? '' : `${infodensity}`;
	const sortDirection = state?.properties?.activityStream?.sortDirection ?? -1;

	// AI Sparkle Icon
	const userAIValue = userReferences.sysId?.get(userSysId)?.ai || NOT_AI;
	const isUserAI = userAIValue && userAIValue !== NOT_AI;
	const aiIcon = <now-icon className="title-ai-icon" icon="ai-sparkle-outline" size="md" />;

	if (!isInitialLoadComplete) {
		if (expanded && tileObj.getComponentName() === CustomEmail) {
			expandAndFetch(dispatch, eventSysId, tileObj, coeffects, eventTitle);
			isInitialLoadComplete = true;
		}
	}

	const matches = content && content.match(/<img[^>]*>/gi);
	const attachmentCount =
		eventTable == 'sys_attachment' && properties?.fileName
			? 1
			: eventTable == 'sys_email' && properties?.attachments?.length > 0
			? properties?.attachments?.length
			: matches
			? matches.length
			: 0;

	// DEF0710223 - as part of this defect, headersummary is shown without any format in collapsed state, format is shown in expanded mode.
	let tileSummary =
		content &&
		content
			.replace(/<br\s*\/?>/gi, ' ')
			.replace(/&nbsp;/g, ' ')
			.replace(/<[^>]+>/g, '')
			.replace(/(\r\n|\n|\r)/gm, ' ')
			.replace(/\s+/g, ' ')
			.trim();

	let hasSummary = false;
	if (
		(eventTable === 'sys_email' && subject) ||
		eventTable === 'sys_audit_relation' ||
		(eventTable !== 'sys_email' && eventTable !== 'sys_audit_relation' && tileSummary)
	) {
		hasSummary = true;
	}

	if (!tileSummary) {
		//parsing from summary
		let summaryDetails = '';
		if (summary && summary.length > 0 && summary[0].children) {
			for (let index = 0; index < summary[0].children.length; index++) {
				summaryDetails += summary[0].children[index].text !== '-' ? summary[0].children[index].text : 'empty';
			}
		}
		tileSummary = summaryDetails;
		if (!tileSummary && typeof summary === 'string') {
			tileSummary = summary;
		}
	}

	if (eventTable == 'sys_audit') {
		headerSummary = summary;
		summary = '';
	}

	return (
		<section hidden={!activated}>
			{showNewActivityMarker && <NewActivityMarker sortDirection={sortDirection} />}
			<div
				className={`sn-as-card sn-as-card-width ${expanded ? `${backgroundColorVariantClassName}` : ''}`}
				hidden={!activated}
			>
				<article
					className={`sn-as-card sn-as-card-${backgroundColorVariantClassName} sn-as-card-local ${
						expanded ? `${backgroundColorVariantClassName}` : 'sn-as-card-collapsed'
					}`}
					on-keydown={(event) => {
						const { srcElement } = event;
						if (
							(event.keyCode === 13 || event.keyCode === 32) &&
							srcElement.classList.contains('sn-as-card-local')
						) {
							expanded
								? tileCollapse(dispatch, eventSysId, tileObj, coeffects, eventTitle)
								: expandAndFetch(dispatch, eventSysId, tileObj, coeffects, eventTitle);
						}
					}}
					aria-label={`Tile ${displayIndex + 1} ${eventTitle} from ${author} ${tileSummary}`}
					role="button"
					aria-controls="tile-body"
					aria-expanded={expanded ? 'true' : 'false'}
					tabindex="0"
				>
					<div className="tile-icon">{icon} </div>

					<header
						className={`sn-as-card-header sn-as-card-header-local ${
							expanded ? `${backgroundColorVariantClassName}` : ''
						}`}
						on-click={() => {
							expanded
								? tileCollapse(dispatch, eventSysId, tileObj, coeffects, eventTitle)
								: expandAndFetch(dispatch, eventSysId, tileObj, coeffects, eventTitle);
						}}
					>
						<div className={'sn-as-card-header-wrap sn-as-card-header-wrap-local'}>
							<div className="sn-as-card-header-top sn-as-card-header-top-local">
								<div
									className="card-info card-info-local"
									id="card-title"
									aria-label={authorLabel(author)}
								>
									<span className="title-text title-text-local">
										{(() => {
											const isRTL = document.dir === 'rtl';
											const authorAndIcon = isRTL ? (
												<bdi>
													{author}
													{isUserAI && aiIcon}
												</bdi>
											) : (
												<Fragment>
													{isUserAI && aiIcon}
													{author}
												</Fragment>
											);

											if (expanded) {
												return authorAndIcon;
											}

											const summaryContent = (
												<span className="sn-as-card-header-content">
													{hasSummary ? ' - ' : ' '}
													{isRTL ? <bdi>{summary}</bdi> : summary}
												</span>
											);

											const content = (
												<Fragment>
													{authorAndIcon}
													{headerSummary}
													{summaryContent}
												</Fragment>
											);

											return isRTL ? <span dir="rtl">{content}</span> : <span>{content}</span>;
										})()}
									</span>
								</div>
							</div>
							<div className="meta-inline-container-local">
								{getMetaTagAndTimeJsx(
									tag,
									showTimeAgo,
									activated,
									dispatch,
									formattedAltTime,
									displayTime,
									attachmentCount
								)}
							</div>
							<div className="collapse-trigger collapse-trigger-local">
								<div
									className="header-list"
									on-click={(event) => {
										event.stopPropagation();
									}}
								>
									{headerActionsList}
								</div>
								<div className="collapse-trigger-icon">
									<now-icon
										class="now-accordion-item-button-icon"
										variant="tertiary"
										icon={!expanded ? 'chevron-down-fill' : 'chevron-up-fill'}
										dir="ltr"
										bare={true}
										size="md"
										hidePadding={true}
									></now-icon>
								</div>
							</div>
						</div>
					</header>
				</article>

				<div
					className={`meta-timestamp-container sn-as-card-${backgroundColorVariantClassName} ${
						expanded ? '' : 'meta-timestamp-container-collapsed'
					}`}
				>
					{expanded ? (
						<div>
							<div className="meta-summary-expanded-medium">
								{renderExpandedMetaMedium(
									tag,
									showTimeAgo,
									subtitleArea,
									activated,
									dispatch,
									formattedAltTime,
									displayTime,
									attachmentCount
								)}
							</div>
							<div className="meta-summary-expanded-small">
								{renderExpandedMetaSmall(tag, subtitleArea, attachmentCount)}
							</div>
						</div>
					) : (
						<div className="meta-summary-collapsed">
							{renderCollapsedMeta(
								tag,
								showTimeAgo,
								activated,
								dispatch,
								formattedAltTime,
								displayTime,
								attachmentCount
							)}
						</div>
					)}
				</div>

				{expanded ? (
					<body
						className={`sn-as-card-bottom-wrap ${densityClass} ${backgroundColorVariantClassName} sn-as-card-${backgroundColorVariantClassName}`}
						id="tile-body"
						aria-hidden={expanded ? 'false' : 'true'}
					>
						<div className="sn-as-card">
							<div className="sn-as-card-bottom-view">
								<div className="metadata-summary-compact">
									{showTimeAgo && (
										<span className={'meta'}>
											<span>
												{renderTime(activated, dispatch, formattedAltTime, displayTime)}
											</span>
										</span>
									)}
									{<span className={'meta-after'}>{<span> . </span>}</span>}
									{showTimeAgo && (
										<span className={'meta'}>
											<span>
												{renderTime(activated, dispatch, displayTime, formattedAltTime)}
											</span>
										</span>
									)}
								</div>

								<div className="metadata-summary-large">
									{<span className={'meta'}>{<span>{subtitleArea}</span>}</span>}
									{<span className={'meta-after'}>{<span> . </span>}</span>}
									{showTimeAgo && (
										<span className={'meta'}>
											<span>
												{renderTime(activated, dispatch, displayTime, formattedAltTime)}
											</span>
										</span>
									)}
								</div>
							</div>
							{showTags && tileObj.renderTags(state)}
							<section className={'sn-as-card-body-wrap'}>
								{tileObj.getJSX(state, coeffects, activated)}
							</section>
						</div>
					</body>
				) : null}
			</div>
		</section>
	);
};
