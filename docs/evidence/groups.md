# Playing in a group: what was tried

Two copies of the app in two browsers, one real relay on the same computer, each step done through the screens.

| Step | Result |
|---|---|
| Aina opens a group with three places | On the board of the other phone within its 15 second refresh |
| Badrul asks, Aina lets him in | Both see two players, the board shows two places left |
| Each scores hole 1 | Both leaderboards show the same scores and token |
| The relay is stopped and Badrul scores hole 2 | The score is kept on his phone |
| The relay starts again | Both phones return by themselves, the group keeps its code, and the missing score arrives |
| Badrul leaves | His place is free at once, and the board counts one group playing |

The check found two faults that the tests had not. While the server was waking, nothing on the screen said so. A phone keystore that fails would have stopped a group from opening without a word. Both are corrected and tested.

**Not tried:** two real phones on mobile data, and the hosted relay with this version.
