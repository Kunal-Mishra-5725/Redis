import express from 'express'
import Redis from 'ioredis'

const app = express()
app.use(express.json())

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379')

const QUEUE_KEY = "queue:emails"

// any object kept inside queue will be called a "job"
app.post('/emails', async (req, res) => {
  const job = {
    to: req.body.to,
    subject: req.body.subject || 'no subject',
    body: req.body.body || 'no body',
    createdAt: new Date().toISOString(),
  }  
  //enter from left
  await redis.lpush(QUEUE_KEY, JSON.stringify(job))
  res.json({queued:true,job})
})

//removing from start
app.get('/emails/prcess-one', async (req, res) => {
  const rawjob = await redis.rpop(QUEUE_KEY)
  
  if (!rawjob) {
    return res.json({ processed: false })
  }
  //convert the string back to an object(parse used)
  const job = JSON.parse(rawjob)
  res.json({message: 'email sent', job})
})

app.listen(3000, () => {
  console.log('server is running on port http://localhost:3000')
})

