# Redis Notes

## 0. Redis — Definition, Uses

Redis is an open-source, in-memory data structure store used as a database, cache, message broker, and streaming engine. It delivers sub-millisecond latency to power high-speed, real-time applications.

### Core Use Cases

**Caching:**
Stores frequently accessed data (like API responses, web pages, or database queries) in RAM to prevent redundant main-database lookups, drastically reducing application response times.

**Session Management:**
Maintains user session states for web applications across distributed servers, enabling persistent and seamless logins.

**Real-time Analytics & Leaderboards:**
Uses specialized data structures (such as sorted sets and counters) with atomic operations to instantly calculate scores, track metrics, and update stats.

**Message Broker & Pub/Sub:**
Manages real-time messaging, task queues, and chat systems across different processes and microservices.

**AI & Vector Search:**
Powers modern Generative AI applications by providing vector embeddings, semantic search, and Retrieval-Augmented Generation (RAG) context retrieval.

**Geospatial Tracking:**
Offloads searching and sorting of location-based data, making it ideal for map-based or ride-sharing apps.

### Why Developers Use It

- **Blazing Fast:** Operates entirely in RAM rather than on disk — read/write operations take microseconds rather than milliseconds.
- **Versatile Data Types:** Natively supports complex structures like strings, hashes, lists, sets, streams, and JSON.
- **Durability:** Despite being in-memory, offers configurable on-disk persistence (snapshots or append-only logs) to prevent data loss.
- **Scalability:** Supports Redis Cluster and Redis Sentinel to handle horizontal scalability, high availability, and failover.

---

## 1. Setup — Running Redis via Docker

```bash
# Run Redis Stack (includes RedisInsight GUI on port 8001)
docker run -d --name redis-stack -p 6379:6379 -p 8001:8001 redis/redis-stack:latest

# Check if container is running
docker ps

# Enter the container bash
docker exec -it <container_id> bash

# Connect to Redis CLI inside the container
redis-cli
# Opens: 127.0.0.1:6379>
```

---

## 2. Redis Data Types

### 2.1 Strings

```bash
SET key value
GET key

SET user:1 kunal
SET user:2 abc
SET user:3 csd

# Set only if key doesn't exist (NX flag)
SET mess:3 hello NX       # OK
SET mess:3 hello hi abc NX  # (nil) — already exists

# Get multiple values
MGET user:1 user:2 user:3

# Increment / Decrement
INCR count          # 1, 2, 3...
INCRBY count 300    # jumps by 300
DECR count
DECRBY count 200

# Get substring range
GETRANGE mess:5 0 -1    # "hello_how_are_you" (full)
GETRANGE mess:5 0 2     # "hel"
```

Max string size: **512 MB**

### 2.2 Hashes

```bash
# Store object as hash
HSET user:1:hset field1 value1 field2 value2

# Get all fields of a hash
HGETALL user:1:hset
```

---

## 3. Banner (Strings — Basic SET/GET/DEL/EXISTS)

**Folder: 3.Redis-basic**

A simple REST API using Redis strings to store/retrieve/delete a banner message.

```js
import express from 'express';
import Redis from 'ioredis';

const app = express();
app.use(express.json());

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
const BANNER_KEY = 'app:banner';

// Set banner
app.post('/banner', async (req, res) => {
  await redis.set(BANNER_KEY, req.body.message || 'Welcome to the app');
  res.json({ success: true });
});

// Get banner
app.get('/banner', async (req, res) => {
  const banner = await redis.get(BANNER_KEY);
  res.json({ success: true, banner });
});

// Delete banner
app.delete('/banner', async (req, res) => {
  await redis.del(BANNER_KEY);
  res.send({ success: true });
});

// Check if banner exists
app.get('/banner/exists', async (req, res) => {
  const exists = await redis.exists(BANNER_KEY);
  res.json({ exists: Boolean(exists) });
});

app.listen(3000, () => console.log(`Server running on port 3000`));
```

**Key Redis commands used:** `set`, `get`, `del`, `exists`

