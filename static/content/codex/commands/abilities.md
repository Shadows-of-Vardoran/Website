Manage and assign spells from your personal spell pool to your ability slots. Integrates with the CustomAbilities system.

Valid slot names are `primary`/`attack`, `q`/`secondary`, `e`/`power`, `dash`/`travel`, `r`/`spell1`, `c`/`spell2`, and `ult`/`ultimate`.

| Command | Description |
|---|---|
| **Spell Commands** | |
| `.sov spell list` / `.sov spl` | Lists all spells in your personal spell pool. |
| `.sov spell set <slot> <spellIdentifier>` / `.sov ss` | Assigns a spell from your pool to any slot. Use a slot name like `q`, `e`, `r`, or `c`. |
| `.sov spell clear <slot>` / `.sov sc` | Clears a spell slot by name, such as `q`, `e`, `r`, or `c`. |
| `.sov spell copy r` / `.sov scr` | Copies your equipped vanilla R spell to your Q slot. Not from your spell pool. |
| `.sov spell copy c` / `.sov scc` | Copies your equipped vanilla C spell to your E slot. Not from your spell pool. |
| **Preset Commands** | |
| `.sov preset save "<name>"` / `.sov ps` | Saves your current ability setup as a preset. |
| `.sov preset load "<name>"` / `.sov pl` | Loads a saved ability preset. |
| `.sov preset list [page]` / `.sov plist` | Lists your saved ability presets. Paginated. |
| `.sov preset delete "<name>"` / `.sov pd` | Deletes a saved ability preset. |

## Examples
| Command | Description |
|---|---|
| `.sov spell set q ChaosVolley` | Assign a spell to your Q slot. |
| `.sov spell set e FrostDash` | Assign a spell to your E slot. |
| `.sov spell clear q` | Clear your Q slot. |
| `.sov spell copy r` | Copy your R spell to Q. |
| `.sov preset save "pvp"` | Save your current setup as a preset. |
| `.sov preset load "pvp"` | Load a saved preset. |
