Create, manage, and browse floating text signs in the world. Signs persist across server restarts.

| Command | Description |
|---|---|
| **Player Commands** | |
| `.sign create "<text>" [color] [fontSize]` | Creates a floating text sign at your current position. Default color is white, default font size is 18. |
| `.sign move "<idOrText>"` | Moves a sign to the position you are aiming at. |
| `.sign list [page]` | Lists signs you own. Paginated at 6 per page. |
| `.sign nearest` | Shows details of the nearest sign within 5 units. |
| `.sign info ["idOrText"]` | Shows full info of a specific sign by ID or text match. Without arguments, shows info of the nearest sign. |
| `.sign remove ["idOrText"]` | Removes the nearest sign within 5 units. Provide an ID or text to remove a specific sign instead. |