---

## 4. Login OTP with TTL (Strings + Expiry)

**Folder: 4.Login-otp-ttl**

OTPs are stored with an expiry (TTL) using the `EX` option so they auto-delete after a set number of seconds.

```js
import express from 'express';
import Redis from 'ioredis';

const app = express();
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

function otpKey(phone) {
  return `otp:${phone}`;
}

// Generate and store OTP with 50s TTL
app.post('/otp', async (req, res) => {
  const { phone } = req.body;
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  await redis.set(otpKey(phone), otp, 'EX', 50); // EX = expiry in seconds
  res.json({ otp });
});

// Verify OTP
app.post('/otp/verify', async (req, res) => {
  const { phone, otp } = req.body;
  const savedOtp = await redis.get(otpKey(phone));
  if (savedOtp === otp) {
    await redis.del(otpKey(phone)); // delete after successful verify
    res.json({ message: 'OTP verified' });
  } else {
    res.status(400).json({ message: 'Invalid OTP' });
  }
});

// Get remaining TTL of OTP
app.get('/otp/:phone/ttl', async (req, res) => {
  const ttl = await redis.ttl(otpKey(req.params.phone));
  res.json({ ttl });
});
```

**Key Redis commands used:** `set` with `EX`, `get`, `del`, `ttl`

