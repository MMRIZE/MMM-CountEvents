Module.register('MMM-CountEvents', {
	defaults: {
		refresh: 1000 * 60,
		title: 'nonamed',
		targetTime: '2025-01-01',
		locale: null,
		unit: 'auto',
		repeat: false,
		ignoreBefore: false,
		ignoreAfter: false,
		className: 'default',
		output: '<dl><dt class="title"></dt><dd class="output"></dd></dl>',
		numericAlways: false,
		reverse: false,
		numberOnly: false,
		numberSign: false,
		manipulate: null,
		useQuarter: false,
		onPassed: null,
		onUpdated: null,
		orderByTimeLeft: null, // 'asc', 'desc', or null for default list order
		events: [],
	},

	getStyles() {
		return ['MMM-CountEvents.css'];
	},

	start() {
		this.config.identifier ??= `CE_${this.identifier}`;
		this.config.locale ??= config?.locale ?? 'en';
	},

	getTargetTime(event, now = Date.now()) {
		const t = new Date(event.targetTime);
		if (Number.isNaN(t.valueOf())) {return null;}

		const n = new Date(now);
		const tMonth = t.getMonth();
		const tDate = t.getDate();
		const tHour = t.getHours();
		const tMinute = t.getMinutes();
		const tSecond = t.getSeconds();
		const tMilisecond = t.getMilliseconds();
		const nYear = n.getFullYear();
		const nMonth = n.getMonth();
		const nDate = n.getDate();
		const nHour = n.getHours();

		let nextT = new Date(t);
		switch (event.repeat) {
			case 'yearly': {
				nextT = new Date(
					nYear,
					tMonth,
					tDate,
					tHour,
					tMinute,
					tSecond,
					tMilisecond,
				);
				if (nextT.valueOf() < n.valueOf()) {nextT.setFullYear(nYear + 1);}
				break;
			}

			case 'monthly': {
				nextT = new Date(
					nYear,
					nMonth,
					tDate,
					tHour,
					tMinute,
					tSecond,
					tMilisecond,
				);
				if (nextT.valueOf() < n.valueOf()) {nextT.setMonth(nMonth + 1);}
				if (nextT.getDate() !== tDate) {nextT.setDate(0);}
				break;
			}

			case 'weekly': {
				nextT = new Date(
					nYear,
					nMonth,
					nDate,
					tHour,
					tMinute,
					tSecond,
					tMilisecond,
				);
				const dayDiff = t.getDay() - nextT.getDay();
				if (dayDiff === 0 && n.valueOf() > nextT.valueOf()) {nextT.setDate(nDate + 7);}

				if (dayDiff !== 0) {nextT.setDate(nDate + ((dayDiff + 7) % 7));}
				break;
			}

			case 'daily': {
				nextT = new Date(
					nYear,
					nMonth,
					nDate,
					tHour,
					tMinute,
					tSecond,
					tMilisecond,
				);
				if (nextT.valueOf() < n.valueOf()) {nextT.setDate(nDate + 1);}
				break;
			}

			case 'hourly': {
				nextT = new Date(
					nYear,
					nMonth,
					nDate,
					nHour,
					tMinute,
					tSecond,
					tMilisecond,
				);
				if (nextT.valueOf() < n.valueOf()) {nextT.setHours(nHour + 1);}
				break;
			}

			default: {
				break;
			}
		}

		return nextT;
	},

	sortEvents(events, now = Date.now()) {
		if (!['asc', 'desc'].includes(this.config.orderByTimeLeft)) {
			return [...events];
		}

		const direction = this.config.orderByTimeLeft === 'asc' ? 1 : -1;
		return events
			.map((event, index) => {
				const targetTime = this.getTargetTime(this.regularize(event), now);
				return {
					event,
					index,
					distance: targetTime === null ? null : Math.abs(targetTime.valueOf() - now),
				};
			})
			.toSorted((a, b) => {
				if (a.distance === null && b.distance === null) {return a.index - b.index;}
				if (a.distance === null) {return 1;}
				return b.distance === null ? -1 : (a.distance - b.distance) * direction || a.index - b.index;
			})
			.map(({event}) => event);
	},

	getDom() {
		const wrapper = document.createElement('ul');
		wrapper.classList.add('CE');
		wrapper.id = this.config.identifier;

		this.sortEvents(this.config.events).forEach(ev => {
			const event = this.regularize(ev);
			const mmt = this.mmTime(event);
			if (!mmt) {return;}

			const eventWrapper = document.createElement('li');
			if (event.className) {eventWrapper.classList.add(event.className);}
			eventWrapper.innerHTML = event.output;
			eventWrapper.querySelector('.title').innerHTML = event.title;
			eventWrapper.querySelector('.output').append(mmt);
			wrapper.append(eventWrapper);
		});
		return wrapper;
	},

	regularize(event) {
		const rest = {...this.config};
		delete rest.events;
		delete rest.identifier;
		return {...rest, ...event};
	},

	mmTime(event) {
		const now = Date.now();
		const targetTime = this.getTargetTime(event, now);
		if (
			(targetTime === null)
			|| (event.ignoreBefore && targetTime.valueOf() - Number(event.ignoreBefore) > now)
			|| (event.ignoreAfter && targetTime.valueOf() + Number(event.ignoreAfter) < now)
		) {
			return false;
		}

		const mmt = document.createElement('mm-time');
		mmt.relative = true;
		mmt.locale = event?.locale ?? this.config?.locale ?? config?.locale ?? 'en';
		mmt.time = targetTime;
		mmt.decouple = true;
		mmt.dataset.numeric = event.numericAlways ? 'always' : 'auto';
		if (event.unit) {mmt.relativeUnit = event.unit;}
		if (event.reverse) {mmt.relativeReverse = event.reverse;}
		if (event.refresh && event.refresh >= 1000) {mmt.refresh = event.refresh;}
		if (event.useQuarter) {mmt.relativeQuarter = true;}
		if (event.numberOnly) {mmt.classList.add('number-only');}
		if (event.numberSign) {mmt.classList.add('number-sign');}
		mmt.classList.add(
			targetTime.valueOf() < now
				? 'past'
				: (targetTime.valueOf() > now
					? 'future'
					: 'now'),
		);
		if (event.className) {mmt.classList.add(event.className);}
		mmt.onPassed = () => {
			let returnValue = null;
			if (typeof event?.onPassed === 'function') {
				returnValue = event.onPassed(event, mmt);
			}

			if (event.repeat) {
				mmt.time = this.getTargetTime(event);
				if (['asc', 'desc'].includes(this.config.orderByTimeLeft)) {
					this.updateDom(0);
				}
			}

			return returnValue;
		};

		mmt.onUpdated = () => {
			let returnValue = null;
			if (typeof event?.onUpdated === 'function') {
				returnValue = event.onUpdated(event, mmt);
			}

			return returnValue;
		};

		return typeof event?.manipulate === 'function' ? event.manipulate(mmt) : mmt;
	},
});
