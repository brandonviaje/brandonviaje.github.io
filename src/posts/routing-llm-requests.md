---
title: Routing LLM requests: round-robin vs least-loaded
date: 2026-12-21
---

Over the break I've been building bvLLM, a router in Go that sits in front of a few LLM servers and decides which one gets each request. This is the first post about it: what problem it solves, the first two routing policies, and the bugs I hit along the way.

## The problem

Before a model writes its first token, it has to read the whole prompt. That step is called prefill, and it produces the KV cache: the keys and values the model's attention needs for every token so far. Servers like vLLM and llama.cpp hold on to that cache, so if a new prompt starts with text they've already seen, they can skip most of the work.

Chat apps make this matter a lot, because every turn resends the whole conversation. Turn 5 of a chat starts with turns 1 through 4. If turn 5 goes to the server that handled turn 4, most of the prompt is already cached. Put a normal round-robin load balancer in front, though, and turn 5 lands on whichever server is next. That server has never seen the conversation and has to recompute all of it. The user feels that as a longer wait before the first word shows up, which is called time to first token, or TTFT.

## The setup

bvLLM speaks the same API as OpenAI, so any chat client can talk to it. Behind it are three model servers. For testing I use a simulator instead of real models, so I don't need a GPU for every experiment. Each simulated server processes prompts one at a time at 1,000 tokens per second, generates replies at 50 tokens per second, and remembers its 16 most recent conversations.

Traffic comes from a load generator that starts new chat sessions on a random schedule and keeps going no matter how slow the servers get. That detail matters more than it sounds. If the load generator waited for each reply before sending the next request, it would slow down whenever the servers did, and the queueing I'm trying to measure would never show up. Every run also uses the same random seed, so each policy gets exactly the same traffic.

## Least-loaded, and the bugs I hit

Round-robin is the baseline: server 1, server 2, server 3, repeat. The first real policy I wrote was least-loaded, which sends each request to the server with the fewest requests in flight. Simple idea, and I still got it wrong twice.

The first bug was ties. My loop kept the first server with the lowest count, so server 0 won every tie. Under heavy traffic that barely matters, but at low traffic every server is usually at 0, so server 0 was getting most of the requests. The fix is to pick randomly among the tied servers.

The second bug came from that fix. I collected the tied servers in a list, but I didn't clear the list when I found a new, lower count. With loads of [5, 5, 0, 0], the list ended up holding server 1 (5 requests) and server 3 (0 requests), so it could pick a busy server while two sat idle. Resetting the list on every new minimum fixed it.

Then there's the question of what "load" even means. Counting requests treats a 4,000-token prompt the same as a 40-token one, even though on my simulator the first takes about 4 seconds of prefill and the second takes 40 milliseconds. So the policy now compares queued prefill tokens first (the prompt tokens a server still has to get through before it can start replying) and only uses the request count to break ties.

Since ties are random, the tests call the policy 200 times per case, so a bug that only shows up on some picks still gets caught.

## Results

To see how the two policies behave as traffic grows, I ran both at four traffic levels, from half a new chat per second up to two. Each run lasted three minutes, and I restarted the servers before every run so each one started with an empty cache.

![p50 and p99 time to first token as traffic grows, round-robin vs least-loaded](/writings/ttft-vs-rate.svg)

| New chats/s | Round-robin p50 | Least-loaded p50 | Round-robin p99 | Least-loaded p99 |
|---|---|---|---|---|
| 0.5 | 182 ms | 179 ms | 662 ms | 660 ms |
| 1 | 183 ms | 182 ms | 782 ms | 678 ms |
| 1.5 | 307 ms | 245 ms | 1,287 ms | 1,025 ms |
| 2 | 3.5 s | 6.7 s | 23.4 s | 15.3 s |

p50 is the typical request, and p99 is the cutoff for the slowest 1%.

At half a chat per second there's no difference at all. The servers are rarely busy, so it doesn't matter where a request goes. At one per second, least-loaded's p99 is 13% lower, but that gap is within the noise. Both policies get identical requests, so I compared them request by request and resampled to see which differences are real, and this one isn't quite there.

At 1.5 per second least-loaded clearly wins: the median and p99 are both 20% lower. This is where queues start to form, and least-loaded steers new requests away from a server that's stuck on a long prompt, while round-robin keeps feeding it.

At two per second everything breaks. The traffic needs roughly 660,000 to 700,000 prompt tokens prefilled, and three servers at 1,000 tokens per second can't keep up, so TTFT climbs for the whole run, from under half a second to over 20. The weird part is that round-robin has the better median (3.5 s vs 6.7 s) but a much worse p99. Splitting the results by server explained it. Round-robin splits requests evenly, but not work: one server happened to get 22% less prefill work, thanks to more cache hits, and stayed fast, while the other two drowned. All the fast requests on that one server pulled round-robin's median down. Least-loaded spread the work evenly, so all three servers were equally slow, and none got as bad as round-robin's worst.

The average TTFT at two per second was the same for both. Shuffling work around can't fix overload. The only way out is doing less work, which means more cache hits.

## What's next

Neither policy knows anything about what each server has cached. At normal traffic both reused about 77% of prompt tokens, and most of that is the system prompt every chat shares, which every server ends up caching anyway. At two chats per second it dropped to 64-66%, right when it mattered most. The real win is sending each conversation back to the server that already has its history. Next up are sticky sessions with rendezvous hashing, and then a prefix index that predicts each server's TTFT.

Code is on GitHub: [bvLLM](https://github.com/brandonviaje/bvLLM)
