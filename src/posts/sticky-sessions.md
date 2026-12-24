---
title: sticky sesh: keeping a chat on the server that remembers it
date: 2026-12-23
---

I compared round robin & least loaded routing in bvLLM, and neither had any idea what each server cached. This time I wanted the router to actually care about that. 

## the idea

Every turn of a chat resends the whole conversation, so turn 5's prompt starts with turns 1 through 4. Whatever server handled turn 4 still has all of that in its KV cache, so it only has to prefill the new message. Send it anywhere else and that server has to redo the whole thing from scratch.

All I want is for every request in a session to go to the same server. The load generator already tags each request with an `X-Session-ID` header. The router just needs to turn that ID into a server, and it has to be the same server every time.

## why hash session ID?

My first instinct was a map: the first time you see a session, give it a server and remember that. It works, but the more I thought about it the more annoying it got:

- Requests get routed concurrently, so every single one needs a lock.
- Sessions never tell you they're done, so map grows forever unless you add expiry.
- Restart the router and the map is gone. Every session gets reassigned to a server with a cold cache.
- Run two routers and each has its own map, so they can disagree about where a session goes.

Hashing bypasses all of it. A hash turns any string into a number. Same string, same number, every time, and different strings spread out evenly. Take that number `%` the number of servers and you've got an assignment nobody has to store. Any router can recompute it whenever and get the same answer.

## version 1: hash % N

My first implementation hashes the session ID with FNV-1a and return `servers[hash % N]`. Requests with no session ID fall back to round-robin.

It took me a few tries which is a little embarrassing. First I forgot to set up the round-robin fallback in the constructor, so it was a nil pointer, and the first request without a session would've crashed the router. Then I called the fallback but forgot the `return`, so the code kept going and hashed an empty string. Every request without a session would have landed on the same server, which is pretty much the opposite of what a fallback is for.

Once I got it to work, it had exactly the flaw I built it to show. `hash % N` depends on N, so if the number of servers changes, almost everything gets reshuffled. I wrote a test that assigns 1,000 sessions to 4 servers, removes one, and assigns them again. Only the sessions on the removed server should move. With `hash % N`, 498 of the roughly 750 sessions on the other three servers moved too. Adding a fifth server was just as bad: 602 sessions moved between servers that hadn't changed at all.

If you're load balancing web pages: whatever, that's fine. For an LLM router, every one of those moves throws away a conversation's cache. Scale up, or lose one server, and most of your caches go cold right when the system is already under pressure. Not great.

## version 2: rendezvous hashing

Rendezvous hashing fixes this with a small change. Instead of hashing the session ID once, you hash it together with each server's name, so every server gets a score for that session. Whichever server scores highest gets the session.

The score doesn't mean anything, which took me a second to get comfortable with. It's just a random-looking number, and "pick the highest" is an arbitrary heuristic. It works because every router follows the same rule. The important part is that a server's score only depends on the session and that server's name. It doesn't care how many servers there are or where they sit in the list, and that gets you a few nice things.

When you remove a server, the only sessions that move are the ones whose top score was that server. Each of them moves to its second-highest, so they spread out over the remaining servers instead of all piling onto one.

When you add a server, it gets a fresh score for every session. It beats the current top score for about 1/(N+1) of them, and only those move, all onto the new server.

And load spreads evenly, since no server has an edge.

The cost is N hashes per request instead of one, which is nothing when you have 3 to 16 servers. There's a bonus too: each session's ranking of servers doubles as a failover order that every router agrees on. If the top server is down, send it to the second one.

There were two details I had to get right. The input is the session ID, then a zero byte, then the server name. Without that separator, session `ab` on server `c` hashes the same as session `a` on server `bc`. And the score uses the server's name, not its index in the list, because indexes shift when the list changes. My removal test pulls a server out of the middle of the list on purpose to catch that one.

## bugs found: FNV mixes its last bytes badly

With rendezvous hashing in, the removal test passed: 0 sessions moved that weren't on the removed server. Then the spread test failed, and not by a little. With 8 servers, one of them got 2,000 of the 4,000 sessions and the other seven got about 250 each.

