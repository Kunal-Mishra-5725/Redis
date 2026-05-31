import express from 'express';
import Redis from 'ioredis';

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;


//create redis client
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
const BANNER_KEY = 'app:banner'

//redis code starts from here

//to set the banner message
app.post('/banner', async (req, res) => {
  await redis.set(BANNER_KEY, req.body.message || 'Welcome to the app')
  res.json({ success: true })
});

//to get the banner message
app.get('/banner', async (req, res) => {
  const banner = await redis.get(BANNER_KEY)
  res.json({ success: true, banner })
});

//to delete the banner message
app.delete('/banner', async (req, res) => {
  await redis.del(BANNER_KEY)
  res.send({ success: true })
});

//to check if the banner message exists
app.get('/banner/exists', async (req, res) => {
  const exists = await redis.exists(BANNER_KEY)
  res.json({ exists: Boolean(exists) })
});

app.listen(3000, () => {
  console.log(`Server is running on port ${PORT}`)
})
