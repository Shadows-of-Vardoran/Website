Toggle buffs on yourself and send ritual buff consent requests to other players. Ritual buffs require the target player to accept before they take effect. Requires the Ritualism specialty.

| Command | Description |
|---|---|
| **Self-Buff Commands** | |
| `.sov buff list` | Lists all toggleable buffs available to you. |
| `.sov buff toggle <buffAlias>` | Toggles a buff on or off for yourself. |
| **Ritual Buffs (Player-to-Player)** | |
| `.sov buff toggle <buffAlias> "<playerName>"` | Sends a ritual consent request to another player to apply a buff to them. |
| `.sov buff aoe <buffAlias>` | Sends ritual buff consent requests to all nearby players at once. |
| `.sov buff accept` | Accepts a pending ritual buff request from another player. |
| `.sov buff decline` | Declines a pending ritual buff request. |
| `.sov buff clear` | Removes all active ritual buffs from yourself that were applied by others. |
| `.sov buff remove <buffAlias> "<playerName>"` | Removes a ritual buff that you previously applied to another player. |

## Examples
| Command | Description |
|---|---|
| `.sov buff toggle night_vision` | Toggle a buff on yourself. |
| `.sov buff toggle bless "Kaelen"` | Send a buff request to another player. |
| `.sov buff accept` | Accept an incoming buff request. |
| `.sov buff aoe bless` | Apply a buff to everyone nearby. |
