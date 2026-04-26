( () => {
	const root = document.querySelector( "[data-socket-demo]" );

	if ( !root ) {
		return;
	}

	const endpointInput = root.querySelector( "[data-socket-endpoint]" );
	const connectButton = root.querySelector( "[data-socket-connect]" );
	const disconnectButton = root.querySelector( "[data-socket-disconnect]" );
	const resetButton = root.querySelector( "[data-socket-reset]" );
	const notifyButtons = Array.from( root.querySelectorAll( "[data-socket-notify]" ) );
	const chatNameInput = root.querySelector( "[data-chat-name]" );
	const chatRoomInput = root.querySelector( "[data-chat-room]" );
	const chatJoinButton = root.querySelector( "[data-chat-join]" );
	const chatRoomLabel = root.querySelector( "[data-chat-room-label]" );
	const chatMessagesTarget = root.querySelector( "[data-chat-messages]" );
	const chatForm = root.querySelector( "[data-chat-form]" );
	const chatMessageInput = root.querySelector( "[data-chat-message]" );
	const chatSendButton = root.querySelector( "[data-chat-send]" );
	const statusTarget = root.querySelector( "[data-socket-status]" );
	const openedTarget = root.querySelector( "[data-socket-opened]" );
	const closedTarget = root.querySelector( "[data-socket-closed]" );
	const eventsTarget = root.querySelector( "[data-socket-events]" );
	const notificationsTarget = root.querySelector( "[data-socket-notifications]" );
	const toastTarget = root.querySelector( "[data-socket-toasts]" );

	let socket = null;
	let opened = 0;
	let closed = 0;
	let joinedRoom = "";
	let displayName = "";
	const latestEvents = [];
	const latestNotifications = [];
	const latestChatMessages = [];

	function setStatus( status ){
		statusTarget.textContent = status;
	}

	function setRunning( isRunning ){
		connectButton.disabled = isRunning;
		disconnectButton.disabled = !isRunning;
		endpointInput.disabled = isRunning;
		notifyButtons.forEach( ( button ) => {
			button.disabled = !isRunning;
		} );
		chatJoinButton.disabled = !isRunning;
		chatNameInput.disabled = !isRunning;
		chatRoomInput.disabled = !isRunning;
		updateChatControls();
	}

	function updateChatControls(){
		const canChat = Boolean( socket && joinedRoom );

		chatMessageInput.disabled = !canChat;
		chatSendButton.disabled = !canChat;
		chatRoomLabel.textContent = joinedRoom || "Not joined";
	}

	function buildURL(){
		const endpoint = endpointInput.value.trim() || "/ws";
		const url = new URL( endpoint, window.location.href );

		url.protocol = window.location.protocol === "https:" ? "wss:" : "ws:";

		return url;
	}

	function addEvent( type, detail ){
		latestEvents.unshift( {
			type,
			detail,
			time : new Date().toLocaleTimeString()
		} );
		latestEvents.splice( 8 );
		renderEvents();
	}

	function addNotification( notification ){
		latestNotifications.unshift( {
			title : notification.title || notification.kind || "Notification",
			message : notification.message || "",
			severity : notification.severity || "info",
			time : new Date().toLocaleTimeString()
		} );
		latestNotifications.splice( 10 );
		renderNotifications();
		showToast( latestNotifications[ 0 ] );
	}

	function addChatMessage( message ){
		latestChatMessages.push( {
			type : message.type,
			action : message.action || "",
			room : message.room || joinedRoom,
			displayName : message.displayName || "System",
			message : message.message || "",
			time : new Date().toLocaleTimeString()
		} );
		latestChatMessages.splice( 0, Math.max( 0, latestChatMessages.length - 30 ) );
		renderChatMessages();
	}

	function renderEvents(){
		eventsTarget.replaceChildren(
			...latestEvents.map( ( entry ) => {
				const item = document.createElement( "li" );
				const title = document.createElement( "strong" );
				const meta = document.createElement( "span" );
				const detail = document.createElement( "small" );

				title.textContent = entry.type;
				meta.textContent = entry.detail;
				detail.textContent = entry.time;

				item.append( title, meta, detail );

				return item;
			} )
		);
	}

	function renderNotifications(){
		notificationsTarget.replaceChildren(
			...latestNotifications.map( ( entry ) => {
				const item = document.createElement( "li" );
				const title = document.createElement( "strong" );
				const message = document.createElement( "span" );
				const meta = document.createElement( "small" );

				item.className = `socket-notification socket-notification--${ entry.severity }`;
				title.textContent = entry.title;
				message.textContent = entry.message;
				meta.textContent = entry.time;

				item.append( title, message, meta );

				return item;
			} )
		);
	}

	function renderChatMessages(){
		chatMessagesTarget.replaceChildren(
			...latestChatMessages.map( ( entry ) => {
				const item = document.createElement( "li" );
				const title = document.createElement( "strong" );
				const message = document.createElement( "span" );
				const meta = document.createElement( "small" );

				item.className = entry.type === "chat-message" ? "socket-chat-message" : "socket-chat-presence";
				title.textContent = entry.type === "chat-message" ? entry.displayName : "Room";
				message.textContent = entry.message;
				meta.textContent = `${ entry.room } - ${ entry.time }`;

				item.append( title, message, meta );

				return item;
			} )
		);

		chatMessagesTarget.scrollTop = chatMessagesTarget.scrollHeight;
	}

	function showToast( notification ){
		const toast = document.createElement( "div" );
		const title = document.createElement( "strong" );
		const message = document.createElement( "span" );

		toast.className = `socket-toast socket-toast--${ notification.severity }`;
		title.textContent = notification.title;
		message.textContent = notification.message;
		toast.append( title, message );
		toastTarget.append( toast );

		window.setTimeout( () => {
			toast.remove();
		}, 4500 );
	}

	function handleMessage( rawMessage ){
		let payload = null;

		try {
			payload = JSON.parse( rawMessage );
		} catch ( error ) {
			addEvent( "message", rawMessage );
			return;
		}

		if ( payload.type === "notification" ) {
			addNotification( payload );
			return;
		}

		if ( payload.type === "connection" ) {
			addEvent( payload.status || "connection", payload.message || "Connected." );
			return;
		}

		if ( payload.type === "chat-joined" ) {
			joinedRoom = payload.room || "";
			displayName = payload.displayName || "";
			addEvent( "joined", payload.message || `Joined ${ joinedRoom }.` );
			updateChatControls();
			return;
		}

		if ( payload.type === "chat-message" || payload.type === "chat-presence" ) {
			addChatMessage( payload );
			return;
		}

		if ( payload.type === "chat-error" ) {
			addEvent( "chat error", payload.message || "Chat error." );
			return;
		}

		addEvent( payload.type || "message", JSON.stringify( payload ) );
	}

	function connect(){
		if ( socket ) {
			return;
		}

		setStatus( "Connecting" );
		setRunning( true );
		addEvent( "connecting", buildURL().toString() );

		socket = new WebSocket( buildURL() );

		socket.addEventListener( "open", () => {
			opened++;
			openedTarget.textContent = opened.toLocaleString();
			setStatus( "Connected" );
			addEvent( "open", "Browser WebSocket connected." );
		} );

		socket.addEventListener( "message", ( event ) => {
			handleMessage( event.data );
		} );

		socket.addEventListener( "close", () => {
			closed++;
			closedTarget.textContent = closed.toLocaleString();
			socket = null;
			joinedRoom = "";
			displayName = "";
			setStatus( "Closed" );
			setRunning( false );
			updateChatControls();
			addEvent( "close", "Browser WebSocket closed." );
		} );

		socket.addEventListener( "error", () => {
			setStatus( "Error" );
			addEvent( "error", "WebSocket reported an error." );
		} );
	}

	function disconnect(){
		if ( socket ) {
			setStatus( "Disconnecting" );
			socket.close( 1000, "Demo disconnect" );
		}
	}

	function reset(){
		disconnect();
		latestEvents.length = 0;
		latestNotifications.length = 0;
		latestChatMessages.length = 0;
		joinedRoom = "";
		displayName = "";
		opened = 0;
		closed = 0;
		openedTarget.textContent = "0";
		closedTarget.textContent = "0";
		eventsTarget.replaceChildren();
		notificationsTarget.replaceChildren();
		chatMessagesTarget.replaceChildren();
		toastTarget.replaceChildren();
		updateChatControls();
		setStatus( socket ? "Disconnecting" : "Ready" );
	}

	async function triggerNotification( kind ){
		const baseEndpoint = root.dataset.notificationEndpoint || "/api/socket/notifications";
		const url = `${ baseEndpoint.replace( /\/$/, "" ) }/${ encodeURIComponent( kind ) }`;

		try {
			const response = await fetch( url );
			const result = await response.json();

			if ( !response.ok || !result.sent ) {
				throw new Error( result.error || `HTTP ${ response.status }` );
			}

			addEvent(
				"broadcast",
				`${ result.notification.title } sent to ${ result.connectionCount.toLocaleString() } connection(s).`
			);
		} catch ( error ) {
			addEvent( "broadcast error", error.message );
		}
	}

	function sendSocketMessage( payload ){
		if ( !socket || socket.readyState !== WebSocket.OPEN ) {
			addEvent( "chat error", "Connect before using chat." );
			return false;
		}

		socket.send( JSON.stringify( payload ) );
		return true;
	}

	function joinRoom(){
		const requestedName = chatNameInput.value.trim();
		const requestedRoom = chatRoomInput.value.trim();

		if ( !requestedName || !requestedRoom ) {
			addEvent( "chat error", "Display name and room are required." );
			return;
		}

		sendSocketMessage( {
			type : "chat-join",
			displayName : requestedName,
			room : requestedRoom
		} );
	}

	function sendChatMessage(){
		const message = chatMessageInput.value.trim();

		if ( !message ) {
			return;
		}

		if ( sendSocketMessage( {
			type : "chat-message",
			message
		} ) ) {
			chatMessageInput.value = "";
		}
	}

	connectButton.addEventListener( "click", connect );
	disconnectButton.addEventListener( "click", disconnect );
	resetButton.addEventListener( "click", reset );
	chatJoinButton.addEventListener( "click", joinRoom );
	chatForm.addEventListener( "submit", ( event ) => {
		event.preventDefault();
		sendChatMessage();
	} );
	notifyButtons.forEach( ( button ) => {
		button.addEventListener( "click", () => {
			triggerNotification( button.dataset.socketNotify );
		} );
	} );
} )();