> `EX` sets the expiry in seconds. After expiry, key is automatically deleted by Redis.
> `TTL` returns the remaining time-to-live for a key (-1 = no expiry, -2 = key doesn't exist).

---

## 5. Cache vs JSON (Strings + Hashes)

**Folder: 5.Cache vs json**

Two ways to store objects in Redis — as a JSON string or as a Hash.

```js
import express from 'express';
import redis from 'ioredis';

const app = express();
app.use(express.json());

const Redis = new redis(process.env.REDIS_URL || 'redis://localhost:6379');

// --- JSON String approach ---

// Save user as JSON string
app.post('/user/:id/json', async (req, res) => {
  await Redis.set(`user:${req.params.id}`, JSON.stringify(req.body));
  res.json({ savedAs: 'json' });
});

// Get user as JSON string (parse on read)
app.get('/user/:id/json', async (req, res) => {
  const rawdata = await Redis.get(`user:${req.params.id}`);
  res.json({ user: rawdata ? JSON.parse(rawdata) : null });
});

// --- Hash approach ---

// Save user as Redis Hash
app.post('/user/:id/hash', async (req, res) => {
  await Redis.hset(`user:${req.params.id}:hset`, req.body);
  res.json({ savedAs: 'hash' });
});

// Get entire hash object
app.get('/user/:id/hash', async (req, res) => {
  const user = await Redis.hgetall(`user:${req.params.id}:hset`);
  res.json({ user });
});
```

**Comparison:**

| | JSON String | Hash |
|---|---|---|
| Storage | Single key, stringified | Multiple fields in one key |
| Update | Must rewrite whole object | Can update individual fields with `HSET` |
| Read | Must parse on every read | Directly returns object |
| Best for | Full object read/write | Partial field updates |

**Key Redis commands used:** `set`, `get`, `hset`, `hgetall`

---

## 6. Email Queue (Lists — LPUSH / RPOP)

**Folder: 6.email-queue-redis-list**

Redis Lists act as a FIFO queue. Jobs enter from the left (`LPUSH`) and are processed from the right (`RPOP`).

```js
import express from 'express';
import Redis from 'ioredis';

const app = express();
app.use(express.json());

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
const QUEUE_KEY = 'queue:emails';

// Add email job to the queue (push to left)
app.post('/emails', async (req, res) => {
  const job = {
    to: req.body.to,
    subject: req.body.subject || 'no subject',
    body: req.body.body || 'no body',
    createdAt: new Date().toISOString(),
  };
  await redis.lpush(QUEUE_KEY, JSON.stringify(job));
  res.json({ queued: true, job });
});

// Process one email (pop from right — FIFO order)
app.get('/emails/process-one', async (req, res) => {
  const rawjob = await redis.rpop(QUEUE_KEY);
  if (!rawjob) return res.json({ processed: false });
  const job = JSON.parse(rawjob);
  res.json({ message: 'email sent', job });
});
```

**Queue flow:**

```
LPUSH → [job3, job2, job1] → RPOP
         LEFT              RIGHT
         (new)             (oldest, processed first)
```

> Any object kept inside a queue is called a **job**.
> LPUSH + RPOP = FIFO queue (first in, first out).
> LPUSH + LPOP = LIFO stack (last in, first out).

**Key Redis commands used:** `lpush`, `rpop`

---

## 7. BullMQ (Production Job Queue on top of Redis)

**Folder: 7.Bullmq**

BullMQ is a Node.js library that builds a robust, feature-rich job queue on top of Redis. It handles retries, delays, priorities, and worker concurrency automatically.

### queue.js — Define the Queue

```js
import { Queue } from 'bullmq';

const connection = {
  host: 'localhost',
  port: 6379,
};

// Can create multiple queues with same or different connections
const emailQueue = new Queue('email', { connection });

export { emailQueue, connection };
```

### api.js — Add Jobs to Queue

```js
import express from 'express';
import { emailQueue } from './queue.js';

const app = express();
app.use(express.json());

app.post('/welcome-email', async (req, res) => {
  const job = await emailQueue.add(
    'welcome-email',          // job name
    {
      to: req.body.to,
      name: req.body.name || 'Learner',
    },
    {
      attempts: 3,            // retry up to 3 times on failure
      backoff: {
        type: 'exponential',  // exponential backoff strategy
        delay: 1000,          // initial delay of 1s before retrying
      },
    }
  );
  res.status(200).json({ message: 'Email job added to queue' });
});

app.listen(3000, () => console.log('Server running on port 3000'));
```

### worker.js — Process Jobs from Queue

```js
import { Worker } from 'bullmq';
import { connection } from './queue.js';

const emailWorker = new Worker(
  'email',                    // queue name to consume from
  async (job) => {
    console.log('Processing:', job.id, job.name, job.data);
    await new Promise((resolve) => setTimeout(resolve, 1500)); // simulate async work
    console.log('Completed:', job.id);
  },
  { connection }
);

// Event listeners
emailWorker.on('completed', (job) => {
  console.log('Job completed:', job.id, job.returnvalue);
});

emailWorker.on('failed', (job, err) => {
  console.log('Job failed:', job.id, err);
});
```

**BullMQ vs raw Redis List:**

| | Redis List (manual) | BullMQ |
|---|---|---|
| Retries | Manual | Built-in (`attempts`) |
| Backoff | Manual | Built-in (`exponential`, `fixed`) |
| Delayed jobs | Manual | Built-in |
| Job events | Manual | `completed`, `failed`, `progress` |
| Concurrency | Manual | Built-in |
| Best for | Simple use cases | Production workloads |

---

## 8. Pub/Sub (Publisher-Subscriber Pattern)

**Folder: 8.Liveadmin-pubsub**

Pub/Sub allows different services/processes to communicate via channels without being directly connected.

```
Publisher → Redis Channel → All Active Subscribers
```

> Important: Publisher and Subscriber must use **separate Redis client instances**. A client in subscribe mode cannot send other commands.

### api.js — Publisher

```js
import express from 'express';
import Redis from 'ioredis';

const app = express();
app.use(express.json());

// Separate Redis instance for publishing
const publisher = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

app.post('/notification', (req, res) => {
  const payload = {
    title: req.body.title || 'Default Title',
    createdAt: new Date().toISOString(),
  };
  const result = publisher.publish('news', JSON.stringify(payload));
  res.json({ message: 'Notification sent to subscribers', payload, result });
});

app.listen(3000, () => console.log('Publisher running on port 3000'));
```

### subscriber.js — Subscriber

```js
import Redis from 'ioredis';

// Separate Redis instance for subscribing
const subscriber = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

// Subscribe to the 'news' channel
subscriber.subscribe('news', (err) => {
  if (err) {
    console.error('Failed to subscribe:', err);
    return;
  }
  console.log('Subscribed to news channel');
});

// Handle incoming messages
subscriber.on('message', (channel, message) => {
  console.log('Received from channel', channel, ':', JSON.parse(message));
});
```

**Pub/Sub concepts:**

```
Publisher              Redis                  Subscriber
(any service)     [channel: news]         (sub1, sub2, sub3)
     |                  |                       |
     +-- publish() ---> |                       |
                        +-- message event ----> | (active subs only)
                        
                        Inactive subscriber = not connected, misses messages
```

**Key Redis commands used:** `publish`, `subscribe`

> Pub/Sub is **fire-and-forget** — messages are not stored. Offline subscribers miss messages. For guaranteed delivery, use BullMQ or Redis Streams instead.

---

## 9. Live Leaderboard (Sorted Sets + INCR)

**Folder: 9.Live-Leaderboard**

Redis Sorted Sets (`ZADD`, `ZINCRBY`, `ZREVRANGE`) are perfect for real-time leaderboards — they auto-sort members by score.

```js
import Redis from 'ioredis';
import express from 'express';

const app = express();
app.use(express.json());

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

// Increment a player's individual score counter (using INCR on a string key)
app.post('/post/:id/view', async (req, res) => {
  const playerID = req.params.id;
  const score = await redis.incr(`player:${playerID}:score`);
  res.json({ score, player: playerID });
});

// Add points to a player on the leaderboard (sorted set)
app.post('/leaderboard/score', async (req, res) => {
  const { playerID, points } = req.body;
  const score = await redis.zincrby('leaderboard', points, playerID);
  res.json({ score, player: playerID });
});

// Get top 10 players (highest score first)
app.get('/leaderboard/top', async (req, res) => {
  const topPlayers = await redis.zrevrange('leaderboard', 0, 9, 'WITHSCORES');
  res.json(topPlayers);
});

// Get rank of a specific player (1-indexed)
app.get('/leaderboard/:id/rank', async (req, res) => {
  const playerID = req.params.id;
  const rank = await redis.zrevrank('leaderboard', playerID);
  if (rank !== null) {
    res.json({ player: playerID, rank: rank + 1 }); // +1 because rank is 0-indexed
  } else {
    res.status(404).json({ error: 'Player not found' });
  }
});

app.listen(3000, () => console.log('Server running on port 3000'));
```

**Key Redis commands used:**

| Command | What it does |
|---|---|
| `INCR key` | Atomically increment an integer value by 1 |
| `ZINCRBY set delta member` | Add `delta` to member's score in sorted set |
| `ZREVRANGE set 0 9 WITHSCORES` | Get top 10 members, highest score first |
| `ZREVRANK set member` | Get 0-indexed rank of member (highest = 0) |

> Sorted Sets automatically maintain ordering — you never need to sort manually. Scores are floating-point numbers.

---

## Quick Reference — ioredis Commands

| Operation | Command |
|---|---|
| Set string | `redis.set(key, value)` |
| Set with expiry | `redis.set(key, value, 'EX', seconds)` |
| Get string | `redis.get(key)` |
| Delete key | `redis.del(key)` |
| Check existence | `redis.exists(key)` |
| Get TTL | `redis.ttl(key)` |
| Increment | `redis.incr(key)` |
| Set hash fields | `redis.hset(key, object)` |
| Get all hash fields | `redis.hgetall(key)` |
| Push to list (left) | `redis.lpush(key, value)` |
| Pop from list (right) | `redis.rpop(key)` |
| Increment sorted set score | `redis.zincrby(set, delta, member)` |
| Get sorted set top N | `redis.zrevrange(set, 0, N-1, 'WITHSCORES')` |
| Get rank in sorted set | `redis.zrevrank(set, member)` |
| Publish to channel | `redis.publish(channel, message)` |
| Subscribe to channel | `redis.subscribe(channel, callback)` |
