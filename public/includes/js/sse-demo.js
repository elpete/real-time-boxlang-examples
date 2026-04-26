( () => {
	const root = document.querySelector( "[data-sse-demo]" );

	if ( !root || !window.EventSource ) {
		return;
	}

	const endpoint = root.dataset.endpoint;
	const jobIdInput = root.querySelector( "[data-sse-job-id]" );
	const stepsInput = root.querySelector( "[data-sse-steps]" );
	const delayMsInput = root.querySelector( "[data-sse-delay-ms]" );
	const reconnectDemoInput = root.querySelector( "[data-sse-reconnect-demo]" );
	const startButton = root.querySelector( "[data-sse-start]" );
	const stopButton = root.querySelector( "[data-sse-stop]" );
	const resetButton = root.querySelector( "[data-sse-reset]" );
	const statusTarget = root.querySelector( "[data-sse-status]" );
	const percentTarget = root.querySelector( "[data-sse-percent]" );
	const connectionsTarget = root.querySelector( "[data-sse-connections]" );
	const progressFill = root.querySelector( "[data-sse-progress-fill]" );
	const eventsTarget = root.querySelector( "[data-sse-events]" );
	const warningsTarget = root.querySelector( "[data-sse-warnings]" );
	const completionTarget = root.querySelector( "[data-sse-completion]" );

	let source = null;
	let connectionCount = 0;
	let completed = false;
	let reconnectDemo = false;
	const latestEvents = [];

	function readNumber( input, fallback ){
		const value = Number.parseInt( input.value, 10 );
		const min = Number.parseInt( input.min, 10 );
		const max = Number.parseInt( input.max, 10 );

		if ( Number.isNaN( value ) ) {
			return fallback;
		}

		return Math.min( max, Math.max( min, value ) );
	}

	function cleanJobId(){
		return ( jobIdInput.value || "demo-import" ).trim().replace( /[^a-zA-Z0-9_-]/g, "-" ) || "demo-import";
	}

	function setRunning( isRunning ){
		startButton.disabled = isRunning;
		stopButton.disabled = !isRunning;
		jobIdInput.disabled = isRunning;
		stepsInput.disabled = isRunning;
		delayMsInput.disabled = isRunning;
		reconnectDemoInput.disabled = isRunning;
	}

	function setStatus( status ){
		statusTarget.textContent = status;
	}

	function setProgress( percent ){
		const safePercent = Math.max( 0, Math.min( 100, Number( percent ) || 0 ) );

		percentTarget.textContent = `${ safePercent }%`;
		progressFill.style.width = `${ safePercent }%`;
	}

	function resetDisplay(){
		connectionCount = 0;
		completed = false;
		latestEvents.length = 0;
		connectionsTarget.textContent = "0";
		eventsTarget.replaceChildren();
		warningsTarget.replaceChildren();
		completionTarget.textContent = "Waiting for a job run.";
		setProgress( 0 );
		setStatus( "Ready" );
	}

	function stop( status = "Stopped" ){
		if ( source ) {
			source.close();
			source = null;
		}

		setStatus( status );
		setRunning( false );
	}

	function reset(){
		stop( "Ready" );
		resetDisplay();
	}

	function buildURL(){
		const jobId = cleanJobId();
		const url = new URL( endpoint.replace( "/demo-import/", `/${ jobId }/` ), window.location.href );

		url.searchParams.set( "steps", readNumber( stepsInput, 8 ) );
		url.searchParams.set( "delayMs", readNumber( delayMsInput, 500 ) );

		return url;
	}

	function parseEvent( event ){
		try {
			return JSON.parse( event.data );
		} catch ( error ) {
			return {
				message : event.data,
				status : "unparsed"
			};
		}
	}

	function addEventLog( eventName, eventId, data ){
		latestEvents.unshift( {
			data,
			eventId,
			eventName,
			time : new Date().toLocaleTimeString()
		} );
		latestEvents.splice( 10 );
		renderEvents();
	}

	function renderEvents(){
		eventsTarget.replaceChildren(
			...latestEvents.map( ( entry ) => {
				const item = document.createElement( "li" );
				const title = document.createElement( "strong" );
				const meta = document.createElement( "span" );
				const detail = document.createElement( "small" );

				title.textContent = `${ entry.eventName }${ entry.eventId ? ` #${ entry.eventId }` : "" }`;
				meta.textContent = entry.data.message || entry.data.status || "Event received";
				detail.textContent = `${ entry.time } · ${ entry.data.percent ?? 0 }% · ${ entry.data.jobId || cleanJobId() }`;

				item.append( title, meta, detail );

				return item;
			} )
		);
	}

	function addWarning( data ){
		const item = document.createElement( "li" );

		item.textContent = data.message || "Warning received";
		warningsTarget.prepend( item );
	}

	function handleNamedEvent( eventName, event ){
		const data = parseEvent( event );

		addEventLog( eventName, event.lastEventId, data );
		setProgress( data.percent );
		setStatus( data.status || eventName );

		if ( eventName === "warning" ) {
			addWarning( data );
		}

		if ( eventName === "complete" ) {
			completed = true;
			completionTarget.textContent = `${ data.message || "Complete" } ${ data.processedRows ? `${ data.processedRows.toLocaleString() } rows processed.` : "" }`;
			setStatus( "Complete" );

			if ( !reconnectDemo ) {
				stop( "Complete" );
			}
		}
	}

	function start(){
		reset();

		reconnectDemo = reconnectDemoInput.checked;
		source = new EventSource( buildURL() );
		setRunning( true );
		setStatus( "Connecting" );

		source.addEventListener( "open", () => {
			connectionCount++;
			connectionsTarget.textContent = connectionCount.toLocaleString();

			if ( connectionCount > 1 ) {
				completed = false;
				completionTarget.textContent = "Browser reconnected and started another job stream.";
				addEventLog( "reconnected", "", {
					jobId : cleanJobId(),
					message : "EventSource reopened after the previous stream closed.",
					percent : Number.parseInt( percentTarget.textContent, 10 ) || 0
				} );
			}

			setStatus( "Connected" );
		} );

		[ "started", "progress", "warning", "complete" ].forEach( ( eventName ) => {
			source.addEventListener( eventName, ( event ) => handleNamedEvent( eventName, event ) );
		} );

		source.addEventListener( "error", () => {
			if ( !source ) {
				return;
			}

			if ( reconnectDemo || !completed ) {
				setStatus( "Reconnecting" );
			}
		} );
	}

	startButton.addEventListener( "click", start );
	stopButton.addEventListener( "click", () => stop() );
	resetButton.addEventListener( "click", reset );
} )();