It turned out to be my server names. They're `localhost:9001` through `localhost:9008`, so they only differ in the last byte. FNV-1a handles each byte with one XOR and one multiply, and a change in the last byte barely reaches the top bits of the result. Picking the highest score mostly comes down to those top bits, so the scores weren't really independent, and one name kept winning way too often.

I tried flipping the order, server name first and session ID second. That was wrong in a different way: 100 sessions on one server and 1,100 on another. What actually fixed it was a finalizer, a few lines that scramble the 64-bit hash so every input bit affects every output bit. I grabbed the one from splitmix64:

```go
func mix64(x uint64) uint64 {
	x ^= x >> 30
	x *= 0xbf58476d1ce4e5b9
	x ^= x >> 27
	x *= 0x94d049bb133111eb
	x ^= x >> 31
	return x
}
```

With that in, the 8 servers got between 483 and 529 sessions each, and adding a server moved about a fifth of sessions, all to the new one. That's also why a lot of rendezvous hashing libraries use something like xxHash or murmur3, which already do this mixing. **My takeaway**: a fast hash can be totally fine in a hash table and still fall apart once you start comparing raw hash values against each other.

## results

Same benchmark as last time: 3 simulated servers, the same seed so every policy sees identical traffic, 3 minutes per run, and fresh servers before every run.

![p50 and p99 time to first token as traffic grows, for round-robin, least-loaded and sticky](/writings/ttft-vs-rate-sticky.svg)

| New chats/s | Round-robin p50 | Least-loaded p50 | Sticky p50 | Round-robin p99 | Least-loaded p99 | Sticky p99 |
|---|---|---|---|---|---|---|
| 0.5 | 182 ms | 179 ms | **65 ms** | 662 ms | 660 ms | **138 ms** |
| 1 | 183 ms | 182 ms | **65 ms** | 782 ms | 678 ms | **346 ms** |
| 1.5 | 307 ms | 245 ms | **66 ms** | 1,287 ms | 1,025 ms | **576 ms** |
| 2 | 3.5 s | 6.7 s | **118 ms** | 23.4 s | 15.3 s | **2.6 s** |

At normal traffic, sticky's median is about a third of the other two. Most requests are later turns of a conversation, and now they land on a server that already has the history. The servers report this directly too: sticky reused 92% of prompt tokens vs ~77% for round-robin and least-loaded.

The row I really cared about is 2 chats/s. Last time both policies fell over there. That traffic needed about 660,000 to 700,000 prompt tokens prefilled, and three servers doing 1,000 tokens per second each couldn't keep up. With sticky, the same traffic only needed 155,000. That's 4.3 times less work, comfortably under what the servers can handle so the queue never builds up. The p99 is 2.6 seconds instead of 15 to 23.

That's basically what I was getting at in the last post. Shuffling the work around couldn't fix overload, but doing less of it could.

It's not perfect though and the same run shows where it breaks. The two chats/s run had ~370 sessions, and hashing doesn't split that few evenly. One server got 870 requests and another got 540. Sticky never corrects for that so the busiest server did almost twice the prefill work of the quietest one, and its p99 was 3.1 seconds vs 0.5. Least-loaded would have steered new sessions away from it. Sticky can't, because where a session goes depends on its ID.

## gaps in sticky

Sticky routing only helps when the shared text belongs to one session. Real workloads share prompts across sessions: one long system prompt that every user of an agent gets, or the same document pulled into thousands of RAG queries. Sticky hashing spreads those sessions across every server, so every server ends up computing the same shared prefix over and over.

It also ignores load completely. A few long, heavy sessions can hash to the same server while the others sit around doing nothing, and sticky will happily keep sending them there.

There's a security gap too. FNV has no secret key, so if someone knows the router uses it, they can generate session IDs that all land on one server. A keyed hash fixes that, as long as every router uses the same key.

Next I'm building a prefix index that tracks which prompt prefixes are likely cached on each server. For each request, it combines that with how backed up each server's queue is to guess which one will get the first token out fastest. That should cover prefixes shared across sessions, and since the queue is part of the guess, it shouldn't keep piling work onto one busy server the way sticky does.

Code's on GitHub if you want to poke around: [bvLLM](https://github.com/brandonviaje/bvLLM)
