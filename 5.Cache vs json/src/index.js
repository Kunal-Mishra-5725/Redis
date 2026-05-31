import express from 'express'
import redis from 'ioredis'

const app = express();
app.use(express.json())

const Redis = new redis(process.env.REDIS_URL || 'redis://localhost:6379');

//keeping data in json
app.post('/user/:id/json', async (req, res) => {
    await Redis.set(`user:${req.params.id}`, JSON.stringify(req.body))
  res.json({ savedAs:"json"})
});

app.get('/user/:id/json', async (req, res) => {
    const rawdata=await Redis.get(`user:${req.params.id}`)
  res.json({ user:rawdata? JSON.parse(rawdata): null})
});

//keeping data in hash 
app.post('/user/:id/hash', async (req, res) => {
    await Redis.hset(`user:${req.params.id}:hset`, (req.body))
  res.json({ savedAs:"hash"})
});

//to get all objects stored in hash
app.get('/user/:id/hash', async (req, res) => {
    const user = await Redis.hgetall(`user:${req.params.id}:hset`)
  res.json({user})
});

app.listen(3000, () => {
  console.log('Server is running on port http://localhost:3000')
})