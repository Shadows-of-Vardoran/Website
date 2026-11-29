Commands for managing your nameplate visibility, hood, and anonymous messaging.

| Command | Description |
|---|---|
| **Anonymity Commands** | |
| `.sov alwaysreveal [revealStatus]` | Toggles whether your nameplate is always visible, bypassing the nameplate-hiding effect of the Razer Hood. Use `true`, `false`, or leave empty to toggle. |
| `.sov toggle anon [anonStatus]` | Toggles anonymous messaging for your local chat messages. When enabled, your messages in local chat will not show your name. Use `true`, `false`, or leave empty to toggle. |
| `.sov reveal` | Reveals your own nameplate. |
| `.sov riphood` | Reveals the nameplate of the nearest player on their knees. Cannot be used in combat. Broadcasts a local message to everyone nearby. |
| `.sov nameplate toggle <hat>` | Toggles whether the given hat hides your nameplate while worn. The Razer Hood hides by default, all other hats show by default. The setting applies immediately if you are wearing that hat. |
| `.sov nameplate list` | Lists all hats that can hide your nameplate, each hat's default behavior, your current per-hat setting, and which hat you currently have equipped. |
| `.anon "<message>"` | Prefix any chat message with `.anon` to send it anonymously. Unlike `.sov toggle anon`, this works per-message without changing your settings. |
