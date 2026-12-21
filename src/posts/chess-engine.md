---
title: chess chess chess...
date: 2026-06-29
---

One of my first projects that I started was a Chess Engine. I was curious about how computers understood Chess the way humans do. I was able to learn a lot about the different tradeoffs accounted for when developing your own chess engine.

The engine is called ViaMate. It speaks UCI (the protocol chess GUIs use to talk to engines), and it plays on Lichess as a bot. This post walks through how it went from a board printed in my terminal to an engine that has played 100+ games against real people and other bots.

## 2D arrays vs bitboards

The first real decision was how to represent the board. The obvious way is a 2D array: `board[8][8]`, one entry per square, holding whatever piece sits there. It's easy to read and easy to debug. The catch is move generation. To find every move, you loop over squares, walk in each direction one step at a time, and check board edges and blockers on every step.

The other option is bitboards. A bitboard is a 64-bit integer where each bit is one square. You keep 12 of them, one for each piece type and color, so "all the white pawns" is a single number. Pushing every white pawn forward one rank is one shift by 8, and "which squares do my knights attack" becomes a handful of shifts and masks. The CPU handles all 64 squares in one instruction instead of 64 loop iterations.

I went with bitboards because almost every serious engine uses them and I wanted to learn why. The cost was that I'd never really worked with bitwise operations before, and I found out quickly what that meant.

## Learning to think in bits

The first surprise was wrapping. Squares are numbered 0 to 63, so if you shift a piece on the h-file one square to the right, it doesn't fall off the board. It shows up on the a-file one rank up. The fix is edge masks: before shifting, AND the bitboard with a mask that clears the file it would wrap from.

For kings and knights, the attacked squares only depend on where the piece stands, so I precompute them once at startup and look them up from a 64-entry table. Sliding pieces (rooks, bishops, queens) are harder because their attacks depend on what's blocking them. For those I used magic bitboards: take the blocking pieces along the piece's lines, multiply by a precomputed "magic" number, shift, and use the result as an index into a table of attack sets. That took about a month to get right, including a table-indexing bug that sent lookups to the wrong entries.

## Perft and perft divide

A move generator has to be exactly right. Castling, en passant, promotions, and never leaving your own king in check all have to work, or the engine plays illegal moves or misses legal ones.

The standard way to test this is perft: count every position reachable from a starting position in N moves, and compare against known correct numbers. From the starting position it's 20 at depth 1, 400 at depth 2, 8,902 at depth 3, 197,281 at depth 4 and 4,865,609 at depth 5. If your number is off by even one, there's a bug somewhere, buried among millions of positions.

Perft divide is how you find it. Instead of one total, it prints the count under each legal move at the root. You compare each move's count against a known-correct engine, find the move where they disagree, play it, and run divide again from there. You keep going down until you reach the one position where your engine has a move it shouldn't, or is missing one it should have.

That's how I found most of my bugs. The trickiest was pawn attacks in check detection. To ask "is this square attacked by a white pawn?", you have to look backwards from the square, toward where a white pawn would have to stand. I was looking in the direction white pawns attack, so the engine got it wrong whenever a pawn was the attacker: checks, and squares a king could or couldn't move to. Promotions in make/undo move were another one. Most of this work happened on positions like Kiwipete, which is packed with castling, en passant and pins.

Today `make test` runs perft on 6 standard positions and checks at every node that undoing a move restores the board exactly. GitHub Actions runs it on every push.

## Teaching it to play

Once moves were right, the engine needed a way to judge positions and search ahead.

The evaluation is handwritten: material, piece-square tables (bonuses for pieces on good squares), pawn structure and mobility. I actually tried an NNUE first, before writing the handwritten eval. Training the model took forever, I kept running into errors, and the evaluations it gave back were often just wrong. So I set it aside and wrote an evaluation by hand, one I could understand and fix one piece at a time. 

I tried an NNUE early on before going with the handwritten eval but training the model took so long and I was getting so many errors and inaccurate evaluations 😭.

The search is alpha-beta with iterative deepening, so it searches depth 1, then 2, then 3, until it runs out of time. On top of that:

- **Quiescence search**: at the end of the search, keep looking at captures until the position is quiet. Without it the engine stops in the middle of a trade and thinks it's up a queen. This is called the horizon effect.
- **Move ordering**: alpha-beta prunes far more when the best move is searched first, so captures are ordered by MVV-LVA (most valuable victim, least valuable attacker), plus killer moves, quiet moves that caused a cutoff at the same depth before.
- **Transposition table**: the same position can be reached through different move orders. Each position gets a Zobrist hash (XOR of a random number per piece and square), and results are stored so the engine doesn't search the same position twice.

The engine runs at about 1.4 million positions per second. The transposition table and killer moves cut the search tree by 64.6%, which brought a depth-7 search from 4,591 ms down to 1,566 ms.

## Measuring strength with SPRT

At some point "it feels stronger" stopped being good enough. Now every change that affects play goes through SPRT: the new version plays the old one using fastchess until the result is statistically significant. Some of the biggest gains:

- generating pseudo-legal moves in search and checking legality later: +124.6 Elo
- null-move pruning: +84.3
- reverse futility pruning: +70.1
- late move reductions: +63.5
- history heuristic for ordering quiet moves: +57.8
- a transposition table bug fix (keeping the best move on fail-low): +44.1

These are self-play gains against the previous version, not my Lichess rating. They also don't simply add up. Bug fixes go through it too: fixing a crash in check detection was worth +15 Elo on its own.

## Playing on Lichess

ViaMate runs 24/7 on Google Cloud, connected to Lichess through the lichess-bot bridge. It accepts challenges, manages its clock, and has played 100+ games against real people and other bots. [rating, a memorable win or loss]

You can challenge it here (currently inactive billing issue heh..): [ViajeBot](https://lichess.org/@/ViajeBot)

## What's next

The next big step is coming back to NNUE: a small neural network trained on self-play data, which is what modern engines like Stockfish use for evaluation. This time I have a test suite and SPRT, so I'll know whether it actually makes the engine stronger.

Code is on GitHub: [ViaMate](https://github.com/brandonviaje/ViaMate)
