# The demolition lot (a demo)

Three empty buildings on the asphalt north of Lower Broadway, by 7th Avenue, that a fireball knocks apart piece by piece. Everywhere else the
fireball works as before. It is here to try out how that feels before anyone thinks of doing it to a real street.

## Getting there

- Ride the shuttle to Broadway, then walk a few steps up the sidewalk to the yellow **Demolition wagon** board and press E. A second board at the
  lot takes you back. Both are on the downtown map (M).
- On foot: up 7th Avenue from Broadway, the lot is on the left.
- Take out the fireball, aim at a building, click (or J). **N** puts everything back.

## The buildings

| | Made of | Held up by |
|---|---|---|
| Huff & Puff Insurance | brick panels, two concrete floors, windows | its walls, and one steel post in the middle |
| Wobble Tower | concrete posts and slabs, low brick walls, glass | twelve posts a floor; walls and glass only hang on |
| The Last Straw Saloon | planks, a flat roof, a water tower | plank walls; the tower stands on four legs |

All three names are invented. Signs say they are empty, and nobody walks in the lot.

## How it works

- `shared/broadway/testLot.ts`: where the lot is and every piece of the buildings.
- `src/props/supportGraph.ts`: what still holds. Weight goes down through what a piece rests on, or sideways through what it is bonded to. Each meter it
  has to travel sideways is strain; when a piece's strain grows past what its material takes, it lets go. The weight itself counts too: a post that
  has to take over from its neighbors is crushed when it gets too much, which hands the weight on again, so a building that loses enough of its foot
  comes down floor by floor. A part that leans out past the feet it has left tips over in one piece. One hit takes a bite of 10 to 50 percent; two or
  three at the foot of the tower bring it all down.
- `src/props/rubble.ts`: loose boxes under gravity: tumbling, bouncing, friction, piling up, going to sleep. A hard enough landing breaks a standing
  piece loose.
- `src/props/breakSite.ts`: puts the two together. A blast frees what is in reach, breaks the nearest pieces in four, burns up rubble at its middle, and pushes
  with a force that falls off with distance and is shared by weight. What stands just out of reach is cracked and carries less from then on. Pieces that lost their support sag, shed dust and drop, the lowest first.
- `src/systems/testLot.ts`: drawing (one mesh with thin instances per material and size), dust, sound, the mesh you walk into, putting it back.

All numbers are under `testLot` in `src/core/config.ts`. No physics library was added: the pieces are boxes, and boxes that meet at their corners are
enough for rubble.

## Limits

- Boxes touch at corners and not edge to edge, so two long pieces can cross a little before they part.
- Rubble in the air passes the player by. Once it lies still you walk around or over it.
- The breaking is not shared: other players see their own lot.
