Send a location request to another player, who can accept or decline it. If they accept, you receive a map marker of their location. Requests expire after 60 seconds if unanswered. Only one request can be pending on a target at a time.

| Command | Description |
|---|---|
| **Locate Commands** | |
| `.sov locate request "<playerName>"` | Sends a location request to the named player. The request expires after 60 seconds if unanswered. Only one request can be pending on a target at a time. |
| `.sov locate accept` | Accepts a pending location request. The requester receives a map marker of your location. |
| `.sov locate decline` | Declines a pending location request. The requester is notified that the request was denied. |
