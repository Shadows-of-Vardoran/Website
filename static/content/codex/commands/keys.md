The Keys feature allows players to give keys to their sigil to other players. If you have keys to a sigil, you can join that sigil via a chat command without needing an invite.

Use cases include:
- Swapping between two sigils you are an IC member of.
- Kicking out offline people to make room in your sigil, since they have a key and can get back in themselves later.
- Letting admins better facilitate temporary sigils for events.

**Terms**

- **Owner.** This is who the system has registered as the owner of the clan. This is different from the Leader role in-game and is tracked separately.
- **Keys.** Small bits of data that let you use a command to join a sigil without an invite.

This feature respects the current sigil limit and will not allow you to bypass it. Admins can give keys that bypass the limit. If you are the Owner of a clan, you are automatically given the in-game Leader role when joining with a key. This is for sigil access, not castle access. Ensure you are alright with people having access to the sigil before giving them a key. Depending on server configuration, `.keys use` may require your mouse to be hovering over territory the clan owns. You do not need to be standing in that territory.

| Command | Description |
|---|---|
| **Key Commands** | |
| `.keys register` | Registers your clan with the Keys feature. You must be the clan Leader to use. The player who runs it is registered as the clan Owner. |
| `.keys give "<playerName>"` | Gives another player keys to the sigil you are currently in. Must be the clan Owner to use. |
| `.keys remove "<playerName>"` | Removes keys from another player for the sigil you are currently in. Must be the clan Owner to use. |
| `.keys remove clan` | Removes all keys from your clan except your own owner key. Must be the clan Owner to use. |
| `.keys owner "<playerName>"` | Transfers ownership from you to the target player. Must be the clan Owner to use. |
| `.keys list mine` | Lists all the keys you have been given. |
| `.keys list clan` | Lists all the keys to the current clan that have been given out. Must be the clan Owner to use. |
| `.keys use "<clanName>"` | Uses a key you own to join the target clan. If the clan name has spaces, wrap it in quotes, such as `.keys use "My Clan"`. If you have multiple keys for clans with the same name, use `.keys use "ClanName #1"` or `#2` to pick. |
