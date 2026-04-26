( () => {
	const root = document.querySelector( "[data-stream-demo]" );

	if ( !root ) {
		return;
	}

	const endpoint = root.dataset.endpoint;
	const maxRowsInput = root.querySelector( "[data-stream-max-rows]" );
	const flushEveryInput = root.querySelector( "[data-stream-flush-every]" );
	const delayMsInput = root.querySelector( "[data-stream-delay-ms]" );
	const startButton = root.querySelector( "[data-stream-start]" );
	const stopButton = root.querySelector( "[data-stream-stop]" );
	const resetButton = root.querySelector( "[data-stream-reset]" );
	const countTarget = root.querySelector( "[data-stream-count]" );
	const elapsedTarget = root.querySelector( "[data-stream-elapsed]" );
	const statusTarget = root.querySelector( "[data-stream-status]" );
	const rowsTarget = root.querySelector( "[data-stream-rows]" );

	let controller = null;
	let startedAt = 0;
	let elapsedTimer = null;
	let rowsReceived = 0;
	const latestRows = [];

	function readNumber( input, fallback ){
		const value = Number.parseInt( input.value, 10 );
		const min = Number.parseInt( input.min, 10 );
		const max = Number.parseInt( input.max, 10 );

		if ( Number.isNaN( value ) ) {
			return fallback;
		}

		return Math.min( max, Math.max( min, value ) );
	}

	function setRunning( isRunning ){
		startButton.disabled = isRunning;
		stopButton.disabled = !isRunning;
		maxRowsInput.disabled = isRunning;
		flushEveryInput.disabled = isRunning;
		delayMsInput.disabled = isRunning;
	}

	function updateElapsed(){
		if ( !startedAt ) {
			elapsedTarget.textContent = "0.0s";
			return;
		}

		elapsedTarget.textContent = `${ ( ( performance.now() - startedAt ) / 1000 ).toFixed( 1 ) }s`;
	}

	function setStatus( message ){
		statusTarget.textContent = message;
	}

	function reset(){
		if ( controller ) {
			controller.abort();
			controller = null;
		}

		clearInterval( elapsedTimer );
		elapsedTimer = null;
		startedAt = 0;
		rowsReceived = 0;
		latestRows.length = 0;
		countTarget.textContent = "0";
		rowsTarget.replaceChildren();
		updateElapsed();
		setStatus( "Ready" );
		setRunning( false );
	}

	function buildURL(){
		const url = new URL( endpoint, window.location.href );
		url.searchParams.set( "maxRows", readNumber( maxRowsInput, 200 ) );
		url.searchParams.set( "flushEvery", readNumber( flushEveryInput, 20 ) );
		url.searchParams.set( "delayMs", readNumber( delayMsInput, 150 ) );

		return url;
	}

	function addRow( row ){
		rowsReceived++;
		countTarget.textContent = rowsReceived.toLocaleString();

		latestRows.unshift( row );
		latestRows.splice( 8 );
		renderRows();
	}

	function renderRows(){
		rowsTarget.replaceChildren(
			...latestRows.map( ( row ) => {
				const item = document.createElement( "li" );
				const title = document.createElement( "strong" );
				const meta = document.createElement( "span" );
				const detail = document.createElement( "small" );

				title.textContent = `#${ row.id } ${ row.actor } ${ row.action }`;
				meta.textContent = `${ row.resource } ${ row.resourceId }`;
				detail.textContent = `${ row.occurredAt } · ${ row.severity } · ${ row.requestId }`;

				item.append( title, meta, detail );

				return item;
			} )
		);
	}

	function consumeLine( line ){
		const trimmed = line.trim();

		if ( !trimmed ) {
			return;
		}

		addRow( JSON.parse( trimmed ) );
	}

	async function start(){
		reset();

		controller = new AbortController();
		startedAt = performance.now();
		elapsedTimer = setInterval( updateElapsed, 100 );
		updateElapsed();
		setRunning( true );
		setStatus( "Connecting" );

		try {
			const response = await fetch( buildURL(), { signal : controller.signal } );

			if ( !response.ok || !response.body ) {
				throw new Error( `Stream failed with HTTP ${ response.status }` );
			}

			setStatus( "Streaming" );

			const reader = response.body.getReader();
			const decoder = new TextDecoder();
			let buffer = "";

			while ( true ) {
				const { value, done } = await reader.read();

				if ( done ) {
					break;
				}

				buffer += decoder.decode( value, { stream : true } );

				const lines = buffer.split( /\r?\n/ );
				buffer = lines.pop() || "";
				lines.forEach( consumeLine );
			}

			buffer += decoder.decode();
			consumeLine( buffer );
			setStatus( "Complete" );
		} catch ( error ) {
			if ( error.name === "AbortError" ) {
				setStatus( "Stopped" );
			} else {
				setStatus( error.message );
			}
		} finally {
			clearInterval( elapsedTimer );
			elapsedTimer = null;
			updateElapsed();
			controller = null;
			setRunning( false );
		}
	}

	startButton.addEventListener( "click", start );
	stopButton.addEventListener( "click", () => {
		if ( controller ) {
			controller.abort();
		}
	} );
	resetButton.addEventListener( "click", reset );
} )();
